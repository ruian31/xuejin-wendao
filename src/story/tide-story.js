import { Vector3 } from 'three';

export const tideLandmarks = {
  entry: new Vector3(0, 0, -65),
  trailhead: new Vector3(0, 0, -69),
  keeper: new Vector3(-3.6, 0, -68.7),
  letter: new Vector3(-8, 0, -72),
  wheel: new Vector3(-7, 0, -76),
  bell: new Vector3(7, 0, -77),
  merge: new Vector3(0, 0, -88),
  door: new Vector3(0, 0, -90),
  court: new Vector3(0, 0, -97),
  mirror: new Vector3(0, 0, -102),
};

export const tideChannelNear = -79;
export const tideChannelFar = -85;
const routes = { west: -7, east: 7 };
const range = 2.5;

export function constrainTideChannel(position, fromZ, collisionRadius, tideLow) {
  if (position.z >= tideChannelNear || position.z <= tideChannelFar) return;
  const lanes = tideLow ? [routes.west, routes.east] : [routes.east];
  const width = range - collisionRadius;
  if (lanes.some((center) => Math.abs(position.x - center) <= width)) return;

  if (fromZ >= tideChannelNear) {
    position.z = tideChannelNear;
  } else if (fromZ <= tideChannelFar) {
    position.z = tideChannelFar;
  } else {
    const center = position.x < 0 && tideLow ? routes.west : routes.east;
    position.x = Math.min(center + width, Math.max(center - width, position.x));
  }
}

export function tideGustAt(time, quietUntil) {
  if (time < quietUntil) return 0;
  const cycle = time % 5.35;
  const opening = Math.min(1, Math.max(0, (cycle - 2.35) / 1.05));
  const closing = Math.min(1, Math.max(0, (5.15 - cycle) / .93));
  return opening * closing;
}

export function zoneAtCoast(position) {
  if (position.z < -95) return '观内 · 潮生庭';
  if (position.z < -88) return '观内 · 听潮洞门';
  if (position.z < tideChannelFar) return '北岸 · 汇潮坪';
  if (position.z < tideChannelNear) return position.x < 0 ? '西线 · 引潮水道' : '东线 · 风铃栈道';
  if (position.z < -72) return '潮口 · 观前岔路';
  return '海隅 · 潮生观入口';
}

