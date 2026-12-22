// BusyRanks website: central London in 3D. Map data © OpenStreetMap contributors, ODbL. three.js, MIT.
export async function city(canvas,D,load){
const T=window.THREE,calm=false,rest=()=>new Promise(r=>setTimeout(r));
const raw=(s,A)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new A(u.buffer)};
const NAMES=D.names,SAME=(()=>{const k=n=>n.toLowerCase().replace(/[’'.]/g,'').replace(/\bsaint\b/g,'st').replace(/\s+/g,' ').trim(),m=new Map();return NAMES.map((n,i)=>{const q=k(n);if(!m.has(q)||/[’']/.test(n)&&!/[’']/.test(NAMES[m.get(q)]))m.set(q,i);return q}).map(q=>m.get(q))})(),nx=raw(D.nodes,Int16Array),lk=raw(D.links,Uint16Array),pr=raw(D.pts,Int16Array);
// Metres. x = east, z = south, from the middle of the map.
const NODES=[];for(let i=0;i<nx.length;i+=2)NODES.push([nx[i]/4,-nx[i+1]/4]);
const LINKS=[];{let k=0;for(let i=0;i<lk.length;i+=5){const n=lk[i+4],p=[];for(let j=0;j<n;j++,k+=2)p.push([pr[k]/4,-pr[k+1]/4]);let len=0;for(let j=1;j<n;j++)len+=Math.hypot(p[j][0]-p[j-1][0],p[j][1]-p[j-1][1]);const f=lk[i+3];LINKS.push({a:lk[i],b:lk[i+1],s:SAME[lk[i+2]],c:f&7,d:f>>3&3,br:f&32,round:f&128,p,len})}}
const PLACES=D.places.map(([name,x,y,s,kind])=>({name:kind==='station'?name+' station':name,x,z:-y,s:SAME[s],kind}));
const river=[];for(let i=0;i<D.river.length;i+=2)river.push([D.river[i],-D.river[i+1]]);

/* London has several roads of the same name. Only the longest one in a cluster of its own is asked about. */
const TWINS=new Set();{const by=new Map();LINKS.forEach((l,i)=>{l.nm=l.s;if(l.s){if(!by.has(l.s))by.set(l.s,[]);by.get(l.s).push(i)}});
 for(const[s,ls]of by){const left=new Set(ls),groups=[];while(left.size){const q=[left.values().next().value],g=[];left.delete(q[0]);while(q.length){const i=q.pop(),A=LINKS[i].p;g.push(i);for(const j of[...left]){const B=LINKS[j].p;if([A[0],A.at(-1)].some(a=>[B[0],B.at(-1)].some(b=>Math.hypot(a[0]-b[0],a[1]-b[1])<170))){left.delete(j);q.push(j)}}}groups.push([g,g.reduce((n,i)=>n+LINKS[i].len,0)])}
  if(groups.length>1){groups.sort((a,b)=>b[1]-a[1]);if(groups[1][1]>60)TWINS.add(s);for(const[g]of groups.slice(1))for(const i of g)LINKS[i].s=0}}}

/* streets, and the ways between them */
const ST=NAMES.map((name,i)=>({name,i,links:[],len:0,c:9,x0:1e9,x1:-1e9,z0:1e9,z1:-1e9}));
const OUT=NODES.map(()=>[]); // moves: +n = link n-1 forwards, -n = backwards
LINKS.forEach((l,i)=>{if(l.s){const s=ST[l.s];s.links.push(i);s.len+=l.len;s.c=Math.min(s.c,l.c);for(const[x,z]of l.p){s.x0=Math.min(s.x0,x);s.x1=Math.max(s.x1,x);s.z0=Math.min(s.z0,z);s.z1=Math.max(s.z1,z)}}if(l.d&1)OUT[l.a].push(i+1);if(l.d&2)OUT[l.b].push(-i-1)});
const BAN=new Set();for(let i=0;i<D.ban.length;i+=2)BAN.add(D.ban[i]*1e5+D.ban[i+1]);
const LONG=D.seq||[];
const L=m=>LINKS[Math.abs(m)-1],endOf=m=>m>0?L(m).b:L(m).a,WEIGHT=[1,1.05,1.15,1.35];
function route(from,to){ // bans that run over several roads: go round again without the turn that broke one
  const no=new Set();for(let k=0;k<12;k++){const w=route1(from,to,no);if(!w)return null;let hit=0;const s=','+w.join()+',';for(const q of LONG)if(s.includes(','+q.join()+',')){no.add(q.at(-2)*1e5+q.at(-1));hit=1}if(!hit)return w}return null;
}
function route1(from,to,no){ // the shortest way a car may go, by the map: one-way streets and banned turns count
  const best=new Map(),prev=new Map(),heap=[],push=(c,m)=>{let i=heap.length;heap.push([c,m]);while(i){const p=i-1>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p}},pop=()=>{const r=heap[0],e=heap.pop();if(heap.length){heap[0]=e;let i=0;for(;;){let k=2*i+1;if(k>=heap.length)break;if(k+1<heap.length&&heap[k+1][0]<heap[k][0])k++;if(heap[i][0]<=heap[k][0])break;[heap[k],heap[i]]=[heap[i],heap[k]];i=k}}return r};
  const add=(c,m,p)=>{if(c<(best.get(m)??1e9)){best.set(m,c);prev.set(m,p);push(c,m)}},cost=m=>L(m).len*WEIGHT[L(m).c];
  for(const m of OUT[from])add(cost(m),m,0);
  while(heap.length){const[c,m]=pop();if(c>best.get(m))continue;const n=endOf(m);if(n===to){const w=[];for(let k=m;k;k=prev.get(k))w.push(k);return w.reverse()}for(const k of OUT[n])if(k!==-m&&!BAN.has(m*1e5+k)&&!no.has(m*1e5+k))add(c+cost(k),k,m)}
  return null;
}
const lineOf=ms=>{const o=[];for(const m of ms){const p=m>0?L(m).p:[...L(m).p].reverse();for(const q of p)if(!o.length||Math.hypot(q[0]-o.at(-1)[0],q[1]-o.at(-1)[1])>.4)o.push(q)}return o};
const segDist=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/((dx*dx+dz*dz)||1)));return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)};
const toStreet=(s,x,z)=>{let d=1e9;for(const i of ST[s].links){const p=LINKS[i].p;for(let j=1;j<p.length;j++)d=Math.min(d,segDist(x,z,p[j-1],p[j]))}return d};
// Only junctions a car can both reach and leave.
const OPEN=(()=>{const hub=(()=>{let b=0,d=1e9;NODES.forEach((q,n)=>{const e=Math.hypot(...q);if(e<d&&OUT[n].length>2){d=e;b=n}});return b})(),IN=NODES.map(()=>[]);OUT.forEach((ms,n)=>{for(const m of ms)IN[endOf(m)].push(n)});const sweep=f=>{const s=new Set([hub]),q=[hub];while(q.length)for(const k of f(q.pop()))if(!s.has(k)){s.add(k);q.push(k)}return s},a=sweep(n=>OUT[n].map(endOf)),b=sweep(n=>IN[n]);return n=>a.has(n)&&b.has(n)})();
for(const p of PLACES){let d=1e9;for(const i of ST[p.s].links){const l=LINKS[i];if(!l.d)continue;for(const n of[l.a,l.b]){const e=Math.hypot(NODES[n][0]-p.x,NODES[n][1]-p.z);if(e<d&&OPEN(n)){d=e;p.n=n}}}
  if(p.n===undefined||d>160){d=1e9;NODES.forEach((q,n)=>{const e=Math.hypot(q[0]-p.x,q[1]-p.z);if(e<d&&OPEN(n)){d=e;p.n=n}})}}

