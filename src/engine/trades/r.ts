/**
 * What R is (07 §13 F9). Both are reported, and the statistics use R_fill
 * (the operator's choice of 17 December):
 * - R_fill = net ÷ (|fill − stop| × lots × contract size): what the trade
 *   risked at its fill, on the lots it held;
 * - R_nom = net ÷ the planned risk amount (sizing.ts): what the rule set out
 *   to risk.
 *
 * They differ when the fill is not the reference, and when rounding down to
 * the lot step leaves less at risk than planned.
 *
 * Signs. Net is the trade's cash flow to the account after its costs, in the
 * profit currency: positive a gain, negative a loss. Both denominators are
 * positive, so R has net's sign. A stop taken at its level, with no costs,
 * is R_fill = −1 exactly (record.ts computes the gross in the same order).
 *
 * Neither is rounded: R is a ratio of floating-point numbers, kept whole for
 * the statistics, and may differ from the decimal sum by a few units in the
 * last place.
 */
import { isPositiveFinite } from "./intent";

export interface RFillInput {
  readonly net: number;
  readonly fillPrice: number;
  readonly stop: number;
  readonly lots: number;
  readonly contractSize: number;
}

/** |fill − stop| × lots × contract size: what a position risked at its fill, in the profit currency. */
export function riskAtFill(input: Omit<RFillInput, "net">): number {
  const inputs = {
    "fill price": input.fillPrice,
    stop: input.stop,
    lots: input.lots,
    "contract size": input.contractSize,
  };
  for (const [name, value] of Object.entries(inputs)) {
    if (!isPositiveFinite(value)) {
      throw new Error(`trades: R: the ${name} ${String(value)} is not a positive finite number`);
    }
  }
  const risk = Math.abs(input.fillPrice - input.stop) * input.lots * input.contractSize;
  if (!isPositiveFinite(risk)) {
    throw new Error(
      `trades: R: the risk at the fill comes to ${String(risk)}; a fill at the stop risks nothing, and R_fill has no value`
    );
  }
  return risk;
}

function ratio(net: number, denominator: number, name: string): number {
  if (!Number.isFinite(net)) throw new Error(`trades: R: the net ${String(net)} is not finite`);
  const r = net / denominator;
  if (!Number.isFinite(r)) throw new Error(`trades: R: ${name} comes to ${String(r)}`);
  return r;
}

/** R_fill: net ÷ (|fill − stop| × lots × contract size). Refuses a zero or non-finite denominator. */
export function rFill(input: RFillInput): number {
  return ratio(input.net, riskAtFill(input), "R_fill");
}

/** R_nom: net ÷ the planned risk amount. Refuses a planned risk that is not a positive finite amount. */
export function rNom(net: number, plannedRisk: number): number {
  if (!isPositiveFinite(plannedRisk)) {
    throw new Error(
      `trades: R: the planned risk ${String(plannedRisk)} is not a positive finite amount`
    );
  }
  return ratio(net, plannedRisk, "R_nom");
}
