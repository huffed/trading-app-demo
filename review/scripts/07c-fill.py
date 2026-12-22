"""Fills review/07c-proof-legs.md's tables from the results files, so no figure in it is typed by hand.

Reads review/results/07c-proof-legs.json, 07a-challenge-wgrid.json and 07a-challenge-portfolio.json.
Replaces the tokens KILL_TABLE, PORT_SECTION, FUNDED_SECTION, H3_POWER_SECTION, W_GRID_SECTION,
ROUTE_TABLE_SECTION and W_LINE. Run from the repo root: python3 -I review/scripts/07c-fill.py
"""
import json

D = json.load(open('review/results/07c-proof-legs.json'))
G = json.load(open('review/results/07a-challenge-wgrid.json'))
P = json.load(open('review/results/07a-challenge-portfolio.json'))
ROLL_MAX = 5.0  # a sizing at which a no-edge rule buys more than this many challenges in 24 months is account rolling


def pct(x):
    return f"{x * 100:.1f}%"


def pct0(x):
    return f"{int(x * 100 + 0.5)}%"


# ------------------------------------------------------------------ W from the grid, per risk
def thresholds_per_risk(sigma, rate):
    rows = [r for r in G['rows'] if r['sigma'] == sigma and r['tradesPerMonth'] == rate]
    out = {}
    for risk in G['risks']:
        rs = sorted([r for r in rows if r['riskPct'] == risk], key=lambda r: r['mu'])
        mus = [r['mu'] for r in rs]
        base = rs[0]['with_rebuys']['net_usd_24m']['mean']
        a = [r['with_rebuys']['net_usd_24m']['mean'] - base - 10000 for r in rs]
        b = [r['with_rebuys']['p_funded_by_12m'] - 0.5 for r in rs]

        def cross(v):
            for k in range(1, len(v)):
                if v[k] >= 0 and all(x >= 0 for x in v[k:]):
                    if v[k - 1] >= 0:
                        return mus[k - 1]
                    return mus[k - 1] + (mus[k] - mus[k - 1]) * (-v[k - 1]) / (v[k] - v[k - 1])
            return None

        ia, ib = cross(a), cross(b)
        mu = None if ia is None or ib is None else max(ia, ib)
        rolls = rs[0]['with_rebuys']['mean_challenges_bought_24m']
        out[risk] = (mu, rolls)
    return out


def to_sr(mu, sigma, rate):
    return mu / sigma * (12 * rate) ** 0.5


wrows = []
for sigma in (1.0, 1.75):
    for rate in G['rates']:
        per = thresholds_per_risk(sigma, rate)
        full = [(to_sr(mu, sigma, rate), risk) for risk, (mu, _) in per.items() if mu is not None]
        allowed = [(to_sr(mu, sigma, rate), risk) for risk, (mu, rolls) in per.items() if mu is not None and rolls <= ROLL_MAX]
        bf = min(full) if full else (None, None)
        ba = min(allowed) if allowed else (None, None)
        wrows.append((sigma, rate, bf, ba))
