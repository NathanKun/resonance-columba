import { buildRoleHeadSprite } from "./role-head-sprite";

buildRoleHeadSprite().catch((e) => {
  console.error(e);
  process.exit(1);
});
