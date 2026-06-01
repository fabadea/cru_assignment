import type { Catalogue } from "../Catalogue";
import type { Basket, OfferQuantity, ProductName } from "../types";
import {
  getCataloguePriceForOffer,
  getTotalQuantityForProduct,
  validateBasketQuantities,
} from "../validation";
import type { Offer, OfferApplicationResult } from "./Offer";

export class BuyNGetMFreeOffer implements Offer {
  readonly type = "BUY_N_GET_M_FREE";
  readonly affectedProductNames: readonly ProductName[];

  constructor(
    readonly productName: ProductName,
    readonly buyQuantity: OfferQuantity,
    readonly freeQuantity: OfferQuantity,
  ) {
    if (!Number.isInteger(buyQuantity) || buyQuantity <= 0) {
      throw new RangeError(
        `BuyNGetMFreeOffer: buyQuantity must be a positive integer, got ${String(buyQuantity)}.`,
      );
    }

    if (!Number.isInteger(freeQuantity) || freeQuantity <= 0) {
      throw new RangeError(
        `BuyNGetMFreeOffer: freeQuantity must be a positive integer, got ${String(freeQuantity)}.`,
      );
    }

    this.affectedProductNames = [productName];
  }

  apply(basket: Basket, catalogue: Catalogue): OfferApplicationResult {
    validateBasketQuantities(basket);

    const { pricePence, warning } = getCataloguePriceForOffer(
      this.productName,
      catalogue,
      "BuyNGetMFreeOffer",
    );

    if (pricePence === undefined) {
      return {
        discountPence: 0,
        warnings: warning ? [warning] : [],
      };
    }

    const totalQuantity = getTotalQuantityForProduct(basket, this.productName);

    if (totalQuantity === 0) {
      return { discountPence: 0, warnings: [] };
    }

    const groupSize = this.buyQuantity + this.freeQuantity;
    const completeGroups = Math.floor(totalQuantity / groupSize);
    const freeItemCount = completeGroups * this.freeQuantity;
    const discountPence = freeItemCount * pricePence;

    return { discountPence, warnings: [] };
  }
}
