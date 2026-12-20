import { canResign } from '@/domain/engine';
import {
  ABILITY_ROWS,
  GOVERNANCE_ROWS,
  METRIC_ROWS,
  PERSONAL_ROWS,
  abilityValueLabel,
  domainName,
  focusName,
  metricValueLabel,
  paceName,
  rankName,
  regionDisplay,
  riskSummary,
  toneForValue,
  type GRADE_TONE,
} from '@/domain/display';
import { governanceComposite } from '@/data/regions';
import type { GameState } from '@/domain/types';
import { Badge, StatBar, cx } from './ui';

function riskTone(tone: 'low' | 'mid' | 'high' | 'extreme'): 'teal' | 'gold' | 'red' | 'muted' {
  if (tone === 'extreme') return 'red';
  if (tone === 'high') return 'gold';
  if (tone === 'mid') return 'gold';
  return 'teal';
}

export function CharacterCard({ state, onResign }: { state: GameState; onResign: () => void }) {
  return (
    <section className="panel character-card" aria-label="角色档案">
      <div className="panel-heading">
        <div>
          <div className="eyebrow">角色档案</div>
          <h3>{state.profile.name}</h3>
        </div>
        <Badge tone="gold">第 {state.year} 年</Badge>
      </div>
      <div className="character-identity">
        <div className="rank-seal" aria-hidden="true">
          {rankName(state.rank).slice(0, 1)}
        </div>
        <div>
          <div className="character-rank">{rankName(state.rank)}</div>
          <div className="character-position">{state.positionTitle}</div>
          <div className="character-region">{regionDisplay(state.regionId)} · {domainName(state.domain)}</div>
        </div>
      </div>
      <div className="fact-grid">
        <div>
          <span>年龄</span>
          <strong>{state.age} 岁</strong>
        </div>
        <div>
          <span>入职年龄</span>
          <strong>{state.setup.age} 岁</strong>
        </div>
        <div>
          <span>服务年限</span>
          <strong>{state.yearsInSystem} 年</strong>
        </div>
        <div>
          <span>本级年限</span>
          <strong>{state.yearsInRank} 年</strong>
        </div>
        <div>
          <span>基层年限</span>
          <strong>{state.grassrootsYears} 年</strong>
        </div>
        <div>
          <span>退休年龄</span>
          <strong>{state.retirementAge} 岁</strong>
        </div>
      </div>
      <div className="panel-subsection">
        <div className="mini-heading">
          <span>能力</span>
          <small>0–100</small>
        </div>
        <div className="stack-12">
          {ABILITY_ROWS.map((row) => (
            <StatBar
              key={row.key}
              label={row.label}
              value={state.abilities[row.key]}
              tone={toneForValue(state.abilities[row.key]) === 'high' ? 'teal' : toneForValue(state.abilities[row.key]) === 'mid' ? 'gold' : 'muted'}
              valueText={`${Math.round(state.abilities[row.key])} · ${abilityValueLabel(state.abilities[row.key])}`}
              hint={row.description}
              compact
            />
          ))}
        </div>
      </div>
      <div className="panel-subsection">
        <div className="mini-heading">
          <span>当前年度安排</span>
        </div>
        <div className="inline-facts">
          <span>重点：<strong>{focusName(state.focus)}</strong></span>
          <span>节奏：<strong>{paceName(state.pace)}</strong></span>
        </div>
        <div className="tag-row">
          <Badge tone="muted">跨领域 {state.distinctDomains.length} 个</Badge>
          <Badge tone="muted">完整事件链 {state.completedChains.length} 条</Badge>
        </div>
      </div>
      {canResign(state) && (
        <button type="button" className="text-button danger-text" onClick={onResign}>
          申请辞去公职…
        </button>
      )}
    </section>
  );
}

export function GovernancePanel({ state }: { state: GameState }) {
  const region = state.regionId;
  const composite = governanceComposite(state.governance);
  return (
    <section className="panel" aria-label="治理档案">
      <div className="panel-heading">
        <div>
          <div className="eyebrow">治理档案</div>
          <h3>{regionDisplay(region)}</h3>
        </div>
        <Badge tone="teal">综合 {Math.round(composite)}</Badge>
      </div>
      <p className="panel-note">{regionDisplay(region)}的治理指数为虚构游戏数据，会随年度重点、事件与外部环境变化。</p>
      <div className="stack-14">
        {GOVERNANCE_ROWS.map((row) => (
          <StatBar
            key={row.key}
            label={row.label}
            value={state.governance[row.key]}
            tone={toneForValue(state.governance[row.key]) === 'high' ? 'teal' : toneForValue(state.governance[row.key]) === 'mid' ? 'gold' : 'muted'}
            valueText={`${Math.round(state.governance[row.key])}`}
            hint={row.description}
            compact
          />
        ))}
      </div>
      <div className="panel-subsection">
        <div className="mini-heading">
          <span>年度重点与地区需求</span>
        </div>
        <div className="tag-row">
          <Badge tone="gold">{focusName(state.focus)}</Badge>
          <Badge tone="muted">{paceName(state.pace)}</Badge>
        </div>
        <p className="panel-note small">{state.focus ? `${focusName(state.focus)}与当地当期需求的匹配情况会随年度结算反馈。` : '尚未选择本年度工作重点。'}</p>
      </div>
    </section>
  );
}

