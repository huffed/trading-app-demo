# Trades

What a rule's decision and a closed trade are made of, and four definitions from 07 §13 (B18's findings), F1, F8, F9 and F10, with the findings that bear on them: F3 (rounding a side's price), F14 (the fill bar's own range) and F23 (a fill at the reopen). Pure functions with hand-worked tests. No runner, fill engine, costs or lot rounding yet: those are later units, and each takes its inputs here as plain numbers.

## The operator's two choices (17 December)

- **F8, the base of risk:** the balance at the decision, not FTMO's initial balance.
- **F9, what R is:** both are reported, and **the statistics use R_fill.**

## The files

| File | Holds | 07 |
|---|---|---|
| `intent.ts` | The entry intent (side, decision bar, stop, optional target, optional time exit of N bars, registered risk percent) and the exit intent; what each refuses | R1.1, R1.3 |
| `fill.ts` | `fillBarOf`: the bar an intent decided at a bar's close fills at, the grid's next one; `ClosureAtF1`, the venue's closure at that instant as far as its reopen, an input; the entry fill, at that bar's open or, after a closure, at F23's one instant on the fill data's bars | §13 F1, F23; R2.3, R2.5 |
| `book.ts` | The side a fill takes: an entry on the side that fills, an exit on the closing side; a side's price from a mid and a spread, rounded against the rule to the step | R2.1; §13 F3 |
| `sizing.ts` | `lotsForRisk`: risk to unrounded lots, kept with its inputs; `entryAtDecisionProblem`, the check a runner calls at the decision | §13 F8 |
| `r.ts` | `rFill` and `rNom` | §13 F9 |
| `time-exit.ts` | `timeExitBars`: which bars a time exit of N bars uses | §13 F10 |
| `record.ts` | The closed set of exit reasons, and `tradeRecord`, which checks a trade's parts against each other and computes its gross, net and both R values | §13 F8, F9, F14; R2.3, R2.9 |
| `testing.ts` | The record tests' hand-worked trades; only test files import it (`src/bench/boundary.test.ts`) | — |

## The intent

An entry intent has a stop, and **optionally** a target and a time exit. That departs from R1.1 and R1.3, which give an entry "a stop, a target and a time exit". A rule that exits by time or by its own exit intent has no target, and one that exits at a target has no time limit. Requiring all three would make such a rule invent a far target or a long time exit: a number that reads as a parameter and changes nothing. The stop is required, since F8 sizes from it.

## The definitions

**F1, the fill.** A decision is taken at a bar's close. The entry fills at the next bar's open on the venue's grid (`src/engine/bars/grid.ts`), on the side that fills: a long buys at the ask, a short sells at the bid. An exit intent's fill bar is found the same way, on the closing side.
- The fill's price is an input. The spread of its half-hour comes from the spread tables (B12).
- **The closure is an input, `ClosureAtF1 {start, reopen}`,** or none when the venue is open at F1's instant (the decision bar's close):
  - `start` is when the closure holding F1's instant began: B4's `closureAt(spec, F1).start`;
  - `reopen` is when the venue is next open: B4's `nextOpen(spec, F1)`, past any closures that follow one another, such as a weekend into a holiday. **It is never `closureAt(spec, F1).end`,** which is only the first link of such a chain: a fill at the weekend's end would pass while the holiday still held.
  - Here it is taken as given. Once the runner is wired, it comes from the venue's calendar (B4), which is what makes it true; B8 replaces the type with B4's and wires `nextOpen` (D-80).
- **The fill data's timeframe is an input too (`fillBars`):** the bars the fill is read from (F23). The registration names finer bars around the break where it has them, else the rule's own. It is never coarser than the rule's, and after a closure it sets the one instant the fill takes.
- **What `entryFillProblem` checks:**
  - with no closure, only an `at-bar-open` fill passes: in F1's bar, at its open;
  - with a closure, it must hold F1's instant (`start` at or before it, `reopen` after it), and only an `at-reopen` fill passes, **at one instant:** the open of the first bar of the fill data's timeframe that starts at or after the reopen (F23, "the open of the first bar starting at or after" the reopen). On M1 data a reopen on the minute is that instant itself; on M5 data a reopen at 18:14 fills at 18:15; on the rule's own H4 data it fills at the next H4 open. A fill at the reopen, or a bar later, on data that puts the instant elsewhere, is refused. Its bar is the rule's grid bar that holds the instant, and is bar 1 of a time exit.
  - Every instant is bounded to what a Date holds (±8.64e15 ms), so a refusal can always be printed.
- **What it does not check:**
  - that the closure is the venue's: a caller that passes none when the venue was closed, or a made-up one, is believed (D-80);
  - that F23's instant falls while the venue is open. On the rule's H4 bars, the first bar from an evening reopen opens hours later, at 21:00 New York, while the venue is open. On D bars it is the next day's, which opens inside that day's closure: a D rule on D data, decided at Wednesday's 17:00 New York close, fills at Thursday's D open, inside Thursday's break. F23 says the bench pins 5-minute bars or finer around the break. Refusing a fill whose instant is not open needs the calendar (B4's `isOpen`), which B8 wires (D-80); a test records today's behaviour (`fill-closure.test.ts`, "B8 will refuse it").

