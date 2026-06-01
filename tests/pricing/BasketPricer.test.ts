import { describe, expect, it } from "vitest";

import type { Catalogue } from "../../src/pricing/Catalogue";
import { priceBasket } from "../../src/pricing/BasketPricer";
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

describe("BasketPricer", () => {
  it("empty basket has zero subtotal, discount, and total", () => {
    expect(priceBasket({ items: [] }, catalogue, [])).toEqual({
      subtotal: 0,
      discount: 0,
      total: 0,
      subtotalPence: 0,
      discountPence: 0,
      totalPence: 0,
      warnings: [],
    });
  });

  it("single product without matching offers charges full price", () => {
    const basket: Basket = {
      items: [{ productName: "Biscuits", quantity: 1 }],
    };

    expect(
      priceBasket(basket, catalogue, [
        new PercentageDiscountOffer("Sardines", 25),
      ]),
    ).toEqual({
      subtotal: 1.2,
      discount: 0,
      total: 1.2,
      subtotalPence: 120,
      discountPence: 0,
      totalPence: 120,
      warnings: [],
    });
  });

  it("empty offers list returns full price as the total", () => {
    const basket: Basket = {
      items: [{ productName: "Sardines", quantity: 2 }],
    };

    expect(priceBasket(basket, catalogue, [])).toEqual({
      subtotal: 3.78,
      discount: 0,
      total: 3.78,
      subtotalPence: 378,
      discountPence: 0,
      totalPence: 378,
      warnings: [],
    });
  });

  it("buy two get one free with unaffected items returns expected totals", () => {
    const basket: Basket = {
      items: [
        { productName: "Baked Beans", quantity: 4 },
        { productName: "Biscuits", quantity: 1 },
      ],
    };

    expect(
      priceBasket(basket, catalogue, [
        new BuyNGetMFreeOffer("Baked Beans", 2, 1),
        new PercentageDiscountOffer("Sardines", 25),
      ]),
    ).toEqual({
      subtotal: 5.16,
      discount: 0.99,
      total: 4.17,
      subtotalPence: 516,
      discountPence: 99,
      totalPence: 417,
      warnings: [],
    });
  });

  it("buy two get one free and percentage discount return expected totals", () => {
    const basket: Basket = {
      items: [
        { productName: "Baked Beans", quantity: 2 },
        { productName: "Biscuits", quantity: 1 },
        { productName: "Sardines", quantity: 2 },
      ],
    };

    expect(
      priceBasket(basket, catalogue, [
        new BuyNGetMFreeOffer("Baked Beans", 2, 1),
        new PercentageDiscountOffer("Sardines", 25),
      ]),
    ).toEqual({
      subtotal: 6.96,
      discount: 0.95,
      total: 6.01,
      subtotalPence: 696,
      discountPence: 95,
      totalPence: 601,
      warnings: [],
    });
  });

  it("buy two get one free compounds correctly for six items", () => {
    const basket: Basket = {
      items: [{ productName: "Baked Beans", quantity: 6 }],
    };

    expect(
      priceBasket(basket, catalogue, [
        new BuyNGetMFreeOffer("Baked Beans", 2, 1),
      ]),
    ).toEqual({
      subtotal: 5.94,
      discount: 1.98,
      total: 3.96,
      subtotalPence: 594,
      discountPence: 198,
      totalPence: 396,
      warnings: [],
    });
  });

  it("shampoo basket returns the expected maximum grouped discount", () => {
    const basket: Basket = {
      items: [
        { productName: "Shampoo (Large)", quantity: 3 },
        { productName: "Shampoo (Medium)", quantity: 1 },
        { productName: "Shampoo (Small)", quantity: 2 },
      ],
    };

    expect(
      priceBasket(basket, catalogue, [
        new CheapestFreeGroupOffer(
          ["Shampoo (Large)", "Shampoo (Medium)", "Shampoo (Small)"],
          3,
        ),
      ]),
    ).toEqual({
      subtotal: 17,
      discount: 5.5,
      total: 11.5,
      subtotalPence: 1700,
      discountPence: 550,
      totalPence: 1150,
      warnings: [],
    });
  });

  it("multiple offers on different products both apply", () => {
    const basket: Basket = {
      items: [
        { productName: "Baked Beans", quantity: 3 },
        { productName: "Sardines", quantity: 2 },
      ],
    };

    expect(
      priceBasket(basket, catalogue, [
        new BuyNGetMFreeOffer("Baked Beans", 2, 1),
        new PercentageDiscountOffer("Sardines", 25),
      ]),
    ).toEqual({
      subtotal: 6.75,
      discount: 1.94,
      total: 4.81,
      subtotalPence: 675,
      discountPence: 194,
      totalPence: 481,
      warnings: [],
    });
  });

  it("multiple overlapping offers apply only the best single discount", () => {
    const basket: Basket = {
      items: [{ productName: "Baked Beans", quantity: 3 }],
    };

    expect(
      priceBasket(basket, catalogue, [
        new BuyNGetMFreeOffer("Baked Beans", 2, 1),
        new PercentageDiscountOffer("Baked Beans", 50),
      ]),
    ).toEqual({
      subtotal: 2.97,
      discount: 1.49,
      total: 1.48,
      subtotalPence: 297,
      discountPence: 149,
      totalPence: 148,
      warnings: [
        'Multiple overlapping offers affect "Baked Beans"; applied PERCENTAGE_DISCOUNT only and skipped 1 overlapping offer(s).',
      ],
    });
  });

  it("stale offer product is skipped with a warning", () => {
    const basket: Basket = {
      items: [{ productName: "Baked Beans", quantity: 1 }],
    };

    expect(
      priceBasket(basket, catalogue, [
        new PercentageDiscountOffer("Missing Product", 25),
      ]),
    ).toEqual({
      subtotal: 0.99,
      discount: 0,
      total: 0.99,
      subtotalPence: 99,
      discountPence: 0,
      totalPence: 99,
      warnings: [
        'PercentageDiscountOffer: product "Missing Product" is not in the catalogue and was skipped.',
      ],
    });
  });

  it("basket product missing from the catalogue fails with a pricing input error", () => {
    const basket: Basket = {
      items: [{ productName: "Missing Product", quantity: 1 }],
    };

    expect(() => priceBasket(basket, catalogue, [])).toThrow(PricingInputError);
    expect(() => priceBasket(basket, catalogue, [])).toThrow(
      'BasketPricer: product "Missing Product" is not in the catalogue.',
    );
  });

  it("subtotal is always the undiscounted sum regardless of offers", () => {
    const basket: Basket = {
      items: [{ productName: "Sardines", quantity: 2 }],
    };

    expect(
      priceBasket(basket, catalogue, [
        new PercentageDiscountOffer("Sardines", 100),
      ]),
    ).toMatchObject({
      subtotal: 3.78,
      subtotalPence: 378,
    });
  });

  it("overlapping full-discount offers still never produce a negative total", () => {
    const basket: Basket = {
      items: [{ productName: "Sardines", quantity: 2 }],
    };

    expect(
      priceBasket(basket, catalogue, [
        new PercentageDiscountOffer("Sardines", 100),
        new PercentageDiscountOffer("Sardines", 100),
      ]),
    ).toEqual({
      subtotal: 3.78,
      discount: 3.78,
      total: 0,
      subtotalPence: 378,
      discountPence: 378,
      totalPence: 0,
      warnings: [
        'Multiple overlapping offers affect "Sardines"; applied PERCENTAGE_DISCOUNT only and skipped 1 overlapping offer(s).',
      ],
    });
  });

  it("rejects zero or negative basket quantities", () => {
    expect(() =>
      priceBasket(
        { items: [{ productName: "Baked Beans", quantity: 0 }] },
        catalogue,
        [],
      ),
    ).toThrow(PricingInputError);

    expect(() =>
      priceBasket(
        { items: [{ productName: "Baked Beans", quantity: -1 }] },
        catalogue,
        [],
      ),
    ).toThrow(PricingInputError);
  });
});
