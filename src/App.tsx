import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ACHIEVEMENT_MAP } from '@/data/achievements';
import { randomSeed } from '@/data/backgrounds';
import { ConfirmDialog, ToastStack, type ToastItem } from '@/components/ui';
import { SaveManagerModal } from '@/components/SaveManagerModal';
import { SettingsModal } from '@/components/SettingsModal';
import { applyGameAction, createGame } from '@/domain/engine';
import type { GameAction, GameState, SetupOptions } from '@/domain/types';
import { ArchivePage } from '@/pages/ArchivePage';
import { CreatePage } from '@/pages/CreatePage';
import { GamePage } from '@/pages/GamePage';
import { HistoryPage } from '@/pages/HistoryPage';
import { HomePage } from '@/pages/HomePage';
import {
  archiveRun,
  clearAllGameStorage,
  defaultSettings,
  loadAuto,
  loadHistory,
  loadSettings,
  recordAchievements,
  saveAuto,
  saveSettings,
  listSlots,
  type SettingsStore,
  type SlotInfo,
} from '@/services/storage';
import { cx } from '@/components/ui';

type View = 'home' | 'create' | 'game' | 'archive' | 'history';

function makeGameId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `run-${crypto.randomUUID()}`;
    }
  } catch {
    // 忽略，使用时间戳回退。
  }
  return `run-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function refreshAutoSlot(): SlotInfo | null {
  return listSlots().slots.find((slot) => slot.slot === 'auto') ?? null;
}

export function App() {
  const [view, setView] = useState<View>('home');
  const [game, setGame] = useState<GameState | null>(null);
  const [settings, setSettings] = useState<SettingsStore>(() => loadSettings());
  const [lastSavedAt, setLastSavedAt] = useState('');
  const [saveError, setSaveError] = useState<string | undefined>(undefined);
  const [autoInfo, setAutoInfo] = useState<SlotInfo | null>(() => refreshAutoSlot());
  const [draftSetup, setDraftSetup] = useState<SetupOptions | null>(null);
  const [createKey, setCreateKey] = useState(0);
  const [showSave, setShowSave] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showResign, setShowResign] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastIdRef = useRef(0);
  const actionLockRef = useRef(false);
  const previousAchievementsRef = useRef<{ gameId: string; ids: Set<string> }>({ gameId: '', ids: new Set() });
  const archivedRef = useRef<Set<string>>(new Set());
  const lastSaveErrorRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [view]);

  const addToast = useCallback((message: string, tone: ToastItem['tone'] = 'info') => {
    const id = (toastIdRef.current += 1);
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, 4600);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  // 自动保存与自动归档。
  useEffect(() => {
    if (!game) return;
    const result = saveAuto(game);
    if (result.ok) {
      setLastSavedAt(new Date().toISOString());
      setSaveError(undefined);
      lastSaveErrorRef.current = undefined;
    } else {
      setSaveError(result.error);
      if (lastSaveErrorRef.current !== result.error) {
        lastSaveErrorRef.current = result.error;
        addToast(result.error ?? '自动保存失败。', 'error');
      }
    }
    recordAchievements(game);
    if (game.ending && !archivedRef.current.has(game.gameId)) {
      archivedRef.current.add(game.gameId);
      archiveRun(game);
    }
  }, [game, addToast]);

  // 解锁成就提示。
  useEffect(() => {
    if (!game) return;
    const previous = previousAchievementsRef.current;
    if (previous.gameId === game.gameId) {
      const newOnes = game.achievements.filter((id) => !previous.ids.has(id));
      if (newOnes.length > 0) {
        addToast(`解锁成就：${newOnes.map((id) => ACHIEVEMENT_MAP[id]?.name ?? id).join('、')}`, 'success');
      }
    }
    previousAchievementsRef.current = { gameId: game.gameId, ids: new Set(game.achievements) };
  }, [game, addToast]);

  const handleAction = useCallback(
    (action: GameAction) => {
      if (!game || actionLockRef.current) return;
      actionLockRef.current = true;
      window.setTimeout(() => {
        actionLockRef.current = false;
      }, 140);
      const result = applyGameAction(game, action);
      if (!result.ok || !result.state) {
        addToast(result.error ?? '操作失败，请稍后再试。', 'error');
        return;
      }
      setGame(result.state);
    },
    [game, addToast],
  );

  const handleNewGame = () => {
    setDraftSetup(null);
    setCreateKey((value) => value + 1);
    setView('create');
  };

  const handleStart = (setup: SetupOptions) => {
    const created = createGame(setup, { gameId: makeGameId() });
    if (!created.ok || !created.state) {
      addToast(created.errors[0] ?? '角色创建失败，请检查输入。', 'error');
      return;
    }
    previousAchievementsRef.current = { gameId: created.state.gameId, ids: new Set(created.state.achievements) };
    setGame(created.state);
    setLastSavedAt('');
    setSaveError(undefined);
    setDraftSetup(null);
    setView('game');
    addToast('新的一局开始了。祝你在这段职业生涯里做出不后悔的选择。', 'success');
  };

  const handleContinue = () => {
    const result = loadAuto();
    if (!result.ok || !result.value) {
      addToast(result.error ?? '没有可继续的自动存档。', 'error');
      setAutoInfo(refreshAutoSlot());
      return;
    }
    previousAchievementsRef.current = { gameId: result.value.gameId, ids: new Set(result.value.achievements) };
    setGame(result.value);
    setView('game');
    addToast('已继续上次的职业生涯。', 'info');
  };

  const handleLoadState = (state: GameState) => {
    previousAchievementsRef.current = { gameId: state.gameId, ids: new Set(state.achievements) };
    setGame(state);
    setView('game');
    setLastSavedAt(new Date().toISOString());
    setSaveError(undefined);
  };

  const handleResignConfirm = () => {
    setShowResign(false);
    handleAction({ type: 'RESIGN' });
  };

  const handleOpenArchive = () => {
    if (game) setView('archive');
  };

  const handleHome = () => {
    setView('home');
    setAutoInfo(refreshAutoSlot());
  };

  const handleCreateBack = () => {
    setView('home');
    setAutoInfo(refreshAutoSlot());
  };

  const handleRestart = () => {
    setDraftSetup(null);
    setCreateKey((value) => value + 1);
    setView('create');
  };

  const handleSameBackground = () => {
    if (!game) {
      handleRestart();
      return;
    }
    setDraftSetup({
      ...game.setup,
      name: game.profile.name,
      seed: randomSeed(),
      abilityPoints: { ...game.setup.abilityPoints },
    });
    setCreateKey((value) => value + 1);
    setView('create');
  };

  const handleSettingsChange = (next: SettingsStore) => {
    setSettings(next);
    const result = saveSettings(next);
    if (!result.ok) addToast(result.error ?? '设置保存失败。', 'error');
  };

  const handleClearAll = () => {
    clearAllGameStorage();
    setGame(null);
    setSettings(defaultSettings());
    setAutoInfo(null);
    setLastSavedAt('');
    setSaveError(undefined);
    previousAchievementsRef.current = { gameId: '', ids: new Set() };
    archivedRef.current.clear();
    setView('home');
    addToast('本地游戏数据已清除。', 'info');
  };

  const localData = useMemo(() => {
    const slots = listSlots();
    const history = loadHistory();
    return slots.slots.length > 0 || history.runs.length > 0 || Object.keys(history.achievements).length > 0 || Boolean(settings.animations === false);
  }, [game, showSettings, view, settings.animations]);

  const homeAutoInfo = view === 'home' ? refreshAutoSlot() : autoInfo;

  return (
    <div className={cx('app', !settings.animations && 'no-anim')}>
      {view === 'home' && (
        <HomePage
          autoInfo={homeAutoInfo}
          onNewGame={handleNewGame}
          onContinue={handleContinue}
          onOpenHistory={() => setView('history')}
          onOpenSaves={() => setShowSave(true)}
          onOpenSettings={() => setShowSettings(true)}
        />
      )}
      {view === 'create' && (
        <CreatePage
          key={createKey}
          initialSetup={draftSetup}
          onStart={handleStart}
          onBack={handleCreateBack}
        />
      )}
      {view === 'game' && game && (
        <GamePage
          state={game}
          lastSavedAt={lastSavedAt}
          saveError={saveError}
          onAction={handleAction}
          onOpenArchive={handleOpenArchive}
          onOpenSave={() => setShowSave(true)}
          onOpenSettings={() => setShowSettings(true)}
          onHome={handleHome}
          onResign={() => setShowResign(true)}
          onRestart={handleRestart}
          onSameBackground={handleSameBackground}
        />
      )}
      {view === 'archive' && game && (
        <ArchivePage state={game} onBack={() => setView('game')} />
      )}
      {view === 'history' && (
        <HistoryPage onBack={handleHome} />
      )}
      {view === 'game' && !game && (
        <HomePage
          autoInfo={homeAutoInfo}
          onNewGame={handleNewGame}
          onContinue={handleContinue}
          onOpenHistory={() => setView('history')}
          onOpenSaves={() => setShowSave(true)}
          onOpenSettings={() => setShowSettings(true)}
        />
      )}

      <SaveManagerModal
        open={showSave}
        onClose={() => {
          setShowSave(false);
          setAutoInfo(refreshAutoSlot());
        }}
        currentState={game}
        onLoadState={handleLoadState}
        onToast={addToast}
      />
      <SettingsModal
        open={showSettings}
        settings={settings}
        onChange={handleSettingsChange}
        onClose={() => setShowSettings(false)}
        onClearAll={handleClearAll}
        hasLocalData={localData}
      />
      <ConfirmDialog
        open={showResign}
        title="申请辞去公职？"
        message="辞职后职业生涯将立即结束，进入人生结局页。你将无法继续推进职业，但仍可阅读完整履历与结局评价。此决定不可撤销。"
        confirmLabel="确认辞职"
        cancelLabel="继续履职"
        danger
        onConfirm={handleResignConfirm}
        onCancel={() => setShowResign(false)}
      />
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
