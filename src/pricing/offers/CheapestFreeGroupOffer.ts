import type { Catalogue } from "../Catalogue";
import type {
  Basket,
  NonEmptyReadonlyArray,
  OfferQuantity,
  PricePence,
  ProductName,
} from "../types";
import {
  getCataloguePriceForOffer,
  getTotalQuantityForProduct,
  validateBasketQuantities,
} from "../validation";
import type { Offer, OfferApplicationResult } from "./Offer";

interface PriceBucket {
  readonly pricePence: PricePence;
  remainingQuantity: number;
}

export class CheapestFreeGroupOffer implements Offer {
  readonly type = "CHEAPEST_FREE_IN_GROUP";
  readonly affectedProductNames: readonly ProductName[];

  constructor(
    productNames: NonEmptyReadonlyArray<ProductName>,
    readonly groupSize: OfferQuantity,
  ) {
    if (productNames.length === 0) {
      throw new RangeError(
        "CheapestFreeGroupOffer: productNames must contain at least one product.",
      );
    }

    if (!Number.isInteger(groupSize) || groupSize <= 1) {
      throw new RangeError(
        `CheapestFreeGroupOffer: groupSize must be an integer greater than 1, got ${String(groupSize)}.`,
      );
    }

    this.affectedProductNames = [...new Set(productNames)];
  }

  apply(basket: Basket, catalogue: Catalogue): OfferApplicationResult {
    validateBasketQuantities(basket);

    const warnings: string[] = [];
    const priceBuckets: PriceBucket[] = [];

    for (const productName of this.affectedProductNames) {
      const { pricePence, warning } = getCataloguePriceForOffer(
        productName,
        catalogue,
        "CheapestFreeGroupOffer",
      );

      if (pricePence === undefined) {
        if (warning) {
          warnings.push(warning);
        }
        continue;
      }

      const totalQuantity = getTotalQuantityForProduct(basket, productName);

      if (totalQuantity > 0) {
        priceBuckets.push({
          pricePence,
          remainingQuantity: totalQuantity,
        });
      }
    }

    priceBuckets.sort((a, b) => b.pricePence - a.pricePence);

    const totalEligibleQuantity = priceBuckets.reduce(
      (sum, bucket) => sum + bucket.remainingQuantity,
      0,
    );

    const completeGroups = Math.floor(totalEligibleQuantity / this.groupSize);
    let discountPence = 0;

    for (let group = 0; group < completeGroups; group++) {
      let unitsNeeded = this.groupSize;
      let cheapestInGroup = 0;

      for (const bucket of priceBuckets) {
        if (unitsNeeded === 0) {
          break;
        }

        if (bucket.remainingQuantity === 0) {
          continue;
        }

        const unitsTaken = Math.min(bucket.remainingQuantity, unitsNeeded);
        bucket.remainingQuantity -= unitsTaken;
        unitsNeeded -= unitsTaken;
        cheapestInGroup = bucket.pricePence;
      }

      discountPence += cheapestInGroup;
    }

    return { discountPence, warnings };
  }
}
