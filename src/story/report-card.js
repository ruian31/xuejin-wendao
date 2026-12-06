export function computeReportRank({
  kind = 'story',
  cleared = 0,
  noHit = false,
  mode = 'standard',
  preciseBells = 0,
  executions = 0,
  chapter = 1,
} = {}) {
  const mastery = preciseBells + executions;
  if (kind === 'tower' || kind === 'daily') {
    if (cleared >= 10 || (cleared >= 5 && (noHit || mode === 'mortal'))) {
      return { seal: '问道', title: '雪尽剑明', accent: '#ffe19e' };
    }
    if (cleared >= 5 || (cleared >= 3 && noHit)) {
      return { seal: '绝', title: '寒锋破阵', accent: '#c9b8ff' };
    }
    if (cleared >= 3 || mastery >= 2) {
      return { seal: '甲', title: '剑心澄彻', accent: '#9ae2f5' };
    }
    if (cleared >= 1) {
      return { seal: '乙', title: '初登雪塔', accent: '#b7e3c9' };
    }
    return { seal: '丙', title: '问剑未竟', accent: '#c7cfd9' };
  }
  if (chapter >= 3 && (noHit || mastery >= 2)) {
    return { seal: '问道', title: '潮退见山', accent: '#ffe19e' };
  }
  if (chapter >= 3) {
    return { seal: '绝', title: '澄潮照雪', accent: '#a8eadc' };
  }
  if (chapter >= 2) {
    return { seal: '甲', title: '北行执灯', accent: '#9ae2f5' };
  }
  return { seal: '乙', title: '寒灯初引', accent: '#b7e3c9' };
}

function formatDuration(seconds) {
  const total = Math.max(0, Math.ceil(seconds || 0));
  return `${Math.floor(total / 60)}分${String(total % 60).padStart(2, '0')}秒`;
}

