/**
 * A closed trade: the entry intent, its sizing (F8), its fill (F1), the lots
 * it held, its exit, its costs, and both R values (F9). `tradeRecord` builds
 * one from its parts, checks them against each other, and computes the rest.
 *
 * Money is in the profit currency, and each amount is a cash flow to the
 * account: positive a credit, negative a charge. So net = gross + commission +
 * swap. A commission is a charge, zero or negative; a swap may be either.
 * Both are inputs here, worked out by the costs unit (B7).
 */
import { type Timeframe } from "../bars/bar";
import { acrossSpread, entryBook } from "./book";
import { type ClosureAtF1, type EntryFill, entryFillProblem } from "./fill";
import { type EntryIntent, type Side, isInstant, isPositiveFinite } from "./intent";
import { rFill, rNom } from "./r";
import { type LotsForRisk, checkedLotsForRisk, entryAtDecisionProblem } from "./sizing";

/**
 * Why a position closed. A closed set, so a new reason is a reviewed change to
 * this list, never a free string (D-01):
 * - "stop": the stop was taken, at its level or, gapped through, beyond it (R2.3);
 * - "target": the target was taken, at the target, never better (R2.3);
 * - "time": the intent's time exit (R1.3, F10);
 * - "rule": the rule's exit intent (R1.1).
 *
 * Not in it yet, each for the unit that settles how it closes a position: the
 * account's daily-loss and max-loss halts (R1.5, §11), the rule's personal
 * daily stop (R1.3), a pause that flattens (§11), and the end of a run's data
 * with a position open (B9).
 */
export const EXIT_REASONS = ["stop", "target", "time", "rule"] as const;
export type ExitReason = (typeof EXIT_REASONS)[number];

export interface Exit {
  /** The instant the exit is booked. A time or rule exit fills at a bar's open (F10, F13). */
  readonly time: number;
  /** The price, on the closing side: the bid for a long, the ask for a short. */
  readonly price: number;
  readonly reason: ExitReason;
}

export interface TradeParts {
  readonly intent: EntryIntent;
  /** The unrounded lots and their inputs: the balance at the decision, the reference and the planned risk. */
  readonly sizing: LotsForRisk;
  /**
   * The venue's closure at F1's instant (the decision bar's close), as far as
   * its reopen, or undefined when the venue is open then (fill.ts). It comes
   * from the venue's calendar (B4) once the runner is wired (D-80); the fill's
   * timing is checked against it.
   */
  readonly closureAtF1: ClosureAtF1 | undefined;
  /**
   * The timeframe of the bars the fill is read from: the rule's, or finer bars
   * around the break that the registration names. After a closure it sets the
   * one instant the fill takes, the open of its first bar at or after the
   * reopen (F23, fill.ts).
   */
  readonly fillBars: Timeframe;
  readonly entry: EntryFill;
  /** The lots held: `sizing.lots` rounded down to the lot step (R2.9), never up. */
  readonly lots: number;
  readonly exit: Exit;
  /** Zero or negative. */
  readonly commission: number;
  /** Negative a charge, positive a credit. */
  readonly swap: number;
}

export interface TradeRecord extends TradeParts {
  /** The price move on the lots held, before costs. */
  readonly gross: number;
  /** gross + commission + swap. */
  readonly net: number;
  /** net ÷ (|fill − stop| × lots × contract size). The statistics use this one. */
  readonly rFill: number;
  /** net ÷ the planned risk amount. */
  readonly rNom: number;
}

/** Rounding down may land a billionth above the unrounded size (B4's tolerance); more is rounding up. */
const ROUNDED_DOWN_TOLERANCE = 1e-9;

const direction = (side: Side): number => (side === "long" ? 1 : -1);

/**
 * A fill whose closing side is at or beyond the stop: the fill itself, or the
 * other side of the book at the fill (the fill less the spread for a long,
 * rounded down to the step, as the closing reference is; plus it for a short,
 * rounded up). Either way the stop is taken at the fill: an entry that gapped
 * past it. 07 does not say what such an entry does; it is refused here.
 */
function entryStopProblem(
  intent: EntryIntent,
  sizing: LotsForRisk,
  price: number
): string | undefined {
  const { side, stop } = intent;
  const long = side === "long";
  if (!(long ? price > stop : price < stop)) {
    return `a ${side} fills ${long ? "above" : "below"} its stop (fill ${String(price)}, stop ${String(stop)})`;
  }
  const closing = acrossSpread(price, sizing.spread, entryBook(side), sizing.priceStep);
  if (long ? closing > stop : closing < stop) return undefined;
  const book = long ? "bid" : "ask";
  return `a ${side}'s ${book} at the fill, ${String(closing)}, is at or beyond its stop, ${String(stop)}: the stop is taken at the fill, an entry that gapped past it`;
}

/** A fill at or beyond the target is an entry that gapped past it; refused, as for the stop. */
function entryTargetProblem(intent: EntryIntent, price: number): string | undefined {
  const { side, target } = intent;
  const long = side === "long";
  if (target === undefined || (long ? price < target : price > target)) return undefined;
  return `a ${side} fills ${long ? "below" : "above"} its target (fill ${String(price)}, target ${String(target)}): an entry that gapped past it`;
}