/* ---------- 3D ---------- */
if(!document.createElement('canvas').getContext('webgl2'))throw 'no webgl2';
const R=new T.WebGLRenderer({canvas:canvas,antialias:true,powerPreference:'high-performance'});R.setPixelRatio(Math.min(devicePixelRatio,2));
const scene=new T.Scene(),cam=new T.PerspectiveCamera(42,1,10,20000),SKY=new T.Color('#10172b');scene.background=SKY;
const U={uT:{value:0},uNear:{value:0},uMin:{value:6},uFog:{value:1/9000},uSky:{value:SKY},uPx:{value:1},uCut:{value:0}};
const FOG='uniform float uFog;uniform vec3 uSky;vec3 fog(vec3 c,float d){return mix(uSky,c,exp(-pow(d*uFog,1.6)));}';
const sm=(vertexShader,fragmentShader,o={})=>new T.ShaderMaterial({uniforms:{...U,...o.u},vertexShader,fragmentShader:'precision highp float;'+FOG+fragmentShader,side:T.DoubleSide,...o.m});
const flat=(pts,y,m)=>{const g=new T.ShapeGeometry(new T.Shape(pts.map(p=>new T.Vector2(p[0],-p[1]))));g.rotateX(-Math.PI/2);g.translate(0,y,0);const o=new T.Mesh(g,m);scene.add(o);return o};
const VW='varying vec3 w;varying float vd;void main(){w=position;vec4 p=modelViewMatrix*vec4(position,1.);vd=-p.z;gl_Position=projectionMatrix*p;}';
{const g=new T.PlaneGeometry(40000,40000);g.rotateX(-Math.PI/2);g.translate(0,-3,0);scene.add(new T.Mesh(g,sm(VW,'varying vec3 w;varying float vd;uniform float uNear;void main(){vec2 g=abs(fract(w.xz/1.6)-.5);float l=smoothstep(.47,.5,max(g.x,g.y))*smoothstep(160.,40.,vd);gl_FragColor=vec4(fog(mix(vec3(.043,.052,.078),vec3(.115,.12,.138)-l*.03,uNear),vd),1.);}')))}
flat(river,-1,sm(VW,'varying vec3 w;varying float vd;uniform float uT;void main(){float a=sin(w.x*.05+uT*.7+sin(w.z*.031)*2.)*sin(w.z*.043-uT*.5);vec3 c=vec3(.05,.165,.32)+vec3(.05,.10,.14)*smoothstep(.55,1.,a);gl_FragColor=vec4(fog(c,vd),1.);}'));
for(const k in D.parks){const p=D.parks[k],q=[];for(let i=0;i<p.length;i+=2)q.push([p[i],-p[i+1]]);flat(q,k[0]==='B'?-1.6:-.8,sm(VW,'varying vec3 w;varying float vd;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}void main(){vec2 g=w.xz/17.,i=floor(g);float t=smoothstep(.46,.3,length(fract(g)-.5+(h(i)-.5)*.2))*step(.35,h(i+3.));gl_FragColor=vec4(fog(mix(vec3(.05,.105,.075),vec3(.075,.165,.10),t),vd),1.);}'))}

