import { useState } from 'react';
import { FOCUS_ORDER, FOCUSES, PACE_ORDER, PACES } from '@/data/focuses';
import { REGIONS } from '@/data/regions';
import type { FocusId, GameState, PaceId } from '@/domain/types';
import { Badge, SectionHeading, cx } from './ui';

function needLabel(need: number): { text: string; tone: 'teal' | 'gold' | 'muted' } {
  if (need >= 1.2) return { text: '高度契合当地需求', tone: 'gold' };
  if (need >= 1.0) return { text: '与当地需求基本契合', tone: 'teal' };
  return { text: '与当期需求匹配有限', tone: 'muted' };
}

export function YearStartPanel({
  state,
  onStart,
}: {
  state: GameState;
  onStart: (focus: FocusId, pace: PaceId) => void;
}) {
  const [focus, setFocus] = useState<FocusId | null>(null);
  const [pace, setPace] = useState<PaceId | null>(null);
  const region = REGIONS[state.regionId];
  return (
    <section className="panel year-start-panel" aria-label="年度工作安排">
      <div className="year-start-head">
        <div>
          <div className="eyebrow">第 {state.year} 年 · {state.calendarYear} 年</div>
          <h2>为这一年定下重点与节奏</h2>
          <p className="year-start-lead">
            {state.age} 岁，{state.positionTitle}。你无法把所有事情都做到最好：选择一个年度工作重点，再决定用怎样的节奏推进。
          </p>
        </div>
        <div className="year-start-context">
          <Badge tone="teal">{region.name} · {region.levelLabel}</Badge>
          <p>{region.focusAdvice}</p>
        </div>
      </div>

      <div className="year-section">
        <SectionHeading
          title="年度工作重点"
          eyebrow="六选一"
          description="效果受能力匹配、地区需求、已有项目与外部环境共同影响；连续重复同一重点会出现边际递减。"
        />
        <div className="focus-grid" role="group" aria-label="年度工作重点">
          {FOCUS_ORDER.map((id) => {
            const def = FOCUSES[id];
            const need = region.needs[id] ?? 1;
            const fit = needLabel(need);
            const selected = focus === id;
            return (
              <button
                key={id}
                type="button"
                className={cx('focus-card', selected && 'is-selected')}
                aria-pressed={selected}
                onClick={() => setFocus(id)}
              >
                <span className="focus-glyph" aria-hidden="true">{def.glyph}</span>
                <span className="focus-copy">
                  <span className="focus-title-row">
                    <strong>{def.name}</strong>
                    <Badge tone={fit.tone}>{fit.text}</Badge>
                  </span>
                  <span className="focus-tagline">{def.tagline}</span>
                  <span className="focus-description">{def.description}</span>
                  <span className="focus-cost">长期代价：{def.longTermCost}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="year-section">
        <SectionHeading
          title="工作节奏"
          eyebrow="三选一"
          description="重点攻坚可能带来更高产出，也提高压力、健康成本与结果波动；恢复调整会降低当年产出，但有助于身心和家庭。"
        />
        <div className="pace-grid" role="group" aria-label="工作节奏">
          {PACE_ORDER.map((id) => {
            const def = PACES[id];
            const selected = pace === id;
            return (
              <button
                key={id}
                type="button"
                className={cx('pace-card', selected && 'is-selected')}
                aria-pressed={selected}
                onClick={() => setPace(id)}
              >
                <span className="pace-copy">
                  <strong>{def.name}</strong>
                  <span className="pace-tagline">{def.tagline}</span>
                  <span className="pace-description">{def.description}</span>
                  <span className="focus-cost">代价：{def.longTermCost}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="year-start-footer">
        <p>
          {focus && pace
            ? `已选择：${FOCUSES[focus].name} · ${PACES[pace].name}。选择后将生成年度事件，不能在本年度内更改。`
            : '请先选择年度工作重点与工作节奏。'}
        </p>
        <button
          type="button"
          className="button button-primary button-large"
          disabled={!focus || !pace}
          onClick={() => focus && pace && onStart(focus, pace)}
        >
          开始这一年
        </button>
      </div>
    </section>
  );
}
