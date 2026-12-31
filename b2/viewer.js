{
const $=i=>document.getElementById(i),T3=THREE;
// พิกัดโมเดล: x ตามทิศน้ำ, y ขวางลำน้ำ, z ระดับ (ม.รทก.)
let D={Z0:78,xh:8.5,xe:32.3,xL:42,xg0:7.25,xg1:7.5,xc1:15,xc2:21,xcc:18,yo:2.65,YB:18,eY:85.25,eCh:81},ZR=[78,80,84,86];// ระยะหลักของโมเดลปัจจุบัน
const V=p=>new T3.Vector3(p[0],p[2]-D.Z0,-p[1]);
const COL={con:0xc4c4be,lean:0xa09c8c,soil:0xa87c4e,nat:0x8c6844,gras:0x7e9854,lat:0xb25c3a,grav:0xceb888,wat:0x468caf,gate:0xc86028,steel:0x465460,rip:0x9a958c,bit:0x181818,ws:0x285a3c};
const CAP={con:0x858b90,gras:0xa87c4e};
const VIEWS=[ // ชื่อ, ตา, เป้า, fov, ชั้นที่เปิด, รูปตัด%
['บานระบายและสะพาน',[-2.2,-9.5,90.6],[9,0,83.6],42,'con gate rail',0],
['ภาพรวมโครงสร้าง',[-13,-23,97],[19,0,80.5],38,'con gate rail',0],
['ด้านรับน้ำ',[-11,-5,87.5],[8,0,82.5],36,'con gate rail',0],
['ด้านท้ายน้ำ',[60,-17,95],[31,0,81],36,'con gate rail',0],
['รูปตัดตามยาว',[20,-62,86],[20.5,0,81.2],36,'con gate rail soil wat',46],
['เห็นภายในท่อ',[3,-21,92],[17,0,80.6],40,'con gate rail',46],
['พร้อมดินและน้ำ',[-26,-40,112],[21,0,79],35,'con gate rail soil wat',0],
['เหล็กเสริมทั้งอาคาร',[-8,-22,96],[15,0,80],40,'con bar',0],
 ['เหล็กท่อเหลี่ยม',[14.2,-5,83.6],[20.9,.05,80.6],34,'con bar',0,[20.2,21.7]],
 ['มุมท่อ ระยะใกล้',[18.6,-3.5,82.75],[20.7,-2.05,81.45],36,'con bar',0,[20.2,21.7]],
 ['เหล็กกำแพงน้ำล้น',[-1.2,-10.6,89],[7.2,-.6,82.6],38,'con bar',0,[4.6,9.6],[1,2,3,4,5]],
 ['เหล็ก OUTLET',[50,-11.5,87],[37.4,0,79],38,'con bar',0,[32,43],[13,14,15]],
['แปลน',[21,-.4,140],[21,0,78],38,'con gate rail',0]];
const LAY=[['con','คอนกรีต'],['gate','บานและเหล็ก'],['rail','ราวสะพาน'],['soil','ดินและหินเรียง'],['wat','น้ำ'],['bar','เหล็กเสริม'],['lab','ป้ายชื่อ']];
let LAB=[];const HINT='ลากเพื่อหมุน ถ่างสองนิ้วเพื่อซูม แตะชิ้นส่วนเพื่อดูชื่อ',BARC={out:[52,104,200],in:[44,154,86],add:[240,180,40],ver:[84,89,96],dis:[158,164,170]};
let ren;try{ren=new T3.WebGLRenderer({canvas:$('cv'),antialias:true,stencil:true,preserveDrawingBuffer:true})}catch(e){$('hint').textContent='เบราว์เซอร์นี้แสดงภาพ 3 มิติไม่ได้ (ไม่มี WebGL) ลองเปิดด้วย Chrome, Edge หรือ Safari รุ่นใหม่';throw e}
ren.setClearColor(0xe6eef2);ren.localClippingEnabled=true;ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;ren.shadowMap.autoUpdate=false;
const scene=new T3.Scene(),cam=new T3.PerspectiveCamera(40,1,.3,600);
const hemi=new T3.HemisphereLight(0xffffff,0x888877,1.6);scene.add(hemi);
const sun=new T3.DirectionalLight(0xffffff,2);sun.target.position.set(24,0,0);sun.position.set(-13,74,55);scene.add(sun,sun.target);Object.assign(sun.shadow.camera,{left:-46,right:46,top:34,bottom:-34,near:10,far:180});sun.shadow.mapSize.set(4096,4096);sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;
const plane=new T3.Plane(new T3.Vector3(0,0,-1),99),clip=[plane];
const res={value:new T3.Vector2(1,1)},lw={value:1.2},cutZ={value:99};
const real={value:1},rv={value:1},cutX={value:new T3.Vector2(-999,999)},px={value:.001},sA_=new T3.Plane(new T3.Vector3(1,0,0),999),sB_=new T3.Plane(new T3.Vector3(-1,0,0),999),clipC=[plane,sA_,sB_],BAR=[],lvl={value:new T3.Vector4(6,2.5,8.4,32.2)},KIND={con:0,lean:0,soil:1,nat:1,gras:2,rip:3,lat:4,grav:6,wat:7},ripT=[],grasT=[],extra=[];
// โหมดสมจริง: ลายผิวคำนวณจากพิกัดจริง ไม่ใช้ไฟล์ภาพ
const GL=`float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return vn(p)*.5+vn(p*2.1+7.)*.27+vn(p*4.3+3.)*.15+vn(p*9.+1.)*.08;}
`;
function dress(m){m.clipShadows=true;m.onBeforeCompile=s=>{s.uniforms.real=rv;s.uniforms.lvl=lvl;
 s.vertexShader=s.vertexShader.replace('void main() {','attribute float kind;varying float vK;varying vec3 vP;varying vec3 vN2;void main() {vK=kind;vP=(modelMatrix*vec4(position,1.)).xyz;vN2=normal;');
 s.fragmentShader=s.fragmentShader.replace('void main() {','uniform float real;uniform vec4 lvl;varying float vK;varying vec3 vP;varying vec3 vN2;\n'+GL+'void main() {').replace('#include <color_fragment>',`#include <color_fragment>
 if(real>.5){vec3 p=vP;float k=floor(vK+.5),wall=1.-smoothstep(.3,.6,abs(vN2.y)),A=fb(p*.6),B=fb(p*3.2),C=vn(p*34.);vec3 c=diffuseColor.rgb;
 if(k<.5){c=mix(vec3(.43,.425,.40),vec3(.56,.555,.525),smoothstep(.25,.75,A));c*=.90+.2*B;c*=.96+.08*C;
  c=mix(c,vec3(.24,.235,.21),wall*.22*smoothstep(.55,.78,fb(vec3(p.x*4.4,p.y*.3,p.z*4.4))));
  float e=(fb(vec3(p.x*2.5,p.y,p.z*2.5))-.5)*1.1,w=max((1.-smoothstep(lvl.x-2.,lvl.x-1.3,p.y+e))*step(p.x,lvl.z),(1.-smoothstep(lvl.y-.1,lvl.y+.3,p.y+e))*step(lvl.w,p.x));
  c=mix(c,vec3(.25,.235,.17),w*.42);c=mix(c,vec3(.14,.155,.085),w*.25*smoothstep(.5,.7,B));}
 else if(k<1.5){c=mix(c*.6,c*1.1,A);c*=.7+.6*B;c*=.85+.3*C;}
 else if(k<2.5){c=mix(vec3(.10,.155,.025),vec3(.23,.27,.06),smoothstep(.3,.7,A));c=mix(c,vec3(.32,.27,.11),.5*smoothstep(.55,.75,B));c*=.55+.9*C;}
 else if(k<3.5){c=vec3(.15,.148,.14)*(.65+.6*B)*(.6+.8*C);}
 else if(k<4.5){c=mix(vec3(.36,.185,.105),vec3(.47,.275,.17),A);c*=.75+.5*B;c*=.85+.3*C;}
 else if(k<5.5){if(c.r>c.b*1.6)c=vec3(.028,.03,.033);c*=.85+.3*B;}
 else if(k<6.5){c*=.6+.7*vn(p*22.);}
 else if(k>7.5){c=vec3(.80,.81,.80)*(.93+.12*B);}
 else{vec3 v=normalize(cameraPosition-p),q=p*vec3(1.6,1.,3.);vec2 g=vec2(fb(q)-fb(q+vec3(.35,0.,0.)),fb(q+5.)-fb(q+vec3(5.,5.,5.35)));vec3 n=normalize(vec3(g.x*.55,1.,g.y*.55));float f=.09+.91*pow(1.-clamp(abs(dot(n,v)),0.,1.),3.);c=mix(vec3(.10,.12,.065),vec3(.50,.64,.74),f)+.5*pow(max(dot(reflect(-v,n),normalize(vec3(-37.,74.,55.))),0.),180.);diffuseColor.a=mix(.80,.97,f);c/=1.6;}
 diffuseColor.rgb=c;}`)};m.customProgramCacheKey=()=>'real4';return m}
const on={con:1,gate:1,rail:1,soil:0,wat:0,bar:0,lab:0};
const allLines=[];let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
const groups={},hitM=[],lifts=[],conMats=[],caps=[];
let cur=0,sph={r:20,a:0,e:.4},tgt=new T3.Vector3(),fov=40,dirty=true;

function lineMat(color,vc){return new T3.ShaderMaterial({uniforms:{res,lw,cutZ,cutX,op:{value:1},col:{value:new T3.Color(color)}},transparent:true,
vertexShader:`attribute vec3 a;attribute vec3 b;attribute vec3 ic;uniform vec2 res;uniform float lw;varying float wz,wx;varying vec3 vc;
void main(){vec3 a1=(modelMatrix*vec4(a,1.)).xyz,b1=(modelMatrix*vec4(b,1.)).xyz,a0=a1,b0=b1;vec4 A=modelViewMatrix*vec4(a,1.),B=modelViewMatrix*vec4(b,1.);A.xyz*=.9985;B.xyz*=.9985;
if(A.z>-.3&&B.z>-.3){gl_Position=vec4(2.,2.,2.,1.);return;}if(A.z>-.3){float t=(B.z+.3)/(B.z-A.z);A=mix(B,A,t);a0=mix(b1,a1,t);}else if(B.z>-.3){float t=(A.z+.3)/(A.z-B.z);B=mix(A,B,t);b0=mix(a1,b1,t);}
vec4 p=projectionMatrix*A,q=projectionMatrix*B;vec2 d=(q.xy/q.w-p.xy/p.w)*res;d=length(d)>1e-4?normalize(d):vec2(1.,0.);
vec4 o=position.x<.5?p:q;o.xy+=(vec2(-d.y,d.x)*position.y+d*(position.x-.5))*lw/res*o.w;vec3 wp=position.x<.5?a0:b0;wz=wp.z;wx=wp.x;vc=ic;gl_Position=o;}`,
fragmentShader:`uniform vec3 col;uniform float op,cutZ;uniform vec2 cutX;varying float wz,wx;varying vec3 vc;void main(){if(wz>cutZ+.002||wx<cutX.x-.002||wx>cutX.y+.002)discard;gl_FragColor=vec4(${vc?'vc':'col'},op);
#include <colorspace_fragment>
}`})}
function lines(seg,color,ics){const g=new T3.InstancedBufferGeometry();
g.setAttribute('position',new T3.Float32BufferAttribute([0,-1,0,1,-1,0,1,1,0,0,1,0],3));g.setIndex([0,1,2,0,2,3]);
const buf=new T3.InstancedInterleavedBuffer(new Float32Array(seg),6);
g.setAttribute('a',new T3.InterleavedBufferAttribute(buf,3,0));g.setAttribute('b',new T3.InterleavedBufferAttribute(buf,3,3));
if(ics)g.setAttribute('ic',new T3.InstancedBufferAttribute(new Float32Array(ics),3));
g.instanceCount=seg.length/6;const m=lineMat(color,!!ics);m.side=T3.DoubleSide;const o=new T3.Mesh(g,m);o.frustumCulled=false;o.renderOrder=50;return o}

// เหล็กเส้นกลม: ทรงกระบอกต่อเนื่องตามเส้นทาง ขนาดเท่าจริง แต่ไม่บางกว่า 1 พิกเซลเมื่อมองไกล
function rods(b){const S=6,v=[],ix=[];for(let i=0;i<=S;i++){const a=i/S*2*Math.PI;v.push(Math.cos(a),Math.sin(a),0,Math.cos(a),Math.sin(a),1)}for(let i=0;i<S;i++)ix.push(2*i,2*i+2,2*i+1,2*i+1,2*i+2,2*i+3);
 const g=new T3.InstancedBufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(v,3));g.setIndex(ix);const u=new T3.InstancedInterleavedBuffer(new Float32Array(b.seg),6);g.setAttribute('a',new T3.InterleavedBufferAttribute(u,3,0));g.setAttribute('b',new T3.InterleavedBufferAttribute(u,3,3));g.setAttribute('ic',new T3.InstancedBufferAttribute(new Float32Array(b.ic),4));g.instanceCount=b.seg.length/6;
 const m=new T3.Mesh(g,new T3.ShaderMaterial({uniforms:{cutZ,cutX,px},side:T3.DoubleSide,vertexShader:`attribute vec3 a,b;attribute vec4 ic;uniform float px;varying vec3 vN,vW,vC;
void main(){vec3 d=b-a;float l=length(d);d/=max(l,1e-5);vec3 u=normalize(cross(d,abs(d.y)<.9?vec3(0,1,0):vec3(1,0,0))),w=cross(d,u),n=u*position.x+w*position.y,c=mix(a-d*ic.w*.35,b+d*ic.w*.35,position.z);
float R=max(ic.w,distance(cameraPosition,c)*px*.8);vec3 p=c+n*R;vN=n;vW=p;vC=ic.rgb;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
fragmentShader:`uniform float cutZ;uniform vec2 cutX;varying vec3 vN,vW,vC;void main(){if(vW.z>cutZ+.002||vW.x<cutX.x||vW.x>cutX.y)discard;vec3 n=normalize(vN),v=normalize(cameraPosition-vW),l=normalize(v+vec3(-.25,.75,.2));if(dot(n,v)<0.)n=-n;
float f=.46+.62*max(dot(n,l),0.)+.10*n.y;vec3 c=vC*f+.34*pow(max(dot(reflect(-l,n),v),0.),26.);c*=.72+.28*smoothstep(0.,.45,dot(n,v));gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`}));m.frustumCulled=false;return m}
function clear(){BAR.length=0;for(const k in groups){scene.remove(groups[k]);groups[k].traverse(o=>{o.geometry?.dispose();o.material?.dispose()});delete groups[k]}for(const a of [hitM,lifts,conMats,caps,allLines,ripT,grasT,extra])a.length=0;seed=7}
let hull=[];
function build(R){
 {const P=[];for(const [n,,,F] of R)if(/ฝักถั่ว/.test(n))for(const f of F)for(const p of f[0])P.push([p[0],Math.abs(p[1])]);P.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const h=L=>{const o=[];for(const p of L){while(o.length>1){const a=o.at(-2),b=o.at(-1);if((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])<=0)o.pop();else break}o.push(p)}o.pop();return o};hull=P.length?[...h(P),...h(P.slice().reverse())]:[]}
 const B={};// แยกตามชั้น + วัสดุ + ยกได้
 for(const [n,L,m,F,tk] of R){
  if(L=='bar'){const b=B.bar??={L,seg:[],ic:[]},c=new T3.Color(`rgb(${m.c})`),pts=[];for(const l of F){const q=l.map(p=>V(p));let L0=0,bi=1;for(let i=1;i<q.length;i++){b.seg.push(q[i-1].x,q[i-1].y,q[i-1].z,q[i].x,q[i].y,q[i].z);b.ic.push(c.r,c.g,c.b,m.d/2);const e=q[i].distanceTo(q[i-1]);if(e>L0){L0=e;bi=i}}pts.push([q[bi-1],q[bi]])}BAR.push({n,m,pts});continue}
  const lift=/^(บานระบาย|คานเสริมบาน|ก้านยกบาน)/.test(n),b=B[L+m+(lift?'u':'')]??={L,m,lift,pos:[],nor:[],kind:[],col:[],seg:[],keys:new Map(),rng:[]};
  for(const f of F){const o=f[0];let N=[0,0,0];
   for(let i=0;i<o.length;i++){const a=o[i],c=o[(i+1)%o.length];N[0]+=(a[1]-c[1])*(a[2]+c[2]);N[1]+=(a[2]-c[2])*(a[0]+c[0]);N[2]+=(a[0]-c[0])*(a[1]+c[1])}
   const q=Math.hypot(...N)||1;N=N.map(v=>v/q);const ax=Math.abs(N[0])>.7?[1,2]:Math.abs(N[1])>.7?[0,2]:[0,1],v2=l=>l.map(p=>new T3.Vector2(p[ax[0]],p[ax[1]]));
   let k=m;const flat=N[2]>.999;
   if(tk)k=N[2]<=.3?(m=='gras'?'soil':m):tk=='auto'?(Math.max(...o.map(p=>p[0]))>D.xc2+.01?'gras':'soil'):tk;
   else if(m=='nat'&&flat&&Math.min(Math.abs(o[0][2]-D.eY),Math.abs(o[0][2]-D.eCh))<.01)k='gras';
   const C=new T3.Color(COL[k]),top=m=='grav'&&flat&&Math.min(Math.abs(o[0][2]-D.eY),Math.abs(o[0][2]-D.eCh))<.01,kd=top?2:L=='rail'&&/ราว/.test(n)?8:m=='gate'||m=='steel'?5:KIND[k]??5,nn=new T3.Vector3(N[0],N[2],-N[1]),all=f.flat(),seam=o.every(p=>Math.abs(p[1]+1.263)<.003);
   for(const t of T3.ShapeUtils.triangulateShape(v2(o),f.slice(1).map(v2))){const P=t.map(i=>V(all[i]));
    if(top)grasT.push([...P,nn]);else if(N[2]>.3&&(k=='rip'||k=='gras'))(k=='rip'?ripT:grasT).push([...P,nn]);
    if(P[1].clone().sub(P[0]).cross(P[2].clone().sub(P[0])).dot(nn)<0)P.reverse();
    for(const w of P){b.pos.push(w.x,w.y,w.z);b.nor.push(...(seam?[0,1,0]:[nn.x,nn.y,nn.z]));b.col.push(C.r,C.g,C.b);b.kind.push(kd)}}
   for(const l of f)for(let i=0;i<l.length;i++){const p=l[i],c=l[(i+1)%l.length];
    const s=[p.join(),c.join()].sort().join('|');const e=b.keys.get(s);if(e){if(e.n&&Math.abs(e.n[0]*N[0]+e.n[1]*N[1]+e.n[2]*N[2])>.9999&&e.k==k)e.n=0;else e.x=1;continue}b.keys.set(s,{n:N,k,p,c})}}
  b.rng.push([b.pos.length/9,n])}
 let ord=1;
 for(const b of Object.values(B))if(b.keys)for(const e of b.keys.values())if(e.n||e.x)b.seg.push(...V(e.p).toArray(),...V(e.c).toArray());
 for(const b of Object.values(B)){const G=groups[b.L]??=scene.add(new T3.Group()).children.at(-1),g=new T3.Group();G.add(g);
  if(b.L=='bar'){const m=rods(b);g.add(m);G.userData.rods=m;
   const pv=[],col=[],T=[];for(const x of [20.2,21.7].map(v=>fit([v,0,80])[0])){const q=D.sec(x),W=l=>l.map(p=>V([x,...p]));for(const l of [q.o,...q.h]){const w=W(l);w.forEach((p,i)=>pv.push(...p.toArray(),...w[(i+1)%w.length].toArray()))}
    const v2=l=>l.map(p=>new T3.Vector2(...p)),all=[q.o,...q.h].flatMap(W);for(const t of T3.ShapeUtils.triangulateShape(v2(q.o),q.h.map(v2)))for(const i of t)T.push(...all[i].toArray())}
   const sg=new T3.Group(),e=lines(pv,0x5d666d),tg=new T3.BufferGeometry();tg.setAttribute('position',new T3.Float32BufferAttribute(T,3));e.material.uniforms.op.value=.75;e.material.uniforms.cutX={value:new T3.Vector2(-999,999)};sg.add(e,new T3.Mesh(tg,new T3.MeshBasicMaterial({color:0x9fa8ae,transparent:true,opacity:.17,side:T3.DoubleSide,depthWrite:false})));g.add(sg);G.userData.sec=sg;continue}
  const geo=new T3.BufferGeometry();for(const [k,a] of [['position',b.pos],['normal',b.nor],['color',b.col]])geo.setAttribute(k,new T3.Float32BufferAttribute(a,3));geo.setAttribute('kind',new T3.Float32BufferAttribute(b.kind,1));
  const w=b.m=='wat',mat=dress(new T3.MeshLambertMaterial({vertexColors:true,side:w?T3.DoubleSide:T3.FrontSide,transparent:w,opacity:w?.5:1,depthWrite:!w,clippingPlanes:b.L=='con'?clipC:clip,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}));
  const me=new T3.Mesh(geo,mat);me.userData.rng=b.rng;me.castShadow=me.receiveShadow=!w;me.renderOrder=w?60:0;g.add(me);hitM.push(me);
  if(b.lift)lifts.push(g);
  if(w)continue;
  const ln=lines(b.seg,0x2b2b2b);g.add(ln);allLines.push(ln);if(b.L=='con')conMats.push([mat,ln.material]);
  // หน้าตัดทึบด้วย stencil
  for(const [side,op] of [[T3.BackSide,T3.IncrementWrapStencilOp],[T3.FrontSide,T3.DecrementWrapStencilOp]]){
   const s=new T3.Mesh(geo,new T3.MeshBasicMaterial({side,colorWrite:false,depthWrite:false,depthTest:false,clippingPlanes:clip,stencilWrite:true,stencilFunc:T3.AlwaysStencilFunc,stencilFail:op,stencilZFail:op,stencilZPass:op}));s.renderOrder=ord;s.userData.cap=1;g.add(s);caps.push(s)}
  const c=new T3.Mesh(new T3.PlaneGeometry(500,160),new T3.MeshBasicMaterial({color:CAP[b.m]??new T3.Color(COL[b.m]).multiplyScalar(.75),side:T3.DoubleSide,stencilWrite:true,stencilRef:0,stencilFunc:T3.NotEqualStencilFunc,stencilFail:T3.ReplaceStencilOp,stencilZFail:T3.ReplaceStencilOp,stencilZPass:T3.ReplaceStencilOp}));
  c.position.set(24,5,0);c.renderOrder=ord+.5;c.userData.plane=1;c.onAfterRender=r=>r.clearStencil();g.add(c);caps.push(c);ord++}
}
// ผิวถนนต่อเนื่องและหลักนำทางริมถนน
function road(){const g=new T3.Group(),y=ZR[3]-D.Z0,a=D.xc1,b=D.xc2,w=D.YB,LM=o=>new T3.MeshLambertMaterial({clippingPlanes:clip,clipShadows:true,...o});groups.soil.add(g);
 {const G=new T3.PlaneGeometry(b-a,2*w).rotateX(-Math.PI/2),n=G.attributes.position.count;G.setAttribute('kind',new T3.Float32BufferAttribute(Array(n).fill(4),1));const m=new T3.Mesh(G,dress(LM({color:COL.lat})));m.position.set((a+b)/2,y+.012,0);m.receiveShadow=true;g.add(m);extra.push(m)}
 const put=(G,m,x,h,z,n)=>{const o=new T3.Mesh(G,m);o.position.set(x,y+h,z);o.castShadow=o.receiveShadow=true;g.add(o);if(n){o.userData.rng=[[1e9,n]];hitM.push(o)}};
 const wh=LM({color:0xe9e9e4}),bk=LM({color:0x1b1c1e});
 const W=.17,rf=new T3.MeshBasicMaterial({color:0xffffff,clippingPlanes:clip}),SEG=[[0,.07,wh],[.07,.17,bk],[.24,.2,wh],[.44,.18,bk],[.62,.165,wh]].map(([z,h,m])=>[new T3.BoxGeometry(W,h,W),m,z+h/2]),tip=new T3.ConeGeometry(W/Math.SQRT2,.08,4).rotateY(Math.PI/4).toNonIndexed(),rG=new T3.BoxGeometry(.03,.13,.006),dG=new T3.BoxGeometry(.006,.006,.008);tip.computeVertexNormals();
 for(const x of [a+.3,b-.3])for(let z=-Math.floor((w-1)/4)*4;z<=w-1;z+=4){if(x<(a+b)/2&&Math.abs(z)<1.8)continue;for(const [G,m,h] of SEG)put(G,m,x,h,z,'หลักนำทางริมถนน');put(tip,wh,x,.825,z,'หลักนำทางริมถนน');for(const e of [1,-1]){put(rG,rf,x,.705,z+e*(W/2+.003));for(const h of [.655,.755])put(dG,bk,x,h,z+e*(W/2+.004))}}}
// ก้อนหินเรียงและกอหญ้า (เฉพาะโหมดสมจริง)
function nature(){
 // ปิดช่องว่างระหว่างลาดทำนบกับมุมนอกกำแพง
 const dm=ripT.find(t=>t[3].x<-.2&&Math.abs(t[3].z)<.01);if(dm){const [a,,,n]=dm,X0=D.xg0-2.3,X1=D.xh+.27,at=(x,z)=>new T3.Vector3(x,a.y-(x-a.x)*n.x/n.y,z);for(const k of [-1,1]){const u=k*(D.yo+.02),w=k*(D.yo+2.2);ripT.push([at(X0,u),at(X1,u),at(X1,w),n],[at(X0,u),at(X1,w),at(X0,w),n])}}
const soil=groups.soil,ar=T=>T.reduce((s,[a,b,c])=>s+b.clone().sub(a).cross(c.clone().sub(a)).length()/2,0),dR=Math.min(1,900/ar(ripT)),dG=Math.min(1,1700/ar(grasT)),sample=(T,den)=>{const o=[];for(const [a,b,c,n] of T){const u=b.clone().sub(a),v=c.clone().sub(a);let k=u.clone().cross(v).length()/2*den;k=Math.floor(k)+(rnd()<k%1);while(k-->0){let s=rnd(),t=rnd();if(s+t>1){s=1-s;t=1-t}o.push([a.clone().addScaledVector(u,s).addScaledVector(v,t),n])}}return o};
 const TT=new Map();for(const t of [...ripT,...grasT]){const X=t.slice(0,3).map(p=>p.x),Z=t.slice(0,3).map(p=>p.z);for(let i=Math.floor(Math.min(...X)/2);i<=Math.floor(Math.max(...X)/2);i++)for(let j=Math.floor(Math.min(...Z)/2);j<=Math.floor(Math.max(...Z)/2);j++){const k=i+','+j;TT.has(k)?TT.get(k).push(t):TT.set(k,[t])}}
 const topY=(x,z)=>{let y=-1e9;for(const [a,b,c,n] of TT.get(Math.floor(x/2)+','+Math.floor(z/2))||[]){const A=(b.x-a.x)*(z-a.z)-(b.z-a.z)*(x-a.x),B=(c.x-b.x)*(z-b.z)-(c.z-b.z)*(x-b.x),E=(a.x-c.x)*(z-c.z)-(a.z-c.z)*(x-c.x);if((A>=0&&B>=0&&E>=0)||(A<=0&&B<=0&&E<=0))y=Math.max(y,a.y-((x-a.x)*n.x+(z-a.z)*n.z)/n.y)}return y};
 const M=new T3.Matrix4(),Q=new T3.Quaternion(),Y=new T3.Vector3(0,1,0),C=new T3.Color();
 // หินใหญ่หน้าแบนเรียงชิด: แบ่งผิวลาดเป็นช่อง Voronoi ทีละระนาบ แล้วตัดขอบให้พอดีผิว
 const SC=1/Math.sqrt(dR),PG=new Map(),SP=[],SN=[],SK=[],SI=[],GREY=[0x878c92,0x8c9196,0x82878e,0x91959a,0x898d91],TAN=[0x928d85,0x8d8880,0x969088];
 for(const t of ripT){const n=t[3],k=[n.x.toFixed(2),n.y.toFixed(2),n.z.toFixed(2),n.dot(t[0]).toFixed(1)].join();PG.has(k)?PG.get(k).push(t):PG.set(k,[t])}
 for(const T of PG.values()){const n=T[0][3],O=T[0][0],U=new T3.Vector3(n.y,-n.x,0);if(U.lengthSq()<1e-4)U.set(1,0,0);U.normalize();const W=n.clone().cross(U),q=new T3.Vector3(),to=p=>{q.copy(p).sub(O);return[q.dot(U),q.dot(W)]};
  const cz=1.5,TG=new Map(),tri=T.map(t=>{const f=[to(t[0]),to(t[1]),to(t[2])];return f});
  tri.forEach(t=>{const X=t.map(p=>p[0]),Z=t.map(p=>p[1]);for(let i=Math.floor(Math.min(...X)/cz);i<=Math.floor(Math.max(...X)/cz);i++)for(let j=Math.floor(Math.min(...Z)/cz);j<=Math.floor(Math.max(...Z)/cz);j++){const k=i+','+j;TG.has(k)?TG.get(k).push(t):TG.set(k,[t])}});
  const inn=(x,y)=>{const wx=O.x+U.x*x+W.x*y,wz=O.z+U.z*x+W.z*y;if(topY(wx,wz)>O.y+U.y*x+W.y*y+.012)return false;if(hull.length&&n.x<-.2&&Math.abs(n.z)<.01){const X=O.x+U.x*x+W.x*y,Z=Math.abs(O.z+U.z*x+W.z*y),z0=Math.min(...hull.map(p=>p[1]))+.02;if(hull.every((a,i)=>{const b=hull[(i+1)%hull.length];return(b[0]-a[0])*(Z-a[1])-(b[1]-a[1])*(X-a[0])>(a[1]<z0&&b[1]<z0?-.1:.14)*Math.hypot(b[0]-a[0],b[1]-a[1])}))return false}for(const [a,b,c] of TG.get(Math.floor(x/cz)+','+Math.floor(y/cz))||[]){const A=(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]),B=(c[0]-b[0])*(y-b[1])-(c[1]-b[1])*(x-b[0]),E=(a[0]-c[0])*(y-c[1])-(a[1]-c[1])*(x-c[0]),e=2e-3;if((A>-e&&B>-e&&E>-e)||(A<e&&B<e&&E<e))return true}return false};
  const gs=.62*SC,H=new Map(),near=(x,y)=>{const o=[],i=Math.floor(x/gs),j=Math.floor(y/gs);for(let a=-2;a<3;a++)for(let b=-2;b<3;b++){const l=H.get((i+a)+','+(j+b));if(l)o.push(...l)}return o},S=[];
  for(const [p] of sample(T,55*dR).sort(()=>rnd()-.5)){const [x,y]=to(p),r=Math.min(.6,Math.max(.2,.38*Math.exp(.3*(rnd()+rnd()+rnd()-1.5)*2)))*SC;if(near(x,y).some(o=>Math.hypot(o[0]-x,o[1]-y)<(o[2]+r)/2))continue;if(!inn(x,y))continue;const s=[x,y,r],k=Math.floor(x/gs)+','+Math.floor(y/gs);H.has(k)?H.get(k).push(s):H.set(k,[s]);S.push(s)}
  for(const s of S){const [x,y]=s,R=.62*SC,gap=(.007+.016*rnd())*SC;let P=[...Array(8)].map((_,i)=>[R*Math.cos(i*Math.PI/4+.3),R*Math.sin(i*Math.PI/4+.3)]);
   for(const o of near(x,y)){if(o==s)continue;const dx=o[0]-x,dy=o[1]-y,l=Math.hypot(dx,dy),d=l/2-gap,N=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],A=(a[0]*dx+a[1]*dy)/l-d,B=(b[0]*dx+b[1]*dy)/l-d;if(A<=0)N.push(a);if(A*B<0){const t=A/(A-B);N.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}P=N;if(P.length<3)break}
   if(P.length<3)continue;
   const E=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.015)continue;const c=Math.min(.35,.045*SC/l),m=l>.3*SC?[c,.36,.66,1-c]:l>.15*SC?[c,.5,1-c]:[c,1-c];for(const t of m){const j=(rnd()-.5)*(t==c||t==1-c?.012:.026)*SC;E.push([a[0]+(b[0]-a[0])*t+j,a[1]+(b[1]-a[1])*t-j])}}
   if(E.length<3)continue;
   let cx=0,cy=0;for(const e of E){if(!inn(x+e[0],y+e[1])){let lo=0,hi=1;for(let i=0;i<9;i++){const m=(lo+hi)/2;inn(x+e[0]*m,y+e[1]*m)?lo=m:hi=m}e[0]*=lo;e[1]*=lo}cx+=e[0]/E.length;cy+=e[1]/E.length}
   let ar=0;for(let i=0;i<E.length;i++){const a=E[i],b=E[(i+1)%E.length];ar+=(a[0]*b[1]-a[1]*b[0])/2}if(ar<.012)continue;
   const h=(.035+.045*rnd())*SC,tx=(rnd()-.5)*.11,ty=(rnd()-.5)*.11,b0=SP.length/3,m=E.length;C.set(rnd()<.1?TAN[Math.floor(rnd()*3)]:GREY[Math.floor(rnd()*5)]).multiplyScalar(.76+.13*rnd());
   const put=(a,b,z,na,nb,nn,sh)=>{const X=x+a,Z=y+b,l=Math.hypot(na,nb,nn);SP.push(O.x+U.x*X+W.x*Z+n.x*z,O.y+U.y*X+W.y*Z+n.y*z,O.z+U.z*X+W.z*Z+n.z*z);SN.push((U.x*na+W.x*nb+n.x*nn)/l,(U.y*na+W.y*nb+n.y*nn)/l,(U.z*na+W.z*nb+n.z*nn)/l);SK.push(C.r*sh,C.g*sh,C.b*sh)};
   for(const [f,dz,ou,up,sh] of [[1.02,-1,1,.1,.26],[1,-.034*SC,.9,.5,.72],[.9,-.004,.2,1,.95]])for(const e of E){const a=e[0]-cx,b=e[1]-cy,l=Math.hypot(a,b)||1;put(cx+a*f,cy+b*f,dz==-1?-.05:h+a*tx+b*ty+dz,a/l*ou-tx*up,b/l*ou-ty*up,up,sh*(.94+.12*rnd()))}
   put(cx,cy,h+.006,-tx,-ty,1,1.04);
   for(let i=0;i<m;i++){const j=(i+1)%m;for(const r of [0,m])SI.push(b0+r+i,b0+r+j,b0+r+m+j,b0+r+i,b0+r+m+j,b0+r+m+i);SI.push(b0+2*m+i,b0+2*m+j,b0+3*m)}}}
 {const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(SP,3));g.setAttribute('normal',new T3.Float32BufferAttribute(SN,3));g.setAttribute('color',new T3.Float32BufferAttribute(SK,3));g.setIndex(SI);
  const mt=new T3.MeshLambertMaterial({vertexColors:true,clippingPlanes:clip,clipShadows:true});
  mt.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('void main() {','varying vec3 vP;void main() {vP=(modelMatrix*vec4(position,1.)).xyz;');
   s.fragmentShader=s.fragmentShader.replace('void main() {','varying vec3 vP;\n'+GL+'void main() {').replace('#include <color_fragment>',`#include <color_fragment>
 float sA=fb(vP*5.),sB=vn(vP*55.),sF=exp(-length(vViewPosition)*.045);diffuseColor.rgb*=(.74+.52*sA)*(.9+.2*fb(vP*1.1))*mix(1.,.82+.36*sB,sF);`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 {float hh=((fb(vP*7.)*.075+abs(fb(vP*3.3+5.)-.5)*.09)+vn(vP*40.)*.004)*sF;vec3 px=dFdx(vViewPosition),py=dFdy(vViewPosition),r1=cross(py,normal),r2=cross(normal,px);float dt=dot(px,r1);normal=normalize(abs(dt)*normal+sign(dt)*(dFdx(hh)*r1+dFdy(hh)*r2));}`);};
  mt.customProgramCacheKey=()=>'stone3';const m=new T3.Mesh(g,mt);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;soil.add(m);extra.push(m);self.stones=[SP.length/3,SI.length/3,ar(ripT)]}
 const pv=[],pn=[];for(let i=0;i<11;i++){const a=rnd()*6.283,r=.17*Math.sqrt(rnd()),x=r*Math.cos(a),z=r*Math.sin(a),h=.2+.2*rnd(),t=.13*rnd(),c=Math.cos(a),s=Math.sin(a);pv.push(x-s*.012,0,z+c*.012,x+s*.012,0,z-c*.012,x+c*t,h,z+s*t);for(let j=0;j<3;j++)pn.push(c*.3,.95,s*.3)}
 const gg=new T3.BufferGeometry();gg.setAttribute('position',new T3.Float32BufferAttribute(pv,3));gg.setAttribute('normal',new T3.Float32BufferAttribute(pn,3));
 const L=sample(grasT,14*dG),m=new T3.InstancedMesh(gg,new T3.MeshLambertMaterial({side:T3.DoubleSide,clippingPlanes:clip}),L.length);
 L.forEach(([q],i)=>{const s=.7+.8*rnd();M.compose(q,Q.setFromAxisAngle(Y,rnd()*6.283),new T3.Vector3(s,s,s));m.setMatrixAt(i,M);m.setColorAt(i,C.setRGB(.16+.14*rnd(),.24+.12*rnd(),.045))});m.receiveShadow=true;m.frustumCulled=false;soil.add(m);extra.push(m)}
const skyT=(()=>{const c=document.createElement('canvas');c.width=4;c.height=256;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#6f9cc4');g.addColorStop(.55,'#c3d8e4');g.addColorStop(1,'#e9ede9');x.fillStyle=g;x.fillRect(0,0,4,256);const t=new T3.CanvasTexture(c);t.colorSpace=T3.SRGBColorSpace;return t})();
function camera(asp,h){cam.aspect=asp;cam.fov=fov;cam.updateProjectionMatrix();
 const k=Math.max(1,1.5/asp),r=sph.r*(asp<1?Math.min(k,cur?2.4:1.75):k);
 cam.position.set(tgt.x+r*Math.cos(sph.e)*Math.cos(sph.a),tgt.y+r*Math.sin(sph.e),tgt.z+r*Math.cos(sph.e)*Math.sin(sph.a));cam.lookAt(tgt);cam.updateMatrixWorld()}
let slice=null,only=null,rOn=0,rOk=null;const CAT=[['out','ผิวนอก / ผิวล่างฐาน'],['in','ผิวใน'],['add','เสริมพิเศษ'],['ver','เหล็กยืน'],['dis','กันร้าว / ปลอก']];
function draw(w,h,pr,width){ren.setPixelRatio(pr);ren.setSize(w,h,false);res.value.set(w*pr,h*pr);lw.value=width;camera(w/h);px.value=2*Math.tan(cam.fov*Math.PI/360)/(h*pr);ren.render(scene,cam)}
function labels(w,h){let s='';const box=[],hb=$('head').offsetTop+$('head').offsetHeight+16;
 if(on.bar)for(const {n,m,pts} of BAR){if(!m.n||(only&&!only.includes(m.n)))continue;let best=null,bd=1e9;for(const [a,b] of pts)for(const t of [.5,.25,.75]){const x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,z=a.z+(b.z-a.z)*t;if(x<cutX.value.x+.05||x>cutX.value.y-.05||z>cutZ.value)continue;const q=new T3.Vector3(x,y,z),e=q.distanceTo(tgt)*.6+q.distanceTo(cam.position)*.4;if(e>=bd)continue;const p=q.project(cam);if(p.z>1||Math.abs(p.x)>.86||(1-p.y)*h/2<hb||p.y<-.72)continue;bd=e;best=p}
  if(!best)continue;const X=(best.x+1)*w/2,Y=(1-best.y)*h/2,sx=X<w/2?-1:1;let ok=0;for(const [dx,dy] of [[34,-34],[52,-14],[20,-54],[58,-48],[40,30],[70,4],[78,-72],[24,62],[96,-30],[-40,-44],[-48,28],[110,40]]){const cx=X+sx*dx,cy=Y+dy,bb=[cx-15,cy-15,cx+15,cy+15];if(cx<16||cx>w-16||cy<hb||cy>h-20||box.some(q=>bb[0]<q[2]&&bb[2]>q[0]&&bb[1]<q[3]&&bb[3]>q[1]))continue;box.push(bb);s+=`<path d="M${X} ${Y}L${cx} ${cy}" style="stroke:#c11f1f;stroke-width:1.4"/><circle cx="${X}" cy="${Y}" r="3" style="fill:#c11f1f"/><circle cx="${cx}" cy="${cy}" r="12.5" style="fill:#c11f1f"/><text x="${cx}" y="${cy+5}" text-anchor="middle" style="fill:#fff;stroke:none;font-weight:700;font-size:14px">${m.n}</text>`;break}}if(on.lab)for(let [t,x,y,z,L,c] of LAB){if(!on[L])continue;if(-y>cutZ.value+.01){if(!c)continue;y=-cutZ.value}const p=V([x,y,z]).project(cam);if(p.z>1)continue;
 const X=(p.x+1)*w/2,Y=(1-p.y)*h/2,W=t.length*7.6;if(X<8||Y<90||X>w-8||Y>h-8)continue;
 for(const d of [34,56,78,100,122]){const ty=Y-d,tx=Math.max(8,Math.min(w-W-8,X+4));if(ty<76)break;const b=[tx,ty-15,tx+W,ty+5];if(box.some(q=>b[0]<q[2]&&b[2]>q[0]&&b[1]<q[3]&&b[3]>q[1]))continue;box.push(b);s+=`<path d="M${X} ${Y}V${ty+4}"/><circle cx="${X}" cy="${Y}" r="2.5"/><text x="${tx}" y="${ty}">${t}</text>`;break}}
 $('lab').innerHTML=s}
function frame(){if(rOn){rTick();requestAnimationFrame(frame);return}if(dirty){dirty=false;const w=$('stage').clientWidth,h=$('stage').clientHeight,pr=Math.min(devicePixelRatio||1,2);draw(w,h,pr,.45+.65*pr);labels(w,h)}requestAnimationFrame(frame)}
function sync(){const rl=!!real.value&&!on.bar;rv.value=rl?1:0;ren.setClearColor(on.bar?0xf6f8f9:0xe6eef2);
 {const c=slice&&on.bar?slice.map(x=>fit([x,0,80])[0]):[-999,999];cutX.value.set(...c);sA_.constant=-c[0];sB_.constant=c[1];const u=groups.bar?.userData;if(u?.sec)u.sec.visible=!!(slice&&slice[0]==20.2);}
 $('hint').innerHTML=on.bar?CAT.map(([k,t])=>`<span class="lg"><i style="background:rgb(${BARC[k]})"></i>${t}</span>`).join(''):HINT;scene.background=rl?skyT:null;sun.castShadow=rl;sun.intensity=rl?3.3:2;sun.color.set(rl?0xfff0d8:0xffffff);hemi.intensity=rl?1.25:1.6;hemi.color.set(rl?0xd5e4f2:0xffffff);hemi.groundColor.set(rl?0x6d5f49:0x888877);for(const l of allLines)l.visible=!rl;for(const e of extra)e.visible=rl;ren.shadowMap.needsUpdate=true;
 document.querySelectorAll('#mode button').forEach((b,i)=>b.setAttribute('aria-pressed',(i==0)==!!real.value));
 for(const [k] of LAY)if(groups[k])groups[k].visible=!!on[k];
 const x=!!on.bar;for(const [m,l] of conMats){m.transparent=x;m.opacity=x?(slice?.13:.10):1;m.depthWrite=!x;m.needsUpdate=true;l.uniforms.op.value=x?.38:1}
 const c=+$('cut').value,y=c?-(D.yo+1.75)+c/100*(2*D.yo+1.7):-99;plane.constant=c?-y:99;cutZ.value=c?-y:99;
 for(const s of caps){s.visible=c>0&&!(x&&groups.con.children.includes(s.parent));if(s.userData.plane)s.position.z=-y-.0005}
 $('cl').textContent='ผ่ารูปตัดตามยาว: '+(c?(Math.abs(y)<.05?'แนวศูนย์กลาง':`ห่างศูนย์กลาง ${Math.abs(y).toFixed(2)} ม.`):'ไม่ผ่า');
 const u=$('lift').value/100;for(const g of lifts)g.position.y=u;$('gl').textContent='ยกบานระบาย: '+(u?u.toFixed(2)+' ม.':'ปิด');
 document.querySelectorAll('#lay button').forEach(b=>b.setAttribute('aria-pressed',!!on[b.dataset.k]));
 document.querySelectorAll('#views button').forEach((b,i)=>b.setAttribute('aria-pressed',i==cur));dirty=true}
// ย้ายมุมมองตั้งต้นให้พอดีกับขนาดอาคารที่กรอก
function fit(p){const A=[0,7.25,8.5,18,32.3,42],B=[0,D.xg0,D.xh,D.xcc,D.xe,D.xL],k=D.xL/42,ky=Math.max(D.yo/2.65,k*.9),m=(v,a,b,s)=>{const n=a.length-1;if(v<=a[0])return b[0]+(v-a[0])*s;if(v>=a[n])return b[n]+(v-a[n])*s;let i=0;while(v>a[i+1])i++;return b[i]+(v-a[i])/(a[i+1]-a[i])*(b[i+1]-b[i])};return[m(p[0],A,B,k),p[1]*ky,m(p[2],[78,80,84,86],ZR,Math.max(k,(ZR[3]-ZR[0])/8))]}
function view(i){cur=i;const [,e,t,f,l,c,sl,nu]=VIEWS[i];slice=sl||null;only=nu||null;{const b=$('views').children[i],R=$('views');if(b)R.scrollLeft=b.offsetLeft-20}tgt.copy(V(fit(t)));fov=f;const d=V(fit(e)).sub(tgt);sph={r:d.length(),a:Math.atan2(d.z,d.x),e:Math.min(1.553,Math.asin(d.y/d.length()))};
 for(const k in on)if(k!='lab')on[k]=l.split(' ').includes(k)||(!i&&real.value&&k=='soil')?1:0;$('cut').value=c;$('name').textContent='';sync()}
$('views').innerHTML=VIEWS.map((v,i)=>`<button data-i="${i}">${v[0]}</button>`).join('');
$('lay').innerHTML=LAY.map(v=>`<button data-k="${v[0]}">${v[1]}</button>`).join('');
$('mode').onclick=e=>{const b=e.target.closest('button');if(b){real.value=b.dataset.r=='1'?1:0;if(!cur)view(0);else sync()}};
$('views').onclick=e=>{const b=e.target.closest('button');if(b)view(+b.dataset.i)};
$('lay').onclick=e=>{const b=e.target.closest('button');if(b){on[b.dataset.k]^=1;sync()}};
$('cut').oninput=$('lift').oninput=sync;
// หมุน / เลื่อน / ซูม
const P=new Map(),cv=$('cv');let moved=0;
function pan(dx,dy){const s=cam.position.distanceTo(tgt)*2*Math.tan(fov*Math.PI/360)/cv.clientHeight,e=cam.matrixWorld.elements;tgt.x-=(e[0]*dx-e[4]*dy)*s;tgt.y-=(e[1]*dx-e[5]*dy)*s;tgt.z-=(e[2]*dx-e[6]*dy)*s}
const zoom=k=>{sph.r=Math.max(2,Math.min(140,sph.r*k));dirty=true};
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);if(!P.size)moved=0;P.set(e.pointerId,[e.clientX,e.clientY])};
cv.onpointermove=e=>{const p=P.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];moved+=Math.abs(dx)+Math.abs(dy);
 if(P.size==2){const o=[...P].find(q=>q[0]!=e.pointerId)[1],a=Math.hypot(p[0]-o[0],p[1]-o[1]),b=Math.hypot(e.clientX-o[0],e.clientY-o[1]);if(b>5)zoom(a/b);pan(dx/2,dy/2)}
 else if(e.buttons&2||e.shiftKey)pan(dx,dy);else{sph.a+=dx*.006;sph.e=Math.max(-.6,Math.min(1.553,sph.e+dy*.006))}
 p[0]=e.clientX;p[1]=e.clientY;dirty=true};
