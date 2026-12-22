// The page works without any of this. With it, the city behind the words is alive.
const $=(q,e=document)=>e.querySelector(q),$$=(q,e=document)=>[...e.querySelectorAll(q)],root=document.documentElement;
const weak=navigator.deviceMemory&&navigator.deviceMemory<3,calm=matchMedia('(prefers-reduced-motion:reduce)').matches,saving=navigator.connection?.saveData;

/* ---- now or in one hour: an example, the same as in the app ---- */
// name, lat, lng, score now, score in an hour
const RANKS=[['Waterloo',51.5031,-.1132,5,3],['Paddington',51.5154,-.1755,3,5],['West End',51.5115,-.13,2,5],['Liverpool Street',51.5178,-.0823,4,2],['Victoria',51.4952,-.1441,3,3],['Euston',51.5282,-.1337,2,3],['London Bridge',51.5052,-.0864,3,1],['Marylebone',51.5225,-.1631,1,2],['City (Bank)',51.5134,-.089,4,1],['Shoreditch',51.5246,-.0786,1,4]];
const WORD=s=>s>=4?['Good work','go']:s>=2?['Some work','mid']:['Quiet','low'];
let hour=0;const list=$('#list');
const order=()=>[...RANKS].sort((a,b)=>b[3+hour]-a[3+hour]||RANKS.indexOf(a)-RANKS.indexOf(b));
function drawList(){list.innerHTML=order().slice(0,5).map((r,i)=>{const[w,c]=WORD(r[3+hour]);return`<li class="${c}"><b>${i+1}</b><span>${r[0]}</span><em>${w}</em></li>`}).join('')}
for(const b of $$('#when button'))b.onclick=()=>{hour=+b.value;for(const o of $$('#when button'))o.setAttribute('aria-pressed',o===b);const f=()=>{drawList();onHour()};document.startViewTransition&&!calm&&!live?document.startViewTransition(f):f()};
let onHour=()=>{};

/* ---- one question from the game ---- */
const ASK=[{s:'Strand',o:['Fleet Street','Strand','Pall Mall'],w:'Strand runs from Trafalgar Square towards Fleet Street.',f:'The name is an old word for a shore. The river used to reach this far up.'},
 {s:'Regent Street',o:['Regent Street','New Bond Street','Kingsway'],w:'It curves up from Piccadilly Circus and crosses Oxford Street.',f:'John Nash planned it for the Prince Regent, and that is where the name comes from.'},
 {s:'Euston Road',o:['Marylebone Road','Holborn','Euston Road'],w:'It carries on from Marylebone Road and goes past Euston to King’s Cross.',f:'It was part of the New Road of 1756, built to keep cattle out of central London.'}];
let q=0,done=false,onAsk=()=>{},onAnswer=()=>{};
function ask(){done=false;const a=ASK[q];$('#plates').innerHTML=a.o.map(x=>`<button>${x}</button>`).join('');$('#answer').hidden=true;$('#plates').hidden=false;
 for(const b of $$('#plates button'))b.onclick=()=>{done=true;const ok=b.textContent===a.s;$('#plates').hidden=true;const n=$('#answer');n.hidden=false;n.className=ok?'right':'wrong';$('#aT').textContent=ok?'Right!':`Not ${b.textContent}. It’s ${a.s}.`;$('#aW').textContent=a.w;$('#aF').textContent=a.f;$('#more').textContent=q<ASK.length-1?'Next question':'Start again';$('#more').focus({preventScroll:true});onAnswer(ok)};
 onAsk()}
$('#more').onclick=()=>{q=(q+1)%ASK.length;ask()};
drawList();ask();

