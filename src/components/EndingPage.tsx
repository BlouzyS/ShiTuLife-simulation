import { ACHIEVEMENT_MAP } from '@/data/achievements';
import { BALANCE } from '@/data/balance';
import { DIFFICULTY_LIST } from '@/data/difficulty';
import { buildChartSeries } from '@/domain/analytics';
import { difficultyName, domainName, regionDisplay, timeModeName } from '@/domain/display';
import type { CareerChange, GameState } from '@/domain/types';
import { Badge, LineChart, SectionHeading, StatBar, cx } from './ui';

function changeLabel(type: CareerChange['type']): string {
  switch (type) {
    case 'initial':
      return '入职';
    case 'promotion':
      return '晋升';
    case 'transfer':
      return '同级交流';
    case 'retain':
      return '留任';
    case 'demotion':
      return '降级';
    case 'sanction':
      return '处分';
    case 'rectification':
      return '整改';
    case 'resignation':
      return '主动辞职';
    case 'retirement':
      return '退休';
    case 'health_exit':
      return '健康退出';
    case 'major_failure':
      return '重大失职离任';
    case 'disgrace':
      return '落马';
    default:
      return '履历';
  }
}

function changeTone(type: CareerChange['type']): 'teal' | 'gold' | 'red' {
  if (type === 'promotion') return 'gold';
  if (type === 'sanction' || type === 'demotion' || type === 'disgrace' || type === 'major_failure') return 'red';
  return 'teal';
}

function buildTimeline(state: GameState) {
  const items: { year: number; order: number; label: string; title: string; detail: string; tone: 'teal' | 'gold' | 'red' }[] = [];
  for (const change of state.careerChanges) {
    items.push({
      year: change.year,
      order: 1,
      label: changeLabel(change.type),
      title: `${changeLabel(change.type)} · 第 ${change.year} 年`,
      detail: change.reason,
      tone: changeTone(change.type),
    });
  }
  for (const record of state.history) {
    items.push({
      year: record.year,
      order: 2,
      label: '年度考核',
      title: `年度考核 · ${record.grade}（${record.score} 分）`,
      detail: `${record.reasons.slice(0, 2).join(' ')} 治理成效 ${Math.round(record.dimensions.governanceEffectiveness)} 分，群众口碑 ${Math.round(record.dimensions.publicEvaluation)} 分。`,
      tone: 'teal',
    });
  }
  for (const decision of state.decisionLog) {
    items.push({
      year: decision.year,
      order: 3,
      label: '关键抉择',
      title: `关键抉择 · ${decision.eventTitle}`,
      detail: `${decision.choiceText}。${decision.outcomeText ?? decision.resultText}`,
      tone: 'teal',
    });
  }
  return items.sort((a, b) => a.year - b.year || a.order - b.order);
}

