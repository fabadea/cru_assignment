import { roundPercentageDiscount } from "../money";
import type { Catalogue } from "../Catalogue";
import type { Basket, DiscountPercentage, ProductName } from "../types";
import {
  getCataloguePriceForOffer,
  getTotalQuantityForProduct,
  validateBasketQuantities,
} from "../validation";
import type { Offer, OfferApplicationResult } from "./Offer";

export class PercentageDiscountOffer implements Offer {
  readonly type = "PERCENTAGE_DISCOUNT";
  readonly affectedProductNames: readonly ProductName[];

  constructor(
    readonly productName: ProductName,
    readonly percentage: DiscountPercentage,
  ) {
    if (!Number.isFinite(percentage) || percentage < 0 || percentage > 100) {
      throw new RangeError(
        `PercentageDiscountOffer: percentage must be between 0 and 100, got ${String(percentage)}.`,
      );
    }

    this.affectedProductNames = [productName];
  }

  apply(basket: Basket, catalogue: Catalogue): OfferApplicationResult {
    validateBasketQuantities(basket);

    const { pricePence, warning } = getCataloguePriceForOffer(
      this.productName,
      catalogue,
      "PercentageDiscountOffer",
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

    return {
      discountPence: roundPercentageDiscount(
        pricePence,
        totalQuantity,
        this.percentage,
      ),
      warnings: [],
    };
  }
}
