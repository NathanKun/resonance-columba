"use client";

import { PaletteMode, ThemeProvider, createTheme, useMediaQuery } from "@mui/material";
import { green, grey, red } from "@mui/material/colors";
import { useEffect, useState } from "react";

declare module "@mui/material/styles" {
  interface Palette {
    variationLow: Palette["primary"];
    variationHigh: Palette["primary"];
    variationMedium: Palette["primary"];
  }

  interface PaletteOptions {
    variationLow?: PaletteOptions["primary"];
    variationHigh?: PaletteOptions["primary"];
    variationMedium?: PaletteOptions["primary"];
  }
}

declare module "@mui/material/Chip" {
  interface ChipPropsColorOverrides {
    variationLow: true;
    variationHigh: true;
    variationMedium: true;
  }
}

export type VariationColor = "variationLow" | "variationHigh" | "variationMedium";

export const buildTheme = (mode: PaletteMode) => {
  let theme = createTheme({
    palette: {
      mode,
    },
    typography: {
      fontSize: 12,
    },
  });

  // add custom colors
  theme = createTheme(theme, {
    palette: {
      variationLow: theme.palette.augmentColor({
        color: {
          main: red[500],
          // Use hex values: MUI color utilities do not accept CSS named colors in production.
          light: "#F08080",
          dark: "#8B0000",
        },
        name: "variationLow",
      }),
      variationHigh: theme.palette.augmentColor({
        color: {
          main: green[500],
          light: "#90EE90",
          dark: "#006400",
        },
        name: "variationHigh",
      }),
      variationMedium: theme.palette.augmentColor({
        color: {
          main: grey[500],
          light: "#D3D3D3",
          dark: "#A9A9A9",
        },
        name: "variationMedium",
      }),
    },
  });

  return theme;
};

export default function MuiThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState(buildTheme("light"));

  // https://mui.com/material-ui/customization/dark-mode/#system-preference
  const prefersDarkMode = useMediaQuery("(prefers-color-scheme: dark)");

  useEffect(() => {
    setTheme(buildTheme(prefersDarkMode ? "dark" : "light"));
  }, [prefersDarkMode]);

  return <ThemeProvider theme={theme}>{children}</ThemeProvider>;
}
