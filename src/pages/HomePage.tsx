import { ACHIEVEMENTS } from '@/data/achievements';
import { ALL_EVENTS, CHAIN_IDS } from '@/data/events';
import { formatSavedAt, type SlotInfo } from '@/services/storage';
import { Badge, SectionHeading, cx } from '@/components/ui';

function SkylineArt() {
  return (
    <svg className="skyline-art" viewBox="0 0 640 460" role="img" aria-label="原创抽象城市天际线与公共治理意象">
      <defs>
        <linearGradient id="sky-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(255,255,255,0.02)" />
          <stop offset="100%" stopColor="rgba(184,137,74,0.12)" />
        </linearGradient>
        <linearGradient id="sun-fade" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#d8b27a" />
          <stop offset="100%" stopColor="#a8743b" />
        </linearGradient>
      </defs>
      <circle cx="472" cy="132" r="76" fill="url(#sun-fade)" opacity="0.88" />
      <circle cx="472" cy="132" r="106" fill="none" stroke="rgba(216,178,122,0.35)" strokeWidth="1" />
      <circle cx="472" cy="132" r="140" fill="none" stroke="rgba(216,178,122,0.16)" strokeWidth="1" />
      <path d="M0 390 C120 360 200 388 310 366 C420 344 520 372 640 342 L640 460 L0 460 Z" fill="rgba(8,28,30,0.78)" />
      <g fill="rgba(220,235,230,0.16)" stroke="rgba(220,235,230,0.3)" strokeWidth="1">
        <rect x="42" y="252" width="58" height="146" rx="3" />
        <rect x="112" y="206" width="72" height="192" rx="3" />
        <rect x="196" y="280" width="50" height="118" rx="3" />
        <rect x="258" y="168" width="82" height="230" rx="3" />
        <rect x="352" y="232" width="62" height="166" rx="3" />
        <rect x="426" y="196" width="74" height="202" rx="3" />
        <rect x="512" y="270" width="54" height="128" rx="3" />
        <rect x="578" y="226" width="44" height="172" rx="3" />
      </g>
      <g stroke="rgba(216,178,122,0.55)" strokeWidth="1.4" fill="none">
        <path d="M56 286h30M56 306h30M56 326h30M126 240h44M126 260h44M126 280h44M126 300h44M126 320h44M272 202h54M272 222h54M272 242h54M272 262h54M272 282h54M440 230h46M440 250h46M440 270h46M440 290h46M440 310h46" />
        <path d="M0 366 C140 336 220 352 330 330 C450 306 540 330 640 300" stroke="rgba(216,178,122,0.5)" />
        <path d="M0 408 C150 386 240 402 360 382 C470 364 560 380 640 360" stroke="rgba(220,235,230,0.18)" />
      </g>
      <g fill="rgba(216,178,122,0.8)">
        <circle cx="88" cy="214" r="3" />
        <circle cx="164" cy="180" r="3" />
        <circle cx="302" cy="140" r="3" />
        <circle cx="470" cy="166" r="3" />
        <circle cx="590" cy="202" r="3" />
      </g>
      <g fill="none" stroke="rgba(220,235,230,0.32)" strokeWidth="1">
        <path d="M84 214 C120 156 180 140 236 160" />
        <path d="M302 140 C360 98 420 116 470 166" />
        <path d="M470 166 C512 180 548 190 590 202" />
      </g>
      <text x="40" y="438" fill="rgba(220,235,230,0.5)" fontSize="11" letterSpacing="3">PUBLIC GOVERNANCE · LIFE SIMULATION</text>
    </svg>
  );
}

