import type { components } from "./schema";

/**
 * Fields the API contract (S13) has and schema.d.ts does not yet. Delete this file once the schema is generated
 * again, and take these types from `components["schemas"]`.
 */
export type CategoryTotal = components["schemas"]["CategoryTotal"] & {
  /** A key of the icon collection. "tag" for expenses without a category. */
  icon: string;
};

export type DashboardSummary = Omit<
  components["schemas"]["DashboardSummary"],
  "category_totals"
> & {
  expense_count: number;
  category_totals: CategoryTotal[];
};
