import { ROLE_RESONANCE_SKILLS } from "@/data/RoleResonanceSkills";
import { PlayerConfig } from "@/interfaces/player-config";
import { ResonanceSkill } from "@/interfaces/role-skill";
import { matchesRoleFilter, RoleFilter } from "@/utils/role-filter-utils";
import { roleImages } from "@/utils/role-image-utils";
import CheckBoxIcon from "@mui/icons-material/CheckBox";
import {
  Avatar,
  Box,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  ToggleButton,
  ToggleButtonGroup,
} from "@mui/material";
import Image from "next/image";

import { useState, type JSX } from "react";

interface RoleSkillSelectsProps {
  playerConfig: PlayerConfig;
  setRoleResonance: (role: string, resonance: number) => void;
}

export default function RoleSkillSelects(props: RoleSkillSelectsProps) {
  const { playerConfig, setRoleResonance } = props;
  const { roles: playerRoles } = playerConfig;
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");

  const visibleRoles = Object.entries(ROLE_RESONANCE_SKILLS).filter(([role]) =>
    matchesRoleFilter(playerRoles, role, roleFilter),
  );

  const handleResonanceLevelClick = (role: string, resonance: number) => {
    setRoleResonance(role, resonance);
  };

  const renderSkillText = (roleSkill: ResonanceSkill) => {
    const block = (keyPrefix: string, text: string): JSX.Element => (
      <span key={keyPrefix} className="mx-auto block text-center pt-1 max-sm:min-w-24">
        {text}
      </span>
    );

    const texts: any = [];

    const pdtSkill = roleSkill?.buyMore?.product;
    if (pdtSkill) {
      Object.entries(pdtSkill).map(([pdt, percent]) => {
        texts.push(block(`roleskilltext-pdt-${pdt}`, `${pdt}+${percent}%`));
      });
    }

    const citySkill = roleSkill?.buyMore?.city;
    if (citySkill) {
      Object.entries(citySkill).map(([city, percent]) => {
        texts.push(block(`roleskilltext-city-${city}`, `${city}特产+${percent}%`));
      });
    }

    const allSkill = roleSkill?.buyMore?.all;
    if (allSkill) {
      texts.push(block("roleskilltext-all", `所有交易品+${allSkill}%`));
    }

    const bargainSkills = roleSkill?.bargain;
    if (bargainSkills) {
      const {
        firstTrySuccessRate,
        afterFailedSuccessRate,
        bargainCount,
        bargainSuccessRate,
        bargainRate,
        raiseCount,
        raiseSuccessRate,
        raiseRate,
        afterFailedLessFatigue,
      } = bargainSkills;

      if (firstTrySuccessRate) {
        texts.push(block("roleskilltext-firstTrySuccessRate", `首次议价成功率+${firstTrySuccessRate}%`));
      }

      if (afterFailedSuccessRate) {
        texts.push(block("roleskilltext-afterFailedSuccessRate", `议价失败后下次成功率+${afterFailedSuccessRate}%`));
      }

      if (bargainCount) {
        texts.push(block("roleskilltext-bargainCount", `砍价次数+${bargainCount}`));
      }

      if (bargainSuccessRate) {
        texts.push(block("roleskilltext-bargainSuccessRate", `砍价成功率+${bargainSuccessRate}%`));
      }

      if (bargainRate) {
        texts.push(block("roleskilltext-bargainRate", `砍价幅度+${bargainRate}%`));
      }

      if (raiseCount) {
        texts.push(block("roleskilltext-raiseCount", `抬价次数+${raiseCount}`));
      }

      if (raiseSuccessRate) {
        texts.push(block("roleskilltext-raiseSuccessRate", `抬价成功率+${raiseSuccessRate}%`));
      }

      if (raiseRate) {
        texts.push(block("roleskilltext-raiseRate", `抬价幅度+${raiseRate}%`));
      }

      if (afterFailedLessFatigue) {
        texts.push(block("roleskilltext-afterFailedLessFatigue", `议价失败时增加的疲劳值-${afterFailedLessFatigue}`));
      }
    }

    const taxCutSkill = roleSkill?.taxCut;
    if (taxCutSkill) {
      const cityTaxCut = taxCutSkill.city;
      if (cityTaxCut) {
        Object.entries(cityTaxCut).map(([city, percentValue]) => {
          const percent = percentValue * 100;
          texts.push(block(`roleskilltext-taxCut-${city}`, `${city}税率${percent}%`));
        });
      }
    }

    const otherSkills = roleSkill?.other;
    if (otherSkills) {
      const { driveLessFatigue } = otherSkills;
      if (driveLessFatigue) {
        texts.push(block("roleskilltext-driveLessFatigue", `驾驶疲劳值-${driveLessFatigue}`));
      }
    }

    return texts;
  };

  // table of role skills per resonance level
  return (
    <Box>
      <Box className="flex items-center gap-2 px-2 py-2">
        <ToggleButtonGroup
          size="small"
          exclusive
          value={roleFilter}
          aria-label="乘员共振筛选"
          onChange={(_event, value: RoleFilter | null) => {
            if (value !== null) {
              setRoleFilter(value);
            }
          }}
        >
          <ToggleButton value="all">全部</ToggleButton>
          <ToggleButton value="filled">已填写</ToggleButton>
          <ToggleButton value="unfilled">未填写</ToggleButton>
          <ToggleButton value="buyMore">进货加成</ToggleButton>
          <ToggleButton value="bargain">议价加成</ToggleButton>
          <ToggleButton value="taxCut">税率</ToggleButton>
        </ToggleButtonGroup>
      </Box>
      <TableContainer className="w-full bg-white dark:bg-gray-800 max-w-6xl mx-auto">
        <Table>
          <TableHead>
            <TableRow>
              <TableCell align="center">乘员</TableCell>
              {[0, 1, 4, 5].map((resonance) => (
                <TableCell key={`resonance-${resonance}`} align="center">
                  共振{resonance}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>

          <TableBody>
            {visibleRoles.map(([role, resonanceSkills]) => (
              <TableRow key={`role-${role}`}>
                <TableCell scope="row" className="max-sm:p-1">
                  <Avatar className="mx-auto" alt={role}>
                    {roleImages[role] ? (
                      <Image src={roleImages[role]} alt={role} width={40} height={40} />
                    ) : (
                      <span>{role.slice(0, 1)}</span>
                    )}
                  </Avatar>
                  <span className="mx-auto block text-center pt-2">{role}</span>
                </TableCell>
                <TableCell scope="row" className="max-sm:p-1">
                  <Button
                    startIcon={(playerRoles?.[role]?.resonance ?? 0) === 0 ? <CheckBoxIcon /> : null}
                    onClick={() => handleResonanceLevelClick(role, 0)}
                    className="h-16"
                  >
                    无
                  </Button>
                </TableCell>

                {[1, 4, 5].map((resonanceLevel) => {
                  const key = `resonance-${role}-${resonanceLevel}`;
                  const roleSkills = resonanceSkills[resonanceLevel];
                  if (!roleSkills) {
                    return <TableCell key={key} align="center" className="max-sm:p-1"></TableCell>;
                  }

                  return (
                    <TableCell key={key} align="center" className="max-sm:p-1">
                      <Button
                        startIcon={(playerRoles?.[role]?.resonance ?? 0) === resonanceLevel ? <CheckBoxIcon /> : null}
                        onClick={() => handleResonanceLevelClick(role, resonanceLevel)}
                      >
                        <Box className="flex-col">{renderSkillText(roleSkills)}</Box>
                      </Button>
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
