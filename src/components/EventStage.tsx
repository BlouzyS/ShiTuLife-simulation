import { EVENT_CATEGORY_LABELS } from '@/data/events';
import { FOCUSES, PACES } from '@/data/focuses';
import { getChoiceAvailability, getCurrentEvent } from '@/domain/events';
import { formatSigned, summarizeEffects } from '@/domain/effects';
import { focusName, paceName, rankName } from '@/domain/display';
import type { GameState } from '@/domain/types';
import { Badge, cx } from './ui';

export function EventCard({ state, onChoose }: { state: GameState; onChoose: (choiceId: string) => void }) {
  const event = getCurrentEvent(state);
  if (!event) {
    return (
      <section className="panel event-panel">
        <div className="eyebrow">事件</div>
        <h2>事件暂时无法加载</h2>
        <p className="panel-note">当前事件记录可能已损坏。请尝试返回首页后继续游戏；若问题持续，请从存档管理载入较早的存档。</p>
      </section>
    );
  }
  const availability = getChoiceAvailability(state, event);
  return (
    <section className="panel event-panel" aria-label="当前事件">
      <div className="event-topline">
        <Badge tone="gold">{EVENT_CATEGORY_LABELS[event.category]}</Badge>
        <span className="event-meta">
          第 {state.year} 年 · {state.age} 岁 · {rankName(state.rank)}
        </span>
      </div>
      <h2 className="event-title">{event.title}</h2>
      <p className="event-description">{event.description}</p>
      <div className="choice-intro">
        <span>你决定：</span>
        <small>选择会立即结算并写入职业履历，不能撤回。</small>
      </div>
      <div className="choice-list" role="group" aria-label="事件选项">
        {availability.map(({ choice, enabled, reason }, index) => (
          <button
            key={choice.id}
            type="button"
            className={cx('choice-button', !enabled && 'is-locked')}
            disabled={!enabled}
            aria-disabled={!enabled}
            onClick={() => onChoose(choice.id)}
          >
            <span className="choice-letter" aria-hidden="true">
              {String.fromCharCode(65 + index)}
            </span>
            <span className="choice-copy">
              <strong>{choice.text}</strong>
              {choice.preview && <span className="choice-preview">{choice.preview}</span>}
              {!enabled && <span className="choice-locked">{reason ?? '当前条件不满足。'}</span>}
            </span>
            <span className="choice-arrow" aria-hidden="true">›</span>
          </button>
        ))}
      </div>
      <div className="event-footer">
        <span>年度重点：{focusName(state.focus)}</span>
        <span>工作节奏：{paceName(state.pace)}</span>
        <span>事件类型：{event.chain ? '跨年度事件链' : '独立事件'}</span>
      </div>
    </section>
  );
}

export function ResultPanel({ state, onContinue }: { state: GameState; onContinue: () => void }) {
  const resolution = state.currentResolution;
  if (!resolution) {
    return (
      <section className="panel event-panel">
        <div className="eyebrow">事件结果</div>
        <h2>没有待确认的结果</h2>
      </section>
    );
  }
  const effectSummary = summarizeEffects(resolution.appliedEffects);
  const hasRisk = resolution.riskRecordsAdded.length > 0;
  const hasDelayed = resolution.delayedScheduled.length > 0;
  const ending = Boolean(resolution.ending);
  const nextLabel = ending
    ? '面对这个结局'
    : state.pendingEvents.length > 0
      ? '继续处理下一件事'
      : '进入年度考核';
  return (
    <section className={cx('panel event-panel result-panel', resolution.tone === 'bad' && 'tone-bad', resolution.tone === 'good' && 'tone-good')} aria-label="事件结果">
      <div className="event-topline">
        <Badge tone="teal">事件结果</Badge>
        <span className="event-meta">{resolution.eventTitle}</span>
      </div>
      <div className="result-choice">
        <span>你的选择</span>
        <strong>{resolution.choiceText}</strong>
      </div>
      <p className="result-text">{resolution.resultText}</p>
      {resolution.outcomeText && <p className="result-text outcome-text">{resolution.outcomeText}</p>}
      {effectSummary.length > 0 && (
        <div className="result-effects">
          <div className="mini-heading">
            <span>立即变化</span>
            <small>仅显示实际发生的数值变化</small>
          </div>
          <div className="effect-chips">
            {effectSummary.map((effect) => (
              <span key={effect.key} className={cx('effect-chip', effect.amount > 0 ? 'is-positive' : 'is-negative', effect.hidden && 'is-hidden')}>
                {effect.label}
                {effect.hidden ? '：风险等级可能变化' : ` ${formatSigned(effect.amount)}`}
              </span>
            ))}
          </div>
        </div>
      )}
      {hasRisk && (
        <div className="risk-notice">
          <strong>风险记录已留下</strong>
          <ul>
            {resolution.riskRecordsAdded.map((record, index) => (
              <li key={`${record.title}-${index}`}>
                <Badge tone={record.severity >= 3 ? 'red' : record.severity === 2 ? 'gold' : 'muted'}>程度 {record.severity}</Badge>
                <span>{record.title}：{record.detail}</span>
              </li>
            ))}
          </ul>
          <p>相关记录将进入后续审查程序；处理结果以审查结论为准。</p>
        </div>
      )}
      {hasDelayed && (
        <div className="delayed-notice">
          <strong>后续影响</strong>
          <ul>
            {resolution.delayedScheduled.map((item, index) => (
              <li key={`${item.dueYear}-${index}`}>第 {item.dueYear} 年：{item.resultText}</li>
            ))}
          </ul>
        </div>
      )}
      {resolution.chainScheduled && (
        <div className="chain-notice">
          <Badge tone="gold">事件链继续</Badge>
          <span>后续发展将在第 {resolution.chainScheduled.dueYear} 年出现。不同选择会改变之后的处境。</span>
        </div>
      )}
      {resolution.nextEventId && <div className="chain-notice"><Badge tone="gold">后续事件</Badge><span>新的关联事件已进入后续日程。</span></div>}
      {ending && (
        <div className="ending-notice">
          <strong>职业生涯将在此结束</strong>
          <p>确认后进入人生结局页。你仍可阅读完整履历、成就与结局评价，但不能继续推进职业。</p>
        </div>
      )}
      <div className="result-actions">
        <button type="button" className="button button-primary button-large" onClick={onContinue}>
          {nextLabel}
        </button>
      </div>
    </section>
  );
}
