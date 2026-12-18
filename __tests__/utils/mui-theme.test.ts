import { buildTheme } from "@/app/components/MuiThemeProvider";
import { alpha } from "@mui/material/styles";
import { expect, test } from "vitest";

test("variation palette colors support MUI color utilities in both modes", () => {
  for (const mode of ["light", "dark"] as const) {
    const theme = buildTheme(mode);

    for (const paletteName of ["variationLow", "variationHigh", "variationMedium"] as const) {
      const color = theme.palette[paletteName];
      expect(color.light).toMatch(/^#[0-9a-f]{6}$/i);
      expect(color.dark).toMatch(/^#[0-9a-f]{6}$/i);
      expect(() => alpha(color.light, 0.1)).not.toThrow();
      expect(() => alpha(color.dark, 0.1)).not.toThrow();
    }
  }
});
