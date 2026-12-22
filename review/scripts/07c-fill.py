"""Fills review/07c-proof-legs.md's generated blocks from the results files, so no simulated figure in them is typed by hand.

Reads review/results/07c-proof-legs.json, 07a-challenge-wgrid.json and 07a-challenge-portfolio.json. Rewrites the text
between each pair of markers <!-- fill:NAME --> and <!-- /fill:NAME --> (TSTAR, KILL, PORT, WGRID, FUNDED, H3POWER,
ROUTE). Re-running it reproduces the blocks. Run from the repo root: python3 -I review/scripts/07c-fill.py
"""
import json
import re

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
        wrows.append((sigma, rate, min(full) if full else (None, None), min(allowed) if allowed else (None, None)))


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


w_mid, w_lo, w_hi = mid_at(ROLL_MAX)
W_FINAL = round(w_mid, 1)
assert abs(W_FINAL - D['w_used']) < 1e-9, ('the simulation was run at a W other than the grid gives', W_FINAL, D['w_used'])
alt = {c: mid_at(c) for c in (4.0, 6.0)}
L = []
L.append("**The definition** (07a §3, unchanged): at the best risk, (a) the 24-month payouts less fees beat the no-edge rule's at the same risk and pace by at least $10,000, and (b) the rule is funded within 12 months at least half the time. Now the best risk comes from a grid, 0.25% to 3%, at 5 to 40 bets a month (10,000 runs a row, `--wgrid`).")
L.append("")
L.append(f"**One choice is mine: a sizing at which a no-edge rule buys more than {ROLL_MAX:g} challenges in 24 months is left out as account rolling,** which FTMO forbids (07a §1). Above 1.5% the model pays a no-edge rule well by re-buying, so the unrestricted grid finds W at sizings nobody may use. Both are shown.")
L.append("")
L.append("| σ | Bets a month | W, any risk (risk) | W, no account rolling (risk) |")
L.append("|---|---|---|---|")
for sigma, rate, bf, ba in wrows:
    f = "—" if bf[0] is None else f"{bf[0]:.2f} ({bf[1]:g}%)"
    a = "—" if ba[0] is None else f"{ba[0]:.2f} ({ba[1]:g}%)"
    L.append(f"| {sigma:g} | {rate:g} | {f} | {a} |")
L.append("")
L.append(f"- **Without account rolling, W runs from {w_lo:.2f} to {w_hi:.2f} across the cells; the middle cell is {w_mid:.2f}.** It does not climb for slow rules: a slow rule takes a larger risk, which the grid now allows.")
L.append(f"- **The cutoff of {ROLL_MAX:g} challenges is mine, and W rests on it:** at 4 the middle is {alt[4.0][0]:.2f} (range {alt[4.0][1]:.2f}–{alt[4.0][2]:.2f}); at 6 it is {alt[6.0][0]:.2f} (range {alt[6.0][1]:.2f}–{alt[6.0][2]:.2f}). It is the operator's to change.")
L.append(f"- **So one W for every registration: {W_FINAL:.1f},** the middle of the cells, rounded (the operator's rule: if W comes out near one number across bet rates, fix one).")
L.append("- **H** comes from the proof years and the VIF (§2.1). W is the size worth trading; H is the size a proof span can show.")
WGRID = "\n".join(L)

# ------------------------------------------------------------------ T* and the kill
k = D['kill_on_proof']
L = ["| W | T* at VIF 1 (years) | T* at VIF 1.29 (years) |", "|---|---|---|"]
for w in ('0.6', '0.8', '1'):
    L.append(f"| {w} | {k['t_star_years_by_w'][w]:.1f} | {k['t_star_years_by_w_at_vif_1_29'][w]:.1f} |")
