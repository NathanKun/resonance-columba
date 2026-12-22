import type { CSSProperties } from "react";
import spriteMeta from "@/data/role-head-sprite.json";
import spriteImage from "/public/roles/head-sprite.webp";

// Both files are generated from public/roles/head by scripts/role-head-sprite.ts, run `pnpm build-role-sprite` after
// changing an image there. A single sprite is used because loading each avatar separately costs one CDN request each.

const { columns, rows, roles } = spriteMeta;

/** Styles which show the head of the role as background, or `null` if there is no image for this role. */
export const getRoleHeadStyle = (role: string): CSSProperties | null => {
  const index = roles.indexOf(role);
  if (index === -1) {
    return null;
  }

  const column = index % columns;
  const row = Math.floor(index / columns);

  return {
    backgroundImage: `url("${spriteImage.src}")`,
    backgroundSize: `${columns * 100}% ${rows * 100}%`,
    backgroundPosition: `${(column / (columns - 1)) * 100}% ${(row / (rows - 1)) * 100}%`,
  };
};