cv.onpointerup=e=>{if(P.size==1&&moved<8)tap(e);P.delete(e.pointerId)};cv.onpointercancel=e=>P.delete(e.pointerId);
cv.oncontextmenu=e=>e.preventDefault();cv.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.001))},{passive:false});
addEventListener('keydown',e=>{if(/INPUT|SELECT/.test(e.target.tagName))return;const k={ArrowLeft:[.1,0],ArrowRight:[-.1,0],ArrowUp:[0,.08],ArrowDown:[0,-.08]}[e.key];if(k){sph.a+=k[0];sph.e=Math.max(-.6,Math.min(1.553,sph.e+k[1]));dirty=true}});
function tap(e){if(on.bar){const r=cv.getBoundingClientRect(),X=e.clientX-r.left,Y=e.clientY-r.top;let bd=14,nm='';const s=p=>{const q=p.clone().project(cam);return[(q.x+1)*r.width/2,(1-q.y)*r.height/2,q.z]};
  for(const {n,pts} of BAR)for(const [a,b] of pts){if((a.x+b.x)/2<cutX.value.x-.4&&Math.max(a.x,b.x)<cutX.value.x||Math.min(a.x,b.x)>cutX.value.y||Math.min(a.z,b.z)>cutZ.value)continue;const p=s(a),q=s(b);if(p[2]>1||q[2]>1)continue;const dx=q[0]-p[0],dy=q[1]-p[1],t=Math.max(0,Math.min(1,((X-p[0])*dx+(Y-p[1])*dy)/(dx*dx+dy*dy||1))),d=Math.hypot(X-p[0]-dx*t,Y-p[1]-dy*t)+(p[2]*(1-t)+q[2]*t)*2;if(d<bd){bd=d;nm=n}}
  $('name').textContent=nm;return}
 const r=cv.getBoundingClientRect(),ray=new T3.Raycaster();ray.setFromCamera(new T3.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),cam);
 const h=ray.intersectObjects(hitM.filter(m=>on[m.parent.parent===groups.con?'con':Object.keys(groups).find(k=>groups[k]===m.parent.parent)]),false).find(h=>h.point.z<=cutZ.value+.001);
 $('name').textContent=h?h.object.userData.rng.find(q=>h.faceIndex<q[0])[1]:''}
