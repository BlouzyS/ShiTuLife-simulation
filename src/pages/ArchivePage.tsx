import { useState } from 'react';
import { buildChartSeries } from '@/domain/analytics';
import { ABILITY_ROWS, domainName, focusName, paceName, rankName, regionDisplay, type GRADE_TONE } from '@/domain/display';
import { GradeBadge } from '@/components/GamePanels';
import { LineChart, SectionHeading, cx } from '@/components/ui';
import type { AbilityKey, GameState } from '@/domain/types';

const CHANGE_LABELS: Record<string, string> = {
  initial: '入职',
  promotion: '晋升',
  transfer: '同级交流',
  retain: '留任',
  demotion: '降级',
  sanction: '处分',
  rectification: '整改',
  resignation: '主动辞职',
  retirement: '退休',
  health_exit: '健康退出',
  major_failure: '重大失职离任',
  disgrace: '落马',
};

export function ArchivePage({ state, onBack }: { state: GameState; onBack: () => void }) {
  const [ability, setAbility] = useState<AbilityKey>('professional');
  const series = buildChartSeries(state);
  const abilityRow = ABILITY_ROWS.find((row) => row.key === ability) ?? ABILITY_ROWS[0];
  return (
    <div className="archive-page">
      <header className="subpage-header">
        <button type="button" className="brand-button" onClick={onBack} aria-label="返回游戏">
          <span className="brand-seal" aria-hidden="true">仕</span>
          <span className="brand-copy"><strong>仕途人生</strong><small>履历与档案</small></span>
        </button>
        <button type="button" className="button button-secondary" onClick={onBack}>返回游戏</button>
      </header>
      <main className="archive-main">
        <div className="archive-intro">
          <div>
            <div className="eyebrow">职业档案</div>
            <h1>{state.profile.name}的履历</h1>
            <p>{state.age} 岁 · {rankName(state.rank)} · {state.positionTitle} · {regionDisplay(state.regionId)} · {domainName(state.domain)}</p>
          </div>
          <div className="archive-facts">
            <div><span>服务年限</span><strong>{state.yearsInSystem} 年</strong></div>
            <div><span>晋升次数</span><strong>{state.stats.promotions} 次</strong></div>
            <div><span>跨领域</span><strong>{state.distinctDomains.length} 个</strong></div>
            <div><span>完整事件链</span><strong>{state.completedChains.length} 条</strong></div>
            <div><span>成就</span><strong>{state.achievements.length} 项</strong></div>
            <div><span>风险记录</span><strong>{state.riskRecords.length} 条</strong></div>
          </div>
        </div>

        <section className="archive-charts">
          <div className="panel chart-panel">
            <SectionHeading title="历年职级" eyebrow="晋升路线" />
            <LineChart title="历年职级" series={[{ name: '职级', color: 'var(--gold)', data: series.rank }]} min={0} max={8} yTicks={[0, 4, 8]} unit=" 级" />
          </div>
          <div className="panel chart-panel">
            <SectionHeading title="年度考核" eyebrow="评价变化" />
            <LineChart title="年度考核分" series={[{ name: '年度考核分', color: 'var(--teal)', data: series.score }]} min={0} max={100} yTicks={[0, 50, 100]} unit=" 分" />
          </div>
          <div className="panel chart-panel">
            <SectionHeading title="工作绩效" eyebrow="近期履职" />
            <LineChart title="工作绩效" series={[{ name: '工作绩效', color: 'var(--gold)', data: series.performance }]} min={0} max={100} yTicks={[0, 50, 100]} />
          </div>
          <div className="panel chart-panel">
            <SectionHeading title="健康与压力" eyebrow="身心状态" />
            <LineChart
              title="健康与压力"
              series={[
                { name: '健康', color: 'var(--green)', data: series.health },
                { name: '压力', color: 'var(--red)', data: series.stress },
              ]}
              min={0}
              max={100}
              yTicks={[0, 50, 100]}
            />
          </div>
          <div className="panel chart-panel">
            <SectionHeading title="治理综合指数" eyebrow="地区档案" />
            <LineChart title="治理综合指数" series={[{ name: '治理综合', color: 'var(--blue)', data: series.governance }]} min={0} max={100} yTicks={[0, 50, 100]} />
          </div>
          <div className="panel chart-panel">
            <SectionHeading
              title="能力成长"
              eyebrow="单项曲线"
              action={
                <label className="inline-select">
                  <span className="sr-only">选择能力</span>
                  <select value={ability} onChange={(event) => setAbility(event.target.value as AbilityKey)}>
                    {ABILITY_ROWS.map((row) => <option key={row.key} value={row.key}>{row.label}</option>)}
                  </select>
                </label>
              }
            />
            <LineChart title={abilityRow.label} series={[{ name: abilityRow.label, color: 'var(--teal)', data: series.abilities[ability] }]} min={0} max={100} yTicks={[0, 50, 100]} />
          </div>
        </section>

        <section className="panel archive-section">
          <SectionHeading title="岗位与职级变化" eyebrow="履历记录" description="每次晋升、交流、处分与离任的年份、年龄、岗位与理由。" />
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">年份</th>
                  <th scope="col">年龄</th>
                  <th scope="col">类型</th>
                  <th scope="col">职级</th>
                  <th scope="col">领域</th>
                  <th scope="col">地区</th>
                  <th scope="col">理由</th>
                </tr>
              </thead>
              <tbody>
                {state.careerChanges.map((change, index) => (
                  <tr key={`${change.year}-${index}`}>
                    <td>第 {change.year} 年</td>
                    <td>{change.age} 岁</td>
                    <td><span className={cx('change-type', change.type === 'promotion' && 'is-promotion', (change.type === 'sanction' || change.type === 'disgrace' || change.type === 'major_failure') && 'is-danger')}>{CHANGE_LABELS[change.type] ?? change.type}</span></td>
                    <td>{rankName(change.fromRank)}{change.fromRank !== change.toRank ? ` → ${rankName(change.toRank)}` : ''}</td>
                    <td>{domainName(change.fromDomain)}{change.fromDomain !== change.toDomain ? ` → ${domainName(change.toDomain)}` : ''}</td>
                    <td>{change.fromRegionId === change.toRegionId ? regionDisplay(change.toRegionId) : `${regionDisplay(change.fromRegionId)} → ${regionDisplay(change.toRegionId)}`}</td>
                    <td>{change.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel archive-section">
          <SectionHeading title="年度评价" eyebrow="历年考核" description="考核分、等级、年度重点与主要成因均来自当年真实结算。" />
          {state.history.length === 0 ? (
            <p className="panel-note">还没有完成的年度考核。完成第一个年度后，这里会出现记录。</p>
          ) : (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">年份</th>
                    <th scope="col">年龄</th>
                    <th scope="col">职级</th>
                    <th scope="col">重点 / 节奏</th>
                    <th scope="col">考核分</th>
                    <th scope="col">等级</th>
                    <th scope="col">主要成因</th>
                  </tr>
                </thead>
                <tbody>
                  {[...state.history].reverse().map((record) => (
                    <tr key={record.year}>
                      <td>第 {record.year} 年</td>
                      <td>{record.ageAfter} 岁</td>
                      <td>{record.rankNameAfter}</td>
                      <td>{focusName(record.focus)} / {paceName(record.pace)}</td>
                      <td>{record.score}</td>
                      <td><GradeBadge grade={record.grade as keyof typeof GRADE_TONE} /></td>
                      <td>{record.reasons.slice(0, 2).join(' ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="panel archive-section">
          <SectionHeading title="关键抉择日志" eyebrow="事件与结果" description="每次确认选择后写入；重复派发或刷新不会重复奖励。" />
          {state.decisionLog.length === 0 ? (
            <p className="panel-note">还没有事件抉择记录。</p>
          ) : (
            <ol className="decision-log">
              {[...state.decisionLog].reverse().map((decision, index) => (
                <li key={`${decision.year}-${decision.eventId}-${index}`}>
                  <div className="decision-year">第 {decision.year} 年 · {decision.age} 岁</div>
                  <div>
                    <strong>{decision.eventTitle}</strong>
                    <p className="decision-choice">选择：{decision.choiceText}</p>
                    <p className="decision-result">{decision.outcomeText ?? decision.resultText}</p>
                    {decision.riskRecordTitles.length > 0 && (
                      <p className="decision-risk">风险记录：{decision.riskRecordTitles.join('、')}</p>
                    )}
                    {decision.delayedHints.length > 0 && (
                      <p className="decision-delayed">延迟影响：{decision.delayedHints.join('；')}</p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </main>
    </div>
  );
}
