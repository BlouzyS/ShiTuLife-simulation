import { useMemo, useState } from 'react';
import {
  EDUCATIONS,
  EDUCATION_LIST,
  ENTRY_PATHS,
  ENTRY_PATH_LIST,
  INITIAL_SCOPES,
  MAJOR_LIST,
  MAJORS,
  MAX_EXTRA_PER_ABILITY,
  ORIGIN_LIST,
  ORIGINS,
  PRESETS,
  PRESET_MAP,
  randomName,
  randomPointAllocation,
  randomSeed,
  setupFromPreset,
  totalExtraPoints,
  type PresetDef,
} from '@/data/backgrounds';
import { BALANCE } from '@/data/balance';
import { DIFFICULTY_LIST, TIME_MODES } from '@/data/difficulty';
import { DOMAIN_ORDER, DOMAINS, positionTitle } from '@/data/domains';
import { INITIAL_REGIONS, REGIONS } from '@/data/regions';
import { ABILITY_ROWS, domainName, rankName, regionDisplay } from '@/domain/display';
import { createInitialState, validateSetup } from '@/domain/initialState';
import type { AbilityKey, Difficulty, DomainId, EducationId, EntryPathId, Gender, InitialScopeId, MajorId, OriginId, SetupOptions, TimeMode } from '@/domain/types';
import { Badge, SectionHeading, StatBar, cx } from '@/components/ui';

type Mode = 'preset' | 'custom';

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function presetSummary(preset: PresetDef): { origin: string; education: string; major: string; path: string; scope: string; region: string } {
  return {
    origin: ORIGINS[preset.origin].name,
    education: EDUCATIONS[preset.education].name,
    major: MAJORS[preset.major].name,
    path: ENTRY_PATHS[preset.entryPath].name,
    scope: INITIAL_SCOPES.find((s) => s.id === preset.initialScope)?.name ?? preset.initialScope,
    region: REGIONS[preset.initialRegionId]?.name ?? preset.initialRegionId,
  };
}

