import type { Rank } from '@/domain/types';

/** 九级职级阶梯（游戏抽象，不对应现实职务职级）。 */
export const RANK_NAMES: Record<Rank, string> = {
  0: '普通科员',
  1: '副科级',
  2: '正科级',
  3: '副处级',
  4: '正处级',
  5: '副厅级',
  6: '正厅级',
  7: '副部级',
  8: '正部级',
};

export const RANK_ORDER: Rank[] = [0, 1, 2, 3, 4, 5, 6, 7, 8];

export const RANK_DESCRIPTIONS: Record<Rank, string> = {
  0: '在具体业务与基层一线积累经验，把每件小事办扎实。',
  1: '开始承担小组统筹与专项任务，学习把事做成、把队伍带好。',
  2: '负责一个科室或乡镇综合部门，需要独立面对多目标权衡。',
  3: '进入县域或区域项目管理层，责任范围由“做事”转向“成事”。',
  4: '主政一个部门或处室，财政、民生与队伍都要纳入考量。',
  5: '在更高层面分管重要领域，需要处理跨部门、跨区域的复杂议题。',
  6: '负责一个地市或省级部门的综合工作，长期效果与短期压力并重。',
  7: '参与省域或跨领域治理，决策影响面更广，容错空间更小。',
  8: '承担国家层面综合公共事务，需要在多重约束中把握长期方向。',
};

export const RANK_STAGE_LABELS: Record<'early' | 'middle' | 'senior' | 'top', string> = {
  early: '基层成长期（0–2级）',
  middle: '县域与处级成长期（3–4级）',
  senior: '厅级担当期（5–6级）',
  top: '省部级治理期（7–8级）',
};

export function rankStage(rank: Rank): 'early' | 'middle' | 'senior' | 'top' {
  if (rank <= 2) return 'early';
  if (rank <= 4) return 'middle';
  if (rank <= 6) return 'senior';
  return 'top';
}
