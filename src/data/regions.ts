import type { FocusId, Governance, InitialScopeId } from '@/domain/types';

export type RegionLevel = 'county' | 'district' | 'city' | 'province' | 'national';

export interface RegionDef {
  id: string;
  name: string;
  level: RegionLevel;
  levelLabel: string;
  scenario: string;
  scenarioName: string;
  description: string;
  baseline: Governance;
  needs: Record<FocusId, number>;
  focusAdvice: string;
}

/**
 * 虚构工作地区与治理情景。治理指数均为游戏内虚构指数，不引用现实地区数据。
 * needs 表示年度工作重点与该地区当期需求的匹配度（>1 为更契合）。
 */
export const REGIONS: Record<string, RegionDef> = {
  qinglan: {
    id: 'qinglan',
    name: '青岚县',
    level: 'county',
    levelLabel: '县域',
    scenario: 'industrial_transition',
    scenarioName: '产业转型地区',
    description: '传统加工产业比重大，年轻劳动力外流，县里正寻找新的产业支点，财政和生态都承受着转型压力。',
    baseline: { economy: 46, livelihood: 46, fiscal: 42, socialTrust: 48, ecology: 58 },
    needs: { economy: 1.25, publicservice: 1.05, fiscal: 1.15, grassroots: 1.1, institution: 1.0, learning: 1.0 },
    focusAdvice: '产业转型与财政承压并存，经济发展和财政稳健更容易切中当地需求。',
  },
  songxi: {
    id: 'songxi',
    name: '松溪县',
    level: 'county',
    levelLabel: '县域',
    scenario: 'resource',
    scenarioName: '资源型地区',
    description: '矿产资源曾带来可观收入，也留下生态欠账。资源价格波动时，就业和财政都会跟着起伏。',
    baseline: { economy: 54, livelihood: 44, fiscal: 48, socialTrust: 46, ecology: 38 },
    needs: { economy: 1.05, publicservice: 1.15, fiscal: 1.2, grassroots: 1.05, institution: 0.95, learning: 1.0 },
    focusAdvice: '财政缓冲相对较好，但生态与民生短板明显；公共服务、财政稳健和基层治理更有空间。',
  },
  linhe: {
    id: 'linhe',
    name: '临河县',
    level: 'county',
    levelLabel: '县域',
    scenario: 'aging',
    scenarioName: '人口老龄化地区',
    description: '青壮年外出务工，留守老人和儿童比例高。养老服务、医疗可及性与照护人手都不宽裕。',
    baseline: { economy: 42, livelihood: 42, fiscal: 40, socialTrust: 47, ecology: 55 },
    needs: { economy: 1.0, publicservice: 1.3, fiscal: 1.15, grassroots: 1.15, institution: 0.95, learning: 1.05 },
    focusAdvice: '民生服务缺口最突出，公共服务和基层治理能直接回应当地需求。',
  },
  yunqi: {
    id: 'yunqi',
    name: '云栖区',
    level: 'district',
    levelLabel: '城区',
    scenario: 'growth',
    scenarioName: '快速成长城区',
    description: '新城区人口快速流入，学校、医院和交通配套追赶不及。建设机会多，财政与环境的约束也在收紧。',
    baseline: { economy: 62, livelihood: 55, fiscal: 52, socialTrust: 50, ecology: 50 },
    needs: { economy: 1.2, publicservice: 1.2, fiscal: 1.1, grassroots: 0.95, institution: 1.0, learning: 1.0 },
    focusAdvice: '成长中的城区需要经济与公共服务双轮驱动，同时防止财政和生态透支。',
  },
  jiangzhou: {
    id: 'jiangzhou',
    name: '江州市',
    level: 'city',
    levelLabel: '普通地级城市',
    scenario: 'industrial_transition',
    scenarioName: '产业转型地区',
    description: '老工业基础雄厚，新兴产业尚未成势。城市更新、就业结构调整和区域竞争同时摆在案头。',
    baseline: { economy: 55, livelihood: 53, fiscal: 48, socialTrust: 51, ecology: 49 },
    needs: { economy: 1.25, publicservice: 1.05, fiscal: 1.1, grassroots: 0.95, institution: 1.05, learning: 1.0 },
    focusAdvice: '产业转型是主线，但财政纪律和制度建设决定转型能走多远。',
  },
  hezhou: {
    id: 'hezhou',
    name: '鹤州市',
    level: 'city',
    levelLabel: '普通地级城市',
    scenario: 'aging',
    scenarioName: '人口老龄化地区',
    description: '人口净流出与老龄化叠加，财政供养压力上升。公共服务提质和产业留人，是同一道题的两面。',
    baseline: { economy: 47, livelihood: 49, fiscal: 44, socialTrust: 50, ecology: 57 },
    needs: { economy: 1.0, publicservice: 1.25, fiscal: 1.15, grassroots: 1.05, institution: 1.0, learning: 1.05 },
    focusAdvice: '民生与财政是主要矛盾，公共服务和财政稳健更符合当地需要。',
  },
  province: {
    id: 'province',
    name: '省域综合',
    level: 'province',
    levelLabel: '省级机关',
    scenario: 'coordination',
    scenarioName: '区域协调与转型',
    description: '不同地市处在不同发展阶段，政策既要统一，也要留出差异。跨区域协调和长期制度建设更显重要。',
    baseline: { economy: 55, livelihood: 54, fiscal: 50, socialTrust: 52, ecology: 55 },
    needs: { economy: 1.05, publicservice: 1.1, fiscal: 1.1, grassroots: 1.0, institution: 1.15, learning: 1.1 },
    focusAdvice: '省级层面更看重制度建设和政策学习，同时不能忽视财政与民生底线。',
  },
  national: {
    id: 'national',
    name: '全国宏观治理观察',
    level: 'national',
    levelLabel: '国家层面',
    scenario: 'macro',
    scenarioName: '宏观转型与风险防控',
    description: '宏观治理面对的是长期结构变化与多重外部冲击。地方经验需要上升为制度，又要避免“一刀切”。',
    baseline: { economy: 58, livelihood: 56, fiscal: 52, socialTrust: 54, ecology: 53 },
    needs: { economy: 1.1, publicservice: 1.1, fiscal: 1.15, grassroots: 1.0, institution: 1.2, learning: 1.15 },
    focusAdvice: '制度建设、财政纪律和学习调整的边际价值更高，宏观决策需要为长期留出余地。',
  },
};

