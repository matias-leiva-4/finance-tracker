import { mkdirSync, writeFileSync } from "node:fs";
import { loginAssets } from "./loginAssets.ts";

for (const { target, content } of loginAssets) {
  mkdirSync(new URL(".", target), { recursive: true });
  writeFileSync(target, await content());
}