new ResizeObserver(()=>{dirty=true}).observe($('stage'));
self.shot=i=>{view(i);draw(1920,1080,2,2.6);return cv.toDataURL('image/png')};
self.still=(i,lab,r=1)=>{real.value=r;view(i);on.lab=lab?1:0;sync()};
// ---------- แผงพารามิเตอร์
const PK='b2-3d-params',ESC=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),N2=(x,n=2)=>Number.isFinite(x)?x.toFixed(n):'–';
let val={},job='';try{const q=JSON.parse(localStorage.getItem(PK)||'{}');for(const k of [...F.map(f=>f[1]),...ST.flatMap((_,i)=>['d'+(i+1),'s'+(i+1)])])if(Number.isFinite(q.v?.[k]))val[k]=q.v[k];job=typeof q.job=='string'?q.job:''}catch(e){}
const FF=F.filter(f=>f[1]!='W'||1),GR=[...new Set(FF.map(f=>f[0]))];
$('fields').innerHTML=`<label class="wide" for="p-job"><span>ชื่อโครงการ (แสดงบนหัวเรื่อง)</span><input id="p-job" type="text" autocomplete="off"></label>`+GR.map((g,i)=>`<details ${i==0||i==2?'open':''}><summary>${ESC(g)}</summary><div class="grid">${FF.filter(f=>f[0]==g).map(([,k,sy,nm,u,,a])=>`<label for="p-${k}"><span>${sy?`<b>${ESC(sy)}</b> `:''}${ESC(nm)}${u?` <i>${ESC(u)}</i>`:''}</span><input id="p-${k}" data-k="${k}" type="text" inputmode="decimal" autocomplete="off"${a?' data-a="1"':''}></label>`).join('')}</div></details>`).join('')+`<details open><summary>เหล็กเสริม เบอร์ 1-15</summary><p class="bn">เว้นว่าง = โปรแกรมเลือกให้ ตัวเลขจางคือค่าที่ใช้อยู่</p><div class="bg"><b>เบอร์</b><b>ขนาด ø (มม.)</b><b>ระยะ @ (ม.)</b><b>ผล</b>${ST.map((s,i)=>{const n=i+1,p=n==3?2:n==15?14:0;return `<span class="bi" title="${ESC(s[3])}">${n}</span><label for="p-d${n}"><input id="p-d${n}" data-k="d${n}" data-a="1" data-b="6,32" type="text" inputmode="decimal" autocomplete="off" aria-label="เบอร์ ${n} ขนาด มม."></label>${p?`<span class="bs">เท่าเบอร์ ${p}</span>`:`<label for="p-s${n}"><input id="p-s${n}" data-k="s${n}" data-a="1" data-b="0.05,0.5" type="text" inputmode="decimal" autocomplete="off" aria-label="เบอร์ ${n} ระยะ ม."></label>`}<span class="bk" id="k-${n}"></span><small>${ESC(s[3])}</small>`}).join('')}</div></details>`;
const DEF=()=>ST.map(s=>[s[1],s[2]]),inputs=[...document.querySelectorAll('#fields [data-k]')],dflt=Object.fromEntries(F.map(f=>[f[1],f[5]]));
const calc=()=>solve(val);
const fill=()=>{for(const e of inputs){const k=e.dataset.k;if(document.activeElement!=e||!e.value)e.value=k in val?val[k]:e.dataset.a?'':dflt[k]}$('p-job').value=job};
let built=false,last=null;
function apply(keep){
 const r=calc(),m=GEO.make(r);last={r,m};dirtyDw();for(const o of r.st){r.auto['d'+o.n]=o.d;r.auto['s'+o.n]=o.s.toFixed(2);const k=$('k-'+o.n);k.textContent=o.ok?'ผ่าน':'ไม่ผ่าน';k.className='bk'+(o.ok?'':' no');k.title=Number.isFinite(o.req)?`${o.as.toFixed(2)} ต้องการ ${o.req.toFixed(2)} ซม.²/ม.`:''}for(const e of inputs)if(e.dataset.b)e.placeholder=r.auto[e.dataset.k];else if(e.dataset.a)e.placeholder='อัตโนมัติ '+(Number.isFinite(r.auto[e.dataset.k])?r.auto[e.dataset.k]:'–');
 $('head').querySelector('h1').textContent='อาคารอัดน้ำ B-2'+(job?' '+job:'');
 const bad=r.chk.filter(c=>!c.ok),E=m.err.length;$('stat').className=E?'err':bad.length||m.warn.length?'warn':'good';
 $('stat').innerHTML=E?`<b>สร้างโมเดลไม่ได้ โมเดลที่เห็นยังเป็นค่าก่อนหน้า</b><ul>${m.err.map(t=>`<li>${ESC(t)}</li>`).join('')}</ul>`:`<b>ตรวจตามรายการคำนวณ ผ่าน ${r.chk.length-bad.length} จาก ${r.chk.length} ข้อ</b>`+(bad.length||m.warn.length?`<ul>${bad.map(c=>`<li><b>${ESC(c.t)}</b> ไม่ผ่าน: ${ESC(c.a)} แนะนำ ${ESC(c.w)}</li>`).join('')}${m.warn.map(t=>`<li>${ESC(t)}</li>`).join('')}</ul>`:'')+(r.stAuto?'<p>เหล็กเสริมตามแบบมาตรฐานไม่พอกับค่านี้ โมเดลจึงใช้ขนาดและระยะที่คำนวณเลือกให้</p>':'');
 $('open').classList.toggle('bad',!!(E||bad.length));
 $('dims').innerHTML=[['Qdesign',r.qd,'ลบ.ม./วิ.'],['V ในท่อ',r.vp,'ม./วิ.'],['L1',r.L1,'ม.'],['L2',r.L2,'ม.'],['L3',r.L3,'ม.'],['L4',r.L4,'ม.'],['L5',r.L5,'ม.'],['L7',r.L7,'ม.'],['B1',r.B1,'ม.'],['B4',r.B4,'ม.'],['"ฉ"',r.eF,'ม.รสม.'],['"ญ"',r.eY,'ม.รสม.'],['ยาวรวม',r.L1+r.L2+r.L3+r.L4,'ม.'],['Cw',r.cwc,'']].map(([a,b,c])=>`<div><dt>${ESC(a)}</dt><dd>${N2(b)} <i>${c}</i></dd></div>`).join('');
 try{localStorage.setItem(PK,JSON.stringify({v:val,job}))}catch(e){}
 $('bars').innerHTML='';if(E){if(!built){const k=val;val={};apply();val=k;apply()}return}
 const od=built?{...D}:null,oz=ZR;D=m.D;LAB=D.LAB;ZR=[r.eN,Math.max(r.eK,r.eN+.01),r.rnk,r.eD];lvl.value.set(r.rnk-D.Z0,r.rns2-D.Z0,D.xh-.1,D.xe-.1);
 const L=Math.max(46,(D.xb-D.xa)*.62),hy=Math.max(34,D.YB*1.7);sun.target.position.set((D.xa+D.xb)/2,0,0);sun.position.copy(sun.target.position).add(new T3.Vector3(-37,74,55));Object.assign(sun.shadow.camera,{left:-L,right:L,top:hy,bottom:-hy,near:1,far:260});sun.shadow.camera.updateProjectionMatrix();
 $('lift').max=Math.round(r.H3*100);if(+$('lift').value>+$('lift').max)$('lift').value=$('lift').max;
 clear();build(m.R);barTable(m.R);road();nature();rOk=r;RR?.drop();for(const k of Object.values(caps))if(k.userData.plane)k.position.x=(D.xa+D.xb)/2;
 $('name').textContent='';if(keep&&built)sync();else view(cur);built=true}
