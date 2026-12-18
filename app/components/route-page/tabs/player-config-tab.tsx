import { CITIES, CITY_WITH_PRESTIGE, CityName } from "@/data/Cities";
import { PlayerConfig } from "@/interfaces/player-config";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { Box, Typography } from "@mui/material";
import Accordion from "@mui/material/Accordion";
import AccordionDetails from "@mui/material/AccordionDetails";
import AccordionSummary from "@mui/material/AccordionSummary";
import Paper from "@mui/material/Paper";
import { SetStateAction } from "react";
import MultipleSelect from "../../prices-table/multiple-select";
import BargainInputs from "../bargain-inputs";
import BuyMoreConfig from "../buy-more-config";
import GameEventConfigPanel from "../game-event-config-panel";
import NumberInput from "../number-input";
import PlayerConfigCodePanel from "../player-config-code-panel";
import ProductUnlockSelect from "../product-unlock-select";
import RoleSkillSelects from "../role-skill-selects";
import SyncPlayerConfigPanel from "../sync-player-config-panel";
import WulinBonusConfig from "../wulin-bonus-config";

interface PlayerConfigTabProps {
  playerConfig: PlayerConfig;
  onPlayerConfigChange: (field: string, value: any) => void;
  setPlayerConfig: (updater: SetStateAction<PlayerConfig>) => void;
  setRoleResonance: (role: string, resonance: number) => void;
  setProductUnlock: (newConfig: { [pdtName: string]: boolean }) => void;
  uploadPlayerConfig: (config: PlayerConfig) => Promise<boolean>;
  downloadPlayerConfig: (nanoid: string) => Promise<boolean>;
  onGoBargainChange: (field: string, value: number) => void;
  setGameEvent: (eventName: string, activated: boolean) => void;
}

export default function PlayerConfigTab(props: PlayerConfigTabProps) {
  const {
    playerConfig,
    onPlayerConfigChange,
    setPlayerConfig,
    onGoBargainChange,
    setRoleResonance,
    setProductUnlock,
    downloadPlayerConfig,
    uploadPlayerConfig,
    setGameEvent,
  } = props;

  const onPrestigeChange = (city: CityName, value: number) => {
    if (!isNaN(value)) {
      onPlayerConfigChange("prestige", { ...playerConfig.prestige, [city]: value });
    }
  };

  return (
    <Paper
      className="p-6 max-sm:px-0 max-w-4xl mx-auto my-4 w-full box-border"
      sx={{
        "& .MuiFormControl-root": {
          width: "10rem",
          margin: "0.5rem",
        },
      }}
    >
      <Box className="m-4">
        <Typography className="p-2">无垠号</Typography>
        <NumberInput
          label="货舱大小"
          min={100}
          max={3000}
          defaultValue={500}
          type="integer"
          value={playerConfig.maxLot}
          setValue={(newValue) => onPlayerConfigChange("maxLot", newValue)}
        />
        <NumberInput
          label="贸易等级"
          min={1}
          max={99}
          defaultValue={10}
          type="integer"
          value={playerConfig.tradeLevel}
          setValue={(newValue) => onPlayerConfigChange("tradeLevel", newValue)}
        />
      </Box>

      <Box className="m-4">
        <Typography className="p-2">
          声望等级：影响税收与单票商品购入量。附属城市声望跟随主城。
          <span className="text-sm text-gray-500 dark:text-gray-400">
            武林源的声望等级不影响计算效果（计算时始终按 0 级处理）。
          </span>
        </Typography>
        {CITY_WITH_PRESTIGE.map((city) => (
          <NumberInput
            key={"prestige-input" + city}
            label={city}
            min={0}
            max={20}
            defaultValue={1}
            type="integer"
            value={playerConfig.prestige[city]}
            setValue={(newValue) => onPrestigeChange(city, newValue)}
          />
        ))}
      </Box>

      <Box className="m-4">
        <Typography className="p-2">议价</Typography>
        <BargainInputs barginConfig={playerConfig.bargain} onBargainChange={onGoBargainChange} />
      </Box>

      <Box className="m-4">
        <Accordion>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Typography>乘员共振</Typography>
          </AccordionSummary>
          <AccordionDetails className="p-0">
            <RoleSkillSelects playerConfig={playerConfig} setRoleResonance={setRoleResonance} />
          </AccordionDetails>
        </Accordion>
      </Box>

      <Box className="m-4">
        <Accordion>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Typography>商品解锁</Typography>
          </AccordionSummary>
          <AccordionDetails className="p-0">
            <ProductUnlockSelect playerConfig={playerConfig} setProductUnlock={setProductUnlock} />
          </AccordionDetails>
        </Accordion>
      </Box>

      <Box className="m-4">
        <Typography className="p-2">排除城市：被排除的城市不会出现在线路计算中。</Typography>
        <MultipleSelect
          label="排除城市"
          name="excludedCities"
          allOptions={CITIES}
          selectedOptions={playerConfig.excludedCities}
          handleChange={(selected: CityName[]) => onPlayerConfigChange("excludedCities", selected)}
        />
      </Box>

      <Box className="m-4">
        <Typography className="p-2">进货量加成</Typography>
        <BuyMoreConfig playerConfig={playerConfig} onPlayerConfigChange={onPlayerConfigChange} />
      </Box>

      <Box className="m-4">
        <Accordion>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Typography>常驻活动</Typography>
          </AccordionSummary>
          <AccordionDetails className="p-0">
            <GameEventConfigPanel playerConfig={playerConfig} setGameEvent={setGameEvent} />
          </AccordionDetails>
        </Accordion>
        <Accordion>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Typography>武林源加成</Typography>
          </AccordionSummary>
          <AccordionDetails className="p-0">
            <WulinBonusConfig playerConfig={playerConfig} onPlayerConfigChange={onPlayerConfigChange} />
          </AccordionDetails>
        </Accordion>
      </Box>

      <Box className="m-4">
        <Typography className="p-2">数据同步</Typography>
        <SyncPlayerConfigPanel
          playerConfig={playerConfig}
          setPlayerConfig={setPlayerConfig}
          downloadPlayerConfig={downloadPlayerConfig}
          uploadPlayerConfig={uploadPlayerConfig}
        />
      </Box>

      <Box className="m-4">
        <Typography className="p-2">导入 / 导出配置码</Typography>
        <PlayerConfigCodePanel playerConfig={playerConfig} setPlayerConfig={setPlayerConfig} />
      </Box>
    </Paper>
  );
}
