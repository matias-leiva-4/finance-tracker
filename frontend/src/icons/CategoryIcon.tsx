import { iconPath } from "./categoryIcons";
import { LineIcon } from "./LineIcon";

export function CategoryIcon({ icon }: { icon: string }) {
  return <LineIcon path={iconPath(icon)} />;
}
