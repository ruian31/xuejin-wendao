import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2;
const { lerp, smoothstep } = THREE.MathUtils;

export function tideGroundHeight(x, z, base) {
  const north = -z;
  if (north <= 62) return base;
  const shore = smoothstep(north, 62, 71);
  const landWaves = Math.cos(z * .48 + x * .21) * .069 + Math.sin(x * .87 - z * .54) * .051;
  const width = 10.8 + Math.sin(z * .24) * .98 + Math.cos(z * .37) * .34;
  const outerSea = smoothstep(Math.abs(x), width - 1.05, width + 3.25) * 2.45;
  const headSea = smoothstep(north, 108.0, 113.7) * 2.5;
  const plateau = .61 + landWaves - Math.max(outerSea, headSea);
  const span = smoothstep(north, 77.6, 79) * (1 - smoothstep(north, 85, 87.7));
  const west = 1 - smoothstep(Math.abs(x + 7), 2.55, 3.45);
  const east = 1 - smoothstep(Math.abs(x - 7), 2.55, 3.66);
  const channel = -1.7 + landWaves * 1.3;
  const stone = lerp(channel, .045 + landWaves * .53, west);
  const ridge = lerp(stone, .69 + landWaves * .79 + Math.cos(z * .32) * .082, east);
  return lerp(base, lerp(plateau, ridge, span), shore);
}

