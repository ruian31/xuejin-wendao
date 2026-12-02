import * as THREE from 'three';

const up = new THREE.Vector3(0, 1, 0);
const whiteFlash = new THREE.Color('#ffeece');

function bone(kit, parent, geometry, material, from, to, width, depth = width) {
  const start = new THREE.Vector3(...from);
  const delta = new THREE.Vector3(...to).sub(start);
  const center = start.addScaledVector(delta, .5);
  const link = kit.model(parent, geometry, material, center.x, center.y, center.z, width, delta.length() * .57, depth);
  link.quaternion.setFromUnitVectors(up, delta.normalize());
  return link;
}

function yArc(radius, begin, end, z, count = 10) {
  return Array.from({ length: count }, (_, i) => {
    const angle = begin + (end - begin) * i / (count - 1);
    return [Math.sin(angle) * radius, Math.cos(angle) * radius, z];
  });
}

function tidalPose(attack, skill) {
  const winding = attack > 0 && attack < .51;
  const charge = winding ? THREE.MathUtils.smoothstep(attack, 0, .429) : 0;
  const release = attack >= .51 ? 1 - THREE.MathUtils.smoothstep(attack, .587, 1) : 0;
  const channel = skill ? Math.sin(Math.PI * skill) : 0;
  return { charge, release, channel };
}

