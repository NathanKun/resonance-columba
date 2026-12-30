import { ONEGRAPH_MULTI_CONFIG_STORAGE_KEY } from "@/hooks/useOnegraphMultiConfig";
import type { OnegraphMultiConfig } from "@/hooks/useOnegraphMultiConfig";
import { PlayerConfig } from "@/interfaces/player-config";
import {
  applyImportedOnegraphMultiConfig,
  applyImportedPlayerConfig,
  decodePlayerConfigCodePayload,
  encodePlayerConfigCode,
} from "@/utils/player-config-code";
import { Box, Button, Snackbar, Typography } from "@mui/material";
import { useState } from "react";
import { useLocalStorage } from "usehooks-ts";

interface PlayerConfigCodePanelProps {
  playerConfig: PlayerConfig;
  setPlayerConfig: (config: PlayerConfig) => void;
}

export default function PlayerConfigCodePanel(props: PlayerConfigCodePanelProps) {
  const { playerConfig, setPlayerConfig } = props;
  const [snackbar, setSnackbar] = useState({ open: false, text: "" });
  const [onegraphMultiConfig, setOnegraphMultiConfig] = useLocalStorage<OnegraphMultiConfig>(
    ONEGRAPH_MULTI_CONFIG_STORAGE_KEY,
    [],
    { initializeWithValue: false },
  );

  const openSnackbar = (text: string) => {
    setSnackbar({ open: true, text });
  };

  const handleExport = async () => {
    try {
      if (!navigator.clipboard) {
        throw new Error("Clipboard API unavailable");
      }
      const code = await encodePlayerConfigCode(playerConfig, onegraphMultiConfig);
      await navigator.clipboard.writeText(code);
      openSnackbar("已导出配置码到剪贴板");
    } catch (e) {
      console.error(e);
      openSnackbar("导出失败，请检查剪贴板权限");
    }
  };

  const friendlyImportError = (e: unknown): string => {
    const message = e instanceof Error ? e.message : String(e);
    if (message.includes("prefix") || message.includes("empty config code")) {
      return "导入失败：剪贴板中不是有效的配置码";
    }
    if (message.includes("corrupted or truncated")) {
      return "导入失败：配置码不完整或已损坏，请重新复制完整的配置码";
    }
    if (message.includes("invalid player config") || message.includes("non-empty object")) {
      return "导入失败：配置码内容无效";
    }
    if (message.includes("invalid onegraph multi config")) {
      return "导入失败：配置码内容无效";
    }
    return "导入失败，请检查剪贴板中的配置码";
  };

  const handleImport = async () => {
    try {
      if (!navigator.clipboard) {
        throw new Error("Clipboard API unavailable");
      }
      const code = await navigator.clipboard.readText();
      const imported = await decodePlayerConfigCodePayload(code);
      setPlayerConfig(applyImportedPlayerConfig(imported.playerConfig, playerConfig));
      const nextMultiConfig = applyImportedOnegraphMultiConfig(imported.onegraphMultiConfig, onegraphMultiConfig);
      if (nextMultiConfig !== onegraphMultiConfig) {
        setOnegraphMultiConfig(nextMultiConfig);
      }
      openSnackbar("已从剪贴板导入配置码");
    } catch (e) {
      console.error(e);
      openSnackbar(friendlyImportError(e));
    }
  };

  return (
    <>
      <Typography variant="body2" color="text.secondary" className="px-2 pb-2">
        导出会把当前个性化配置与一图流多配置压缩为配置码并复制到剪贴板；导入会覆盖当前个性化配置；配置码包含一图流多配置时，会覆盖当前的一图流多配置。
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
