/**
 * The side of the book a fill takes (07 R2.1), and a side's price derived
 * from a mid and a spread (07 §13 F3).
 *
 * - An entry fills on the side that fills: a long buys at the ask, a short
 *   sells at the bid.
 * - An exit fills on the closing side: a long sells at the bid, a short buys
 *   at the ask.
 * - From a mid, the ask is the mid plus half the spread and the bid the mid
 *   less half. When that is not a whole number of price steps, it is rounded
 *   against the rule (F3): the ask up, the bid down.
 */
import { type Side, isPositiveFinite } from "./intent";

export type Book = "bid" | "ask";

/** The side an entry fills on: the ask for a long, the bid for a short. */
export function entryBook(side: Side): Book {
  return side === "long" ? "ask" : "bid";
}

/** The side an exit fills on: the bid for a long, the ask for a short. */
export function closingBook(side: Side): Book {
  return side === "long" ? "bid" : "ask";
}

/** The tolerance for `1 / step` being a whole number of steps per unit. */
const TOLERANCE = 1e-9;

/**
 * How far a quotient may lie from a whole number and still be it: a
 * billionth, or 8·ε·|q| where that is more, which is 8 to 16 units in the last
 * place of the quotient (a unit in the last place is above ε·|q|/2 and at most
 * ε·|q|).
 * 2345.7 / 0.05 is 46913.99999999999 in floating point, which a bare floor
 * makes 46913. Above 2^23 steps a double's spacing passes a billionth, so a
 * fixed tolerance would no longer catch such a quotient. At 1e9 steps this is
 * 1.8e-6 of a step, far below one, so it never moves a price by a step.
 * B4's lot rounding keeps a fixed 1e-9, which suits counts of lots.
 */
function tolerance(quotient: number): number {
  return Math.max(1e-9, Math.abs(quotient) * 8 * Number.EPSILON);
}

function wholeSteps(price: number, step: number, book: Book): number {
  const quotient = price / step;
  const nearest = Math.round(quotient);
  if (Math.abs(quotient - nearest) <= tolerance(quotient)) return nearest;
  return book === "ask" ? Math.ceil(quotient) : Math.floor(quotient);
}

/** `steps` × `step` as the decimal it stands for: 46914 steps of 0.05 is 2345.7, not 2345.7000000000003. */
function priceOf(steps: number, step: number): number {
  const perUnit = Math.round(1 / step);
  return Math.abs(perUnit * step - 1) <= TOLERANCE ? steps / perUnit : steps * step;
}

/**
 * `book`'s price from a mid price and the spread (ask − bid), on the price
 * step, rounded against the rule (F3). Refuses a mid, spread or step that is
 * not a positive finite number: a zero spread is a placeholder for missing
 * data (07 R2.8), never a measured one.
 */
export function bookPrice(mid: number, spread: number, book: Book, priceStep: number): number {
  refuseInputs({ mid, spread, "price step": priceStep });
  const raw = book === "ask" ? mid + spread / 2 : mid - spread / 2;
  return onStep(raw, book, priceStep, `from mid ${String(mid)} and spread ${String(spread)}`);
}

/**
 * The other side of the book from `price`, which is on `book`'s side, a whole
 * spread away and rounded against the rule (F3): from an ask, the bid below it
 * rounded down; from a bid, the ask above it rounded up. Refuses inputs as
 * `bookPrice` does.
 */
export function acrossSpread(price: number, spread: number, book: Book, priceStep: number): number {
  refuseInputs({ price, spread, "price step": priceStep });
  const other: Book = book === "ask" ? "bid" : "ask";
  const raw = book === "ask" ? price - spread : price + spread;
  return onStep(raw, other, priceStep, `across the spread ${String(spread)} from ${String(price)}`);
}

function refuseInputs(inputs: Readonly<Record<string, number>>): void {
  for (const [name, value] of Object.entries(inputs)) {
    if (!isPositiveFinite(value)) {
      throw new Error(`trades: the ${name} ${String(value)} is not a positive finite number`);
    }
  }
}

/** `raw` on `book`'s side of the step, rounded against the rule; refuses a price of zero or less. */
function onStep(raw: number, book: Book, priceStep: number, how: string): number {
  const price = priceOf(wholeSteps(raw, priceStep, book), priceStep);
  if (!isPositiveFinite(price)) {
    throw new Error(`trades: the ${book} ${how} is not a positive price`);
  }
  return price;
}
