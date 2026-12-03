import * as THREE from 'three';
import '../ui/combat-accent.css';

const tau = Math.PI * 2;
const clamp = THREE.MathUtils.clamp;
const mix = THREE.MathUtils.lerp;
const upward = new THREE.Vector3(0, 1, 0);
const floorQuad = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
const billboardQuad = new THREE.PlaneGeometry(2, 2);
const shaderBase = { transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, forceSinglePass: true };
const smooth = (lo, hi, p) => THREE.MathUtils.smoothstep(p, lo, hi);
const grow = p => 1 - (1 - clamp(p, 0, 1)) ** 2;
const vertexUV = `varying vec2 coord; void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`;
const proceduralNoise = `
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 k=f*f*(3.0-2.0*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),k.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),k.x),k.y);}
  float line(float x,float width){return 1.0-smoothstep(width,width*1.85,abs(x));}
  float segment(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
  mat2 rotate(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
`;

const strokeFragment = `
  varying vec2 coord;
  uniform vec3 tint;
  uniform float clock, head, alpha, mode;
  ${proceduralNoise}
  void main(){
    float u=coord.x,v=coord.y;
    float n=noise(vec2(u*23.0-clock*1.5,v*9.0+u*2.6));
    float grain=noise(vec2(u*90.0+clock*8.0,v*8.0));
    float show=(1.0-smoothstep(head-.026,head+.02,u))*smoothstep(0.0,.11,u)*(1.0-smoothstep(.91,1.,u));
    float edge=v+(n-.5)*.035;
    float core=line(edge-.895,.037);
    float fog=pow(max(0.0,1.0-abs(edge-.71)*1.77),2.15);
    float strands=line(sin(edge*37.0+u*8.0+n*.7),.24) * smoothstep(.16,.87,v) * smoothstep(.21,.73,grain);
    float shine=exp(-pow((u-head+.063)*13.0,2.0))*.72+.28;
    if(mode<.5){
      float ink=fog*(n*.9+.08)*smoothstep(.09,.25,v)*(1.0-smoothstep(.92,1.0,v));
      gl_FragColor=vec4(mix(vec3(.014,.026,.049),tint*.16,.27),ink*show*alpha*.68);
    } else if(mode<1.5){
      vec3 energy=mix(tint,vec3(.92,.985,1.0),core*.92+strands*.05);
      float light=(fog*.36+(strands*.42+core*.83)*(.74+.26*shine))*mix(.48,1.0,n);
      gl_FragColor=vec4(energy,light*show*alpha);
    } else {
      float flame=noise(vec2(u*11.0-clock*3.6,v*2.8+clock*.63))*.67+noise(vec2(u*35.0-clock*8.0,v*6.0))* .33;
      float tongues=smoothstep(.23,.66,flame)*pow(sin(v*3.14159),.88);
      float heat=smoothstep(.49,.86,flame)*pow(sin(v*3.14159),1.8);
      vec3 flameColor=mix(tint,vec3(1.0,.70,.27),heat*.86);
      gl_FragColor=vec4(flameColor,show*alpha*(tongues*.86+heat*.21));
    }
    #include <colorspace_fragment>
  }
`;

const tideFragment = `
  varying vec2 coord;
  uniform vec3 tint;
  uniform float clock,head,alpha,mode;
  ${proceduralNoise}
  void main(){
    vec2 p=coord*2.0-1.0;
    float r=length(p);
    if(r>1.0) discard;
    float a=atan(p.y,p.x);
    float drift=noise(p*14.0+vec2(clock*1.8,-clock*.63));
    float chop=noise(p*63.0+clock*.93);
    float edge=head + .024*sin(a*13.0+clock*11.0) + (drift-.5)*.054;
    float roll=line(r-edge,.037+.02*mode);
    float lace=line(r-edge+.093+(noise(p*24.0)-.5)*.074,.057);
    float white=roll*.87*mix(.68,1.,chop)+lace*.39*smoothstep(.28,.72,drift);
    float tail=exp(-pow((r-edge+.11)*6.8,2.0))*.39;
    vec3 color=mix(tint,vec3(.82,1.,.95),clamp(white*.93,0.,1.));
    gl_FragColor=vec4(color,(white+tail)*alpha);
    #include <colorspace_fragment>
  }
`;

const radialFragment = `
  varying vec2 coord;
  uniform vec3 tint;
  uniform float clock,radius,alpha,mode;
  ${proceduralNoise}
  void main(){
    vec2 p=coord*2.0-1.0;
    float r=length(p),a=atan(p.y,p.x),q=r/max(radius,.02);
    if(r>1.0) discard;
    float n=noise(p*11.0+vec2(clock*.68,-clock*.3))*.68+noise(p*33.0)*.32;
    float halo=pow(max(0.0,1.0-q),1.55);
    float shell=line(q-.81+(n-.52)*.11,.043);
    float fall=1.0-smoothstep(.7,1.0,r);
    float signal=0.;
    float hot=0.;
    if(mode<.5){
      float spokes=line(sin((a+n*.11)*14.0+r*11.0),.20)*smoothstep(.17,.6,q)*(1.0-smoothstep(.76,1.0,q));
      float fault=line(sin(a*6.0+n*.67+q*13.4),.15)*smoothstep(.12,.45,q)*(1.0-smoothstep(.62,1.0,q));
      signal=halo*.3+shell*.51+(spokes*.37+fault*.44)*smoothstep(.22,.76,n);
      hot=shell*.66+fault*.26;
    } else if(mode<1.5){
      float coil=line(q-.83+(n-.5)*.095,.078);
      float heat=pow(max(0.0,1.0-q*.95),2.6);
      signal=heat*.66+coil*.71+n*halo*.58;
      hot=coil*.56+heat*.43;
    } else if(mode<2.5){
      float filaments=line(sin(a*11.0+q*3.3+noise(p*19.0)*1.35),.19)*smoothstep(.14,.34,q)*(1.0-smoothstep(.55,1.0,q));
      signal=halo*.64+shell*.37+filaments*.66;
      hot=halo*.58+filaments*.83;
    } else {
      signal=halo*.52+shell*.64;
      hot=halo*.55+shell*.47;
    }
    vec3 light=mix(tint,vec3(1.0,.95,.84),clamp(hot,0.,1.)*.84);
    gl_FragColor=vec4(light,signal*alpha*fall);
    #include <colorspace_fragment>
  }
`;

const mistFragment = `
  varying vec2 coord;
  uniform vec3 tint;
  uniform float clock,alpha,mode;
  ${proceduralNoise}
  void main(){
    vec2 p=coord*2.0-1.0;
    float fade=pow(max(0.0,1.0-length(p)),1.57);
    float n=noise(p*3.5+vec2(clock*.82,-clock*.63))*.63+noise(p*9.4+vec2(-clock*1.1,clock*.54))*.37;
    float vapor = fade*smoothstep(.16,.72,n);
    float center = exp(-dot(p,p)*13.0);
    float column=exp(-pow(p.x*5.7,2.0)) * (1.0-smoothstep(.27,.99,abs(p.y)));
    float core=mode>1.5? (column*.86+center*.62) : mode>.5 ? center*.58 : 0.0;
    vec3 light=mix(tint,vec3(1.0,.984,.93),core*.69);
    gl_FragColor=vec4(light,alpha*(vapor*.57+core*.74));
    #include <colorspace_fragment>
  }
`;

