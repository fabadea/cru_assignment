# Basket Pricer

A small TypeScript pricing library for calculating the subtotal, discount and total for a supermarket basket.

The library accepts three inputs:

* a basket
* a catalogue
* a list of offers

It returns the undiscounted subtotal, total discount, final total and any warnings produced while applying offers.

This project is intentionally limited to the basket-pricing component. It does not manage basket state, expose an API, provide a web interface, connect to a database, or maintain catalogue/offer data.

## Quick start

Install dependencies:

```bash
npm install
```

Run the automated tests:

```bash
npm test
```

Run TypeScript checks:

```bash
npm run typecheck
```

Run the manual playground example:

```bash
npm run playground
```

Linting and formatting are also available:

```bash
npm run lint
npm run format
```

## Available scripts

```json
{
  "test": "vitest run",
  "test:watch": "vitest",
  "typecheck": "tsc --noEmit",
  "lint": "eslint .",
  "format": "prettier --write .",
  "playground": "tsx docs/playground.ts"
}
```

There is no build script because this is a private take-home submission rather than a published package. `npm run typecheck` verifies the TypeScript code without emitting compiled files.

## Example usage

```ts
import {
  priceBasket,
  BuyNGetMFreeOffer,
  PercentageDiscountOffer,
  type Basket,
  type Catalogue,
} from "./src";

const catalogue: Catalogue = {
  "Baked Beans": 99,
  Biscuits: 120,
  Sardines: 189,
};

const basket: Basket = {
  items: [
    { productName: "Baked Beans", quantity: 4 },
    { productName: "Biscuits", quantity: 1 },
  ],
};

const offers = [
  new BuyNGetMFreeOffer("Baked Beans", 2, 1),
  new PercentageDiscountOffer("Sardines", 25),
];

const result = priceBasket(basket, catalogue, offers);

console.log(result);
```

Output:

```ts
{
  subtotal: 5.16,
  discount: 0.99,
  total: 4.17,
  subtotalPence: 516,
  discountPence: 99,
  totalPence: 417,
  warnings: []
}
```

## Public API

The main public API is:

```ts
priceBasket(basket, catalogue, offers): PricingResult
```

The input types are:

```ts
interface Basket {
  readonly items: readonly BasketItem[];
}

interface BasketItem {
  readonly productName: string;
  readonly quantity: number;
}

type Catalogue = Readonly<Record<string, number>>;
```

Catalogue prices are represented in pence. For example:

```ts
const catalogue = {
  Sardines: 189,
};
```

represents Sardines priced at £1.89.

The result type is:

```ts
interface PricingResult {
  readonly subtotal: number;
  readonly discount: number;
  readonly total: number;

  readonly subtotalPence: number;
  readonly discountPence: number;
  readonly totalPence: number;

  readonly warnings: readonly string[];
}
```

The `subtotal`, `discount` and `total` fields are numeric pound values. They are not formatted display strings. For example, £1.20 is returned as `1.2`, not `"£1.20"`.

The pence fields are included for exact downstream calculations.

## Supported offers

The library currently includes three offer strategies.

### PercentageDiscountOffer

Applies a percentage discount to all matching units of a product.

```ts
new PercentageDiscountOffer("Sardines", 25);
```

For example:

```ts
2 x £1.89 x 25% = £0.945
```

This rounds to a £0.95 discount.

### BuyNGetMFreeOffer

Applies a buy-N-get-M-free offer to a single product.

```ts
new BuyNGetMFreeOffer("Baked Beans", 2, 1);
```

This represents “buy two, get one free”.

The first number is the paid quantity needed before free items are added. The second number is the number of free items in each complete group.

For example, `new BuyNGetMFreeOffer("Baked Beans", 2, 1)` creates groups of three items: two paid and one free.

Examples:

* 2 items: no discount
* 3 items: 1 free item
* 4 items: 1 free item
* 6 items: 2 free items
* 9 items: 3 free items

### CheapestFreeGroupOffer

Applies a grouped cheapest-free offer across a set of eligible products.

```ts
new CheapestFreeGroupOffer(
  ["Shampoo (Large)", "Shampoo (Medium)", "Shampoo (Small)"],
  3,
);
```

This represents “buy any three eligible items, get the cheapest one free”.

For the assignment example:

```ts
const basket = {
  items: [
    { productName: "Shampoo (Large)", quantity: 3 },
    { productName: "Shampoo (Medium)", quantity: 1 },
    { productName: "Shampoo (Small)", quantity: 2 },
  ],
};
```

with prices:

```ts
{
  "Shampoo (Large)": 350,
  "Shampoo (Medium)": 250,
  "Shampoo (Small)": 200,
}
```

the eligible prices are considered in descending order:

```ts
[350, 350, 350, 250, 200, 200]
```

The algorithm groups the highest-priced items first so that the customer receives the maximum valid discount:

```ts
[350, 350, 350] -> free 350
[250, 200, 200] -> free 200
```

Total discount:

```ts
550 pence = £5.50
```

This avoids the incorrect naive approach of simply freeing the two globally cheapest items.

## Running a manual example

The automated tests are the main way to verify the pricing rules, but a small manual playground is also included for quick inspection.

To run the playground:

```bash
npm run playground
```

The playground prices the three main assignment examples:

