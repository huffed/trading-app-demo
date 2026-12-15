---
name: ftmo-rules
description: The FTMO 2-Step Swing rules the engine is built against (daily loss, max loss as a fixed floor, no consistency or Best Day rule, Swing leverage) and this codebase's R conventions (risk per trade, R-multiple formulas, the lot floor, the win-rate floor). Use before sizing, reading a drawdown, or calling a backtest a pass.
---

# FTMO 2-Step Swing — the rules the engine is built against, and the R conventions

Use this when sizing, when reading a drawdown number, when judging whether a backtest "passes", or when a conversation mentions FTMO, daily loss, max loss, consistency, or R.

## The account the operator trades

**FTMO 2-Step Challenge, Swing variant** (decided 2026-05-02). Numbers below were verified against FTMO's FAQ on 2026-05-02; the daily loss, the payout timing, the Best Day rule and Swing leverage were corrected from the audit's re-read of 2026-12-15 (`review/07a-challenge-numbers.md` §1, on the audit's branch at `ea71af0`). Re-verify before any new account purchase; FTMO changes rules. The engine's preset is `src/lib/constants/prop-firm.ts` (`PROP_FIRM_PRESETS.ftmo`).

| Rule | Challenge (phase 1) | Verification (phase 2) | Funded |
|---|---|---|---|
| Profit target | 10 % | 5 % | none |
| Max daily loss | Equity (balance, open P&L, swap, commission) must stay above the balance at 00:00 Prague time (CE(S)T) less 5 % of the initial balance; resets at Prague midnight; one limit | same | same |
| Max loss | 10 % of **initial** balance | same | same |
| Minimum trading days | 4 | 4 | — |
| Time limit | none | none | — |
| Payout | — | — | 80 % to the trader, 90 % with scaling; a Reward can be requested on or after the 14th day from the account's first trade, with all positions closed; on Swing each Reward issues a new account, whose clock starts at its own first trade; FTMO states no fixed cycle |

**Max loss is a fixed floor, not a trailing drawdown:** the account fails if equity touches `initial × 0.90`, whatever the peak was. Stress it as `min(equity) − initial` over rolling 60-day challenge windows, never as peak-to-trough. The operator-locked sizing rule is worst-window max loss **≤ 7–8 %** (headroom under the 10 % floor); the backtester's hard gates are **≤ 5 % daily** and **≤ 10 % static**; the live engine has no 10 % max-loss halt (`DEBT.md` D-36, audit A16; `feedback_ftmo_dd_gates_clarified`).

**Daily loss** is one limit: equity against the balance at Prague midnight, less 5 % of the initial balance. The engine's `daily_loss_limit: 5`, the portfolio halt (`src/lib/scan/portfolio-halt.ts`) and the risk pool cap (4 % combined open risk) are what keep a bad day under it, but the engine and the backtester count their day from UTC midnight, not Prague's (audit A16; `docs/DEBT.md` D-14; MODERNISATION P6), and the old engine's P&L carries no swap (audit A7), so its halt and FTMO's limit can disagree.

**Consistency:** FTMO 2-Step has **no** consistency or Best Day rule, its funded account included; those apply to the 1-Step Challenge and the Instant account only. The preset's `consistency_rule: 40` halt (the five deployed rules set 0, `tests/golden/deployed-rules-2026-10-28.json`) is a self-imposed safety, not an FTMO requirement; do not describe it as one.

**Swing leverage** (per instrument, from FTMO's symbol data): FX majors 1:30, some crosses 1:20; US500, US100, US30, GER40 and US oil 1:15, some indices 1:9; **metals 1:15, gold included since 1 February 2026** (it was 1:9); crypto and stocks 1:1. Worked example on a $50K Swing account: 1 % risk is $500; a stop $100 away in price (that is 10,000 pips at this codebase's XAU/USD `pipSize` of 0.01, `src/lib/constants/markets.ts`, so never say "100 pips" for a $100 move) loses $10,000 per standard lot of 100 oz, so the position is 0.05 lots; at ~$4,000/oz that is ~$20,000 notional and ~$1,330 margin at 1:15, about 2.7 % of the account. Keep concurrent gold positions to two. Standard-account leverage does **not** transfer.

**Swing privileges:** positions may be held through news and over weekends, but no new position may open in the two hours before a closure of two hours or more, the weekend included (FTMO's "gap trading" clause; `review/07a-challenge-numbers.md` §1, 07 R2.6); that is why the 4h algorithms, with mean holds above 13 hours, use this variant.

## R conventions in this codebase

- **R** is risk-per-trade in money: `risk_dollars = equity_at_entry × risk_per_trade %`. Deployed algorithms use `risk_per_trade` sizing at **0.42 %** (interim; `scripts/canonical/ROADMAP.md`).
- **R-multiple of a trade** = `pnl / risk_dollars`. The baseline statistic (`r_nominal` in the golden file) uses the *nominal* risk; the live tracker and the LLM audit compute R with `(entry − stop) × quantity`. Three formulas exist and differ at the edges (`DEBT.md` D-02, D-11); say which one you mean.
- **Lot floor:** the backtester rounds to 0.01 lots and **skips** signals that would size below it; the paper engine does not floor; the broker mirror rounds down then clamps up to the minimum. At a $10K pool this removes 22 of 39 golden-file signals (`tests/golden/`). Never compare a $10K number with a $100K number without saying so.
- **Win rate floor:** 35 % per candidate and for the blended account (operator-locked from E2.30 onward).
- **"Passes FTMO" in a backtest** means: daily loss never ≥ 5 %, equity never ≤ initial − 10 %, and the stress over ≥ 500 rolling 60-day windows keeps the worst max loss ≤ 7–8 %. Profit target and minimum days are secondary.

## What not to assume

- Standard-account rules do not apply to Swing; Swing is a separate product.
- There is no consistency or Best Day rule on 2-Step, the funded account included.
- The 4-day minimum is a challenge-phase rule about lottery passes, not a distribution rule.
- `max_drawdown: 10` in the preset is the fixed floor from initial balance, not peak-to-trough.

Sources: FTMO FAQ pages for the 2-Step Challenge, consistency rules, Swing account type, news trading and overnight/weekend holding (verified 2026-05-02); the audit's re-read of FTMO's pages and symbol data on 2026-12-15, with each source (`review/07a-challenge-numbers.md` §1, audit branch at `ea71af0`); `src/lib/constants/prop-firm.ts`; `docs/DEBT.md` D-02 and D-08; `scripts/canonical/ROADMAP.md` "Deploy methodology v4".
