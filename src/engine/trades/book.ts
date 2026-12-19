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

/**
 * A quotient within a billionth of a whole number is that number: 2345.7 / 0.05
 * is 46913.99999999999 in floating point, which a bare floor makes 46913.
 * The same tolerance as the lot rounding's (B4).
 */
const TOLERANCE = 1e-9;

function wholeSteps(price: number, step: number, book: Book): number {
  const quotient = price / step;
  const nearest = Math.round(quotient);
  if (Math.abs(quotient - nearest) <= TOLERANCE) return nearest;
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
  const inputs = { mid, spread, "price step": priceStep };
  for (const [name, value] of Object.entries(inputs)) {
    if (!isPositiveFinite(value)) {
      throw new Error(`trades: the ${name} ${String(value)} is not a positive finite number`);
    }
  }
  const raw = book === "ask" ? mid + spread / 2 : mid - spread / 2;
  const price = priceOf(wholeSteps(raw, priceStep, book), priceStep);
  if (!isPositiveFinite(price)) {
    throw new Error(
      `trades: the ${book} from mid ${String(mid)} and spread ${String(spread)} is not a positive price`
    );
  }
  return price;
}
