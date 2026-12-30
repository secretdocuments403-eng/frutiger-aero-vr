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
 // party tables, each with a cake and party hats
 const cloth=flat({color:0xe9e4d8}),leg=flat({color:0x4a3a2a}),icing=flat({color:0xf3a6c0}),sponge=flat({color:0x6a3a22}),flame=flat({color:0xffb020});
 for(const [x,z] of [[-11,-12],[10,-12],[-12,2],[0,0],[12,0],[-10,12],[2,13]]){add(new THREE.BoxGeometry(2.2,.08,1.2),cloth,x,.8,z);add(new THREE.BoxGeometry(2.22,.25,1.22),flat({color:COLORS[(x+20|0)%6]}),x,.66,z);
  for(const sx of [-1,1])for(const sz of [-.5,.5])add(new THREE.BoxGeometry(.09,.55,.09),leg,x+sx,.27,z+sz);
  add(new THREE.CylinderGeometry(.3,.3,.22,20),sponge,x,.95,z);add(new THREE.CylinderGeometry(.31,.31,.06,20),icing,x,1.09,z);
  for(let i=0;i<5;i++){const a=i*1.257;add(new THREE.CylinderGeometry(.012,.012,.16,6),lamp,x+Math.cos(a)*.18,1.2,z+Math.sin(a)*.18);add(new THREE.SphereGeometry(.025,6,5),flame,x+Math.cos(a)*.18,1.3,z+Math.sin(a)*.18);}
  for(const sx of [-.75,.75])add(new THREE.ConeGeometry(.12,.32,14),flat({color:COLORS[(r()*6)|0]}),x+sx,1,z+.2);solid(x,z,2.2,1.2,.85);}
 // presents
 for(let i=0;i<22;i++){const s=.35+r()*.45,side=i%4,t=-15+r()*30,x=side<2?t:(side===2?-16.8:16.8),z=side<2?(side?16.8:-16.8):t;
  const box=add(new THREE.BoxGeometry(s,s,s),flat({color:COLORS[i%6]}),x,s/2,z);box.rotation.y=r();add(new THREE.BoxGeometry(s*1.02,s*1.02,s*.14),lamp,0,0,0,box);add(new THREE.BoxGeometry(s*.14,s*1.02,s*1.02),lamp,0,0,0,box);solid(x,z,s,s,s);}
 // balloons, bunched in threes
 const ball=new THREE.SphereGeometry(.24,16,12),string=new THREE.CylinderGeometry(.004,.004,1,4),dull=flat({color:0x555555});
 g.balloons=[new THREE.Group(),new THREE.Group()];for(const b of g.balloons)g.add(b);for(let i=0;i<26;i++){const x=-16+r()*32,z=-16+r()*32,y=1.7+r()*1.5,n=new THREE.Group();n.position.set(x,0,z);g.balloons[i%2].add(n);
  for(let k=0;k<3;k++){const bx=(k-1)*.28,by=y+(k===1?.3:0),b=add(ball,flat({color:COLORS[(i+k)%6]}),bx,by,0,n);b.scale.y=1.25;add(new THREE.SphereGeometry(.05,8,6),lamp,-.08,.1,.19,b);add(string,dull,bx/2,by/2,0,n).scale.y=by-.25;}}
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
