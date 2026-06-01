import { describe, expect, it } from "vitest";

import type { Catalogue } from "../../src/pricing/Catalogue";
import type { Basket } from "../../src/pricing/types";
import { PricingInputError } from "../../src/pricing/errors";
import { BuyNGetMFreeOffer } from "../../src/pricing/offers/BuyNGetMFreeOffer";
import { CheapestFreeGroupOffer } from "../../src/pricing/offers/CheapestFreeGroupOffer";
import { PercentageDiscountOffer } from "../../src/pricing/offers/PercentageDiscountOffer";

const catalogue: Catalogue = {
  "Baked Beans": 99,
  Biscuits: 120,
  Sardines: 189,
  "Shampoo (Large)": 350,
  "Shampoo (Medium)": 250,
  "Shampoo (Small)": 200,
};

describe("PercentageDiscountOffer", () => {
  it("applies percentage discounts to all matching units", () => {
    const basket: Basket = {
      items: [{ productName: "Sardines", quantity: 4 }],
    };

    const offer = new PercentageDiscountOffer("Sardines", 25);

    expect(offer.apply(basket, catalogue)).toEqual({
      discountPence: 189,
      warnings: [],
    });
  });

  it("rounds half-penny percentage discounts to the nearest penny", () => {
    const basket: Basket = {
      items: [{ productName: "Sardines", quantity: 2 }],
    };

    const offer = new PercentageDiscountOffer("Sardines", 25);

    expect(offer.apply(basket, catalogue)).toEqual({
      discountPence: 95,
      warnings: [],
    });
  });

  it("sums quantity across multiple basket lines for the same product", () => {
    const basket: Basket = {
      items: [
        { productName: "Sardines", quantity: 1 },
        { productName: "Sardines", quantity: 2 },
      ],
    };

    const offer = new PercentageDiscountOffer("Sardines", 25);

    expect(offer.apply(basket, catalogue)).toEqual({
      discountPence: 142,
      warnings: [],
    });
  });

  it("returns a warning when the offer product is missing from the catalogue", () => {
    const basket: Basket = {
      items: [{ productName: "Missing Product", quantity: 2 }],
    };

    const offer = new PercentageDiscountOffer("Missing Product", 25);

    expect(offer.apply(basket, catalogue)).toEqual({
      discountPence: 0,
      warnings: [
        'PercentageDiscountOffer: product "Missing Product" is not in the catalogue and was skipped.',
      ],
    });
  });

  it("returns zero when the basket has no matching product", () => {
    const basket: Basket = {
      items: [{ productName: "Baked Beans", quantity: 2 }],
    };

    const offer = new PercentageDiscountOffer("Sardines", 25);

    expect(offer.apply(basket, catalogue)).toEqual({
      discountPence: 0,
      warnings: [],
    });
  });

  it("returns zero discount for a zero percent offer", () => {
    const basket: Basket = {
      items: [{ productName: "Sardines", quantity: 2 }],
    };

    const offer = new PercentageDiscountOffer("Sardines", 0);

    expect(offer.apply(basket, catalogue)).toEqual({
      discountPence: 0,
      warnings: [],
    });
  });

  it("rejects invalid percentages", () => {
    expect(() => new PercentageDiscountOffer("Sardines", -1)).toThrow(
      RangeError,
    );
    expect(() => new PercentageDiscountOffer("Sardines", Number.NaN)).toThrow(
      RangeError,
    );
    expect(() => new PercentageDiscountOffer("Sardines", 101)).toThrow(
      RangeError,
    );
  });

  it("rejects invalid basket quantities when applied directly", () => {
    const basket: Basket = {
      items: [{ productName: "Sardines", quantity: -1 }],
    };

    const offer = new PercentageDiscountOffer("Sardines", 25);

    expect(() => offer.apply(basket, catalogue)).toThrow(PricingInputError);
  });
});