TSTAR = "\n".join(L)
L = ["**Simulated** (120 bets a year, 20,000 runs a cell, VIF 1): the share of passing proofs the kill then stops.", "", "| Proof years | W | True SR 0.3 | 0.6 | 1.0 |", "|---|---|---|---|---|"]
for years in (6.2, 7.5, 17.5):
    for w in (0.6, 0.8, 1.0):
        rs = {r['true_sr']: r for r in k['rows'] if r['proof_years'] == years and r['w'] == w}
        L.append(f"| {years:g} | {w:g} | {pct0(rs[0.3]['p_killed_given_proof'])} | {pct0(rs[0.6]['p_killed_given_proof'])} | {pct0(rs[1]['p_killed_given_proof'])} |")
KILL = "\n".join(L)

# ------------------------------------------------------------------ portfolios
pt = D['portfolio_span']['rows']
L = ["**Simulated** (daily unit, two members at equal volatility, uncorrelated, 8,000 runs). Member 1 enters 1.33 years before member 2, as D4 (January 2019) before MM (May 2020). Common span: both, May 2020 to July 2026, 6.2 years. Staggered: member 1 alone from January 2019, both from May 2020, 7.5 years in all. The share of runs whose proof passes:", "", "| Member 1's SR | Member 2's SR | Common, 6.2 years | Staggered, 7.5 years |", "|---|---|---|---|"]
for r in pt:
    L.append(f"| {r['member1_sr']:g} | {r['member2_sr']:g} | {pct(r['p_pass_common_6_2y'])} | {pct(r['p_pass_staggered_7_5y'])} |")
edge = [r for r in pt if r['member1_sr'] or r['member2_sr']]
worse = [r for r in edge if r['p_pass_staggered_7_5y'] < r['p_pass_common_6_2y'] - 0.005]
better = [r for r in edge if r['p_pass_staggered_7_5y'] > r['p_pass_common_6_2y'] + 0.005]
L.append("")
L.append(f"- **Staggered has more power in {len(better)} of the {len(edge)} cells with an edge.**" + (
    " It loses only where the member that enters first has no edge: " + "; ".join(f"{pct(r['p_pass_common_6_2y'])} against {pct(r['p_pass_staggered_7_5y'])} at member SRs {r['member1_sr']:g} and {r['member2_sr']:g}" for r in worse) + "." if worse else ""))
L.append("- **It is as clean:** each member's years are its own post-sample years, and its entry date is fixed in the registration. Running member 1 alone at the portfolio's volatility changes nothing that matters (in the JSON).")
L.append("- **So: staggered,** each member at its own fixed risk from its own post-sample start. For D4 and MM: 7.5 years, with MM from May 2020.")
PORT = "\n".join(L)

# ------------------------------------------------------------------ funded check
fc = D['funded_check']
w_used = D['w_used']
L = [f"**Simulated** (20,000 runs a cell, W = {w_used:g}). The looks are at 50, 100, 200, 400 and 800 live bets, and the check stops when the upper bound is below W:", "- **halving:** α of 5%, 2.5%, 1.25%, 0.63% and 0.31% at the five looks;", "- **even:** 2% at each look.", "", "The share stopped by the given look:", "", "| Bets a year | True SR | Halving, by 100 bets | Halving, by 800 | Even, by 100 bets | Even, by 800 |", "|---|---|---|---|---|---|"]
for r in fc['rows']:
    tag = f"{r['true_sr']:g}" + (" (= W)" if abs(r['true_sr'] - w_used) < 1e-9 else "")
    h, e = r['p_stopped_by_look_halving'], r['p_stopped_by_look_even']
    L.append(f"| {r['bets_per_year']} | {tag} | {pct(h[1])} | {pct(h[4])} | {pct(e[1])} | {pct(e[4])} |")