function barTable(R){const o=R.filter(q=>q[1]=='bar').sort((a,b)=>(a[2].n||99)-(b[2].n||99)),n=p=>{let L=0;for(let i=1;i<p.length;i++)L+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1],p[i][2]-p[i-1][2]);return L};
 $('bars').innerHTML='<p>จำนวนและความยาวนับจากเส้นในโมเดล ยังไม่รวมระยะทาบ</p>'+o.map(([t,,m,F])=>`<div><i style="background:rgb(${m.c})"></i><span>${ESC(t)}</span><b>${F.length} เส้น<br>${F.reduce((s,p)=>s+n(p),0).toFixed(0)} ม.</b></div>`).join('')}
let tm;const later=()=>{clearTimeout(tm);$('stat').classList.add('busy');tm=setTimeout(()=>{$('stat').classList.remove('busy');apply(true)},350)};
$('fields').addEventListener('input',e=>{const t=e.target;if(t.id=='p-job'){job=t.value.trim().slice(0,80);later();return}const k=t.dataset.k;if(!k)return;const s=t.value.trim().replace(',','.'),x=Number(s);const lim=t.dataset.b?.split(',').map(Number),bad=s!==''&&(!Number.isFinite(x)||(lim&&(x<lim[0]||x>lim[1])));t.setAttribute('aria-invalid',bad);if(bad)return;if(s===''||(!t.dataset.a&&x===dflt[k]))delete val[k];else val[k]=x;t.closest('label').classList.toggle('chg',k in val);later()});
$('fields').addEventListener('focusout',e=>{const t=e.target;if(t.dataset?.k&&t.value.trim()===''&&!t.dataset.a)t.value=dflt[t.dataset.k]});
const marks=()=>inputs.forEach(e=>{e.closest('label').classList.toggle('chg',e.dataset.k in val);e.removeAttribute('aria-invalid')});
$('reset').onclick=()=>{val={};job='';fill();marks();apply();};
const pan2=o=>{document.body.classList.toggle('side',o);$('open').setAttribute('aria-expanded',o);dirty=true};
$('open').onclick=()=>pan2(!document.body.classList.contains('side'));$('close').onclick=()=>{pan2(false);$('open').focus()};
self.b2={set:(v)=>{val=v;fill();marks();apply()},get D(){return D}};
fill();marks();
setTimeout(()=>{try{apply();frame();self.ready=1}catch(e){console.error(e);$('hint').textContent='สร้างโมเดลไม่สำเร็จ ลองเปิดหน้านี้ใหม่'}},30);
// ---------- แบบก่อสร้าง
let dwSh=null,dwN=0,dwZ=0,dwRun=0,dl=null,dwT;const DK='b2-dw-info',INF=[['office','สำนักงาน / โครงการชลประทาน'],['place','สถานที่ก่อสร้าง'],['no','แบบเลขที่'],['des','ออกแบบ'],['drw','เขียน'],['chk','ตรวจ'],['pro','เสนอ'],['agr','เห็นชอบ'],['app','อนุมัติ']],inf={};
try{const q=JSON.parse(localStorage.getItem(DK)||'{}');for(const [k] of INF)if(typeof q[k]=='string')inf[k]=q[k].slice(0,80)}catch(e){}
function dirtyDw(){dwSh=null;if($('dw')&&!$('dw').hidden){clearTimeout(dwT);dwT=setTimeout(makeDw,300)}}
$('dwf').innerHTML=INF.map(([k,t])=>`<label for="d-${k}">${t}<input id="d-${k}" data-k="${k}" type="text" maxlength="80" autocomplete="off"></label>`).join('');
for(const e of $('dwf').querySelectorAll('input'))e.value=inf[e.dataset.k]||'';
$('dwf').oninput=e=>{inf[e.target.dataset.k]=e.target.value.trim();try{localStorage.setItem(DK,JSON.stringify(inf))}catch(_){}dirtyDw()};
const say=(t,b)=>{$('dmsg').textContent=t;$('dmsg').style.color=b?'#8a1c0c':''},btn=o=>{$('dpdf').disabled=$('ddxf').disabled=!o||!dl};
// ภาพ 3 มิติในชุดแบบ: พื้นขาว ฉายเบอร์เหล็กลงบนแผ่นเป็นเส้นคม
const SP={cov:[[13.6,-6.6,84.1],[23.2,.2,80.6],33,'con bar',0,[19.6,29]],all:VIEWS[7].slice(1),cor:VIEWS[9].slice(1),box:VIEWS[8].slice(1),out:VIEWS[11].slice(1),inl:[[-7,-12.5,91.5],[5.4,.2,82.2],37,'con bar',0,[-1,9.2]],itp:[[4.4,-.3,102],[4.4,0,82],33,'con bar',0,[-1,9.2]],ift:[[3.2,-7.4,82.2],[7,-3.2,80.9],36,'con bar',0,[4.4,9.2]],mid:[[18.7,-1.5,83.1],[20.9,.05,81.75],34,'con bar',0,[20.2,21.7]],otp:[[37,-.3,96],[37,0,78],38,'con bar',0,[31.2,43]],ojt:[[27.2,-6.4,82.4],[32.6,-1.2,79.2],38,'con bar',0,[30.6,35]]};
const jpg=(c,q=.88)=>{const b=atob(c.toDataURL('image/jpeg',q).split(',')[1]),u=new Uint8Array(b.length);for(let j=0;j<b.length;j++)u[j]=b.charCodeAt(j);return u};
function snaps(S){const k=[cur,real.value,sph,tgt.clone(),fov,{...on},$('cut').value,$('lift').value,slice,only],n0=VIEWS.length;$('lift').value=0;
 const shot=(sp,rl,W,H)=>{VIEWS[n0]=['',...sp];real.value=rl;view(n0);on.lab=0;sync();scene.background=null;ren.setClearColor(0xffffff);draw(W,H,1,W/900)};
 try{for(const s of S)for(const {x,y,w,h,v,fade,tags} of s.pics||[]){const W=Math.round(Math.min(1900,w*7)),H=Math.round(W*h/w),c=document.createElement('canvas');c.width=W;c.height=H;const q=c.getContext('2d');q.fillStyle='#fff';q.fillRect(0,0,W,H);
  if(v=='exp'){const h1=Math.round(H*.56),E=[[-13,-27,99],[21,0,80.2],36],E2=[[-17,-35,111],[21,2,76.5],41];[['con bar',0,.44,E],['con gate rail',0,.235,E],['con gate rail soil',1,-.06,E2]].forEach(([l,rl,o,e])=>{shot([...e,l,0],rl,W,h1);const t=document.createElement('canvas');t.width=W;t.height=h1;const z=t.getContext('2d');z.drawImage(cv,0,0,W,h1);const I=z.getImageData(0,0,W,h1),d=I.data;for(let i=0;i<d.length;i+=4){const m=Math.min(d[i],d[i+1],d[i+2]);if(m>246)d[i+3]=0;else if(m>228)d[i+3]=Math.round((246-m)/18*255)}z.putImageData(I,0,0);q.drawImage(t,0,Math.round(H*o))})}
  else{shot(SP[v],0,W,H);q.drawImage(cv,0,0,W,H)}
  if(fade){const g=q.createLinearGradient(0,H*.7,0,H);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(1,'#fff');q.fillStyle=g;q.fillRect(0,0,W,H);const g2=q.createLinearGradient(0,0,W*.16,0);g2.addColorStop(0,'#fff');g2.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=g2;q.fillRect(0,0,W,H)}
  s.img(x,y,w,h,jpg(c),W,H);s.ops.at(-1).cv=c;
  if(tags){const T=[];for(const {m,pts} of BAR){if(!m.n||(tags!==1&&!tags.includes(m.n)))continue;let best=null,bd=1e9;const st=Math.max(1,pts.length>>7);for(let i=0;i<pts.length;i+=st)for(const t of [.5,.22,.78]){const [a,b]=pts[i];const p=a.clone().lerp(b,t);if(p.x<cutX.value.x+.05||p.x>cutX.value.y-.05)continue;const e=p.distanceTo(cam.position)/sph.r*40,z=p.project(cam);if(z.z>1||Math.abs(z.x)>.82||Math.abs(z.y)>.82)continue;const X=x+(z.x+1)*w/2,Y=y+(z.y+1)*h/2,far=Math.min(34,...T.map(t=>Math.hypot(t[2]-X,t[3]-Y))),c=e-far*1.1;if(c<bd){bd=c;best=z}}if(best)T.push([m.n,m.k,x+(best.x+1)*w/2,y+(best.y+1)*h/2])}
   // เรียงป้ายเป็นวงรอบภาพ ไม่ให้เส้นชี้ไขว้กัน
   const cx=T.reduce((a,t)=>a+t[2],0)/T.length,box=[];T.sort((a,b)=>b[3]-a[3]);for(const [n,kk,X,Y] of T){let ok=null;const sx=X<cx?-1:1;for(const r of [11,15,19,24,30,37,45,54]){for(const a of [.5,.15,.85,-.2,1.2,-.55,-.9]){const px=X+sx*r*Math.cos(a),py=Y+r*Math.sin(a);if(px<x+4||px>x+w-4||py<y+4||py>y+h-4||box.some(b=>Math.hypot(b[0]-px,b[1]-py)<6.4)||T.some(t=>t[0]!=n&&Math.hypot(t[2]-px,t[3]-py)<4.2))continue;ok=[px,py];break}if(ok)break}if(!ok)continue;box.push(ok);s.line([[X,Y],ok],'THIN',0,[40,44,52],.22);s.circ(X,Y,.6,'THIN',1,[40,44,52]);s.tg(ok[0],ok[1],n,kk)}}}
 }finally{VIEWS.length=n0;[cur,real.value,sph,,fov]=k;tgt.copy(k[3]);Object.assign(on,k[5]);$('cut').value=k[6];$('lift').value=k[7];slice=k[8];only=k[9];sync()}}