function createSeawater(root) {
  const geometry = new THREE.PlaneGeometry(83, 65, 1, 1);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, 0, -98);
  const samples = { value: 0 };
  const low = { value: 0 };
  const gust = { value: 0 };
  const bloodTide = { value: 0 };
  const material = new THREE.ShaderMaterial({
    uniforms: { samples, low, gust, bloodTide },
    vertexShader: `varying vec2 coast; void main(){coast=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader: `
      uniform float samples,low,gust,bloodTide;
      varying vec2 coast;
      float h(vec2 a){a=fract(a*vec2(.1031,.11369));a+=dot(a,a.yx+14.797);return fract((a.x+a.y)*a.y);}
      float n(vec2 x){vec2 p=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);return mix(mix(h(p),h(p+vec2(1,0)),f.x),mix(h(p+vec2(0,1)),h(p+1.0),f.x),f.y);}
      void main(){
        vec2 p=coast;
        float nNear=-p.y;
        float nearEdge=-72.7+smoothstep(7.5,18.6,abs(p.x))*5.4+sin(p.x*.32)*.5;
        if(p.y>nearEdge) discard;
        float width=10.8+sin(p.y*.24)*.98+cos(p.y*.37)*.34;
        float margin=smoothstep(width-1.05,width+3.25,abs(p.x))*2.45;
        float boundary=smoothstep(108.0,113.7,nNear)*2.5;
        float shelf=.61 + cos(p.y*.48+p.x*.21)*.069 + sin(p.x*.87-p.y*.54)*.051 - max(margin,boundary);
        float split = smoothstep(77.6,79.0,nNear)*(1.0-smoothstep(85.0,87.7,nNear));
        float west=1.0-smoothstep(2.55,3.45,abs(p.x+7.0));
        float east=1.0-smoothstep(2.55,3.66,abs(p.x-7.0));
        float floorHeight=mix(shelf,mix(mix(-1.7,.05,west),.68,east),split);
        float seaHeight=mix(.31,-.32,low);
        float depth=seaHeight-floorHeight;
        float channel=split*(1.0-smoothstep(1.0,4.2,abs(p.x)));
        float swell=smoothstep(87.0,97.0,nNear)*bloodTide;
        vec2 travel=vec2(p.x*.48 - samples*(.36+gust*.04),p.y*1.22 + sin(p.x*.19)*.82+cos(samples*.43)*.12);
        travel.y+=samples*swell*1.9;
        float broad = n(travel*.48)*.59+n(travel*1.12+4.1)*.41;
        float sheet = n(vec2(p.x*.91-samples*.52,p.y*3.28+sin(travel.x*.64)*1.39))* .77+n(travel*4.3)*.23;
        float grains =n(vec2(p.x*7.75 + samples*1.12, p.y*16.2));
        float ripple = sin(p.y*9.5+p.x*1.52+sheet*2.7+samples*(1.7+gust*.15))*.48+.52;
        float flash = pow(ripple,10.0)*smoothstep(.36,.79,sheet)*(.38+grains*.61);
        float eddy=sin(length(vec2((p.x+1.2)*.9,(p.y+82.0)*1.7))*4.0 + samples*3.1 + broad*3.4);
        float shallow=exp(-max(.0,depth)*1.03);
        float bank = exp(-pow(depth*7.3,2.0));
        float foam = smoothstep(.60,.86, sheet+.13*grains+.11*max(0.0,eddy)*channel);
        vec3 navy=vec3(.031,.107,.137);
        vec3 teal=vec3(.090,.357,.353);
        vec3 color=mix(navy,teal,broad*.53+shallow*.28+channel*.07);
        color += vec3(.167,.330,.314)*(flash*.59 + bank*(foam*.36+.13) + channel*pow(max(0.0,eddy),4.0)*sheet*.09);
        float offshore=smoothstep(11.0,32.0,abs(p.x));
        color=mix(color,vec3(.07,.14,.18),offshore*.59);
        float wash = pow(max(0.0, sin(p.y*2.9+samples*5.7+broad*2.3)),6.0);
        color=mix(color, vec3(.26,.063,.12) + vec3(.45,.15,.19)*wash, swell*.79);
        gl_FragColor=vec4(color,1.0);
      }
    `,
  });
  const water = new THREE.Mesh(geometry, material);
  water.name = '潮生观外的活水与潮汐反光';
  water.position.y = .31;
  root.add(water);
  return (time, easedLow, wind, secondForm) => {
    samples.value = time;
    low.value = easedLow;
    gust.value = wind;
    bloodTide.value = secondForm;
    water.position.y = lerp(.31, -.32, easedLow);
  };
}

function createBloodMoon(root, kit) {
  const texture = kit.textureFromCanvas(256, (ctx, size) => {
    const c = size * .5;
    const halo = ctx.createRadialGradient(c, c, c * .39, c, c, c);
    halo.addColorStop(0, '#f58753');
    halo.addColorStop(.45, '#d74b62ac');
    halo.addColorStop(1, '#7f254400');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, size, size);
    const radius = c * .51;
    const disc = ctx.createRadialGradient(c * .89, c * .74, 2, c, c, radius);
    disc.addColorStop(0, '#ffebba');
    disc.addColorStop(.64, '#ff9d79');
    disc.addColorStop(1, '#b73857');
    ctx.beginPath();
    ctx.arc(c, c, radius, 0, TAU);
    ctx.fillStyle = disc;
    ctx.fill();
    ctx.clip();
    for (let i = 0; i < 33; i++) {
      ctx.fillStyle = i % 2 ? '#a43c5b2d' : '#ffe6aa38';
      ctx.beginPath();
      ctx.ellipse(c + Math.sin(i * 2.8) * radius, c + Math.cos(i * 4.9) * radius, 8 + i % 8, 2 + i % 5, .22, 0, TAU);
      ctx.fill();
    }
  });
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({map:texture,depthWrite:false,transparent:true,toneMapped:false,opacity:0}));
  moon.position.set(-1.7, 6.9, -116.5);
  moon.scale.set(11.6, 11.6, 1);
  moon.visible = false;
  root.add(moon);
  return (amount) => {
    moon.visible = amount > .018;
    moon.material.opacity = amount * .89;
  };
}

function addSeaCliffs(root, height, obstacles, kit) {
  const { createBatches, makeRock, createRandom } = kit;
  const batch = createBatches(root);
  const random = createRandom(41977);
  const palette = [0x192e3a, 0x537174, 0xa4beb9].map((color) => new THREE.Color(color));
  const geometry = Array.from({ length: 5 }, (_, i) => makeRock(createRandom(3721 + i * 171), palette, .67));
  const stone = new THREE.MeshStandardMaterial({ roughness: .87, vertexColors: true });
  stone.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying vec3 tideStrata;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntideStrata=position;');
    shader.fragmentShader = `
      varying vec3 tideStrata;
      float tideHash(vec3 p){p=fract(p*vec3(.13,.171,.125));p+=dot(p,p.yzx+22.71);return fract((p.x+p.y)*p.z);}
      float tideNoise(vec3 p){vec3 g=floor(p),v=fract(p);v=v*v*(3.0-2.0*v);
        float a=mix(tideHash(g),tideHash(g+vec3(1,0,0)),v.x);
        float b=mix(tideHash(g+vec3(0,1,0)),tideHash(g+vec3(1,1,0)),v.x);
        float c=mix(tideHash(g+vec3(0,0,1)),tideHash(g+vec3(1,0,1)),v.x);
        float d=mix(tideHash(g+vec3(0,1,1)),tideHash(g+vec3(1,1,1)),v.x);
        return mix(mix(a,b,v.y),mix(c,d,v.y),v.z);}
    ` + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      float planes=tideNoise(tideStrata*vec3(4.1,11.3,4.2));
      float grain=tideNoise(tideStrata*18.5);
      float strata=pow(.5+.5*sin(tideStrata.y*30.0+tideStrata.x*7.0+planes*4.1),9.0);
      diffuseColor.rgb *= .67+planes*.39+grain*.18-strata*.13;
    `);
  };
  stone.customProgramCacheKey = () => 'tide-stratified-shale-v1';
  const cliffs = [
    [-12.5,-68.8,4.7,6.3,4.5],[-13.2,-73.2,4.8,4.1,4.7],[-13.2,-78.9,3.3,3.9,4.1],
    [-13.2,-85.8,4.1,4.2,3.9],[-13.8,-92.8,4.8,5.0,4.7],[-13.4,-99.1,4.5,4.4,4.8],
    [13.6,-69.7,4.7,6.4,4.7],[14.5,-74.7,5.0,4.7,4.9],[13.1,-84.6,3.4,5.2,4.8],
    [13.8,-90.4,4.4,4.4,3.5],[14.3,-97.4,4.4,5.7,4.7],[12.8,-105.2,4.8,6.1,4.5],
    [-11.2,-106.5,4.9,6.3,4.9],[-5.8,-111.5,4.5,6.5,5.4],[4.2,-113.4,4.9,7.4,6.1],
    [-21.2,-72.0,8.3,8.9,7.2],[-19.4,-87.1,6.3,7.9,6.3],[-22.2,-101.2,7.4,11.0,5.9],
    [21.2,-79.5,7.3,7.9,6.9],[21.5,-100.6,5.9,10.1,6.7],[19.2,-116,7.5,8.9,6.4],
  ];
  for (let i = 0; i < cliffs.length; i++) {
    const [x,z,w,h,d] = cliffs[i];
    batch.queue(geometry[i % 5],stone,[x,height(x,z)+h*.072,z],[w,h,d],[.13,random()*TAU,(random()-.5)*.45],null,true);
    if (Math.abs(x) < 15 && z > -106) obstacles.push({x,z,r:Math.min(w,d)*.61});
    for (let j = 0; j < 5; j++) {
      const a = random() * TAU;
      const r = Math.min(w,d)*(.68+random()*.57);
      const px=x+Math.cos(a)*r;
      const pz=z+Math.sin(a)*r;
      if (Math.abs(px)<10.3 && pz>-106) continue;
      const scale=.18+random()*.66;
      batch.queue(geometry[(i+j)%5],stone,[px,height(px,pz)+scale*.063,pz],[scale,scale*.87,scale*.69],[.15,random()*TAU,.12],null,true);
    }
  }
  for (const [x,z,w,h,d] of [[-.6,-81.3,1.6,.65,1.3],[1.84,-83.9,1.62,.87,1.68],[-2.7,-83.2,1.5,.47,1.9],[2.20,-80.23,1.24,.71,1.3]]) {
    batch.queue(geometry[2],stone,[x,-.59,z],[w,h,d],[.04,random()*TAU,.13],null,true);
  }
  batch.flush();
}

function plateGeometry() {
  const p = [new THREE.Vector2(-.57,-.39),new THREE.Vector2(.26,-.48),new THREE.Vector2(.53,-.28),new THREE.Vector2(.60,.14),new THREE.Vector2(.28,.44),new THREE.Vector2(-.45,.49),new THREE.Vector2(-.58,.23)];
  const slab = new THREE.ExtrudeGeometry(new THREE.Shape(p), { depth: .23, bevelEnabled: true, bevelThickness: .021, bevelSize: .027, bevelSegments: 1 });
  slab.rotateX(-Math.PI / 2);
  slab.translate(0,-.22,0);
  return slab;
}