export function buildTideSentinel(object, kit) {
  const { pivot, model, sections, stone, beveledStone, sphere, thread, plate, cloth, painted, glow, ease } = kit;
  const body = pivot(object);
  body.name = '覆潮甲';
  const kelp = painted('#324d43');
  const underside = painted('#1c3038');
  const ceramic = painted('#50756e', .41, .28);
  const lightCeramic = painted('#8ab9a9', .44, .22);
  const salt = painted('#c9d6bf', .65);
  const darkGlaze = painted('#264d56', .42, .2);
  const clay = painted('#956849');
  const bronze = painted('#b8985c', .43, .36);
  const eye = glow('#a6ffe8');
  const eyeTint = eye.color.clone();
  const alarmTint = new THREE.Color('#ffc075');

  model(body, beveledStone, underside, 0, .66, 0, .74, .26, .58);
  model(body, sections([
    [.689,0,0,.672,.543],[.764,0,0,.763,.631],[.861,0,-.02,.757,.628],
    [1.041,0,-.052,.62,.516],[1.21,0,-.077,.486,.431],[1.289,0,-.08,.176,.193],
  ], 16, .075), ceramic, 0, 0, 0);
  model(body, sections([
    [.69,0,.008,.683,.547],[.73,0,.002,.748,.604],[.782,0,-.006,.776,.639],
  ], 16, .068), salt, 0, 0, 0);
  for (const side of [-1, 1]) {
    for (let i=0;i<4;i++) {
      const arc = (i + .2) * .51;
      const x = side * (.274 + Math.sin(arc) * .315);
      const z = .42 - i * .283;
      model(body, stone, i === 1 ? lightCeramic : darkGlaze, x, .985 + Math.cos(arc)*.094, z, .326, .148, .194, i*.14, side*.34, -.55*side);
      thread(body, [[x*.84,1.093,z+.073],[x,1.057,z+.108],[x*1.15,1.014,z+.078]], .016, i%2 ? salt : lightCeramic, 5);
    }
    model(body, stone, salt, side*.60, .862, .534, .166, .115, .117, .14, side*.38, -.4*side);
    model(body, sphere, underside, side*.272, .888, .628, .112, .064, .088, .09, side*.21, -.2*side);
    model(body, stone, eye, side*.275, .899, .695, .068, .028, .042, 0, side*.34, -.22*side);
    for (let i=0;i<3;i++) {
      const x=side*(.092+i*.12);
      model(body, stone, clay, x, .636, .53-i*.048, .055, .101, .102, -.44, 0, -.20*side);
    }
  }
  const seal = pivot(body, 0, 1.284, -.087);
  seal.rotation.x = -Math.PI/2;
  plate(seal, [[-.22,0],[0,.257],[.22,0],[0,-.207]], .025, bronze, 0,.025,.003);
  plate(seal, [[-.16,0],[0,.184],[.16,0],[0,-.132]], .012, darkGlaze, 0,.025,.032);
  thread(seal, [[-.103,0,.051],[-.045,.082,.051],[.084,.046,.051],[.053,-.058,.051],[-.006,-.093,.051]], .013, eye, 8);

  const tail = pivot(body, -.26, 1.022, -.519);
  for (let i=0;i<2;i++) {
    const x = i*-.16;
    cloth(tail, [[x-.052,.014,0],[x+.09,.04,0],[x-.108,.139,-.249],[x+.002,.042,-.204],[x-.201,.15,-.497],[x-.127,.035,-.492],[x-.20,.047,-.771],[x-.174,.04,-.67]], i ? clay : kelp);
    thread(tail, [[x+.006,.021,.003],[x-.05,.09,-.228],[x-.16,.105,-.49]], .012, i ? salt : lightCeramic);
  }

  const legs = [];
  for (const side of [-1,1]) {
    for (let i=0;i<3;i++) {
      const base = pivot(body, side*(.47-.043*i), .588, .30-i*.316);
      const far = side*(.81-.063*i);
      const skew = .34 - i*.3;
      const from = [0, .015, 0];
      const knot = [far*.66, .168, skew];
      const toe = [far, -.504, skew + .055 - i*.08];
      bone(kit, base, beveledStone, underside, from, knot, .125, .125);
      bone(kit, base, stone, kelp, knot, toe, .112, .092);
      bone(kit, base, stone, salt, [far*.43,.12,skew*.73], [far*.62,.18,skew], .085, .091);
      model(base, stone, salt, ...knot, .151, .136, .124, .32, 0, -.45*side);
      model(base, stone, clay, ...toe, .087, .084, .128, -.16, 0, .21*side);
      legs.push({ base, side, i });
    }
  }

  const claws = [-1,1].map(side => {
    const scale = side === 1 ? 1.09 : .96;
    const claw = pivot(body, side*.47, .68, .39);
    const armNote = [side*.306,.009,.277];
    bone(kit, claw, beveledStone, underside, [0,0,0], armNote, .142, .144);
    model(claw, beveledStone, ceramic, side*.397, .02, .43, .231*scale, .188*scale, .24*scale, .09, side*.44, -.13*side);
    model(claw, stone, lightCeramic, side*.414, .122, .52, .241*scale, .131*scale, .251*scale, .11, side*.4);
    const pincer = pivot(claw, side*.366, .098, .619);
    const low = plate(pincer, [[-side*.22,-.06],[-side*.27,.104],[-side*.18,.288],[-side*.008,.448],[side*.112,.40],[side*.015,.30],[-side*.057,.16],[.01,.002]], .08, salt, 0,0,0);
    low.rotation.x = Math.PI/2;
    const hinge = pivot(pincer, side*.061, -.012, .07);
    const high = plate(hinge, [[-side*.033,-.095],[side*.179,-.084],[side*.227,.073],[side*.117,.268],[-side*.025,.325],[side*.005,.188],[side*.055,.092]], .089, lightCeramic, 0,0,0);
    high.rotation.x = Math.PI/2;
    thread(pincer, [[-side*.192,.008,-.047],[-side*.196,.018,.117],[-side*.142,.026,.259]], .014, bronze, 7);
    return { claw, hinge, side };
  });

  let gait = 0;
  return (dt, time, pose) => {
    const { moving = 0, attack = 0, skill = 0, hit = 0, dead = false, combo = 0 } = pose;
    const { charge, release, channel } = tidalPose(attack, skill);
    const motion = dead ? 0 : moving;
    gait += dt*(5 + motion * 11);
    const pulse = Math.sin(gait);
    body.position.y = ease(body.position.y, dead ? -.26 : -.015 + Math.abs(pulse)*motion*.07 + charge*.115 - release*.06, dt);
    body.position.x = ease(body.position.x, dead ? .20 : 0, dt, 8);
    body.rotation.x = ease(body.rotation.x, dead ? -.2 : hit*-.21 - charge*.2 + release*.27, dt);
    body.rotation.z = ease(body.rotation.z, dead ? 1.18 : pulse*motion*.075 + hit*.19 + release*.11*(combo%2?1:-1), dt, dead?6:16);
    for (const { base, side, i } of legs) {
      const step = Math.sin(gait + i*2.10 + side*.9) * motion;
      base.rotation.set(step*.23, side*step*.28, side*(-Math.max(0,step)*.37 + charge*.07 + (dead?.22:0)));
    }
    for (const { claw, hinge, side } of claws) {
      const swing = combo%2 === (side>0?1:0) ? release : release*.46;
      claw.rotation.set(-.16 - charge*.89 + swing*.73 + pulse*motion*.14, side*(-.17-charge*.31+swing*.42), side*(.045+charge*.24));
      hinge.rotation.y = side * (.04 + charge*.64 + channel*.28 - swing*.30);
    }
    tail.rotation.x = -.12 + pulse*motion*.21 + Math.sin(time*4.56)*.24;
    tail.rotation.z = Math.sin(time*3.17)*.38;
    eye.color.copy(eyeTint).lerp(alarmTint, Math.max(charge*.89, channel*.55)).lerp(whiteFlash,hit*.53).multiplyScalar(1+release*.31);
  };
}

