import { useEffect, useState } from 'react';
import { AnnualReviewPanel } from '@/components/AnnualReviewPanel';
import { EndingPage } from '@/components/EndingPage';
import { EventCard, ResultPanel } from '@/components/EventStage';
import { CharacterCard, GovernancePanel, StatusPanel, TimelinePreview } from '@/components/GamePanels';
import { YearStartPanel } from '@/components/YearStartPanel';
import { formatSavedAt } from '@/services/storage';
import { difficultyName, rankName, regionDisplay, riskSummary } from '@/domain/display';
import type { FocusId, GameAction, GameState, PaceId } from '@/domain/types';
import { cx } from '@/components/ui';

type DrawerTab = 'character' | 'governance' | 'status' | 'timeline';

export function GamePage({
  state,
  lastSavedAt,
  saveError,
  onAction,
  onOpenArchive,
  onOpenSave,
  onOpenSettings,
  onHome,
  onResign,
  onRestart,
  onSameBackground,
}: {
  state: GameState;
  lastSavedAt: string;
  saveError?: string;
  onAction: (action: GameAction) => void;
  onOpenArchive: () => void;
  onOpenSave: () => void;
  onOpenSettings: () => void;
  onHome: () => void;
  onResign: () => void;
  onRestart: () => void;
  onSameBackground: () => void;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('character');

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [state.phase, state.year, state.currentEventId]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previous;
    };
  }, [drawerOpen]);

  const startYear = (focus: FocusId, pace: PaceId) => onAction({ type: 'START_YEAR', focus, pace });

  return (
    <div className="game-shell">
      <header className="game-header">
        <div className="game-header-inner">
          <button type="button" className="brand-button" onClick={onHome} aria-label="返回首页">
            <span className="brand-seal" aria-hidden="true">仕</span>
            <span className="brand-copy">
              <strong>仕途人生</strong>
              <small>公共治理人生模拟</small>
            </span>
          </button>
          <div className="header-status">
            <span>{state.calendarYear} 年 · 第 {state.year} 年</span>
            <span>{state.age} 岁</span>
            <span>{rankName(state.rank)}</span>
            <span className="header-region">{regionDisplay(state.regionId)}</span>
          </div>
          <nav className="header-nav" aria-label="游戏菜单">
            <button type="button" className="nav-button mobile-status-button" onClick={() => setDrawerOpen(true)}>
              状态
            </button>
            <button type="button" className="nav-button" onClick={onOpenArchive}>档案</button>
            <button type="button" className="nav-button" onClick={onOpenSave}>保存</button>
            <button type="button" className="nav-button" onClick={onOpenSettings}>设置</button>
            <button type="button" className="nav-button nav-home" onClick={onHome}>首页</button>
          </nav>
        </div>
        <div className="save-strip">
          <span className={cx(saveError && 'save-error')}>
            {saveError ? `自动保存失败：${saveError}` : lastSavedAt ? `已自动保存 ${formatSavedAt(lastSavedAt)}` : '自动保存已开启'}
          </span>
          <span>{difficultyName(state.setup.difficulty)} · {state.setup.timeMode === 'quick' ? '快速模式' : '标准模式'}</span>
        </div>
      </header>

      {state.phase === 'ENDING' ? (
        <main className="game-main ending-main">
          <EndingPage state={state} onRestart={onRestart} onSameBackground={onSameBackground} onHome={onHome} />
        </main>
      ) : (
        <main className="game-main">
          <div className="mobile-summary" aria-label="当前状态摘要">
            <div><span>健康</span><strong>{Math.round(state.personal.health)}</strong></div>
            <div><span>压力</span><strong>{Math.round(state.personal.stress)}</strong></div>
            <div><span>绩效</span><strong>{Math.round(state.metrics.performance)}</strong></div>
            <div><span>口碑</span><strong>{Math.round(state.metrics.publicReputation)}</strong></div>
            <div><span>风险</span><strong>{riskSummary(state).level}</strong></div>
          </div>
          <div className="game-grid">
            <aside className="col-left" aria-label="角色侧栏">
              <CharacterCard state={state} onResign={onResign} />
            </aside>
            <div className="col-main">
              {state.phase === 'YEAR_START' && (
                <YearStartPanel key={state.year} state={state} onStart={startYear} />
              )}
              {state.phase === 'EVENT_PENDING' && (
                <EventCard state={state} onChoose={(choiceId) => onAction({ type: 'CHOOSE_OPTION', choiceId })} />
              )}
              {state.phase === 'EVENT_RESOLVED' && (
                <ResultPanel state={state} onContinue={() => onAction({ type: 'CONTINUE' })} />
              )}
              {state.phase === 'ANNUAL_REVIEW' && (
                <AnnualReviewPanel
                  state={state}
                  onNextYear={() => onAction({ type: 'NEXT_YEAR' })}
                  onViewEnding={() => onAction({ type: 'VIEW_ENDING' })}
                />
              )}
            </div>
            <aside className="col-right" aria-label="治理与状态侧栏">
              <GovernancePanel state={state} />
              <StatusPanel state={state} />
              <TimelinePreview state={state} />
            </aside>
          </div>
        </main>
      )}

      {drawerOpen && (
        <div
          className="drawer-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setDrawerOpen(false);
          }}
        >
          <aside className="drawer-panel" role="dialog" aria-modal="true" aria-label="角色与治理状态">
            <div className="drawer-head">
              <div>
                <div className="eyebrow">角色与治理状态</div>
                <h2>{state.profile.name}</h2>
              </div>
              <button type="button" className="icon-button" onClick={() => setDrawerOpen(false)} aria-label="关闭状态面板">✕</button>
            </div>
            <div className="drawer-tabs" role="tablist" aria-label="状态分类">
              {([
                ['character', '角色'],
                ['governance', '治理'],
                ['status', '状态'],
                ['timeline', '履历'],
              ] as [DrawerTab, string][]).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={drawerTab === id}
                  className={cx('drawer-tab', drawerTab === id && 'is-active')}
                  onClick={() => setDrawerTab(id)}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="drawer-body">
              {drawerTab === 'character' && <CharacterCard state={state} onResign={() => { setDrawerOpen(false); onResign(); }} />}
              {drawerTab === 'governance' && <GovernancePanel state={state} />}
              {drawerTab === 'status' && <StatusPanel state={state} />}
              {drawerTab === 'timeline' && <TimelinePreview state={state} />}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