export function formatShareText(report) {
  const rank = report.rank || computeReportRank(report);
  const badges = [];
  if (report.dailyDate) badges.push(`每日同种 ${report.dailyDate}`);
  if (report.mode === 'mortal') badges.push('化凡一命');
  if (report.noHit) badges.push('无伤');
  const buildText = report.build?.length
    ? report.build.map((item) => `${item.name}×${item.rank}`).join(' / ')
    : '';
  const parts = [
    `【青冥问道 · ${rank.seal}评】${report.headline}`,
    `境界：${report.realmName || '炼气'}境`,
    report.elapsed ? `耗时：${formatDuration(report.elapsed)}` : '',
    report.endingText ? `抉择：${report.endingText}` : '',
    report.routeText ? `路线：${report.routeText}` : '',
    buildText ? `道箓：${buildText}` : '',
    badges.length ? `印记：${badges.join(' · ')}` : '',
    report.url ? `直达试玩：${report.url}` : '',
  ].filter(Boolean);
  return parts.join('\n');
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function renderReportCard(report) {
  const width = 900;
  const height = 1260;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const rank = report.rank || computeReportRank(report);

  // Emerald-cloud mountain sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#0d262b');
  sky.addColorStop(0.45, '#174347');
  sky.addColorStop(0.82, '#112e34');
  sky.addColorStop(1, '#091a20');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Moonlight halo + Bagua/hex watermark
  const glow = ctx.createRadialGradient(width * 0.72, 260, 12, width * 0.72, 260, 360);
  glow.addColorStop(0, 'rgba(176, 214, 248, 0.22)');
  glow.addColorStop(0.55, 'rgba(126, 173, 224, 0.08)');
  glow.addColorStop(1, 'rgba(16, 27, 47, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.translate(width * 0.72, 260);
  ctx.strokeStyle = 'rgba(218, 192, 138, 0.16)';
  ctx.lineWidth = 2;
  for (const r of [118, 152, 166]) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 124, Math.sin(a) * 124);
    ctx.lineTo(Math.cos(a) * 146, Math.sin(a) * 146);
    ctx.stroke();
  }
  ctx.restore();

  // Mountain ridges silhouette
  ctx.fillStyle = 'rgba(10, 18, 32, 0.72)';
  ctx.beginPath();
  ctx.moveTo(0, 990);
  ctx.lineTo(135, 860);
  ctx.lineTo(270, 940);
  ctx.lineTo(445, 815);
  ctx.lineTo(615, 928);
  ctx.lineTo(765, 835);
  ctx.lineTo(900, 912);
  ctx.lineTo(900, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();

  // Subtle snow flakes
  ctx.fillStyle = 'rgba(225, 240, 255, 0.35)';
  let seed = 918273;
  for (let i = 0; i < 64; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const x = (seed / 4294967296) * width;
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const y = (seed / 4294967296) * height;
    const r = 1 + (i % 3) * 0.9;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Outer & inner gilded borders
  ctx.strokeStyle = 'rgba(218, 188, 134, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(32, 32, width - 64, height - 64);
  ctx.strokeStyle = 'rgba(218, 188, 134, 0.22)';
  ctx.lineWidth = 1;
  ctx.strokeRect(46, 46, width - 92, height - 92);

  // Header brand
  ctx.fillStyle = '#f4ead7';
  ctx.font = '700 62px "Kaiti SC", "STKaiti", "Songti SC", serif';
  ctx.fillText('青冥问道', 76, 132);
  ctx.fillStyle = '#cbb383';
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText('AZURE CLOUD DAO · 问道战报', 78, 168);

  // Red seal stamp "青冥"
  ctx.fillStyle = '#8b2626';
  drawRoundedRect(ctx, 344, 84, 40, 52, 4);
  ctx.fill();
  ctx.strokeStyle = '#d98a7c';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#fbe9de';
  ctx.font = '700 17px "Kaiti SC", "STKaiti", serif';
  ctx.textAlign = 'center';
  ctx.fillText('青', 364, 106);
  ctx.fillText('冥', 364, 128);
  ctx.textAlign = 'left';

  // Rank stamp (right side)
  ctx.save();
  ctx.translate(718, 224);
  ctx.fillStyle = 'rgba(18, 28, 46, 0.88)';
  ctx.strokeStyle = rank.accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 88, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 229, 174, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, 76, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = rank.accent;
  ctx.textAlign = 'center';
  ctx.font = rank.seal.length > 1
    ? '700 46px "Kaiti SC", "STKaiti", serif'
    : '700 72px "Kaiti SC", "STKaiti", serif';
  ctx.fillText(rank.seal, 0, rank.seal.length > 1 ? 14 : 24);
  ctx.fillStyle = '#d8d2c4';
  ctx.font = '600 17px "Songti SC", serif';
  ctx.fillText(rank.title, 0, 122);
  ctx.restore();

  // Headline + Realm Pill
  ctx.fillStyle = '#f8f0df';
  ctx.font = '700 38px "Songti SC", "Noto Serif SC", serif';
  ctx.fillText(report.headline || '雪山问道', 76, 258);

  const badges = [`${report.realmName || '炼气'}境`];
  if (report.dailyDate) badges.push(`每日同种 · ${report.dailyDate}`);
  if (report.mode === 'mortal') badges.push('化凡一命');
  if (report.noHit) badges.push('无伤通关');

  let badgeX = 76;
  ctx.font = '600 20px "Songti SC", serif';
  for (const label of badges) {
    const w = ctx.measureText(label).width + 32;
    ctx.fillStyle = 'rgba(34, 52, 76, 0.85)';
    ctx.strokeStyle = 'rgba(222, 193, 138, 0.65)';
    ctx.lineWidth = 1.4;
    drawRoundedRect(ctx, badgeX, 286, w, 40, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f5dfb3';
    ctx.fillText(label, badgeX + 16, 313);
    badgeX += w + 12;
  }

  // Stats card
  const stats = [
    ['境界', `${report.realmName || '炼气'}境`],
    ['评级', `${rank.seal} · ${rank.title}`],
    ['耗时', report.elapsed ? formatDuration(report.elapsed) : '—'],
    [report.kind === 'story' ? '剧情抉择' : '破阵层数', report.kind === 'story' ? (report.endingText || '寻灯问途') : `第 ${report.cleared ?? 0} 层`],
    ['精准弹反', `${report.preciseBells ?? 0} 次`],
    ['破势处决', `${report.executions ?? 0} 次`],
  ];
  if (report.routeText) stats[4] = ['入观路线', report.routeText];

  let cardY = 382;
  const colW = 360;
  const rowH = 102;
  for (let i = 0; i < stats.length; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 76 + col * (colW + 28);
    const y = cardY + row * (rowH + 18);
    ctx.fillStyle = 'rgba(17, 29, 48, 0.84)';
    ctx.strokeStyle = 'rgba(196, 173, 128, 0.34)';
    ctx.lineWidth = 1.2;
    drawRoundedRect(ctx, x, y, colW, rowH, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#aebfd2';
    ctx.font = '500 18px "Songti SC", serif';
    ctx.fillText(stats[i][0], x + 22, y + 36);
    ctx.fillStyle = '#f7ebd4';
    ctx.font = '700 28px "Songti SC", serif';
    ctx.fillText(stats[i][1], x + 22, y + 78);
  }

  // Daoist build or story summary block
  const sectionY = 766;
  ctx.fillStyle = '#e7c993';
  ctx.font = '700 22px "Songti SC", serif';
  ctx.fillText(report.build?.length ? '本局道箓构筑' : '山行余韵', 76, sectionY);
  ctx.strokeStyle = 'rgba(218, 188, 134, 0.32)';
  ctx.beginPath();
  ctx.moveTo(76, sectionY + 14);
  ctx.lineTo(width - 76, sectionY + 14);
  ctx.stroke();

  if (report.build?.length) {
    let chipX = 76;
    let chipY = sectionY + 38;
    ctx.font = '600 21px "Songti SC", serif';
    for (const item of report.build.slice(0, 12)) {
      const text = `${item.name} ×${item.rank}`;
      const w = ctx.measureText(text).width + 32;
      if (chipX + w > width - 76) {
        chipX = 76;
        chipY += 54;
      }
      ctx.fillStyle = 'rgba(32, 47, 70, 0.86)';
      ctx.strokeStyle = 'rgba(218, 188, 134, 0.45)';
      drawRoundedRect(ctx, chipX, chipY, w, 42, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f6e7cb';
      ctx.fillText(text, chipX + 16, chipY + 28);
      chipX += w + 12;
    }
  } else {
    ctx.fillStyle = '#d7dfe9';
    ctx.font = '500 23px "Songti SC", serif';
    const note = report.summary || '「先念他们的名字。」寒灯山风雪未歇，待君再续问道之途。';
    const maxChars = 29;
    for (let line = 0; line * maxChars < note.length && line < 4; line++) {
      ctx.fillText(note.slice(line * maxChars, (line + 1) * maxChars), 76, sectionY + 56 + line * 40);
    }
  }

  // Footer with direct playable entry URL
  ctx.strokeStyle = 'rgba(218, 188, 134, 0.34)';
  ctx.beginPath();
  ctx.moveTo(76, 1084);
  ctx.lineTo(width - 76, 1084);
  ctx.stroke();

  ctx.fillStyle = '#e7c993';
  ctx.font = '600 22px "Kaiti SC", "STKaiti", serif';
  ctx.fillText('「先念他们的名字」', 76, 1134);
  ctx.fillStyle = '#9bb8d4';
  ctx.font = '500 18px system-ui, sans-serif';
  ctx.fillText(`浏览器直达：${report.url || 'https://ruian31.github.io/xuejin-wendao/'}`, 76, 1172);
  ctx.fillStyle = 'rgba(186, 202, 222, 0.72)';
  ctx.font = '500 16px system-ui, sans-serif';
  ctx.fillText(`记录时间：${report.recordedAt || ''}`, 76, 1204);

  return canvas.toDataURL('image/png');
}