export function createTideStory(state, actions) {
  const { trailhead, letter, keeper, wheel, bell, door, court, mirror } = tideLandmarks;
  const { speak, converse, remember, signal, spawn, startBoss, finish, restore, quenchWind } = actions;

  function objective(remaining) {
    switch (state.phase) {
      case 'tide-arrival': return ['查探观前岔口', '沿石板走到海口，可先找守潮的盐九。'];
      case 'tide-routes': return state.route
        ? ['前往听潮洞门', state.route === 'west' ? '沿露出的踏石上岸，两路会在前方汇合。' : '沿栈道上岸，两路会在前方汇合。']
        : ['择路渡过潮口', '西线转引潮轮降水。东线可敲风铃压住阵风。'];
      case 'tide-trial': return remaining ? ['应对潮卫', '等钳击即将落下时闪避，再用剑击反击。'] : ['进入潮生庭', '潮卫已退。前方的潮声，和师父的传音一模一样。'];
      case 'tide-warden': return ['照见听潮使无晦', '听清两次落点。摇铃可破势，打断后用惊雷追击。'];
      case 'tide-ending': return ['调查澄潮镜', '潮水退去，空白的镜面正浮现旧影。'];
      case 'complete': return ['潮生观 · 已完成', '你找到了师父留在海口之外的讯息。'];
    }
  }

  function landmark(position) {
    switch (state.phase) {
      case 'tide-arrival': return trailhead;
      case 'tide-routes': return state.route ? door : position.x < 0 ? wheel : bell;
      case 'tide-trial': return state.enemiesLeft ? null : court;
      case 'tide-ending': return mirror;
      default: return null;
    }
  }

  function markers() {
    return [
      { x: letter.x, z: letter.z, kind: state.tideLetter ? 'checked' : 'story' },
      ...(state.tideLetter && !state.tideReward ? [{ x: keeper.x, z: keeper.z, kind: 'story' }] : []),
      { x: wheel.x, z: wheel.z, kind: state.tideLow ? 'checked' : 'echo' },
      { x: bell.x, z: bell.z, kind: state.route === 'east' ? 'checked' : 'echo' },
    ];
  }

  function prompt(position) {
    const near = (point, radius) => position.distanceToSquared(point) < radius * radius;
    if (state.tideLetter && !state.tideReward && near(keeper, 2.35)) return { id: 'tide-keeper', text: '把漂流信交给盐九' };
    if ((state.phase === 'tide-arrival' || state.phase === 'tide-routes') && !state.tideLetter && near(letter, 2.15)) return { id: 'tide-letter', text: '拾起漂流信' };
    if (state.phase === 'tide-arrival' && near(trailhead, 2.4)) return { id: 'tide-fork', text: '查看潮生观的水路' };
    if (state.phase === 'tide-routes') {
      if (!state.tideLow && near(wheel, 2.4)) return { id: 'tide-wheel', text: '转动引潮轮' };
      if (!state.route && near(bell, 2.5)) return { id: 'tide-bell', text: '敲响止风铃' };
      if (state.route && near(door, 3.15)) return { id: 'tide-door', text: '开启听潮洞门' };
    }
    if (state.phase === 'tide-trial' && state.enemiesLeft === 0 && near(court, 3.4)) return { id: 'tide-court', text: '走入潮生庭' };
    if (state.phase === 'tide-ending' && near(mirror, 3.25)) return { id: 'tide-mirror', text: '照见澄潮镜' };
    return null;
  }

  function interact(action) {
    switch (action) {
      case 'tide-fork':
        state.phase = 'tide-routes';
        remember('tideFork');
        converse(
          ['盐九', state.ending === 'rest' ? '裴照家的灯熬过了长夜。你留给他们一盏灯，便往潮里再借一盏。' : '那是许青砚的旧灯。他一路用它照潮；到了观里，把灯举到镜前。'],
          ['盐九', '西路有引潮轮，降水再走。东边的木铃能压住阵风一阵，听完铃响就走。'],
        );
        break;
      case 'tide-letter':
        state.tideLetter = true;
        remember('tideLetter');
        speak('漂流信', '「阿九，若船赶不上退潮，把刻度补到最后一根。那条小路够村里人过一夜。」', 9);
        signal(letter, '拾得漂流信 · 可带给盐九', 0xe1cfaa, 'tide-discover');
        break;
      case 'tide-keeper':
        state.tideReward = true;
        state.tideWard = true;
        remember('tideWard');
        restore();
        speak('盐九', '是哥哥留下的刻度。我替他补完最后一根。收好这枚盐纹符，挡一下潮气。', 9);
        signal(keeper, '获得盐纹符 · 抵挡一次重击', 0xffd09d, 'tide-discover');
        break;
      case 'tide-wheel':
        state.tideLow = true;
        speak('无名剑修', '潮线退下去，踏石露出来了。', 5);
        signal(wheel, '西线引潮水道已露出', 0x7ee0cd, 'tide-drain');
        break;
      case 'tide-bell':
        quenchWind();
        speak('无名剑修', '铃声落定，阵风暂歇。', 5);
        signal(bell, '东线阵风暂歇 · 现在过桥', 0xaee8d9, 'tide-bell');
        break;
      case 'tide-door':
        state.phase = 'tide-trial';
        remember('tideGate');
        startTrial();
        break;
      case 'tide-court':
        state.phase = 'tide-warden';
        restore();
        startBoss();
        break;
      case 'tide-mirror':
        remember('tideMirror');
        finish();
        break;
    }
  }

  function startTrial() {
    speak('无名剑修', '刻度补上后，潮卫就醒了。看清钳影，等它出手再闪避。', 8);
    spawn('sentinel', -2.8, -92.7, .32);
    spawn('sentinel', 3.25, -93.6, .85);
    signal(door, '潮卫现身 · 试着闪避反击', 0x94d8d1, 'tide-foe');
  }

  return { objective, landmark, markers, prompt, interact };
}

export function secondEndingLine(choice) {
  return choice === 'rest'
    ? '灯留在封雪台。那夜阿芒家的门响了三声，她盛了一碗粥。北行的石阶上，师父留着一道剑痕。'
    : '阿芒把旧灯递给你。裴照守着写完的名册。风雪之外，灯火照见了师父未走完的路。';
}

export function thirdEndingLine(choice) {
  return choice === 'rest'
    ? '镜面接住从南边递来的灯火。许青砚在潮尽处留了一句话：「一盏灯留给归人，另一盏，你自己点。」'
    : '你把故灯举到镜前。许青砚的倒影朝海上指去：「剩下的路靠你照。回首时，也记得替别人亮一盏。」';
}