export function CreatePage({
  initialSetup,
  onStart,
  onBack,
}: {
  initialSetup?: SetupOptions | null;
  onStart: (setup: SetupOptions) => void;
  onBack: () => void;
}) {
  const startPreset = PRESETS[0];
  const initial = initialSetup ?? setupFromPreset(startPreset, { name: randomName(), seed: randomSeed() });
  const [mode, setMode] = useState<Mode>(initial.presetId === 'custom' ? 'custom' : 'preset');
  const [setup, setSetup] = useState<SetupOptions>(initial);
  const [selectedPresetId, setSelectedPresetId] = useState(initial.presetId === 'custom' ? startPreset.id : initial.presetId);

  const validation = useMemo(() => validateSetup(setup), [setup]);
  const preview = useMemo(() => {
    if (!validation.ok) return null;
    const result = createInitialState(setup);
    return result.ok ? result.state ?? null : null;
  }, [setup, validation.ok]);
  const extraTotal = totalExtraPoints(setup.abilityPoints);

  const patch = (partial: Partial<SetupOptions>) => setSetup((prev) => ({ ...prev, ...partial }));

  const switchMode = (next: Mode) => {
    if (next === mode) return;
    if (next === 'preset') {
      const preset = PRESET_MAP[selectedPresetId] ?? PRESETS[0];
      setMode('preset');
      setSetup(setupFromPreset(preset, {
        name: setup.name,
        gender: setup.gender,
        seed: setup.seed,
        difficulty: setup.difficulty,
        timeMode: setup.timeMode,
      }));
    } else {
      setMode('custom');
      setSetup((prev) => ({
        ...prev,
        presetId: 'custom',
        age: clamp(prev.age, BALANCE.minEntryAge, BALANCE.maxEntryAge),
        abilityPoints: { ...prev.abilityPoints },
      }));
    }
  };

  const choosePreset = (preset: PresetDef) => {
    setSelectedPresetId(preset.id);
    setSetup((prev) => setupFromPreset(preset, {
      name: prev.name,
      gender: prev.gender,
      seed: prev.seed,
      difficulty: prev.difficulty,
      timeMode: prev.timeMode,
    }));
  };

  const randomize = () => {
    if (mode === 'preset') {
      const preset = PRESETS[Math.floor(Math.random() * PRESETS.length)] ?? PRESETS[0];
      setSelectedPresetId(preset.id);
      setSetup((prev) => setupFromPreset(preset, {
        name: randomName(),
        seed: randomSeed(),
        difficulty: prev.difficulty,
        timeMode: prev.timeMode,
      }));
      return;
    }
    const scopes = INITIAL_SCOPES;
    const scope = scopes[Math.floor(Math.random() * scopes.length)] ?? scopes[0];
    const regions = INITIAL_REGIONS[scope.id] ?? ['qinglan'];
    const originIds = ORIGIN_LIST.map((o) => o.id);
    const educationIds = EDUCATION_LIST.map((e) => e.id);
    const majorIds = MAJOR_LIST.map((m) => m.id);
    const pathIds = ENTRY_PATH_LIST.map((p) => p.id);
    const genderIds: Gender[] = ['unspecified', 'male', 'female'];
    setSetup({
      name: randomName(),
      gender: genderIds[Math.floor(Math.random() * genderIds.length)] ?? 'unspecified',
      age: 22 + Math.floor(Math.random() * 9),
      origin: originIds[Math.floor(Math.random() * originIds.length)] ?? 'prefecture',
      education: educationIds[Math.floor(Math.random() * educationIds.length)] ?? 'bachelor',
      major: majorIds[Math.floor(Math.random() * majorIds.length)] ?? 'publicadmin',
      entryPath: pathIds[Math.floor(Math.random() * pathIds.length)] ?? 'general_exam',
      initialScope: scope.id,
      initialRegionId: regions[Math.floor(Math.random() * regions.length)] ?? 'qinglan',
      initialDomain: DOMAIN_ORDER[Math.floor(Math.random() * DOMAIN_ORDER.length)] ?? 'coordination',
      presetId: 'custom',
      abilityPoints: randomPointAllocation(),
      difficulty: setup.difficulty,
      timeMode: setup.timeMode,
      seed: randomSeed(),
    });
  };

  const updateScope = (scope: InitialScopeId) => {
    const regions = INITIAL_REGIONS[scope] ?? [];
    setSetup((prev) => ({
      ...prev,
      initialScope: scope,
      initialRegionId: regions.includes(prev.initialRegionId) ? prev.initialRegionId : regions[0] ?? 'qinglan',
    }));
  };

  const setPoint = (key: AbilityKey, raw: number) => {
    const next = clamp(Math.round(Number.isFinite(raw) ? raw : 0), 0, MAX_EXTRA_PER_ABILITY);
    const current = setup.abilityPoints[key];
    const nextTotal = extraTotal - current + next;
    if (nextTotal > BALANCE.extraAbilityPoints) return;
    patch({ abilityPoints: { ...setup.abilityPoints, [key]: next } });
  };

  const preset = PRESET_MAP[setup.presetId] ?? null;
  const region = REGIONS[setup.initialRegionId];
  const regionOptions = INITIAL_REGIONS[setup.initialScope] ?? [];

  return (
    <div className="create-page">
      <header className="subpage-header">
        <button type="button" className="brand-button" onClick={onBack} aria-label="返回首页">
          <span className="brand-seal" aria-hidden="true">仕</span>
          <span className="brand-copy"><strong>仕途人生</strong><small>创建新角色</small></span>
        </button>
        <button type="button" className="nav-button" onClick={onBack}>返回首页</button>
      </header>
      <main className="create-main">
        <div className="create-intro">
          <Badge tone="gold">新游戏</Badge>
          <h1>从哪一段背景出发？</h1>
          <p>身份会影响能力结构、适配岗位、初始履历与初期挑战，但不会成为直接获得高位的通行证。所有背景都使用同样的额外能力点预算，任何背景经过合理发展都可以挑战不同层级的结局。</p>
        </div>

        <div className="create-grid">
          <div className="create-form">
            <div className="mode-tabs" role="tablist" aria-label="角色创建方式">
              <button type="button" role="tab" aria-selected={mode === 'preset'} className={cx('mode-tab', mode === 'preset' && 'is-active')} onClick={() => switchMode('preset')}>
                预设身份
              </button>
              <button type="button" role="tab" aria-selected={mode === 'custom'} className={cx('mode-tab', mode === 'custom' && 'is-active')} onClick={() => switchMode('custom')}>
                自定义身份
              </button>
            </div>

            {mode === 'preset' && (
              <section className="form-section">
                <SectionHeading eyebrow="五类原型" title="选择一种起点" description="预设身份的背景字段固定，但姓名、性别、难度、时间模式与种子可以调整；入职方向可在适配领域中选择。" />
                <div className="preset-grid">
                  {PRESETS.map((item) => {
                    const selected = selectedPresetId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={cx('preset-card', selected && 'is-selected')}
                        aria-pressed={selected}
                        onClick={() => choosePreset(item)}
                      >
                        <span className="preset-title-row">
                          <strong>{item.name}</strong>
                          {selected && <Badge tone="gold">已选择</Badge>}
                        </span>
                        <span className="preset-archetype">{item.archetype}</span>
                        <span className="preset-tagline">{item.tagline}</span>
                        <span className="preset-points">
                          {Object.entries(item.points).map(([key, value]) => (
                            <span key={key}>{ABILITY_ROWS.find((row) => row.key === key)?.label} +{value}</span>
                          ))}
                        </span>
                        <span className="preset-advantages">优势：{item.advantages.slice(0, 2).join('、')}</span>
                        <span className="preset-challenges">挑战：{item.challenges.slice(0, 2).join('、')}</span>
                      </button>
                    );
                  })}
                </div>
                {preset && (
                  <div className="preset-detail">
                    <p>{preset.description}</p>
                    <div className="preset-facts">
                      <div><span>籍贯</span><strong>{presetSummary(preset).origin}</strong></div>
                      <div><span>教育</span><strong>{presetSummary(preset).education}</strong></div>
                      <div><span>专业</span><strong>{presetSummary(preset).major}</strong></div>
                      <div><span>入职路径</span><strong>{presetSummary(preset).path}</strong></div>
                      <div><span>初始地域</span><strong>{presetSummary(preset).scope}</strong></div>
                      <div><span>初始地区</span><strong>{presetSummary(preset).region}</strong></div>
                    </div>
                    <div className="field">
                      <label htmlFor="preset-domain">入职方向（适配领域）</label>
                      <select id="preset-domain" value={setup.initialDomain} onChange={(event) => patch({ initialDomain: event.target.value as DomainId })}>
                        {preset.domainOptions.map((domain) => (
                          <option key={domain} value={domain}>{domainName(domain)}</option>
                        ))}
                      </select>
                      <p className="field-hint">同一预设身份可选择不同的适配方向，初始岗位会随之变化。</p>
                    </div>
                  </div>
                )}
              </section>
            )}

            {mode === 'custom' && (
              <section className="form-section">
                <SectionHeading eyebrow="自由配置" title="自定义背景" description="自由选择籍贯、教育、专业、入职路径与初始地域。额外能力点固定为 60 点，单项最多 20 点。" />
                <div className="form-grid two">
                  <div className="field">
                    <label htmlFor="custom-origin">籍贯类型</label>
                    <select id="custom-origin" value={setup.origin} onChange={(event) => patch({ origin: event.target.value as OriginId })}>
                      {ORIGIN_LIST.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                    </select>
                    <p className="field-hint">{ORIGINS[setup.origin].description}</p>
                  </div>
                  <div className="field">
                    <label htmlFor="custom-education">教育背景</label>
                    <select id="custom-education" value={setup.education} onChange={(event) => patch({ education: event.target.value as EducationId })}>
                      {EDUCATION_LIST.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                    </select>
                    <p className="field-hint">{EDUCATIONS[setup.education].description}</p>
                  </div>
                  <div className="field">
                    <label htmlFor="custom-major">专业背景</label>
                    <select id="custom-major" value={setup.major} onChange={(event) => patch({ major: event.target.value as MajorId })}>
                      {MAJOR_LIST.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                    </select>
                    <p className="field-hint">{MAJORS[setup.major].description}</p>
                  </div>
                  <div className="field">
                    <label htmlFor="custom-path">入职路径</label>
                    <select id="custom-path" value={setup.entryPath} onChange={(event) => patch({ entryPath: event.target.value as EntryPathId })}>
                      {ENTRY_PATH_LIST.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                    </select>
                    <p className="field-hint">{ENTRY_PATHS[setup.entryPath].description}</p>
                  </div>
                  <div className="field">
                    <label htmlFor="custom-scope">初始地域</label>
                    <select id="custom-scope" value={setup.initialScope} onChange={(event) => updateScope(event.target.value as InitialScopeId)}>
                      {INITIAL_SCOPES.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                    </select>
                    <p className="field-hint">{INITIAL_SCOPES.find((s) => s.id === setup.initialScope)?.description}</p>
                  </div>
                  <div className="field">
                    <label htmlFor="custom-region">初始工作地区</label>
                    <select id="custom-region" value={setup.initialRegionId} onChange={(event) => patch({ initialRegionId: event.target.value })}>
                      {regionOptions.map((id) => (
                        <option key={id} value={id}>{REGIONS[id]?.name} · {REGIONS[id]?.scenarioName}</option>
                      ))}
                    </select>
                    <p className="field-hint">{region?.description}</p>
                  </div>
                  <div className="field">
                    <label htmlFor="custom-domain">入职方向</label>
                    <select id="custom-domain" value={setup.initialDomain} onChange={(event) => patch({ initialDomain: event.target.value as DomainId })}>
                      {DOMAIN_ORDER.map((id) => <option key={id} value={id}>{DOMAINS[id].name}</option>)}
                    </select>
                    <p className="field-hint">{DOMAINS[setup.initialDomain].description}</p>
                  </div>
                </div>
              </section>
            )}

            <section className="form-section">
              <SectionHeading eyebrow="基本信息" title="姓名与入职时间" />
              <div className="form-grid two">
                <div className="field">
                  <label htmlFor="char-name">姓名</label>
                  <div className="input-with-button">
                    <input id="char-name" type="text" maxLength={20} value={setup.name} onChange={(event) => patch({ name: event.target.value })} placeholder="输入虚构姓名" autoComplete="off" />
                    <button type="button" className="button button-ghost button-small" onClick={() => patch({ name: randomName() })}>随机</button>
                  </div>
                  <p className="field-hint">仅作为文本显示，不会作为 HTML 或脚本执行。</p>
                </div>
                <div className="field">
                  <label htmlFor="char-gender">性别（可选）</label>
                  <select id="char-gender" value={setup.gender} onChange={(event) => patch({ gender: event.target.value as Gender })}>
                    <option value="unspecified">不填写</option>
                    <option value="female">女</option>
                    <option value="male">男</option>
                  </select>
                  <p className="field-hint">不改变能力、晋升概率或结局上限。</p>
                </div>
                <div className="field">
                  <label htmlFor="char-age">入职年龄</label>
                  <input
                    id="char-age"
                    type="number"
                    min={BALANCE.minEntryAge}
                    max={BALANCE.maxEntryAge}
                    value={setup.age}
                    disabled={mode === 'preset'}
                    onChange={(event) => patch({ age: clamp(Number(event.target.value) || BALANCE.minEntryAge, BALANCE.minEntryAge, BALANCE.maxEntryAge) })}
                  />
                  <p className="field-hint">游戏从 22–30 岁入职开始；默认 23 岁。预设身份使用其推荐年龄。</p>
                </div>
                <div className="field">
                  <label htmlFor="char-seed">随机种子</label>
                  <div className="input-with-button">
                    <input id="char-seed" type="text" maxLength={40} value={setup.seed} onChange={(event) => patch({ seed: event.target.value })} placeholder="输入随机种子" autoComplete="off" spellCheck={false} />
                    <button type="button" className="button button-ghost button-small" onClick={() => patch({ seed: randomSeed() })}>随机</button>
                  </div>
                  <p className="field-hint">相同种子、相同初始化参数与决策序列会得到相同结果。种子仅用于复现游戏内容。</p>
                </div>
              </div>
              <div className="create-random-row">
                <button type="button" className="button button-secondary" onClick={randomize}>
                  {mode === 'preset' ? '随机选择一个预设身份' : '随机生成整套背景'}
                </button>
                <span>不会改变当前难度与时间模式。</span>
              </div>
            </section>

            <section className="form-section">
              <SectionHeading
                eyebrow="能力点预算"
                title="分配额外能力点"
                description={`所有身份基础能力为 ${BALANCE.baseAbility}。额外能力点固定 ${BALANCE.extraAbilityPoints} 点，单项最多 ${MAX_EXTRA_PER_ABILITY} 点；当前已分配 ${extraTotal} / ${BALANCE.extraAbilityPoints}。`}
              />
              <div className="ability-editor">
                {ABILITY_ROWS.map((row) => {
                  const points = setup.abilityPoints[row.key];
                  const total = BALANCE.baseAbility + points;
                  const canMinus = mode === 'custom' && points > 0;
                  const canPlus = mode === 'custom' && points < MAX_EXTRA_PER_ABILITY && extraTotal < BALANCE.extraAbilityPoints;
                  return (
                    <div key={row.key} className="ability-edit-row">
                      <div className="ability-edit-head">
                        <div>
                          <strong>{row.label}</strong>
                          <span>{row.description}</span>
                        </div>
                        <div className="ability-edit-value">
                          <span>额外 +{points}</span>
                          <strong>{total}</strong>
                        </div>
                      </div>
                      <div className="ability-edit-controls">
                        <button type="button" className="step-button" onClick={() => setPoint(row.key, points - 1)} disabled={!canMinus} aria-label={`减少${row.label}能力点`}>−</button>
                        <input
                          type="range"
                          min={0}
                          max={MAX_EXTRA_PER_ABILITY}
                          value={points}
                          disabled={mode !== 'custom'}
                          aria-label={`${row.label}额外能力点`}
                          onChange={(event) => setPoint(row.key, Number(event.target.value))}
                        />
                        <button type="button" className="step-button" onClick={() => setPoint(row.key, points + 1)} disabled={!canPlus} aria-label={`增加${row.label}能力点`}>+</button>
                      </div>
                      <div className="ability-edit-bar"><div style={{ width: `${total}%` }} /></div>
                    </div>
                  );
                })}
              </div>
              {mode === 'preset' && <p className="field-hint">预设身份的能力点分配固定；如需调整，请切换到“自定义身份”。</p>}
              {mode === 'custom' && extraTotal !== BALANCE.extraAbilityPoints && (
                <p className="form-warning">还需要分配 {BALANCE.extraAbilityPoints - extraTotal} 点，才能开始游戏。</p>
              )}
            </section>

            <section className="form-section">
              <SectionHeading eyebrow="难度与时间" title="设定这一局的挑战" />
              <div className="difficulty-grid" role="group" aria-label="难度">
                {DIFFICULTY_LIST.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={cx('option-card', setup.difficulty === item.id && 'is-selected')}
                    aria-pressed={setup.difficulty === item.id}
                    onClick={() => patch({ difficulty: item.id as Difficulty })}
                  >
                    <strong>{item.name}</strong>
                    <span className="option-tagline">{item.tagline}</span>
                    <span className="option-description">{item.description}</span>
                  </button>
                ))}
              </div>
              <div className="time-mode-grid" role="group" aria-label="时间模式">
                {(Object.keys(TIME_MODES) as TimeMode[]).map((id) => (
                  <button
                    key={id}
                    type="button"
                    className={cx('option-card option-card-horizontal', setup.timeMode === id && 'is-selected')}
                    aria-pressed={setup.timeMode === id}
                    onClick={() => patch({ timeMode: id })}
                  >
                    <strong>{TIME_MODES[id].name}</strong>
                    <span className="option-description">{TIME_MODES[id].description}</span>
                  </button>
                ))}
              </div>
            </section>

            {!validation.ok && (
              <div className="form-errors" role="alert">
                <strong>还不能开始这一局</strong>
                <ul>
                  {validation.errors.map((error) => <li key={error}>{error}</li>)}
                </ul>
              </div>
            )}

            <div className="create-actions">
              <button type="button" className="button button-ghost" onClick={onBack}>取消</button>
              <button type="button" className="button button-primary button-large" disabled={!validation.ok} onClick={() => validation.ok && onStart(setup)}>
                开始这一局
              </button>
            </div>
            <p className="create-overwrite-note">开始新游戏会覆盖当前的自动存档，但不会删除手动存档、历史档案和成就。</p>
          </div>

          <aside className="create-preview" aria-label="角色预览">
            <div className="panel preview-card">
              <div className="panel-heading">
                <div>
                  <div className="eyebrow">入职预览</div>
                  <h3>{setup.name || '未命名角色'}</h3>
                </div>
                <Badge tone="gold">{mode === 'preset' ? '预设身份' : '自定义身份'}</Badge>
              </div>
              {preview ? (
                <>
                  <div className="preview-position">
                    <span className="rank-seal" aria-hidden="true">{rankName(preview.rank).slice(0, 1)}</span>
                    <div>
                      <strong>{preview.positionTitle}</strong>
                      <p>{regionDisplay(preview.regionId)} · {domainName(preview.domain)}</p>
                    </div>
                  </div>
                  <div className="fact-grid preview-facts">
                    <div><span>职级</span><strong>{rankName(preview.rank)}</strong></div>
                    <div><span>年龄</span><strong>{preview.age} 岁</strong></div>
                    <div><span>教育</span><strong>{EDUCATIONS[preview.setup.education].name}</strong></div>
                    <div><span>专业</span><strong>{MAJORS[preview.setup.major].name}</strong></div>
                    <div><span>入职路径</span><strong>{ENTRY_PATHS[preview.setup.entryPath].name}</strong></div>
                    <div><span>退休年龄</span><strong>{preview.retirementAge} 岁</strong></div>
                  </div>
                  <div className="panel-subsection">
                    <div className="mini-heading"><span>初始能力</span><small>基础 {BALANCE.baseAbility} + 额外分配</small></div>
                    <div className="stack-10">
                      {ABILITY_ROWS.map((row) => (
                        <StatBar key={row.key} label={row.label} value={preview.abilities[row.key]} compact tone="teal" />
                      ))}
                    </div>
                  </div>
                  <div className="panel-subsection">
                    <div className="mini-heading"><span>初始状态</span></div>
                    <div className="stack-10">
                      <StatBar label="组织信任" value={preview.metrics.orgTrust} compact tone="teal" />
                      <StatBar label="群众口碑" value={preview.metrics.publicReputation} compact tone="gold" />
                      <StatBar label="健康" value={preview.personal.health} compact tone="teal" />
                      <StatBar label="压力" value={preview.personal.stress} compact tone="gold" />
                      <StatBar label="家庭关系" value={preview.personal.family} compact tone="gold" />
                      <StatBar label="财务稳定度" value={preview.personal.finance} compact tone="teal" />
                    </div>
                  </div>
                  <div className="preview-region-note">
                    <strong>{region?.name} · {region?.scenarioName}</strong>
                    <p>{region?.description}</p>
                  </div>
                  <p className="panel-note small">初始治理指数：经济 {region?.baseline.economy} / 民生 {region?.baseline.livelihood} / 财政 {region?.baseline.fiscal} / 信任 {region?.baseline.socialTrust} / 生态 {region?.baseline.ecology}。均为虚构指数。</p>
                </>
              ) : (
                <div className="preview-empty">
                  <strong>先完成背景与能力点设置</strong>
                  <p>右侧预览会根据当前输入实时计算。修正左侧提示后即可看到初始岗位、能力与地区治理起点。</p>
                </div>
              )}
            </div>
            <div className="preview-tip">
              <Badge tone="teal">提示</Badge>
              <p>没有任何背景能直接换来高位。晋升取决于年龄、任职年限、近期考核、能力适配、跨领域履历、事件链经历、岗位空缺与竞争，且每年最多晋升一级。</p>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
