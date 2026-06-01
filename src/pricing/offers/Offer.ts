import type { Catalogue } from "../Catalogue";
import type { Basket, PricePence, ProductName } from "../types";

export interface OfferApplicationResult {
  readonly discountPence: PricePence;
  readonly warnings: readonly string[];
}

export interface Offer {
  readonly type: string;
  readonly affectedProductNames: readonly ProductName[];

  apply(basket: Basket, catalogue: Catalogue): OfferApplicationResult;
}