const sigilFragment = `
  varying vec2 coord;
  uniform vec3 tint;
  uniform float clock,head,alpha;
  ${proceduralNoise}
  void main(){
    vec2 p=coord*2.0-1.0;
    float r=length(p),a=atan(p.y,p.x),angle=fract(a/6.2831853+.5);
    if(r>.99) discard;
    float outside=line(r-.884,.009)+line(r-.798,.006);
    float inside=line(r-.432,.008)+line(r-.391,.005)+line(r-.579,.004)*step(.26,fract(angle*20.));
    float notch=line(sin(a*26.0),.24)*smoothstep(.89,.917,r)*(1.0-smoothstep(.942,.957,r));
    float axis=max(abs(p.x),abs(p.y));
    float seal=max(line(axis-.34,.006),line(abs(p.x)+abs(p.y)-.485,.009));
    float cut=sin(a*6.0)*.87;
    float wheel=fract(angle*12.0-clock*.045);
    vec2 rune=vec2((wheel-.5)*.38,(r-.841)*2.82);
    float symbol=line(segment(rune,vec2(-.082,.031),vec2(.088,.026)),.008);
    symbol=max(symbol,line(segment(rune,vec2(-.049,-.067),vec2(.055,.072)),.009));
    symbol=max(symbol,line(segment(rune,vec2(-.059,.077),vec2(.033,-.014)),.008));
    symbol=max(symbol,line(segment(rune,vec2(.024,-.066),vec2(.058,-.067)),.009));
    float radial=smoothstep(.49,.52,r)*(1.0-smoothstep(.75,.785,r))*line(cut,.1);
    float detail=(symbol*.91+radial*.52+seal*.6+notch*.71+inside*.65+outside*.83);
    float ink=max(max(line(r-.884,.039),line(r-.798,.026)),line(r-.428,.023))*.19;
    float plume=exp(-r*r*16.0)*.26;
    float sweep=1.0-smoothstep(head-.06,head+.018,angle);
    float release=1.0-smoothstep(.89,1.0,abs(p.x));
    vec3 rgb=mix(tint,vec3(1.,.91,.61),clamp(detail,0.,1.)*.28);
    gl_FragColor=vec4(rgb, min(.94,ink+detail*release+plume)*alpha*sweep);
    #include <colorspace_fragment>
  }
`;

const reactionFragment = `
  varying vec2 coord;
  uniform vec3 tint;
  uniform float clock,head,alpha,mode;
  ${proceduralNoise}
  void main(){
    vec2 p=coord*2.0-1.0;
    float r=length(p);
    if(r>.995) discard;
    float a=atan(p.y,p.x);
    float n=noise(p*13.0+vec2(-clock*2.0,clock*.91));
    float paper=noise(p*40.0+vec2(clock*.9,-clock*.4));
    float rim=r-head;
    float mask=1.0-smoothstep(.93,.99,r);
    vec3 bone=vec3(.91,.93,.91);
    vec3 pigment=tint;
    float paint;

    if(mode<.5){
      // The white steam front breaks into wet eddies with a trailing warm ash line.
      float edge=.027*sin(a*19.0)+(n-.5)*.14;
      float foam=line(rim+edge,.036)*mix(.51,1.0,paper);
      float wake=line(rim+edge+.15,.105)*smoothstep(.16,.79,n);
      float coal=line(rim+edge+.08,.022)*smoothstep(.46,.79,paper);
      pigment=mix(tint,bone,clamp(foam*.93+wake*.28,0.,1.));
      paint=foam*.88+wake*.81+coal*.67;
    } else if(mode<1.5){
      // A six-way brittle crack reads through the pale blue armor break.
      float fault=line(sin(a*6.0+r*1.3+(n-.5)*.36),.12);
      float split=line(abs(sin(a*3.0-r*3.1))-.31,.075);
      float range=smoothstep(.09,.24,r)*(1.0-smoothstep(head*.77,head,r));
      float ice=line(rim+.034*sin(a*12.0),.023)*smoothstep(.22,.62,paper);
      float facet=(fault*.98+split*.38)*range;
      pigment=mix(tint,vec3(.81,1.,1.),clamp(facet*.82+ice*.6,0.,1.));
      paint=facet+ice*.63+range*smoothstep(.41,.86,n)*.17;
    } else if(mode<2.5){
      float ember=smoothstep(.29,.75,paper)*exp(-abs(rim+n*.11)*12.0);
      float fork=line(sin(a*9.0+r*10.4+n*.82),.27)*smoothstep(.13,.39,r)*(1.0-smoothstep(head*.75,head,r));
      float rimLight=line(rim-.027,.023)+.6*line(rim+.1,.018);
      pigment=mix(tint,vec3(1.,.74,.42),clamp(fork*.81+rimLight*.45,0.,1.));
      paint=ember*.72+fork*.97+rimLight*.41;
    } else if(mode<4.5){
      // Stitch white dry-brush fibers to the edge of a dark ink wash.
      float ragged=(n-.5)*.16+.031*sin(a*13.0)+.017*sin(a*27.0);
      float bristle=sin(a*47.0+r*27.0+paper*1.6)*.5+.5;
      float crest=line(rim+ragged,.016)*smoothstep(.20,.58,paper+bristle*.21);
      float ink=line(rim+.125+ragged,.153)*smoothstep(.18,.70,n);
      float gild=line(rim+.074+ragged,.020)*smoothstep(.35,.70,bristle);
      vec3 ash=mode<3.5?vec3(.022,.025,.033):vec3(.050,.015,.022);
      pigment=mix(mix(ash,tint,gild*.44),bone,crest*.97);
      paint=crest*.89+ink*.64+gild*.66;
    } else {
      float seal=line(r-.63,.017)*step(.21,fract(a/6.2831853*12.));
      float trigram=line(abs(p.x)+abs(p.y)-.54,.020);
      float live=(line(sin(a*8.0+r*11.0+(n-.5)*1.7),.13)*smoothstep(.14,.27,r))*(1.0-smoothstep(head*.74,head,r));
      pigment=mix(tint,bone,clamp(live*.84,0.,1.));
      paint=seal*.68+trigram*.59+live*.98;
    }
    gl_FragColor=vec4(pigment,clamp(paint*mask*alpha,0.,.95));
    #include <colorspace_fragment>
  }
`;

const executionFragment = `
  varying vec2 coord;
  uniform vec3 tint;
  uniform float clock,head,alpha;
  ${proceduralNoise}
  void main(){
    vec2 p=coord*2.0-1.0;
    float tip=coord.y;
    float reveal=smoothstep(1.0-head-.14,1.0-head,tip) * pow(max(0.,sin(tip*3.14159265)),.61);
    float n=noise(vec2(tip*31.0,p.x*7.5+clock*2.1));
    float center=.12*p.y*p.y-.17*p.y+(n-.46)*.039;
    float dx=p.x-center;
    float brush=line(dx,.18-.077*tip)*smoothstep(.16,.73,n);
    float vein=line(dx+.04,.040);
    float blood=line(dx-.102,.035)*smoothstep(.19,.77,n);
    vec3 ink=mix(vec3(.035,.012,.024),tint,blood*.72);
    vec3 rgb=mix(ink,vec3(1.0,.94,.83),vein*.96);
    gl_FragColor=vec4(rgb,(brush*.82+vein*.94+blood*.65)*reveal*alpha);
    #include <colorspace_fragment>
  }
`;

function visualMaterial(fragmentShader, hex, uniforms, additive = true) {
  return new THREE.ShaderMaterial({
    ...shaderBase, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { tint: { value: new THREE.Color(hex) }, ...Object.fromEntries(Object.entries(uniforms).map(([key, value]) => [key, { value }])) },
    vertexShader: vertexUV, fragmentShader,
  });
}