describe("BuyNGetMFreeOffer", () => {
  it("rejects invalid buy or free quantities", () => {
    expect(() => new BuyNGetMFreeOffer("Baked Beans", 0, 1)).toThrow(
      RangeError,
    );
    expect(() => new BuyNGetMFreeOffer("Baked Beans", 2, 0)).toThrow(
      RangeError,
    );
    expect(() => new BuyNGetMFreeOffer("Baked Beans", 1.5, 1)).toThrow(
      RangeError,
    );
  });

  it("rejects invalid basket quantities when applied directly", () => {
    const basket: Basket = {
      items: [{ productName: "Baked Beans", quantity: 0 }],
    };

    const offer = new BuyNGetMFreeOffer("Baked Beans", 2, 1);

    expect(() => offer.apply(basket, catalogue)).toThrow(PricingInputError);
  });

  it("returns a warning when the offer product is missing from the catalogue", () => {
    const basket: Basket = {
      items: [{ productName: "Missing Product", quantity: 3 }],
    };

    const offer = new BuyNGetMFreeOffer("Missing Product", 2, 1);

    expect(offer.apply(basket, catalogue)).toEqual({
      discountPence: 0,
      warnings: [
        'BuyNGetMFreeOffer: product "Missing Product" is not in the catalogue and was skipped.',
      ],
    });
  });

  it("returns zero when the basket has no matching product", () => {
    const basket: Basket = {
      items: [{ productName: "Biscuits", quantity: 1 }],
    };

    const offer = new BuyNGetMFreeOffer("Baked Beans", 2, 1);

    expect(offer.apply(basket, catalogue)).toEqual({
      discountPence: 0,
      warnings: [],
    });
  });

  it("returns zero when there are fewer items than one complete buy two get one free group", () => {
    const basket: Basket = {
      items: [{ productName: "Baked Beans", quantity: 2 }],
    };

    const offer = new BuyNGetMFreeOffer("Baked Beans", 2, 1);

    expect(offer.apply(basket, catalogue)).toEqual({
      discountPence: 0,
      warnings: [],
    });
  });

  it("applies twice for two complete buy two get one free groups", () => {
    const basket: Basket = {
      items: [{ productName: "Baked Beans", quantity: 6 }],
    };

    const offer = new BuyNGetMFreeOffer("Baked Beans", 2, 1);

    expect(offer.apply(basket, catalogue)).toEqual({
      discountPence: 198,
      warnings: [],
    });
  });

  it("applies once for exactly one complete buy two get one free group", () => {
    const basket: Basket = {
      items: [{ productName: "Baked Beans", quantity: 3 }],
    };

    const offer = new BuyNGetMFreeOffer("Baked Beans", 2, 1);

    expect(offer.apply(basket, catalogue)).toEqual({
      discountPence: 99,
      warnings: [],
    });
  });

  it("applies once for four items in buy two get one free", () => {
    const basket: Basket = {
      items: [{ productName: "Baked Beans", quantity: 4 }],
    };

    const offer = new BuyNGetMFreeOffer("Baked Beans", 2, 1);

    expect(offer.apply(basket, catalogue)).toEqual({
      discountPence: 99,
      warnings: [],
    });
  });

  it("applies twice for seven items in buy two get one free", () => {
    const basket: Basket = {
      items: [{ productName: "Baked Beans", quantity: 7 }],
    };

    const offer = new BuyNGetMFreeOffer("Baked Beans", 2, 1);

    expect(offer.apply(basket, catalogue)).toEqual({
      discountPence: 198,
      warnings: [],
    });
  });

  it("applies three times for nine items in buy two get one free", () => {
    const basket: Basket = {
      items: [{ productName: "Baked Beans", quantity: 9 }],
    };

    const offer = new BuyNGetMFreeOffer("Baked Beans", 2, 1);

    expect(offer.apply(basket, catalogue)).toEqual({
      discountPence: 297,
      warnings: [],
    });
  });

  it("sums quantity across multiple basket lines for the same product", () => {
    const basket: Basket = {
      items: [
        { productName: "Baked Beans", quantity: 1 },
        { productName: "Baked Beans", quantity: 2 },
      ],
    };

    const offer = new BuyNGetMFreeOffer("Baked Beans", 2, 1);

    expect(offer.apply(basket, catalogue)).toEqual({
      discountPence: 99,
      warnings: [],
    });
  });
});

