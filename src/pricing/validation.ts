import type { Catalogue } from "./Catalogue";
import { PricingInputError } from "./errors";
import type { Basket, PricePence, ProductName } from "./types";

export function assertNonNegativeInteger(value: number, name: string): void {
  if (!Number.isFinite(value) || !Number.isInteger(value) || value < 0) {
    throw new PricingInputError(`${name} must be a non-negative integer.`);
  }
}

export function assertPositiveInteger(value: number, name: string): void {
  if (!Number.isFinite(value) || !Number.isInteger(value) || value <= 0) {
    throw new PricingInputError(`${name} must be a positive integer.`);
  }
}

export function validateBasketQuantities(basket: Basket): void {
  for (const item of basket.items) {
    assertPositiveInteger(
      item.quantity,
      `Basket quantity for "${item.productName}"`,
    );
  }
}

export function getCataloguePriceOrThrow(
  productName: ProductName,
  catalogue: Catalogue,
  context: string,
): PricePence {
  const pricePence = catalogue[productName];

  if (pricePence === undefined) {
    throw new PricingInputError(
      `${context}: product "${productName}" is not in the catalogue.`,
    );
  }

  assertNonNegativeInteger(pricePence, `Catalogue price for "${productName}"`);

  return pricePence;
}

export function getCataloguePriceForOffer(
  productName: ProductName,
  catalogue: Catalogue,
  offerName: string,
): { pricePence?: PricePence; warning?: string } {
  const pricePence = catalogue[productName];

  if (pricePence === undefined) {
    return {
      warning: `${offerName}: product "${productName}" is not in the catalogue and was skipped.`,
    };
  }

  assertNonNegativeInteger(pricePence, `Catalogue price for "${productName}"`);

  return { pricePence };
}

export function getTotalQuantityForProduct(
  basket: Basket,
  productName: ProductName,
): number {
  return basket.items
    .filter((item) => item.productName === productName)
    .reduce((sum, item) => sum + item.quantity, 0);
}
