import { PlayerConfig } from "@/interfaces/player-config";
import {
  applyImportedPlayerConfig,
  decodePlayerConfigCode,
  encodePlayerConfigCode,
} from "@/utils/player-config-code";
import { Box, Button, Snackbar, Typography } from "@mui/material";
import { useState } from "react";

interface PlayerConfigCodePanelProps {
  playerConfig: PlayerConfig;
  setPlayerConfig: (config: PlayerConfig) => void;
}

export default function PlayerConfigCodePanel(props: PlayerConfigCodePanelProps) {
  const { playerConfig, setPlayerConfig } = props;
  const [snackbar, setSnackbar] = useState({ open: false, text: "" });

  const openSnackbar = (text: string) => {
    setSnackbar({ open: true, text });
  };

  const handleExport = async () => {
    try {
      if (!navigator.clipboard) {
        throw new Error("Clipboard API unavailable");
      }
      const code = await encodePlayerConfigCode(playerConfig);
      await navigator.clipboard.writeText(code);
      openSnackbar("已导出配置码到剪贴板");
    } catch (e) {
      console.error(e);
      openSnackbar("导出失败，请检查剪贴板权限");
    }
  };

  const handleImport = async () => {
    try {
      if (!navigator.clipboard) {
        throw new Error("Clipboard API unavailable");
      }
      const code = await navigator.clipboard.readText();
      const imported = await decodePlayerConfigCode(code);
      setPlayerConfig(applyImportedPlayerConfig(imported, playerConfig));
      openSnackbar("已从剪贴板导入配置码");
    } catch (e) {
      console.error(e);
      openSnackbar("导入失败，请检查剪贴板中的配置码");
    }
  };

  return (
    <>
      <Typography variant="body2" color="text.secondary" className="px-2 pb-2">
        导出会把当前个性化配置压缩为配置码并复制到剪贴板；导入会覆盖当前个性化配置。
      </Typography>
      <Box className="flex justify-start flex-wrap items-center gap-2 px-2">
        <Button variant="outlined" onClick={handleExport}>
          导出配置码到剪贴板
        </Button>
        <Button variant="outlined" onClick={handleImport}>
          从剪贴板导入配置码
        </Button>
      </Box>
      <Snackbar
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        open={snackbar.open}
        autoHideDuration={3000}
        message={snackbar.text}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
      />
    </>
  );
}
