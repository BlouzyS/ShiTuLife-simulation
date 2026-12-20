import { expect, test, type Page } from '@playwright/test';

async function clearLocalData(page: Page): Promise<void> {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.getByRole('button', { name: '开始新的人生' })).toBeVisible();
}

async function startPresetGame(page: Page, timeMode: 'quick' | 'standard' = 'quick'): Promise<void> {
  await page.getByRole('button', { name: '开始新的人生' }).click();
  await expect(page.getByRole('heading', { name: '从哪一段背景出发？' })).toBeVisible();
  if (timeMode === 'quick') {
    await page.locator('.option-card').filter({ hasText: '快速模式' }).click();
  }
  await page.getByRole('button', { name: '开始这一局' }).click();
  await expect(page.locator('.game-shell')).toBeVisible();
  await expect(page.locator('.year-start-panel')).toBeVisible();
}

async function playToEndingWithLearningRecovery(page: Page): Promise<void> {
  for (let i = 0; i < 500; i += 1) {
    if ((await page.locator('.ending-page').count()) > 0) return;
    if ((await page.locator('.year-start-panel').count()) > 0) {
      await page.locator('.focus-card').filter({ hasText: '学习与调整' }).click();
      await page.locator('.pace-card').filter({ hasText: '恢复调整' }).click();
      await page.getByRole('button', { name: '开始这一年' }).click();
    } else if ((await page.locator('.result-actions').count()) > 0) {
      await page.locator('.result-actions button').click();
    } else if ((await page.locator('.review-panel').count()) > 0) {
      const next = page.getByRole('button', { name: '进入下一年' });
      if ((await next.count()) > 0) {
        await next.click();
      } else {
        const view = page.getByRole('button', { name: '查看人生结局' });
        if ((await view.count()) > 0) await view.click();
        else throw new Error('年度考核面板既没有下一年入口，也没有结局入口');
      }
    } else if ((await page.locator('.choice-button:not([disabled])').count()) > 0) {
      await page.locator('.choice-button:not([disabled])').first().click();
    } else {
      await page.waitForTimeout(80);
    }
    await page.waitForTimeout(20);
  }
  throw new Error('未能在预期步数内到达结局');
}