export function EndingPage({
  state,
  onRestart,
  onSameBackground,
  onHome,
}: {
  state: GameState;
  onRestart: () => void;
  onSameBackground: () => void;
  onHome: () => void;
}) {
  const ending = state.ending;
  if (!ending) {
    return (
      <section className="panel ending-panel">
        <h2>结局数据暂不可用</h2>
      </section>
    );
  }
  const series = buildChartSeries(state);
  const timeline = buildTimeline(state);
  const unlocked = state.achievements.map((id) => ACHIEVEMENT_MAP[id]).filter(Boolean);
  return (
    <div className="ending-page">
      <section className="ending-hero">
        <div className="ending-hero-copy">
          <div className="eyebrow">人生结局</div>
          <h1>{ending.primaryTitle}</h1>
          <div className="ending-badges">
            {ending.additionalEvaluations.map((evaluation) => (
              <Badge key={evaluation} tone="gold">{evaluation}</Badge>
            ))}
            <Badge tone="teal">{ending.finalRankName}</Badge>
            <Badge tone="muted">{difficultyName(state.setup.difficulty)}</Badge>
          </div>
          <p className="ending-detail">{ending.detail}</p>
        </div>
        <div className="ending-overall">
          <span>综合评分</span>
          <strong>{ending.overallScore}</strong>
          <small>职业 / 公共价值 / 个人生活 / 健康与责任</small>
        </div>
      </section>

      <section className="panel ending-narrative">
        <SectionHeading title="人生回顾" eyebrow="根据本局真实履历生成" />
        <p>{ending.narrative}</p>
        <div className="ending-facts">
          <div><span>姓名</span><strong>{state.profile.name}</strong></div>
          <div><span>年龄</span><strong>{ending.age} 岁</strong></div>
          <div><span>最终职级</span><strong>{ending.finalRankName}</strong></div>
          <div><span>最后岗位</span><strong>{ending.finalPosition}</strong></div>
          <div><span>任职总年数</span><strong>{ending.yearsServed} 年</strong></div>
          <div><span>最后地区</span><strong>{regionDisplay(ending.finalRegionId)}</strong></div>
          <div><span>本局种子</span><strong className="mono">{ending.seed}</strong></div>
          <div><span>时间模式</span><strong>{timeModeName(state.setup.timeMode)}</strong></div>
        </div>
      </section>

      <section className="ending-scores">
        <div className="panel score-panel">
          <SectionHeading title="各人生维度" eyebrow="0–100" />
          <div className="stack-14">
            <StatBar label="职业成就" value={ending.scores.career} tone="gold" />
            <StatBar label="公共价值" value={ending.scores.publicValue} tone="teal" />
            <StatBar label="个人生活" value={ending.scores.personalLife} tone="blue" />
            <StatBar label="健康与责任记录" value={ending.scores.healthIntegrity} tone="green" />
          </div>
          <p className="panel-note small">
            评分由最终职级、晋升次数、领域履历、事件链、历年治理与口碑、家庭健康、廉洁记录等真实数据计算。综合分权重：职业 {BALANCE.ending.overallWeights.career * 100}%、公共价值 {BALANCE.ending.overallWeights.publicValue * 100}%、个人生活 {BALANCE.ending.overallWeights.personalLife * 100}%、健康与责任 {BALANCE.ending.overallWeights.healthIntegrity * 100}%。
          </p>
        </div>
        <div className="panel achievements-panel">
          <SectionHeading title="本局解锁的成就" eyebrow={`${unlocked.length} 项`} />
          {unlocked.length === 0 ? (
            <p className="panel-note small">这一局没有解锁成就。不同的选择会留下不同的职业印记。</p>
          ) : (
            <ul className="ending-achievements">
              {unlocked.map((achievement) => (
                <li key={achievement.id}>
                  <span className="achievement-glyph" aria-hidden="true">{achievement.glyph}</span>
                  <div>
                    <strong>{achievement.name}</strong>
                    <p>{achievement.description}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="ending-charts">
        <div className="panel chart-panel">
          <SectionHeading title="历年职级" eyebrow="成长曲线" />
          <LineChart title="历年职级" series={[{ name: '职级', color: 'var(--gold)', data: series.rank }]} min={0} max={8} yTicks={[0, 4, 8]} unit=" 级" />
        </div>
        <div className="panel chart-panel">
          <SectionHeading title="年度考核" eyebrow="绩效变化" />
          <LineChart title="年度考核分" series={[{ name: '年度考核分', color: 'var(--teal)', data: series.score }]} min={0} max={100} yTicks={[0, 50, 100]} unit=" 分" />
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
      </section>

      <section className="panel ending-timeline-panel">
        <SectionHeading
          title="职业与人生时间轴"
          eyebrow="入职至离任"
          description="包含晋升、转岗、处分、年度评价与重大抉择，全部来自本局实际结算记录。"
        />
        <ol className="full-timeline">
          {timeline.map((item, index) => (
            <li key={`${item.year}-${item.order}-${index}`}>
              <div className="timeline-year">第 {item.year} 年</div>
              <span className={cx('timeline-dot', `dot-${item.tone}`)} aria-hidden="true" />
              <div className="timeline-content">
                <div className="timeline-head">
                  <Badge tone={item.tone === 'red' ? 'red' : item.tone === 'gold' ? 'gold' : 'teal'}>{item.label}</Badge>
                  <strong>{item.title}</strong>
                </div>
                <p>{item.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="ending-actions panel">
        <div>
          <div className="eyebrow">下一段人生</div>
          <h2>这一局结束了，故事还可以继续</h2>
          <p>不同身份、随机种子与选择会带来不同的职业履历。你可以在历史档案中查看已完成的职业摘要与成就。</p>
        </div>
        <div className="ending-action-buttons">
          <button type="button" className="button button-primary" onClick={onRestart}>重新开始</button>
          <button type="button" className="button button-secondary" onClick={onSameBackground}>使用相同背景再来一次</button>
          <button type="button" className="button button-ghost" onClick={onHome}>返回首页</button>
        </div>
      </section>
    </div>
  );
}
