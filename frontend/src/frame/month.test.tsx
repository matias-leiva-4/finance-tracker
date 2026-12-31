import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DashboardScreen } from "../dashboard/DashboardScreen";
import { mockMatchMedia, prefersReducedMotion } from "../test/matchMedia";
import { renderWithClient } from "../test/renderWithClient";
import {
  dashboardSummaryFixture,
  emptyMonthFixture,
  serveDashboard,
  type DashboardSummary,
} from "../test/server";
import { monthName } from "../format/chileTime";
import { monthHtml } from "./month";

const many: DashboardSummary = {
  month_total: 1_250_000,
  expense_count: 1204,
  category_totals: [
    { category: "Hogar", icon: "house", total: 900_000 },
    {
      // An icon this version does not know.
      category: '<img src=x> & "Cía"',
      icon: "nuevo" as "tag",
      total: 200_000,
    },
    { category: "Comida", icon: "utensils", total: 100_000 },
    { category: null, icon: "tag", total: 30_000 },
    { category: "Regalos", icon: "gift", total: 10_000 },
    { category: "Libros", icon: "book", total: 9_990 },
    { category: "Té", icon: "coffee", total: 10 },
  ],
};

/** The same tree, however each side wrote its text, its styles and the order of its attributes. */
function picture(html: string): string {
  const box = document.createElement("div");
  box.innerHTML = html;
  box.normalize();
  for (const element of Array.from(box.querySelectorAll("*"))) {
    const attributes = Array.from(element.attributes)
      .map(({ name, value }) => ({
        name,
        value: name === "style" ? value.replace(/\s|;$/g, "") : value,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
    for (const { name } of attributes) {
      element.removeAttribute(name);
    }
    for (const { name, value } of attributes) {
      element.setAttribute(name, value);
    }
  }
  return box.innerHTML;
}

describe("the month without React", () => {
  it.each([
    ["a month", dashboardSummaryFixture],
    ["an empty month", emptyMonthFixture],
    ["a long total, seven categories and an unsafe name", many],
  ])("is what React draws for %s", async (_, summary) => {
    mockMatchMedia(prefersReducedMotion);
    serveDashboard(200, summary);
    renderWithClient(<DashboardScreen onSignOut={() => {}} />);
    await waitFor(() =>
      expect(screen.getByRole("main")).toHaveAttribute("aria-busy", "false"),
    );

    const plain = picture(monthHtml(summary, monthName(new Date())));
    const react = picture(screen.getByRole("main").outerHTML);

    expect(plain).toBe(react);
    expect(plain).not.toContain("<img");
  });
});
