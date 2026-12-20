import { useState } from 'react';
import { ACHIEVEMENTS } from '@/data/achievements';
import { ALL_EVENTS, CHAIN_IDS } from '@/data/events';
import type { SettingsStore } from '@/services/storage';
import { ConfirmDialog, Modal } from './ui';

export function SettingsModal({
  open,
  settings,
  onChange,
  onClose,
  onClearAll,
  hasLocalData,
}: {
  open: boolean;
  settings: SettingsStore;
  onChange: (next: SettingsStore) => void;
  onClose: () => void;
  onClearAll: () => void;
  hasLocalData: boolean;
}) {
  const [confirmClear, setConfirmClear] = useState(false);
  return (
    <>
      <Modal open={open} title="设置" eyebrow="本地偏好" onClose={onClose} size="md">
        <div className="settings-list">
          <div className="settings-row">
            <div>
              <strong>界面动效</strong>
              <p>开启后，事件结果、面板切换与轻量提示会使用淡入和过渡动画。关闭后减少动态效果，适合对动效敏感或希望更快操作的玩家。</p>
            </div>
            <label className="switch">
              <input
                type="checkbox"
                checked={settings.animations}
                onChange={(event) => onChange({ ...settings, animations: event.target.checked })}
                aria-label="开启界面动效"
              />
              <span className="switch-track" aria-hidden="true" />
            </label>
          </div>

          <div className="settings-row">
            <div>
              <strong>音频</strong>
              <p>本作当前没有背景音乐或音效，因此不提供空的音量控件。所有反馈通过文字、数值与轻量动画呈现。</p>
            </div>
          </div>

          <div className="settings-row">
            <div>
              <strong>内容规模</strong>
              <p>{ALL_EVENTS.length} 个独立事件 · {CHAIN_IDS.length} 条跨年度事件链 · {ACHIEVEMENTS.length} 项本地成就 · 9 级职级 · 6 类岗位领域。</p>
            </div>
          </div>

          <div className="settings-row">
            <div>
              <strong>隐私与本地存储</strong>
              <p>游戏不请求、不存储、不上传真实身份、账号密码或无关个人信息；没有后端、排行榜、充值、广告或运行期大模型调用。所有存档、历史档案、成就与设置只保存在当前浏览器与当前站点来源下。</p>
            </div>
          </div>

          <div className="settings-danger">
            <div>
              <strong>清除本地游戏数据</strong>
              <p>将删除自动存档、3 个手动存档、历史档案、成就与设置。只操作本游戏自己的存储键，不会清除其他应用或网站的数据。此操作不可撤销，建议先在“存档管理”中导出备份。</p>
            </div>
            <button type="button" className="button button-danger button-small" disabled={!hasLocalData} onClick={() => setConfirmClear(true)}>
              清除本地游戏数据
            </button>
          </div>
        </div>
      </Modal>
      <ConfirmDialog
        open={confirmClear}
        title="清除本地游戏数据？"
        message="自动存档、手动存档、历史档案、成就与设置都将被删除，且无法恢复。此操作不会影响其他站点或应用的数据。"
        confirmLabel="确认清除"
        danger
        onConfirm={() => {
          setConfirmClear(false);
          onClearAll();
          onClose();
        }}
        onCancel={() => setConfirmClear(false)}
      />
    </>
  );
}