function buildCauseways(root, height, obstacles, kit) {
  const batch=kit.createBatches(root);
  const random=kit.createRandom(41021);
  const colors=[0x4a605d,0x547470,0x577270,0x6c8c82,0x4c636a,0x6c787a];
  const tiles=colors.map(() => plateGeometry());
  const materials=colors.map((color)=>new THREE.MeshStandardMaterial({color, roughness:.92}));
  const columnGeo=new THREE.CylinderGeometry(.147,.241,1,8);
  const stone=new THREE.MeshStandardMaterial({color:0x6d8785,roughness:.94});
  const capGeo=new THREE.CylinderGeometry(.235,.18,.21,8);
  const metal=new THREE.MeshStandardMaterial({color:0x6e614d,roughness:.66,metalness:.19});
  const bar=new THREE.BoxGeometry(1,1,1);
  const wood=new THREE.MeshStandardMaterial({color:0x634e3b,roughness:.9});
  const pillarGlow=kit.textureFromCanvas(128,(ctx,s)=>{
    const g=ctx.createRadialGradient(s/2,s/2,0,s/2,s/2,s*.49);
    g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.45,'rgba(255,255,255,.27)');g.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=g;ctx.fillRect(0,0,s,s);
  });
  const postBloom=[];
  for (const side of [-1,1]) {
    for (let row=0;row<11;row++) {
      const z=-85.65+row*.715;
      for(let col=-2;col<=2;col++) {
        const x=side*(7+col*.754)+(random()-.5)*.176;
        const kind=(side<0?0:3)+Math.floor(random()*3);
        const y=height(x,z);
        batch.queue(tiles[kind],materials[kind],[x,y+.046,z],[.72+random()*.15,.71,.72+random()*.17],[0,(random()-.5)*.59,0],null,true);
      }
    }
    for (const za of [-85.35,-83.5,-81.75,-79.7]) {
      for (const col of [-1,1]) {
        const x=side*7+col*2.58;
        const y=height(side*7+col*2.28,za);
        const columnY = side<0 ? y+.16 : y+.30;
        batch.queue(columnGeo,stone,[x,columnY,za],[1,side<0?.59:1.0,1],[0,.13,0],null,true);
        batch.queue(capGeo,metal,[x,columnY+(side<0?.36:.51),za],[1,1,1],[0,.13,0],null,true);
        obstacles.push({x:x+col*.27,z:za,r:.22});
        if (side===1 && (za===-85.35||za===-79.7)) {
          const lamp = kit.spiritGlow(root,pillarGlow,x,columnY+.83,za,1.5,0x8bdac5,.33);
          postBloom.push(lamp);
        }
      }
    }
    if (side===1) {
      for(const off of [-2.58,2.58]) {
        for(const z of [-84.42,-82.62,-80.73]) {
          const x=7+off;
          batch.queue(bar,wood,[x,height(7,z)+.39,z],[.105,.138,1.78],[0,.023,.14],null,true);
        }
      }
    }
  }
  // Short stone fans communicate the split and the reunion before the temple doors.
  for (const [anchor, step] of [[-74.9,-1],[-88.9,1]]) {
    for (const side of [-1,1]) {
      for (let i=0;i<12;i++) {
        const z=anchor+(i*.29)*step;
        const x=side*(1.05+i*.49)+(random()-.5)*.29;
        const y=height(x,z);
        const j=(i+2)%6;
        batch.queue(tiles[j],materials[j],[x,y+.039,z],[.61+random()*.22,.49,.64+random()*.19],[0,random()*TAU,0],null,true);
      }
    }
  }
  batch.flush();
  return postBloom;
}

function shorelineGroundGlow(root, kit, map, x, z, height, size, color, strength) {
  const surface=kit.groundGlow(root,map,x,z,size,color,strength);
  surface.position.y=height(x,z)+.058;
  return surface;
}

function inscription(root, kit, text, x, y, z, width, height, ink='#e2c5a1') {
  const texture=kit.textureFromCanvas(256,(ctx,s)=>{
    ctx.fillStyle='#362c2b';ctx.fillRect(0,0,s,s);
    ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.strokeRect(11,27,s-22,s-54);
    ctx.strokeRect(16,34,s-32,s-68);
    ctx.fillStyle=ink;ctx.font=`${text.length>3?53:62}px serif`;
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,s/2,s/2);
  });
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map:texture,color:0xd0cfcb}));
  mesh.position.set(x,y,z);
  root.add(mesh);
  return mesh;
}

function buildLookout(root, height, obstacles, sparkle, kit) {
  const { addStone }=kit;
  const clay=new THREE.MeshStandardMaterial({color:0x354e55,roughness:.91});
  const whiteStone=new THREE.MeshStandardMaterial({color:0x9ba69b,roughness:.93});
  const drift=new THREE.MeshStandardMaterial({color:0x5d534b,roughness:.93});
  const copper=new THREE.MeshStandardMaterial({color:0x886849,roughness:.68,metalness:.23});
  const fire=new THREE.MeshBasicMaterial({color:0xa4d1bc,toneMapped:false});
  const oct=new THREE.CylinderGeometry(.88,1.06,.27,8);
  const bowl=new THREE.CylinderGeometry(.39,.25,.29,7);
  const box=new THREE.BoxGeometry(1,1,1);
  const random=kit.createRandom(687);
  const road=kit.createBatches(root);
  const colors=[clay,whiteStone,drift];
  const plates=colors.map(()=>plateGeometry());
  for(let j=0;j<31;j++) {
    const z=-64-j*.382;
    if(Math.abs(z+69)<1.8||Math.abs(z+65)<.87) continue;
    const x=Math.sin(j*.37)*.27+(random()-.5)*1.63;
    const material=j%3;
    road.queue(plates[material],colors[material],[x,height(x,z)+.038,z],[.85+random()*.24,.52,.69+random()*.41],[0,random()*TAU,.03],null,false);
  }
  road.flush();
  const yy=height(0,-65);
  addStone(root,oct,clay,0,yy-.045,-65,[1.04,.58,1.12],[0,.14,0],false);
  addStone(root,new THREE.TorusGeometry(.77,.015,4,44),copper,0,yy+.051,-65,[1,1,1],[Math.PI/2,0,0],false);
  shorelineGroundGlow(root,kit,sparkle,0,-65,height,1.86,0x468b80,.16);
  const y=height(0,-69);
  addStone(root,oct,clay,0,y-.023,-69,[1.49,.57,1.52],[0,.48,0],false);
  addStone(root,new THREE.TorusGeometry(1.03,.028,6,48),copper,0,y+.063,-69,[1,1,1],[Math.PI/2,0,0],false);
  addStone(root,new THREE.TorusGeometry(.65,.013,4,36),whiteStone,0,y+.067,-69,[1,1,1],[Math.PI/2,0,0],false);
  for (const side of [-1,1]) {
    const x=2.16*side;
    const z=side<0?-69.54:-69.20;
    const y=height(x,z);
    addStone(root,oct,clay,x,y+.05,z,[.69,1,.64]);
    addStone(root,box,clay,x,y+.43,z,[.32,.89,.41],[0,.25,-side*.041]);
    addStone(root,bowl,copper,x,y+.96,z,[1,1,1]);
    addStone(root,new THREE.OctahedronGeometry(.088,0),fire,x,y+1.15,z,[1,1.7,1],[0,.31,0],false);
    kit.spiritGlow(root,sparkle,x,y+1.17,z,1.89,0x84c6ad,.36);
    shorelineGroundGlow(root,kit,sparkle,x,z,height,1.1,0x73b898,.22);
    obstacles.push({x,z,r:.36});
  }

  const letter=new THREE.Group();
  const lx=-8, lz=-72, ly=height(lx,lz);
  letter.position.set(lx,ly,lz);
  letter.name='古栈礁旁的漂书匣';
  root.add(letter);
  addStone(letter,oct,clay,0,-.034,0,[.71,.51,.61],[0,.17,0]);
  addStone(letter,box,drift,0,.17,0,[.66,.32,.43],[0,.16,-.041]);
  addStone(letter,box,copper,0,.36,-.034,[.68,.072,.45],[.24,.18,-.046]);
  addStone(letter,box,whiteStone,-.039,.38,.081,[.29,.017,.25],[.11,-.15,.041],false);
  addStone(letter,box,fire,.044,.40,.097,[.102,.028,.081],[.11,-.31,.041],false);
  const hint=kit.spiritGlow(root,sparkle,lx,ly+.46,lz+.08,2.33,0xe1bd82,.34);
  const pad=shorelineGroundGlow(root,kit,sparkle,lx,lz,height,1.37,0xb58955,.20);
  obstacles.push({x:lx,z:lz,r:.31});
  return (time,taken)=>{
    hint.material.opacity=taken?.05:.28+Math.sin(time*2.27)*.061;
    pad.material.opacity=taken?.028:.18+Math.sin(time*1.33)*.022;
  };
}