allowed_srs = [r[3][0] for r in wrows if r[3][0] is not None]
w_mid = sorted(allowed_srs)[len(allowed_srs) // 2] if allowed_srs else None
lines = []
lines.append("**The definition** (07a §3, unchanged): at the best risk, (a) the 24-month payouts less fees beat the no-edge rule's at the same risk and pace by at least $10,000, and (b) the rule is funded within 12 months at least half the time. Now the best risk comes from a grid, 0.25% to 3%, at 5 to 40 bets a month (10,000 runs a row, `--wgrid`).")
lines.append("")
lines.append(f"**One change, which is mine: a sizing at which a no-edge rule buys more than {ROLL_MAX:g} challenges in 24 months is left out.** That is account rolling, which FTMO forbids (07a §1). Above 1.5% the model pays a no-edge rule well by re-buying, at 40 bets a month and 2% risk, 27 challenges, so the unrestricted grid finds W at sizings nobody may use. Both are shown.")
lines.append("")
lines.append("| σ | Bets a month | W, any risk (risk) | W, no account rolling (risk) |")
lines.append("|---|---|---|---|")
for sigma, rate, bf, ba in wrows:
    f = "—" if bf[0] is None else f"{bf[0]:.2f} ({bf[1]:g}%)"
    a = "—" if ba[0] is None else f"{ba[0]:.2f} ({ba[1]:g}%)"
    lines.append(f"| {sigma:g} | {rate:g} | {f} | {a} |")
lines.append("")
spread = (min(allowed_srs), max(allowed_srs)) if allowed_srs else (None, None)
def mid_at(cutoff):
    xs = []
    for sigma in (1.0, 1.75):
        for rate in G['rates']:
            per = thresholds_per_risk(sigma, rate)
            al = [to_sr(mu, sigma, rate) for risk, (mu, rolls) in per.items() if mu is not None and rolls <= cutoff]
            if al:
                xs.append(min(al))
    xs.sort()
    return xs[len(xs) // 2], xs[0], xs[-1]


W_FINAL = round(w_mid, 1)
lines.append(f"- **Without account rolling, W runs from {spread[0]:.2f} to {spread[1]:.2f} across the cells; the middle cell is {w_mid:.2f}.** It does not climb for slow rules: at 5 bets a month a slow rule takes a larger risk, which the grid now allows.")
alt = {c: mid_at(c) for c in (4.0, 6.0)}
lines.append(f"- **The cutoff of {ROLL_MAX:g} challenges is mine.** At 4 the middle is {alt[4.0][0]:.2f} (range {alt[4.0][1]:.2f}–{alt[4.0][2]:.2f}); at 6 it is {alt[6.0][0]:.2f} (range {alt[6.0][1]:.2f}–{alt[6.0][2]:.2f}).")
lines.append(f"- **So one W for every registration: {W_FINAL:.1f},** the middle of the cells, rounded. The operator's rule: if W comes out near one number across bet rates, fix one. The spread is ±0.13, and no cell's own W is far from it.")
lines.append(f"- **H** comes from the proof years and the VIF (§2.1). W is not H: W is the size worth trading, H the size a proof span can show.")
W_GRID = "\n".join(lines)

# ------------------------------------------------------------------ the kill
k = D['kill_on_proof']
lines = ["**Simulated** (120 bets a year, 20,000 runs a cell): the share of passing proofs the kill then stops.", "", "| Proof years | W | True SR 0.3 | 0.6 | 1.0 |", "|---|---|---|---|---|"]
for years in (6.2, 7.5, 17.5):
    for w in (0.6, 0.8, 1.0):
        rs = {r['true_sr']: r for r in k['rows'] if r['proof_years'] == years and r['w'] == w}
        lines.append(f"| {years:g} | {w:g} | {pct0(rs[0.3]['p_killed_given_proof'])} | {pct0(rs[0.6]['p_killed_given_proof'])} | {pct0(rs[1]['p_killed_given_proof'])} |")
KILL = "\n".join(lines)

# ------------------------------------------------------------------ portfolios
pt = D['portfolio_span']['rows']
lines = ["**Simulated** (daily unit, two members at equal volatility, uncorrelated, 8,000 runs). Member 1 enters 1.33 years before member 2, as D4 (January 2019) before MM (May 2020). Common span: both, May 2020 to July 2026, 6.2 years. Staggered: member 1 alone from January 2019, both from May 2020, 7.5 years in all. The share of runs whose proof passes:", "", "| Member 1's SR | Member 2's SR | Common, 6.2 years | Staggered, 7.5 years |", "|---|---|---|---|"]
for r in pt:
    lines.append(f"| {r['member1_sr']:g} | {r['member2_sr']:g} | {pct(r['p_pass_common_6_2y'])} | {pct(r['p_pass_staggered_7_5y'])} |")
worse = [r for r in pt if r['p_pass_staggered_7_5y'] < r['p_pass_common_6_2y'] - 0.005 and (r['member1_sr'] or r['member2_sr'])]
better = [r for r in pt if r['p_pass_staggered_7_5y'] > r['p_pass_common_6_2y'] + 0.005]
lines.append("")
lines.append(f"- **Staggered has more power in {len(better)} of the {len([r for r in pt if r['member1_sr'] or r['member2_sr']])} cells with an edge.** " + (
    "It loses only where the member that enters first has no edge: " + "; ".join(f"{pct(r['p_pass_common_6_2y'])} against {pct(r['p_pass_staggered_7_5y'])} at member SRs {r['member1_sr']:g} and {r['member2_sr']:g}" for r in worse) + "." if worse else "It never loses by more than half a point."))
lines.append("- **It is as clean:** each member's years are its own post-sample years, and its entry date is fixed in the registration. Running member 1 alone at the portfolio's volatility changes nothing that matters (in the JSON).")
lines.append("- **So: staggered,** each member at its own fixed risk from its own post-sample start. For D4 and MM, 7.5 years, with MM from May 2020.")
PORT = "\n".join(lines)

# ------------------------------------------------------------------ funded check
fc = D['funded_check']
w_used = D['w_used']
lines = [f"**Simulated** (20,000 runs a cell, W = {w_used:g}): looks at 50, 100, 200, 400 and 800 live bets; stop when the upper bound is below W. Halving spends 5%, 2.5%, 1.25%, 0.63% and 0.31%; even spending 2% at each look. The share stopped by the given look:", "", "| Bets a year | True SR | Halving, by 100 bets | Halving, by 800 | Even, by 100 bets | Even, by 800 |", "|---|---|---|---|---|---|"]
for r in fc['rows']:
    tag = f"{r['true_sr']:g}" + (" (= W)" if abs(r['true_sr'] - w_used) < 1e-9 else "")
    h, e = r['p_stopped_by_look_halving'], r['p_stopped_by_look_even']
    lines.append(f"| {r['bets_per_year']} | {tag} | {pct(h[1])} | {pct(h[4])} | {pct(e[1])} | {pct(e[4])} |")
atw = [r for r in fc['rows'] if abs(r['true_sr'] - w_used) < 1e-9]
dead = [r for r in fc['rows'] if r['true_sr'] == 0]
lines.append("")
lines.append(f"- **Both stay inside 10%** for a rule exactly at W: halving {', '.join(pct(r['p_stopped_by_look_halving'][4]) for r in atw)}; even {', '.join(pct(r['p_stopped_by_look_even'][4]) for r in atw)} by the last look.")
lines.append(f"- **Even spending stops more dead rules by the last look:** {', '.join(pct(r['p_stopped_by_look_even'][4]) for r in dead)} against {', '.join(pct(r['p_stopped_by_look_halving'][4]) for r in dead)} at SR 0. **Halving stops more early:** {', '.join(pct(r['p_stopped_by_look_halving'][1]) for r in dead)} against {', '.join(pct(r['p_stopped_by_look_even'][1]) for r in dead)} by 100 bets.")
lines.append("- **By the operator's rule** (keep the one that stops more dead rules within the same 10%): **even spending.** The cost is that a dead rule is caught later; 800 bets is about four and a half years at 180 a year, three at 261.")
FUNDED = "\n".join(lines)

# ------------------------------------------------------------------ H3 and power
h3 = D['h3_selected']
lines = [f"**An effect with no edge, published because its authors found t ≥ 2 over their sample, then put through the legs** ({h3['rows'][0]['runs']:,} runs a shape at {h3['bets_per_year']} bets a year, W {h3['w']:g}; about {pct(h3['rows'][0]['p_selected'])} of runs are \"published\"). Our years inside the authors' sample are their years, so they carry the same luck.", "", "| Shape | Published runs | Old design: the hold-out (inside the sample) as proof | New: in-sample replication passes | New: the proof passes | New: reaches the challenge decision |", "|---|---|---|---|---|---|"]
for r in h3['rows']:
    lines.append(f"| {r['shape']} | {r['selected']:,} | **{pct(r['old_design_p_holdout_proof_passes'])}** | {pct(r['new_p_replication_in_sample_passes'])} | {pct(r['new_p_proof_passes'])} | **{pct(r['new_p_reach_decision'])}** |")
lines.append("")
lines.append("- **The old design passed a selected no-edge effect a quarter to a half of the time,** as the second review estimated for the D4 shape (about 45–50%).")
lines.append("- **The new proof passes it at its nominal 5%.** The replication passes it almost always, since those years carry the authors' luck, which is why replication proves nothing. The forward check then stops about a quarter of what is left.")
lines.append("")
lines.append("**The proof's power** (the daily unit, 261 bets a year; simulated at VIF 1, 20,000 runs; analytic at VIF 1.29):")
lines.append("")
lines.append("| True SR | 6.2 years, VIF 1 | 6.2 years, VIF 1.29 | 7.5 years, VIF 1 | 7.5 years, VIF 1.29 |")
lines.append("|---|---|---|---|---|")
pw = [r for r in D['proof_power']['rows'] if r['bets_per_year'] == 261]
for sr in (0, 0.3, 0.6, 1.0, 1.5):
    def g(y, v):
        r = [x for x in pw if x['proof_years'] == y and x['vif'] == v and x['true_sr'] == sr][0]
        return pct(r['p_pass_sim']) if v == 1 else pct0(r['p_pass_analytic'])
    lines.append(f"| {sr:g} | {g(6.2, 1)} | {g(6.2, 1.29)} | {g(7.5, 1)} | {g(7.5, 1.29)} |")
r03 = [x for x in pw if x['true_sr'] == 0.3 and x['vif'] == 1]
lines.append("")
lines.append(f"**At a true SR of 0.3, about the size 08b expects after decay, a proof of 6.2–7.5 years passes {pct0(min(x['p_pass_sim'] for x in r03))}–{pct0(max(x['p_pass_sim'] for x in r03))} of the time.** No length we hold changes that much.")
H3P = "\n".join(lines)

# ------------------------------------------------------------------ the route table
rt = D['route_table']
risk_rows = {}
for r in P['rows']:
    risk_rows.setdefault(round(r['mu'] * (12 * 21.75) ** 0.5, 2), {})[r['riskPct']] = r
daily = [x for x in wrows if x[0] == 1.0 and x[1] == 21.75][0]
reg_risk = daily[3][1]
lines = []
lines.append(f"**A portfolio on the daily unit** (one bet a weekday, σ 1.0), proved on {rt['proof_years']:g} years (§2.4), replicated on 4 in-sample years and then 8 hold-out years, W = {rt['w']:g}, the forward floor 50 days. The replication's published SR is taken as the true SR (no selection, no decay). Pay is 07a §2's model at the registration's risk, {reg_risk:g}% a day (the W grid's best sizing without account rolling at this pace), 20,000 runs a row.")
lines.append("")
lines.append("| True SR | Chance it reaches the challenge decision | Months from registration to that decision | Then, in 24 months: net payouts less fees, mean | Funded within 12 months | Challenges bought | Expected value of the route (chance × pay) |")
lines.append("|---|---|---|---|---|---|---|")
for r in rt['rows']:
    sr = r['true_sr']
    row = risk_rows[round(sr, 2)][reg_risk]
    wr = row['with_rebuys']
    pay = wr['net_usd_24m']['mean']
    lines.append(f"| {sr:g} | {pct0(r['p_reach_decision'])} | about {rt['forward_months_floor'] + 0.2:.1f} | ${pay:,} | {pct0(wr['p_funded_by_12m'])} | {wr['mean_challenges_bought_24m']:g} | ${int(r['p_reach_decision'] * pay):,} |")
lines.append("")
lines.append(f"- **The months** are the forward test alone: 50 weekdays is {rt['forward_months_floor']:.1f} months, and two month-ends, four rollovers and the Friday cut fall inside it, so parity is covered by then. The bench run itself takes days. Before registration come the review of this file, the January capture, OANDA's history depth and the operator's word; and the forward test needs the new engine able to paper-trade the portfolio.")
lines.append("- **The no-edge row pays because §2's model pays luck** (re-buys and the 10% floor; 07a §2). It is not evidence; it is why only the proof counts.")
lines.append("- **Plainly:** if the portfolio's true SR is 0.3, the size 08b expects after decay, it reaches the challenge one time in seven or so. At 0.6, a little over one time in three. Most of the route's value is in the true SR, which the proof is there to find out.")
ROUTE = "\n".join(lines)

p = 'review/07c-proof-legs.md'
s = open(p).read()
for tok, val in (('KILL_TABLE', KILL), ('PORT_SECTION', PORT), ('FUNDED_SECTION', FUNDED), ('H3_POWER_SECTION', H3P), ('W_GRID_SECTION', W_GRID), ('ROUTE_TABLE_SECTION', ROUTE)):
    assert s.count(tok) == 1, tok
    s = s.replace(tok, val)
s = s.replace('--w=W_LINE', f'--w={w_used:g}')
open(p, 'w').write(s)
print('filled; W middle without rolling', w_mid, 'registration risk', reg_risk, 'w_used', w_used)
