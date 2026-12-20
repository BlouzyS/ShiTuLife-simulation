import { useEffect, useRef, useState } from 'react';
import {
  MANUAL_SLOTS,
  deleteSlot,
  exportSave,
  formatSavedAt,
  listSlots,
  loadAuto,
  loadSlot,
  parseSaveText,
  saveSlot,
  type SlotInfo,
} from '@/services/storage';
import type { GameState } from '@/domain/types';
import { Badge, ConfirmDialog, Modal, cx } from './ui';

interface ConfirmState {
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
}

function phaseLabel(phase: string): string {
  switch (phase) {
    case 'YEAR_START': return '年度开局';
    case 'EVENT_PENDING': return '事件待决';
    case 'EVENT_RESOLVED': return '事件结果';
    case 'ANNUAL_REVIEW': return '年度考核';
    case 'ENDING': return '结局';
    default: return phase || '—';
  }
}

export function SaveManagerModal({
  open,
  onClose,
  currentState,
  onLoadState,
  onToast,
}: {
  open: boolean;
  onClose: () => void;
  currentState: GameState | null;
  onLoadState: (state: GameState) => void;
  onToast: (message: string, tone?: 'info' | 'success' | 'error') => void;
}) {
  const [auto, setAuto] = useState<SlotInfo | null>(null);
  const [slots, setSlots] = useState<(SlotInfo | null)[]>(Array.from({ length: MANUAL_SLOTS }, () => null));
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const refresh = () => {
    const result = listSlots();
    setAuto(result.slots.find((s) => s.slot === 'auto') ?? null);
    setSlots(Array.from({ length: MANUAL_SLOTS }, (_, index) => result.slots.find((s) => s.slot === index) ?? null));
    if (result.errors.length > 0) setError(result.errors[0]);
  };

  useEffect(() => {
    if (open) {
      setError('');
      refresh();
    }
  }, [open]);

  const doSave = (slot: number) => {
    if (!currentState) {
      onToast('当前没有进行中的游戏，无法保存。', 'error');
      return;
    }
    const result = saveSlot(slot, currentState);
    if (!result.ok) {
      setError(result.error ?? '保存失败。');
      onToast(result.error ?? '保存失败。', 'error');
      return;
    }
    onToast(`已保存到手动存档 ${slot + 1}。`, 'success');
    setError('');
    refresh();
  };

  const requestSave = (slot: number) => {
    const existing = slots[slot];
    if (existing) {
      setConfirm({
        title: `覆盖手动存档 ${slot + 1}？`,
        message: `该存档位已有“${existing.name} · 第 ${existing.year} 年”的记录。覆盖后旧进度将无法恢复。`,
        confirmLabel: '确认覆盖',
        danger: true,
        onConfirm: () => { setConfirm(null); doSave(slot); },
      });
    } else {
      doSave(slot);
    }
  };

  const doLoad = (state: GameState) => {
    onLoadState(state);
    onToast('存档已载入。', 'success');
    onClose();
  };

  const requestLoad = (slot: number | 'auto') => {
    const load = () => {
      const result = slot === 'auto' ? loadAuto() : loadSlot(slot);
      if (!result.ok || !result.value) {
        setError(result.error ?? '载入失败。');
        onToast(result.error ?? '载入失败。', 'error');
        return;
      }
      doLoad(result.value);
    };
    if (currentState) {
      setConfirm({
        title: '载入这个存档？',
        message: '载入后，当前进行中的进度将被替换。系统已自动保存当前进度，但你仍可通过其他存档位恢复。',
        confirmLabel: '确认载入',
        onConfirm: () => { setConfirm(null); load(); },
      });
    } else {
      load();
    }
  };

  const requestDelete = (slot: number) => {
    const info = slots[slot];
    if (!info) return;
    setConfirm({
      title: `删除手动存档 ${slot + 1}？`,
      message: `将删除“${info.name} · 第 ${info.year} 年”的存档。此操作不可撤销，但不会影响自动存档、其他手动存档与历史档案。`,
      confirmLabel: '确认删除',
      danger: true,
      onConfirm: () => {
        setConfirm(null);
        deleteSlot(slot);
        refresh();
        onToast('存档已删除。', 'info');
      },
    });
  };

  const handleExport = () => {
    if (!currentState) {
      onToast('当前没有进行中的游戏，无法导出。', 'error');
      return;
    }
    try {
      const content = exportSave(currentState);
      const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `仕途人生-存档-${currentState.profile.name}-第${currentState.year}年.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      onToast('存档文件已导出。', 'success');
    } catch {
      onToast('导出失败，请检查浏览器下载权限。', 'error');
    }
  };

  const handleImportFile = (file: File | undefined) => {
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      setError('存档文件过大（超过 3 MB），已拒绝导入。');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const parsed = parseSaveText(text);
      if (!parsed.ok || !parsed.value) {
        setError(parsed.error ?? '导入失败：存档校验未通过。');
        onToast('导入失败：存档无效，现有存档未被修改。', 'error');
        return;
      }
      const state = parsed.value;
      const loadImported = () => {
        setError('');
        doLoad(state);
      };
      if (currentState) {
        setConfirm({
          title: '载入导入的存档？',
          message: '导入文件已通过校验。载入后将替换当前进行中的进度；原存档不会被删除，但请确认你仍保留需要的备份。',
          confirmLabel: '载入导入存档',
          onConfirm: () => { setConfirm(null); loadImported(); },
        });
      } else {
        loadImported();
      }
    };
    reader.onerror = () => setError('读取存档文件失败，请重试。');
    reader.readAsText(file, 'utf-8');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <>
      <Modal open={open} title="存档管理" eyebrow="自动存档与手动存档" onClose={onClose} size="lg">
        <div className="save-manager">
          <div className="save-manager-note">
            <Badge tone="teal">自动保存</Badge>
            <p>每次确认事件选择、年末结算、岗位变化与结局后，系统都会保存当前完整状态。刷新页面后可在首页点击“继续游戏”回到保存阶段。</p>
          </div>

          <div className="slot-list">
            <div className="slot-row slot-auto">
              <div className="slot-main">
                <div className="slot-title"><strong>自动存档</strong><Badge tone="gold">系统维护</Badge></div>
                {auto ? (
                  auto.valid ? (
                    <p>{auto.name} · 第 {auto.year} 年 · {auto.age} 岁 · {auto.rankName} · {phaseLabel(auto.phase)}{auto.endingTitle ? ` · ${auto.endingTitle}` : ''} · 保存于 {formatSavedAt(auto.savedAt)}</p>
                  ) : (
                    <p className="slot-error">{auto.error ?? '自动存档损坏。'}</p>
                  )
                ) : (
                  <p>还没有自动存档。</p>
                )}
              </div>
              <div className="slot-actions">
                <button type="button" className="button button-secondary button-small" disabled={!auto?.valid} onClick={() => requestLoad('auto')}>载入</button>
              </div>
            </div>

            {slots.map((info, index) => (
              <div key={index} className="slot-row">
                <div className="slot-main">
                  <div className="slot-title"><strong>手动存档 {index + 1}</strong>{info?.valid && <Badge tone="teal">{phaseLabel(info.phase)}</Badge>}</div>
                  {info ? (
                    info.valid ? (
                      <p>{info.name} · 第 {info.year} 年 · {info.age} 岁 · {info.rankName}{info.endingTitle ? ` · ${info.endingTitle}` : ''} · 保存于 {formatSavedAt(info.savedAt)}</p>
                    ) : (
                      <p className="slot-error">{info.error ?? '该存档损坏。'}</p>
                    )
                  ) : (
                    <p>空存档位。</p>
                  )}
                </div>
                <div className="slot-actions">
                  <button type="button" className="button button-secondary button-small" disabled={!currentState} onClick={() => requestSave(index)}>
                    {info ? '覆盖保存' : '保存'}
                  </button>
                  <button type="button" className="button button-ghost button-small" disabled={!info?.valid} onClick={() => requestLoad(index)}>载入</button>
                  <button type="button" className="button button-ghost button-small danger-text" disabled={!info} onClick={() => requestDelete(index)}>删除</button>
                </div>
              </div>
            ))}
          </div>

          {error && <div className="inline-error" role="alert">{error}</div>}

          <div className="save-transfer">
            <div>
              <strong>导出 / 导入 JSON</strong>
              <p>导出的文件只包含本局游戏状态，不包含账号、密码或其他个人信息。导入前会完整校验版本、字段与事件 ID；校验失败不会覆盖现有存档。</p>
            </div>
            <div className="save-transfer-actions">
              <button type="button" className="button button-secondary button-small" onClick={handleExport} disabled={!currentState}>导出当前存档</button>
              <button type="button" className="button button-secondary button-small" onClick={() => fileInputRef.current?.click()}>导入存档文件</button>
              <input ref={fileInputRef} type="file" accept="application/json,.json" className="sr-only" aria-label="选择要导入的存档文件" onChange={(event) => handleImportFile(event.target.files?.[0])} />
            </div>
          </div>
          <p className="save-privacy">所有存档仅保存在当前浏览器与当前站点来源下。清除浏览器站点数据或更换浏览器、域名后，存档不会自动迁移，请先导出备份。</p>
        </div>
      </Modal>
      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm?.title ?? ''}
        message={confirm?.message ?? ''}
        confirmLabel={confirm?.confirmLabel ?? '确认'}
        danger={confirm?.danger}
        onConfirm={() => confirm?.onConfirm()}
        onCancel={() => setConfirm(null)}
      />
    </>
  );
}
