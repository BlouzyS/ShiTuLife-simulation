import { ACHIEVEMENTS, ACHIEVEMENT_MAP } from '@/data/achievements';
import { RANK_NAMES } from '@/data/ranks';
import { loadHistory, formatSavedAt, regionLabel, type ArchivedRun } from '@/services/storage';
import { Badge, SectionHeading, StatBar, EmptyState, cx } from '@/components/ui';

function formatDate(iso: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' });
}

function RunCard({ run }: { run: ArchivedRun }) {
  const unlocked = run.achievements.map((id) => ACHIEVEMENT_MAP[id]).filter(Boolean);
  return (
    <article className="history-run-card">
      <div className="history-run-head">
        <div>
          <div className="eyebrow">第 {run.yearsServed} 年 · {formatDate(run.archivedAt)}</div>
          <h3>{run.endingTitle}</h3>
          <p className="history-run-sub">
            {run.name} · {run.finalRankName} · {run.age} 岁 · {run.finalPosition}
          </p>
        </div>
        <div className="history-run-score">
          <span>综合</span>
          <strong>{run.overallScore}</strong>
        </div>
      </div>
      <div className="tag-row">
        {run.additionalEvaluations.map((evaluation) => <Badge key={evaluation} tone="gold">{evaluation}</Badge>)}
        <Badge tone="muted">{run.difficulty === 'easy' ? '轻松模式' : run.difficulty === 'challenge' ? '挑战模式' : '标准模式'}</Badge>
        <Badge tone="muted">{run.timeMode === 'quick' ? '快速模式' : '标准模式'}</Badge>
      </div>
      <div className="history-run-scores">
        <StatBar label="职业成就" value={run.scores.career} compact tone="gold" />
        <StatBar label="公共价值" value={run.scores.publicValue} compact tone="teal" />
        <StatBar label="个人生活" value={run.scores.personalLife} compact tone="blue" />
        <StatBar label="健康与责任" value={run.scores.healthIntegrity} compact tone="green" />
      </div>
      <details className="history-run-details">
        <summary>查看人生回顾与关键数据</summary>
        <p className="history-narrative">{run.narrative}</p>
        <div className="history-run-meta">
          <span>种子：<strong className="mono">{run.seed}</strong></span>
          <span>最终职级：<strong>{run.finalRankName}</strong></span>
          <span>最后地区：<strong>{regionLabel(run.finalRegionId)}</strong></span>
          <span>成就：<strong>{unlocked.length} 项</strong></span>
        </div>
        {unlocked.length > 0 && (
          <div className="tag-row">
            {unlocked.map((achievement) => <Badge key={achievement.id} tone="teal">{achievement.name}</Badge>)}
          </div>
        )}
      </details>
    </article>
  );
}

export function HistoryPage({ onBack }: { onBack: () => void }) {
  const store = loadHistory();
  const unlockedCount = Object.keys(store.achievements).length;
  return (
    <div className="history-page">
      <header className="subpage-header">
        <button type="button" className="brand-button" onClick={onBack} aria-label="返回首页">
          <span className="brand-seal" aria-hidden="true">仕</span>
          <span className="brand-copy"><strong>仕途人生</strong><small>历史档案</small></span>
        </button>
        <button type="button" className="button button-secondary" onClick={onBack}>返回首页</button>
      </header>
      <main className="history-main">
        <div className="history-intro">
          <div>
            <Badge tone="gold">跨局记录</Badge>
            <h1>历史职业档案</h1>
            <p>这里保留已完成的职业生涯摘要、成就状态与最好职级。记录保存在当前浏览器，不会上传服务器，也不会被重开游戏覆盖。</p>
          </div>
          <div className="history-overview">
            <div><span>已完成人生</span><strong>{store.runs.length}</strong></div>
            <div><span>最好职级</span><strong>{RANK_NAMES[(store.bestRank ?? 0) as 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8]}</strong></div>
            <div><span>已解锁成就</span><strong>{unlockedCount} / {ACHIEVEMENTS.length}</strong></div>
            <div><span>使用过的种子</span><strong>{store.seedsPlayed.length}</strong></div>
          </div>
        </div>

        <section className="panel history-section">
          <SectionHeading title="本地成就" eyebrow={`${unlockedCount} / ${ACHIEVEMENTS.length}`} description="成就状态跨局保留。每个成就都来自真实存档条件。" />
          <div className="achievement-grid">
            {ACHIEVEMENTS.map((achievement) => {
              const unlockedAt = store.achievements[achievement.id];
              return (
                <div key={achievement.id} className={cx('achievement-card', !unlockedAt && 'is-locked')}>
                  <span className="achievement-glyph" aria-hidden="true">{achievement.glyph}</span>
                  <div>
                    <strong>{achievement.name}</strong>
                    <p>{achievement.description}</p>
                    <small>{unlockedAt ? `解锁于 ${formatSavedAt(unlockedAt)}` : '尚未解锁'}</small>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="history-section">
          <SectionHeading title="已完成的职业生涯" eyebrow={`${store.runs.length} 局`} />
          {store.runs.length === 0 ? (
            <EmptyState
              title="还没有完成的职业生涯"
              description="完成一局游戏后，结局摘要、成就与人生回顾会出现在这里。"
              action={<button type="button" className="button button-primary" onClick={onBack}>返回首页开始新游戏</button>}
            />
          ) : (
            <div className="history-run-list">
              {store.runs.map((run) => <RunCard key={run.gameId} run={run} />)}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