atw = [r for r in fc['rows'] if abs(r['true_sr'] - w_used) < 1e-9]
dead = [r for r in fc['rows'] if r['true_sr'] == 0]
L.append("")
L.append(f"- **Both stay inside 10%** for a rule exactly at W: halving {', '.join(pct(r['p_stopped_by_look_halving'][4]) for r in atw)}; even {', '.join(pct(r['p_stopped_by_look_even'][4]) for r in atw)} by the last look.")
L.append(f"- **Even spending stops more dead rules by the last look:** {', '.join(pct(r['p_stopped_by_look_even'][4]) for r in dead)} against {', '.join(pct(r['p_stopped_by_look_halving'][4]) for r in dead)} at SR 0 (180 and 261 bets a year).")
L.append(f"- **Halving stops more early:** {', '.join(pct(r['p_stopped_by_look_halving'][1]) for r in dead)} against {', '.join(pct(r['p_stopped_by_look_even'][1]) for r in dead)} by 100 bets.")
L.append("- **By the operator's rule** (keep the one that stops more dead rules within the same 10%): **even spending.** The cost is that a dead rule is caught later. 800 bets is about four and a half years at 180 a year, and three at 261.")
FUNDED = "\n".join(L)

# ------------------------------------------------------------------ H3 and power
h3 = D['h3_selected']
L = [f"**An effect with no edge, published because its authors found t ≥ 2 over their sample, then put through the legs.**", f"- {h3['rows'][0]['runs']:,} runs a shape at {h3['bets_per_year']} bets a year, W {h3['w']:g}. About {pct(h3['rows'][0]['p_selected'])} of runs are \"published\".", "- Our years inside the authors' sample are their years, so they carry the same luck.", "", "| Shape | Published runs | Old design: the hold-out (inside the sample) as proof | New: in-sample replication passes | New: the proof passes | New: reaches the challenge decision |", "|---|---|---|---|---|---|"]
for r in h3['rows']:
    L.append(f"| {r['shape']} | {r['selected']:,} | **{pct(r['old_design_p_holdout_proof_passes'])}** | {pct(r['new_p_replication_in_sample_passes'])} | {pct(r['new_p_proof_passes'])} | **{pct(r['new_p_reach_decision'])}** |")
L.append("")
L.append("- **The old design passed a selected no-edge effect a quarter to a half of the time.** That confirms the second review's estimate for the D4 shape (about 45–50%).")
L.append("- **The new proof passes it at its nominal 5%.** The replication passes it almost always, because those years carry the authors' luck. That is why replication proves nothing.")
L.append("- **The forward check then stops a little of what is left.**")
L.append("")
L.append("**The proof's power** (the daily unit, 261 bets a year; simulated at VIF 1 with 20,000 runs, analytic at VIF 1.29):")
L.append("")
L.append("| True SR | 6.2 years, VIF 1 | 6.2 years, VIF 1.29 | 7.5 years, VIF 1 | 7.5 years, VIF 1.29 |")
L.append("|---|---|---|---|---|")
pw = [r for r in D['proof_power']['rows'] if r['bets_per_year'] == 261]


def gp(y, v, sr):
    r = [x for x in pw if x['proof_years'] == y and x['vif'] == v and x['true_sr'] == sr][0]
    return pct(r['p_pass_sim']) if v == 1 else pct0(r['p_pass_analytic'])


for sr in (0, 0.3, 0.6, 1.0, 1.5):
    L.append(f"| {sr:g} | {gp(6.2, 1, sr)} | {gp(6.2, 1.29, sr)} | {gp(7.5, 1, sr)} | {gp(7.5, 1.29, sr)} |")
r03 = [x for x in pw if x['true_sr'] == 0.3 and x['vif'] == 1]
L.append("")
L.append(f"**At a true SR of 0.3, a proof of 6.2–7.5 years passes {pct0(min(x['p_pass_sim'] for x in r03))}–{pct0(max(x['p_pass_sim'] for x in r03))} of the time.** No length we hold changes that much.")
H3POWER = "\n".join(L)

# ------------------------------------------------------------------ the route table
rt = D['route_table']
pay = {}
for r in P['rows']:
    pay.setdefault(round(r['mu'] * (12 * 21.75) ** 0.5, 2), {})[r['riskPct']] = r