export function StatusPanel({ state }: { state: GameState }) {
  const risk = riskSummary(state);
  return (
    <section className="panel" aria-label="个人状态与评价">
      <div className="panel-heading">
        <div>
          <div className="eyebrow">个人状态</div>
          <h3>身体、家庭与风险</h3>
        </div>
        <Badge tone={riskTone(risk.tone)}>风险 {risk.level}</Badge>
      </div>
      <div className="stack-12">
        {PERSONAL_ROWS.filter((row) => !row.hidden).map((row) => {
          const value = state.personal[row.key];
          const tone = row.key === 'stress' ? (value >= 70 ? 'red' : value >= 50 ? 'gold' : 'teal') : toneForValue(value) === 'high' ? 'teal' : toneForValue(value) === 'mid' ? 'gold' : 'muted';
          return (
            <StatBar
              key={row.key}
              label={row.label}
              value={value}
              tone={tone}
              hint={row.description}
              compact
            />
          );
        })}
      </div>
      <div className="risk-box">
        <div className="risk-box-head">
          <span>职业风险等级</span>
          <Badge tone={riskTone(risk.tone)}>{risk.level}</Badge>
        </div>
        {risk.reasons.length > 0 ? (
          <ul className="risk-list">
            {risk.reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        ) : (
          <p className="panel-note small">目前没有待处理的严重记录。风险等级不等于工作压力，也不等于廉洁记录。</p>
        )}
      </div>
      <div className="panel-subsection">
        <div className="mini-heading">
          <span>评价指标</span>
          <small>0–100</small>
        </div>
        <div className="stack-10">
          {METRIC_ROWS.map((row) => (
            <StatBar
              key={row.key}
              label={row.label}
              value={state.metrics[row.key]}
              tone={row.key === 'integrity' ? 'gold' : 'teal'}
              valueText={`${Math.round(state.metrics[row.key])} · ${metricValueLabel(state.metrics[row.key])}`}
              hint={row.description}
              compact
            />
          ))}
        </div>
      </div>
    </section>
  );
}

export function TimelinePreview({ state }: { state: GameState }) {
  const items: { year: number; label: string; text: string; tone: 'teal' | 'gold' | 'red' }[] = [];
  for (const change of state.careerChanges.slice(-3)) {
    if (change.type === 'initial') continue;
    items.push({
      year: change.year,
      label: change.type === 'promotion' ? '晋升' : change.type === 'transfer' ? '交流' : change.type === 'sanction' ? '处分' : '履历',
      text: change.reason,
      tone: change.type === 'sanction' ? 'red' : change.type === 'promotion' ? 'gold' : 'teal',
    });
  }
  for (const decision of state.decisionLog.slice(-2)) {
    items.push({
      year: decision.year,
      label: '抉择',
      text: `${decision.eventTitle}：${decision.choiceText}`,
      tone: 'teal',
    });
  }
  const sorted = items.sort((a, b) => b.year - a.year).slice(0, 5);
  return (
    <section className="panel" aria-label="近期履历">
      <div className="panel-heading">
        <div>
          <div className="eyebrow">近期履历</div>
          <h3>刚刚发生的事</h3>
        </div>
      </div>
      {sorted.length === 0 ? (
        <p className="panel-note small">你的履历从入职第一天开始记录。</p>
      ) : (
        <ol className="mini-timeline">
          {sorted.map((item, index) => (
            <li key={`${item.year}-${index}`}>
              <span className={cx('timeline-dot', `dot-${item.tone}`)} aria-hidden="true" />
              <div>
                <div className="mini-timeline-head">
                  <strong>第 {item.year} 年 · {item.label}</strong>
                </div>
                <p>{item.text}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export function MetricsGrid({ state }: { state: GameState }) {
  return (
    <div className="metrics-grid">
      {METRIC_ROWS.map((row) => (
        <div key={row.key} className="metric-card">
          <span>{row.label}</span>
          <strong>{Math.round(state.metrics[row.key])}</strong>
        </div>
      ))}
    </div>
  );
}

export function GradeBadge({ grade }: { grade: keyof typeof GRADE_TONE }) {
  const tone = grade === '优秀' ? 'gold' : grade === '良好' ? 'teal' : grade === '合格' ? 'blue' : 'red';
  return <Badge tone={tone}>{grade}</Badge>;
}