test.describe('仕途人生端到端流程', () => {
  test('桌面端：创建角色、逐年选择、年末考核并正常退休', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await clearLocalData(page);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('公共选择');
    await startPresetGame(page, 'quick');
    await expect(page.getByText('快速模式').first()).toBeVisible();
    await playToEndingWithLearningRecovery(page);
    await expect(page.locator('.ending-hero h1')).toContainText('退休');
    await expect(page.locator('.ending-page')).toContainText('本局种子');
    await expect(page.getByRole('button', { name: '重新开始' })).toBeVisible();
    await expect(page.getByRole('button', { name: '使用相同背景再来一次' })).toBeVisible();
    await expect(page.locator('.ending-action-buttons').getByRole('button', { name: '返回首页' })).toBeVisible();
    await expect(page.locator('.ending-timeline-panel .full-timeline li').first()).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test('提前退出：主动辞去公职后立即锁定结局，不能继续推进', async ({ page }) => {
    await clearLocalData(page);
    await startPresetGame(page, 'quick');
    await page.locator('.character-card').getByRole('button', { name: /申请辞去公职/ }).click();
    await expect(page.getByRole('dialog', { name: '申请辞去公职？' })).toBeVisible();
    await page.getByRole('button', { name: '确认辞职' }).click();
    await expect(page.locator('.ending-hero h1')).toHaveText('主动转身');
    await expect(page.getByRole('button', { name: '进入下一年' })).toHaveCount(0);
    await expect(page.locator('.ending-page')).toContainText('主动选择结束公职生涯');
    await page.locator('.ending-action-buttons').getByRole('button', { name: '返回首页' }).click();
    await expect(page.getByRole('button', { name: '开始新的人生' })).toBeVisible();
    await expect(page.locator('.auto-save-card')).toContainText('主动转身');
  });

  test('创建页阻止非法能力点分配，恢复 60 点后才允许开始', async ({ page }) => {
    await clearLocalData(page);
    await page.getByRole('button', { name: '开始新的人生' }).click();
    await page.getByRole('tab', { name: '自定义身份' }).click();
    const start = page.getByRole('button', { name: '开始这一局' });
    await expect(start).toBeEnabled();
    const minus = page.locator('.ability-edit-row').first().locator('.step-button').first();
    const plus = page.locator('.ability-edit-row').first().locator('.step-button').last();
    await minus.click();
    await expect(start).toBeDisabled();
    await expect(page.locator('.form-warning')).toContainText('还需要分配 1 点');
    await plus.click();
    await expect(start).toBeEnabled();
    await expect(page.locator('.form-warning')).toHaveCount(0);
  });

  test('自动保存、刷新后继续游戏与手动存档载入', async ({ page }) => {
    await clearLocalData(page);
    await startPresetGame(page, 'quick');
    await page.locator('.focus-card').filter({ hasText: '经济发展' }).click();
    await page.locator('.pace-card').filter({ hasText: '均衡履职' }).click();
    await page.getByRole('button', { name: '开始这一年' }).click();
    await expect(page.locator('.event-panel')).toBeVisible();
    await expect(page.locator('.save-strip')).toContainText('已自动保存');
    const savedYear = await page.locator('.header-status').innerText();

    await page.getByRole('button', { name: '保存' }).click();
    await expect(page.getByRole('dialog', { name: '存档管理' })).toBeVisible();
    const manualRow = page.locator('.slot-row').nth(1);
    await manualRow.getByRole('button', { name: '保存', exact: true }).click();
    await expect(page.locator('.toast').filter({ hasText: '已保存到手动存档 1' })).toBeVisible();
    await page.getByRole('button', { name: '关闭弹窗' }).click();

    await page.reload();
    await expect(page.getByRole('button', { name: '继续游戏' })).toBeEnabled();
    await expect(page.locator('.auto-save-card')).toContainText('第 1 年');
    await page.getByRole('button', { name: '继续游戏' }).click();
    await expect(page.locator('.game-shell')).toBeVisible();
    await expect(page.locator('.header-status')).toContainText(savedYear.split(' ')[0]);
    await expect(page.locator('.event-panel')).toBeVisible();

    await page.getByRole('button', { name: '保存' }).click();
    await page.locator('.slot-row').nth(1).getByRole('button', { name: '载入' }).click();
    await expect(page.getByRole('dialog', { name: '载入这个存档？' })).toBeVisible();
    await page.getByRole('button', { name: '确认载入' }).click();
    await expect(page.locator('.game-shell')).toBeVisible();
    await expect(page.locator('.event-panel')).toBeVisible();
  });

  test('移动端 390×844：无横向溢出，核心事件可操作，状态抽屉可用', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await clearLocalData(page);
    await startPresetGame(page, 'quick');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    await expect(page.locator('.mobile-summary')).toBeVisible();
    await page.getByRole('button', { name: '状态', exact: true }).click();
    await expect(page.getByRole('dialog', { name: '角色与治理状态' })).toBeVisible();
    await page.getByRole('tab', { name: '治理' }).click();
    await expect(page.locator('.drawer-panel')).toContainText('治理档案');
    await page.getByRole('button', { name: '关闭状态面板' }).click();
    await expect(page.getByRole('dialog', { name: '角色与治理状态' })).toHaveCount(0);
    await page.locator('.focus-card').filter({ hasText: '学习与调整' }).click();
    await page.locator('.pace-card').filter({ hasText: '恢复调整' }).click();
    await page.getByRole('button', { name: '开始这一年' }).click();
    await expect(page.locator('.event-panel')).toBeVisible();
    await expect(page.locator('.choice-button:not([disabled])').first()).toBeVisible();
    const overflowAfter = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflowAfter).toBeLessThanOrEqual(1);
  });
});