function temp(geometry) {
  geometry.userData.temporary = true;
  return geometry;
}

function layeredGeometry(columns, rows, sample) {
  const xyz = [];
  const uv = [];
  const indices = [];
  for (let column = 0; column <= columns; column++) {
    for (let row = 0; row <= rows; row++) {
      const u = column / columns;
      const v = row / rows;
      xyz.push(...sample(u, v));
      uv.push(u, v);
      if (column === columns || row === rows) continue;
      const index = column * (rows + 1) + row;
      indices.push(index, index + rows + 1, index + 1, index + 1, index + rows + 1, index + rows + 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  return geometry;
}

function stroke(geometry, hex, mode = 1, additive = mode !== 0) {
  return new THREE.Mesh(geometry, visualMaterial(strokeFragment, hex, { alpha: 0, clock: 0, head: 0, mode }, additive));
}

function styleStroke(mesh, seconds, head, opacity) {
  const uniforms = mesh.material.uniforms;
  uniforms.clock.value = seconds;
  uniforms.head.value = head;
  uniforms.alpha.value = opacity;
}

function slashForm(combo, narrow = false, flourish = false) {
  const extent = combo === 3 ? 3.98 : combo === 2 ? 2.65 : 3.22;
  const sign = combo === 2 ? -1 : 1;
  return layeredGeometry(49, 6, (u, v) => {
    const a = (u - .5) * extent * sign + (flourish ? -.15 : .03);
    const waist = Math.sin(Math.PI * u) ** .64;
    const outer = (combo === 3 ? 3.15 : 2.69) * (.75 + .25 * waist) + Math.sin(u * 7.8) * .12;
    const rim = narrow ? outer + (flourish ? .27 : -.26) : outer;
    const loss = narrow ? (.095 + .15 * waist) : (.18 + (combo === 3 ? 1.61 : 1.26) * waist);
    const r = rim - (1 - v) * loss;
    const lift = combo === 2 ? .79 - .77 * u : combo === 3 ? .29 + .94 * Math.sin(u * Math.PI) : .18 + .89 * u;
    return [Math.sin(a) * r, lift + Math.sin(a) * .23 + (v - .5) * .22 + (flourish ? .19 : 0), Math.cos(a) * r];
  });
}

function spiralForm(index) {
  return layeredGeometry(64, 5, (u, v) => {
    const phase = index * 2.1 + u * tau * (1.38 + index * .19) + (v - .5) * .18;
    const radius = (.43 + u * 1.17) * (1 + (v - .5) * .26);
    const curl = Math.sin(u * tau * 2.3 + index) * .11;
    const lift = .16 + u * 3.25 + (v - .5) * (.56 + u * .19);
    return [Math.cos(phase) * (radius + curl) + u * .24, lift, Math.sin(phase) * (radius + curl)];
  });
}

const slashShapes = [1, 2, 3].map(combo => [slashForm(combo), slashForm(combo, true), slashForm(combo, true, true)]);
const spiralShapes = [0, 1, 2].map(spiralForm);
const fireFront = layeredGeometry(42, 6, (u, v) => {
  const angle = (u - .5) * 2.36;
  const plume = Math.sin(u * Math.PI) ** .71;
  const y = (.15 + plume * .56) * v + .035;
  const r = 2.33 + .27 * Math.sin(u * 8.0) + (v - .5) * .74;
  return [Math.sin(angle) * r, y, Math.cos(angle) * r];
});

function iceGeometry() {
  const xyz = [];
  const colors = [];
  const colorsByFace = [0x0d4672, 0x71bad5, 0x2e79ab, 0xb6eaf5, 0x346797, 0x96e5f2].map(hex => new THREE.Color(hex));
  const side = n => n / 6 * tau;
  const vertex = (j, level) => {
    const angle = side(j);
    const r = level === 0 ? .51 : .44 + .1 * Math.sin(j * 2.4);
    return [Math.cos(angle) * r + (level ? .14 : 0), level === 0 ? -.065 : .62 + .11 * Math.sin(j * 2.7), Math.sin(angle) * r + (level ? .1 : 0)];
  };
  for (let index = 0; index < 6; index++) {
    const face = colorsByFace[index];
    const next = index + 1;
    xyz.push(...vertex(index, 0), ...vertex(index, 1), ...vertex(next, 1), ...vertex(index, 0), ...vertex(next, 1), ...vertex(next, 0), ...vertex(index, 1), .28, 1, .19, ...vertex(next, 1));
    for (let part = 0; part < 9; part++) {
      const tip = part >= 6 ? 1.38 : 1;
      colors.push(face.r * tip, face.g * tip, face.b * tip);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

const iceShard = iceGeometry();
const iceMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .29, metalness: .12, transparent: true, side: THREE.DoubleSide, forceSinglePass: true, emissive: 0x326bae, emissiveIntensity: .21 });
const bellBrass = new THREE.MeshStandardMaterial({ color: 0xcca65c, emissive: 0xad631a, emissiveIntensity: .53, metalness: .55, roughness: .37, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
const bellRim = new THREE.MeshBasicMaterial({ color: 0xffdf97, toneMapped: false, transparent: true, depthWrite: false });
const ringedBell = new THREE.LatheGeometry([
  [.15, .026], [.58, .02], [.6, .08], [.49, .15], [.38, .31], [.324, .54], [.29, .65], [.22, .76], [.08, .81],
].map(pair => new THREE.Vector2(...pair)), 36);
const bellRidge = new THREE.TorusGeometry(.56, .018, 4, 48).rotateX(Math.PI / 2);
const bellLoop = new THREE.TorusGeometry(.093, .022, 6, 16);
const bellCore = new THREE.OctahedronGeometry(.15, 0);

function swordGeometry() {
  const positions = [];
  const colors = [];
  function face(vertices, hex) {
    const tint = new THREE.Color(hex);
    for (const vertex of vertices) {
      positions.push(...vertex);
      colors.push(tint.r, tint.g, tint.b);
    }
  }
  const blade = [[-.17, -.19, 0], [0, -.19, .047], [.17, -.19, 0], [0, -.19, -.047]];
  const tip = [0, 1.44, 0];
  const edgeColors = [0xe8fcff, 0x7ce9f7, 0xbefaff, 0x5c96dd];
  blade.forEach((edge, index) => face([edge, blade[(index + 1) % blade.length], tip], edgeColors[index]));
  face([[-.44, -.21, 0], [-.32, -.08, 0], [0, -.24, .09], [.44, -.21, 0], [0, -.24, .09], [.32, -.08, 0]], 0xffdc9f);
  face([[-.09, -.20, 0], [0, -.76, .03], [.09, -.20, 0]], 0x6da5cb);
  face([[-.13, -.64, 0], [0, -.77, 0], [.13, -.64, 0]], 0xf2ca89);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geometry;
}

const spiritSword = swordGeometry();
const spiritSwordMaterial = new THREE.MeshBasicMaterial({ ...shaderBase, vertexColors: true });

function signal(position, hex, mode, order = 1) {
  const mesh = new THREE.Mesh(floorQuad, visualMaterial(radialFragment, hex, { clock: 0, radius: .08, alpha: 0, mode }));
  mesh.position.copy(position);
  mesh.renderOrder = order;
  return mesh;
}

function mist(position, hex, mode = 0, order = 4) {
  const mesh = new THREE.Mesh(billboardQuad, visualMaterial(mistFragment, hex, { clock: 0, alpha: 0, mode }));
  mesh.position.copy(position);
  mesh.renderOrder = order;
  return mesh;
}

function applySignal(mesh, radius, alpha, clock) {
  const uniforms = mesh.material.uniforms;
  uniforms.radius.value = radius;
  uniforms.alpha.value = alpha;
  uniforms.clock.value = clock;
}

function applyMist(mesh, x, y, alpha, clock, camera) {
  mesh.scale.set(x, y, 1);
  mesh.quaternion.copy(camera.quaternion);
  mesh.material.uniforms.alpha.value = alpha;
  mesh.material.uniforms.clock.value = clock;
}

const boltVertex = `
  attribute vec2 timing;
  varying vec2 timingInfo;
  void main(){timingInfo=timing;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
`;
const boltFragment = `
  varying vec2 timingInfo;
  uniform vec3 tint;
  uniform float clock,alpha;
  void main(){
    float age=clock-timingInfo.x;
    if(age<0.) discard;
    float reveal=1.0-smoothstep(age*23.0+.12,age*23.0+.24,timingInfo.y);
    float flash=(1.0-smoothstep(.037,.29,age))*.85 + (1.0-smoothstep(.18,.49,age))*.15;
    float pulse=1.0-.16*smoothstep(.22,.78,sin(age*84.02+timingInfo.y*14.0));
    gl_FragColor=vec4(tint,alpha*flash*reveal*pulse);
    #include <colorspace_fragment>
  }
`;

// Each lightning channel has genuine triangular surface area so its center can stay several pixels wide on mobile.
function boltGeometry(paths, size) {
  const positions = [];
  const timing = [];
  const sides = 5;
  const tangent = new THREE.Vector3();
  const axisA = new THREE.Vector3();
  const axisB = new THREE.Vector3();
  const reference = new THREE.Vector3(0, 0, 1);
  for (const { points, delay, width, main } of paths) {
    const rows = [];
    for (let at = 0; at < points.length; at++) {
      const point = points[at];
      const t = at / (points.length - 1);
      tangent.subVectors(points[Math.min(points.length - 1, at + 1)], points[Math.max(0, at - 1)]).normalize();
      axisA.crossVectors(tangent, Math.abs(tangent.y) > .8 ? reference : upward).normalize();
      axisB.crossVectors(tangent, axisA).normalize();
      const radius = width * size * (main ? mix(.77, 1.12, t) : mix(1, .18, t));
      const vertices = [];
      for (let around = 0; around < sides; around++) {
        const angle = around * tau / sides;
        vertices.push(point.clone().addScaledVector(axisA, Math.cos(angle) * radius).addScaledVector(axisB, Math.sin(angle) * radius));
      }
      rows.push(vertices);
    }
    for (let at = 0; at < rows.length - 1; at++) {
      const t = at / (rows.length - 1);
      const next = (at + 1) / (rows.length - 1);
      for (let edge = 0; edge < sides; edge++) {
        const adjacent = (edge + 1) % sides;
        for (const vertex of [rows[at][edge], rows[at][adjacent], rows[at + 1][edge], rows[at + 1][edge], rows[at][adjacent], rows[at + 1][adjacent]]) {
          positions.push(vertex.x, vertex.y, vertex.z);
        }
        timing.push(delay, t, delay, t, delay, next, delay, next, delay, t, delay, next);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('timing', new THREE.Float32BufferAttribute(timing, 2));
  return temp(geometry);
}

function boltLayer(paths, width, hex, order, additive = true) {
  const material = new THREE.ShaderMaterial({
    ...shaderBase, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, vertexShader: boltVertex, fragmentShader: boltFragment,
    uniforms: { tint: { value: new THREE.Color(hex) }, clock: { value: 0 }, alpha: { value: 0 } },
  });
  const mesh = new THREE.Mesh(boltGeometry(paths, width), material);
  mesh.renderOrder = order;
  return mesh;
}

export function createCombatVisuals({ sceneAdd, random, burst, camera, groundHeight }) {
  const matrix = new THREE.Object3D();
  function atGround(point, rise = .047) {
    return point.clone().setY((groundHeight?.(point.x, point.z) ?? 0) + rise);
  }
  function floorContact(position, hex, size, duration, mode, power = 1) {
    const decal = signal(atGround(position), hex, mode);
    decal.scale.setScalar(size);
    sceneAdd(decal, duration, (mesh, p, time) => {
      applySignal(mesh, .22 + grow(p * 2.35) * .8, (.58 + smooth(0, .19, p) * .42) * (1 - smooth(.22, 1, p)) * power, time);
    });
  }
  function bladeFlare(position, hex, sx, sy, life, delay = 0, power = 1) {
    const core = mist(position, hex, 1);
    sceneAdd(core, life + delay, (mesh, _, time) => {
      const p = clamp((time - delay) / life, 0, 1);
      const look = time < delay ? 0 : (1 - p) ** 1.65 * power;
      applyMist(mesh, sx * (.68 + p * .63), sy * (.86 + p * .47), look, time, camera);
    });
  }

  function slash(position, direction, combo, hex, scale = 1) {
    const strike = clamp((combo || 1) - 1, 0, 2);
    const [silhouette, filament, tail] = slashShapes[strike];
    const group = new THREE.Group();
    const brush = stroke(silhouette, 0x0b111e, 0, false);
    const ink = stroke(silhouette, hex, 0);
    const arc = stroke(silhouette, hex);
    const vein = stroke(filament, hex);
    const echo = stroke(tail, 0xbcecff);
    brush.renderOrder = 1;
    brush.scale.setScalar(1.07);
    brush.position.y = -.03;
    ink.renderOrder = 2;
    arc.renderOrder = 3;
    vein.renderOrder = 3;
    echo.renderOrder = 4;
    group.add(brush, ink, arc, vein, echo);
    group.position.copy(position).addScaledVector(upward, .38);
    const facing = Math.atan2(direction.x, direction.z);
    group.rotation.y = facing;
    const end = position.clone().addScaledVector(direction, 2.05 * scale).addScaledVector(upward, .61);
    bladeFlare(end, hex, (strike === 2 ? .76 : .48) * scale, .45 * scale, .18, .022, .66);
    const slashSide = new THREE.Vector3(direction.z, 0, -direction.x).multiplyScalar(strike === 1 ? -1 : 1);
    for (let index = 0; index < 3; index++) {
      const sprayAt = end.clone().addScaledVector(slashSide, (index - 1) * .66);
      burst(sprayAt, index === 1 ? 0xeefdff : hex, (strike === 2 ? 7 : 4) + index, 1.8 + index * .68, slashSide, { variant: 'slash' });
    }
    sceneAdd(group, strike === 2 ? .57 : .43, (item, p, time) => {
      const head = .18 + grow(time / (strike === 2 ? .14 : .10)) * .9;
      const field = (1 - smooth(.09, 1, p)) ** 1.32;
      const grace = (1 - smooth(.06, .75, p)) ** 1.60;
      styleStroke(brush, time, head - .03, field * .62);
      styleStroke(ink, time, head, field * .84);
      styleStroke(arc, time, head, field * 1.37);
      styleStroke(vein, time + .13, head - .056, grace * 1.12);
      styleStroke(echo, time + .42, head - .16, field * .67);
      item.scale.setScalar((.88 + grow(p) * .23) * scale);
      item.rotation.y = facing + p * (strike === 1 ? -.15 : .20);
    });
    if (strike === 2) floorContact(position, hex, 3.3 * scale, .61, 2, .57);
  }

  function frost(position, direction, hex) {
    const center = position.clone().addScaledVector(direction, 2.15);
    const plate = signal(atGround(center, .075), hex, 0);
    plate.rotation.y = Math.atan2(direction.x, direction.z);
    plate.scale.set(3.75, 1, 4.60);
    const group = new THREE.Group();
    const shards = new THREE.InstancedMesh(iceShard, iceMaterial.clone(), 34);
    shards.frustumCulled = false;
    const ridge = [];
    const side = new THREE.Vector3(direction.z, 0, -direction.x);
    for (let index = 0; index < shards.count; index++) {
      const step = index / (shards.count - 1);
      const angle = (step - .5) * Math.PI * 1.46;
      const outer = index % 5 !== 0;
      const spread = outer ? 1.84 + random() * 1.13 : .66 + random() * 1.35;
      const world = atGround(center.clone().addScaledVector(direction, Math.cos(angle) * spread * 1.13).addScaledVector(side, Math.sin(angle) * spread));
      const height = .42 + random() * .91 + (index % 6 === 2 ? .63 : 0);
      ridge.push({ world, width: .16 + height * .21, height, angle, delay: .04 + step * .07 + random() * .13, phase: random() * tau });
    }
    const fog = [0, 1, 2].map(index => mist(atGround(center.clone().addScaledVector(side, (index - 1) * 1.56), .42 + index * .04), index === 1 ? 0xccf3ff : 0x7cb8ec, 0));
    group.add(plate, shards, ...fog);
    bladeFlare(atGround(center, .58), 0xa4edff, 2.28, .78, .31, .03, .89);
    let splintered = false;
    sceneAdd(group, 1.28, (_, p, time) => {
      applySignal(plate, .24 + grow(time / .34) * .77, (1 - smooth(.25, 1, p)) * 1.16, time);
      const dissolve = 1 - smooth(.59, 1, p);
      shards.material.opacity = dissolve;
      ridge.forEach(({ world, width, height, delay, angle, phase }, index) => {
        const rise = grow((time - delay) / .18);
        matrix.position.copy(world);
        matrix.scale.set(width * (.56 + rise * .44), Math.max(.001, rise * (dissolve * .47 + .53) * height), width * .82);
        matrix.rotation.set(.24 + Math.sin(angle) * .18, phase, -.27 * Math.cos(angle));
        matrix.updateMatrix();
        shards.setMatrixAt(index, matrix.matrix);
      });
      shards.instanceMatrix.needsUpdate = true;
      fog.forEach((mesh, index) => {
        const pulse = smooth(.04 + index * .035, .20 + index * .06, time) * (1 - smooth(.31, 1, p));
        mesh.position.y = (.45 + p * .35) + (groundHeight?.(mesh.position.x, mesh.position.z) ?? 0);
        applyMist(mesh, 1.68 + p * 1.37, .48 + p * .55, pulse * .68, time + index * .5, camera);
      });
      if (time > .13 && !splintered) {
        splintered = true;
        for (const shift of [-1.82, 0, 1.82]) {
          burst(atGround(center.clone().addScaledVector(direction, 1.19).addScaledVector(side, shift), .41), Math.abs(shift) > 0 ? 0x81dafa : 0xebfdff, 19, 2.8, direction, { variant: 'ice' });
        }
      }
    });
  }

  function fire(position, direction, hex) {
    const root = new THREE.Group();
    const funnel = new THREE.Group();
    const coils = spiralShapes.map((shape, i) => stroke(shape, [0xf64915, 0xff952b, 0xff651e][i], 2, i === 1));
    coils.forEach((mesh, index) => { mesh.renderOrder = index === 1 ? 4 : 3; });
    funnel.add(...coils);
    const plume = mist(new THREE.Vector3(), 0xff8d35, 0, 1);
    const heart = mist(new THREE.Vector3(), 0xffad47, 2);
    const tongue = stroke(fireFront, hex, 2, false);
    tongue.renderOrder = 3;
    const heat = signal(atGround(position), 0xff7427, 1);
    heat.scale.set(2.67, 1, 3.67);
    root.add(funnel, plume, heart, tongue, heat);
    const facing = Math.atan2(direction.x, direction.z);
    const at = position.clone();
    const embersAt = position.clone();
    const marks = [false, false, false, false];
    sceneAdd(root, .99, (_, p, time) => {
      const advance = grow(time / .71);
      at.copy(position).addScaledVector(direction, .92 + advance * 4.24);
      const level = groundHeight?.(at.x, at.z) ?? 0;
      at.y = level;
      const energy = (.29 + .71 * smooth(0, .138, time)) * (1 - smooth(.39, 1, p));
      funnel.position.copy(at);
      funnel.rotation.y = facing - time * 5.6;
      funnel.scale.set(.63 + grow(p * 1.45) * .49, .60 + smooth(0, .36, time) * .44, .64 + grow(p * 1.5) * .54);
      coils.forEach((mesh, index) => styleStroke(mesh, time + index * .23, .36 + grow(time / .19) * .75, energy * (index === 1 ? .61 : 1.34)));
      tongue.position.copy(at).addScaledVector(direction, -.48);
      tongue.rotation.y = facing;
      tongue.scale.setScalar(.73 + advance * .48);
      styleStroke(tongue, time + .7, 1.1, (1 - smooth(.20, .84, p)) * 1.38);
      heat.position.copy(at).addScaledVector(direction, .21);
      heat.position.y = level + .056;
      heat.rotation.y = facing;
      applySignal(heat, .53 + advance * .53, energy * .65, time);
      plume.position.copy(at);
      plume.position.y += 2 + p * .95;
      heart.position.copy(at);
      heart.position.y += .79 + p * .58;
      applyMist(plume, 1.65 + p * 1.37, 1.8 + p * .72, energy * .67, time + 1.4, camera);
      applyMist(heart, .48 + p * .33, .88 + p * .63, energy * .57, time, camera);
      for (let index = 0; index < marks.length; index++) {
        if (marks[index] || time < index * .105) continue;
        marks[index] = true;
        embersAt.copy(at).addScaledVector(upward, .48 + index * .18);
        burst(embersAt, index % 2 ? 0xff742a : 0xffc474, 14, 2.6 + index * .40, direction, { variant: 'ember' });
      }
    });
  }

  function strikeChannels(point, height, seed, direction, mainWidth = .086, branchCount = 4) {
    const side = new THREE.Vector3(direction.z, 0, -direction.x);
    const points = [];
    for (let index = 0; index <= 9; index++) {
      const p = index / 9;
      const wiggle = Math.sin(p * Math.PI) * (.51 + (1 - p) * .23);
      const lead = (1 - p) * .69;
      const sample = point.clone().addScaledVector(direction, lead + (random() - .5) * wiggle);
      sample.addScaledVector(side, (random() - .5) * wiggle * 1.53 + Math.sin(seed) * lead);
      sample.y += height * (1 - p);
      points.push(sample);
    }
    const paths = [{ points, delay: 0, width: mainWidth, main: true }];
    for (let branch = 0; branch < branchCount; branch++) {
      const start = 2 + branch % 4;
      const sign = branch % 2 === 0 ? -1 : 1;
      const split = [points[start]];
      const length = (.28 + random() * .39) * height;
      for (let step = 1; step <= 5; step++) {
        const p = step / 5;
        const node = points[start].clone().addScaledVector(side, sign * (length * p * .67 + (random() - .5) * .36));
        node.addScaledVector(direction, (random() - .5) * .38 + p * .21);
        node.y -= length * p * (.46 + random() * .25);
        split.push(node);
      }
      paths.push({ points: split, delay: .032 + branch * .016 + random() * .02, width: mainWidth * (.44 + random() * .19), main: false });
    }
    for (let branch = 0; branch < (branchCount > 3 ? 4 : 2); branch++) {
      const angle = branch * tau / 4 + seed;
      const branchPoints = [point];
      for (let step = 1; step <= 5; step++) {
        const theta = angle + (random() - .5) * .36;
        const radius = step * (.19 + branch * .023);
        const base = new THREE.Vector3(point.x + Math.cos(theta) * radius, .08 + random() * .04, point.z + Math.sin(theta) * radius);
        branchPoints.push(atGround(base, base.y));
      }
      paths.push({ points: branchPoints, delay: .065 + branch * .015, width: mainWidth * .36, main: false });
    }
    return paths;
  }

  function lightning(position, direction, hex, height, delay, width, area = 1) {
    const at = atGround(position, .093);
    const paths = strikeChannels(at, height, random() * tau, direction, width, height > 2 ? 4 : 2);
    const group = new THREE.Group();
    const halo = boltLayer(paths, 3.1, hex, 1);
    const veilTint = new THREE.Color(hex).lerp(new THREE.Color(0x746bb3), .52);
    const veil = boltLayer(paths, 1.55, veilTint, 2, false);
    const channel = boltLayer(paths, .72, 0xf5f6ff, 3);
    const impact = mist(at.clone().addScaledVector(upward, .24), hex, 1);
    const ellipse = signal(atGround(at, .06), hex, 2);
    ellipse.scale.setScalar(1.82 * area);
    group.add(halo, veil, channel, ellipse, impact);
    let sparked = false;
    sceneAdd(group, .57 + delay, (_, p, time) => {
      const age = time - delay;
      halo.material.uniforms.clock.value = age;
      veil.material.uniforms.clock.value = age;
      channel.material.uniforms.clock.value = age;
      halo.material.uniforms.alpha.value = .12;
      veil.material.uniforms.alpha.value = .72;
      channel.material.uniforms.alpha.value = .88;
      if (age < 0) return;
      const recoil = grow(age / .29);
      const pulse = 1 - smooth(.02, .41, age);
      applyMist(impact, (.65 + recoil * .47) * area, .53 + recoil * .12, pulse * .92, age, camera);
      applySignal(ellipse, .25 + recoil * .77, pulse, age);
      if (age >= .025 && !sparked) {
        sparked = true;
        burst(at.clone().addScaledVector(upward, .22), 0xe3ddff, 22, 3.2, direction, { variant: 'spark' });
      }
    });
  }

  function thunder(position, direction, hex) {
    const side = new THREE.Vector3(direction.z, 0, -direction.x);
    for (let index = 0; index < 3; index++) {
      const at = position.clone().addScaledVector(direction, 2.18 + index * 1.63).addScaledVector(side, index === 0 ? -.22 : index === 1 ? .65 : -.61);
      lightning(at, direction, hex, 4.28 + (index === 1 ? .81 : 0), index * .078, index === 1 ? .076 : .058);
    }
    floorContact(position.clone().addScaledVector(direction, 2.5), hex, 3.22, .69, 2, .53);
  }

  function relic(position, hex) {
    const grounded = atGround(position);
    const gold = hex === 0x91caff ? 0xa8ddff : hex;
    const mantle = new THREE.Group();
    const floor = new THREE.Mesh(floorQuad, visualMaterial(sigilFragment, gold, { clock: 0, alpha: 0, head: 0 }, false));
    floor.position.copy(grounded).addScaledVector(upward, .037);
    floor.renderOrder = 4;
    const counter = new THREE.Mesh(floorQuad, visualMaterial(sigilFragment, gold, { clock: 0, alpha: 0, head: 0 }, false));
    counter.renderOrder = 3;
    counter.position.copy(floor.position).addScaledVector(upward, .026);
    const sealWave = signal(grounded, gold, 3);
    sealWave.scale.setScalar(6.34);
    const beam = mist(grounded.clone().addScaledVector(upward, 1.87), gold, 2, 2);
    const point = mist(grounded.clone().addScaledVector(upward, .43), gold, 1, 4);
    mantle.add(floor, counter, sealWave, beam, point);

    const bell = new THREE.Group();
    if (gold !== 0xa8ddff) {
      const body = new THREE.Mesh(ringedBell, bellBrass.clone());
      const bands = bellRim.clone();
      const base = new THREE.Mesh(bellRidge, bands);
      const upper = new THREE.Mesh(bellRidge, bands);
      upper.position.y = .385;
      upper.scale.setScalar(.66);
      const handle = new THREE.Mesh(bellLoop, bands);
      handle.position.y = .867;
      const clapper = new THREE.Mesh(bellCore, bands);
      clapper.position.y = -.067;
      const crest = new THREE.Mesh(bellCore, bands);
      crest.position.set(0, .356, .36);
      crest.scale.set(.56, .78, .63);
      bell.add(body, base, upper, handle, clapper, crest);
      mantle.add(bell);
    }
    let dissolved = false;
    sceneAdd(mantle, 1.36, (_, p, time) => {
      const strike = smooth(.11, .23, time) * (1 - smooth(.31, .86, time));
      const outward = grow(time / .56);
      const etch = 1 - smooth(.48, 1, p);
      floor.scale.setScalar(2.78 + outward * 3.22);
      floor.rotation.y = -.34 - time * .72;
      styleStroke(floor, time, .26 + grow(time / .239) * .83, etch * .96);
      counter.scale.setScalar(1.01 + outward * 2.22);
      counter.rotation.y = .75 + time * 1.32;
      styleStroke(counter, time + .69, .43 + grow(time / .21) * .63, etch * .69);
      applySignal(sealWave, .18 + outward * .84, .22 * etch + strike * .58, time);
      applyMist(beam, .74 + p * .79, 2.76 + p * .81, strike * .71, time, camera);
      applyMist(point, 1.3 + p * .71, .88 + p * .47, etch * (.26 + strike * .72), time, camera);
      if (bell.children.length > 0) {
        const bellOpacity = smooth(0, .15, time) * (1 - smooth(.69, 1, p));
        bell.position.copy(grounded).addScaledVector(upward, 1.63 + grow(p * 2.4) * .37);
        bell.rotation.set(Math.sin(time * 18.2) * .29 * (1 - p), time * 1.42, Math.sin(time * 14.7 + .6) * .22 * (1 - p));
        bell.scale.setScalar(.54 + grow(time / .37) * .58);
        for (const part of bell.children) part.material.opacity = bellOpacity;
      }
      if (!dissolved && time >= .21) {
        dissolved = true;
        burst(grounded.clone().addScaledVector(upward, 1.02), gold, 47, 3.68, null, { variant: 'seal' });
        burst(grounded.clone().addScaledVector(upward, .61), 0xffffd5, 27, 1.78, null, { variant: 'spark' });
      }
    });
  }

  function charge(position, hex) {
    const root = new THREE.Group();
    const ground = atGround(position, .08);
    const motif = new THREE.Mesh(floorQuad, visualMaterial(sigilFragment, hex, { clock: 0, alpha: 0, head: 0 }));
    motif.position.copy(ground);
    const veil = mist(ground.clone().addScaledVector(upward, .73), hex, 1);
    root.add(motif, veil);
    burst(ground.clone().addScaledVector(upward, .57), hex, 21, 1.72, null, { variant: 'inward' });
    sceneAdd(root, .36, (_, p, time) => {
      motif.rotation.y = .31 - p * .46;
      motif.scale.setScalar(1.64 - grow(p) * .72);
      styleStroke(motif, time, .16 + grow(p * 2.1) * .88, smooth(0, .27, p) * (1 - smooth(.44, 1, p)) * .79);
      applyMist(veil, .8 - p * .14, 1.15 - p * .4, smooth(.06, .49, p) * (1 - smooth(.64, 1, p)) * .81, time, camera);
    });
  }

  function impact(position, hex, strong = false, direction = upward) {
    const swish = slashShapes[1][1];
    const flash = stroke(swish, hex);
    const angle = Math.atan2(direction.x, direction.z);
    flash.position.copy(position);
    flash.rotation.set(-Math.PI * .37, angle, strong ? .28 : -.25);
    flash.renderOrder = 6;
    sceneAdd(flash, strong ? .22 : .16, (item, p, time) => {
      item.scale.setScalar((strong ? .39 : .28) * (.7 + grow(p) * .62));
      styleStroke(item, time, .89 + p * .19, (1 - p) ** 1.6);
    });
    if (strong) {
      const inkFlash = stroke(slashShapes[0][1], 0x0b101d, 0, false);
      inkFlash.position.copy(position);
      inkFlash.rotation.set(-Math.PI * .42, angle + .5, -.42);
      inkFlash.renderOrder = 5;
      sceneAdd(inkFlash, .24, (item, p, time) => {
        item.scale.setScalar(.44 * (.76 + grow(p) * .56));
        styleStroke(item, time, .86 + p * .2, (1 - p) ** 1.45 * .82);
      });
    }
    bladeFlare(position, hex, strong ? .89 : .52, strong ? .72 : .39, strong ? .22 : .14, 0, strong ? .89 : .57);
    if (strong) burst(position, 0xffffd5, 8, 2.55, direction, { variant: 'spark' });
  }

  function enemyStrike(position, radius, hex, heavy, options = {}) {
    const impactHex = options.tint ?? (heavy ? 0xff9b92 : 0xffab94);
    floorContact(position, impactHex, radius * (heavy ? 1.14 : 1), heavy ? .83 : .49, heavy ? 2 : 3, heavy ? 1.2 : .77);
    bladeFlare(atGround(position, .22), impactHex, radius * .79, heavy ? 1.08 : .63, heavy ? .4 : .23, .015, heavy ? .96 : .65);
    burst(atGround(position, .24), heavy ? 0xffbeac : 0xffb69d, heavy ? 54 : 20, heavy ? 4.63 : 2.7, null, { variant: 'spark' });
    if (!heavy) return;
    const turn = random() * tau;
    const line = new THREE.Vector3(Math.cos(turn), 0, Math.sin(turn));
    for (let index = 0; index < 3; index++) {
      const phase = index * tau / 3 + turn;
      const offset = new THREE.Vector3(Math.cos(phase), 0, Math.sin(phase));
      const at = position.clone().addScaledVector(offset, radius * .60);
      lightning(at, line, hex, 1.36 + index * .28, .04 + index * .031, .072, .78);
    }
  }

  function tideWave(position, radius, returning = false) {
    const sea = returning ? 0x3a90a5 : 0x69beb4;
    const crest = new THREE.Mesh(floorQuad, visualMaterial(tideFragment, sea, { clock: 0, head: .12, alpha: 0, mode: returning ? 1 : 0 }));
    crest.position.copy(atGround(position, .087));
    crest.scale.setScalar(radius * 1.31);
    crest.renderOrder = 4;
    sceneAdd(crest, returning ? .71 : .77, (mesh, p, time) => {
      const start = returning ? .78 : .11;
      const end = returning ? .19 : .88;
      styleStroke(mesh, time, mix(start, end, grow(p)), (1 - p) ** 1.3 * .88);
    });
    const rotation = random() * tau;
    for (let arc = 0; arc < 5; arc++) {
      const angle = rotation + arc * tau / 5;
      const vector = new THREE.Vector3(Math.cos(angle), .05, Math.sin(angle));
      const offset = atGround(position.clone().addScaledVector(vector, radius * (returning ? .76 : .48)), .32);
      burst(offset, arc % 2 ? 0xa4ebde : 0xf0f6dd, returning ? 4 : 6, 2.3, vector, { variant: 'slash' });
      if (!returning && arc % 2 === 0) bladeFlare(offset, sea, radius * .42, .59, .42, .04 + arc * .016, .64);
    }
  }

  function reactionWave(position, radius, color, mode, duration, delay = 0) {
    const ink = mode === 3 || mode === 4;
    const wave = new THREE.Mesh(floorQuad, visualMaterial(reactionFragment, color,
      { clock: 0, alpha: 0, head: 0, mode }, !ink));
    wave.position.copy(atGround(position, ink ? .105 : .083));
    wave.rotation.y = random() * tau;
    wave.scale.setScalar(radius * 1.09);
    wave.renderOrder = ink ? 5 : 3;
    sceneAdd(wave, duration + delay, (mesh, _, time) => {
      const p = clamp((time - delay) / duration, 0, 1);
      const alpha = time < delay ? 0 : (1 - smooth(.15, 1, p)) * (ink ? .91 : .94);
      styleStroke(mesh, time, .13 + grow(p * 1.46) * .83, alpha);
    });
  }

  function steamBlast(position, radius) {
    reactionWave(position, radius, 0xf5a076, 0, .96);
    bladeFlare(atGround(position, .51), 0xffe8d7, radius * .83, .92, .26, 0, .94);
    const group = new THREE.Group();
    const angleOffset = random() * tau;
    const puffs = Array.from({ length: 6 }, (_, index) => {
      const angle = angleOffset + index * tau / 6 + (random() - .5) * .38;
      const direction = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
      const tone = index % 3 === 1 ? 0xe0b697 : 0xc3deeb;
      const mesh = mist(position, tone);
      group.add(mesh);
      const impact = atGround(position.clone().addScaledVector(direction, radius * .64), .29);
      burst(impact, index % 2 ? 0xff8247 : 0xffd8a6, 7, 3.05, direction, { variant: 'ember' });
      return { mesh, direction, volume: .75 + random() * .49, delay: index * .037 };
    });
    sceneAdd(group, 1.33, (_, p, time) => {
      for (const { mesh, direction, volume, delay } of puffs) {
        const age = Math.max(0, time - delay);
        const spread = grow(age / .68);
        const fog = smooth(.02, .16, age) * (1 - smooth(.31, 1.19, age));
        mesh.position.copy(position).addScaledVector(direction, (.15 + spread * .65) * radius);
        mesh.position.y = (groundHeight?.(mesh.position.x, mesh.position.z) ?? 0) + .28 + p * 1.48 * volume;
        applyMist(mesh, (.66 + spread * 1.65) * volume, (.49 + p * 1.12) * volume, fog * .73, age, camera);
      }
    });
  }

  function frostBreak(position, radius) {
    reactionWave(position, radius, 0x61c6ff, 1, .78);
    const impact = atGround(position, .38);
    bladeFlare(impact, 0xdbf5ff, 1.88, 1.24, .35, 0, .94);
    const shards = new THREE.InstancedMesh(iceShard, iceMaterial.clone(), 12);
    shards.material.depthWrite = false;
    shards.frustumCulled = false;
    const offset = random() * tau;
    const paths = Array.from({ length: shards.count }, (_, index) => {
      const angle = offset + index * tau / shards.count;
      return { direction: new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle)), angle, delay: random() * .12, height: .47 + random() * .61 };
    });
    burst(impact, 0xc1f0ff, 29, 4.25, null, { variant: 'ice' });
    sceneAdd(shards, .88, (_, p, time) => {
      shards.material.opacity = 1 - smooth(.41, 1, p);
      paths.forEach(({ angle, direction, delay, height }, index) => {
        const age = clamp((time - delay) / .75, 0, 1);
        const travel = grow(age);
        matrix.position.copy(impact).addScaledVector(direction, radius * (.14 + .59 * travel));
        matrix.position.y = (groundHeight?.(matrix.position.x, matrix.position.z) ?? 0) + .14 + Math.sin(Math.PI * age) * (height + .52);
        matrix.rotation.set(age * 5.1, angle + age * 1.9, angle * .39 + age * 2.1);
        const size = (.26 + height * .17) * smooth(0, .15, age) * (1 - age * .45) + .002;
        matrix.scale.set(size, size * 2.75, size);
        matrix.updateMatrix();
        shards.setMatrixAt(index, matrix.matrix);
      });
      shards.instanceMatrix.needsUpdate = true;
    });
  }

  function fallingJudgment(position, radius, shadow = false) {
    const color = shadow ? 0x9fa1ff : 0xe77255;
    const angle = random() * tau;
    const turn = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
    reactionWave(position, radius, color, shadow ? 5 : 2, shadow ? .66 : .75);
    lightning(position, turn, color, shadow ? 2.92 : 5.62, shadow ? .035 : 0, shadow ? .066 : .115, shadow ? .76 : 1.15);
    if (!shadow) burst(atGround(position, .21), 0xff9c63, 16, 3.25, null, { variant: 'ember' });
  }

  function inkImpact(position, radius, execution) {
    const color = execution ? 0xcf5647 : 0xffdf9d;
    reactionWave(position, radius, color, execution ? 4 : 3, execution ? .97 : .61);
    if (execution) reactionWave(position, radius * .77, 0x892c42, 4, .61, .095);
    burst(atGround(position, .87), color, execution ? 38 : 21, execution ? 4.65 : 3.02, null, { variant: 'seal' });
    const strike = new THREE.Mesh(billboardQuad, visualMaterial(executionFragment, color,
      { clock: 0, head: 0, alpha: 0 }, false));
    strike.material.depthTest = false;
    strike.renderOrder = 7;
    const axis = new THREE.Vector3(0, 0, 1);
    sceneAdd(strike, execution ? .64 : .3, (mesh, p, time) => {
      mesh.position.copy(atGround(position, execution ? 2.9 : 1.73));
      mesh.quaternion.copy(camera.quaternion);
      mesh.rotateOnAxis(axis, execution ? -.31 + p * .06 : .75 + p * .16);
      mesh.scale.set((execution ? 3.42 : 1.89) * (1 - p * .20), execution ? 5.14 : 2.57, 1);
      styleStroke(mesh, time, .09 + grow(time * (execution ? 9 : 18)), (1 - smooth(.13, 1, p)) * .97);
    });
  }

  function convergingSwords(position, radius) {
    reactionWave(position, radius, 0x76bdea, 5, .84);
    const swords = new THREE.InstancedMesh(spiritSword, spiritSwordMaterial.clone(), 6);
    swords.frustumCulled = false;
    swords.renderOrder = 5;
    const target = atGround(position, .53);
    const direction = new THREE.Vector3();
    const angleOffset = random() * tau;
    let landed = false;
    sceneAdd(swords, 1.05, (_, p, time) => {
      swords.material.opacity = (1 - smooth(.73, 1, p)) * .98;
      for (let index = 0; index < swords.count; index++) {
        const delay = index * .036;
        const age = Math.max(0, time - delay);
        const orbit = angleOffset + index * tau / swords.count + age * 1.54;
        const drop = smooth(.26, .66, age);
        const arrive = smooth(0, .14, age);
        const ring = radius * (.87 - drop * .76);
        matrix.position.set(target.x + Math.cos(orbit) * ring, target.y + .91 + 2.49 * (1 - drop), target.z + Math.sin(orbit) * ring);
        direction.subVectors(target, matrix.position).normalize();
        matrix.quaternion.setFromUnitVectors(upward, direction);
        matrix.rotateY(orbit * .7);
        matrix.scale.setScalar(.001 + .98 * arrive);
        matrix.updateMatrix();
        swords.setMatrixAt(index, matrix.matrix);
      }
      swords.instanceMatrix.needsUpdate = true;
      if (time > .6 && !landed) {
        landed = true;
        bladeFlare(target, 0xbefaff, 1.25, 1.36, .27, 0, .98);
        burst(target, 0xc2f4ff, 28, 3.65, null, { variant: 'slash' });
      }
    });
  }

  function reaction(position, kind, radius = 3.4) {
    if (kind === 'steam') steamBlast(position, radius);
    else if (kind === 'shatter') frostBreak(position, radius);
    else if (kind === 'judgment' || kind === 'shadow') fallingJudgment(position, radius, kind === 'shadow');
    else if (kind === 'parry' || kind === 'execution') inkImpact(position, radius, kind === 'execution');
    else if (kind === 'swords') convergingSwords(position, radius);
  }

  const afterimageRobe = new THREE.ConeGeometry(.38, 1.38, 6);
  const afterimageHead = new THREE.OctahedronGeometry(.21, 0);

  function dash(position, direction, hex) {
    for (let i = 0; i < 4; i++) {
      burst(position.clone().addScaledVector(direction, i * .72).addScaledVector(upward, .28), hex, 8, 1.48, direction, { variant: 'slash' });
    }
    const facing = Math.atan2(direction.x, direction.z);
    for (let index = 0; index < 3; index++) {
      const ghost = new THREE.Group();
      const tint = index === 0 ? 0x162236 : hex;
      const mat = new THREE.MeshBasicMaterial({
        color: tint, transparent: true, opacity: 0, depthWrite: false, toneMapped: false,
        blending: index === 0 ? THREE.NormalBlending : THREE.AdditiveBlending,
      });
      const robe = new THREE.Mesh(afterimageRobe, mat);
      robe.position.y = .72;
      const head = new THREE.Mesh(afterimageHead, mat);
      head.position.y = 1.46;
      const blade = new THREE.Mesh(spiritSword, mat);
      blade.position.set(.26, .95, -.08);
      blade.rotation.set(.42, 0, -.36);
      blade.scale.setScalar(.82);
      ghost.add(robe, head, blade);
      ghost.position.copy(atGround(position.clone().addScaledVector(direction, index * .85), .05));
      ghost.rotation.y = facing;
      ghost.renderOrder = 4;
      const delay = index * .045;
      sceneAdd(ghost, .38 + delay, (item, _, time) => {
        const age = Math.max(0, time - delay) / .38;
        const alpha = time < delay ? 0 : (1 - smooth(0, 1, age)) * (index === 0 ? .52 : .44 - index * .07);
        mat.opacity = alpha;
        item.scale.set(1 - age * .18, 1 + age * .08, 1 + age * .35);
      });
    }
    const trail = mist(position.clone().addScaledVector(direction, .8).addScaledVector(upward, .36), hex, 0);
    sceneAdd(trail, .39, (mesh, p, time) => {
      applyMist(mesh, 1.4 + p * .59, .46 + p * .38, (1 - p) ** 1.45 * .67, time, camera);
    });
  }

  function elementAttack(position, direction, kind, hex) {
    if (kind === 'fire') fire(position, direction, hex);
    else if (kind === 'thunder') thunder(position, direction, hex);
    else frost(position, direction, hex);
  }
  return { slash, charge, dash, relic, impact, enemyStrike, tideWave, elementAttack, reaction };
}
