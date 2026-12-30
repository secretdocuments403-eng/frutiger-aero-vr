// Level Fun: the Backrooms' party floor. A first version built from simple shapes
(()=>{
const X=800,W=18,H=4,g=new THREE.Group();g.position.x=X;g.visible=false;scene.add(g);
const V3=(x,y,z)=>new THREE.Vector3(x,y,z),boxes_=[new THREE.Box3(V3(X-30,-2,-30),V3(X+30,0,30))];
const solid=(x,z,w,d,h)=>boxes_.push(new THREE.Box3(V3(X+x-w/2,0,z-d/2),V3(X+x+w/2,h,z+d/2)));
const paint=(w,h,draw,rx,ry)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(rx){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);}return t;};
const flat=o=>new THREE.MeshBasicMaterial(o);
const add=(geo,m,x,y,z,to)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);(to||g).add(o);return o;};
let seed=14;const r=()=>(seed=(seed*48271)%2147483647)/2147483647;
const COLORS=[0xe8455a,0x3fa7e0,0xf2c12e,0x5cc46a,0xb46ad8,0xf08a3c];
const glows=new Set([0xfff6cc,0xffb020]); // lamps and candle flames
// every plain shape of one colour is joined into a single mesh, so a Quest has far less to draw
function join(root){root.updateMatrixWorld(true);const back=new THREE.Matrix4().copy(root.matrixWorld).invert(),by=new Map(),gone=[];
 root.traverse(o=>{if(!o.isMesh||o.material.map)return;const k=o.material.color.getHex();if(!by.has(k))by.set(k,{m:o.material,p:[],c:[]});
  const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(back,o.matrixWorld));const a=geo.attributes.position.array,n=geo.attributes.normal.array,e=by.get(k);for(let i=0;i<a.length;i+=3){e.p.push(a[i],a[i+1],a[i+2]);const s=glows.has(k)?1:.74+.26*n[i+1]+.1*n[i]+.05*n[i+2];e.c.push(s,s,s);}gone.push(o);});
 for(const o of gone)o.parent.remove(o);
 for(const {m,p,c} of by.values()){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(c,3));m.vertexColors=true;m.needsUpdate=true;root.add(new THREE.Mesh(geo,m));}}