/* roads: one mesh; each street's colour comes from a small table, so any of them can light up at once */
const SW=64,SH=Math.ceil(NAMES.length/SW),state=new Uint8Array(SW*SH*4),stTex=new T.DataTexture(state,SW,SH);stTex.needsUpdate=true;
const paint=(s,v)=>{if(s){state[s*4]=v;stTex.needsUpdate=true}};
const WIDE=[15,12.5,10,7.5];
function ribbon(lines){ // [{p,s,c}] -> geometry
  let n=0,t=0;for(const l of lines){n+=l.p.length*2;t+=(l.p.length-1)*6}
  const pos=new Float32Array(n*3),nor=new Float32Array(n*4),inf=new Float32Array(n*3),ix=new Uint32Array(t);let v=0,k=0;
  for(const l of lines){const p=l.p;let along=0;for(let i=0;i<p.length;i++){const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],c=p[i];let dx=b[0]-a[0],dz=b[1]-a[1],m=Math.hypot(dx,dz)||1;dx/=m;dz/=m;let w=1;if(i&&i<p.length-1){const ex=c[0]-a[0],ez=c[1]-a[1],em=Math.hypot(ex,ez)||1;w=Math.min(1.6,1/Math.max(.4,(ex*dx+ez*dz)/em))}if(i)along+=Math.hypot(c[0]-a[0],c[1]-a[1]);
      const cap=i===0?-1:i===p.length-1?1:0;for(const s of[-1,1]){pos.set([c[0]+dx*cap*2,l.y??(.5-l.c*.1),c[1]+dz*cap*2],v*3);nor.set([-dz*w*s,dx*w*s,s,along],v*4);inf.set([l.s||0,l.c,l.len||0],v*3);v++}
      if(i){ix.set([v-4,v-3,v-2,v-3,v-1,v-2],k);k+=6}}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('nor',new T.BufferAttribute(nor,4));g.setAttribute('inf',new T.BufferAttribute(inf,3));g.setIndex(new T.BufferAttribute(ix,1));return g}
