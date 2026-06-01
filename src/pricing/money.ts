import type { DiscountPercentage, ItemQuantity, PricePence } from "./types";

function assertFiniteNumber(value: number, name: string): void {
  if (!Number.isFinite(value)) {
    throw new TypeError(`${name} must be a finite number.`);
  }
}

function assertNonNegativeInteger(value: number, name: string): void {
  assertFiniteNumber(value, name);

  if (!Number.isInteger(value) || value < 0) {
    throw new RangeError(`${name} must be a non-negative integer.`);
  }
}

function assertPercentage(value: number): void {
  assertFiniteNumber(value, "percent");

  if (value < 0 || value > 100) {
    throw new RangeError("percent must be between 0 and 100.");
  }
}

export function poundsToPence(pounds: number): PricePence {
  assertFiniteNumber(pounds, "pounds");

  if (pounds < 0) {
    throw new RangeError("pounds must be zero or greater.");
  }

  return Math.round((pounds + Number.EPSILON) * 100);
}

export function penceToPounds(pence: PricePence): number {
  assertNonNegativeInteger(pence, "pence");
  return pence / 100;
}

export function roundPercentageDiscount(
  unitPricePence: PricePence,
  quantity: ItemQuantity,
  percent: DiscountPercentage,
): PricePence {
  assertNonNegativeInteger(unitPricePence, "unitPricePence");
  assertNonNegativeInteger(quantity, "quantity");
  assertPercentage(percent);

  return Math.round(unitPricePence * quantity * (percent / 100));
}