export const REGION_LIST: RegionDef[] = Object.values(REGIONS);

export const INITIAL_REGIONS: Record<InitialScopeId, string[]> = {
  county: ['qinglan', 'songxi', 'linhe'],
  district: ['yunqi'],
  city: ['jiangzhou', 'hezhou'],
  province: ['province'],
};

export const INITIAL_SCOPE_LABELS: Record<InitialScopeId, string> = {
  county: '县域',
  district: '城区',
  city: '普通地级城市',
  province: '省级机关',
};

export function regionName(regionId: string): string {
  return REGIONS[regionId]?.name ?? '未知地区';
}

export function cloneGovernance(g: Governance): Governance {
  return { ...g };
}

export function governanceComposite(g: Governance): number {
  return (g.economy + g.livelihood + g.fiscal + g.socialTrust + g.ecology) / 5;
}

export function regionForPromotion(currentRegionId: string, targetRank: number): string {
  const current = REGIONS[currentRegionId]?.level ?? 'county';
  const order: RegionLevel[] = ['county', 'district', 'city', 'province', 'national'];
  const rankOrder = (level: RegionLevel) => order.indexOf(level);
  if (targetRank >= 7 && rankOrder(current) < rankOrder('national')) return 'national';
  if (targetRank >= 5 && rankOrder(current) < rankOrder('province')) return 'province';
  return currentRegionId;
}