export function HomePage({
  autoInfo,
  onNewGame,
  onContinue,
  onOpenHistory,
  onOpenSaves,
  onOpenSettings,
}: {
  autoInfo?: SlotInfo | null;
  onNewGame: () => void;
  onContinue: () => void;
  onOpenHistory: () => void;
  onOpenSaves: () => void;
  onOpenSettings: () => void;
}) {
  const canContinue = Boolean(autoInfo?.valid);
  return (
    <div className="home-page">
      <header className="home-header">
        <div className="home-brand">
          <span className="brand-seal" aria-hidden="true">仕</span>
          <div>
            <strong>仕途人生</strong>
            <small>公共治理人生模拟</small>
          </div>
        </div>
        <nav className="home-nav" aria-label="首页菜单">
          <button type="button" className="nav-button" onClick={onOpenHistory}>历史档案</button>
          <button type="button" className="nav-button" onClick={onOpenSaves}>存档管理</button>
          <button type="button" className="nav-button" onClick={onOpenSettings}>设置</button>
        </nav>
      </header>

      <main>
        <section className="home-hero">
          <div className="hero-copy">
            <Badge tone="gold">原创虚构世界观 · 单人本地游戏</Badge>
            <h1>
              在有限的时间与资源里，<br />
              做出你的<span>公共选择</span>。
            </h1>
            <p className="hero-lead">
              从一名年轻干部起步，在数十年的职业生涯中面对治理、考核、协作、家庭、健康与廉洁的取舍。职位不是唯一的答案：你留下的治理成效、群众口碑、家庭关系与人生状态，同样会被记录。
            </p>
            <div className="hero-actions">
              <button type="button" className="button button-primary button-large" onClick={onNewGame}>
                开始新的人生
              </button>
              <button type="button" className="button button-secondary button-large" onClick={onContinue} disabled={!canContinue}>
                继续游戏
              </button>
            </div>
            {autoInfo ? (
              <div className={cx('auto-save-card', !autoInfo.valid && 'is-invalid')}>
                <div className="auto-save-mark" aria-hidden="true">档</div>
                <div>
                  <strong>{autoInfo.valid ? `${autoInfo.name} · 第 ${autoInfo.year} 年` : '自动存档无法读取'}</strong>
                  <p>
                    {autoInfo.valid
                      ? `${autoInfo.rankName} · ${autoInfo.age} 岁${autoInfo.endingTitle ? ` · ${autoInfo.endingTitle}` : ''} · 保存于 ${formatSavedAt(autoInfo.savedAt)}`
                      : autoInfo.error ?? '请从存档管理中选择其他存档，或开始新游戏。'}
                  </p>
                </div>
              </div>
            ) : (
              <p className="hero-note">还没有存档。开始第一段职业生涯，系统会在每次确认选择后自动保存。</p>
            )}
          </div>
          <div className="hero-art" aria-hidden="true">
            <SkylineArt />
          </div>
        </section>

        <section className="home-stats" aria-label="游戏内容规模">
          <div><strong>{ALL_EVENTS.length}</strong><span>独立事件</span></div>
          <div><strong>{CHAIN_IDS.length}</strong><span>跨年度事件链</span></div>
          <div><strong>9</strong><span>职级阶梯</span></div>
          <div><strong>6</strong><span>岗位领域</span></div>
          <div><strong>{ACHIEVEMENTS.length}</strong><span>本地成就</span></div>
          <div><strong>3</strong><span>难度档位</span></div>
        </section>

        <section className="home-section">
          <SectionHeading
            eyebrow="设计理念"
            title="选择有代价，人生不止一条路"
            description="这不是一道有标准答案的选择题。每一次决策都会在之后的履历、治理档案、家庭关系与风险记录中留下痕迹。"
          />
          <div className="principle-grid">
            <article className="principle-card">
              <span className="principle-index">01</span>
              <h3>不允许所有好事同时发生</h3>
              <p>承担重大项目可能带来政绩，也可能带来压力与财政风险；把时间留给家庭会减少短期晋升机会，却可能提高长期生活质量。</p>
            </article>
            <article className="principle-card">
              <span className="principle-index">02</span>
              <h3>职位不是唯一的胜利条件</h3>
              <p>基层口碑、清廉记录、家庭关系、健康与长期治理成效都会被纳入结局评价。高位退休是稀有终局，不是唯一的好结局。</p>
            </article>
            <article className="principle-card">
              <span className="principle-index">03</span>
              <h3>命运不完全可控</h3>
              <p>时代背景、外部冲击、岗位空缺与组织评价都会影响职业发展，但努力、能力与持续表现仍然重要。同一种子与决策序列可复现同一结果。</p>
            </article>
            <article className="principle-card">
              <span className="principle-index">04</span>
              <h3>失败也有叙事价值</h3>
              <p>主动辞职、健康退出、处分、职业停滞与严重违规都有各自的结局页、履历与评价，而不是简单的“游戏结束”。</p>
            </article>
          </div>
        </section>

        <section className="home-section home-how">
          <SectionHeading eyebrow="如何游玩" title="一局完整的人生，从入职第一天开始" />
          <ol className="how-steps">
            <li>
              <span>1</span>
              <div><strong>创建角色</strong><p>选择预设身份或自定义背景，分配 60 点额外能力点，设置难度、时间模式与随机种子。</p></div>
            </li>
            <li>
              <span>2</span>
              <div><strong>年度取舍</strong><p>每年选择一个工作重点与一种工作节奏，然后面对 1–2 个主要事件与跨年度事件链。</p></div>
            </li>
            <li>
              <span>3</span>
              <div><strong>年末考核</strong><p>年度重点、事件结果与个人状态共同形成考核分、治理成效与晋升评估。</p></div>
            </li>
            <li>
              <span>4</span>
              <div><strong>走向结局</strong><p>退休或提前离任后，查看人生回顾、多维评分、职级曲线、关键抉择与成就。</p></div>
            </li>
          </ol>
          <div className="home-disclaimer">
            <strong>关于本作</strong>
            <p>《仕途人生》是虚构作品，不复刻任何已有游戏，不使用真实官员姓名、真实案件或现实机构标识。游戏中的制度、职位、规则、地区与事件均为可玩性而作的抽象与虚构，不应被当成现实干部选拔任用、纪检、治理或退休制度的描述，也不提供现实中违法违纪、规避监管的操作指导。所有数据保存在当前浏览器本地，不上传服务器。</p>
          </div>
        </section>
      </main>

      <footer className="home-footer">
        <span>仕途人生 · 原创公共治理人生模拟</span>
        <span>本地运行 · 无账号 · 无联网依赖</span>
      </footer>
    </div>
  );
}
