export type ProductName = string;

// Runtime validation enforces the numeric invariants on these semantic aliases.
export type PricePence = number;
export type ItemQuantity = number;
export type OfferQuantity = number;
export type DiscountPercentage = number;
export type NonEmptyReadonlyArray<T> = readonly [T, ...T[]];

export interface Product {
  readonly name: ProductName;
  readonly pricePence: PricePence;
}

export interface BasketItem {
  readonly productName: ProductName;
  readonly quantity: ItemQuantity;
}

export interface Basket {
  readonly items: readonly BasketItem[];
}

export interface PricingResult {
  readonly subtotal: number;
  readonly discount: number;
  readonly total: number;

  readonly subtotalPence: PricePence;
  readonly discountPence: PricePence;
  readonly totalPence: PricePence;
  readonly warnings: readonly string[];
}