function build(){if(g.children.length)return;
 // faded yellow paper covered in confetti, stained towards the floor
 const paper=paint(256,256,(c,w,h)=>{c.fillStyle='#d8c566';c.fillRect(0,0,w,h);for(let x=0;x<w;x+=32){c.fillStyle='#cdb955';c.fillRect(x,0,12,h);}
  for(let i=0;i<90;i++){c.fillStyle='#'+COLORS[i%6].toString(16).padStart(6,'0');c.save();c.translate(r()*w,r()*h*.8);c.rotate(r()*3);c.fillRect(-3,-1.5,6,3);c.restore();}
  const d=c.createLinearGradient(0,h*.6,0,h);d.addColorStop(0,'rgba(60,40,10,0)');d.addColorStop(1,'rgba(60,40,10,.45)');c.fillStyle=d;c.fillRect(0,0,w,h);},9,1);
 const floor=paint(128,128,c=>{for(let i=0;i<2;i++)for(let j=0;j<2;j++){c.fillStyle=(i+j)%2?'#7a2430':'#c9b98a';c.fillRect(i*64,j*64,64,64);}},18,18);
 const ceil=paint(128,128,c=>{c.fillStyle='#bfb083';c.fillRect(0,0,128,128);c.fillStyle='#a89a70';c.fillRect(0,0,128,3);c.fillRect(0,0,3,128);},24,24);
 REAL.paintOn(paper,'plaster',3,2);REAL.paintOn(floor,'carpet');REAL.paintOn(ceil,'plaster');
 add(new THREE.PlaneGeometry(W*2,W*2),flat({map:floor}),0,0,0).rotation.x=-Math.PI/2;
 add(new THREE.PlaneGeometry(W*2,W*2),flat({map:ceil}),0,H,0).rotation.x=Math.PI/2;
 const stripes=paint(256,256,c=>{c.fillStyle='#c3ae52';c.fillRect(0,0,256,256);c.fillStyle='#b39e45';c.fillRect(0,0,80,256);},3,1);REAL.paintOn(stripes,'plaster',2);
 const wall=flat({map:paper}),inner=flat({map:stripes});
 for(const [x,z,ry] of [[0,-W,0],[0,W,Math.PI],[-W,0,Math.PI/2],[W,0,-Math.PI/2]])add(new THREE.PlaneGeometry(W*2,H),wall,x,H/2,z).rotation.y=ry;
 solid(0,-W-.5,W*2,1,H);solid(0,W+.5,W*2,1,H);solid(-W-.5,0,1,W*2,H);solid(W+.5,0,1,W*2,H);
 // half walls, so you cannot see the whole party at once
 for(const [x,z,w,d] of [[-9,-6,8,.5],[9,-6,8,.5],[-6,6,.5,8],[7,7,8,.5],[0,-12,.5,6]]){add(new THREE.BoxGeometry(w,H,d),inner,x,H/2,z);solid(x,z,w,d,H);}
 const lamp=flat({color:0xfff6cc});for(let x=-13;x<=13;x+=6.5)for(let z=-13;z<=13;z+=6.5)add(new THREE.PlaneGeometry(1.4,.7),lamp,x,H-.01,z).rotation.x=Math.PI/2;
 // party tables, each with a cloth, a two-layer cake, party hats and chairs
 const M=MODELS,cloth=flat({color:0xe9e4d8}),leg=flat({color:0x4a3a2a}),icing=flat({color:0xf3a6c0}),sponge=flat({color:0x6a3a22}),flame=flat({color:0xffb020}),cream=flat({color:0xfaf3e2}),red=flat({color:0xd4243c});
 const turn=(points,m,x,y,z,seg)=>add(M.lathe(points,seg||16),m,x,y,z),dye=COLORS.map(c=>flat({color:c}));
 const tableLeg=[[0,0],[.055,0],[.04,.05],[.03,.2],[.05,.3],[.03,.4],[.045,.7],[0,.7]],flameShape=[[0,0],[.022,.018],[.026,.035],[.014,.06],[0,.1]];
 for(const [x,z] of [[-11,-12],[10,-12],[-12,2],[0,0],[12,0],[-10,12],[2,13]]){const col=dye[(x+20|0)%6];
  add(M.box(2.2,.07,1.2,.025),cloth,x,.8,z);
  // the cloth hangs down in soft folds
  for(let i=0;i<16;i++){const u=-1.03+i*.137;for(const s of [-.6,.6])add(M.box(.15,.24+(i%2)*.04,.035,.014),col,x+u,.66-(i%2)*.02,z+s+(i%2)*.012*Math.sign(s));}
  for(let i=0;i<8;i++){const u=-.48+i*.137;for(const s of [-1.1,1.1])add(M.box(.035,.24+(i%2)*.04,.15,.014),col,x+s+(i%2)*.012*Math.sign(s),.66-(i%2)*.02,z+u);}
  for(const sx of [-1,1])for(const sz of [-.5,.5])turn(tableLeg,leg,x+sx,0,z+sz,10);
  // the cake
  turn([[0,0],[.42,0],[.44,.02],[0,.025]],cream,x,.835,z,24);turn([[0,0],[.32,0],[.33,.03],[.33,.17],[.3,.2],[0,.2]],sponge,x,.86,z,24);turn([[0,0],[.335,0],[.34,.03],[.31,.055],[0,.06]],icing,x,1.05,z,24);
  turn([[0,0],[.21,0],[.215,.02],[.215,.12],[.19,.14],[0,.14]],sponge,x,1.105,z,20);turn([[0,0],[.22,0],[.225,.025],[.2,.05],[0,.055]],icing,x,1.235,z,20);
  for(let i=0;i<22;i++){const a=i*.2856,d=.04+((i*7)%5)*.022;add(M.box(.042,d,.042,.02),icing,x+Math.cos(a)*.327,1.07-d/2,z+Math.sin(a)*.327);}
  for(let i=0;i<14;i++){const a=i*.4488;add(M.ball(),cream,x+Math.cos(a)*.3,1.115,z+Math.sin(a)*.3).scale.setScalar(.055);}
  for(let i=0;i<7;i++){const a=i*.897+.2;add(M.ball(),red,x+Math.cos(a)*.27,1.13,z+Math.sin(a)*.27).scale.setScalar(.06);}
  for(let i=0;i<5;i++){const a=i*1.257,cx=x+Math.cos(a)*.13,cz=z+Math.sin(a)*.13;add(new THREE.CylinderGeometry(.013,.013,.17,8),i%2?lamp:dye[i%6],cx,1.37,cz);turn(flameShape,flame,cx,1.46,cz,8);}
  // party hats with a brim and a bobble
  for(const [i,sx] of [-.78,.78].entries()){const h=(x*7+z*3+i*5+60|0)%6;turn([[0,0],[.13,0],[.135,.02],[.085,.13],[.04,.24],[0,.33]],dye[h],x+sx,.835,z+.22,18);turn([[.128,0],[.142,.008],[.132,.028]],lamp,x+sx,.838,z+.22,18);add(M.ball(),lamp,x+sx,1.175,z+.22).scale.setScalar(.065);
   // a plate with a slice on it
   turn([[0,0],[.15,0],[.17,.025],[0,.018]],cream,x+sx*.72,.835,z-.3,18);add(M.box(.14,.09,.09,.015),sponge,x+sx*.72,.9,z-.3);add(M.box(.145,.03,.095,.012),icing,x+sx*.72,.955,z-.3);}
  solid(x,z,2.2,1.2,.85);
  // two chairs
  for(const s of [-1,1]){const cz=z+s*1.02;add(M.box(.46,.06,.44,.025),dye[(s+x+22|0)%6],x,.47,cz);for(const lx of [-.19,.19])for(const lz of [-.18,.18])turn(tableLeg.map(([rr,yy])=>[rr*.75,yy*.63]),leg,x+lx,0,cz+lz,8);
   for(const lx of [-.2,.2])add(M.box(.045,.56,.045,.018),leg,x+lx,.76,cz+s*.19);for(const yy of [.8,.98])add(M.box(.42,.1,.035,.015),dye[(s+x+22|0)%6],x,yy,cz+s*.19);solid(x,cz,.46,.46,.5);}}
 // presents, with lids, ribbons and bows
 const loop=new THREE.TorusGeometry(.5,.14,7,16);
 for(let i=0;i<22;i++){const s=.35+r()*.45,side=i%4,t=-15+r()*30,x=side<2?t:(side===2?-16.8:16.8),z=side<2?(side?16.8:-16.8):t,col=dye[i%6];
  const box=new THREE.Group();box.position.set(x,0,z);box.rotation.y=r();g.add(box);
  add(M.box(s,s*.82,s,s*.04),col,0,s*.41,0,box);add(M.box(s*1.07,s*.2,s*1.07,s*.03),col,0,s*.88,0,box);
  for(const [w,d] of [[s*1.012,s*.14],[s*.14,s*1.012]])add(M.box(w,s*.82,d,s*.01),lamp,0,s*.415,0,box);
  for(const [w,d] of [[s*1.082,s*.14],[s*.14,s*1.082]])add(M.box(w,s*.205,d,s*.02),lamp,0,s*.882,0,box);
  for(const k of [-1,1]){const l=add(loop,lamp,k*s*.13,s*1.06,0,box);l.scale.set(s*.26,s*.18,s*.26);l.rotation.z=k*.55;}
  add(M.ball(),lamp,0,s*1.01,0,box).scale.set(s*.13,s*.1,s*.13);solid(x,z,s,s,s);}
 // balloons, bunched in threes
 const ball=M.lathe([[0,-.3],[.028,-.285],[.1,-.23],[.19,-.11],[.235,.04],[.225,.16],[.16,.26],[.08,.3],[0,.31]],20),knot=M.lathe([[0,0],[.04,0],[.012,.035],[0,.035]],8),dull=flat({color:0x555555}),shine=flat({color:0xffffff});
 g.balloons=[new THREE.Group(),new THREE.Group()];for(const b of g.balloons)g.add(b);for(let i=0;i<26;i++){const x=-16+r()*32,z=-16+r()*32,y=1.7+r()*1.5,n=new THREE.Group();n.position.set(x,0,z);g.balloons[i%2].add(n);
  for(let k=0;k<3;k++){const bx=(k-1)*.28,by=y+(k===1?.3:0),c=dye[(i+k)%6];add(ball,c,bx,by,0,n);add(knot,c,bx,by-.335,0,n);add(M.ball(),shine,bx-.085,by+.1,.19,n).scale.set(.05,.085,.02);
   const path=new THREE.CatmullRomCurve3([V3(bx,by-.33,0),V3(bx*.75+.03*(k-1),by*.66,.03),V3(bx*.5-.025,by*.36,-.025),V3(0,.02,0)]);add(new THREE.TubeGeometry(path,14,.004,3),dull,0,0,0,n);}}
 // a frame and a push bar round the way out
 for(const xx of [-1.27,1.27])add(M.box(.14,2.94,.12,.03),leg,xx,1.47,W-.08);add(M.box(2.68,.14,.12,.03),leg,0,2.87,W-.08);add(M.box(1.9,.08,.07,.03),cream,0,1.05,W-.12);for(const xx of [-.95,.95])add(M.box(.1,.16,.12,.02),leg,xx,1.05,W-.09);
 const words=(w,h,text,bg,fg,size)=>flat({map:paint(1024,Math.round(1024*h/w),(c,cw,ch)=>{c.fillStyle=bg;c.fillRect(0,0,cw,ch);c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';c.font='bold '+size+'px Game,system-ui';c.fillText(text,cw/2,ch/2);})});
 add(new THREE.PlaneGeometry(9,1.2),words(9,1.2,'LEVEL FUN  =)','#7a1420','#ffe98a',110),0,2.9,-W+.02);
 add(new THREE.PlaneGeometry(3,1),words(3,1,'=)','#d8c566','#5a0a0a',260),-W+.02,2,-9).rotation.y=Math.PI/2;
 add(new THREE.PlaneGeometry(5,1),words(5,1,'THE PARTY NEVER ENDS','#d8c566','#5a0a0a',74),W-.02,2.2,9).rotation.y=-Math.PI/2;
 add(new THREE.PlaneGeometry(2.4,2.8),words(2.4,2.8,'WAY OUT','#1a3a20','#9dffb0',200),0,1.4,W-.03).rotation.y=Math.PI;
 const loose=g.balloons;for(const b of loose)g.remove(b);join(g);for(const b of loose){g.add(b);join(b);}}
// the door into it, standing near the start of the Backrooms
const door=(()=>{const t=paint(256,320,c=>{c.fillStyle='#7a1420';c.fillRect(0,0,256,320);c.fillStyle='#ffe98a';c.textAlign='center';c.font='bold 46px Game,system-ui';c.fillText('LEVEL FUN',128,70);c.font='bold 120px Game,system-ui';c.fillText('=)',128,210);c.font='26px Game,system-ui';c.fillText('walk in',128,285);});
 const m=new THREE.Mesh(new THREE.PlaneGeometry(1.6,2.2),flat({map:t,side:THREE.DoubleSide,fog:false}));m.visible=false;scene.add(m);return m;})();
let spot=null;
function findSpot(){const s=NAVS[9].start,free=(x,z)=>!backBoxes.some(b=>b.max.y>.5&&b.min.y<2&&x>b.min.x-.5&&x<b.max.x+.5&&z>b.min.z-.5&&z<b.max.z+.5);
 // to one side of where you start, with a clear walk to it
 for(const d of [4,3,5,2.5])for(const [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0]]){let ok=true;for(let k=.5;k<=d+.5;k+=.25)if(!free(s[0]+dx*k,s[1]+dz*k))ok=false;if(ok)return{x:s[0]+dx*d,z:s[1]+dz*d,ry:Math.atan2(-dx,-dz)};}return null;}
window.FUN={g,boxes:boxes_,door,start:[X,13],bounds:[X-W+.1,X+W-.1,-W+.1,W-.1],
 enter(){build();g.visible=true;},leave(){g.visible=false;},
 step(){const x=rig.position.x+head.x,z=rig.position.z+head.z;
  const back=playing&&level===9&&backBoxes.length>5&&hunt.caught<=0;if(back&&!spot){spot=findSpot();if(spot){door.position.set(spot.x,1.1,spot.z);door.rotation.y=spot.ry;}}
  door.visible=!!(back&&spot);if(door.visible&&Math.hypot(x-spot.x,z-spot.z)<.8){start(14);return;}
  if(!(playing&&level===14)){g.visible=false;return;}
  scene.background.set(0x2a2410);scene.fog.color.copy(scene.background);scene.fog.near=12;scene.fog.far=50;R.toneMappingExposure=1;monster.visible=false;
  const t=performance.now()*.001;g.balloons.forEach((b,i)=>b.position.y=Math.sin(t*.9+i*3)*.07);
  if(Math.hypot(x-X,z-(W-.3))<1.1)start(9);}};
})();
