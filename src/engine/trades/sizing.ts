/**
 * How risk becomes lots (07 §13 F8), before the lot step.
 *
 * - The risk amount is the registered percentage of the balance at the
 *   decision (the operator's choice of 17 December; F8 left it open between
 *   the balance and FTMO's initial balance).
 * - The reference price is the decision bar's close on the side that fills,
 *   using the spread of the fill's half-hour. The bench's bars are mid prices
 *   (R2.1; src/bench/pins/README.md), so a long's reference is the close plus
 *   half the spread and a short's the close less half, on the price step,
 *   rounded against the rule (F3, book.ts).
 * - A bid or an ask series is refused. F8's reference applies the fill
 *   half-hour's spread to both sides; from a bid close, the ask needs a spread
 *   added and the bid none, and the mid that both sides start from would need
 *   the decision half-hour's spread, which is not an input.
 * - The distance is |reference − stop|, and the lots before rounding are the
 *   risk amount ÷ (distance × contract size).
 *
 * Rounding to the lot step and the minimum (R2.9) is B4's `roundLotsDown`,
 * joined with this by sizing (B8), as is the margin check (F17). So the lots
 * here are unrounded, kept with the inputs that made them.
 */
import { type PriceSide } from "../bars/bar";
import { bookPrice, entryBook } from "./book";
import { type Side, isPositiveFinite, riskPercentProblem } from "./intent";

export interface LotsForRiskInput {
  readonly side: Side;
  readonly stop: number;
  /** In percent: 0.5 is 0.5 %. More than 0 and at most 100. */
  readonly riskPercent: number;
  /** The account's balance when the decision is taken, in the profit currency. */
  readonly balanceAtDecision: number;
  /** The decision bar's close. */
  readonly decisionClose: number;
  /** Which side of the book the decision bar's prices are: only "mid" is taken. */
  readonly closeSide: PriceSide;
  /** The spread (ask − bid) of the fill's half-hour, in price units. */
  readonly spread: number;
  /** The instrument's price step. */
  readonly priceStep: number;
  /** Units of the instrument in one lot. */
  readonly contractSize: number;
}

/** The lots that risk `riskAmount` from the reference to the stop, with the inputs that made them. */
export interface LotsForRisk extends LotsForRiskInput {
  /** The planned risk: `riskPercent` of `balanceAtDecision`, in the profit currency. */
  readonly riskAmount: number;
  /** The decision bar's close on the side that fills. */
  readonly reference: number;
  /** |reference − stop|, more than 0. */
  readonly distance: number;
  /** Before rounding to the lot step: riskAmount ÷ (distance × contractSize). */
  readonly lots: number;
}

/** The decision bar's mid close on the side that fills, with the fill half-hour's spread, on the step (F3). */
export function referencePrice(input: LotsForRiskInput): number {
  if (input.closeSide !== "mid") {
    throw new Error(
      `trades: sizing: the decision bar's close is a ${input.closeSide} price; the reference is taken from a mid close only`
    );
  }
  return bookPrice(input.decisionClose, input.spread, entryBook(input.side), input.priceStep);
}

function inputProblem(input: LotsForRiskInput): string | undefined {
  const positive = {
    stop: input.stop,
    "balance at the decision": input.balanceAtDecision,
    "contract size": input.contractSize,
  };
  for (const [name, value] of Object.entries(positive)) {
    if (!isPositiveFinite(value)) {
      return `the ${name} ${String(value)} is not a positive finite number`;
    }
  }
  return riskPercentProblem(input.riskPercent);
}

/** The input's own fields, so that a record never carries what its caller's object also held. */
function inputOf(input: LotsForRiskInput): LotsForRiskInput {
  const { side, stop, riskPercent, balanceAtDecision, decisionClose, closeSide } = input;
  const { spread, priceStep, contractSize } = input;
  return {
    side,
    stop,
    riskPercent,
    balanceAtDecision,
    decisionClose,
    closeSide,
    spread,
    priceStep,
    contractSize,
  };
}

function distanceProblem(side: Side, reference: number, stop: number): string | undefined {
  const where = `the stop ${String(stop)}, the reference ${String(reference)}`;
  if (stop === reference) return `the stop is at the reference, a zero distance (${where})`;
  const below = stop < reference;
  if (side === "long" ? below : !below) return undefined;
  return `a ${side}'s stop must be ${side === "long" ? "below" : "above"} the reference (${where})`;
}

/**
 * The unrounded lots for `input` (F8). Refuses a stop at or beyond the
 * reference, a bid or ask close, and any input that is not a positive finite
 * number. Never returns NaN or Infinity.
 */
export function lotsForRisk(input: LotsForRiskInput): LotsForRisk {
  const problem = inputProblem(input);
  if (problem !== undefined) throw new Error(`trades: sizing: ${problem}`);
  const riskAmount = (input.balanceAtDecision * input.riskPercent) / 100;
  const reference = referencePrice(input);
  const wrongSide = distanceProblem(input.side, reference, input.stop);
  if (wrongSide !== undefined) throw new Error(`trades: sizing: ${wrongSide}`);
  const distance = Math.abs(reference - input.stop);
  const lots = riskAmount / (distance * input.contractSize);
  for (const [name, value] of Object.entries({ "risk amount": riskAmount, distance, lots })) {
    if (!isPositiveFinite(value)) {
      throw new Error(
        `trades: sizing: the ${name} comes to ${String(value)}, not a positive finite number`
      );
    }
  }
  return Object.freeze({ ...inputOf(input), riskAmount, reference, distance, lots });
}

/**
 * `sizing` worked again from its own inputs, as a fresh record. Throws as
 * `lotsForRisk` does, and when a derived value differs from the one its
 * inputs give.
 */
export function checkedLotsForRisk(sizing: LotsForRisk): LotsForRisk {
  const again = lotsForRisk(sizing);
  const derived = ["riskAmount", "reference", "distance", "lots"] as const;
  const differs = derived.find((key) => !Object.is(again[key], sizing[key]));
  if (differs === undefined) return again;
  throw new Error(
    `trades: sizing: its ${differs} ${String(sizing[differs])} is not ${String(again[differs])}, which its inputs give`
  );
}