const roadV=`attribute vec4 nor;attribute vec3 inf;uniform float uMin,uWide;uniform sampler2D uSt;varying float vd,vS,vC,vA,vK,vH,vL;void main(){float c=inf.y;float st=floor(texture2D(uSt,(vec2(mod(inf.x,${SW}.),floor(inf.x/${SW}.))+.5)/vec2(${SW}.,${SH}.)).r*255.+.5);
 float half_=c<.5?7.5:c<1.5?6.25:c<2.5?5.:3.75;float k=c<.5?1.:c<1.5?.8:c<2.5?.55:.3;if(st>1.5)k=1.9;else if(st>.5)k=max(k,.75);half_=max(half_,uMin*k)*uWide;vec3 p=position;p.xz+=nor.xy*half_;p.y+=st>.5?.35:0.;vS=nor.z;vA=nor.w;vL=inf.z;vC=c;vK=st;vH=half_;vec4 q=modelViewMatrix*vec4(p,1.);vd=-q.z;gl_Position=projectionMatrix*q;}`;
const roadM=sm(roadV,`uniform float uT,uNear;varying float vd,vS,vC,vA,vK,vH,vL;void main(){vec3 far=vC<.5?vec3(.50,.55,.66):vC<1.5?vec3(.36,.40,.50):vC<2.5?vec3(.27,.31,.40):vec3(.17,.20,.275);
 vec3 near=vec3(.095,.105,.135);float e=abs(vS)*vH,ok=step(11.,min(vA,vL-vA));near+=ok*vec3(.55)*step(vC,2.5)*smoothstep(.16,.08,e)*step(.5,fract(vA/9.));near+=ok*vec3(.42,.34,.02)*step(vH-.6,e)*step(e,vH-.42);near+=vec3(.05)*step(vH-.3,e);
 vec3 c=mix(far,near,uNear);float tint=mix(1.,.16+.84*smoothstep(vH-1.1,vH-.5,e),uNear);if(vK>3.5)c=mix(near,vec3(1.,.33,.29),tint);else if(vK>2.5)c=mix(near,vec3(.18,.86,.40),tint);else if(vK>1.5)c=mix(vec3(1.,.84,.04),vec3(1.),.35+.35*sin(uT*5.));else if(vK>.5)c=mix(vec3(.93,.72,.12),near+vec3(.16,.115,.0),uNear);gl_FragColor=vec4(fog(c,vd*(vK>1.5?.3:1.)),1.);}`,{u:{uSt:{value:stTex},uWide:{value:1}}});