// ลงสีเงาใต้เส้นในแปลน รูปด้าน และไอโซเมตริก
function shadeDw(S){const k=[cur,real.value,sph,tgt.clone(),fov,{...on},$('cut').value,$('lift').value,slice,only],oc=new T3.OrthographicCamera();$('lift').value=0;try{for(const s of S)for(const q of s.shade||[]){real.value=q.soil?1:0;view(1);for(const n in on)on[n]=n=='con'||n=='gate'||n=='rail'||(n=='soil'&&q.soil)?1:0;sync();for(const l of allLines)l.visible=false;scene.background=null;ren.setClearColor(0xffffff);sun.castShadow=true;ren.shadowMap.needsUpdate=true;
 const {f,u,v}=q,vec=(a,b)=>[0,1,2].map(i=>f.U[i]*a+f.V[i]*b),C=V(vec((u[0]+u[1])/2,(v[0]+v[1])/2)),d=a=>new T3.Vector3(a[0],a[2],-a[1]),N=d(f.N),W=Math.min(2400,Math.round(q.w*9)),H=Math.round(W*q.h/q.w);if(f.V[2]<.5&&Math.abs(f.N[2])>.9)C.y=20;Object.assign(oc,{left:-(u[1]-u[0])/2,right:(u[1]-u[0])/2,top:(v[1]-v[0])/2,bottom:-(v[1]-v[0])/2,near:.1,far:700});oc.up.copy(d(f.V));oc.position.copy(C).addScaledVector(N,-300);oc.lookAt(oc.position.clone().add(N));oc.updateProjectionMatrix();oc.updateMatrixWorld();
 ren.setPixelRatio(1);ren.setSize(W,H,false);ren.render(scene,oc);const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.drawImage(cv,0,0);x.fillStyle=`rgba(255,255,255,${q.soil?.42:Math.abs(q.f.N[2])<.01?.45:.14})`;x.fillRect(0,0,W,H);const b=atob(c.toDataURL('image/jpeg',.86).split(',')[1]),B=new Uint8Array(b.length);for(let j=0;j<b.length;j++)B[j]=b.charCodeAt(j);s.img(q.x,q.y,q.w,q.h,B,W,H);s.ops.at(-1).cv=c}}finally{[cur,real.value,sph,,fov]=k;tgt.copy(k[3]);Object.assign(on,k[5]);$('cut').value=k[6];$('lift').value=k[7];slice=k[8];only=k[9];sync()}}
