import { categoryIcons } from "./categoryIcons";
import { LineIcon } from "./LineIcon";

const isKnown = (icon: string): icon is keyof typeof categoryIcons =>
  Object.hasOwn(categoryIcons, icon);

/** A category's icon by its key in the API. A key this version does not know shows the tag. */
export function CategoryIcon({ icon }: { icon: string }) {
  return <LineIcon path={categoryIcons[isKnown(icon) ? icon : "tag"]} />;
}