export function buildTideGuardian(object, kit) {
  const { pivot, model, sections, stone, beveledStone, sphere, thread, plate, cloth, painted, glow, ease } = kit;
  const body = pivot(object);
  body.name = '听潮法衣';
  const lacquer = painted('#283944');
  const navy = painted('#213b49');
  const brine = painted('#3a787b');
  const aqua = painted('#6bafae');
  const silk = painted('#a4ccd1');
  const ivory = painted('#e0ddc5');
  const bronze = painted('#b48d58', .39, .48);
  const darkBronze = painted('#71563e', .48, .34);
  const enamel = painted('#426b62', .38, .34);
  const sheen = glow('#b5fff3');
  const foamTint = sheen.color.clone();
  const dusk = glow('#ffd090');
  const duskTint = dusk.color.clone();

  model(body, sections([
    [1.42,0,.02,.398,.25],[1.64,0,.024,.374,.241],[2.04,0,-.017,.413,.24],
    [2.35,0,-.014,.552,.291],[2.57,0,.008,.494,.264],[2.66,0,-.02,.302,.19],
  ], 14, .06), navy, 0, 0, 0);
  model(body, sections([[1.59,0,.007,.384,.249],[1.68,0,.001,.416,.27],[1.79,0,.01,.392,.263]], 12), darkBronze, 0,0,0);
  plate(body, [[-.479,.085],[-.312,.266],[-.118,.211],[0,.286],[.12,.21],[.31,.266],[.479,.084],[.31,-.12],[.096,-.251],[0,-.29],[-.10,-.232],[-.32,-.12]], .064, enamel, 0,2.37,.242);
  plate(body, [[-.19,-.029],[-.113,.093],[.025,.151],[.161,.088],[.197,-.049],[.102,-.164],[-.029,-.15],[-.081,-.104]], .042, bronze, 0,2.286,.33, -.19);
  model(body, beveledStone, sheen, 0, 2.307, .404, .106, .115, .062);
  model(body, stone, dusk, 0, 1.69, .298, .061, .069, .027, 0, 0, -.24);
  for (const side of [-1,1]) {
    thread(body, [[side*.09,2.285,.38],[side*.221,2.198,.355],[side*.344,2.242,.331],[side*.406,2.405,.298]], .019, bronze);
    thread(body, [[side*.09,2.578,.286],[side*.227,2.529,.332],[side*.375,2.545,.335]], .018, silk);
    thread(body, [[side*.271,2.089,.258],[side*.194,1.948,.265],[side*.12,1.851,.274]], .016, aqua);
  }

  const helm = pivot(body, 0, 2.635, .015);
  model(helm, beveledStone, lacquer, 0, .325, -.054, .343, .406, .265, .03);
  model(helm, sections([[.26,0,-.085,.317,.22],[.51,0,-.085,.309,.215],[.669,0,-.079,.248,.179],[.742,0,-.083,.151,.129]], 10, .107), darkBronze, 0,0,0);
  const lip = [[-.231,.265],[-.098,.307],[0,.364],[.112,.304],[.232,.262],[.217,.023],[.124,-.12],[0,-.225],[-.14,-.135],[-.218,.015]];
  plate(helm, lip, .046, ivory, 0,.32,.169);
  plate(helm, [[-.199,.075],[-.108,.101],[-.041,.023],[.008,.007],[.094,.085],[.201,.075],[.138,-.006],[.067,-.030],[0,-.009],[-.070,-.033],[-.14,-.018]], .014, navy, 0,.333,.221);
  for (const side of [-1,1]) {
    model(helm, sphere, sheen, side*.111, .369, .244, .068, .013, .025, 0, 0, side*.18);
    thread(helm, [[side*.238,.573,.209],[side*.212,.472,.217],[side*.181,.328,.227],[side*.111,.196,.222]], .016, bronze);
    thread(helm, [[side*.058,.25,.225],[side*.082,.193,.226],[side*.032,.148,.223]], .007, darkBronze, 5);
    model(helm, stone, bronze, side*.294, .34, .074, .095, .132, .079, .22, .15*side, .35*side);
  }
  model(helm, stone, dusk, 0, .513, .238, .051, .082, .022);
  thread(helm, [[-.09,.619,.19],[0,.686,.16],[.09,.619,.19]], .019, aqua, 7);

  const tideWheel = pivot(body, 0, 2.601, -.304);
  tideWheel.name = '潮刻铜仪';
  for (const side of [-1, 1]) {
    const start = side === 1 ? .28 : -2.08;
    const end = side === 1 ? 2.08 : -.28;
    thread(tideWheel, yArc(.994,start,end,0,16), .051, bronze, 30);
    thread(tideWheel, yArc(.858,start+.09,end-.09,.07,13), .021, aqua, 24);
    thread(tideWheel, yArc(.91,start+.23,end-.27,.061,11), .011, sheen, 21);
    for (let i=0;i<5;i++) {
      const theta = start + (end-start)*(i+.27)/5;
      const r = .962;
      const x=Math.sin(theta)*r;
      const y=Math.cos(theta)*r;
      plate(tideWheel, [[-.062,.028],[-.047,.139],[.036,.192],[.061,.022],[.028,-.064]], .022, i%2?bronze:darkBronze, x,y,.023,-theta);
    }
  }
  model(tideWheel, stone, silk, 0,.923,.057, .095,.153,.06, .20, .38);
  model(tideWheel, stone, sheen, 0,.981,.107, .033,.066,.031, .18);

  const panels = [];
  for (let i=0;i<7;i++) {
    const angle = (i-3)*.83;
    const panel = pivot(body, Math.sin(angle)*.365, 1.64, Math.cos(angle)*.227);
    panel.rotation.y = angle;
    const w1 = .178 + (i%2? .021:0);
    const w2 = .227 + (i%2? .019:0);
    const step = (.071*Math.sin(i*1.8));
    const length = 1.27 + (i%3)*.055;
    const waves = [
      [-w1,.025,.025],[w1,.034,.025],[-w2,-.39,.11],[w2,-.43,.092],
      [-w2+step,-.81,.20],[w2+step,-.89,.21],[-.148+step,-length,.32],[.066+step,-length+.07,.32],
      [-.103+step,-length-.12,.39],[.009+step,-length+.01,.37],
    ];
    cloth(panel, waves, i%2===0 ? navy : brine);
    thread(panel, [waves[0],waves[2],waves[4],waves[6],waves[8]], .02, i===3 ? ivory : aqua);
    thread(panel, [[.09,.023,.031],[.10,-.40,.127],[.072,-.73,.208],[-.008+step,-1.0,.269]], .012, i%2?silk:brine);
    panels.push(panel);
  }
  const mantle = pivot(body, 0, 2.47, -.224);
  const streamers = [-1,1].map(side => {
    const group = pivot(mantle, side*.226,.064,-.109);
    const flow = [
      [side*-.065,.03,0],[side*.122,.06,-.045], [side*.032,-.39,-.218],[side*.29,-.43,-.164],
      [side*.13,-.78,-.41],[side*.371,-.831,-.36], [side*.199,-1.11,-.648],[side*.352,-1.199,-.602],
      [side*.224,-1.37,-.903],[side*.288,-1.273,-.819],
    ];
    cloth(group, flow, brine);
    thread(group, [flow[0],flow[2],flow[4],flow[6],flow[8]], .017, silk, 13);
    return { group, side };
  });
  const feet = [-1,1].map(side => {
    const ankle = pivot(body, side*.145, .44, -.026);
    model(ankle, beveledStone, lacquer, 0, -.19, .041, .091, .24, .101, -.22, 0, side*.13);
    model(ankle, stone, enamel, side*.019, -.325, .105, .119, .096, .17, -.11,0,side*.11);
    return ankle;
  });

  const arms = [-1,1].map(side => {
    const shoulder = pivot(body, side*.499, 2.424, .01);
    model(shoulder, beveledStone, navy, side*.079,-.224,0, .213,.343,.21,-.17,0,side*.20);
    plate(shoulder, [[-.219,-.026],[-.16,.165],[-.017,.232],[.179,.14],[.261,-.021],[.11,-.20],[-.12,-.175]], .075, ivory, side*.062,.068,.119, -.235*side);
    model(shoulder, beveledStone, bronze, side*.093,.127,-.025, .265,.19,.247,0,0,.17*side);
    thread(shoulder, [[side*.054,.236,.217],[side*.186,.17,.220],[side*.208,.081,.217],[side*.112,-.03,.219]], .016, bronze);
    const elbow = pivot(shoulder, side*.08,-.451, .019);
    model(elbow, sections([[-.539,0,.035,.10,.108],[-.418,0,.021,.17,.143],[-.245,0,0,.20,.169],[.061,0,-.04,.124,.117]], 11, .068), side===1 ? brine : aqua, 0,0,0);
    model(elbow, sections([[-.499,0,.024,.129,.11],[-.442,0,.012,.169,.148],[-.398,0,.012,.165,.148]], 9), bronze, 0,0,0);
    thread(elbow, [[side*.125,-.40,.102],[side*.116,-.236,.139],[side*.047,-.179,.157]], .013, ivory);
    model(elbow, sphere, ivory, side*.016,-.597,.051, .08,.112,.072, -.14,0,side*.19);
    return { shoulder, elbow, side };
  });
  const oar = pivot(arms[1].elbow, .025,-.595,.086);
  oar.name = '回潮钺';
  model(oar, sections([[-.84,0,0,.028,.023],[-.7,0,0,.051,.048],[.52,0,0,.045,.042],[.67,0,0,.031,.023]], 8), darkBronze, 0,0,0);
  model(oar, stone, bronze, 0,-.84,0, .071,.134,.069, 0,.26);
  plate(oar, [[-.091,-.465],[-.31,-.32],[-.392,-.09],[-.365,.17],[-.225,.404],[-.03,.563],[.235,.593],[.103,.453],[-.027,.346],[-.115,.143],[-.124,-.053],[-.069,-.182],[.063,-.277]], .04, bronze, 0,.73,-.026);
  plate(oar, [[-.159,-.309],[-.287,-.214],[-.333,-.043],[-.281,.192],[-.177,.361],[.041,.501],[.187,.548],[.063,.431],[-.052,.32],[-.118,.144],[-.156,-.064],[-.104,-.184]], .024, aqua, 0,.73,.008);
  thread(oar, [[-.132,.43,.035],[-.257,.567,.038],[-.293,.732,.029],[-.245,.943,.032],[-.121,1.14,.035],[.065,1.244,.038],[.191,1.274,.037]], .025, sheen, 20);
  for (const side of [-1,1]) {
    thread(oar, [[side*.049,-.168,.015],[side*.061,.045,.033],[side*.045,.287,.022]], .012, bronze, 6);
  }
  const offHand = pivot(arms[0].elbow,-.044,-.619,.09);
  model(offHand, stone, sheen, 0,-.136,.07, .043,.115,.041, .07,.15,-.18);
  for (const side of [-1,1]) {
    thread(offHand, [[side*.027,-.05,.031],[side*.093,-.114,.059],[side*.061,-.205,.09]], .013, aqua, 7);
  }

  let gait = 0;
  return (dt, time, pose) => {
    const { moving = 0, attack = 0, skill = 0, hit = 0, dead = false, combo = 0 } = pose;
    const { charge, release, channel } = tidalPose(attack, skill);
    const cross = combo%2 === 0;
    gait += dt*(2.85+moving*3.8);
    const pulse = Math.sin(gait);
    const wave = Math.sin(time*2.31);
    const wind = Math.max(charge,channel*.87);
    const cast = Math.max(release,channel*.74);
    body.position.y = ease(body.position.y, dead ? -.49 : .105 + wave*.047 + wind*.12 + Math.abs(pulse)*moving*.061 - release*.16, dt, 10);
    body.position.x = ease(body.position.x, dead ? .44 : 0, dt, 7);
    body.rotation.set(
      ease(body.rotation.x, dead ? .085 : moving*.081 - wind*.165 + release*.235 - hit*.213, dt),
      ease(body.rotation.y, (cross?-.46:-.19)*wind + release*(cross?.47:.14), dt, 21),
      ease(body.rotation.z, dead ? -1.35 : .048*pulse*moving + wind*.044 - release*(cross?.19:.082), dt, dead?4:17),
    );
    helm.rotation.set(.025 - wind*.13 + release*.17, .11*wave + (cross?.25:.08)*wind - release*.18, -.031*wave);
    tideWheel.rotation.set(.12+wind*.24, -.16*wave + channel*.45, .081*wave + wind*.44 - cast*.24);
    panels.forEach((panel,i) => {
      panel.rotation.x = .05 + Math.sin(time*3.1+i*.61)*(.112+moving*.16) - moving*.14 - wind*.17 + release*.29;
      panel.rotation.z = Math.sin(time*2.5-i*.83)*(.06+wind*.12) + release*.26*(i-3)/4;
    });
    for (const { group, side } of streamers) {
      group.rotation.set(-.17 - moving*.28 + Math.sin(time*3.4 + side*.8)*.15 - release*.21, side*(.063+.18*wind), Math.sin(time*3.7+side*.88)*.18 + release*.21*side);
    }
    feet.forEach((ankle,i) => { ankle.rotation.x = pulse*moving*(i===0?.29:-.29) + (dead?.26:0); });
    for (const { shoulder, elbow, side } of arms) {
      const weaponHand = side === 1;
      shoulder.rotation.set(
        -.24 - (weaponHand ? (cross?.94:1.31) : .56)*wind - (weaponHand ? (cross?1.03:1.57) : .71)*release + side*pulse*moving*.25,
        side*(-.08+(weaponHand?.62:.28)*wind) - (weaponHand&&cross ? release*.95 : 0),
        side*(.16+.37*wind+.19*release),
      );
      elbow.rotation.x = -.22 - wind*.48 - (weaponHand ? -.13 : .28)*release;
    }
    oar.rotation.set(.56 - wind*.91 + release*.35, .16 + wind*.39, -.57 + wind*.28 + release*(cross?.91:.11));
    offHand.rotation.set(wave*.11 + channel*.33, time*.58 + wind*.49, .13*wave);
    offHand.scale.setScalar(.79 + wind*.45 + channel*.78);
    sheen.color.copy(foamTint).lerp(whiteFlash, hit*.54).multiplyScalar(1 + wind*.49 + release*.63);
    dusk.color.copy(duskTint).multiplyScalar(1 + wave*.10 + wind*.34);
  };
}

