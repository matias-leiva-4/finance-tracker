import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CategoryIcon } from "./CategoryIcon";
import { categoryIcons } from "./categoryIcons";

/** The fixed collection of the API contract (S13). */
const KEYS =
  "cart basket utensils bus fuel pill house bolt repeat bag ticket dumbbell book plane scissors tag gift heart paw baby phone wifi laptop music gamepad coffee shirt car coins wrench".split(
    " ",
  );

const drawing = (icon: string) => {
  const { container } = render(<CategoryIcon icon={icon} />);
  return container.querySelector("svg")!;
};

describe("the category icons", () => {
  it("are exactly the 30 of the contract, each with its own drawing", () => {
    expect(Object.keys(categoryIcons).sort()).toEqual([...KEYS].sort());
    expect(new Set(Object.values(categoryIcons)).size).toBe(30);
  });

  it.each(KEYS)("%s is drawn, and nobody hears it", (key) => {
    const svg = drawing(key);
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveAttribute("viewBox", "0 0 24 24");
    expect(svg.querySelector("path")).toHaveAttribute(
      "d",
      categoryIcons[key as keyof typeof categoryIcons],
    );
  });

  // "constructor" exists on every object: it must not pass for an icon.
  it.each(["rocket", "", "constructor"])(
    "shows the tag for the unknown key %j",
    (key) => {
      expect(drawing(key).querySelector("path")).toHaveAttribute(
        "d",
        categoryIcons.tag,
      );
    },
  );
});
