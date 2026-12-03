import { Vector3 } from 'three';

export const station = new Vector3(7, 0, -33);
export const trailNote = new Vector3(-7, 0, -34);
export const northArena = new Vector3(0, 0, -54);
export const checkpoint = new Vector3(0, 0, -27);
export const echoSites = [
  { id: 'frost-echo', name: '鸣霜碑', point: new Vector3(-5.5, 0, -47), element: 'fire', color: 0xff9865, hint: '碑底有未干的朱砂。以玄火融开冻住名字的冰。' },
  { id: 'thunder-echo', name: '回雷盘', point: new Vector3(5.6, 0, -48), element: 'thunder', color: 0xc9abff, hint: '铜盘的引雷纹已经熄灭。以惊雷接上断纹。' },
];
export const finalLamps = [
  { id: 'rest', text: '留下故灯 · 送亡者归家', point: new Vector3(4, 0, -57) },
  { id: 'carry', text: '携故灯北行 · 续未竟之路', point: new Vector3(-4, 0, -57) },
];

export const clues = {
  altar: { title: '祭坛上的刻痕', text: '镇印之内有三十七个名字。最后一笔写到一半，落款是许青砚。' },
  bell: { title: '许青砚的镇魂铃', text: '铃舌上刻着「先听其名，再引其归」。师父留下铃，却带走了点灯的火。' },
  lantern: { title: '听雪灯下的信', text: '「我把旧灯留在驿窗，回来前，由你替我写完名册。」信上没写收信人。' },
  gate: { title: '守印石傀的记忆', text: '看守裴照曾替逃难的人点灯。他的肉身没走过雪线，记忆却被许青砚收进了引魂阵。' },
  station: { title: '阿芒的灯', text: '阿芒等父亲裴照归来。许青砚把灯交给她并继续北行。鸣霜碑存亡者之名，回雷盘有返乡的路。' },
  note: { title: '雪地里的旧行记', text: '三十七人分食一袋谷子，在断霜桥前留下一只空碗。最后往南折返的人姓裴。' },
  promise: { title: '阿芒的回话', text: '这一次，她想走到断霜桥上接父亲回家。' },
  names: { title: '鸣霜碑 · 三十七个名字', text: '冻住的字逐一显出。排在最后的名字是裴照，后面补了一句「等阿芒吃饭」。' },
  route: { title: '回雷盘 · 南归的路', text: '盘面映出通往山下渡口的旧驿道，也留了一条许青砚向北的足迹。' },
  warden: { title: '封雪台 · 原来的约定', text: '召回名字之后才能作选择。旧灯留下可为亡者亮到天明，带走则能照见师父下一段足迹。' },
  tideFork: { title: '潮生观的分路', text: '退潮后西路露出踏石，东边木铃能叫阵风歇一会。两路都通往听潮洞门。' },
  tideLetter: { title: '盐九哥哥的信', text: '船赶不上退潮时，要补上最后一根刻度，让村里人有路可走。' },
  tideWard: { title: '盐九的盐纹符', text: '把漂流信还给了盐九。他补了哥哥留下的潮刻度，把能抵一次重击的盐纹符交给你。' },
  tideGate: { title: '听潮洞门的刻度', text: '海水每退一寸便开一道石缝。补好潮刻度后，潮卫从观内醒来。' },
  tideGuardian: { title: '听潮使的承诺', text: '无晦曾受许青砚托付，把最后一句传音留在澄潮镜里。' },
  tideMirror: { title: '澄潮镜中的传音', text: '最后一盏灯该由你自己点。镜里有更远的海路，也有还没被记下的名字。' },
};

export function northernObjective(phase, echoes, remaining) {
  switch (phase) {
    case 'crossing': return ['前往雪驿找阿芒', '往东北循着窗灯走，到雪驿后向阿芒出示镇魂铃。'];
    case 'echoes': return ['唤醒断霜桥北岸的回声', `回声 ${echoes.filter(Boolean).length} / 2 · 玄火融碑，惊雷通盘。先沿桥中央过河。`];
    case 'rift': return remaining > 0
      ? ['保护已点亮的回声', `拦住 ${remaining} 只寻声而来的妖物，再去封雪台。`]
      : ['登上封雪台', '两份回声已经齐备，把名册带给执灯人。'];
    case 'warden': return ['唤回执灯人裴照', '避开双重落印。用镇魂铃破势，再用惊雷追击。'];
    case 'resolve': return ['决定故灯的去向', '东边留下灯，西边携灯北行。两条路会留下不同的故事。'];
    case 'win': return ['雪线以北 · 已完成', '名册写完了。裴照记起了归途。'];
  }
}