export function buildSaltKeeper(object, kit) {
  const { pivot, model, sections, sphere, stone, beveledStone, thread, cloth, painted, ease } = kit;
  const body = pivot(object);
  const reed = painted('#967640');
  const flax = painted('#d2b478');
  const rope = painted('#795239');
  const hide = painted('#57474b');
  const linen = painted('#647369');
  const skin = painted('#c28e6d');
  const hair = painted('#6d6557');
  const bristle = painted('#cbc6af');
  const salt = painted('#cedecc');
  const black = painted('#27292a');
  for (const side of [-1,1]) {
    model(body, beveledStone, hide, side*.145, .087, .06, .111, .087, .156);
  }
  model(body, sections([
    [.125,0,.008,.325,.213],[.45,0,.011,.30,.212],[.85,0,.025,.239,.182],[1.17,0,.026,.25,.19],[1.46,0,0,.201,.139],
  ], 12, .075), linen, 0,0,0);
  model(body, sections([
    [.82,0,0,.365,.243],[.989,0,-.013,.35,.229],[1.215,0,-.009,.302,.197],[1.375,0,-.006,.265,.176],[1.484,0,-.023,.171,.132],
  ], 16,.17), reed, 0,0,0);
  for (let i=0;i<12;i++) {
    const a = i / 12 * Math.PI * 2;
    const x = Math.cos(a);
    const z = Math.sin(a);
    const fray = .055*Math.sin(i*2.27);
    thread(body, [[x*.199,1.447,z*.143],[x*.276,1.28,z*.181],[x*.307,1.165,z*.218],[x*.344,.989+fray,z*.24],[x*.368,.825+fray,z*.25]], .014, i%3?flax:rope, 8);
  }
  thread(body, [[.218,1.405,.011],[.17,1.239,.173],[.078,1.138,.224],[-.036,1.143,.238]], .026, rope);
  model(body, stone, reed, -.057,1.138,.238, .049,.052,.035,0,.53);

  const head = pivot(body, 0, 1.484, .008);
  model(head, sphere, skin, 0,.133,.052, .138,.166,.135);
  model(head, sphere, hair, 0,.196,-.011, .147,.136,.135);
  for (const side of [-1,1]) {
    model(head, sphere, skin, side*.118,.128,.049, .043,.066,.03);
    model(head, sphere, black, side*.057,.151,.177, .025,.013,.012, 0,0,side*.15);
    model(head, stone, bristle, side*.035,.047,.156, .044,.052,.037, .1,.14,side*.17);
  }
  model(head, beveledStone, skin, -.005,.114,.18, .041,.038,.024);
  model(head, beveledStone, bristle, 0,.032,.135, .063,.111,.042, -.35,0,.23);
  const hat = pivot(head, 0,.279,.013);
  hat.rotation.set(-.24,.14,-.12);
  model(hat, sections([
    [-.016,0,.008,.416,.338],[.021,0,.00,.398,.321],[.065,0,-.009,.328,.274],[.146,0,-.021,.207,.175],[.194,0,-.022,.074,.077],
  ], 20, .024), flax, 0,0,0);
  model(hat, sections([[.064,0,-.009,.329,.274],[.098,0,-.013,.282,.233]], 20,.02), rope, 0,0,0);
  for (let i=0;i<16;i++) {
    const a = i * Math.PI / 8;
    const x = Math.cos(a);
    const z = Math.sin(a);
    thread(hat, [[.102*x,.173,.082*z-.022],[.22*x,.145,.184*z-.021],[.332*x,.064,.277*z-.01],[.398*x,.022,.321*z]], .0078, i%3?reed:hide, 6);
  }
  thread(hat, [[-.33,.014,.189],[-.16,.013,.293],[.019,.015,.328],[.23,.013,.249],[.35,.02,.155]], .018, rope, 11);

  const basket = pivot(body, -.314,.869,-.185);
  basket.rotation.set(-.22,.28,-.21);
  model(basket, sections([
    [-.376,0,0,.163,.146],[-.306,0,0,.227,.190],[-.051,0,0,.236,.204],[.004,0,0,.258,.207],
  ], 12,.062), reed, 0,0,0);
  for (let i=0;i<5;i++) {
    const y= -.348 + .087*i;
    const r = .215 + i*.008;
    model(basket, sections([[y,0,0,r,.186+i*.006],[y+.02,0,0,r+.004,.187+i*.006]], 14,.029), i%2?rope:flax, 0,0,0);
  }
  for (let i=0;i<11;i++) {
    const a = i * Math.PI * 2/11;
    thread(basket, [[Math.cos(a)*.184,-.348,Math.sin(a)*.164],[Math.cos(a+.05)*.231,-.212,Math.sin(a+.05)*.20],[Math.cos(a)*.252,-.012,Math.sin(a)*.213]], .009, rope, 5);
  }
  model(basket, beveledStone, salt, -.036,.006,.012,.179,.056,.148, .1,0,.1);
  model(basket, sphere, flax, .08,.02,-.061,.103,.116,.09, -.14,0,-.3);
  model(basket, stone, salt, -.147,.03,-.049,.056,.106,.045,0,.17,-.25);
  thread(body, [[-.226,1.355,-.09],[-.363,1.197,-.192],[-.362,1.014,-.274],[-.306,.874,-.303]], .026, rope);
  const rag = pivot(body, .19,1.094,-.118);
  cloth(rag, [[-.05,.014,0],[.071,.018,-.01],[-.078,-.16,-.127],[.032,-.164,-.145],[-.091,-.38,-.216],[.008,-.329,-.22]], linen);
  thread(rag, [[-.05,.016,.012],[-.075,-.173,-.116],[-.092,-.38,-.211]], .013, flax);

  const arm = pivot(body, .251,1.298,.03);
  model(arm, sections([[-.343,.06,.087,.103,.094],[-.221,.018,.038,.128,.119],[-.011,0,.02,.123,.102]], 8,.121), linen, 0,0,0);
  model(arm, sphere, skin, .048,-.367,.095,.07,.069,.055,0,0,.27);
  const pole = pivot(arm, .043,-.389,.14);
  thread(pole, [[.096,-.94,.047],[.034,-.54,.063],[-.019,-.107,.02],[-.03,.22,.01],[.063,.366,.013]], .027, rope, 13);
  thread(pole, [[.058,.075,.011],[.106,-.061,.044],[.052,-.184,.066]], .016, flax, 9);
  const greeting = pivot(body,-.259,1.26,.052);
  model(greeting, sections([[-.342,-.04,.084,.087,.089],[-.219,-.027,.044,.106,.100],[-.015,0,.028,.121,.11]], 9,.065), linen, 0,0,0);
  model(greeting, sphere, skin, -.049,-.371,.08,.066,.074,.058,0,0,-.15);

  return (dt, time, near) => {
    const lean = .022 * Math.sin(time * 2.1);
    body.rotation.x = .035 + lean;
    body.position.y = .013 * Math.sin(time * 2.8);
    head.rotation.y = ease(head.rotation.y, near ? .045 : -.22 + Math.sin(time*.74)*.25, dt, 4.5);
    head.rotation.x = ease(head.rotation.x, near ? .14 + Math.sin(time*2.4)*.075 : .02 + lean, dt, 7.5);
    arm.rotation.x = -.23 + .08*Math.sin(time*1.2);
    arm.rotation.z = .19;
    pole.rotation.x = .20-.09*Math.sin(time*1.2);
    greeting.rotation.x = ease(greeting.rotation.x, near ? -.73-.14*Math.sin(time*3.5) : -.26, dt, 6.5);
    greeting.rotation.z = -.23 - .026*Math.sin(time*1.8);
    basket.rotation.z = -.22 + lean*1.2;
    rag.rotation.y = .19*Math.sin(time*2.4);
    rag.rotation.x = -.22 + .12*Math.sin(time*3.3);
  };
}