const roads=new T.Mesh(ribbon([...LINKS].sort((a,b)=>b.c-a.c)),roadM);roads.frustumCulled=false;scene.add(roads);
const topM=roadM.clone();topM.uniforms=roadM.uniforms;topM.depthTest=false;topM.transparent=true;topM.fragmentShader=roadM.fragmentShader.replace('void main(){','void main(){if(vK<.5||uNear>.6)discard;');const litRoads=new T.Mesh(roads.geometry,topM);litRoads.frustumCulled=false;litRoads.renderOrder=1;scene.add(litRoads);load(.62);await rest();

/* buildings: real footprints and heights. The lit windows are only decoration. */
const bM=sm('varying vec3 w;varying float vd;void main(){w=position;vec4 p=modelViewMatrix*vec4(position,1.);vd=-p.z;gl_Position=projectionMatrix*p;}',
`varying vec3 w;varying float vd;uniform float uNear,uCut;float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
void main(){if(vd<uCut&&w.y>2.5)discard;vec3 n=normalize(cross(dFdx(w),dFdy(w)));if(!gl_FrontFacing&&n.y<-.5)n=-n;float up=abs(n.y);float hi=clamp(w.y/110.,0.,1.);vec3 c;
 if(up>.5){float v=h(floor(w.xz/38.));c=mix(vec3(.088,.104,.146),vec3(.15,.172,.228),v*.6+hi);c+=vec3(.10,.13,.19)*hi;}
 else{float an=floor(atan(n.x,-n.z)*120.+.5)/120.;vec2 t=vec2(cos(an),sin(an));float l=.5+.5*dot(normalize(vec2(-.6,.8)),n.xz);c=mix(vec3(.050,.058,.082),vec3(.12,.135,.175),l)*(.75+.5*hi);
  vec2 cell=floor(w.xz/47.);float a=dot(w.xz-cell*47.,t)+31.;vec2 g=vec2(a/3.1,w.y/3.4),i=floor(g),f=fract(g);float fw=max(fwidth(g.x),fwidth(g.y));float blk=h(cell+7.);float on=step(1.-.12-blk*.32,h(i+blk*91.));
  vec2 b=smoothstep(vec2(.20,.22),vec2(.26,.28),f)*smoothstep(vec2(.80,.84),vec2(.74,.78),f);float m=b.x*b.y;vec3 lit=mix(vec3(1.,.72,.36),vec3(.86,.90,1.),step(.78,blk));float av=(.12+blk*.32)*.46;
  float glow=mix(on*m*(.55+.45*h(i+5.)),av,smoothstep(.35,.9,fw));c+=lit*glow*(1.05+.35*hi);c=mix(c,c*.72+vec3(.012),m*(1.-on)*(1.-smoothstep(.35,.9,fw)));
  c+=vec3(1.,.70,.38)*.42*smoothstep(4.4,3.6,w.y)*step(.45,h(floor(vec2(a/7.,1.))+blk*13.))*step(.08,fract(a/7.))*uNear;}
 c*=mix(1.55,1.15,uNear);gl_FragColor=vec4(fog(c,vd),1.);}`,{m:{extensions:{derivatives:true}}});
const town=[];
{const h=raw(D.bh,Int16Array),d=raw(D.bd,Int8Array),cells=new Map();let k=0;
 for(let i=0,n=0;i<h.length;i+=5,n++){let x=h[i],y=h[i+1];const m=h[i+2],H=h[i+3]/10,B=h[i+4]/10,p=[new T.Vector2(x/2,-y/2)];for(let j=1;j<m;j++,k+=2){x+=d[k];y+=d[k+1];p.push(new T.Vector2(x/2,-y/2))}
  let ar=0;for(let j=0;j<m;j++){const a=p[j],b=p[(j+1)%m];ar+=a.x*b.y-b.x*a.y}const key=Math.floor(p[0].x/1500)+','+Math.floor(p[0].y/1500);let c=cells.get(key);if(!c)cells.set(key,c=[]);c.push({p,m,B,H,k:Math.abs(ar)/2+H*H*.8});
  if(n%2500===0){load(.62+.33*i/h.length);await rest()}}
 for(const list of cells.values()){list.sort((a,b)=>b.k-a.k);const c={v:[],f:[]};let few=0;list.forEach(({p,m,B,H},n)=>{const o=c.v.length/3;for(const q of p)c.v.push(q.x,B,q.y,q.x,H,q.y);for(let j=0;j<m;j++){const a=o+2*j,b=o+2*((j+1)%m);c.f.push(a,b,a+1,b,b+1,a+1)}for(const t of T.ShapeUtils.triangulateShape(p,[]))c.f.push(o+2*t[0]+1,o+2*t[1]+1,o+2*t[2]+1);if(n===list.length*.4|0)few=c.f.length});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(c.v,3));g.setIndex(c.v.length/3>65535?new T.Uint32BufferAttribute(c.f,1):new T.Uint16BufferAttribute(c.f,1));scene.add(new T.Mesh(g,bM));town.push({g,few,all:c.f.length});await rest()}}