describe("CheapestFreeGroupOffer", () => {
  it("returns zero when fewer than one complete eligible group is present", () => {
    const basket: Basket = {
      items: [
        { productName: "Shampoo (Large)", quantity: 1 },
        { productName: "Shampoo (Small)", quantity: 1 },
      ],
    };

    const offer = new CheapestFreeGroupOffer(
      ["Shampoo (Large)", "Shampoo (Small)"],
      3,
    );

    expect(offer.apply(basket, catalogue)).toEqual({
      discountPence: 0,
      warnings: [],
    });
  });

  it("frees the cheapest item in a single complete eligible group", () => {
    const basket: Basket = {
      items: [
        { productName: "Shampoo (Large)", quantity: 1 },
        { productName: "Shampoo (Medium)", quantity: 1 },
        { productName: "Shampoo (Small)", quantity: 1 },
      ],
    };

    const offer = new CheapestFreeGroupOffer(
      ["Shampoo (Large)", "Shampoo (Medium)", "Shampoo (Small)"],
      3,
    );

    expect(offer.apply(basket, catalogue)).toEqual({
      discountPence: 200,
      warnings: [],
    });
  });

  it("maximises discount rather than freeing the globally cheapest eligible items", () => {
    const basket: Basket = {
      items: [
        { productName: "Shampoo (Large)", quantity: 3 },
        { productName: "Shampoo (Medium)", quantity: 1 },
        { productName: "Shampoo (Small)", quantity: 2 },
      ],
    };

    const offer = new CheapestFreeGroupOffer(
      ["Shampoo (Large)", "Shampoo (Medium)", "Shampoo (Small)"],
      3,
    );

    expect(offer.apply(basket, catalogue)).toEqual({
      discountPence: 550,
      warnings: [],
    });
  });

  it("ignores incomplete trailing groups", () => {
    const basket: Basket = {
      items: [
        { productName: "Shampoo (Large)", quantity: 3 },
        { productName: "Shampoo (Small)", quantity: 1 },
      ],
    };

    const offer = new CheapestFreeGroupOffer(
      ["Shampoo (Large)", "Shampoo (Small)"],
      3,
    );

    expect(offer.apply(basket, catalogue)).toEqual({
      discountPence: 350,
      warnings: [],
    });
  });

  it("ignores basket items outside the eligible product set", () => {
    const basket: Basket = {
      items: [
        { productName: "Shampoo (Large)", quantity: 3 },
        { productName: "Biscuits", quantity: 10 },
      ],
    };

    const offer = new CheapestFreeGroupOffer(["Shampoo (Large)"], 3);

    expect(offer.apply(basket, catalogue)).toEqual({
      discountPence: 350,
      warnings: [],
    });
  });

  it("warns once for each eligible catalogue miss and still prices valid products", () => {
    const basket: Basket = {
      items: [
        { productName: "Shampoo (Large)", quantity: 3 },
        { productName: "Shampoo (Ghost)", quantity: 2 },
      ],
    };

    const offer = new CheapestFreeGroupOffer(
      ["Shampoo (Large)", "Shampoo (Ghost)"],
      3,
    );

    expect(offer.apply(basket, catalogue)).toEqual({
      discountPence: 350,
      warnings: [
        'CheapestFreeGroupOffer: product "Shampoo (Ghost)" is not in the catalogue and was skipped.',
      ],
    });
  });

  it("deduplicates eligible product names before expanding unit prices", () => {
    const basket: Basket = {
      items: [{ productName: "Shampoo (Large)", quantity: 3 }],
    };

    const offer = new CheapestFreeGroupOffer(
      ["Shampoo (Large)", "Shampoo (Large)"],
      3,
    );

    expect(offer.apply(basket, catalogue)).toEqual({
      discountPence: 350,
      warnings: [],
    });
  });

  it("rejects invalid group sizes", () => {
    expect(() => new CheapestFreeGroupOffer(["Shampoo (Large)"], 1)).toThrow(
      RangeError,
    );
    expect(() => new CheapestFreeGroupOffer(["Shampoo (Large)"], 0)).toThrow(
      RangeError,
    );
  });

  it("rejects invalid basket quantities when applied directly", () => {
    const basket: Basket = {
      items: [{ productName: "Shampoo (Large)", quantity: -1 }],
    };

    const offer = new CheapestFreeGroupOffer(["Shampoo (Large)"], 3);

    expect(() => offer.apply(basket, catalogue)).toThrow(PricingInputError);
  });
});