/* ---- the living city ---- */
let live=false;
const gl=o=>{try{return!!document.createElement('canvas').getContext('webgl2',o)}catch{return false}},can=()=>gl({}),fast=()=>gl({failIfMajorPerformanceCaveat:true});
if(!calm&&!saving&&!weak&&can())root.classList.add('live'),start().catch(e=>{console.warn(e);root.classList.remove('live')});
async function start(){
 const script=new Promise((ok,no)=>{const s=document.createElement('script');s.src='three.min.js';s.onload=ok;s.onerror=no;document.head.append(s)});
 const [D,{city}]=await Promise.all([fetch('london.json').then(r=>{if(!r.ok)throw 0;return r.json()}),import('./city.js'),script]);
 const canvas=$('#city'),C=await city(canvas,D,()=>{}),{T,R,scene,cam,U,cab,town}=C;
 const phone=()=>innerWidth<900;let W,H,ratio=fast()?Math.min(devicePixelRatio,phone()?1.6:1.75):Math.min(.6,1100/innerWidth);
 const size=()=>{const w=innerWidth,h=canvas.clientHeight||innerHeight;if(w===W&&h===H)return;W=w;H=h;R.setPixelRatio(ratio);R.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();U.uPx.value=H*ratio;measure()};

 // a column of light over each rank
 let scene_='';const HUE={go:new T.Color('#32D74B'),mid:new T.Color('#FF9F0A'),low:new T.Color('#FF453A')};
 const cyl=new T.CylinderGeometry(1,1,1,20,1,true);cyl.translate(0,.5,0);
 const marks=$('#marks'),posts=RANKS.map(r=>{const[x,z]=C.geo(r[1],r[2]),m=new T.ShaderMaterial({uniforms:{c:{value:new T.Color()},a:{value:0}},vertexShader:'varying float y;varying vec3 n,e;void main(){y=position.y;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'precision highp float;uniform vec3 c;uniform float a;varying float y;varying vec3 n,e;void main(){float f=pow(abs(dot(n,e)),1.4);gl_FragColor=vec4(mix(c,vec3(1.),.35*f*(1.-y)),a*(.35+.65*f)*pow(1.-y,1.25));}',transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
  const o=new T.Mesh(cyl,m);o.position.set(x,0,z);o.renderOrder=4;scene.add(o);const spot=C.sprite('#fff',1,x,8,z,.9,scene);spot.renderOrder=4;const e=document.createElement('div');e.innerHTML=`<i></i><span>${r[0]}</span>`;marks.append(e);return{r,x,z,o,m,spot,e,h:0,to:0}});
 const tint=()=>{const top=order(),k=scene_==='ranks'?hour:0;for(const p of posts){const s=p.r[3+k],[,c]=WORD(s);p.to=120+s*150;p.m.uniforms.c.value=HUE[c];p.spot.material.color=HUE[c];p.e.className=c;p.n=top.indexOf(p.r)+1;p.e.firstChild.textContent=p.n}};onHour=tint;

 // the drive: from St Paul's to the rank at Waterloo, by streets a car may use
 const place=n=>C.PLACES.find(p=>p.name===n),A=place("St Paul's Cathedral"),B=place('Waterloo station'),moves=C.route(A.n,B.n),line=C.lineOf(moves);
 const cum=[0];for(let i=1;i<line.length;i++)cum.push(cum[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]));const LEN=cum.at(-1);
 const at=d=>{d=Math.max(0,Math.min(LEN,d));let i=1;while(i<cum.length-1&&cum[i]<d)i++;const a=line[i-1],b=line[i],t=(d-cum[i-1])/((cum[i]-cum[i-1])||1);return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]};
 const streets=[];{let d=0;for(const m of moves){const l=C.L(m),n=C.NAMES[l.nm];if(n&&streets.at(-1)?.n!==n)streets.push({d,n});d+=l.len}}
 C.showWay(line);C.way.visible=false;
 const cabAt={d:0,h:0},road=$('#road'),left=$('#left');

 // chapters
 const secs=$$('[data-scene]');let boxes=[];
 function measure(){boxes=secs.map(e=>{const r=e.getBoundingClientRect();return{e,n:e.dataset.scene,a:r.top+scrollY,h:r.height}})}
 const street=n=>{const i=C.NAMES.indexOf(n),s=C.ST[i],x=(s.x0+s.x1)/2,z=(s.z0+s.z1)/2;return{i,x,z,d:Math.max(900,Math.hypot(s.x1-s.x0,s.z1-s.z0)*(phone()?2.6:1.9))}};
 let shown=0;const light=(i,v)=>{if(shown)C.paint(shown,0);shown=i;if(i)C.paint(i,v)};tint();
 onAsk=()=>{if(scene_==='quiz')light(street(ASK[q].s).i,2)};onAnswer=ok=>light(street(ASK[q].s).i,3);
 const W0=C.geo(51.5031,-.1132),eye={x:600,z:-300,d:9000,tilt:1,yaw:-.5},goal={...eye};let time=0,sx=0,sy=0,cabS=0,see=0,seeTo=0;
 const VIEW={
  hero:p=>({x:150+p*250,z:-150,d:(phone()?2700:2300)+p*900,tilt:.3+p*.25,yaw:.35+Math.sin(time*.05)*.25,see:1}),
  ranks:p=>({x:-250,z:-150,d:phone()?12500:6900,tilt:phone()?1.05:.92,yaw:Math.sin(time*.07)*.05,see:1}),
  why:p=>({x:W0[0],z:W0[1],d:1150-p*350,tilt:.42,yaw:.9-p*1.1,see:.8,only:'Waterloo'}),
  drive:p=>{const u=Math.max(0,Math.min(1,(p-.1)/.8)),[x,z]=[cab.position.x,cab.position.z];if(p<.07)return{x:(A.x+B.x)/2,z:(A.z+B.z)/2,d:phone()?3600:2700,tilt:.95,yaw:-.25,see:.6,only:'Waterloo'};
   if(p>.94)return{x:(x+W0[0])/2,z:(z+W0[1])/2,d:phone()?620:520,tilt:.36,yaw:cabAt.h-.5,see:1,only:'Waterloo'};return{x:x-Math.sin(cabAt.h)*14,z:z-Math.cos(cabAt.h)*14,d:46,tilt:.25,yaw:cabAt.h,see:.7,only:'Waterloo',chase:1,u}},
  quiz:()=>{const s=street(ASK[q].s);return{x:s.x,z:s.z,d:s.d,tilt:1.12,yaw:Math.sin(time*.1)*.06,see:0}}};
 const near=(a,b,k)=>a+(b-a)*k,turn=(a,b,k)=>{let d=(b-a)%(2*Math.PI);if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;return a+d*k},v=new T.Vector3();
 let far=null,name='';
 function frame(dt){
  time+=dt;C.traffic(dt);U.uT.value=time%1000;const mid=scrollY+H*.5;let b=boxes[0];for(const o of boxes)if(mid>=o.a)b=o;const p=Math.max(0,Math.min(1,(scrollY-b.a)/Math.max(1,b.h-H)));
  if(b.n!==scene_){scene_=b.n;tint();light(0);if(b.n==='quiz')light(street(ASK[q].s).i,done?3:2)}
  const u=scene_==='drive'?Math.max(0,Math.min(1,(p-.1)/.82)):boxes.findIndex(o=>o.n==='drive')<boxes.indexOf(b)?1:0;
  cabS=near(cabS,u*LEN,1-Math.exp(-dt*5));cabAt.d=cabS;const[x,z]=at(cabS),f=at(Math.min(LEN,cabS+9)),g=at(Math.max(0,cabS-5)),h=Math.atan2(-(f[0]-g[0]),-(f[1]-g[1]));cabAt.h=turn(cabAt.h,h,1-Math.exp(-dt*6));cab.position.set(x,.6,z);cab.rotation.y=cabAt.h;
  const t=VIEW[scene_](p);Object.assign(goal,t);const k=1-Math.exp(-dt*(t.chase?3.4:2.1)),kk=t.chase&&eye.d<260?1-Math.exp(-dt*9):k;
  eye.x=near(eye.x,goal.x,kk);eye.z=near(eye.z,goal.z,kk);eye.d=Math.exp(near(Math.log(eye.d),Math.log(goal.d),k));eye.tilt=near(eye.tilt,goal.tilt,k);eye.yaw=turn(eye.yaw,goal.yaw,k);
  const c=Math.cos(eye.tilt)*eye.d;cam.position.set(eye.x+Math.sin(eye.yaw)*c,Math.sin(eye.tilt)*eye.d,eye.z+Math.cos(eye.yaw)*c);cam.lookAt(eye.x,U.uNear.value*2,eye.z);cam.near=Math.max(2,eye.d*.08);cam.far=eye.d*3+9000;
  const sideTo=phone()?0:-W*(t.chase?.12:.19),upTo=phone()?H*(t.chase?.12:scene_==='ranks'?.31:.2):0;sx=near(sx,sideTo,k);sy=near(sy,upTo,k);cam.setViewOffset(W,H,sx,sy,W,H);
  U.uNear.value=1-Math.min(1,Math.max(0,(eye.d-160)/900));U.uMin.value=eye.d*.0026;U.uFog.value=1/(1600+eye.d*2.4);C.wayM.uniforms.uWide.value=.13+.62*(1-U.uNear.value);U.uCut.value=t.chase?eye.d*.72:0;
  C.way.visible=scene_==='drive'&&eye.d>300;C.wayM.uniforms.uTo.value=near(C.wayM.uniforms.uTo.value,scene_==='drive'?LEN:0,1-Math.exp(-dt*2));
  const s=Math.max(1,eye.d/150);cab.scale.setScalar(s);cab.visible=scene_!=='quiz';C.beam.visible=s<2.5;for(const o of C.glows)o.visible=s<2.5;C.ring.material.opacity=.3+.2*Math.sin(time*3);C.ring.scale.setScalar(s<2.5?5:14);
  see=near(see,t.see,1-Math.exp(-dt*3));for(const m of posts){const on=!t.only||t.only===m.r[0];m.h=near(m.h,m.to,1-Math.exp(-dt*3.5));m.k=near(m.k??0,on?1:0,1-Math.exp(-dt*4));const w=Math.min(46,Math.max(5,eye.d*.0085));m.o.scale.set(w,m.h*Math.min(1.6,Math.max(.12,eye.d/3500)),w);m.m.uniforms.a.value=see*m.k*.95;m.o.visible=m.spot.visible=see*m.k>.02;m.spot.scale.setScalar(w*7);m.spot.material.opacity=see*m.k*.75;
   v.set(m.x,2,m.z).project(cam);const px=(v.x+1)*W/2,ok=scene_==='ranks'&&v.z<1&&px>30&&px<W-30-(phone()?70:0)&&(!phone()||(1-v.y)*H/2<H*.35);m.e.style.opacity=ok?1:0;if(ok)m.e.style.transform=`translate(${px}px,${(1-v.y)*H/2}px)`}
  if((eye.d>6500)!==far){far=eye.d>6500;for(const o of town)o.g.setDrawRange(0,far?o.few:o.all)}
  if(scene_==='drive'){let n=streets[0].n;for(const o of streets)if(cabS>=o.d-4)n=o.n;if(n!==name){name=n;road.textContent=n}const m=LEN-cabS;left.textContent=m<25?'You are at the rank':m>900?`${(m/1609.3).toFixed(1)} miles to go`:`${Math.round(m*1.0936/10)*10} yards to go`}
  R.render(scene,cam)}
 let last=0,odd=0,slow=0,off=false;const end=$('#solid');new IntersectionObserver(([e])=>{off=e.boundingClientRect.top<=0&&e.isIntersecting},{threshold:[0,.01,1]}).observe(end);
 const loop=t=>{requestAnimationFrame(loop);const gone=end.getBoundingClientRect().top<=0;if(document.hidden||gone){last=t;return}const dt=Math.min(.05,(t-last)/1000||.016);last=t;
  if(dt>.034)slow++;if(++odd>40){if(slow>18&&ratio>.4){ratio=Math.max(.4,ratio*.75);W=0;size()}odd=slow=0}frame(dt)};
 root.classList.add('live');live=true;addEventListener('resize',size);new ResizeObserver(measure).observe(document.body);size();
 window.site={frame,eye,posts,VIEW,C,LEN,streets,get scene(){return scene_}};
 frame(.016);requestAnimationFrame(t=>{last=t;canvas.classList.add('on');requestAnimationFrame(loop)});
}