D.bh=D.bd=D.links=D.pts=null;load(.97);await rest();

/* small lights: street lamps, and traffic that wanders along the real roads */
const dots=(n,frag,size,min,near)=>{const g=new T.BufferGeometry(),p=new Float32Array(n*3),c=new Float32Array(n*3);g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('col',new T.BufferAttribute(c,3));
 const m=sm(`attribute vec3 col;uniform float uPx,uNear;varying vec3 c;varying float vd;void main(){c=col;vec4 p=modelViewMatrix*vec4(position,1.);vd=-p.z;gl_Position=projectionMatrix*p;gl_PointSize=${near?'uNear*':''}max(${min.toFixed(1)}*uPx/420.,${size.toFixed(1)}*uPx/vd);}`,`varying vec3 c;varying float vd;void main(){float r=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,0.,r);a=a*a*.55+smoothstep(.35,.1,r)*.8;gl_FragColor=vec4(c*a,a)*exp(-pow(vd*uFog,1.6));}`,{m:{transparent:true,depthWrite:false,blending:T.AdditiveBlending}});const o=new T.Points(g,m);o.frustumCulled=false;scene.add(o);return{o,p,c}};
{const a=[];for(const l of LINKS){if(l.c>3||l.len<20)continue;let left=18,side=1,gone=0;for(let i=1;i<l.p.length;i++){const[x,z]=l.p[i-1],[u,v]=l.p[i],m=Math.hypot(u-x,v-z);let t=left;while(t<m){const o=WIDE[l.c]/2+1.2;if(gone+t<l.len-15)a.push(x+(u-x)*t/m-(v-z)/m*o*side,z+(v-z)*t/m+(u-x)/m*o*side);side=-side;t+=34}left=t-m;gone+=m}}
 const k=dots(a.length/2,0,6.5,0,1);for(let i=0;i<a.length;i+=2){k.p.set([a[i],7,a[i+1]],i/2*3);k.c.set([1,.62,.27],i/2*3)}}
const CARS=520,cars=dots(CARS*2,0,2.6,1.5),fleet=[];{const main=LINKS.map((l,i)=>i).filter(i=>LINKS[i].c<3&&LINKS[i].d);for(let i=0;i<CARS;i++){const k=main[Math.random()*main.length|0];fleet.push({m:LINKS[k].d&1?k+1:-k-1,t:Math.random()*LINKS[k].len,v:7+Math.random()*8});cars.c.set([1,.95,.82,1,.12,.08],i*6)}}
function traffic(dt){for(let i=0;i<CARS;i++){const f=fleet[i];f.t+=f.v*dt;let l=L(f.m),g=0;while(f.t>l.len&&g++<5){f.t-=l.len;const o=OUT[endOf(f.m)].filter(k=>k!==-f.m&&L(k).c<4);const main=o.filter(k=>L(k).c<3),pick=main.length?main:o;f.m=pick.length?pick[Math.random()*pick.length|0]:-f.m;l=L(f.m)}
  const p=l.p,back=f.m<0;let t=back?l.len-f.t:f.t,j=1;for(;j<p.length-1;j++){const m=Math.hypot(p[j][0]-p[j-1][0],p[j][1]-p[j-1][1]);if(t<=m)break;t-=m}const a=p[j-1],b=p[j],m=Math.hypot(b[0]-a[0],b[1]-a[1])||1,s=back?-1:1,dx=(b[0]-a[0])/m*s,dz=(b[1]-a[1])/m*s,o=l.d===3?WIDE[l.c]/4:0,x=a[0]+(b[0]-a[0])*Math.min(1,t/m)+dz*o,z=a[1]+(b[1]-a[1])*Math.min(1,t/m)-dx*o;cars.p.set([x+dx*2.1,1.1,z+dz*2.1,x-dx*2.1,1.1,z-dz*2.1],i*6)}cars.o.geometry.attributes.position.needsUpdate=true}