async function makeDw(){const run=++dwRun;btn(0);if(!last)return;if(last.m.err.length){say('ค่าที่กรอกสร้างแบบไม่ได้ ให้แก้ค่าพารามิเตอร์ก่อน: '+last.m.err.join(', '),1);$('dcv').width=1;$('dws').innerHTML='';return}
 try{const s=await SHEETS(last.r,last.m,{...inf,job},async t=>{if(run!=dwRun)throw 0;say(t+' ...');await new Promise(r=>setTimeout(r))});if(run!=dwRun)return;shadeDw(s);snaps(s);dwSh=s;if(dwN>=s.length)dwN=0;
  $('dws').innerHTML=s.map((q,i)=>(q.pdfOnly&&/^s\d/.test(q.no)?`<b>${ESC(q.title)}</b>`:'')+`<button role="tab" data-i="${i}" aria-selected="${i==dwN}">${i+1}. ${ESC(q.title)}</button>`).join('');show();btn(1);const f=last.r.chk.filter(c=>!c.ok).length;
  say((f?`ค่าที่กรอกไม่ผ่านการตรวจ ${f} ข้อ แบบจะพิมพ์คำเตือนไว้ในกรอบชื่อแบบ `:`แบบครบ ${s.length} แผ่น A3 ตรงกับค่าที่กรอก `)+(dl?'':'บันทึกไฟล์ได้เมื่อเปิดหน้านี้ใน Claude ด้วยบัญชีเจ้าของ'),f)}
 catch(e){if(e!==0&&run==dwRun){console.error(e);say('สร้างแบบไม่สำเร็จ ลองปรับค่าหรือเปิดหน้านี้ใหม่',1)}}}