* Basket 1: Baked Beans x4, Biscuits x1
* Basket 2: Baked Beans x2, Biscuits x1, Sardines x2
* Shampoo basket: grouped cheapest-free offer

Expected output:

```ts
Basket 1
{
  subtotal: 5.16,
  discount: 0.99,
  total: 4.17,
  subtotalPence: 516,
  discountPence: 99,
  totalPence: 417,
  warnings: []
}

Basket 2
{
  subtotal: 6.96,
  discount: 0.95,
  total: 6.01,
  subtotalPence: 696,
  discountPence: 95,
  totalPence: 601,
  warnings: []
}

Shampoo basket
{
  subtotal: 17,
  discount: 5.5,
  total: 11.5,
  subtotalPence: 1700,
  discountPence: 550,
  totalPence: 1150,
  warnings: []
}
```

The playground file is only a manual usage example. The formal behavioural checks are covered by the automated tests.

## Design decisions

### Library, not application

The assignment asks for a reusable basket-pricer component. For that reason, this project is implemented as a small library.

It deliberately does not include:

* REST API
* web interface
* database
* basket mutation logic
* catalogue administration
* offer administration
* checkout workflow

The caller is responsible for providing the basket, catalogue and offers.

### Stateless pricing

`priceBasket` is stateless and deterministic. Given the same basket, catalogue and offers, it returns the same result.

The pricer does not mutate the basket, catalogue or offer inputs.

### Offer strategy pattern

Offers are modelled behind a shared `Offer` interface.

Each offer is responsible for calculating its own candidate discount and returning any warnings it produces.

This keeps the core pricer small and makes it possible to add new offer types without rewriting the pricing flow.

### Product identity

Products are identified by unique product name because the assignment defines products this way.

In a production supermarket system, I would expect this to become a SKU or product ID. Product names are not usually stable enough to be reliable identifiers over time.

## Money and rounding

All internal calculations use integer pence.

This avoids avoidable floating-point precision issues when calculating money.

Percentage discounts are rounded to the nearest penny using `Math.round`.

Rounding happens per offer. For example:

```ts
2 x £1.89 x 25% = £0.945
```

is rounded to:

```ts
£0.95
```

The final result exposes both numeric pound values and exact pence values.

## Validation and error handling

### Basket product missing from catalogue

If the basket contains a product that is not in the catalogue, pricing fails with a `PricingInputError`.

This is treated as invalid input because the subtotal cannot be calculated without a product price.

### Offer product missing from catalogue

If an offer references a product that is not in the catalogue, the offer is skipped and a warning is returned.

This is treated differently from a missing basket product because the assignment states that catalogue and offers are maintained by different teams, so stale offers may exist.

Example warning:

```ts
[
  'PercentageDiscountOffer: product "Missing Product" is not in the catalogue and was skipped.'
]
```

### Invalid quantities and prices

Basket quantities must be positive integers.

Catalogue prices must be non-negative integer pence values.

Invalid input fails clearly rather than being silently normalised.

## Multiple offers and overlap policy

The assignment states that products may have multiple offers, but it does not define offer stacking or priority rules.

This implementation uses the following policy:

* non-overlapping offers are applied together
* overlapping offers are not stacked on the same product units
* where offers overlap, the single best discount is applied
* a warning is returned to make the overlap visible

This avoids discounting the same units multiple times without an explicit business rule.

For production use, offer stacking and priority rules should be clarified with the pricing or product team.

## Assumptions

The following assumptions were made because the assignment does not fully define these behaviours:

1. Product names are unique and are used as product identifiers.
2. Catalogue prices are supplied in pence.
3. Basket quantities must be positive integers.
4. Catalogue prices must be non-negative integer pence values.
5. Missing basket products are invalid input.
6. Missing offer products are skipped with warnings.
7. Percentage discounts are rounded per offer to the nearest penny.
8. Non-overlapping offers can be applied together.
9. Overlapping offers do not stack; the best overlapping offer is applied.
10. The pricer is responsible only for pricing, not basket mutation or catalogue management.

## Testing

Run the full test suite with:

```bash
npm test
```

The tests cover:

* the assignment’s example baskets
* empty baskets
* products without offers
* percentage discount rounding
* buy-N-get-M-free repeated groups
* grouped cheapest-free discount maximisation
* missing catalogue products
* stale offers
* overlapping offers
* invalid quantities
* money conversion utilities

TypeScript checks can be run with:

```bash
npm run typecheck
```

## AI usage

LLM assistance was used during development.

All prompts used are recorded in `prompts.txt` in the order they were executed, as required by the take-home guidance.

The candidate remained responsible for architectural decisions, implementation choices, test coverage and final review.

## Production clarifications

Before using this in a production supermarket system, I would clarify the following:

* Should offers ever stack?
* Are some offers higher priority than others?
* Should offer conflicts return warnings, structured error codes, or both?
* Should products be identified by SKU rather than name?
* Should validation errors be thrown or returned as structured results?
* Should warnings use machine-readable codes?
* Should pricing support currencies other than GBP?
* Should rounding occur per item, per line, per offer, or at basket level for all offer types?
* How large can baskets be in expected use?
* Are there performance requirements for checkout or batch pricing?

These questions are outside the current assignment scope but would matter before production use.