/* the cab: 4.4 m long, nose towards -z */
scene.add(new T.HemisphereLight('#9fb2e6','#5a4630',2.2));{const l=new T.DirectionalLight('#dfe7ff',2.4);l.position.set(-3,6,4);scene.add(l)}
const env=(()=>{const e=new T.Scene(),p=(c,w,h,x,y,z)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:c,side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m)};e.background=new T.Color('#141b2c');p('#ffd79a',5,3,7,3,2);p('#ffd79a',5,3,-7,3,2);p('#c4d2ff',9,3,0,8,-2);p('#fff',7,1.2,0,3.2,8);const g=new T.PMREMGenerator(R),t=g.fromScene(e,.03).texture;g.dispose();return t})();
const cab=new T.Group();scene.add(cab);
{const std=(color,o)=>new T.MeshStandardMaterial({color,envMap:env,envMapIntensity:1.6,...o}),body=std('#15171f',{metalness:.6,roughness:.22}),glass=std('#22344c',{metalness:.85,roughness:.08}),chrome=std('#d5dae2',{metalness:1,roughness:.2}),tyre=std('#08080a',{roughness:.9}),lit=c=>new T.MeshBasicMaterial({color:c});
 const add=(g,m,x=0,y=0,z=0,rz=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.z=rz;cab.add(o);return o},box=(w,h,d,m,...a)=>add(new T.BoxGeometry(w,h,d),m,...a);
 const side=(pts,w,m,b)=>{const s=new T.Shape();s.moveTo(...pts[0]);for(const q of pts.slice(1))q.length===2?s.lineTo(...q):s.quadraticCurveTo(...q);const e=new T.ExtrudeGeometry(s,{depth:w-2*b,bevelSize:b,bevelThickness:b,bevelSegments:3,curveSegments:8});e.translate(0,0,-(w-2*b)/2);e.rotateY(Math.PI/2);add(e,m)};
 side([[-2.1,.42],[-2.15,1.05],[-2.1,1.25,-1.95,1.28],[.95,1.28],[1.75,1.2],[2.1,1.12,2.15,.9],[2.15,.42]],1.86,body,.07);side([[-1.98,1.25],[-1.86,1.78],[-1.76,2.02,-1.45,2.04],[.05,2.04],[.32,2,.45,1.82],[.98,1.25]],1.62,glass,.05);side([[-1.8,1.9],[-1.7,2.07],[.12,2.07],[.36,1.93]],1.66,body,.04);
 for(const z of[-.36,.62,1.72])for(const x of[-.86,.86])box(.05,.78,.1,body,x,1.62,z);for(const z of[-1.32,1.32])for(const x of[-.86,.86]){add(new T.CylinderGeometry(.4,.4,.24,20),tyre,x,.4,z,Math.PI/2);add(new T.CylinderGeometry(.22,.22,.26,16),chrome,x,.4,z,Math.PI/2)}
 box(1,.3,.06,chrome,0,.88,-2.22);box(1.8,.12,.12,chrome,0,.5,2.2);const c=document.createElement('canvas');c.width=256;c.height=72;const g=c.getContext('2d');g.fillStyle='#ffb300';g.fillRect(0,0,256,72);g.fillStyle='#1a1000';g.font='bold 56px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('TAXI',128,39);const f=new T.CanvasTexture(c);f.colorSpace=T.SRGBColorSpace;const a=lit('#ffc62e'),b=new T.MeshBasicMaterial({map:f});add(new T.BoxGeometry(.86,.24,.24),[a,a,a,a,b,b],0,2.26,-.05);
 for(const x of[-.72,.72]){add(new T.SphereGeometry(.17,12,8),lit('#fff6dc'),x,.92,-2.14);box(.2,.3,.06,lit('#ff2a1f'),x,.95,2.2)}box(.52,.14,.02,lit('#ffd60a'),0,.72,2.24)}