function show(){if(!dwSh)return;const w=Math.max(280,$('dwc').clientWidth-24),h=Math.max(180,$('dwc').clientHeight-24),base=Math.min(w/OUT.PW,h/OUT.PH),z=base*[1,2,3.5,6][dwZ],d=Math.min(devicePixelRatio||1,2),k=Math.min(z*d,4200/OUT.PW),c=$('dcv');OUT.paint(c,dwSh[dwN],k);c.style.width=OUT.PW*z+'px';c.style.height=OUT.PH*z+'px';$('dwz').children[0].disabled=!dwZ;$('dwz').children[1].disabled=dwZ==3}
$('dws').onclick=e=>{const b=e.target.closest('button');if(!b)return;dwN=+b.dataset.i;for(const q of $('dws').querySelectorAll('button'))q.setAttribute('aria-selected',q==b);dwZ=0;show()};
$('dwz').onclick=e=>{const b=e.target.closest('button');if(!b)return;const c=$('dwc'),fx=(c.scrollLeft+c.clientWidth/2)/c.scrollWidth,fy=(c.scrollTop+c.clientHeight/2)/c.scrollHeight;dwZ=Math.max(0,Math.min(3,dwZ+ +b.dataset.z));show();c.scrollLeft=fx*c.scrollWidth-c.clientWidth/2;c.scrollTop=fy*c.scrollHeight-c.clientHeight/2};
$('plan').onclick=()=>{$('dw').hidden=false;$('dwx').focus();if(dwSh)show();else makeDw()};const shut=()=>{$('dw').hidden=true;$('plan').focus();dirty=true};$('dwx').onclick=shut;$('dw').onkeydown=e=>{if(e.key=='Escape')shut()};addEventListener('resize',()=>{if(!$('dw').hidden)show()});
const dwName=()=>'แบบก่อสร้าง_อาคารอัดน้ำ_B-2'+(job?'_'+job.replace(/[^\p{L}\p{M}\p{N}]+/gu,'_').slice(0,40):'');
async function saveDw(kind){if(!dwSh||!dl)return;btn(0);const s=dwSh;try{say('กำลังเตรียมไฟล์ '+kind.toUpperCase()+' ...');await new Promise(r=>setTimeout(r,20));const data=kind=='pdf'?await OUT.pdf(s,{},i=>say(`กำลังเขียน PDF แผ่นที่ ${i+1} จาก ${s.length}`)):new Blob([OUT.dxf(s)],{type:'application/dxf'}),filename=dwName()+'.'+kind;await dl.save({filename,data});say('ส่งไฟล์ '+filename+' แล้ว')}catch(e){console.warn(e);say('ยังไม่ได้บันทึกไฟล์ กดปุ่มอีกครั้งเพื่อลองใหม่',1)}btn(dwSh)}
$('dpdf').onclick=()=>saveDw('pdf');$('ddxf').onclick=()=>saveDw('dxf');self.dwx={get s(){return dwSh},OUT};
// นอก Claude (GitHub Pages หรือเปิดไฟล์ในเครื่อง) ใช้การดาวน์โหลดของเบราว์เซอร์
const webDl={save:async({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}};
(self.claude?.use?self.claude.use('downloads'):Promise.resolve(webDl)).then(d=>{if(!d)return;dl=d;btn(dwSh);const b=$('save');b.hidden=false;b.onclick=async()=>{b.disabled=true;
 try{draw(1920,1080,2,2.4);const blob=await new Promise(r=>cv.toBlob(r,'image/png'));dirty=true;await d.save({filename:`อาคารอัดน้ำ_B-2_3D_${VIEWS[cur][0].replace(/ /g,'_')}.png`,data:blob})}catch(e){}b.disabled=false;dirty=true}}).catch(()=>{});
// ---------- เรนเดอร์เสมือนจริง
let RR=null,rMv=1,rT=0,rSave=null,rJob=0,rBlob=null,rUrl='';
const RVW=[['ริมน้ำเหนืออาคาร',[-11,-10.5,87.6],[10,0,83.6],44],['หน้าบานระบาย',[-7.5,-3.2,86.6],[9,.2,83.8],46],['มุมสูง',[-24,-33,107],[19,0,81],38],['ท้ายอาคาร',[53,-9,86.6],[30,1,81],46,-130],['บนถนน',[17.5,-17,88.2],[14.5,3,84.8],50],['โดรน',[-34,-62,130],[20,0,80],36]];
function rCam(i){const [,e,t,f,ro]=RVW[i];if(RR){RR.O.rot=ro||0;RR.look();rUI()}tgt.copy(V(fit(t)));fov=f;const d=V(fit(e)).sub(tgt);sph={r:d.length(),a:Math.atan2(d.z,d.x),e:Math.asin(d.y/d.length())};dirty=true}
const rDim=()=>$('rz').value.split(',').map(Number),rSay=t=>{$('rmsg').textContent=t};
function rTick(){if(RR.busy)return;const [W,H]=rDim(),s=$('stage'),k=Math.min(s.clientWidth/W,s.clientHeight/H),w=Math.floor(W*k),h=Math.floor(H*k),q=Math.min(Math.min(devicePixelRatio||1,1.5),1500/Math.max(w,h)),pw=Math.round(w*q),ph=Math.round(h*q);
 if(cv.width!=pw||cv.height!=ph||cv.style.width!=w+'px'){ren.setPixelRatio(1);ren.setSize(pw,ph,false);Object.assign(cv.style,{width:w+'px',height:h+'px',left:(s.clientWidth-w)/2+'px',top:(s.clientHeight-h)/2+'px'});dirty=true}
 if(dirty){dirty=false;rT=performance.now();RR.live(pw,ph,true);return}if(RR.wait){RR.live(pw,ph,false);return}
 if(performance.now()-rT<220||P.size||!$('rout').hidden)return;const n0=RR.n,n=RR.live(pw,ph,false);if(n!=n0&&!rJob)rSay(n<RR.MAXN?`ภาพตัวอย่างกำลังคมขึ้น ${Math.round(n/RR.MAXN*100)}%`:'ภาพตัวอย่างพร้อม กดเรนเดอร์ภาพเพื่อสร้างไฟล์')}
function rUI(){const O=RR.O;$('rs').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k==O.sky));$('rt').setAttribute('aria-pressed',!!O.tree);$('rd').setAttribute('aria-pressed',!!O.dof);$('rsun').value=O.rot;$('rup').value=O.up*100;$('rdn').value=O.dn*100}
function rOpen(){if(!RR){try{RR=RENDERER({T3,ren,scene,cam,sun,hemi,GL,dress,V,groups,hitM,grasT,D:()=>D,r:()=>rOk,camera,sph:()=>sph,tgt:()=>tgt,sun0:()=>{const p=sun.position.clone(),t=sun.target.position.clone(),c={...sun.shadow.camera};return()=>{sun.position.copy(p);sun.target.position.copy(t);for(const k of ['left','right','top','bottom','near','far'])sun.shadow.camera[k]=c[k];sun.shadow.camera.updateProjectionMatrix();sun.target.updateMatrixWorld()}}})}catch(e){console.error(e);$('hint').textContent='เครื่องนี้เรนเดอร์เสมือนจริงไม่ได้';return}
  $('rs').innerHTML=Object.entries(RR.SKY).map(([k,s])=>`<button data-k="${k}">${s.n}</button>`).join('');$('rv').innerHTML=RVW.map((v,i)=>`<button data-i="${i}">${v[0]}</button>`).join('')}
 rSave={real:real.value,on:{...on},cur,slice,only,cut:$('cut').value,sph:{...sph},tgt:tgt.clone(),fov};const bar=on.bar||+$('cut').value;real.value=1;slice=only=null;$('cut').value=0;Object.assign(on,{con:1,gate:1,rail:1,soil:1,wat:0,bar:0,lab:0});document.body.classList.remove('side');document.body.classList.add('rend');sync();
 rSay('กำลังจัดฉาก…');rUI();setTimeout(()=>{RR.begin();if(bar||cur==0||cur>6)rCam(0);rOn=1;dirty=true;$('rgo').focus({preventScroll:true})},30)}