daily = [x for x in wrows if x[0] == 1.0 and x[1] == 21.75][0]
reg_risk = daily[3][1]
L = []
L.append(f"**A portfolio on the daily unit** (one bet a weekday, σ 1.0):")
L.append(f"- proved on {rt['proof_years']:g} years (§2.4), with the replication on 4 in-sample years (the hold-out replication is not read, §2.9);")
L.append(f"- W = {rt['w']:g}; the forward floor is 50 days.")
L.append("- The SR estimate in each leg is drawn on the normal approximation with the VIF shown.")
L.append(f"- Pay is 07a §2's model at the registration's risk, {reg_risk:g}% a day (the W grid's best sizing without account rolling at this pace), 20,000 runs a row, at the same true SR.")
L.append("")
L.append("| True SR | Reaches the challenge decision, VIF 1 | VIF 1.29 | Months from registration to that decision | Then in 24 months: net payouts less fees, mean | Funded within 12 months | Challenges bought | Expected value of the route, VIF 1 (chance × pay) |")
L.append("|---|---|---|---|---|---|---|---|")
row = {(r['vif'], r['true_sr']): r for r in rt['rows']}
for sr in (0, 0.3, 0.6, 1.0, 1.5):
    a, b = row[(1, sr)], row[(1.29, sr)]
    w = pay[round(sr, 2)][reg_risk]['with_rebuys']
    m = w['net_usd_24m']['mean']
    L.append(f"| {sr:g} | {pct0(a['p_reach_decision'])} | {pct0(b['p_reach_decision'])} | about {rt['forward_months_floor']:.1f} | ${m:,} | {pct0(w['p_funded_by_12m'])} | {w['mean_challenges_bought_24m']:g} | ${int(a['p_reach_decision'] * m):,} |")
r0 = row[(1, 0)]
L.append("")
L.append(f"- **The months** are the forward test alone: 50 weekdays is {rt['forward_months_floor']:.1f} months, and two month-ends and ten weekends fall inside it. More if parity needs longer.")
L.append("  - **Before registration** come the review of this file, the January capture, OANDA's history depth and the operator's word.")
L.append("  - **The forward test also needs** the new engine able to paper-trade the portfolio.")
L.append("- **The no-edge row pays because §2's model pays luck** (re-buys and the 10% floor; 07a §2). It is not evidence; it is why only the proof counts.")
L.append(f"- **The forward check stops few no-edge rules after a passed proof:** the proof passes {pct(r0['p_proof'])} and the route {pct(r0['p_reach_decision'])} at VIF 1.")
L.append("- **Plainly:**")
for sr, words in ((0.3, None), (0.6, None), (0, None)):
    a = row[(1, sr)]['p_reach_decision']
    b = row[(1.29, sr)]['p_reach_decision']
    L.append(f"  - **At a true SR of {sr:g},** the route reaches the challenge about {pct0(a)} of the time at VIF 1, and {pct0(b)} at VIF 1.29.")
L.append("  - 08b's central for the portfolio is about −0.1 at the 58% haircut and about 0.4 at 26% (08b §8.3).")
L.append("  - The route's value lies almost all in the true SR, which only the proof can find out.")
ROUTE = "\n".join(L)

p = 'review/07c-proof-legs.md'
s = open(p).read()
for name, val in (('TSTAR', TSTAR), ('KILL', KILL), ('PORT', PORT), ('WGRID', WGRID), ('FUNDED', FUNDED), ('H3POWER', H3POWER), ('ROUTE', ROUTE)):
    pat = re.compile(r'(<!-- fill:' + name + r' -->\n).*?(<!-- /fill:' + name + r' -->)', re.S)
    assert len(pat.findall(s)) == 1, name
    s = pat.sub(lambda m: m.group(1) + val + "\n" + m.group(2), s)
open(p, 'w').write(s)
print('filled; W', W_FINAL, 'registration risk', reg_risk)
