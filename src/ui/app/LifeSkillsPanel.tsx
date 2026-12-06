import { useEffect, useRef, useState } from 'preact/hooks';
import type { LifeSkillSubTab, LifeSkillsPanelView } from './types.ts';

const materialNames: Record<string, string> = {
  frost_herb: '寒霜灵草',
  ember_bloom: '赤炎花',
  thunder_vine: '紫雷藤',
  cold_iron: '寒铁精髓',
  monster_core: '妖兽内丹',
};

interface Props {
  view: LifeSkillsPanelView;
  subTab: LifeSkillSubTab;
  stones: number;
  items: Record<string, number>;
  onSubTab: (t: LifeSkillSubTab) => void;
  onAction: (action: string) => void;
}

export function LifeSkillsPanel({ view, subTab, stones, items, onSubTab, onAction }: Props) {
  // ---- Alchemy Fire-Control Mini-Game State ----
  const [selectedRecipeId, setSelectedRecipeId] = useState(view.recipes[0]?.id || 'craft_healing');
  const [alchemyRunning, setAlchemyRunning] = useState(false);
  const [heatPos, setHeatPos] = useState(50);
  const [pulses, setPulses] = useState<number[]>([]);
  const heatRef = useRef(50);
  const dirRef = useRef(1);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!alchemyRunning) return;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const speed = 78 + pulses.length * 16;
      let next = heatRef.current + dirRef.current * speed * dt;
      if (next >= 98) {
        next = 98;
        dirRef.current = -1;
      } else if (next <= 2) {
        next = 2;
        dirRef.current = 1;
      }
      heatRef.current = next;
      setHeatPos(next);
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [alchemyRunning, pulses.length]);

  const startAlchemy = () => {
    heatRef.current = 18;
    dirRef.current = 1;
    setHeatPos(18);
    setPulses([]);
    setAlchemyRunning(true);
  };

  const lockPulse = () => {
    if (!alchemyRunning) return;
    const dist = Math.abs(heatRef.current - 50);
    const score = dist <= 6 ? 100 : dist <= 14 ? 80 : dist <= 24 ? 54 : 28;
    const next = [...pulses, score];
    if (next.length >= 3) {
      const avg = Math.round(next.reduce((a, b) => a + b, 0) / next.length);
      setAlchemyRunning(false);
      setPulses([]);
      onAction(`life-alchemy-finish:${selectedRecipeId}|${avg}`);
    } else {
      setPulses(next);
    }
  };

  // ---- Fishing Mini-Game State ----
  const [fishPhase, setFishPhase] = useState<'idle' | 'waiting' | 'bite'>('idle');
  const biteStartRef = useRef(0);
  const waitTimerRef = useRef<number | null>(null);
  const missTimerRef = useRef<number | null>(null);

  const clearFishTimers = () => {
    if (waitTimerRef.current !== null) {
      window.clearTimeout(waitTimerRef.current);
      waitTimerRef.current = null;
    }
    if (missTimerRef.current !== null) {
      window.clearTimeout(missTimerRef.current);
      missTimerRef.current = null;
    }
  };

  useEffect(() => () => clearFishTimers(), []);

  const castRod = () => {
    clearFishTimers();
    setFishPhase('waiting');
    const delayMs = 1350 + Math.floor(Math.random() * 1450);
    waitTimerRef.current = window.setTimeout(() => {
      biteStartRef.current = performance.now();
      setFishPhase('bite');
      missTimerRef.current = window.setTimeout(() => {
        setFishPhase('idle');
        onAction('life-fish-catch:miss');
      }, 1750);
    }, delayMs);
  };

  const reelRod = () => {
    if (fishPhase === 'waiting') {
      clearFishTimers();
      setFishPhase('idle');
      onAction('life-fish-catch:miss');
      return;
    }
    if (fishPhase === 'bite') {
      clearFishTimers();
      const reaction = performance.now() - biteStartRef.current;
      setFishPhase('idle');
      onAction(`life-fish-catch:${reaction <= 680 ? 'perfect' : 'good'}`);
    }
  };

  const selectedRecipe = view.recipes.find((r) => r.id === selectedRecipeId) || view.recipes[0];
  const canStartRecipe = Boolean(
    selectedRecipe
    && stones >= selectedRecipe.stoneCost
    && Object.entries(selectedRecipe.materials).every(([k, q]) => (items[k] ?? 0) >= q),
  );

  return (
    <>
      <div class="sect-chip-row">
        {([
          ['fortune', '每日灵签 & 道心机缘'],
          ['alchemy', `控火炼丹炉 (Lv.${view.alchemyLevel})`],
          ['fishing', `寒潭灵潭垂钓 (${view.anglerTitle})`],
          ['market', '九州行商行情 & 游商'],
        ] as const).map(([id, label]) => (
          <button
            type="button"
            key={id}
            class={`sect-tab-btn ${subTab === id ? 'is-active' : ''}`}
            onClick={() => onSubTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {subTab === 'fortune' && (
        <>
          <div class="sect-own-header">
            <div style="flex:1;min-width:250px;">
              <strong style="font-size:17px;color:#fff2d6;">
                {view.fortune ? `今日灵签：${view.fortune.tier} · ${view.fortune.title}` : '今日尚未问卜宗门灵签'}
              </strong>
              <p style="margin:6px 0 0;font-size:12.5px;color:#c7d6ec;">
                {view.fortune
                  ? `「${view.fortune.poem}」—— ${view.fortune.effectLabel}`
                  : '每日可免费摇签一次，立赠 25 灵石并获得全天修炼 / 掉宝 / 炼丹 / 垂钓吉运加持。'}
              </p>
            </div>
            <div class="sect-card-actions" style="padding:0;">
              <button
                type="button"
                class="sect-btn primary"
                disabled={view.fortuneDrawnToday}
                onClick={() => onAction('life-draw-fortune')}
              >
                {view.fortuneDrawnToday ? '今日已求签 ✓' : '摇签问卜（+25 灵石）'}
              </button>
            </div>
          </div>

          <div class="sect-form-box">
            <div class="sect-card-top">
              <strong style="font-size:16px;color:#ffe6b0;">仙途机缘 · {view.encounter.title}</strong>
              <span class="sect-pill jade">
                {view.daoTitle}（清明 {view.daoClarity} · 果断 {view.daoResolve}）
              </span>
            </div>
            <p style="margin:0;font-size:13.5px;line-height:1.65;color:#dbe7f5;">
              {view.encounter.scene}
            </p>
            {!view.encounterReady ? (
              <p style="margin:0;font-size:12.5px;color:#a4bbd9;">
                下一缕天机正在凝聚中，约 {view.encounterCooldownSec} 秒后可再度择机缘。
              </p>
            ) : (
              <div class="sect-card-actions" style="padding-top:4px;">
                {view.encounter.choices.map((c) => (
                  <button
                    type="button"
                    key={c.id}
                    class={`sect-btn ${c.tendency === 'clarity' ? 'jade' : 'primary'}`}
                    onClick={() => onAction(`life-encounter:${c.id}`)}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {subTab === 'alchemy' && (
        <>
          <div class="sect-card-grid">
            {view.recipes.map((r) => {
              const selected = r.id === selectedRecipeId;
              const matStr = Object.entries(r.materials)
                .map(([k, q]) => `${materialNames[k] || k} ${items[k] ?? 0}/${q}`)
                .join(' · ');
              return (
                <article
                  key={r.id}
                  class={`sect-card ${selected ? 'is-highlight' : ''}`}
                  style="cursor:pointer;"
                  onClick={() => !alchemyRunning && setSelectedRecipeId(r.id)}
                >
                  <div class="sect-card-top">
                    <strong>{r.name}</strong>
                    <span class="sect-pill gold">{r.stoneCost} 灵石</span>
                  </div>
                  <p>{r.summary}</p>
                  <p style="color:#a4f0d8;font-size:12px;">材料：{matStr}</p>
                </article>
              );
            })}
          </div>

          <div class="sect-form-box">
            <div class="sect-card-top">
              <strong style="font-size:16px;color:#ffe6b0;">
                真火控温炉 · 当前炼制「{selectedRecipe?.name}」
              </strong>
              <span class="sect-pill gold">
                已成丹 {view.alchemyCount} 炉 · 丹师 Lv.{view.alchemyLevel}
              </span>
            </div>
            <p style="margin:0;font-size:12.5px;color:#c7d6ec;">
              开炉后火候游标会左右摆动，连续 3 次在中央<b>金色真火区</b>点击「定火」，即可炼出<b>上品（2枚）或极品（3枚+赏石）</b>灵丹！
            </p>
            <div style="position:relative;height:28px;border-radius:14px;background:rgba(12,18,28,0.86);border:1px solid rgba(255,215,140,0.3);overflow:hidden;">
              <div style="position:absolute;left:36%;width:28%;top:0;bottom:0;background:rgba(126,232,194,0.22);" />
              <div style="position:absolute;left:44%;width:12%;top:0;bottom:0;background:rgba(255,214,112,0.45);border-left:1px solid #ffd982;border-right:1px solid #ffd982;" />
              <div
                style={`position:absolute;top:2px;bottom:2px;width:8px;border-radius:4px;background:#fff4d6;box-shadow:0 0 12px #ffb86c;left:calc(${heatPos.toFixed(1)}% - 4px);`}
              />
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
              <span style="font-size:12.5px;color:#ffe3a6;">
                {alchemyRunning
                  ? `第 ${pulses.length + 1} / 3 次控火（已锁定得分：${pulses.length ? pulses.join(' / ') : '待定火'}）`
                  : '准备就绪：点击开炉起火'}
              </span>
              {alchemyRunning ? (
                <button type="button" class="sect-btn primary" onClick={lockPulse}>
                  🔥 定火凝丹！（第 {pulses.length + 1}/3 次）
                </button>
              ) : (
                <button
                  type="button"
                  class="sect-btn primary"
                  disabled={!canStartRecipe}
                  onClick={startAlchemy}
                >
                  {canStartRecipe ? `开炉起火 · 炼制${selectedRecipe?.name}` : '灵石或灵材不足'}
                </button>
              )}
            </div>
          </div>
        </>
      )}

      {subTab === 'fishing' && (
        <div class="sect-form-box">
          <div class="sect-card-top">
            <strong style="font-size:17px;color:#c9fff4;">
              照雪寒潭灵泉 · {view.anglerTitle}（累计起竿 {view.fishingCount} 次）
            </strong>
            <span class="sect-pill jade">免费垂钓 · 可钓沉海古匣装备与灵鱼</span>
          </div>
          <p style="margin:0;font-size:13px;color:#c7d6ec;">
            抛竿后静候潭面涟漪，出现<b>「✦ 灵鱼上钩！」</b>金光提示时迅速提竿：反应越快越易钓起<b>沉海古匣（开出随境界缩放装备）</b>与碧鳞灵鲤！
          </p>
          <div
            style={`padding:24px 18px;border-radius:12px;text-align:center;border:1px solid ${
              fishPhase === 'bite' ? 'rgba(255,216,120,0.85)' : 'rgba(130,225,215,0.28)'
            };background:${
              fishPhase === 'bite'
                ? 'radial-gradient(circle, rgba(255,204,102,0.25), rgba(14,32,44,0.85))'
                : 'radial-gradient(circle, rgba(64,168,180,0.22), rgba(12,24,36,0.82))'
            };`}
          >
            <div style="font-size:18px;font-weight:700;color:#fff4d8;margin-bottom:10px;">
              {fishPhase === 'idle' && '寒潭碧波轻漾，灵鱼正在水底巡游……'}
              {fishPhase === 'waiting' && '浮漂轻轻点水……屏息静候鱼讯（勿提前提竿）'}
              {fishPhase === 'bite' && '✦ 浮漂猛沉！灵鱼上钩，立即提竿！！'}
            </div>
            {fishPhase === 'idle' ? (
              <button type="button" class="sect-btn jade" onClick={castRod}>
                🎣 甩竿入寒潭
              </button>
            ) : (
              <button
                type="button"
                class={`sect-btn ${fishPhase === 'bite' ? 'primary' : ''}`}
                onClick={reelRod}
              >
                {fishPhase === 'bite' ? '⚡ 立刻提竿收线！' : '提前收竿（会惊跑灵鱼）'}
              </button>
            )}
          </div>
        </div>
      )}

      {subTab === 'market' && (
        <>
          <div>
            <h3 class="sect-section-title">
              <span>九州行商实时行情（每 15 分钟轮动 · 高价急收最高 +65%）</span>
              <span style="font-size:12px;color:#a4f0d8;font-weight:400;">直接按当前溢价卖出多余灵材赚灵石</span>
            </h3>
            <div class="sect-card-grid">
              {view.marketQuotes.map((q) => {
                const owned = items[q.itemId] ?? 0;
                return (
                  <article class={`sect-card ${q.trend === 'surge' ? 'is-highlight' : ''}`} key={q.itemId}>
                    <div class="sect-card-top">
                      <strong>{q.name}（持有 ×{owned}）</strong>
                      <span class={`sect-pill ${q.trend === 'surge' ? 'gold' : ''}`}>
                        {q.trend === 'surge' ? `▲ ${Math.round(q.multiplier * 100)}% 急收` : `${Math.round(q.multiplier * 100)}%`}
                      </span>
                    </div>
                    <p>{q.regionHint} · 现价 <b style="color:#ffe49c;">{q.sellPrice} 灵石/份</b></p>
                    <div class="sect-card-actions">
                      <button
                        type="button"
                        class={`sect-btn ${q.trend === 'surge' ? 'primary' : ''}`}
                        disabled={owned <= 0}
                        onClick={() => onAction(`life-market-sell:${q.itemId}|1`)}
                      >
                        售出 ×1 (+{q.sellPrice}石)
                      </button>
                      {owned > 1 && (
                        <button
                          type="button"
                          class="sect-btn jade"
                          onClick={() => onAction(`life-market-sell:${q.itemId}|${owned}`)}
                        >
                          全部售出 (+{q.sellPrice * owned}石)
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          <div>
            <h3 class="sect-section-title">
              <span>云游行脚商特惠奇货（每轮限购一次）</span>
            </h3>
            <div class="sect-card-grid">
              {view.traderOffers.map((o) => (
                <article class={`sect-card ${o.rewardKind === 'gear' ? 'is-highlight' : ''}`} key={o.id}>
                  <div class="sect-card-top">
                    <strong>{o.name}</strong>
                    <span class="sect-pill gold">{o.price} 灵石</span>
                  </div>
                  <p>{o.summary}</p>
                  <div class="sect-card-actions">
                    <button
                      type="button"
                      class="sect-btn primary"
                      disabled={o.purchased || stones < o.price}
                      onClick={() => onAction(`life-trader-buy:${o.id}`)}
                    >
                      {o.purchased ? '本轮已购 ✓' : stones < o.price ? '灵石不足' : `购入 · ${o.price} 灵石`}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </>
      )}
    </>
  );
}
