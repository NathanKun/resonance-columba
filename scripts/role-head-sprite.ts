import { createHash } from "crypto";
import { readFile, readdir, writeFile } from "fs/promises";
import path from "path";

export const ROLES_HEAD_DIR = "public/roles/head";
export const SPRITE_IMAGE_FILE = "public/roles/head-sprite.webp";
export const SPRITE_META_FILE = "data/role-head-sprite.json";

const COLUMNS = 11;
// avatars are displayed at 40px, twice that keeps them sharp on high density screens
const CELL_SIZE = 80;

export interface RoleHeadSpriteMeta {
  sourceHash: string;
  columns: number;
  rows: number;
  roles: string[];
}

const compareNames = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

const listRoles = async () =>
  (await readdir(ROLES_HEAD_DIR))
    .filter((file) => file.endsWith(".png"))
    .map((file) => file.replace(/\.png$/, ""))
    // locale independent order, so that every machine generates the same sprite
    .sort(compareNames);

const readHead = (role: string) => readFile(path.join(ROLES_HEAD_DIR, `${role}.png`));

/** Identifies the head images and the layout a sprite has been built from. */
export const getRoleHeadsHash = async () => {
  const hash = createHash("sha256").update(`${COLUMNS}x${CELL_SIZE}`);
  for (const role of await listRoles()) {
    hash.update(role).update(await readHead(role));
  }
  return hash.digest("hex");
};

/**
 * Merge all head images into one sprite, so that the avatars cost a single CDN request instead of one per role.
 * Does nothing when the sprite is up to date.
 */
export const buildRoleHeadSprite = async () => {
  const sourceHash = await getRoleHeadsHash();
  const currentMeta: RoleHeadSpriteMeta | null = await readFile(SPRITE_META_FILE, "utf-8")
    .then(JSON.parse)
    .catch(() => null);
  if (currentMeta?.sourceHash === sourceHash) {
    console.info("Role head sprite is up to date");
    return;
  }

  // only load the native dependency when there is something to build
  const { default: sharp } = await import("sharp");

  const roles = await listRoles();
  const rows = Math.ceil(roles.length / COLUMNS);
  const transparent = { r: 0, g: 0, b: 0, alpha: 0 };

  const cells = await Promise.all(
    roles.map(async (role, index) => ({
      input: await sharp(await readHead(role))
        .resize(CELL_SIZE, CELL_SIZE, { fit: "contain", background: transparent })
        .png()
        .toBuffer(),
      left: (index % COLUMNS) * CELL_SIZE,
      top: Math.floor(index / COLUMNS) * CELL_SIZE,
    })),
  );

  await sharp({
    create: { width: COLUMNS * CELL_SIZE, height: rows * CELL_SIZE, channels: 4, background: transparent },
  })
    .composite(cells)
    .webp({ quality: 80, alphaQuality: 90, effort: 6 })
    .toFile(SPRITE_IMAGE_FILE);

  const meta: RoleHeadSpriteMeta = { sourceHash, columns: COLUMNS, rows, roles };
  await writeFile(SPRITE_META_FILE, JSON.stringify(meta, null, 2) + "\n");

  console.info(`Built ${SPRITE_IMAGE_FILE} with ${roles.length} roles`);
};