function rClose(){if(rJob){rJob=0;return}rOn=0;RR.end();document.body.classList.remove('rend');rHide();cv.style.cssText='';const s=rSave;real.value=s.real;Object.assign(on,s.on);slice=s.slice;only=s.only;$('cut').value=s.cut;sph=s.sph;tgt.copy(s.tgt);fov=s.fov;sync();$('open').setAttribute('aria-expanded',false);$('rend').focus()}
const rHide=()=>{$('rout').hidden=true;$('rimg').removeAttribute('src');if(rUrl)URL.revokeObjectURL(rUrl);rUrl='';rBlob=null};
$('rend').onclick=rOpen;$('rx').onclick=rClose;$('rbk').onclick=()=>{rHide();rSay('');dirty=true};
$('rs').onclick=e=>{const b=e.target.closest('button');if(b&&!rJob){RR.O.sky=b.dataset.k;RR.look();rUI();dirty=true}};$('rv').onclick=e=>{const b=e.target.closest('button');if(b&&!rJob)rCam(+b.dataset.i)};
$('rt').onclick=()=>{if(rJob)return;RR.O.tree^=1;RR.look();rUI();dirty=true};$('rd').onclick=()=>{if(rJob)return;RR.O.dof^=1;rUI();dirty=true};
$('rsun').oninput=()=>{if(rJob)return;RR.O.rot=+$('rsun').value;RR.look();dirty=true};$('rup').oninput=$('rdn').oninput=()=>{if(rJob)return;RR.O.up=$('rup').value/100;RR.O.dn=$('rdn').value/100;RR.level();dirty=true};$('rz').onchange=()=>{dirty=true};
$('rgo').onclick=async()=>{if(rJob){rJob=0;return}rHide();rSay('กำลังเตรียมภาพ…');const id=rJob=Date.now(),[W,H]=rDim(),N=+$('rq').value,bar=$('rpr').firstElementChild;$('rpr').hidden=false;bar.style.width=0;$('rgo').textContent='ยกเลิก';$('rz').disabled=$('rq').disabled=true;
 try{const c=await RR.still(W,H,N,async(f,left)=>{bar.style.width=f*100+'%';rSay(`กำลังเรนเดอร์ ${Math.round(f*100)}% เหลือประมาณ ${left>90?Math.ceil(left/60)+' นาที':Math.ceil(left)+' วินาที'}`);await new Promise(r=>setTimeout(r,0));return rJob==id});
  if(c){rBlob=await new Promise(r=>c.toBlob(r,'image/png'));rUrl=URL.createObjectURL(rBlob);$('rimg').src=rUrl;$('rout').hidden=false;$('rsv').disabled=!dl;rSay(`เสร็จแล้ว ${W} x ${H} พิกเซล`)}else rSay('ยกเลิกแล้ว')}catch(e){console.error(e);rSay('เรนเดอร์ไม่สำเร็จ ลองลดขนาดภาพหรือคุณภาพ')}
 rJob=0;$('rpr').hidden=true;$('rgo').textContent='เรนเดอร์ภาพ';$('rz').disabled=$('rq').disabled=false;dirty=true};
$('rsv').onclick=async()=>{if(!rBlob||!dl)return;try{await dl.save({filename:`อาคารอัดน้ำ_B-2_เรนเดอร์_${RR.SKY[RR.O.sky].n}.png`,data:rBlob});rSay('ส่งไฟล์ภาพแล้ว')}catch(e){rSay('ยังไม่ได้บันทึก กดอีกครั้งเพื่อลองใหม่')}};
self.rnd={cam:rCam,get R(){return RR},open:rOpen,set:(s,t,f)=>{sph=s;tgt.copy(t);fov=f;dirty=true}};
}