**F8, risk to lots.**
- Risk amount = the registered percentage × the balance at the decision.
- Reference price = the decision bar's close on the side that fills, with the spread of the fill's half-hour. The bench's bars are mid prices, so a long's reference is the close plus half the spread, and a short's the close less half. On the price step, rounded against the rule (F3): the ask up, the bid down.
- A bid or ask series is refused: F8 applies the fill half-hour's spread to both sides, which from one side's close would need the decision half-hour's spread too.
- Distance = |reference − stop|. Lots before rounding = risk amount ÷ (distance × contract size).
- **Refused:** a stop at or beyond the reference; a stop inside the spread at the reference's instant, that is at or above the bid for a long (the mid close less half the spread, rounded down to the step) or at or below the ask for a short, since it would be taken at the fill and a stop a hair from the reference sizes without bound; a side that is not long or short; any input that is not a positive finite number, and a result that is not one. It never returns NaN or Infinity.
- **At the decision** (`entryAtDecisionProblem`): the intent's own checks, a sizing for the intent's side, stop and risk, and a target beyond the reference: above the ask for a long, below the bid for a short. A target at or behind the reference would be a loss when taken.
- Rounding down to the lot step and the minimum is B4's `roundLotsDown`, and the margin check is F17's; the sizing unit (B8) joins them.

**F9, R.**
- R_fill = net ÷ (|fill − stop| × lots × contract size).
- R_nom = net ÷ the planned risk amount.
- Net is a cash flow to the account after costs: positive a gain. Both denominators are positive, so R has net's sign. A stop taken at its level with no costs is R_fill = −1 exactly.
- R is not rounded. A zero denominator is refused.

**F10, a time exit.** The fill bar is bar 1. "Exit after N bars" means flat at bar N's close, filled at bar N+1's open on the closing side. N is a whole number of 1 or more.
- Bars are the data's bars, counted by index in the rule's closed series (`src/engine/bars/closed.ts`), so a weekend or holiday counts for nothing. F10 does not say which across a closure; this is the reading under which the fill bar is a bar of the data when a closure delays the fill: the rule's bar that holds the fill's instant. The audit's planned time-exit cases are where it is confirmed.

**The trade record.** `tradeRecord` takes the intent, the sizing, the closure at F1's instant (`closureAtF1`), the fill data's timeframe (`fillBars`), the fill, the lots held, the exit, the commission and the swap. It holds them and adds the gross, the net, R_fill and R_nom.
- The ticker, side, decision bar, stop, target and time exit are the intent's; the balance at the decision, the reference and the planned risk are the sizing's; the fill bar, time and price are the fill's.
- Money is in the profit currency, each amount a cash flow to the account: net = gross + commission + swap. A commission is zero or negative; a swap either. Both come from the costs unit (B7).
- **Exit reasons, a closed set:** `stop` (at its level, or beyond it when gapped through), `target` (at the target, never better), `time` (the intent's time exit), `rule` (the rule's exit intent). The account's halts, a rule's personal daily stop, a pause that flattens and the end of a run's data are added by the units that settle how each closes a position (D-01: one list, never a free string).
- **It refuses:**
  - an intent that fails `entryAtDecisionProblem`, and a sizing that is not its own inputs';
  - a fill whose timing does not agree with the closure and the fill data, as `entryFillProblem` checks it (above);
  - **an entry that gapped past its stop or its target:**
    - a long filled at or below its stop, or whose bid at the fill is at or below it: the fill price less the spread of the fill's half-hour (`sizing.spread`), rounded down to the step as the closing reference is. Its stop is taken at the fill, and R_fill would be many times R_nom (a long at 2,333.75 with its stop at 2,333.70 and a spread of 0.40, 0.4 lots of 50, stopped at once at its bid of 2,333.35 with no costs: −0.40 × 20 = −8 on 1 at risk at the fill, R_fill −8, against 240 planned, R_nom −0.033);
    - a long filled at or above its target;
    - the mirror of each for a short: its ask at the fill (the fill plus the spread, rounded up) at or above its stop, and a fill at or below its target.
    - 07 does not say what such an entry does (taken at once, skipped, or recorded at a loss), so it is refused here; **a question for the audit;**
    - the stop is checked on the closing side, but the target on the side that fills. So a short filled at its target is refused as gapped past it, though its ask, a spread above, has not reached the target; a long filled at its target likewise, though its bid has not. The behaviour is kept; **part of the same question for the audit.**
  - lots above the unrounded size (rounded up, which R2.9 forbids);
  - an exit before the fill, or at a price its reason cannot give;
  - a positive commission, and anything that is not finite.
- **It checks only that the lots are not rounded up.** That they are the unrounded size rounded down to the lot step, and at or above the minimum, is B8's check once the lot step is an input (R2.9, F18): a size cut below its lot step passes here.
- It does not check when a time or rule exit happens, nor that an exit falls outside a closure (D-58).

## Questions for the audit

- **An entry that gapped past its stop or its target** (the trade record, above): taken at once, skipped, or recorded at a loss? And should the target be checked on the closing side, as the stop is?
- **F23 against R2.5 on coarse fill data.** F23 fills a delayed entry at the open of the first bar starting at or after the reopen. R2.5 says nothing fills inside a break. On D fill data, F23's bar opens at the next day's D open, inside that day's break. Which wins: the next open after it, the venue's next reopen, or a registration that must name finer bars around every closure?
