import { useState } from 'preact/hooks';
import { majorRealms } from '../../systems/cultivation-v2.ts';
import { LifeSkillsPanel } from './LifeSkillsPanel.tsx';
import type { SectOverlayProps } from './types.ts';
import './sect-hub-app.css';

function formatCountdown(ms: number): string {
  const totalSec = Math.ceil(ms / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = String(totalSec % 60).padStart(2, '0');
  return `${min}:${sec}`;
}

const materialNames: Record<string, string> = {
  frost_herb: '寒霜灵草',
  ember_bloom: '赤炎花',
  thunder_vine: '紫雷藤',
  cold_iron: '寒铁精髓',
  monster_core: '妖兽内丹',
};

const factionList = [
  {
    id: 'snow_sword',
    name: '照雪剑宗',
    tag: '剑修名门',
    summary: '剑击伤害 +12%，精准弹反额外回灵 +8 并多削 15 点韧性。',
    costLabel: '30 灵石拜师贴',
  },
  {
    id: 'crimson_alchemy',
    name: '丹霞赤焰谷',
    tag: '丹火大派',
    summary: '开炉炼丹额外多成 1 枚丹药，玄火术法与火伤 +18%。',
    costLabel: '30 灵石拜师贴',
  },
  {
    id: 'nine_thunder',
    name: '九霄雷音阁',
    tag: '雷符秘宗',
    summary: '九霄引雷符追加第 4 道落雷且增伤 25%，惊雷术法 +18%。',
    costLabel: '30 灵石拜师贴',
  },
  {
    id: 'rogue',
    name: '自由散修',
    tag: '孤客黑市流',
    summary: '野外与首领灵石掉落 +25%，坊市售材溢价 +20%，免贡献享黑市折扣直购奇丹法宝。',
    costLabel: '免费辞宗',
  },
];

export function SectOverlayApp(props: SectOverlayProps) {
  const [sectNameInput, setSectNameInput] = useState(props.ownSectView?.name || '凌霄剑阁');
  const [doctrineId, setDoctrineId] = useState(props.ownSectView?.doctrineId || 'sword');
  const [bannerId, setBannerId] = useState('azure');

  if (!props.open) return null;

  const own = props.ownSectView;
  const treasures = props.treasuresView;
  const pendingMatText = own
    ? Object.entries(own.pendingMaterials)
      .filter(([, count]) => count > 0)
      .map(([id, count]) => `${materialNames[id] || id} ×${count}`)
      .join(' · ')
    : '';

  return (
    <div
      class="sect-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="仙途宗门与法宝灵丹"
      onClick={(e) => {
        if (e.target === e.currentTarget) props.onClose();
      }}
    >
      <div class="sect-modal-sheet" data-ui-surface>
        <header class="sect-modal-head">
          <div class="sect-modal-title-group">
            <h2>仙途宗门谱</h2>
            <span class="sect-modal-stats">
              {props.realmName}境 · {props.factionName}（{props.rankName}）· 灵石 {props.stones} · 贡献 {props.contribution}
            </span>
          </div>
          <div class="sect-modal-tabs">
            <button
              type="button"
              class={`sect-tab-btn ${props.tab === 'cultivation' ? 'is-active' : ''}`}
              onClick={() => props.onAction('sect-tab:cultivation')}
            >
              境界修炼 (凡人→大乘)
            </button>
            <button
              type="button"
              class={`sect-tab-btn ${props.tab === 'identity' ? 'is-active' : ''}`}
              onClick={() => props.onAction('sect-tab:identity')}
            >
              加入宗门 / 散修
            </button>
            <button
              type="button"
              class={`sect-tab-btn ${props.tab === 'treasures' ? 'is-active' : ''}`}
              onClick={() => props.onAction('sect-tab:treasures')}
            >
              装备法宝 &amp; 灵丹
            </button>
            <button
              type="button"
              class={`sect-tab-btn ${props.tab === 'own-sect' ? 'is-active' : ''}`}
              onClick={() => props.onAction('sect-tab:own-sect')}
            >
              {own?.founded ? `自建山门 · ${own.name}` : '开宗立派（新建宗门）'}
            </button>
            <button
              type="button"
              class={`sect-tab-btn ${props.tab === 'life' ? 'is-active' : ''}`}
              onClick={() => props.onAction('sect-tab:life')}
            >
              修仙百艺（炼丹/垂钓/求签/行商）
            </button>
            <button type="button" class="sect-close-btn" onClick={props.onClose}>
              收起 (Esc)
            </button>
          </div>
        </header>

        {props.notice && <div class="sect-modal-notice">{props.notice}</div>}

        <div class="sect-modal-body">
          {props.tab === 'cultivation' && props.cultivationView && (() => {
            const cv = props.cultivationView;
            const qiPct = Math.min(100, Math.round((cv.qi / Math.max(1, cv.qiRequired)) * 100));
            const herbCount = props.items.frost_herb ?? 0;
            const spiritPillCount = props.items.spirit_pill ?? 0;
            const meritPillCount = props.items.merit_pill ?? 0;
            return (
              <>
                <div class="sect-own-header">
                  <div style="flex:1;min-width:260px;">
                    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                      <strong style="font-size:20px;color:#fff2d6;">{cv.fullLabel}</strong>
                      <span class="sect-pill gold">{cv.unlockTitle}</span>
                      {cv.soulForm && <span class="sect-pill" style="background:rgba(255,110,120,0.25);color:#ffc2c8;">元婴出窍 · 肉身待重塑</span>}
                      {cv.capabilities.hasNascentSoul && !cv.soulForm && <span class="sect-pill jade">元婴双命就绪</span>}
                      {props.inVeinZone && <span class="sect-pill jade">宗门/洞府灵脉 · 修炼耗石 -25%</span>}
                    </div>
                    <p style="margin:6px 0 0;font-size:12.5px;color:#c7d6ec;">{cv.unlockSummary}</p>
                    <div style="margin-top:10px;display:flex;align-items:center;gap:10px;">
                      <div style="flex:1;height:8px;background:rgba(255,255,255,0.1);border-radius:4px;overflow:hidden;">
                        <div style={`width:${qiPct}%;height:100%;background:linear-gradient(90deg,#7ee7d0,#f3cb78);`} />
                      </div>
                      <span style="font-size:12px;color:#ffe4a6;">灵气 {cv.qi} / {cv.qiRequired}</span>
                    </div>
                    <p style="margin:6px 0 0;font-size:12px;color:#a9bdd8;">
                      属性：气血 {cv.stats.maxHealth} · 灵力 {cv.stats.maxSpirit} · 伤害倍率 {cv.stats.damageScale}×
                      {cv.nextMajorName ? ` · 下一大境【${cv.nextMajorName}】：${cv.nextMajorUnlock}` : ' · 已至大乘圆满'}
                    </p>
                  </div>
                  <div class="sect-card-actions" style="padding:0;flex-direction:column;align-items:stretch;min-width:210px;">
                    {cv.canBreakthroughMajor ? (
                      <button
                        type="button"
                        class="sect-btn primary"
                        onClick={() => props.onAction('cultivate-major')}
                      >
                        ⚡ 破境渡劫 · 晋升【{cv.nextMajorName}一层】
                      </button>
                    ) : (
                      <button
                        type="button"
                        class="sect-btn primary"
                        disabled={props.stones < cv.stoneCost}
                        onClick={() => props.onAction('cultivate-stone')}
                      >
                        {cv.rank === 0 ? `引气入体 · ${cv.stoneCost} 灵石` : `消耗 ${cv.stoneCost} 灵石 · 引灵破层`}
                      </button>
                    )}
                    <div style="display:flex;gap:6px;flex-wrap:wrap;">
                      <button
                        type="button"
                        class="sect-btn jade"
                        disabled={herbCount <= 0 || cv.canBreakthroughMajor}
                        onClick={() => props.onAction('cultivate-item:frost_herb')}
                      >
                        寒霜草炼气 (×{herbCount})
                      </button>
                      <button
                        type="button"
                        class="sect-btn"
                        disabled={spiritPillCount <= 0 || cv.canBreakthroughMajor}
                        onClick={() => props.onAction('cultivate-item:spirit_pill')}
                      >
                        聚灵丹 (×{spiritPillCount})
                      </button>
                      {meritPillCount > 0 && (
                        <button
                          type="button"
                          class="sect-btn"
                          disabled={cv.canBreakthroughMajor}
                          onClick={() => props.onAction('cultivate-item:merit_pill')}
                        >
                          洗髓丹 (×{meritPillCount})
                        </button>
                      )}
                    </div>
                    {cv.soulForm && (
                      <button
                        type="button"
                        class="sect-btn primary"
                        onClick={() => props.onAction('cultivate-repair-body')}
                      >
                        重塑道体肉身（恢复元婴第二条命）
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <h3 class="sect-section-title">
                    <span>九大修仙境界阶梯（凡人 → 大乘十层 · 分境解锁能力）</span>
                    <span style="font-size:12px;color:#9eb5d4;font-weight:400;">历史最高：{majorRealms[cv.peakRank]?.name}境{cv.fallsCount > 0 ? ` · 曾兵解 ${cv.fallsCount} 次` : ''}</span>
                  </h3>
                  <div class="sect-card-grid">
                    {majorRealms.map((r) => {
                      const reached = cv.rank >= r.rank;
                      const current = cv.rank === r.rank;
                      return (
                        <article class={`sect-card ${current ? 'is-highlight' : ''}`} key={r.rank} style={!reached ? 'opacity:0.72;' : ''}>
                          <div class="sect-card-top">
                            <strong>{r.rank === 0 ? '凡人' : `${r.name}境（1~10层）`}</strong>
                            <span class={`sect-pill ${current ? 'gold' : reached ? 'jade' : ''}`}>
                              {current ? cv.fullLabel : reached ? '已跨越 ✓' : '待突破'}
                            </span>
                          </div>
                          <p><b style="color:#ffdf9c;">{r.unlockTitle}：</b>{r.unlockSummary}</p>
                        </article>
                      );
                    })}
                  </div>
                </div>
              </>
            );
          })()}

          {props.tab === 'identity' && (
            <>
              <div class="sect-own-header">
                <div>
                  <strong style="font-size:17px;color:#fff2d6;">当前仙途：{props.factionName}</strong>
                  <p style="margin:4px 0 0;font-size:12.5px;color:#c7d6ec;">{props.factionSummary}</p>
                </div>
                <div class="sect-card-actions" style="padding:0;">
                  {own?.founded ? (
                    <>
                      <button
                        type="button"
                        class="sect-btn primary"
                        disabled={props.factionId === 'custom'}
                        onClick={() => props.onAction('sect-join:custom')}
                      >
                        {props.factionId === 'custom' ? `正统御「${own.name}」` : `切回自建宗门「${own.name}」`}
                      </button>
                      <button
                        type="button"
                        class="sect-btn jade"
                        onClick={() => props.onAction('world-teleport:own-sect')}
                      >
                        御剑回自建 2.5D 山门
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      class="sect-btn primary"
                      onClick={() => props.onAction('sect-tab:own-sect')}
                    >
                      去开宗立派（新建宗门）→
                    </button>
                  )}
                </div>
              </div>

              <div>
                <h3 class="sect-section-title">
                  <span>选择仙途：拜入名门或自在散修</span>
                  <span style="font-size:12px;color:#9eb5d4;font-weight:400;">可随时转换，自建山门进度永久保留</span>
                </h3>
                <div class="sect-card-grid">
                  {factionList.map((f) => {
                    const active = props.factionId === f.id;
                    return (
                      <article class={`sect-card ${active ? 'is-highlight' : ''}`} key={f.id}>
                        <div class="sect-card-top">
                          <strong>{f.name}</strong>
                          <span class={`sect-pill ${f.id === 'rogue' ? 'gold' : ''}`}>{f.tag}</span>
                        </div>
                        <p>{f.summary}</p>
                        <div class="sect-card-actions">
                          <button
                            type="button"
                            class={`sect-btn ${active ? '' : f.id === 'rogue' ? 'jade' : 'primary'}`}
                            disabled={active}
                            onClick={() => props.onAction(`sect-join:${f.id}`)}
                          >
                            {active ? '当前身份' : f.id === 'rogue' ? '辞宗当散修（免费）' : `拜入此宗（${f.costLabel}）`}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {props.tab === 'treasures' && treasures && (
            <>
              {treasures.activeBuffs.length > 0 && (
                <div class="sect-buff-strip">
                  {treasures.activeBuffs.map((b) => (
                    <span class="sect-pill gold" key={b}>✦ {b}</span>
                  ))}
                </div>
              )}

              {props.equipmentView && (() => {
                const eq = props.equipmentView;
                const b = eq.bonuses;
                const slotLabel: Record<string, string> = { weapon: '飞剑兵器', armor: '护身道袍', accessory: '随身灵饰' };
                const fmtStats = (item: typeof eq.bag[number]) => {
                  const parts: string[] = [];
                  const scale = 1 + item.enhance * 0.14;
                  if (item.attackPct > 0) parts.push(`剑伤 +${Math.round(item.attackPct * scale * 100)}%`);
                  if (item.hpBonus > 0) parts.push(`气血 +${Math.round(item.hpBonus * scale)}`);
                  if (item.spiritBonus > 0) parts.push(`灵力 +${Math.round(item.spiritBonus * scale)}`);
                  if (item.defensePct > 0) parts.push(`减伤 +${Math.round(item.defensePct * scale * 100)}%`);
                  if (item.stonePct > 0) parts.push(`灵石掉率 +${Math.round(item.stonePct * scale * 100)}%`);
                  return parts.join(' · ');
                };
                return (
                  <div>
                    <h3 class="sect-section-title">
                      <span>随身装备（飞剑 · 道袍 · 灵饰 — 闯关/首领/垂钓掉落）</span>
                      <span style="font-size:12px;color:#a4f0d8;font-weight:400;">
                        总加成：剑伤 +{Math.round(b.attackPct * 100)}% · 气血 +{b.hpBonus} · 灵力 +{b.spiritBonus} · 减伤 +{Math.round(b.defensePct * 100)}% · 灵石 +{Math.round(b.stonePct * 100)}%
                      </span>
                    </h3>
                    <div class="sect-card-grid" style="margin-bottom:12px;">
                      {(['weapon', 'armor', 'accessory'] as const).map((slotKey) => {
                        const worn = eq.equipped[slotKey];
                        return (
                          <article class={`sect-card ${worn ? 'is-highlight' : ''}`} key={`slot-${slotKey}`}>
                            <div class="sect-card-top">
                              <strong>{slotLabel[slotKey]}</strong>
                              <span class={`sect-pill ${worn ? 'gold' : ''}`}>
                                {worn ? `${worn.name}${worn.enhance > 0 ? ` +${worn.enhance}` : ''}` : '空位'}
                              </span>
                            </div>
                            <p>{worn ? `词条：${worn.affix}` : '击败妖兽、挑战首领或寒潭垂钓获取此部位装备。'}</p>
                          </article>
                        );
                      })}
                    </div>

                    <div class="sect-card-grid">
                      {eq.bag.map((g) => (
                        <article class={`sect-card ${g.isEquipped ? 'is-highlight' : ''}`} key={g.uid}>
                          <div class="sect-card-top">
                            <strong style={`color:${g.rarityColor};`}>
                              {g.name}{g.enhance > 0 ? ` +${g.enhance}` : ''}
                            </strong>
                            <span class={`sect-pill ${g.isEquipped ? 'gold' : ''}`}>
                              {g.isEquipped ? `已穿戴 · ${slotLabel[g.slot]}` : `${g.rarityName} · ${slotLabel[g.slot]}`}
                            </span>
                          </div>
                          <p>{fmtStats(g)} · {g.affix}</p>
                          <div class="sect-card-actions">
                            <button
                              type="button"
                              class={`sect-btn ${g.isEquipped ? '' : 'primary'}`}
                              disabled={g.isEquipped}
                              onClick={() => props.onAction(`equip-wear:${g.uid}`)}
                            >
                              {g.isEquipped ? '穿戴中' : '穿戴'}
                            </button>
                            <button
                              type="button"
                              class="sect-btn jade"
                              disabled={g.enhance >= 5 || props.stones < g.enhanceCost}
                              onClick={() => props.onAction(`equip-enhance:${g.uid}`)}
                            >
                              {g.enhance >= 5 ? '淬炼圆满' : `淬炼 +1 (${g.enhanceCost}石)`}
                            </button>
                            {!g.isEquipped && (
                              <button
                                type="button"
                                class="sect-btn"
                                onClick={() => props.onAction(`equip-sell:${g.uid}`)}
                              >
                                售出 (+{g.sellPrice}石)
                              </button>
                            )}
                          </div>
                        </article>
                      ))}
                    </div>
                  </div>
                );
              })()}

              <div>
                <h3 class="sect-section-title">
                  <span>本命法宝槽（战斗按 Q 祭出，随身享受常驻被动）</span>
                  <span style="font-size:12px;color:#9eb5d4;font-weight:400;">本宗 / 散修对应法宝享专属折扣</span>
                </h3>
                <div class="sect-card-grid">
                  {treasures.treasures.map((t) => (
                    <article class={`sect-card ${t.equipped ? 'is-highlight' : ''}`} key={t.id}>
                      <div class="sect-card-top">
                        <strong>{t.name}</strong>
                        <span class={`sect-pill ${t.equipped ? 'gold' : t.owned ? 'jade' : ''}`}>
                          {t.equipped ? '已装备 · Q' : t.owned ? '已拥有' : t.source}
                        </span>
                      </div>
                      <p><b style="color:#ffdf9c;">主动：</b>{t.activeLabel}</p>
                      <p><b style="color:#a4f0d8;">被动：</b>{t.passiveLabel}</p>
                      <div class="sect-card-actions">
                        {t.owned ? (
                          <button
                            type="button"
                            class={`sect-btn ${t.equipped ? '' : 'primary'}`}
                            disabled={t.equipped}
                            onClick={() => props.onAction(`treasure-equip:${t.id}`)}
                          >
                            {t.equipped ? '当前祭炼中' : '切换装备此法宝'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            class="sect-btn primary"
                            disabled={!t.canUnlock}
                            onClick={() => props.onAction(`treasure-unlock:${t.id}`)}
                          >
                            {t.lockedReason || `凝炼获取 · ${t.unlockCostLabel}`}
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </div>

              <div>
                <h3 class="sect-section-title">
                  <span>灵丹妙药 &amp; 散修黑市直采</span>
                  <span style="font-size:12px;color:#9eb5d4;font-weight:400;">
                    {props.factionId === 'rogue' ? '散修享黑市 92 折免阶位直购' : '免贡献直采，散修更享 92 折优惠'}
                  </span>
                </h3>
                <div class="sect-card-grid">
                  {treasures.elixirs.map((e) => (
                    <article class="sect-card" key={e.id}>
                      <div class="sect-card-top">
                        <strong>{e.name}</strong>
                        <span class={`sect-pill ${e.count > 0 ? 'jade' : ''}`}>持有 ×{e.count}</span>
                      </div>
                      <p>{e.summary}</p>
                      <div class="sect-card-actions">
                        <button
                          type="button"
                          class="sect-btn"
                          disabled={!e.canBuy}
                          onClick={() => props.onAction(`elixir-buy:${e.id}`)}
                        >
                          {e.buyLabel}
                        </button>
                        {e.canUse && (
                          <button
                            type="button"
                            class="sect-btn primary"
                            disabled={e.count <= 0}
                            onClick={() => props.onAction(`elixir-use:${e.id}`)}
                          >
                            {e.useLabel}
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </>
          )}

          {props.tab === 'own-sect' && own && (
            !own.founded ? (
              <div class="sect-form-box">
                <div>
                  <strong style="font-size:18px;color:#fff2d6;">开宗立派 · 自建 2.5D 仙门驻地</strong>
                  <p style="margin:6px 0 0;font-size:13px;color:#c7d6ec;">
                    筹足 <b>{own.foundCostStones} 灵石</b> 即可开辟专属山峰，自定宗门牌匾与旗色，建设聚灵主脉、灵药矿坊、炼器宝库与传功堂，招募门下弟子离线外出为你赚取灵石与稀世灵材，并免费获赠镇山至宝「护山镇宗印」。
                  </p>
                </div>

                <div>
                  <div class="sect-section-title">① 为你的宗门起名（2~8 字）</div>
                  <input
                    type="text"
                    class="sect-input"
                    maxLength={8}
                    value={sectNameInput}
                    onInput={(e) => setSectNameInput((e.currentTarget as HTMLInputElement).value)}
                    placeholder="例如：凌霄剑阁 / 太初仙宗"
                  />
                </div>

                <div>
                  <div class="sect-section-title">② 选择护宗灵脉传承</div>
                  <div class="sect-card-grid">
                    {own.doctrines.map((d) => (
                      <article
                        class={`sect-card ${doctrineId === d.id ? 'is-highlight' : ''}`}
                        style="cursor:pointer;"
                        key={d.id}
                        onClick={() => setDoctrineId(d.id)}
                      >
                        <div class="sect-card-top">
                          <strong>{d.name}</strong>
                          {doctrineId === d.id && <span class="sect-pill gold">已选</span>}
                        </div>
                        <p>{d.summary}</p>
                      </article>
                    ))}
                  </div>
                </div>

                <div>
                  <div class="sect-section-title">③ 选择山门旗色与法阵光辉</div>
                  <div class="sect-chip-row">
                    {own.banners.map((b) => (
                      <button
                        type="button"
                        key={b.id}
                        class={`sect-banner-chip ${bannerId === b.id ? 'is-selected' : ''}`}
                        onClick={() => setBannerId(b.id)}
                      >
                        <span class="sect-banner-dot" style={`background:${b.hex};`} />
                        {b.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div class="sect-card-actions">
                  <button
                    type="button"
                    class="sect-btn primary"
                    disabled={!own.canFound}
                    onClick={() => props.onAction(`own-sect-found:${encodeURIComponent(sectNameInput)}|${doctrineId}|${bannerId}`)}
                  >
                    {own.canFound ? `消耗 ${own.foundCostStones} 灵石 · 立山开宗` : `暂不可立宗（${own.foundReason}）`}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div class="sect-own-header" style={`border-left:4px solid ${own.bannerColor};`}>
                  <div>
                    <strong style="font-size:19px;color:#fff2d6;">{own.name}</strong>
                    <span class="sect-pill gold" style="margin-left:10px;">{own.doctrineName}</span>
                    <span class="sect-pill jade" style="margin-left:6px;">宗门威望 {own.prestige}</span>
                    <p style="margin:6px 0 0;font-size:12.5px;color:#c7d6ec;">
                      {own.doctrineSummary} · 待收灵脉：<b>{own.pendingStones} 灵石</b> / <b>{own.pendingMerit} 道行</b>
                      {pendingMatText ? ` · ${pendingMatText}` : ''}
                    </p>
                  </div>
                  <div class="sect-card-actions" style="padding:0;">
                    <button
                      type="button"
                      class="sect-btn primary"
                      disabled={own.pendingStones <= 0 && own.pendingMerit <= 0 && !pendingMatText}
                      onClick={() => props.onAction('own-sect-collect')}
                    >
                      收取灵脉与矿坊产出
                    </button>
                    <button
                      type="button"
                      class="sect-btn jade"
                      onClick={() => props.onAction('world-teleport:own-sect')}
                    >
                      御剑前往 2.5D 自建山门
                    </button>
                  </div>
                </div>

                <div>
                  <h3 class="sect-section-title">
                    <span>山门四殿建设（升级后实时反映在 2.5D 山门中）</span>
                  </h3>
                  <div class="sect-card-grid">
                    {own.buildings.map((b) => (
                      <article class="sect-card" key={b.id}>
                        <div class="sect-card-top">
                          <strong>{b.name}</strong>
                          <span class="sect-pill gold">Lv.{b.level} / {b.maxLevel}</span>
                        </div>
                        <p>{b.summary}</p>
                        <div class="sect-card-actions">
                          <button
                            type="button"
                            class="sect-btn primary"
                            disabled={!b.canUpgrade}
                            onClick={() => props.onAction(`own-sect-upgrade:${b.id}`)}
                          >
                            {b.upgradeCostLabel}
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 class="sect-section-title">
                    <span>门下弟子与外出委派（{own.disciples.length} / {own.maxDisciples} 人）</span>
                    <button
                      type="button"
                      class="sect-btn jade"
                      disabled={own.disciples.length >= own.maxDisciples || props.stones < own.recruitCost}
                      onClick={() => props.onAction('own-sect-recruit')}
                    >
                      {own.disciples.length >= own.maxDisciples
                        ? '弟子已满（升级传功堂扩容）'
                        : `招募新弟子 · ${own.recruitCost} 灵石`}
                    </button>
                  </h3>
                  <div class="sect-card-grid">
                    {own.disciples.map((d) => (
                      <article class={`sect-card ${d.ready ? 'is-highlight' : ''}`} key={d.id}>
                        <div class="sect-card-top">
                          <strong>{d.name}</strong>
                          <span class={`sect-pill ${d.ready ? 'gold' : d.missionId ? 'jade' : ''}`}>
                            {d.ready ? '已凯旋！' : d.missionName ? `${d.missionName} · ${formatCountdown(d.remainingMs)}` : d.role}
                          </span>
                        </div>
                        <p>特质：{d.trait}</p>
                        <div class="sect-card-actions">
                          {d.ready ? (
                            <button
                              type="button"
                              class="sect-btn primary"
                              onClick={() => props.onAction(`own-sect-mission-collect:${d.id}`)}
                            >
                              收取历练灵石与灵材
                            </button>
                          ) : d.missionId ? (
                            <span style="font-size:12px;color:#9eb5d4;">离线照常计时，余 {formatCountdown(d.remainingMs)}</span>
                          ) : (
                            own.missions.map((m) => (
                              <button
                                type="button"
                                key={m.id}
                                class="sect-btn"
                                disabled={props.stones < m.costStones}
                                title={m.rewardSummary}
                                onClick={() => props.onAction(`own-sect-dispatch:${d.id}|${m.id}`)}
                              >
                                {m.name} ({m.minutes}分·{m.costStones}灵石)
                              </button>
                            ))
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              </>
            )
          )}
          {props.tab === 'life' && props.lifeSkillsView && (
            <LifeSkillsPanel
              view={props.lifeSkillsView}
              subTab={props.lifeSubTab}
              stones={props.stones}
              items={props.items}
              onSubTab={(st) => props.onAction(`life-subtab:${st}`)}
              onAction={props.onAction}
            />
          )}
        </div>
      </div>
    </div>
  );
}
