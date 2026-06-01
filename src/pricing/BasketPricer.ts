import type { Catalogue } from "./Catalogue";
import { penceToPounds } from "./money";
import type { Offer, OfferApplicationResult } from "./offers/Offer";
import type {
  Basket,
  BasketItem,
  PricePence,
  PricingResult,
  ProductName,
} from "./types";
import {
  assertNonNegativeInteger,
  getCataloguePriceOrThrow,
  validateBasketQuantities,
} from "./validation";

interface EvaluatedOffer {
  readonly offer: Offer;
  readonly result: OfferApplicationResult;
  readonly index: number;
}

function getBasketItemPricePence(
  item: BasketItem,
  catalogue: Catalogue,
): PricePence {
  return getCataloguePriceOrThrow(item.productName, catalogue, "BasketPricer");
}

function productSetsOverlap(
  left: readonly ProductName[],
  right: readonly ProductName[],
): boolean {
  return left.some((productName) => right.includes(productName));
}

function affectedProductsForGroup(group: readonly EvaluatedOffer[]): string {
  const productNames = [
    ...new Set(
      group.flatMap((evaluated) => evaluated.offer.affectedProductNames),
    ),
  ];

  return productNames.map((productName) => `"${productName}"`).join(", ");
}

function groupOverlappingOffers(
  evaluatedOffers: readonly EvaluatedOffer[],
): EvaluatedOffer[][] {
  const groups: EvaluatedOffer[][] = [];

  for (const evaluatedOffer of evaluatedOffers) {
    const overlappingGroupIndexes = groups
      .map((group, index) =>
        group.some((existingOffer) =>
          productSetsOverlap(
            existingOffer.offer.affectedProductNames,
            evaluatedOffer.offer.affectedProductNames,
          ),
        )
          ? index
          : -1,
      )
      .filter((index): index is number => index !== -1);

    if (overlappingGroupIndexes.length === 0) {
      groups.push([evaluatedOffer]);
      continue;
    }

    const firstGroupIndex = overlappingGroupIndexes[0];

    if (firstGroupIndex === undefined) {
      throw new Error("Expected overlapping group");
    }

    const otherGroupIndexes = overlappingGroupIndexes.slice(1);

    const firstGroup = groups[firstGroupIndex];

    if (firstGroup === undefined) {
      throw new Error("Expected first overlapping group to exist");
    }

    const otherGroups: EvaluatedOffer[][] = otherGroupIndexes.map((index) => {
      const group = groups[index];
      if (group === undefined) {
        throw new Error("Expected overlapping group to exist");
      }

      return group;
    });

    const mergedGroup = [
      ...firstGroup,
      evaluatedOffer,
      ...otherGroups.flatMap((group) => group),
    ];

    groups[firstGroupIndex] = mergedGroup;

    for (const index of otherGroupIndexes.sort((a, b) => b - a)) {
      groups.splice(index, 1);
    }
  }

  return groups;
}

function selectBestOfferFromGroup(
  group: readonly EvaluatedOffer[],
  warnings: string[],
): EvaluatedOffer {
  const bestOffer = group.reduce((best, current) => {
    if (current.result.discountPence > best.result.discountPence) {
      return current;
    }

    return best;
  });

  if (group.length > 1) {
    warnings.push(
      `Multiple overlapping offers affect ${affectedProductsForGroup(
        group,
      )}; applied ${bestOffer.offer.type} only and skipped ${String(
        group.length - 1,
      )} overlapping offer(s).`,
    );
  }

  return bestOffer;
}

export function priceBasket(
  basket: Basket,
  catalogue: Catalogue,
  offers: readonly Offer[],
): PricingResult {
  validateBasketQuantities(basket);

  let subtotalPence = 0;

  for (const item of basket.items) {
    subtotalPence += item.quantity * getBasketItemPricePence(item, catalogue);
  }

  const warnings: string[] = [];

  const evaluatedOffers = offers.map((offer, index): EvaluatedOffer => {
    const result = offer.apply(basket, catalogue);
    assertNonNegativeInteger(result.discountPence, "Offer discountPence");

    warnings.push(...result.warnings);

    return {
      offer,
      result,
      index,
    };
  });

  const offerGroups = groupOverlappingOffers(evaluatedOffers);

  const rawDiscountPence = offerGroups.reduce((sum, group) => {
    const bestOffer = selectBestOfferFromGroup(group, warnings);
    return sum + bestOffer.result.discountPence;
  }, 0);

  const discountPence = Math.min(subtotalPence, rawDiscountPence);
  const totalPence = subtotalPence - discountPence;

  return {
    subtotal: penceToPounds(subtotalPence),
    discount: penceToPounds(discountPence),
    total: penceToPounds(totalPence),
    subtotalPence,
    discountPence,
    totalPence,
    warnings,
  };
}
