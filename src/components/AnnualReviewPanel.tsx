import { ACHIEVEMENT_MAP } from '@/data/achievements';
import { GOVERNANCE_ROWS, focusName, paceName, rankName } from '@/domain/display';
import type { GameState } from '@/domain/types';
import { Badge, SectionHeading, StatBar, cx } from './ui';
import { GradeBadge } from './GamePanels';

export function AnnualReviewPanel({
  state,
  onNextYear,
  onViewEnding,
}: {
  state: GameState;
  onNextYear: () => void;
  onViewEnding: () => void;
}) {
  const review = state.annualReview;
  if (!review) {
    return (
      <section className="panel review-panel">
        <div className="eyebrow">年度考核</div>
        <h2>年度考核数据暂不可用</h2>
        <p className="panel-note">请返回首页后继续游戏；若仍无法恢复，请从存档管理载入较早的存档。</p>
      </section>
    );
  }
  const promotion = review.promotion;
  const govKeys = GOVERNANCE_ROWS;
  const hasEnding = review.endingReady;
  return (
    <section className="panel review-panel" aria-label="年度考核">
      <div className="review-head">
        <div>
          <div className="eyebrow">第 {review.year} 年 · 年度考核</div>
          <h2>{state.calendarYear} 年 · {review.ageAfter} 岁</h2>
          <p className="review-subtitle">
            年度重点：{focusName(review.focus)} · 工作节奏：{paceName(review.pace)}
          </p>
        </div>
        <div className="score-seal">
          <span>年度考核分</span>
          <strong>{review.score}</strong>
          <GradeBadge grade={review.grade} />
        </div>
      </div>

      <div className="review-section">
        <SectionHeading title="年度评价" eyebrow="多维反馈" />
        <div className="dimension-grid">
          <StatBar label="工作绩效" value={review.dimensions.workPerformance} tone="teal" compact />
          <StatBar label="治理成效" value={review.dimensions.governanceEffectiveness} tone="gold" compact />
          <StatBar label="组织信任" value={review.dimensions.orgTrust} tone="teal" compact />
          <StatBar label="群众口碑" value={review.dimensions.publicEvaluation} tone="gold" compact />
          <StatBar label="能力适配" value={review.dimensions.capabilityFit} tone="teal" compact />
          <StatBar label="履职与合规" value={review.dimensions.compliance} tone="blue" compact />
        </div>
        <div className="reason-box">
          <div className="mini-heading">
            <span>主要成因</span>
            <small>2–4 项</small>
          </div>
          <ul className="reason-list">
            {review.reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </div>
        <p className="review-focus-summary">{review.focusSummary}</p>
      </div>

      <div className="review-section">
        <SectionHeading title="治理与个人状态" eyebrow="年度变化" />
        <div className="review-two-col">
          <div className="governance-compare">
            <div className="mini-heading">
              <span>治理指标</span>
              <small>年初 → 年末</small>
            </div>
            <table className="data-table compact-table">
              <thead>
                <tr>
                  <th scope="col">指标</th>
                  <th scope="col">年初</th>
                  <th scope="col">年末</th>
                  <th scope="col">变化</th>
                </tr>
              </thead>
              <tbody>
                {govKeys.map((row) => {
                  const before = review.governanceBefore[row.key];
                  const after = review.governanceAfter[row.key];
                  const delta = after - before;
                  return (
                    <tr key={row.key}>
                      <th scope="row">{row.label}</th>
                      <td>{before.toFixed(1)}</td>
                      <td>{after.toFixed(1)}</td>
                      <td className={cx(delta > 0.05 && 'delta-up', delta < -0.05 && 'delta-down')}>
                        {delta > 0.05 ? '+' : ''}{delta.toFixed(1)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="status-snapshot">
            <div className="mini-heading">
              <span>个人状态</span>
              <small>年末</small>
            </div>
            <div className="stack-10">
              <StatBar label="健康" value={state.personal.health} tone={state.personal.health < 40 ? 'red' : 'teal'} compact />
              <StatBar label="压力" value={state.personal.stress} tone={state.personal.stress > 70 ? 'red' : 'gold'} compact />
              <StatBar label="家庭关系" value={state.personal.family} tone="gold" compact />
              <StatBar label="财务稳定度" value={state.personal.finance} tone="teal" compact />
            </div>
            <p className="panel-note small">风险等级以文字提示，不显示隐藏数值；所有变化均可在档案中追溯。</p>
          </div>
        </div>
      </div>

      <div className="review-section">
        <SectionHeading title="职业变化" eyebrow="组织评估" />
        <div className={cx('career-change-box', promotion.promoted && 'is-promoted')}>
          <div className="career-change-head">
            <div>
              <span className="eyebrow">评估目标</span>
              <h3>{promotion.targetRank !== null ? `${promotion.targetRankName}（${promotion.targetRank} 级）` : '已处于最高职级'}</h3>
            </div>
            {promotion.promoted ? <Badge tone="gold">晋升</Badge> : promotion.eligible ? <Badge tone="muted">竞争未通过</Badge> : <Badge tone="muted">暂未达到条件</Badge>}
          </div>
          <p className="career-change-reason">{promotion.resultReason}</p>
          <div className="assessment-grid">
            <div>
              <span>近期考核均分</span>
              <strong>{promotion.recentAverage}</strong>
            </div>
            <div>
              <span>能力适配度</span>
              <strong>{promotion.capabilityFit}</strong>
            </div>
            <div>
              <span>竞争分</span>
              <strong>{promotion.competitionScore}</strong>
            </div>
            <div>
              <span>当前职级</span>
              <strong>{rankName(state.rank)}</strong>
            </div>
          </div>
          {!promotion.eligible && promotion.qualificationReasons.length > 0 && (
            <div className="qualification-reasons">
              <div className="mini-heading">
                <span>成长方向</span>
                <small>满足资格不等于必然晋升</small>
              </div>
              <ul>
                {promotion.qualificationReasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div className="career-change-summary">
          <span>本年度履历变化</span>
          <p>{review.careerChange}</p>
        </div>
      </div>

      {(review.delayedResults.length > 0 || review.riskSummary.length > 0 || review.newAchievements.length > 0) && (
        <div className="review-section">
          <SectionHeading title="其他记录" eyebrow="需要留意" />
          <div className="review-notes">
            {review.delayedResults.length > 0 && (
              <div className="review-note">
                <strong>延迟事项结算</strong>
                <ul>
                  {review.delayedResults.map((text, index) => (
                    <li key={`${text}-${index}`}>{text}</li>
                  ))}
                </ul>
              </div>
            )}
            {review.riskSummary.length > 0 && (
              <div className="review-note review-note-risk">
                <strong>风险与审查</strong>
                <ul>
                  {review.riskSummary.map((text, index) => (
                    <li key={`${text}-${index}`}>{text}</li>
                  ))}
                </ul>
              </div>
            )}
            {review.newAchievements.length > 0 && (
              <div className="review-note review-note-achievement">
                <strong>新解锁成就</strong>
                <ul>
                  {review.newAchievements.map((id) => (
                    <li key={id}>{ACHIEVEMENT_MAP[id]?.name ?? id}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="review-footer">
        {hasEnding ? (
          <>
            <p className="ending-hint">职业生涯已到达终点。年度考核记录已经写入档案，你仍可查看完整人生结局。</p>
            <button type="button" className="button button-primary button-large" onClick={onViewEnding}>
              查看人生结局
            </button>
          </>
        ) : (
          <>
            <p className="next-hint">确认无误后，再进入下一年。下一年度开始时，你将重新选择工作重点与节奏。</p>
            <button type="button" className="button button-primary button-large" onClick={onNextYear}>
              进入下一年
            </button>
          </>
        )}
      </div>
    </section>
  );
}
