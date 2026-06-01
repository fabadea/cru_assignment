import type { PricePence, ProductName } from "./types";

export type Catalogue = Readonly<Record<ProductName, PricePence>>;
