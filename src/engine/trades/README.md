# Trades

What a rule's decision and a closed trade are made of, and four definitions from 07 §13 (B18's findings): F1, F8, F9 and F10. Pure functions with hand-worked tests. No runner, fill engine, costs or lot rounding yet: those are later units, and each takes its inputs here as plain numbers.

## The operator's two choices (17 December)

- **F8, the base of risk:** the balance at the decision, not FTMO's initial balance.
- **F9, what R is:** both are reported, and **the statistics use R_fill.**

## The files

| File | Holds | 07 |
|---|---|---|
| `intent.ts` | The entry intent (side, decision bar, stop, optional target, optional time exit of N bars, registered risk percent) and the exit intent; what each refuses | R1.1, R1.3 |
| `fill.ts` | `fillBarOf`: the bar an intent decided at a bar's close fills at, the grid's next one; the entry fill, at that bar's open or, after a closure, at the reopen | §13 F1; R2.3, R2.5 |
| `book.ts` | The side a fill takes: an entry on the side that fills, an exit on the closing side; a side's price from a mid and a spread, rounded against the rule to the step | R2.1; §13 F3 |
| `sizing.ts` | `lotsForRisk`: risk to unrounded lots, kept with its inputs | §13 F8 |
| `r.ts` | `rFill` and `rNom` | §13 F9 |
| `time-exit.ts` | `timeExitBars`: which bars a time exit of N bars uses | §13 F10 |
| `record.ts` | The closed set of exit reasons, and `tradeRecord`, which checks a trade's parts against each other and computes its gross, net and both R values | §13 F8, F9, F14; R2.3, R2.9 |

## The definitions

**F1, the fill.** A decision is taken at a bar's close. The entry fills at the next bar's open on the venue's grid (`src/engine/bars/grid.ts`), on the side that fills: a long buys at the ask, a short sells at the bid. An exit intent's fill bar is found the same way, on the closing side.
- The fill's price is an input. The spread of its half-hour comes from the spread tables (B12).
- A closure delays a fill to the reopen (R2.3, R2.5), which the venue's sessions (B4) give. Such a fill is `at-reopen`: after the open of the bar F1 names, inside the bar that holds the reopen. That bar is the fill bar.

**F8, risk to lots.**
- Risk amount = the registered percentage × the balance at the decision.
- Reference price = the decision bar's close on the side that fills, with the spread of the fill's half-hour. The bench's bars are mid prices, so a long's reference is the close plus half the spread, and a short's the close less half. On the price step, rounded against the rule (F3): the ask up, the bid down.
- A bid or ask series is refused: F8 applies the fill half-hour's spread to both sides, which from one side's close would need the decision half-hour's spread too.
- Distance = |reference − stop|. Lots before rounding = risk amount ÷ (distance × contract size).
- Refused: a stop at or beyond the reference, any input that is not a positive finite number, and a result that is not one. It never returns NaN or Infinity.
- Rounding down to the lot step and the minimum is B4's `roundLotsDown`, and the margin check is F17's; the sizing unit (B8) joins them.

**F9, R.**
- R_fill = net ÷ (|fill − stop| × lots × contract size).
- R_nom = net ÷ the planned risk amount.
- Net is a cash flow to the account after costs: positive a gain. Both denominators are positive, so R has net's sign. A stop taken at its level with no costs is R_fill = −1 exactly.
- R is not rounded. A zero denominator is refused.

**F10, a time exit.** The fill bar is bar 1. "Exit after N bars" means flat at bar N's close, filled at bar N+1's open on the closing side. N is a whole number of 1 or more.
- Bars are the data's bars, counted by index in the rule's closed series (`src/engine/bars/closed.ts`), so a weekend or holiday counts for nothing. F10 does not say which across a closure; this is the reading under which the fill bar is a bar of the data when a closure delays the fill. The audit's planned time-exit cases are where it is confirmed.

**The trade record.** `tradeRecord` takes the intent, the sizing, the fill, the lots held, the exit, the commission and the swap. It holds them and adds the gross, the net, R_fill and R_nom.
- The ticker, side, decision bar, stop, target and time exit are the intent's; the balance at the decision, the reference and the planned risk are the sizing's; the fill bar, time and price are the fill's.
- Money is in the profit currency, each amount a cash flow to the account: net = gross + commission + swap. A commission is zero or negative; a swap either. Both come from the costs unit (B7).
- **Exit reasons, a closed set:** `stop` (at its level, or beyond it when gapped through), `target` (at the target, never better), `time` (the intent's time exit), `rule` (the rule's exit intent). The account's halts, a rule's personal daily stop, a pause that flattens and the end of a run's data are added by the units that settle how each closes a position (D-01: one list, never a free string).
- It refuses parts that do not agree: a sizing that is not its own inputs' or not the intent's; a fill that is not F1's, or at or beyond the stop; lots above the unrounded size (rounded up, R2.9); an exit before the fill, or at a price its reason cannot give; a positive commission.