const halo=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(.3,'#fff8');r.addColorStop(1,'#fff0');g.fillStyle=r;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
const sprite=(c,s,x,y,z,o,p=cab)=>{const q=new T.Sprite(new T.SpriteMaterial({map:halo,color:c,transparent:true,opacity:o,depthWrite:false,blending:T.AdditiveBlending}));q.scale.setScalar(s);q.position.set(x,y,z);p.add(q);return q};
const ring=sprite('#ffd60a',9,0,3,0,.7);const glows=[];for(const x of[-.72,.72])glows.push(sprite('#ff2a1f',1.3,x,.95,2.35,.6),sprite('#ffeec2',1.6,x,.92,-2.4,.7));let beam;
{const b=beam=new T.Mesh(new T.PlaneGeometry(6,20),new T.MeshBasicMaterial({map:halo,color:'#ffe7b0',transparent:true,opacity:.5,depthWrite:false,blending:T.AdditiveBlending}));b.rotation.x=-Math.PI/2;b.position.set(0,.95,-12);cab.add(b)}

/* the line of a route */
const wayM=sm(roadV,'uniform float uTo;varying float vd,vS,vC,vA,vK,vH,vL;uniform float uNear;void main(){if(vA>uTo||uNear>.85)discard;gl_FragColor=vec4(vec3(1.,.84,.04)*(.75+.25*smoothstep(1.,.4,abs(vS))),.92);}',{u:{uSt:{value:stTex},uWide:{value:1},uTo:{value:0}},m:{transparent:true,depthTest:false}});
const way=new T.Mesh(new T.BufferGeometry(),wayM);way.visible=false;way.frustumCulled=false;way.renderOrder=2;scene.add(way);cab.traverse(o=>o.renderOrder=3);
const showWay=p=>{way.geometry.dispose();way.geometry=ribbon([{p,s:0,c:0,y:1}]);wayM.uniforms.uTo.value=0;way.visible=true};


// the sky: a warm line of city light on the horizon
{const g=new T.SphereGeometry(1,32,24),m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,vertexShader:'varying vec3 p;void main(){p=position;vec4 q=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*50.,1.);gl_Position=q.xyww;}',fragmentShader:'precision highp float;varying vec3 p;void main(){float y=normalize(p).y;vec3 c=mix(vec3(.063,.09,.169),vec3(.012,.018,.045),smoothstep(0.,.45,y));c+=vec3(.42,.21,.07)*exp(-abs(y-.005)*16.)*.55+vec3(.10,.09,.16)*exp(-abs(y)*5.);gl_FragColor=vec4(c,1.);}'});const o=new T.Mesh(g,m);o.frustumCulled=false;o.renderOrder=-9;scene.add(o)}
const geo=(lat,lng)=>[(lng+.1265)*69288.2,-(lat-51.5095)*111319.5];
return {T,R,scene,cam,U,cab,beam,glows,ring,way,wayM,showWay,town,traffic,paint,state,stTex,PLACES,ST,NODES,LINKS,NAMES,route,lineOf,L,geo,sprite,halo,roadM};
}