function buildSluice(root,height,obstacles,glow,kit) {
  const station=new THREE.Group();
  const x=-7,z=-76;
  const y=height(x,z);
  station.name='西潮道绞盘';
  station.position.set(x,y,z);
  station.rotation.y=.08;
  root.add(station);
  const {addStone}=kit;
  const iron=new THREE.MeshStandardMaterial({color:0x314451,roughness:.83,metalness:.10});
  const jade=new THREE.MeshStandardMaterial({color:0x538376,roughness:.71});
  const copper=new THREE.MeshStandardMaterial({color:0x8f7053,roughness:.63,metalness:.24});
  const light=new THREE.MeshBasicMaterial({color:0x87d6bc,toneMapped:false});
  const stone=new THREE.MeshStandardMaterial({color:0x536a66,roughness:.94});
  const stand=new THREE.CylinderGeometry(.64,.82,.35,8);
  const bar=new THREE.BoxGeometry(1,1,1);
  addStone(station,stand,iron,0,.01,0,[1.71,1.0,1.39],[0,.32,0]);
  addStone(station,stand,stone,0,.197,0,[1.41,.19,1.2],[0,.32,0]);
  for(const side of [-1,1]) {
    addStone(station,bar,iron,side*.84,.62,-.1,[.22,1.04,.38],[0,0,side*.091]);
    addStone(station,bar,copper,side*.88,.264,-.045,[.38,.106,.62]);
  }
  const pivot=new THREE.Group();
  station.add(pivot);
  pivot.position.set(0,.94,.07);
  addStone(pivot,new THREE.TorusGeometry(.69,.065,7,46),copper,0,0,0,[1,1,1]);
  addStone(pivot,new THREE.TorusGeometry(.53,.026,5,42),jade,0,0,.027,[1,1,1]);
  for(let i=0;i<8;i++) {
    const a=i*TAU/8;
    addStone(pivot,bar,iron,Math.cos(a)*.34,Math.sin(a)*.34,0,[.61,.062,.093],[0,0,a]);
    addStone(pivot,bar,jade,Math.cos(a)*.73,Math.sin(a)*.73,-.02,[.16,.094,.12],[0,0,a]);
  }
  addStone(pivot,new THREE.CylinderGeometry(.14,.17,.18,8),copper,0,0,.078,[1,1,1],[Math.PI/2,0,0]);
  addStone(pivot,new THREE.OctahedronGeometry(.09,0),light,0,0,.19,[1,1,1],[0,.42,0],false);
  inscription(station,kit,'西涧控水',0,.262,.986,.87,.23,'#a5dbbd');
  mergeStaticGroup(station);
  mergeStaticGroup(pivot);
  const gleam=kit.spiritGlow(root,glow,x,y+.96,z+.32,3.24,0x72bca9,.31);
  const carpet=shorelineGroundGlow(root,kit,glow,x,z,height,2.45,0x519b87,.14);
  obstacles.push({x,z,r:.82});
  return (time,water,selected)=>{
    pivot.rotation.z=-water*TAU*.63;
    gleam.material.opacity=.28+water*.19+(selected?.075:0)+Math.sin(time*2.46)*.046;
    carpet.material.opacity=.13+water*.14+(selected?.045:0);
  };
}

function clothPlane(width, height) {
  return new THREE.PlaneGeometry(width,height,20,7);
}