function lotsProblem(lots: number, unrounded: number): string | undefined {
  if (!isPositiveFinite(lots)) return `${String(lots)} lots is not a positive finite size`;
  if (lots <= unrounded * (1 + ROUNDED_DOWN_TOLERANCE)) return undefined;
  return `${String(lots)} lots is above the ${String(unrounded)} the risk allows: rounded up, which R2.9 forbids`;
}

function priceExitProblem(intent: EntryIntent, exit: Exit): string | undefined {
  if (exit.reason === "target") {
    if (intent.target === undefined) return "a target exit, but the intent has no target";
    return exit.price === intent.target
      ? undefined
      : `a target fills at the target, never better (exit ${String(exit.price)}, target ${String(intent.target)})`;
  }
  const atOrBeyond = intent.side === "long" ? exit.price <= intent.stop : exit.price >= intent.stop;
  if (atOrBeyond) return undefined;
  return `a ${intent.side}'s stop fills at the stop or beyond it (exit ${String(exit.price)}, stop ${String(intent.stop)})`;
}

function reasonProblem(intent: EntryIntent, exit: Exit): string | undefined {
  switch (exit.reason) {
    case "stop":
    case "target":
      return priceExitProblem(intent, exit);
    case "time":
      return intent.timeExit === undefined
        ? "a time exit, but the intent has no time exit"
        : undefined;
    case "rule":
      return undefined;
  }
}

function exitProblem(intent: EntryIntent, entry: EntryFill, exit: Exit): string | undefined {
  if (!(EXIT_REASONS as readonly string[]).includes(exit.reason)) {
    return `the exit reason "${exit.reason}" is not one of ${EXIT_REASONS.join(", ")}`;
  }
  if (!isInstant(exit.time)) return `the exit time ${String(exit.time)} is not an instant`;
  if (!isPositiveFinite(exit.price)) {
    return `the exit price ${String(exit.price)} is not a positive finite price`;
  }
  // A price exit may come in the fill bar (F14); a time or rule exit fills at a later bar's open.
  const priceExit = exit.reason === "stop" || exit.reason === "target";
  if (priceExit ? exit.time < entry.time : exit.time <= entry.time) {
    return `the ${exit.reason} exit at ${String(exit.time)} is not after the fill at ${String(entry.time)}`;
  }
  return reasonProblem(intent, exit);
}

function costsProblem(commission: number, swap: number): string | undefined {
  if (!Number.isFinite(commission) || commission > 0) {
    return `the commission ${String(commission)} is not a charge (zero or negative)`;
  }
  return Number.isFinite(swap) ? undefined : `the swap ${String(swap)} is not finite`;
}

function refuse(problem: string | undefined): void {
  if (problem !== undefined) throw new Error(`trades: record: ${problem}`);
}

function frozenIntent(intent: EntryIntent): EntryIntent {
  const { timeExit } = intent;
  return Object.freeze({
    ...intent,
    decision: Object.freeze({ ...intent.decision }),
    ...(timeExit === undefined ? {} : { timeExit: Object.freeze({ ...timeExit }) }),
  });
}

/**
 * A closed trade from its parts. Refuses parts that do not agree: an intent
 * that cannot be acted on at its decision (`entryAtDecisionProblem`), a sizing
 * that is not its inputs', a fill whose timing does not agree with the closure
 * at F1's instant and the fill data (fill.ts), a fill whose own price or
 * closing side is at or beyond the stop, or whose price is at or beyond the
 * target, lots above the unrounded size, an exit before the fill or at a price
 * its reason cannot give, a positive commission, and anything that is not
 * finite.
 */
export function tradeRecord(parts: TradeParts): TradeRecord {
  const { intent, closureAtF1, fillBars, entry, lots, exit, commission, swap } = parts;
  const sizing = checkedLotsForRisk(parts.sizing);
  refuse(entryAtDecisionProblem(intent, sizing));
  refuse(entryFillProblem(intent.decision, entry, closureAtF1, fillBars));
  refuse(entryStopProblem(intent, sizing, entry.price) ?? entryTargetProblem(intent, entry.price));
  refuse(lotsProblem(lots, sizing.lots));
  refuse(exitProblem(intent, entry, exit));
  refuse(costsProblem(commission, swap));
  const { contractSize } = sizing;
  // The order rFill's denominator uses, so a stop at its level with no costs is −1 exactly.
  const gross = direction(intent.side) * (exit.price - entry.price) * lots * contractSize;
  const net = gross + commission + swap;
  if (!Number.isFinite(net)) refuse(`the net comes to ${String(net)}`);
  return Object.freeze({
    intent: frozenIntent(intent),
    sizing,
    closureAtF1: closureAtF1 === undefined ? undefined : Object.freeze({ ...closureAtF1 }),
    fillBars,
    entry: Object.freeze({ ...entry, bar: Object.freeze({ ...entry.bar }) }),
    lots,
    exit: Object.freeze({ ...exit }),
    commission,
    swap,
    gross,
    net,
    rFill: rFill({ net, fillPrice: entry.price, stop: intent.stop, lots, contractSize }),
    rNom: rNom(net, sizing.riskAmount),
  });
}
