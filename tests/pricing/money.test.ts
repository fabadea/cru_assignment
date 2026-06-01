import { describe, expect, it } from "vitest";

import {
  penceToPounds,
  poundsToPence,
  roundPercentageDiscount,
} from "../../src/pricing/money";

describe("money", () => {
  describe("poundsToPence", () => {
    it("rounds decimal pounds to the nearest penny when converting to pence", () => {
      expect(poundsToPence(1.89)).toBe(189);
      expect(poundsToPence(1.2)).toBe(120);
      expect(poundsToPence(1.005)).toBe(101);
    });

    it("converts zero pounds to zero pence", () => {
      expect(poundsToPence(0)).toBe(0);
    });

    it("rejects negative pound amounts", () => {
      expect(() => poundsToPence(-0.01)).toThrow(RangeError);
    });

    it("rejects non-finite pound amounts", () => {
      expect(() => poundsToPence(NaN)).toThrow(TypeError);
      expect(() => poundsToPence(Infinity)).toThrow(TypeError);
    });
  });

  describe("penceToPounds", () => {
    it("converts integer pence to decimal pounds", () => {
      expect(penceToPounds(189)).toBe(1.89);
      expect(penceToPounds(0)).toBe(0);
    });

    it("rejects fractional pence amounts", () => {
      expect(() => penceToPounds(18.9)).toThrow(RangeError);
    });

    it("rejects negative pence amounts", () => {
      expect(() => penceToPounds(-1)).toThrow(RangeError);
    });

    it("rejects non-finite pence amounts", () => {
      expect(() => penceToPounds(NaN)).toThrow(TypeError);
    });
  });

  describe("roundPercentageDiscount", () => {
    it("rounds per-offer percentage discounts to the nearest penny", () => {
      // 2 sardines at £1.89, 25% off: 189 * 2 * 0.25 = 94.5 → rounds to 95
      expect(roundPercentageDiscount(189, 2, 25)).toBe(95);
    });

    it("returns zero discount for a zero quantity or zero percent", () => {
      expect(roundPercentageDiscount(189, 0, 25)).toBe(0);
      expect(roundPercentageDiscount(189, 2, 0)).toBe(0);
    });

    it("returns zero discount for a zero unit price", () => {
      expect(roundPercentageDiscount(0, 2, 25)).toBe(0);
    });

    it("applies a full discount at one hundred percent", () => {
      expect(roundPercentageDiscount(189, 1, 100)).toBe(189);
    });

    it("rejects out-of-range percentages", () => {
      expect(() => roundPercentageDiscount(189, 2, -1)).toThrow(RangeError);
      expect(() => roundPercentageDiscount(189, 2, 101)).toThrow(RangeError);
    });

    it("rejects non-finite discount inputs", () => {
      expect(() => roundPercentageDiscount(NaN, 2, 25)).toThrow(TypeError);
      expect(() => roundPercentageDiscount(189, NaN, 25)).toThrow(TypeError);
      expect(() => roundPercentageDiscount(189, 2, NaN)).toThrow(TypeError);
    });
  });
});