function buildWindcloth(root, width, height, color, x, y, z, angle, seed) {
  const uniforms={time:{value:0},gust:{value:0},seed:{value:seed},tint:{value:new THREE.Color(color)}};
  const mesh=new THREE.Mesh(clothPlane(width,height),new THREE.ShaderMaterial({
    uniforms,side:THREE.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float time,gust,seed;
      varying vec2 v;
      varying float w;
      void main(){
        v=uv;
        vec3 p=position;
        float freeSide=pow(uv.x,1.7);
        float wave=sin(uv.x*13.0-seed-time*(2.9+gust)*.87+uv.y*2.1);
        p.y += wave*freeSide*(.081+gust*.073);
        p.z += sin(uv.x*8.5-time*(2.17+gust*.72)+seed)*freeSide*(.11+gust*.094);
        w=wave;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);
      }
    `,
    fragmentShader:`
      uniform vec3 tint;
      varying vec2 v;
      varying float w;
      void main(){
        float hem=min(v.y,1.0-v.y);
        float end=(1.0-smoothstep(.76,1.0,v.x))*smoothstep(0.0,.031,hem);
        float mark=step(.68,abs(sin(v.x*42.0)))*step(.30,v.y)*step(v.y,.76)*.17;
        float thread=abs(sin(v.y*50.0+v.x*4.0))*.07;
        vec3 p=tint*(.72+w*.17+mark+thread)+vec3(.045,.058,.048);
        gl_FragColor=vec4(p,end*.93);
      }
    `,
  }));
  mesh.position.set(x,y,z);
  mesh.rotation.y=angle;
  mesh.renderOrder=3;
  root.add(mesh);
  return uniforms;
}

function buildWindBell(root,height,obstacles,glow,kit) {
  const bell=new THREE.Group();
  const x=7,z=-77,y=height(x,z);
  bell.position.set(x,y,z);
  bell.name='东栈守风铜铃';
  root.add(bell);
  const {addStone}=kit;
  const rock=new THREE.MeshStandardMaterial({color:0x607e7c,roughness:.90});
  const lacquer=new THREE.MeshStandardMaterial({color:0x5e4843,roughness:.84});
  const copper=new THREE.MeshStandardMaterial({color:0x977956,roughness:.65,metalness:.28});
  const edge=new THREE.MeshStandardMaterial({color:0xb3a688,roughness:.81,metalness:.13});
  const iron=new THREE.MeshStandardMaterial({color:0x3b5559,roughness:.88});
  const ember=new THREE.MeshBasicMaterial({color:0x9ae9d8,toneMapped:false});
  const box=new THREE.BoxGeometry(1,1,1);
  const oct=new THREE.CylinderGeometry(.69,.95,.29,8);
  addStone(bell,oct,rock,0,.041,0,[1.33,1,1.18],[0,.20,0]);
  for(const side of [-1,1]) {
    addStone(bell,oct,iron,side*.64,.14,0,[.46,.59,.46]);
    addStone(bell,box,lacquer,side*.63,1.02,0,[.15,1.73,.17],[0,.07,side*.048]);
    addStone(bell,box,copper,side*.78,1.91,-.015,[.28,.16,.24],[0,.14,-side*.039]);
  }
  addStone(bell,box,lacquer,0,1.89,0,[1.77,.18,.24]);
  addStone(bell,box,edge,0,2.00,0,[1.95,.097,.31]);
  addStone(bell,box,copper,0,1.83,.04,[.09,.213,.09]);
  const bracket=new THREE.Group();
  bracket.position.set(0,1.74,.055);
  bell.add(bracket);
  const shell=[new THREE.Vector2(.03,0),new THREE.Vector2(.13,-.085),new THREE.Vector2(.19,-.26),new THREE.Vector2(.22,-.39),new THREE.Vector2(.325,-.48),new THREE.Vector2(.302,-.52),new THREE.Vector2(.232,-.49),new THREE.Vector2(.13,-.28),new THREE.Vector2(.07,-.13)];
  addStone(bracket,new THREE.LatheGeometry(shell,15),copper,0,0,0,[1,1,1]);
  addStone(bracket,new THREE.TorusGeometry(.293,.027,6,24),edge,0,-.485,0,[1,1,1],[Math.PI/2,0,0]);
  addStone(bracket,box,iron,0,-.46,0,[.028,.38,.028]);
  addStone(bracket,new THREE.OctahedronGeometry(.089,0),ember,0,-.655,.01,[1,1.5,1],[0,.34,0],false);
  inscription(bell,kit,'东栈守风',0,.285,.79,.73,.224,'#cbdbc6');
  mergeStaticGroup(bell);
  const halo=kit.spiritGlow(root,glow,x,y+1.23,z+.32,2.95,0x87c9bc,.37);
  const cloth=[
    buildWindcloth(root,2.18,.33,0x46a195,7.84,y+1.91,z,.08,.7),
    buildWindcloth(root,1.63,.29,0x9d7756,8.64,height(8.64,-80.0)+1.27,-80.0,-.19,1.3),
    buildWindcloth(root,1.75,.32,0x3f8c87,4.96,height(4.96,-84.30)+1.18,-84.30,.109,3.5),
  ];
  obstacles.push({x,z,r:.68});
  return (time,wind,chosen)=>{
    bracket.rotation.z=Math.sin(time*2.15)*(wind*.11+.078);
    bracket.rotation.x=Math.sin(time*1.69+.77)*(wind*.087+.035);
    halo.material.opacity=.29+(chosen?.18:0)+Math.sin(time*5)*.047;
    for(const sheet of cloth) {
      sheet.time.value=time;
      sheet.gust.value=wind;
    }
  };
}

function mergeStaticGroup(group) {
  const geometries=new Map();
  for(const part of group.children.slice()) {
    if(!part.isMesh || part.material.map) continue;
    const key=part.material;
    if(!geometries.has(key)) geometries.set(key,[]);
    geometries.get(key).push(part);
  }
  for(const [material,parts] of geometries) {
    if(parts.length<3) continue;
    const rows=parts.map((part)=>{
      part.updateMatrix();
      const geometry=part.geometry.index?part.geometry.toNonIndexed():part.geometry.clone();
      if(geometry.attributes.uv) geometry.deleteAttribute('uv');
      return geometry.applyMatrix4(part.matrix);
    });
    const geometry=mergeGeometries(rows);
    rows.forEach((row)=>row.dispose());
    const mesh=new THREE.Mesh(geometry,material);
    mesh.castShadow=parts.some(part=>part.castShadow);
    mesh.receiveShadow=true;
    group.add(mesh);
    group.remove(...parts);
  }
}

function buildTempleGate(root,height,obstacles,glow,kit) {
  const { addStone }=kit;
  const base=new THREE.Group();
  base.name='潮生观外院山门';
  const z=-90;
  const y=height(0,z);
  base.position.set(0,y,z);
  root.add(base);
  const brick=new THREE.MeshStandardMaterial({color:0x415b61,roughness:.92});
  const stone=new THREE.MeshStandardMaterial({color:0x839591,roughness:.91});
  const wood=new THREE.MeshStandardMaterial({color:0x5f4540,roughness:.89});
  const trim=new THREE.MeshStandardMaterial({color:0xa38459,roughness:.75,metalness:.20});
  const ember=new THREE.MeshBasicMaterial({color:0xf7bc78,toneMapped:false});
  const box=new THREE.BoxGeometry(1,1,1);
  const foot=new THREE.CylinderGeometry(.66,.83,.42,6);
  const features=new THREE.Group();
  base.add(features);
  const doors=[];
  for(const d of [-1,1]) {
    const x=d*2.72;
    addStone(features,foot,brick,x,.18,0,[1,1,1],[0,.14,0]);
    addStone(features,box,wood,x,1.39,0,[.52,2.51,.51],[0,.10,d*.041]);
    for(const yy of [.47,1.94,2.49]) addStone(features,box,trim,x,yy,0,[.56,.097,.54]);
    addStone(features,box,brick,d*3.95,.39,-.11,[1.75,.76,.51],[0,.093,0]);
    addStone(features,box,stone,d*3.95,.81,-.105,[1.78,.13,.55],[0,.093,-d*.05]);
    addStone(features,box,trim,d*3.50,1.11,.13,[.43,.185,.47]);
    addStone(features,box,ember,d*3.50,1.31,.13,[.27,.29,.25],[0,.29,0],false);
    kit.spiritGlow(base,glow,d*3.50,1.33,.19,2.38,0xffaa66,.46);
    shorelineGroundGlow(root,kit,glow,d*3.48,z+.25,height,1.7,0xd39c61,.24);
    obstacles.push({x,z,r:.53},{x:d*4.18,z:z-.13,r:.49});
    const panel=new THREE.Group();
    panel.position.set(d*2.52,.12,-.062);
    base.add(panel);
    for(let i=0;i<7;i++) addStone(panel,box,wood,-d*(.15+i*.285),1.0,0,[.265,1.98,.20]);
    for(const yy of [.19,1.04,1.83]) addStone(panel,box,trim,-d*1.02,yy,.114,[2.05,.109,.07]);
    addStone(panel,new THREE.TorusGeometry(.117,.018,6,16),stone,-d*1.77,1.06,.175,[1,1,1]);
    mergeStaticGroup(panel);
    doors.push([panel,d]);
  }
  addStone(features,box,wood,0,2.68,0,[6.42,.231,.59]);
  addStone(features,box,trim,0,2.83,-.048,[6.64,.111,.62]);
  addStone(features,box,wood,0,2.22,.24,[1.55,.50,.13]);
  inscription(features,kit,'潮生观',0,2.24,.324,1.37,.387);
  // The short roof leaves the fighting ground beyond the gate visible.
  kit.makeRoof(-.043,25,7.45,2.83,1.91,0x775b43,0xd1bd95,base);
  mergeStaticGroup(features);
  return (opened)=>{
    for(const [leaf,d] of doors) leaf.rotation.y=-d*opened*1.53;
  };
}

function buildSanctum(root,height,glow,kit,obstacles) {
  const {addStone}=kit;
  const sanctum=new THREE.Group();
  const z=-105.2;
  sanctum.position.set(0,height(0,z),z);
  sanctum.name='潮生观正殿与海崖';
  root.add(sanctum);
  const decor=new THREE.Group();
  sanctum.add(decor);
  const black=new THREE.MeshStandardMaterial({color:0x3b4b50,roughness:.94});
  const stone=new THREE.MeshStandardMaterial({color:0x748d8e,roughness:.92});
  const burgundy=new THREE.MeshStandardMaterial({color:0x65413a,roughness:.9});
  const bronze=new THREE.MeshStandardMaterial({color:0x9f8057,roughness:.79,metalness:.12});
  const amber=new THREE.MeshBasicMaterial({color:0xe6a96d,toneMapped:false});
  const wood=new THREE.MeshStandardMaterial({color:0x413b42,roughness:.88});
  const cloud=new THREE.MeshStandardMaterial({color:0xa5a89c,roughness:.95});
  const box=new THREE.BoxGeometry(1,1,1);
  const base=new THREE.CylinderGeometry(.54,.70,.32,7);
  const post=new THREE.CylinderGeometry(.165,.244,1,8);
  addStone(decor,box,black,0,.122,-.13,[11.48,.31,3.67]);
  addStone(decor,box,stone,0,.279,-.30,[11.64,.101,3.34]);
  addStone(decor,box,black,0,.11,1.86,[3.0,.23,.77]);
  addStone(decor,box,stone,0,.03,2.31,[3.74,.18,.42]);
  for(let i=0;i<12;i++) {
    const x=(i-5.5)*.78;
    addStone(decor,box,wood,x,1.19,-1.52,[.75,1.78,.17]);
    addStone(decor,box,burgundy,x,2.23,-1.53,[.76,.31,.20]);
  }
  for(const side of [-1,1]) {
    const x=side*1.87;
    for(const j of [0,1,2]) {
      const xx=x+side*j*1.59;
      addStone(decor,base,black,xx,.36,1.1,[.76,.62,.82]);
      addStone(decor,post,burgundy,xx,1.52,1.1,[1,2.37,1]);
      addStone(decor,box,bronze,xx,2.49,1.10,[.30,.103,.32]);
      addStone(decor,box,bronze,xx,.62,1.10,[.35,.076,.37]);
      addStone(decor,box,burgundy,xx,2.45,-.49,[.14,.28,3.22]);
    }
    addStone(decor,box,bronze,side*2.80,1.57,-1.39,[1.94,1.02,.13]);
    addStone(decor,box,amber,side*2.80,1.575,-1.30,[1.81,.89,.019],[0,0,0],false);
    for(let i=0;i<6;i++) addStone(decor,box,wood,side*2.80+(i-2.5)*.31,1.59,-1.273,[.045,.96,.036]);
    for(const j of [-1,1]) addStone(decor,box,wood,side*2.80,1.59+j*.197,-1.277,[1.85,.06,.039]);
    kit.spiritGlow(sanctum,glow,side*2.75,1.47,-1.19,3.95,0xd99071,.47);
    addStone(decor,base,stone,side*5.18,.273,1.69,[.87,.83,.78]);
    addStone(decor,box,stone,side*5.18,.67,1.69,[.38,.63,.35],[0,.19,0]);
    addStone(decor,box,amber,side*5.18,.93,1.71,[.21,.27,.23],[0,.18,0],false);
    kit.spiritGlow(sanctum,glow,side*5.18,.92,1.73,2.12,0xecaa67,.47);
  }
  for(const row of [1.03,-1.51]) {
    addStone(decor,box,burgundy,0,2.58,row,[10.48,.226,.37]);
    addStone(decor,box,bronze,0,2.73,row,[10.65,.10,.36]);
  }
  for(let i=0;i<31;i++) {
    const x=(i-15)*.347;
    addStone(decor,box,bronze,x,2.833,1.43,[.09,.147,.36],[0,.026,0]);
  }
  kit.makeRoof(0,39,12.79,2.91,4.62,0x665142,0xc5ad87,sanctum);
  kit.makeRoof(-.08,31,8.95,3.83,3.22,0x6e5547,0xbcaa8c,sanctum);
  addStone(decor,box,bronze,0,4.61,-.08,[8.57,.147,.24]);
  addStone(decor,box,cloud,0,4.69,-.07,[7.0,.041,.205],[0,.007,0],false);
  const finial=new THREE.OctahedronGeometry(.21,0);
  for(const x of [-4.28,4.28]) addStone(decor,finial,bronze,x,4.72,-.075,[1.33,1.8,.72],[0,.12,x*.04]);
  addStone(decor,box,wood,0,2.49,1.23,[1.67,.463,.057]);
  inscription(decor,kit,'观海殿',0,2.49,1.27,1.63,.413);
  for(const x of [-5,-3.25,-1.52,1.52,3.25,5]) obstacles.push({x,z:z+.9,r:.46});
  for(const x of [-5,-3.12,-1.24,.69,2.61,4.57]) obstacles.push({x,z:z-.9,r:.98});
  mergeStaticGroup(decor);
}

function decorateCourt(root,height,kit) {
  const stoneMap=kit.textureFromCanvas(1024,(ctx,s)=>{
    const random=kit.createRandom(456984);
    ctx.translate(s/2,s/2);
    const r=s*.5;
    ctx.beginPath();ctx.arc(0,0,r*.99,0,TAU);ctx.fillStyle='#263d43';ctx.fill();
    for(const [index,radius,count] of [[0,.23,12],[1,.44,18],[2,.7,24],[3,.93,33]]) {
      const inner=[.07,.234,.456,.716][index];
      for(let i=0;i<count;i++) {
        const a=TAU*(i+.021)/count+index*.29;
        const b=TAU*(i+.98)/count+index*.29;
        const rp=r*(radius+random()*.021);
        const ri=r*(inner+random()*.024);
        ctx.beginPath();ctx.moveTo(Math.cos(a)*ri,Math.sin(a)*ri);
        ctx.lineTo(Math.cos(a+.003)*rp,Math.sin(a+.003)*rp);
        ctx.arc(0,0,rp,a+.003,b-.003);
        ctx.lineTo(Math.cos(b)*ri,Math.sin(b)*ri);ctx.closePath();
        ctx.fillStyle=`hsl(${157+random()*44} ${14+random()*15}% ${26+random()*15}%)`;ctx.fill();
        ctx.strokeStyle='rgba(21,29,38,.57)';ctx.lineWidth=3;ctx.stroke();
      }
    }
    for(let i=0;i<9600;i++) {
      const x=(random()-.5)*s;
      const y=(random()-.5)*s;
      if(x*x+y*y>r*r) continue;
      ctx.fillStyle=i%3===0?'rgba(217,201,158,.15)':'rgba(15,39,40,.19)';
      ctx.fillRect(x,y,1+random()*7,1+random()*2);
    }
    for(const [radius,w,color] of [[.91,5,'#5b7972'],[.71,4,'#8d856e'],[.459,4,'#758a7d'],[.23,3.4,'#889586']]) {
      ctx.strokeStyle=color;ctx.lineWidth=w;
      ctx.beginPath();ctx.arc(0,0,r*radius,0,TAU);ctx.stroke();
    }
    ctx.globalCompositeOperation='destination-in';
    const radial=ctx.createRadialGradient(0,0,r*.80,0,0,r);
    radial.addColorStop(0,'rgba(255,255,255,1)');radial.addColorStop(.79,'rgba(255,255,255,.67)');radial.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=radial;ctx.fillRect(-r,-r,s,s);
  });
  const waveInk=kit.textureFromCanvas(1024,(ctx,s)=>{
    ctx.translate(s/2,s/2);
    ctx.strokeStyle='white';ctx.lineCap='round';
    for(let i=0;i<12;i++) {
      ctx.save();ctx.rotate(i*TAU/12);
      for(let j=0;j<3;j++) {
        ctx.globalAlpha=.76-j*.17;ctx.lineWidth=3.2-j*.60;
        ctx.beginPath();ctx.moveTo(-53+j*7,-321-j*8);
        ctx.bezierCurveTo(-45,-301-j*7,-15,-297-j*8,8,-320-j*8);
        ctx.bezierCurveTo(28,-345-j*9,36,-335-j*5,56-j*6,-329-j*7);ctx.stroke();
      }
      ctx.globalAlpha=.55;ctx.lineWidth=2.4;
      ctx.beginPath();ctx.moveTo(0,-376);ctx.lineTo(-14,-403);ctx.lineTo(0,-429);ctx.lineTo(14,-403);ctx.closePath();ctx.stroke();
      ctx.restore();
    }
    for(const [size,opacity] of [[111,.43],[234,.51],[362,.46]]) {
      ctx.lineWidth=2.1;ctx.globalAlpha=opacity;
      ctx.beginPath();ctx.arc(0,0,size,0,TAU);ctx.stroke();
    }
  });
  const geometry=new THREE.PlaneGeometry(15.8,15.8,30,30);
  geometry.rotateX(-Math.PI/2);geometry.translate(0,0,-97);
  const points=geometry.attributes.position;
  for(let i=0;i<points.count;i++) points.setY(i,height(points.getX(i),points.getZ(i))+.047);
  geometry.computeVertexNormals();
  const floor=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({map:stoneMap,color:0x96b7b5,roughness:.88,transparent:true,alphaTest:.02,depthWrite:false}));
  floor.receiveShadow=true;
  root.add(floor);
  const wake=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({map:waveInk,color:0x79c6b2,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,opacity:.19}));
  wake.position.y=.016;
  wake.renderOrder=1;
  root.add(wake);
  return (time,charge)=>{
    wake.material.opacity=.19+charge*(.35+.065*Math.cos(time*1.91));
  };
}

function buildMirror(root,height,glow,kit) {
  const x=0,z=-102,y=height(x,z);
  const {addStone}=kit;
  const pedestal=new THREE.CylinderGeometry(.83,1.08,.32,8);
  const bronze=new THREE.MeshStandardMaterial({color:0x9c7e58,metalness:.19,roughness:.64});
  const shale=new THREE.MeshStandardMaterial({color:0x4a6265,roughness:.92});
  const mirror=new THREE.Group();
  mirror.name='回潮镜';
  mirror.position.set(x,y,z);
  root.add(mirror);
  addStone(mirror,pedestal,shale,0,.074,0,[1.14,1.04,.97],[0,.18,0]);
  addStone(mirror,pedestal,bronze,0,.24,0,[.80,.25,.77],[0,.30,0]);
  const frame=new THREE.Group();
  frame.position.set(0,1.00,-.01);
  frame.rotation.x=-.29;
  mirror.add(frame);
  addStone(frame,new THREE.TorusGeometry(.60,.073,7,40),bronze,0,0,0,[1,1,1]);
  addStone(frame,new THREE.TorusGeometry(.527,.015,5,34),shale,0,0,.063,[1,1,1]);
  const material=new THREE.ShaderMaterial({
    uniforms:{time:{value:0},charge:{value:.19},tint:{value:new THREE.Color(0xb4efde)}},
    vertexShader:`varying vec2 m; void main(){ m=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader:`uniform float time,charge;uniform vec3 tint;varying vec2 m;
      void main(){
        vec2 p=(m-.5)*2.0;
        float angle=atan(p.y,p.x);
        float dist=length(p);
        float crest=sin(dist*17.4-time*2.01+sin(angle*4.0+time*.61)*.62);
        float horizon=pow(1.0-abs(sin(p.y*3.1+.128*sin(p.x*4.5+time))),3.2)*(1.0-dist*.69);
        vec3 depth=vec3(.056,.151,.20);
        vec3 reflect=tint*(horizon*.47+pow(max(0.0,crest),5.0)*.30)*charge;
        gl_FragColor=vec4(depth+reflect+vec3(.02,.07,.074)*(1.0-dist),1.0);
      }`,
    side:THREE.DoubleSide,
  });
  const face=new THREE.Mesh(new THREE.CircleGeometry(.513,40),material);
  face.position.z=.025;
  frame.add(face);
  const bloom=kit.spiritGlow(root,glow,x,y+1.12,z+.28,4.40,0x8bd5c2,.19);
  const radiance=shorelineGroundGlow(root,kit,glow,x,z,height,3.66,0x79bdae,.14);
  const waitColor=new THREE.Color(0xb4efde);
  const keepColor=new THREE.Color(0xfbcc9d);
  const carryColor=new THREE.Color(0x9eccf2);
  return (time,strength,ending)=>{
    const hue=ending==='rest'?keepColor:ending==='carry'?carryColor:waitColor;
    material.uniforms.time.value=time;
    material.uniforms.charge.value=.20+strength*(.76+.12*Math.sin(time*1.65));
    material.uniforms.tint.value.copy(hue);
    bloom.material.color.copy(hue);
    bloom.material.opacity=.15+strength*(.44+.088*Math.sin(time*2.33));
    radiance.material.opacity=.09+strength*.29;
    radiance.material.color.copy(hue);
  };
}

function shorelineSpray(root, kit) {
  const random=kit.createRandom(82178);
  const count=164;
  const seeds=new Float32Array(count*3);
  const base=new Float32Array(count*3);
  for(let i=0;i<count;i++) {
    const x=(random()-.5)*6.9;
    base.set(i<76?[x,-.08,-79.5-random()*6.7]:[(i%2===0?1:-1)*(11.6+random()*3.89),-.17,-74.2-random()*31.3],i*3);
    seeds.set([random(),random(),random()],i*3);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(base,3));
  geometry.setAttribute('pearl',new THREE.BufferAttribute(seeds,3));
  const values={time:{value:0},low:{value:0},wind:{value:0},dpr:{value:Math.min(devicePixelRatio||1,1.5)}};
  const material=new THREE.ShaderMaterial({
    uniforms:values,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`uniform float time,low,wind,dpr;attribute vec3 pearl;varying float alpha;void main(){
      float rise=mod(pearl.x+time*(.13+pearl.y*.20),1.0);
      vec3 p=position;
      p.x+=(pearl.y-.35+wind*.14)*rise*1.34;
      p.y+=rise*(.56+pearl.z*.71)+mix(.42,-.09,low);
      p.z+=sin(rise*2.0+pearl.z*6.28)*.66;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);
      gl_PointSize=dpr*(.8+pearl.z*pearl.z*2.95);
      alpha=sin(rise*3.14)*(.22+pearl.z*.37);
    }`,
    fragmentShader:`varying float alpha;void main(){float r=length(gl_PointCoord-.5);
      gl_FragColor=vec4(.64,.86,.84,(1.0-smoothstep(.0,.48,r))*alpha);}`,
  });
  const droplets=new THREE.Points(geometry,material);
  droplets.frustumCulled=false;
  droplets.renderOrder=2;
  root.add(droplets);
  return values;
}

export function createTidePass(root,height,obstacles,glow,kit) {
  const coast=new THREE.Group();
  coast.name='第三章「潮生观」';
  root.add(coast);
  const seawater=createSeawater(coast);
  const moon=createBloodMoon(coast,kit);
  addSeaCliffs(coast,height,obstacles,kit);
  const guideLamps=buildCauseways(coast,height,obstacles,kit);
  const lookout=buildLookout(coast,height,obstacles,glow,kit);
  const sluice=buildSluice(coast,height,obstacles,glow,kit);
  const bell=buildWindBell(coast,height,obstacles,glow,kit);
  const gate=buildTempleGate(coast,height,obstacles,glow,kit);
  buildSanctum(coast,height,glow,kit,obstacles);
  const court=decorateCourt(coast,height,kit);
  const mirror=buildMirror(coast,height,glow,kit);
  obstacles.push({x:0,z:-102,r:.65});
  const spray=shorelineSpray(coast,kit);
  let low=0;
  let wind=0;
  let door=0;
  let courtCharge=0;
  let mirrorCharge=0;
  let bloodTide=0;
  let entered=false;
  function update(dt,time,phase,state={}) {
    const targetLow=state.tideLow?1:0;
    const targetWind=.24+1.64*Math.min(1,Math.max(0,Number(state.tideGust)||0));
    const fighting=phase==='tide-trial' || phase==='tide-warden';
    const resolved=phase==='tide-ending' || phase==='complete';
    const k=entered?1-Math.exp(-Math.max(0,dt)*2.9):1;
    entered=true;
    low=lerp(low,targetLow,k);
    wind=lerp(wind,targetWind,k);
    door=lerp(door,fighting||resolved?1:0,k);
    courtCharge=lerp(courtCharge,phase==='tide-warden'?1:fighting?.52:resolved?.38:.08,k);
    mirrorCharge=lerp(mirrorCharge,resolved?1:0,k);
    bloodTide=lerp(bloodTide,phase==='tide-warden' && state.boss?.phase===2 ? 1 : 0,k);
    seawater(time,low,wind,bloodTide);
    moon(bloodTide);
    lookout(time,state.tideLetter);
    sluice(time,low,state.route==='west');
    bell(time,wind,state.route==='east');
    gate(door);
    court(time,courtCharge);
    mirror(time,mirrorCharge,state.ending);
    spray.time.value=time;
    spray.low.value=low;
    spray.wind.value=wind;
    for(let i=0;i<guideLamps.length;i++) guideLamps[i].material.opacity=.26+Math.sin(time*1.74+i)*.044+(state.route==='east'?.12:0);
  }
  return {coast,update};
}
