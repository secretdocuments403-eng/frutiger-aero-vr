// Level 11: the Poolrooms. A round hall of a thousand little lamps around black water, with four wings off it.
// South: where you arrive. West: the Eye Gallery (four coloured balls and their order). East: the Dark Pumps (four valves).
// North: the Slide Works (a three-symbol lock). Then the causeway rises, the big slide takes you to the Drain, and the way out.
// Steps shared by everyone in the level: 0-3 balls, 4 eye pedestals, 5-8 valves, 9 lock, 10 rode the big slide, 11 escaped.
(()=>{
const C={x:0,z:-60},R_WATER=21.6,R_WALL=28,WH=4.2,ISLE=4.3;
const BALLS=[['BLUE',0x2f6dff],['GREEN',0x2fd04a],['YELLOW',0xffd21f],['PURPLE',0xa03bd8]],SIGNS=['▲','●','■','★','♦','✚'];
const TAU=Math.PI*2;
let rn=7;const rand=()=>(rn=(rn*48271)%2147483647)/2147483647;
const pick=a=>a[Math.floor(rand()*a.length)];

// ---------- surfaces: tiles with their own bumps, gloss and water stains, all drawn here ----------
function noise(seed){const g=[];let n=seed;for(let i=0;i<4096;i++){n=(n*48271)%2147483647;g.push(n/2147483647);}
 const at=(x,y)=>g[((y&63)<<6)|(x&63)];return(x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
  return(at(xi,yi)*(1-u)+at(xi+1,yi)*u)*(1-v)+(at(xi,yi+1)*(1-u)+at(xi+1,yi+1)*u)*v;};}
const nz=noise(11),fbm=(x,y)=>nz(x,y)*.55+nz(x*2.1,y*2.1)*.3+nz(x*4.3,y*4.3)*.15;
function tileMaps(base,grout,stain,wavy,vary=.08){const S=256,mk=()=>{const c=document.createElement('canvas');c.width=c.height=S;return c;},col=mk(),nor=mk(),
  cc=col.getContext('2d'),nc=nor.getContext('2d'),ci=cc.createImageData(S,S),ni=nc.createImageData(S,S),h=new Float32Array(S*S),b=new THREE.Color(base),g=new THREE.Color(grout);
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){const wx=wavy?Math.sin(y/S*TAU*2)*7:0,wy=wavy?Math.sin(x/S*TAU*3)*7:0,tx=((x+wx)%64+64)%64,ty=((y+wy)%64+64)%64,
   edge=Math.min(tx,64-tx,ty,64-ty),k=Math.min(1,edge/3.2);h[y*S+x]=k+nz(x/9,y/9)*.08;
  // erosion: mineral streaks run down from the joints, and grime gathers in the corners of tiles
  const e=Math.max(0,fbm(x/22,y/70)-.52)*2.4+Math.max(0,fbm(x/14+9,y/14)-.6)*(edge<14?1.6:.5),s=Math.min(.75,e*stain),i=(y*S+x)*4,t=k<1?k:1,shade=1-vary/2+nz(Math.floor((x+wx)/64)*7.3,Math.floor((y+wy)/64)*5.1)*vary;
  ci.data[i]=(g.r+(b.r*shade-g.r)*t)*(1-s*.55)*255;ci.data[i+1]=(g.g+(b.g*shade-g.g)*t)*(1-s*.5)*255;ci.data[i+2]=(g.b+(b.b*shade-g.b)*t)*(1-s*.45)*255;ci.data[i+3]=255;}
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){const i=(y*S+x)*4,dx=h[y*S+(x+1)%S]-h[y*S+(x+S-1)%S],dy=h[((y+1)%S)*S+x]-h[((y+S-1)%S)*S+x],l=Math.hypot(dx*2,dy*2,1);
  ni.data[i]=(-dx*2/l*.5+.5)*255;ni.data[i+1]=(dy*2/l*.5+.5)*255;ni.data[i+2]=(1/l*.5+.5)*255;ni.data[i+3]=255;}
 cc.putImageData(ci,0,0);nc.putImageData(ni,0,0);
 return[col,nor].map(c=>{const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t;});}
// what the glossy tiles and the water mirror back: a dark room ringed with small lamps
const envMap=(()=>{const faces=[0,1,2,3,4,5].map(f=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),s=g.createLinearGradient(0,0,0,128);
  s.addColorStop(0,'#8fa6b4');s.addColorStop(.55,'#46606c');s.addColorStop(1,'#0c1a20');g.fillStyle=f===2?'#9fb4c0':f===3?'#0a161c':s;g.fillRect(0,0,128,128);
  if(f!==3){g.fillStyle='#fff';for(let y=8;y<80;y+=14)for(let x=6;x<128;x+=13){g.beginPath();g.arc(x,y,2.1,0,7);g.fill();}}return c;});
 const t=new THREE.CubeTexture(faces);t.needsUpdate=true;return t;})();
function pbr(maps,o){return new THREE.MeshStandardMaterial(Object.assign({map:maps[0],normalMap:maps[1],roughness:.2,metalness:.05,envMap,envMapIntensity:.55},o));}
const white=tileMaps(0xeef7f6,0x55707a,.45),blue=tileMaps(0x2a86a8,0x0a2a36,.8,false,.85),floorMaps=tileMaps(0x8fd0dc,0x1d5866,.7,true),damp=tileMaps(0x8d9c9a,0x2a3432,1.6);
const M={mosaic:pbr(blue,{side:THREE.DoubleSide}),wall:pbr(white,{envMapIntensity:.75,emissive:0x16201f}),floor:pbr(floorMaps,{roughness:.12}),ceil:pbr(white,{roughness:.45,color:0xd8e2e6,side:THREE.DoubleSide}),damp:pbr(damp,{roughness:.16}),
 chrome:new THREE.MeshStandardMaterial({color:0xdfe8ee,metalness:1,roughness:.14,envMap}),lamp:new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),
 red:new THREE.MeshBasicMaterial({color:0xff3b30,toneMapped:false}),exit:new THREE.MeshBasicMaterial({color:0x35ff8a,toneMapped:false}),black:new THREE.MeshBasicMaterial({color:0x010304})};

// a tiled block; the pattern keeps the same size however big the block is. 'solid' makes it something you bump into
function slab(x0,x1,y0,y1,z0,z1,m,solid=true,parent=poolG){const w=x1-x0,h=y1-y0,d=z1-z0,g=new THREE.BoxGeometry(w,h,d),uv=g.attributes.uv,size=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];
 for(let i=0;i<uv.count;i++){const [a,b]=size[Math.floor(i/4)];uv.setXY(i,uv.getX(i)*a/1.2,uv.getY(i)*b/1.2);}
 const o=new THREE.Mesh(g,m);o.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);parent.add(o);if(solid)poolBoxes.push(new THREE.Box3(V(x0,y0,z0),V(x1,y1,z1)));return o;}
const mesh=(geo,m,x,y,z,parent=poolG)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);parent.add(o);return o;};
const still=new THREE.Group(),live=new THREE.Group();poolG.add(still,live);
const floorAt=(x0,x1,z0,z1,m=M.floor)=>slab(x0,x1,-.4,0,z0,z1,m,false,still);
const wallAt=(x0,x1,z0,z1,h=WH,m=M.wall)=>{if(m!==M.damp)return slab(x0,x1,0,h,z0,z1,m,true,still);poolBoxes.push(new THREE.Box3(V(x0,0,z0),V(x1,h,z1)));return eroded(x0,x1,0,h,z0,z1,m,.07);};
// a round lamp in a ceiling, with a soft glow around it
function lamp(x,y,z,r=.42,glow=1.8,color=0xdff4ff){const o=mesh(new THREE.CircleGeometry(r,20),M.lamp,x,y,z,still);o.rotation.x=Math.PI/2;if(glow)bloomAt(live,x,y-.12,z,glow,color,.55);}

// ---------- the water: moving waves you can see the lamps in ----------
function sheet(geo,x,y,z,color,o){const m=ripple(color,Object.assign({envMap,reflectivity:.3,combine:THREE.AddOperation,emissive:0x041820,depthWrite:false},o));const w=mesh(geo,m,x,y,z,live);w.rotation.x=-Math.PI/2;w.renderOrder=2;return w;}
const shallows=(x0,x1,z0,z1)=>sheet(new THREE.PlaneGeometry(x1-x0,z1-z0,1,1),(x0+x1)/2,.07,(z0+z1)/2,0x5fd8ea,{opacity:.34});
// the deep water heaves: its surface really moves
const deepGeo=new THREE.CircleGeometry(R_WATER+.3,96,0,TAU);
{const g=new THREE.RingGeometry(.1,R_WATER+.3,72,24);deepGeo.copy(g);}
const deep=sheet(deepGeo,C.x,-.16,C.z,0x010a10,{opacity:.84,emissive:0x000204,shininess:420,reflectivity:.14});
const deepBase=Float32Array.from(deepGeo.attributes.position.array);
mesh(new THREE.CircleGeometry(R_WATER+.5,64),M.black,C.x,-3.5,C.z,still).rotation.x=-Math.PI/2;
// the pool's side, going down into the dark
{const o=mesh(new THREE.CylinderGeometry(R_WATER,R_WATER,3.4,96,1,true),pbr(floorMaps,{side:THREE.BackSide,color:0x35606c}),C.x,-1.9,C.z,still);const uv=o.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*70,uv.getY(i)*2);}

// ---------- the round hall ----------
const DOORS=[Math.PI/2,0,Math.PI*1.5,Math.PI];// south (+z), east, north, west, as angles from the middle
const nearDoor=a=>DOORS.some(d=>Math.abs(Math.atan2(Math.sin(a-d),Math.cos(a-d)))*R_WALL<3.3);
{const floor=mesh(new THREE.RingGeometry(R_WATER,R_WALL+.6,128,3),M.floor,C.x,-.006,C.z,still);floor.rotation.x=-Math.PI/2;
 const uv=floor.geometry.attributes.uv,p=floor.geometry.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,p.getX(i)/2,p.getY(i)/2);
 sheet(new THREE.RingGeometry(R_WATER+.1,R_WALL-.1,128,2),C.x,.07,C.z,0x5fd8ea,{opacity:.3});
 // a bright lip along the edge of the deep water
 mesh(new THREE.TorusGeometry(R_WATER,.09,8,160),M.chrome,C.x,.03,C.z,still).rotation.x=Math.PI/2;
 // the tiled wall round the outside, with four doorways
 const N=72;for(let i=0;i<N;i++){const a=(i+.5)/N*TAU,w=TAU*(R_WALL+.25)/N+.06;if(nearDoor(a))continue;
  const o=slab(-w/2,w/2,0,WH,-.25,.25,M.wall,false,still);o.position.set(C.x+Math.cos(a)*(R_WALL+.25),WH/2,C.z+Math.sin(a)*(R_WALL+.25));o.rotation.y=Math.PI/2-a;}
 for(let i=0;i<150;i++){const a=(i+.5)/150*TAU;if(nearDoor(a))continue;const x=C.x+Math.cos(a)*(R_WALL+.6),z=C.z+Math.sin(a)*(R_WALL+.6);poolBoxes.push(new THREE.Box3(V(x-.65,0,z-.65),V(x+.65,WH,z+.65)));}
 // the canopy over the walkway, with its lamps
 const top=mesh(new THREE.RingGeometry(R_WALL-3.6,R_WALL+.6,128,2),M.ceil,C.x,WH,C.z,still);top.rotation.x=-Math.PI/2;
 {const u=top.geometry.attributes.uv,q=top.geometry.attributes.position;for(let i=0;i<u.count;i++)u.setXY(i,q.getX(i)/2,q.getY(i)/2);}
 for(let i=0;i<20;i++){const a=(i+.5)/20*TAU;lamp(C.x+Math.cos(a)*(R_WALL-1.8),WH-.02,C.z+Math.sin(a)*(R_WALL-1.8),.55,2.2);}
 // the great wall above: tier on tier of small lamps and little dark windows
 const wall=mesh(new THREE.CylinderGeometry(R_WALL+.5,R_WALL+.5,19,128,1,true),new THREE.MeshStandardMaterial({color:0xb9c6cc,roughness:.4,envMap,envMapIntensity:.4,side:THREE.BackSide,emissive:0x151d22}),C.x,WH+9.5,C.z,still);
 for(let y=WH;y<23;y+=1.45)mesh(new THREE.TorusGeometry(R_WALL+.42,.11,4,128),new THREE.MeshStandardMaterial({color:0xd8e2e6,roughness:.3,envMap,emissive:0x20282c}),C.x,y,C.z,still).rotation.x=Math.PI/2;
 const rows=13,per=128,dots=new THREE.InstancedMesh(new THREE.CircleGeometry(.11,8),M.lamp,rows*per),holes=new THREE.InstancedMesh(new THREE.PlaneGeometry(.55,.55),M.black,rows*per),o=new THREE.Object3D();let n=0;
 for(let r=0;r<rows;r++)for(let k=0;k<per;k++){const a=(k+(r%2)*.5)/per*TAU,y=WH+.85+r*1.45,put=(mm,yy,rad)=>{o.position.set(C.x+Math.cos(a)*rad,yy,C.z+Math.sin(a)*rad);o.lookAt(C.x,yy,C.z);o.updateMatrix();mm.setMatrixAt(n,o.matrix);};
   put(dots,y+.25,R_WALL+.3);put(holes,y-.38,R_WALL+.32);n++;}
 dots.frustumCulled=holes.frustumCulled=false;poolG.add(dots,holes);
 // the roof, open in the middle to a sky with slow clouds
 const roof=mesh(new THREE.RingGeometry(9,R_WALL+.6,96,4),M.ceil,C.x,23,C.z,still);roof.rotation.x=-Math.PI/2;
 {const u=roof.geometry.attributes.uv,q=roof.geometry.attributes.position;for(let i=0;i<u.count;i++)u.setXY(i,q.getX(i)/2,q.getY(i)/2);}
 mesh(new THREE.TorusGeometry(9,.4,8,96),M.chrome,C.x,23,C.z,still).rotation.x=Math.PI/2;}
const sky=mesh(new THREE.CircleGeometry(12,48),new THREE.ShaderMaterial({uniforms:{time:WATER.t},side:THREE.DoubleSide,
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
 fragmentShader:`uniform float time;varying vec2 v;
float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){vec2 p=(v-.5)*7.0;float d=0.0,light=0.0;
 for(int s=0;s<6;s++){vec3 q=vec3(p+vec2(time*.05,time*.02),float(s)*.33);float k=n(q)*.6+n(q*2.3)*.3+n(q*5.1)*.1;float c=smoothstep(.5,.78,k);light+=(1.0-d)*c*(.6+float(s)*.09);d+=(1.0-d)*c*.55;}
 vec3 blue=mix(vec3(.12,.42,.78),vec3(.55,.78,.95),v.y);gl_FragColor=vec4(mix(blue,vec3(light/max(d,.001))*vec3(.97,.98,1.0),min(d,1.0)),1.0);}`}),C.x,24,C.z,still);
sky.rotation.x=Math.PI/2;
// mist lying on the water, and the pale light scattering down from the sky
const mist=[];for(let i=0;i<34;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:haloTex,color:0x9fc0cc,transparent:true,opacity:.09,depthWrite:false}));s.scale.set(9+rand()*9,2.5+rand()*2,1);
 const a=rand()*TAU,r=6+rand()*17;s.position.set(C.x+Math.cos(a)*r,.4+rand()*1.6,C.z+Math.sin(a)*r);s.userData={a,r,v:(rand()-.5)*.03};live.add(s);mist.push(s);}
shaft(live,C.x,0,C.z,11,8.5,23,0xbfe4ff,.09);

// ---------- eyes on the walls ----------
function eyeTex(words){const c=document.createElement('canvas');c.width=512;c.height=384;const g=c.getContext('2d');g.strokeStyle=g.fillStyle='#0a0c0e';g.lineCap='round';
 const eye=(x,y,s,a)=>{g.save();g.translate(x,y);g.rotate(a);for(let k=0;k<3;k++){g.lineWidth=(k?3:8)*s;g.beginPath();g.moveTo(-60*s,k*3);g.quadraticCurveTo(0,(-46-k*5)*s,60*s,k*2);g.quadraticCurveTo(0,(40+k*4)*s,-60*s,k*3);g.stroke();}
   g.beginPath();g.arc(0,-2*s,19*s,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(7*s,-8*s,5*s,0,7);g.fill();g.fillStyle='#0a0c0e';
   g.lineWidth=3*s;for(let i=-4;i<=4;i++){g.beginPath();g.moveTo(i*12*s,(-30+i*i)*s);g.lineTo(i*16*s,(-52+i*i*1.6)*s);g.stroke();}g.restore();};
 if(words){g.textAlign='center';g.font='bold 104px Game,system-ui';for(const [t,y] of [['ALL EYES',150],['on ME',270]]){g.save();g.translate(256,y);g.rotate(-.05);g.fillText(t,0,0);g.restore();}eye(80,330,.6,-.2);eye(440,60,.7,.25);}
 else for(let i=0;i<5;i++)eye(70+rand()*372,70+rand()*250,.45+rand()*.8,(rand()-.5)*.7);
 const t=new THREE.CanvasTexture(c);return t;}
const eyeMats=[eyeTex(),eyeTex(),eyeTex(true)].map(map=>new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
const decal=(x,y,z,ry,w,m)=>{const o=mesh(new THREE.PlaneGeometry(w,w*.75),m,x,y,z,still);o.rotation.y=ry;return o;};
for(let i=0;i<16;i++){const a=(i+.37)/16*TAU;if(nearDoor(a))continue;decal(C.x+Math.cos(a)*(R_WALL-.06),2.1,C.z+Math.sin(a)*(R_WALL-.06),Math.atan2(-Math.cos(a),-Math.sin(a)),3.8+rand(),eyeMats[i%5===2?2:i%2]);}
// green running-man signs over the doorways
const exitTex=(()=>{const c=document.createElement('canvas');c.width=256;c.height=96;const g=c.getContext('2d');g.fillStyle='#10a85a';g.fillRect(0,0,256,96);g.fillStyle='#fff';g.font='bold 58px Game,system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('🏃 ➜',128,52);return new THREE.CanvasTexture(c);})();
const exitSign=(x,y,z,ry)=>{const o=mesh(new THREE.PlaneGeometry(1,.38),new THREE.MeshBasicMaterial({map:exitTex,toneMapped:false}),x,y,z,still);o.rotation.y=ry;bloomAt(live,x,y,z,1.4,0x35ff8a,.4);};
for(const [a,i] of DOORS.map((a,i)=>[a,i])){const x=C.x+Math.cos(a)*(R_WALL-.3),z=C.z+Math.sin(a)*(R_WALL-.3);exitSign(x,3.6,z,Math.atan2(-Math.cos(a),-Math.sin(a)));
 slab(-3.4,3.4,0,WH-3.05,-.3,.3,M.wall,false,still).position.set(C.x+Math.cos(a)*(R_WALL+.3),3.05+(WH-3.05)/2,C.z+Math.sin(a)*(R_WALL+.3));still.children[still.children.length-1].rotation.y=Math.PI/2-a;}

// ---------- south: where you arrive ----------
floorAt(-3,3,-32.6,-11);shallows(-3,3,-32.4,-11);
wallAt(-3.6,-3,-32.2,-11);
// (the right-hand wall has a secret: one stretch of it is not really there)
wallAt(3,3.6,-32.2,-23);wallAt(3,3.6,-20,-11);
const fake=(x0,x1,z0,z1)=>slab(x0,x1,0,WH,z0,z1,M.wall,false,still);
fake(3,3.2,-23,-20);floorAt(3,10,-24,-18);wallAt(3.6,10,-24.6,-24);wallAt(3.6,10,-18,-17.4);wallAt(10,10.6,-24.6,-17.4);shallows(3.2,10,-24,-18);
slab(-3.6,3.6,3.8,4.2,-32.2,-10.4,M.ceil,false,still);slab(3,10.6,3.8,4.2,-24.6,-17.4,M.ceil,false,still);
for(const z of [-15,-22,-29])lamp(0,3.78,z);lamp(6.5,3.78,-21,.25,1,0xffd060);

// ---------- the three wings are mazes, the same for everybody ----------
function maze(x0,z0,nx,nz_,cw,seed,extra,entry){rn=seed;const id=(i,j)=>j*nx+i,open=new Set(),seen=new Set([entry]),stack=[entry],key=(a,b)=>Math.min(a,b)+'-'+Math.max(a,b);
 const around=c=>{const i=c%nx,j=Math.floor(c/nx);return[[i-1,j],[i+1,j],[i,j-1],[i,j+1]].filter(([a,b])=>a>=0&&b>=0&&a<nx&&b<nz_).map(([a,b])=>id(a,b));};
 while(stack.length){const c=stack[stack.length-1],next=around(c).filter(n=>!seen.has(n));if(!next.length){stack.pop();continue;}const n=pick(next);seen.add(n);open.add(key(c,n));stack.push(n);}
 // a few extra ways through, so the monster can be led in circles
 for(let c=0;c<nx*nz_;c++)for(const n of around(c))if(n>c&&!open.has(key(c,n))&&rand()<extra)open.add(key(c,n));
 const dist=new Map([[entry,0]]),q=[entry];for(const c of q)for(const n of around(c))if(open.has(key(c,n))&&!dist.has(n)){dist.set(n,dist.get(c)+1);q.push(n);}
 return{open,key,id,dist,at:c=>[x0+(c%nx+.5)*cw,z0+(Math.floor(c/nx)+.5)*cw],
  // the dead ends farthest from the way in, spread apart, are where things are hidden
  far(n){const list=[...dist.keys()].filter(c=>c!==entry).sort((a,b)=>(around(a).filter(m=>open.has(key(a,m))).length-around(b).filter(m=>open.has(key(b,m))).length)||dist.get(b)-dist.get(a)),out=[];
   for(const c of list){const [x,z]=this.at(c);if(out.every(d=>Math.hypot(this.at(d)[0]-x,this.at(d)[1]-z)>cw*1.9))out.push(c);if(out.length===n)break;}for(const c of list)if(out.length<n&&!out.includes(c))out.push(c);return out;},
  build(h,m){for(let i=0;i<=nx;i++)for(let j=0;j<nz_;j++){const inner=i>0&&i<nx;if(inner&&open.has(key(id(i-1,j),id(i,j))))continue;const x=x0+i*cw,z=z0+j*cw;if(this.gap&&this.gap(x,z+cw/2))continue;wallAt(x-.22,x+.22,z-.22,z+cw+.22,h,m);}
    for(let j=0;j<=nz_;j++)for(let i=0;i<nx;i++){const inner=j>0&&j<nz_;if(inner&&open.has(key(id(i,j-1),id(i,j))))continue;const x=x0+i*cw,z=z0+j*cw;if(this.gap&&this.gap(x+cw/2,z))continue;wallAt(x-.22,x+cw+.22,z-.22,z+.22,h,m);}}};}

// west: the Eye Gallery, bright, the walls watching
const west=maze(-64,-78,6,6,6,414,.14,17);west.gap=(x,z)=>x>-28.5&&Math.abs(z+60)<5;
floorAt(-64.3,-27,-78.3,-41.7);shallows(-64,-28.6,-78,-42);west.build(3.8,M.wall);
slab(-64.3,-28.4,3.8,4.2,-78.3,-41.7,M.ceil,false,still);
wallAt(-28.6,-28,-66.2,-63);wallAt(-28.6,-28,-57,-53.8);
for(let i=0;i<6;i++)for(let j=0;j<6;j++){const [x,z]=west.at(west.id(i,j));if((i+j)%2===0)lamp(x,3.78,z,.5,2);else if(i>0&&!west.open.has(west.key(west.id(i-1,j),west.id(i,j)))&&rand()<.85)decal(x-2.76,2,z,Math.PI/2,3.4+rand(),eyeMats[(i*5+j)%3===0?2:(i+j)%2]);}

// east: the Dark Pumps, rusty, dripping, hardly lit
const east=maze(28,-78,6,6,6,1977,.12,12);east.gap=(x,z)=>x<28.5&&Math.abs(z+60)<5;
floorAt(27,64.3,-78.3,-41.7,M.damp);shallows(28.6,64,-78,-42);east.build(3.8,M.damp);
slab(28.4,64.3,3.8,4.2,-78.3,-41.7,M.damp,false,still);
wallAt(28,28.6,-66.2,-63);wallAt(28,28.6,-57,-53.8);
const redLamps=[];for(let i=0;i<6;i+=1)for(let j=0;j<6;j++)if((i*7+j*3)%5===0){const [x,z]=east.at(east.id(i,j));const o=mesh(new THREE.SphereGeometry(.14,10,8),M.red,x,3.7,z,live);const s=bloomAt(live,x,3.6,z,2.6,0xff2a20,.5);redLamps.push(o);}
{const pipe=new THREE.MeshStandardMaterial({color:0x7a4a28,metalness:.8,roughness:.4,envMap});
 for(let j=0;j<7;j++){const o=mesh(new THREE.CylinderGeometry(.16,.16,36,10),pipe,46,3.5,-78+j*6+.5,still);o.rotation.z=Math.PI/2;for(let i=0;i<9;i++)mesh(new THREE.TorusGeometry(.19,.05,6,14),pipe,30+i*4,3.5,-78+j*6+.5,still).rotation.y=Math.PI/2;}}

// north: the Slide Works, more open
const north=maze(-18,-124,6,6,6,88,.5,32);north.gap=(x,z)=>z>-88.5&&Math.abs(x)<5;
floorAt(-18.3,18.3,-124.3,-87);shallows(-18,18,-124,-88.6);north.build(3.8,M.wall);
slab(-18.3,18.3,3.8,4.2,-124.3,-88.4,M.ceil,false,still);
wallAt(-6.2,-3,-88.6,-88);wallAt(3,6.2,-88.6,-88);
for(let i=0;i<6;i++)for(let j=0;j<6;j++)if((i+2*j)%3===0){const [x,z]=north.at(north.id(i,j));lamp(x,3.78,z,.45,1.6,0xbfe8ff);}

// ---------- the things to find and do ----------
// the four balls, at the far ends of the gallery
const ballGeo=new THREE.SphereGeometry(.34,24,18);
const balls=west.far(4).map((c,i)=>{const [x,z]=west.at(c),m=new THREE.MeshStandardMaterial({color:BALLS[i][1],roughness:.12,metalness:.2,envMap,emissive:BALLS[i][1],emissiveIntensity:.25});
 const o=mesh(ballGeo,m,x,.5,z,live);o.add(new THREE.Sprite(new THREE.SpriteMaterial({map:haloTex,color:BALLS[i][1],transparent:true,opacity:.45,depthWrite:false,blending:THREE.AdditiveBlending})));o.children[0].scale.set(1.8,1.8,1);return o;});
// their pedestals by the gallery door, and the eyes that give away the order
const pedestals=[0,1,2,3].map(i=>{const x=-31,z=-64.5+i*3,col=mesh(new THREE.CylinderGeometry(.34,.42,.8,20),M.chrome,x,.4,z,still),
  top=mesh(new THREE.SphereGeometry(.24,18,14),new THREE.MeshStandardMaterial({color:BALLS[i][1],roughness:.15,envMap,emissive:BALLS[i][1],emissiveIntensity:.4}),x,1.06,z,live);return{x,z,top};});
const orderSign=flatSign(still,3,.9,768,232,-28.66,2.6,-64.6,-Math.PI/2);
// the four valve wheels, deep in the pumps
const wheelMat=new THREE.MeshStandardMaterial({color:0xc23a1e,metalness:.7,roughness:.35,envMap,emissive:0x2a0600});
const valves=east.far(4).map(c=>{const [x,z]=east.at(c),g=new THREE.Group();g.position.set(x,1.15,z);live.add(g);
 g.add(new THREE.Mesh(new THREE.TorusGeometry(.42,.06,10,28),wheelMat));for(let i=0;i<3;i++){const s=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.84,8),wheelMat);s.rotation.z=i*Math.PI/3;g.add(s);}
 mesh(new THREE.CylinderGeometry(.09,.13,1.15,12),M.chrome,x,.55,z-.12,still);bloomAt(g,0,0,0,1.6,0xff7040,.35);return{g,x,z,turn:0};});
// the three symbol plates and where their answers are painted
const dials=[0,1,2].map(i=>{const x=-6+i*6,z=-121,pad=mesh(new THREE.CylinderGeometry(.9,1,.12,32),M.chrome,x,.06,z,still),s=flatSign(live,1.3,1.3,256,256,x,2,-123.6,0);return{x,z,s,v:0,in:false};});
const lockSign=flatSign(still,3.6,.7,768,150,0,3.25,-123.6,0);
const clueSpots=[[-63.74,-75,Math.PI/2,-.9],[63.74,-45,-Math.PI/2,.9],[9.9,-21,-Math.PI/2,0]];// gallery, pumps, and the secret room by the start
const clues=clueSpots.map(([x,z,ry],i)=>flatSign(still,1.1,1.1,256,256,x,1.7,z,ry));
// three golden ducks, each behind a wall that is not there
const gold2=new THREE.MeshStandardMaterial({color:0xffc627,metalness:1,roughness:.18,envMap,emissive:0x3a2600});
function duck(x,z){const g=new THREE.Group(),put=(r,px,py,pz,sx=1,sy=1,sz=1)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(r,20,16),gold2);o.position.set(px,py,pz);o.scale.set(sx,sy,sz);g.add(o);};
 put(.26,0,0,0,1,.78,1.25);put(.15,0,.27,.2);put(.07,0,.25,.35,1,.5,1.3);put(.1,0,.09,-.3,.8,.6,1.2);g.position.set(x,.5,z);live.add(g);bloomAt(g,0,.1,0,1.3,0xffd060,.5);return{g,x,z,found:false};}
// a secret room behind the gallery and another behind the pumps
floorAt(-70,-64,-60,-54);wallAt(-70.6,-70,-60.6,-53.4);wallAt(-70,-64,-60.6,-60);wallAt(-70,-64,-54,-53.4);
floorAt(64,70,-72,-66,M.damp);wallAt(70,70.6,-72.6,-65.4,WH,M.damp);wallAt(64,70,-72.6,-72,WH,M.damp);wallAt(64,70,-66,-65.4,WH,M.damp);
for(const [x,z,f] of [[-64,-57,[-64.2,-63.8]],[64,-69,[63.8,64.2]]]){
 // cut a hole in the maze's outer wall, then hang a wall that only looks solid over it
 for(let i=poolBoxes.length-1;i>=0;i--){const b=poolBoxes[i];if(b.min.x<x&&b.max.x>x&&b.min.z<z&&b.max.z>z&&b.max.y>2){poolBoxes.splice(i,1);
   if(b.min.z<z-1.5)poolBoxes.push(new THREE.Box3(b.min.clone(),V(b.max.x,b.max.y,z-1.5)));if(b.max.z>z+1.5)poolBoxes.push(new THREE.Box3(V(b.min.x,0,z+1.5),b.max.clone()));}}}
const ducks=[duck(7,-21),duck(-67,-57),duck(67,-69),duck(-16.5,9.5)];

// ---------- slides ----------
const tube=(pts,color,r=.75)=>{const curve=new THREE.CatmullRomCurve3(pts.map(p=>V(...p)));
 const m=new THREE.MeshStandardMaterial({color,roughness:.1,metalness:.15,envMap,side:THREE.DoubleSide,transparent:true,opacity:.92});
 mesh(new THREE.TubeGeometry(curve,120,r,16,false),m,0,0,0,still);return curve;};
const spiral=(cx,cz,r,y0,y1,turns,a0)=>Array.from({length:14},(_,i)=>{const k=i/13,a=a0+k*turns*TAU;return[cx+Math.cos(a)*r,y0+(y1-y0)*k,cz+Math.sin(a)*r];});
// the tower on the island: decks, poles, umbrellas and tube slides, as seen from across the water
mesh(new THREE.CylinderGeometry(ISLE,ISLE+.4,2,48),M.floor,C.x,-1,C.z,still);poolBoxes.push(new THREE.Box3(V(C.x-.9,0,C.z-.9),V(C.x+.9,3,C.z+.9)));
const paint=c=>new THREE.MeshStandardMaterial({color:c,roughness:.15,metalness:.1,envMap,emissive:c,emissiveIntensity:.12});
for(const [dx,dz] of [[-1.6,-1.6],[1.6,-1.6],[-1.6,1.6],[1.6,1.6]])mesh(new THREE.CylinderGeometry(.11,.11,9,10),paint(0x2f7dff),C.x+dx,4.5,C.z+dz,still);
for(const [y,c] of [[4,0xffd21f],[6.6,0xe8333f]])slab(-2,2,y,y+.2,C.z-2,C.z+2,paint(c),false,still);
for(const [dx,dz,c] of [[-1.5,0,0xa03bd8],[1.5,.3,0xff8a1f]]){mesh(new THREE.ConeGeometry(1.5,.8,12),paint(c),C.x+dx,9.3,C.z+dz,still);}
tube(spiral(C.x,C.z,3,6.8,.2,1.6,0),0xe8333f,.55);tube(spiral(C.x,C.z,3.7,4.2,.1,1.1,Math.PI),0x17c6d8,.55);tube([[C.x+1.6,4.2,C.z],[C.x+4,2.6,C.z-2],[C.x+6,.6,C.z-5],[C.x+7,-.8,C.z-6]],0x2fd04a,.6);
tube([[C.x-1.6,6.8,C.z],[C.x-5,4,C.z+1],[C.x-7,1.4,C.z+5],[C.x-8,-.8,C.z+7]],0xff8a1f,.6);
// the three slides you can ride
const rideTower=tube([[0,.7,-56.6],[0,3,-55],[4,6,-57],[2,7,-63],[-6,7.5,-66],[-10,8,-58],[2,9,-50],[18,10,-52],[30,9,-62],[52,9,-70],[72,6,-80],[82,3.2,-87],[83,.5,-92.6]],0xffd21f,1.05);
const rideWork=tube([[12,.8,-106],[15,3,-100],[15,3.3,-93],[8,3.35,-90],[0,3.35,-92],[-10,3.3,-94],[-14,2,-103],[-9,.3,-109]],0xa03bd8,.55);
const rideSecret=tube([[68,.7,-69],[68,2.5,-62],[58,6,-52],[40,8,-46],[22,6,-40],[8,2,-36],[2,.4,-30]],0x17c6d8,.95);
const slides=[{curve:rideTower,at:[0,-56.4],dur:13,need:'causeway',out:[83,-98]},{curve:rideWork,at:[12,-106],dur:6,out:[-9,-109]},{curve:rideSecret,at:[68,-69],dur:8,out:[1,-27]}];
for(const s of slides){const [x,z]=s.at;mesh(new THREE.TorusGeometry(1.05,.14,10,32),gold2,x,.95,z,still);bloomAt(live,x,1,z,2.6,0xffe080,.4);}
// every other slide in the level goes somewhere too: step onto the gold ring at its foot (or walk into its mouth)
{const path=pts=>new THREE.CatmullRomCurve3(pts.map(p=>V(...p))),mid=(m,i,j)=>m.at(m.id(i,j));
 const add=(at,pts,dur,out,to,ring=true,need)=>{slides.push({curve:path(pts),at,dur,out,to,need,r:.45});const [x,z]=at;if(ring)mesh(new THREE.TorusGeometry(.5,.07,8,28),gold2,x,.16,z,still).rotation.x=Math.PI/2;bloomAt(live,x,.5,z,1.3,0xffe080,.35);};
 // the three wavy ones in the cloud room
 [[[-12,19],'THE GREEN ROOM'],[[-12,3],'THE QUIET ROOM'],[[12,17],'THE TAN ROOM']].forEach(([out,to],i)=>{const z=-1.2+i*1.3;add([13.1,z],[[13.1,.8,z],[14.5,1,z],[16,1.3,z],[17.4,2,z],[18.6,3,z]],2.4,out,to);});
 // the three mouths in the tan room
 [[[-66,-56],'A SECRET ROOM'],[[65.5,-68],'ANOTHER SECRET ROOM'],[mid(north,3,4),'THE SLIDE WORKS']].forEach(([out,to],i)=>{const x=9.4+i*2.4;add([x,22.9],[[x,.95,22.9],[x,1.3,23.5],[x,1.9,24.1],[x,2.8,24.8]],1.8,out,to,false);});
 // the four on the tower
 [[[3.2,-60],spiral(C.x,C.z,3,6.8,.6,1.6,0),[0,8],'BACK TO THE START'],
  [[-3.2,-60],spiral(C.x,C.z,3.7,4.6,.6,1.1,Math.PI),mid(west,2,2),'THE GALLERY'],
  [[2.4,-62.6],[[1.6,4.6,-60],[4,3,-62],[6,1.2,-65],[7,.6,-66]],mid(east,2,2),'THE PUMP ROOMS'],
  [[-2.4,-62.6],[[-1.6,7.2,-60],[-5,4.4,-59],[-7,2,-55],[-8,.6,-53]],[12,4],'THE CLOUD ROOM']].forEach(([at,pts,out,to])=>add(at,[[at[0],.9,at[1]],...pts],6,out,to,true,'causeway'));}
// ---------- the causeway that comes up out of the deep once all three puzzles are done ----------
const causeway=new THREE.Group();live.add(causeway);
for(let z=-38.6;z>C.z+ISLE-1;z-=1.5){const s=slab(-1.3,1.3,-.3,.02,z-1.45,z,M.floor,false,causeway);mesh(new THREE.CylinderGeometry(.04,.04,.5,8),M.chrome,-1.25,.25,z-.7,causeway);mesh(new THREE.CylinderGeometry(.04,.04,.5,8),M.chrome,1.25,.25,z-.7,causeway);}
const board3=flatSign(still,3,1.8,640,384,-2.94,2,-27,Math.PI/2);

// ---------- the Drain: the last dark tunnel, and the way out ----------
floorAt(79,87,-120,-92,M.mosaic);shallows(79,87,-120,-92);
wallAt(78.4,79,-120,-92,WH,M.mosaic);wallAt(87,87.6,-120,-92,WH,M.mosaic);wallAt(79,87,-92,-91.4,WH,M.mosaic);wallAt(79,87,-120.6,-120,WH,M.mosaic);
for(const [x,z] of [[82.5,-103],[84,-109],[81,-115]])wallAt(x-2.2,x+2.2,z-.25,z+.25,3.0,M.mosaic);
slab(78.4,87.6,3.8,4.2,-120.6,-91.4,M.mosaic,false,still);
for(const z of [-96,-106,-116]){mesh(new THREE.SphereGeometry(.14,10,8),M.red,83,3.7,z,still);bloomAt(live,83,3.6,z,2.6,0xff2a20,.5);}
{const d=mesh(new THREE.PlaneGeometry(2.2,2.8),new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),83,1.4,-119.95,still);bloomAt(live,83,1.6,-119.6,6,0xffffff,.7);exitSign(83,3.3,-119.9,0);}

// ---------- the creature in the deep ----------
function lumpy(geo,amt,scale){const p=geo.attributes.position,v=V();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const k=1+(fbm(v.x*scale+v.y*scale*1.7+20,v.z*scale-v.y*scale+20)-.5)*amt;p.setXYZ(i,v.x*k,v.y*k,v.z*k);}geo.computeVertexNormals();return geo;}
const hideTex=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),im=g.createImageData(256,256);
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){const k=fbm(x/18,y/18),vein=Math.max(0,1-Math.abs(fbm(x/30+5,y/30)-.5)*22),i=(y*256+x)*4,l=120+k*120;im.data[i]=l*(1-vein*.35);im.data[i+1]=l*1.02*(1-vein*.3);im.data[i+2]=l*1.04*(1-vein*.12);im.data[i+3]=255;}
 g.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;})();
const whaleMat=new THREE.MeshStandardMaterial({map:hideTex,color:0x9fb0b6,roughness:.22,metalness:.1,envMap});
softSkin(whaleMat,'#6fb8a8',.16);const whale=new THREE.Group();live.add(whale);
{const body=new THREE.Mesh(lumpy(new THREE.SphereGeometry(1,64,48),.28,2.4),whaleMat);body.scale.set(3.2,2.3,7);whale.add(body);
 for(let i=0;i<9;i++){const f=new THREE.Mesh(new THREE.ConeGeometry(.22,1.1-Math.abs(i-4)*.12,8),whaleMat);f.position.set(0,2.2-Math.abs(i-4)*.1,-4+i);f.rotation.x=-.5;whale.add(f);}
 const head=new THREE.Mesh(lumpy(new THREE.SphereGeometry(1,48,32),.2,2),whaleMat);head.position.set(0,-.2,6.4);head.scale.set(2.5,1.8,2.4);whale.add(head);
 for(const s of [-1,1])for(let e=0;e<3;e++){const eye=new THREE.Mesh(new THREE.SphereGeometry(.17-e*.035,12,10),new THREE.MeshBasicMaterial({color:0xdfffd8,toneMapped:false}));eye.position.set(s*(1.5+e*.28),.55-e*.3,8.2-e*.5);whale.add(eye);bloomAt(whale,s*(1.55+e*.28),.55-e*.3,8.35-e*.5,.8,0xbfffb0,.7);}}

// ---------- more rooms and things, from the player's reference pictures ----------
// real bumps: push every corner of a finely cut block in or out, so old damp walls are not perfectly flat
function eroded(x0,x1,y0,y1,z0,z1,m,amt=.11){const w=x1-x0,h=y1-y0,d=z1-z0,seg=v=>Math.max(1,Math.min(60,Math.round(v*3))),g=new THREE.BoxGeometry(w,h,d,seg(w),seg(h),seg(d)),p=g.attributes.position,uv=g.attributes.uv,n=g.attributes.normal,cx=(x0+x1)/2,cy=(y0+y1)/2,cz=(z0+z1)/2;
 for(let i=0;i<p.count;i++){const x=p.getX(i)+cx,y=p.getY(i)+cy,z=p.getZ(i)+cz;uv.setXY(i,(Math.abs(n.getX(i))>.5?z:x)/1.2,(Math.abs(n.getY(i))>.5?z:y)/1.2);
  p.setXYZ(i,p.getX(i)+(fbm(y*1.7+z*1.1,z*1.3)-.5)*amt*2,p.getY(i),p.getZ(i)+(fbm(x*1.4+y*1.9,x*1.2+7)-.5)*amt*2);}
 g.computeVertexNormals();return mesh(g,m,cx,cy,cz,still);}
// light that passes a little way into wet skin and soft plastic, strongest round the edges
function softSkin(m,color,strength){m.onBeforeCompile=s=>{s.uniforms.sssColor={value:new THREE.Color(color)};s.fragmentShader='uniform vec3 sssColor;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',
 `#include <emissivemap_fragment>\n totalEmissiveRadiance+=sssColor*${strength.toFixed(2)}*(pow(1.0-abs(dot(normal,normalize(vViewPosition))),2.0)+.12);`);};m.customProgramCacheKey=()=>'sss'+color+strength;return m;}
// a rounded, bevelled bar or plate
function bevel(w,h,d,r=.03){const s=new THREE.Shape(),x=w/2-r,y=h/2-r;s.moveTo(-x,-y-r);s.lineTo(x,-y-r);s.quadraticCurveTo(x+r,-y-r,x+r,-y);s.lineTo(x+r,y);s.quadraticCurveTo(x+r,y+r,x,y+r);s.lineTo(-x,y+r);s.quadraticCurveTo(-x-r,y+r,-x-r,y);s.lineTo(-x-r,-y);s.quadraticCurveTo(-x-r,-y-r,-x,-y-r);
 const g=new THREE.ExtrudeGeometry(s,{depth:Math.max(.005,d-2*r),bevelEnabled:true,bevelSize:r*.6,bevelThickness:r,bevelSegments:3,curveSegments:6});g.center();return g;}
const rod=(pts,r,m,parent=still)=>mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V(...p))),24,r,8,false),m,0,0,0,parent);
// a chrome pool ladder; (dx,dz) points out over the water
function ladder(x,z,dx,dz){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=Math.atan2(dx,dz);still.add(g);
 for(const s of [-.3,.3]){const o=rod([[s,0,-.5],[s,.75,-.38],[s,.92,-.1],[s,.7,.14],[s,.1,.2],[s,-.9,.2]],.032,M.chrome,g);}
 for(const y of [-.2,-.5,-.8])mesh(bevel(.66,.04,.13,.012),M.chrome,0,y,.2,g);
 // squash() only takes meshes that sit directly in 'still'
 g.updateMatrixWorld(true);for(const o of g.children.slice()){o.applyMatrix4(g.matrix);still.add(o);}still.remove(g);}
// a wall with a rounded arch through it
function arch(x,z,ry,width,m=M.wall,vault=false){const W=width/2+.9,H=3.85,r=width/2,s=new THREE.Shape();s.moveTo(-W,0);s.lineTo(-r,0);s.lineTo(-r,2.9-r*.45);s.absellipse(0,2.9-r*.45,r,r*.6,Math.PI,0,true);s.lineTo(r,0);s.lineTo(W,0);if(vault){s.lineTo(7,0);s.lineTo(7,3.75);s.absellipse(0,3.75,7,2.4,0,Math.PI,false);s.lineTo(-7,0);s.lineTo(-W,0);}else{s.lineTo(W,H);s.lineTo(-W,H);s.lineTo(-W,0);}
 const g=new THREE.ExtrudeGeometry(s,{depth:.34,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:3,curveSegments:24});g.translate(0,0,-.17);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/1.2,uv.getY(i)/1.2);
 const o=mesh(g,m,x,0,z,still);o.rotation.y=ry;return o;}

// --- the long tunnel of stepped pools you arrive through ---
floorAt(-7,7,-11,26);for(const s of [-1,1])for(const [a,b] of [[-11,1],[7,16],[22,26]])wallAt(s<0?-7.6:7,s<0?-7:7.6,a,b);wallAt(-7.6,7.6,26,26.6);wallAt(-7,-3,-11.3,-10.7);wallAt(3,7,-11.3,-10.7);
{const g=new THREE.CylinderGeometry(7.1,7.1,37.6,56,1,true,Math.PI/2,Math.PI),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*19,uv.getY(i)*31);
 g.rotateX(Math.PI/2);g.scale(1,.34,1);mesh(g,M.ceil,0,3.75,7.8,still);
 for(const z of [-10.9,26.55]){const s=new THREE.Shape();s.moveTo(-7.1,0);s.absellipse(0,0,7.1,2.42,Math.PI,0,true);s.lineTo(-7.1,0);mesh(new THREE.ShapeGeometry(s,40),M.ceil,0,3.75,z,still);}}
for(const z of [-10.7,-1,8,17])arch(0,z,0,5.2,M.wall,true);
const poolGreen=[];
for(const s of [-1,1])for(const z of [-10,-.5,8.5,17.5]){const x0=s<0?-6.7:2.7,x1=x0+4;
 sheet(new THREE.PlaneGeometry(4,7),(x0+x1)/2,.1,z+3.8,0x1fae92,{opacity:.62});
 // the raised tiled edge of each little pool
 for(const [a,b,c,d] of [[x0-.18,x1+.18,z+.1,z+.34],[x0-.18,x1+.18,z+7.25,z+7.5],[x0-.18,x0+.06,z+.1,z+7.5],[x1-.06,x1+.18,z+.1,z+7.5]])mesh(bevel(b-a,.16,d-c,.05),M.wall,(a+b)/2,.08,(c+d)/2,still);
 poolGreen.push([(x0+x1)/2,z+3.8]);}

for(const z of [-6,3.5,12.5,21.5]){mesh(new THREE.CylinderGeometry(.02,.02,1.4,6),M.chrome,0,5.4,z,still);mesh(new THREE.SphereGeometry(.3,24,18),M.lamp,0,4.55,z,still);bloomAt(live,0,4.55,z,2.8,0xf0fff4,.55);shaft(live,0,0,z,1.3,.4,4.4,0xeafff0,.09);}
mesh(new THREE.CylinderGeometry(.6,.65,.08,32),M.red,5.9,.05,24.9,still);{const s=flatSign(still,1.7,.6,512,180,5.9,1.5,25.9,Math.PI);fade(s,'#3a0d10','#1a0608');words(s,[['START OVER',256,66,64,'#fff'],['stand on the red pad',256,134,34,'#ffb0b0']]);}
ladder(-2.55,3,-1,0);ladder(2.55,12,1,0);exitSign(0,3.2,25.9,Math.PI);
// swim rings bobbing in the pools
const ringPaint=['#2f4fd8','#e8333f','#ffd21f','#2fd07a'];
const floats=poolGreen.filter((p,i)=>i%2===0||i===3).map(([x,z],i)=>{const g=new THREE.TorusGeometry(.55,.19,16,40),m=softSkin(new THREE.MeshStandardMaterial({color:ringPaint[i%4],roughness:.08,envMap}),ringPaint[i%4],.3),o=mesh(g,m,x+(i%2?.7:-.6),.26,z+(i%3-1),live);o.rotation.x=Math.PI/2;return o;});

// --- the quiet room: one white chair beside a small black pool ---
floorAt(-18,-7,-3,11);wallAt(-18.6,-18,-3.6,11.6);wallAt(-18,-7.6,-3.6,-3);wallAt(-18,-7.6,11,11.6);slab(-18.6,-7,3.2,3.6,-3.6,11.6,M.damp,false,still);slab(-7.6,-7,3.2,3.8,1,7,M.wall,false,still);slab(7,7.6,3.2,3.8,1,7,M.wall,false,still);slab(-7.6,-7,3.2,3.8,16,22,M.wall,false,still);slab(7,7.6,3.2,3.8,16,22,M.wall,false,still);
arch(-7.3,4,Math.PI/2,4.4,M.damp);
{const water=sheet(new THREE.PlaneGeometry(6,9),-14.6,.06,4,0x0a3a44,{opacity:.93});
 const col=mesh(new THREE.CylinderGeometry(.6,.6,3.2,40),M.wall,-14,1.6,5.5,still);poolBoxes.push(new THREE.Box3(V(-14.6,0,4.9),V(-13.4,3.2,6.1)));
 mesh(new THREE.PlaneGeometry(2.2,1.3),M.black,-17.95,.75,7,still).rotation.y=Math.PI/2;ladder(-11.4,2,-1,0);
 const plastic=softSkin(new THREE.MeshStandardMaterial({color:0xf2f4f4,roughness:.22,envMap,envMapIntensity:.3}),'#8899aa',.22),chair=new THREE.Group();
 const part=(w,h,d,x,y,z,rx=0,ry=0)=>{const o=mesh(bevel(w,h,d,Math.min(w,h,d)*.3),plastic,x,y,z,chair);o.rotation.set(rx,ry,0);};
 part(.55,.05,.52,0,.45,0);for(const s of [-1,1]){part(.06,.47,.06,s*.25,.22,.22,-.08);part(.06,.47,.06,s*.25,.22,-.22,.08);part(.07,.05,.55,s*.3,.68,0);part(.05,.24,.05,s*.3,.56,.22);part(.06,.55,.05,s*.24,.73,-.26,-.14);}
 for(let i=-2;i<=2;i++)part(.06,.42,.025,i*.095,.75,-.28,-.14);part(.55,.11,.045,0,.99,-.31,-.14);
 chair.position.set(-9.2,0,8.6);chair.rotation.y=Math.PI*1.25;chair.scale.setScalar(1.15);still.add(chair);chair.updateMatrixWorld(true);for(const o of chair.children.slice()){o.applyMatrix4(chair.matrix);still.add(o);}still.remove(chair);
 bloomAt(live,-10,.15,5,2.4,0xcfffff,.35);}

// --- three more rooms off the arrival tunnel ---
// the cloud room, with its wavy slides
const cloudTex=(()=>{const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.fillStyle='#3fb0d6';g.fillRect(0,0,512,512);
 for(const [x,y,s] of [[80,70,1],[300,130,.75],[450,60,.55],[170,250,.7],[390,300,1.05],[60,400,.8],[260,440,.6],[480,450,.5]])for(const [dx,dy] of [[0,0],[-512,0],[512,0]]){g.fillStyle='#f4fbfc';for(const [px,py,r] of [[-46,8,26],[-15,-12,36],[24,-6,31],[50,10,23],[0,14,32]]){g.beginPath();g.arc(x+dx+px*s,y+py*s,r*s,0,7);g.fill();}}
 g.strokeStyle='rgba(20,90,120,.28)';g.lineWidth=2;for(let i=0;i<=512;i+=32){g.beginPath();g.moveTo(i,0);g.lineTo(i,512);g.moveTo(0,i);g.lineTo(512,i);g.stroke();}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(.3,.3);return t;})();
const clouds=new THREE.MeshStandardMaterial({map:cloudTex,roughness:.2,envMap,envMapIntensity:.3,emissive:0x0c2a34});
floorAt(7,19,-3,11);wallAt(19,19.6,-3.6,11.6,WH,clouds);wallAt(7.6,19,-3.6,-3,WH,clouds);wallAt(7.6,19,11,11.6,WH,clouds);slab(7.6,19,3.6,4,-3,11,M.ceil,false,still);
for(const [a,b] of [[-3,1],[7,11]])slab(7.6,7.66,0,3.6,a,b,clouds,false,still);
sheet(new THREE.PlaneGeometry(11.2,14),13.3,.09,4,0x25b8cc,{opacity:.5});mesh(new THREE.PlaneGeometry(1.6,1.6),M.lamp,13,3.59,4,still).rotation.x=Math.PI/2;
[0xffd21f,0x22b85a,0xe8333f].forEach((color,i)=>{const g=new THREE.PlaneGeometry(1.1,5.6,10,48),p=g.attributes.position;
 for(let k=0;k<p.count;k++){const u=p.getX(k),along=.5-p.getY(k)/5.6;p.setXYZ(k,u,Math.max(.02,2.3*Math.pow(1-along,1.4))+.14*Math.sin(along*Math.PI*3.4)*(1-along*.5)+Math.pow(u/.55,2)*.22,along*5.6);}
 g.computeVertexNormals();const o=mesh(g,new THREE.MeshStandardMaterial({color,roughness:.1,envMap,side:THREE.DoubleSide}),18.9,0,-1.2+i*1.3,still);o.rotation.y=-Math.PI/2;});
{const o=mesh(new THREE.PlaneGeometry(2.6,1.7),M.black,12,2,10.98,still);o.rotation.y=Math.PI;const wood=new THREE.MeshStandardMaterial({color:0x4a2f1a,roughness:.6});
 for(let i=0;i<=6;i++)mesh(bevel(.06,1.78,.06,.012),wood,10.7+i*2.6/6,2,10.95,still);for(let i=0;i<=3;i++)mesh(bevel(2.66,.06,.06,.012),wood,12,1.15+i*1.7/3,10.95,still);}
// the green room: cream tiles, round arches and one glowing globe
const cream=pbr(white,{color:0xe8d8a8,emissive:0x1c1606});
floorAt(-18,-7,13,25);wallAt(-18.6,-18,12.4,25.6,WH,cream);wallAt(-18,-7.6,12.4,13,WH,cream);wallAt(-18,-7.6,25,25.6,WH,cream);slab(-18.6,-7,3.8,4.2,12.4,25.6,cream,false,still);
for(const [a,b] of [[13,16],[22,25]])slab(-7.66,-7.6,0,3.8,a,b,cream,false,still);
sheet(new THREE.PlaneGeometry(10.4,12),-12.8,.12,19,0x0f8a52,{opacity:.72});
arch(-12.4,15.8,0,4.4,cream);arch(-12.4,22.2,0,4.4,cream);
function globe(x,y,z,top){mesh(new THREE.CylinderGeometry(.025,.025,top-y,8),M.chrome,x,(top+y)/2,z,still);mesh(new THREE.SphereGeometry(.32,24,18),new THREE.MeshBasicMaterial({color:0xfff0b8,toneMapped:false}),x,y,z,still);bloomAt(live,x,y,z,2.6,0xffdc80,.55);}
globe(-12.5,2.9,19,3.8);
// the tan room: three slide mouths, stairs up into the dark and a chrome handrail
const tan=pbr(white,{color:0xf2cc94,emissive:0x3a2008});
floorAt(7,19,13,25);wallAt(19,19.6,12.4,25.6,WH,tan);wallAt(7.6,19,12.4,13,WH,tan);wallAt(7.6,19,25,25.6,WH,tan);slab(7.6,19.6,3.8,4.2,12.4,25.6,tan,false,still);
for(const [a,b] of [[13,16],[22,25]])slab(7.6,7.66,0,3.8,a,b,tan,false,still);
sheet(new THREE.PlaneGeometry(7.6,8),11.8,.1,20.8,0xc89a62,{opacity:.6});
{const mouth=new THREE.MeshStandardMaterial({color:0xe8c490,roughness:.25,envMap,envMapIntensity:.35,side:THREE.DoubleSide,emissive:0x2a1806});
 for(const x of [9.4,11.8,14.2]){tube([[x,2.9,24.9],[x,1.9,24.1],[x,.95,23]],0xe8c490,.95);mesh(new THREE.TorusGeometry(.95,.09,12,40),mouth,x,.95,23,still).rotation.x=-.5;mesh(new THREE.CircleGeometry(.8,32),M.black,x,2.55,24.9,still).rotation.y=Math.PI;}}
for(let i=0;i<10;i++)wallAt(16.2,18.6,19+i*.55,19.55+i*.55,.22*(i+1),tan);{const o=mesh(new THREE.PlaneGeometry(2.4,1.5),M.black,17.4,3,24.98,still);o.rotation.y=Math.PI;}
for(const x of [9,11])rod([[x,.02,15.2],[x,.95,15.5],[x,.9,16.2],[x,.25,18.2]],.035,M.chrome);
globe(12.5,3.2,17,3.8);

// --- round the great hall: tiled columns, a chrome rail, ladders and lane ropes ---
for(let i=0;i<20;i++){const a=(i+.5)/20*TAU;if(nearDoor(a))continue;const r=R_WALL-3.4,x=C.x+Math.cos(a)*r,z=C.z+Math.sin(a)*r;
 const o=mesh(new THREE.CylinderGeometry(.42,.42,WH,28),M.wall,x,WH/2,z,still);const uv=o.geometry.attributes.uv;for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)*2.2,uv.getY(k)*3.5);poolBoxes.push(new THREE.Box3(V(x-.4,0,z-.4),V(x+.4,WH,z+.4)));}
for(let i=0;i<8;i++){const a=(i+.5)/8*TAU;ladder(C.x+Math.cos(a)*R_WATER,C.z+Math.sin(a)*R_WATER,-Math.cos(a),-Math.sin(a));}
const beads=[];for(const a0 of [.35,.8,2.35,2.8,3.9,5.5]){for(let r=ISLE+1;r<R_WATER-.4;r+=.34)beads.push([C.x+Math.cos(a0)*r,C.z+Math.sin(a0)*r,a0,Math.floor(r/2.4)%3]);}
const rope=new THREE.InstancedMesh(new THREE.CylinderGeometry(.11,.11,.24,10),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.2,envMap}),beads.length),dummy=new THREE.Object3D();
beads.forEach(([x,z,a,c],i)=>{dummy.position.set(x,0,z);dummy.rotation.set(0,-a,Math.PI/2,'YXZ');dummy.updateMatrix();rope.setMatrixAt(i,dummy.matrix);rope.setColorAt(i,new THREE.Color([0xf4f4f4,0xd81f2a,0x1f4fd8][c]));});rope.frustumCulled=false;poolG.add(rope);

// --- the Drain: blue mosaic, a coffered ceiling and a ladder going up into nothing ---
for(let x=79;x<=87.01;x+=2)slab(x-.16,x+.16,3.05,3.8,-120,-92,M.mosaic,false,still);for(let z=-120;z<=-92;z+=2.4)slab(79,87,3.05,3.8,z-.16,z+.16,M.mosaic,false,still);
for(const s of [-.3,.3])mesh(new THREE.CylinderGeometry(.035,.035,3.6,8),M.chrome,86+s,2,-97,still);for(let y=.5;y<3.6;y+=.32)mesh(bevel(.62,.035,.09,.01),M.chrome,86,y,-97,still);

// --- little pale fish that swim as one shoal and scatter from you ---
const FISH=90,fishGeo=new THREE.SphereGeometry(.09,8,6);fishGeo.scale(.5,.6,1.8);
{const tail=new THREE.ConeGeometry(.07,.14,4);tail.rotateX(Math.PI/2);tail.scale(.25,1,1);tail.translate(0,0,-.22);const p=fishGeo.toNonIndexed(),q=tail.toNonIndexed(),n=new THREE.BufferGeometry();
 for(const k of ['position','normal'])n.setAttribute(k,new THREE.BufferAttribute(Float32Array.from([...p.attributes[k].array,...q.attributes[k].array]),3));fishGeo.copy(n);}
const fishMesh=new THREE.InstancedMesh(fishGeo,softSkin(new THREE.MeshStandardMaterial({color:0xbfe8e0,roughness:.2,envMap,emissive:0x1c4a48}),'#7fffe0',.5),FISH);fishMesh.frustumCulled=false;live.add(fishMesh);
const shoal=Array.from({length:FISH},()=>{const a=rand()*TAU,r=8+rand()*8;return{x:C.x+Math.cos(a)*r,z:C.z+Math.sin(a)*r,vx:-Math.sin(a),vz:Math.cos(a),y:-.02-rand()*.06};});
function swim(dt,t,px,pz){for(let i=0;i<FISH;i++){const f=shoal[i];let ax=0,az=0,cx=0,cz=0,vx=0,vz=0,n=0;
  for(let j=0;j<FISH;j++){if(i===j)continue;const o=shoal[j],dx=o.x-f.x,dz=o.z-f.z,d=dx*dx+dz*dz;if(d<6){n++;cx+=dx;cz+=dz;vx+=o.vx;vz+=o.vz;if(d<.35){ax-=dx*5;az-=dz*5;}}}
  if(n){ax+=cx/n*.7+(vx/n-f.vx)*1.4;az+=cz/n*.7+(vz/n-f.vz)*1.4;}
  const r=Math.hypot(f.x-C.x,f.z-C.z)||1,ux=(f.x-C.x)/r,uz=(f.z-C.z)/r;ax+=-uz*.5;az+=ux*.5;if(r>R_WATER-3){ax-=ux*(r-R_WATER+3)*2.5;az-=uz*(r-R_WATER+3)*2.5;}if(r<ISLE+2){ax+=ux*4;az+=uz*4;}
  for(const [sx,sz,reach] of [[px,pz,5],[whale.position.x,whale.position.z,7]]){const dx=f.x-sx,dz=f.z-sz,d=Math.hypot(dx,dz)||1;if(d<reach){ax+=dx/d*(reach-d)*2.2;az+=dz/d*(reach-d)*2.2;}}
  f.vx+=ax*dt;f.vz+=az*dt;const v=Math.hypot(f.vx,f.vz)||1,want=Math.max(.8,Math.min(3.4,v));f.vx*=want/v;f.vz*=want/v;f.x+=f.vx*dt;f.z+=f.vz*dt;
  dummy.position.set(f.x,f.y,f.z);dummy.rotation.set(0,Math.atan2(f.vx,f.vz)+Math.sin(t*9+i)*.16,0);dummy.updateMatrix();fishMesh.setMatrixAt(i,dummy.matrix);}
 fishMesh.instanceMatrix.needsUpdate=true;}

// ---------- the long hallway at the very end ----------
const LONG={x:170,z0:-124,z1:24},longList=[new THREE.Box3(V(166,-2,LONG.z0-2),V(174,0,LONG.z1+2))];
const longNav={x:166,z:-126,w:11,d:203,s:.75,pad:.15,boxes:longList,start:[LONG.x,LONG.z1-14],lairs:[[LONG.x,LONG.z1-1],[LONG.x,LONG.z1-1]]};
{const {x}=LONG,block=(x0,x1,z0,z1)=>{slab(x0,x1,0,3.8,z0,z1,M.wall,false,still);longList.push(new THREE.Box3(V(x0,0,z0),V(x1,3.8,z1)));};
 block(x-3.2,x-2.6,LONG.z0,LONG.z1);block(x+2.6,x+3.2,LONG.z0,LONG.z1);block(x-3.2,x+3.2,LONG.z1,LONG.z1+.6);block(x-3.2,x+3.2,LONG.z0-.6,LONG.z0);
 slab(x-2.6,x+2.6,-.4,0,LONG.z0,LONG.z1,M.floor,false,still);slab(x-3.2,x+3.2,3.8,4.2,LONG.z0,LONG.z1,M.ceil,false,still);
 for(let z=LONG.z1-10,i=0;z>LONG.z0+6;z-=9,i++){const o=arch(x,z,0,3.6);o.scale.x=.55;mesh(new THREE.CircleGeometry(.3,18),i%4===3?M.red:M.lamp,x,3.78,z-4.5,still).rotation.x=Math.PI/2;if(i%2===0)bloomAt(live,x,3.6,z-4.5,1.8,i%4===3?0xff3b30:0xdff4ff,.55);}
 mesh(new THREE.PlaneGeometry(3,3),new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),x,1.5,LONG.z0+.05,still);bloomAt(live,x,1.6,LONG.z0+.5,7,0xffffff,.75);}
sheet(new THREE.PlaneGeometry(5.2,LONG.z1-LONG.z0),LONG.x,.07,(LONG.z0+LONG.z1)/2,0x5fd8ea,{opacity:.34});
function goLong(){leaveDeep();S.long=true;useNav(longNav,longList);const [x,z]=longNav.start;rig.position.set(x-head.x,renderingVR?-drop:0,z-head.z);yaw=renderingVR?yaw:0;vel.set(0,0,0);dropHands();
 hunt.pos.set(LONG.x,0,LONG.z1-1);hunt.wait=7;hunt.safe=7;hunt.hold=0;say('THE LONG HALLWAY','Do not look back. Run!',4);}
function leaveLong(){if(!S.long)return;S.long=false;useNav(Object.assign({boxes:poolBoxes.concat(noSwim)},hallNav),[]);}

// ---------- the Long Lady, who slithers through the shallows: a pale staring face on a very long body ----------
const serpent=new THREE.Group();monster.add(serpent);serpent.visible=false;window.poolBody=serpent;
const SN={N:56,R:14,GAP:.19,trail:[],phase:0,sink:0};
const scaleTex=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#9a8d80';g.fillRect(0,0,256,256);
 for(let y=0;y<270;y+=11)for(let x=0;x<270;x+=14){const ox=(y/11)%2?7:0,l=fbm(x/40,y/40);g.fillStyle=`rgb(${110+l*90|0},${100+l*82|0},${90+l*75|0})`;g.beginPath();g.ellipse(x+ox,y,7.4,7,0,0,7);g.fill();g.strokeStyle='rgba(40,28,24,.45)';g.stroke();}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;})();
const hide=softSkin(new THREE.MeshStandardMaterial({map:scaleTex,color:0xd8ccc0,roughness:.2,envMap,envMapIntensity:.5}),'#b07060',.16);
// the body is one tube whose shape is worked out again every frame from where the head has been
const bodyGeo=new THREE.CylinderGeometry(1,1,1,SN.R,SN.N-1,true);
{const uv=bodyGeo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*3,(1-uv.getY(i))*16);}
const body=new THREE.Mesh(bodyGeo,hide);body.frustumCulled=false;body.material.side=THREE.DoubleSide;live.add(body);body.visible=false;
const face=new THREE.Group();serpent.add(face);
{const add=(geo,m,x,y,z,to=face)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);to.add(o);return o;};
 const pale=softSkin(new THREE.MeshStandardMaterial({color:0xcdbdb0,roughness:.3,envMap,envMapIntensity:.35}),'#a86a5a',.18),ink=new THREE.MeshBasicMaterial({color:0x040203}),white=new THREE.MeshStandardMaterial({color:0xf2ece8,roughness:.08,emissive:0x8a8480,envMap}),iris=new THREE.MeshBasicMaterial({color:0x571512,toneMapped:false});
 // a long face: wide at the brow, drawn down into a heavy chin, with hollow cheeks
 const g=new THREE.SphereGeometry(1,48,40),p=g.attributes.position,v=V();
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const low=Math.max(0,-v.y),front=Math.max(0,v.z);let x=v.x*(1-.28*low*low),y=v.y*(1+.2*low),z=v.z;
  z+=front*(.14*Math.exp(-((v.y+.86)**2)*22)-.1*Math.exp(-((Math.abs(v.x)-.55)**2+(v.y+.3)**2)*14));
  for(const s of [-1,1])z-=front*.2*Math.exp(-((v.x-s*.4)**2+(v.y-.16)**2)*26);
  p.setXYZ(i,x*.25,y*.34,z*.25);}
 g.computeVertexNormals();add(g,pale,0,0,0);
 for(const s of [-1,1]){const socket=add(new THREE.SphereGeometry(.082,20,16),new THREE.MeshBasicMaterial({color:0x1a0c0c,transparent:true,opacity:.82}),s*.1,.055,.17);socket.scale.z=.45;
  add(new THREE.SphereGeometry(.058,24,18),white,s*.1,.055,.195);add(new THREE.SphereGeometry(.02,12,10),iris,s*.1,.055,.249);add(new THREE.SphereGeometry(.008,8,8),ink,s*.1,.055,.268);}
 add(new THREE.ConeGeometry(.03,.14,12),pale,0,-.04,.262).rotation.x=.12;for(const s of [-1,1])add(new THREE.SphereGeometry(.012,8,8),ink,s*.017,-.1,.262);
 // the grin, much too wide
 const grin=new THREE.CatmullRomCurve3([V(-.17,-.09,.19),V(-.1,-.175,.232),V(0,-.2,.248),V(.1,-.175,.232),V(.17,-.09,.19)]);add(new THREE.TubeGeometry(grin,40,.019,10,false),ink,0,0,0);
 const lip=new THREE.MeshStandardMaterial({color:0x5a2a2a,roughness:.15,envMap});add(new THREE.TubeGeometry(grin,40,.007,6,false),lip,0,.022,.006);add(new THREE.TubeGeometry(grin,40,.009,6,false),lip,0,-.024,.004);
 // long black wet hair, hundreds of thin ribbons combed round the head
 const hairMat=new THREE.MeshStandardMaterial({color:0x07060a,roughness:.28,side:THREE.DoubleSide,envMap,envMapIntensity:.25}),parts=[];
 for(let i=0;i<300;i++){const a=rand()*TAU,fr=Math.cos(a),top=V(Math.sin(a)*.1*rand(),.34+rand()*.012,fr*.1*rand()-.02),out=fr>.45?.3:.265,side=V(Math.sin(a)*out,.12+rand()*.1,fr>.45?.12+rand()*.05:fr*out),end=V(Math.sin(a)*(.26+rand()*.08),-.34-rand()*.3,fr>.45?.04:fr*.26);
  if(fr>.5){side.x=(side.x<0?-1:1)*(.19+rand()*.06);end.x=(end.x<0?-1:1)*(.21+rand()*.09);}
  const c=new THREE.CatmullRomCurve3([top,V(side.x*.8,.3,side.z*.8),side,end]),pts=c.getPoints(10),pos=[];
  for(let k=0;k<10;k++){const w=.012*(1-k/11),A=pts[k],B=pts[k+1],d=V(Math.cos(a)*w,0,-Math.sin(a)*w);pos.push(...[A.clone().sub(d),A.clone().add(d),B.clone().add(d),A.clone().sub(d),B.clone().add(d),B.clone().sub(d)].flatMap(q=>q.toArray()));}
  parts.push(...pos);}
 const hg=new THREE.BufferGeometry();hg.setAttribute('position',new THREE.Float32BufferAttribute(parts,3));hg.computeVertexNormals();add(hg,hairMat,0,0,0);
 const cap=add(new THREE.SphereGeometry(.262,32,16,0,TAU,0,Math.PI*.36),hairMat,0,.05,-.012);cap.scale.y=1.2;}
face.scale.setScalar(1.12);
const headAt=V(),neck=[V(),V(),V(),V()],wp=V(),tn=V(),bx=V(),by=V(),UP=V(0,1,0);
// neck raised, the rest follows the path the head took
function lay(dt,t){monster.updateMatrixWorld(true);face.getWorldPosition(headAt);const yawNow=monster.rotation.y,back=(d,y,side)=>V(monster.position.x-Math.sin(yawNow)*d+Math.cos(yawNow)*side,y,monster.position.z-Math.cos(yawNow)*d-Math.sin(yawNow)*side);
 const base=back(1.15,.2,0),tr=SN.trail;
 if(!tr.length||tr[0].distanceTo(base)>2.5){tr.length=0;for(let i=0;i<70;i++)tr.push(back(1.15+i*.18,.2,Math.sin(i*.4)*.4));}
 if(tr[0].distanceTo(base)>.17){tr.unshift(base.clone());if(tr.length>70)tr.pop();}
 const behind=back(.28,headAt.y-.12,0),mid=back(.8,headAt.y*.45,Math.sin(t*.0017)*.22),curve=new THREE.CatmullRomCurve3([headAt.clone().add(V(-Math.sin(yawNow)*.1,0,-Math.cos(yawNow)*.1)),behind,mid,base,...tr.slice(1,56).filter((q,i)=>i%3===0)]),pts=curve.getSpacedPoints(SN.N-1),p=bodyGeo.attributes.position;
 for(let i=0;i<SN.N;i++){const q=pts[i];tn.copy(pts[Math.min(SN.N-1,i+1)]).sub(pts[Math.max(0,i-1)]).normalize();bx.crossVectors(tn,UP);if(bx.lengthSq()<.01)bx.set(1,0,0);bx.normalize();by.crossVectors(bx,tn);
  const k=i/(SN.N-1),r=(i<2?.13:.19+.07*Math.sin(Math.min(1,k*3)*Math.PI/2))*(k>.55?Math.max(.05,1-(k-.55)/.45):1),wave=Math.sin(SN.phase*3-i*.45)*.09*Math.min(1,i/14),breathe=1+Math.sin(t*.003+i*.3)*.05;
  for(let j=0;j<=SN.R;j++){const a=j/SN.R*TAU,cx=Math.cos(a)*r*breathe,cy=Math.sin(a)*r*breathe;p.setXYZ(i*(SN.R+1)+j,q.x+bx.x*(cx+wave)+by.x*cy,q.y+by.y*cy+(k>.35?-.05:0),q.z+bx.z*(cx+wave)+by.z*cy);}}
 p.needsUpdate=true;bodyGeo.computeVertexNormals();}
const ringMat=new THREE.MeshBasicMaterial({color:0xe8ffff,transparent:true,opacity:.7,depthWrite:false});
const rings=[0,1,2].map(()=>{const o=mesh(new THREE.TorusGeometry(.6,.025,6,40),ringMat,0,.1,0,live);o.rotation.x=Math.PI/2;o.visible=false;return o;});
const last=V();
window.poolMonster=function(t,dt,biting,near){const gone=Math.hypot(monster.position.x-last.x,monster.position.z-last.z);last.copy(monster.position);if(gone<1)SN.phase+=gone;
 const under=!biting&&(hunt.act===2?(near<.5?1:0):hunt.act===1?1-Math.max(0,hunt.actT||0)/1.3:0);SN.sink+=((under||0)-SN.sink)*Math.min(1,dt*(hunt.act?5:3));
 serpent.position.y=-SN.sink*3;
 const to=Math.atan2(rig.position.x+head.x-monster.position.x,rig.position.z+head.z-monster.position.z)-monster.rotation.y,look=Math.max(-1.1,Math.min(1.1,Math.atan2(Math.sin(to),Math.cos(to)))),lunge=biting?1:near,jerk=Math.sin(t*.017)*Math.sin(t*.0051);
 // the head sways like a snake, tips too far to one side, and darts forward when it is close
 face.position.set(Math.sin(t*.0014)*.22*(1-lunge),1.62+Math.sin(t*.0021)*.09-.14*lunge,.18+.34*lunge+(biting?Math.sin(t*.05)*.04:0));
 face.rotation.set(.05+.1*lunge+jerk*.06,biting?0:look,(Math.sin(t*.0006)*.5+(jerk>.6?.35:0))*(1-(biting?1:0)));
 rings.forEach((r,i)=>{const show=SN.sink>.3&&serpent.visible;r.visible=show;if(show){const w=((t*.0012+i/3)%1);r.position.set(monster.position.x,.1,monster.position.z);r.scale.setScalar(.5+w*2.6);}});
 lay(dt,t);for(let i=0;i<bodyGeo.attributes.position.count&&SN.sink>.02;i++)bodyGeo.attributes.position.setY(i,bodyGeo.attributes.position.getY(i)-SN.sink*3);};

// ---------- the little grey ones: they only watch, and slip under if you come close ----------
const grey=softSkin(new THREE.MeshStandardMaterial({color:0x8a9498,roughness:.45,envMap,envMapIntensity:.3}),'#587078',.14),hole=new THREE.MeshBasicMaterial({color:0x010102});
function little(x,z){const g=new THREE.Group(),add=(geo,m,px,py,pz,sx=1,sy=1,sz=1)=>{const o=new THREE.Mesh(geo,m);o.position.set(px,py,pz);o.scale.set(sx,sy,sz);g.add(o);return o;},ball=new THREE.SphereGeometry(1,28,22);
 add(new THREE.LatheGeometry([[0,.08],[.09,.1],[.17,.22],[.19,.38],[.14,.55],[.09,.66],[0,.7]].map(([a,b])=>new THREE.Vector2(a,b)),24),grey,0,0,0);
 add(ball,grey,0,.86,0,.25,.23,.23);for(const s of [-1,1]){add(ball,hole,s*.105,.89,.19,.062,.075,.045);add(ball,grey,s*.19,.4,0,.045,.19,.05).rotation.z=s*.3;add(ball,grey,s*.08,.09,0,.07,.11,.08);}
 add(ball,hole,0,.79,.215,.075,.012,.02);const fin=add(new THREE.ConeGeometry(.1,.26,3),grey,0,.5,-.2,.3,1,1);fin.rotation.x=-.9;
 g.position.set(x,0,z);live.add(g);return{g,x,z,hx:x,hz:z,a:rand()*TAU,down:0};}
const littles=[little(-5.6,23),little(12.5,8.5),little(-12,19.5),little(-13.5,-.5),little(-45,-45),little(45,-75),little(-9,-91),little(2.2,-58.5)];
function watchers(dt,t,px,pz){for(const l of littles){
  // waddle round its own patch, bobbing
  if(!l.down){l.a+=Math.sin(t*.7+l.hx)*dt*1.4;let nx=l.x+Math.sin(l.a)*.55*dt,nz=l.z+Math.cos(l.a)*.55*dt;if(Math.hypot(nx-l.hx,nz-l.hz)>1.4){l.a=Math.atan2(l.hx-l.x,l.hz-l.z);}else{l.x=nx;l.z=nz;}l.g.position.x=l.x;l.g.position.z=l.z;}
  const d=Math.hypot(px-l.x,pz-l.z);if(d<3.4&&!l.down){l.down=14;sfxAt(a=>{a.hit('sine',900,300,.18,.14);a.hit('noise',0,0,.25,.12);});}
  if(l.down){l.down=Math.max(0,l.down-dt);if(l.down<1&&d<7)l.down=1;}const want=l.down?-1.2:0;l.g.position.y+=(want-l.g.position.y)*Math.min(1,dt*(l.down?7:1.2));l.g.visible=l.g.position.y>-1.1;l.g.rotation.y=Math.atan2(px-l.x,pz-l.z);l.g.rotation.z=Math.sin(t*6+l.hx)*.11;}}

// ---------- light: each part of the building has its own ----------
const hemi=new THREE.HemisphereLight(0xdcf2ff,0x1c3a44,.8),sun=new THREE.DirectionalLight(0xffffff,.25);sun.position.set(6,20,8);poolG.add(hemi,sun);
squash(still);
const zoneOf=(x,z)=>x>190?'deep':x>160&&x<180?'long':x>95?'forest':x>75?'drain':x<-7.2&&z>-4?(z<12?'quiet':'lamp'):x>7.2&&x<20&&z>-4?(z<12?'cloud':'tan'):x>28.4&&z<-41?'east':x<-28.4&&z<-41?'west':z<-88?'north':z>-32?'south':'hall';
const LOOK={south:{fog:0x9fd0d8,near:14,far:70,light:.85,lantern:0,wave:.05,expo:1.05},hall:{fog:0x6f93a2,near:22,far:105,light:.72,lantern:0,wave:.16,expo:1},
 west:{fog:0xa8cfd6,near:10,far:46,light:.9,lantern:0,wave:.05,expo:1.08},north:{fog:0x2c5566,near:7,far:36,light:.42,lantern:.45,wave:.07,expo:1},
 cloud:{fog:0x5fb6c8,near:7,far:34,light:.62,lantern:0,wave:.07,expo:1.05},tan:{fog:0xb8925f,near:12,far:52,light:.72,lantern:0,wave:.06,expo:1},lamp:{fog:0x1c2c14,near:4,far:24,light:.32,lantern:.3,wave:.05,expo:1.08},
 long:{fog:0x6f9aa6,near:6,far:42,light:.6,lantern:.3,wave:.06,expo:1.05},
 forest:{fog:0x0c1a18,near:8,far:60,light:.55,lantern:.6,wave:0,expo:1.1},
 quiet:{fog:0x02090a,near:3,far:17,light:.16,lantern:.55,wave:.06,expo:1.1},
 east:{fog:0x05090a,near:2,far:19,light:.09,lantern:1.05,wave:.035,expo:1.12},drain:{fog:0x070203,near:2,far:17,light:.08,lantern:1,wave:.1,expo:1.1}};
const now={light:.8,lantern:0,near:14,far:70,expo:1,fog:new THREE.Color(0x9fd0d8)};

// ---------- sound: water lapping and slapping, forever ----------
let sea=null;
function waveSound(volume){if(!audio)return;if(!sea){if(!volume)return;const len=audio.sampleRate*4,buf=audio.createBuffer(1,len,audio.sampleRate),d=buf.getChannelData(0);let last=0;for(let i=0;i<len;i++){last=(last+.02*(Math.random()*2-1))/1.02;d[i]=last*3.5;}
   const out=audio.createGain();out.gain.value=0;out.connect(audio.destination);
   const part=(type,freq,level,rate,depth)=>{const n=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain(),lfo=audio.createOscillator(),amt=audio.createGain();n.buffer=buf;n.loop=true;f.type=type;f.frequency.value=freq;g.gain.value=level;lfo.frequency.value=rate;amt.gain.value=depth;lfo.connect(amt).connect(g.gain);n.connect(f).connect(g).connect(out);n.start(0,Math.random()*3);lfo.start();};
   part('lowpass',420,1,.13,.7);part('bandpass',1100,.45,.31,.4);part('highpass',2600,.16,.53,.15);sea=out;}
 sea.gain.setTargetAtTime(volume,audio.currentTime,.6);}
// a flat screen blurs at the edges when you are moving very fast
const blur=document.createElement('div');blur.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:4;display:none;backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);mask-image:radial-gradient(ellipse at center,transparent 42%,#000 85%);-webkit-mask-image:radial-gradient(ellipse at center,transparent 42%,#000 85%)';document.body.appendChild(blur);

// ---------- the forest beyond the white door ----------
const WOOD={x:115,z0:-120,z1:-80};
{const dirt=new THREE.MeshStandardMaterial({color:0x1b2415,roughness:1}),bark=new THREE.MeshStandardMaterial({color:0x2a1d12,roughness:1}),leaf=new THREE.MeshStandardMaterial({color:0x14301c,roughness:.95});
 mesh(new THREE.PlaneGeometry(60,60),dirt,WOOD.x,0,-100,still).rotation.x=-Math.PI/2;
 const N=260,trunks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.18,.3,4,7),bark,N),crowns=new THREE.InstancedMesh(new THREE.ConeGeometry(1.5,4.6,9),leaf,N),o=new THREE.Object3D();
 for(let i=0;i<N;i++){let x,z;do{x=WOOD.x-28+rand()*56;z=-128+rand()*56;}while(Math.abs(x-WOOD.x-Math.sin(z*.17)*2.2)<2.6&&z>WOOD.z0-1&&z<WOOD.z1+1);const k=.7+rand()*.8;
  o.position.set(x,2*k,z);o.scale.setScalar(k);o.updateMatrix();trunks.setMatrixAt(i,o.matrix);o.position.y=5.4*k;o.updateMatrix();crowns.setMatrixAt(i,o.matrix);
  if(Math.abs(x-WOOD.x)<9&&z>WOOD.z0&&z<WOOD.z1)poolBoxes.push(new THREE.Box3(V(x-.3,0,z-.3),V(x+.3,3,z+.3)));}
 trunks.frustumCulled=crowns.frustumCulled=false;poolG.add(trunks,crowns);
 for(const [a,b,c,d] of [[WOOD.x-9.6,WOOD.x-9,WOOD.z0,WOOD.z1],[WOOD.x+9,WOOD.x+9.6,WOOD.z0,WOOD.z1],[WOOD.x-9,WOOD.x+9,WOOD.z0-.6,WOOD.z0],[WOOD.x-9,WOOD.x+9,WOOD.z1,WOOD.z1+.6]])poolBoxes.push(new THREE.Box3(V(a,0,c),V(b,4,d)));
 const gate=mesh(new THREE.TorusGeometry(1.5,.12,12,48),M.lamp,WOOD.x,1.6,-117,still);bloomAt(live,WOOD.x,1.6,-117,7,0xbfffe8,.8);shaft(live,WOOD.x,0,-117,2,.6,9,0xcffff0,.14);}
// fireflies that drift along the path
const flies=Array.from({length:40},()=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:haloTex,color:0xd8ff80,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));s.scale.set(.18,.18,1);s.userData=[WOOD.x-6+rand()*12,.4+rand()*2,WOOD.z0+rand()*38,rand()*9];live.add(s);return s;});

// ---------- something huge bursts out of the deep, throwing water everywhere ----------
const DROPS=260,dropPos=new Float32Array(DROPS*3),dropVel=new Float32Array(DROPS*3),dropGeo=new THREE.BufferGeometry();dropGeo.setAttribute('position',new THREE.BufferAttribute(dropPos,3));
const spray=new THREE.Points(dropGeo,new THREE.PointsMaterial({map:haloTex,color:0xd8f4ff,size:.45,transparent:true,depthWrite:false}));spray.frustumCulled=false;spray.visible=false;live.add(spray);let sprayT=0;
function splash(x,z,power){sprayT=3;spray.visible=true;for(let i=0;i<DROPS;i++){const a=Math.random()*TAU,r=Math.random()*2.5;dropPos.set([x+Math.cos(a)*r,0,z+Math.sin(a)*r],i*3);dropVel.set([Math.cos(a)*Math.random()*3*power,(3+Math.random()*9)*power,Math.sin(a)*Math.random()*3*power],i*3);}
 sfxAt(a=>{a.hit('noise',0,0,2.2,.6);a.hit('sine',70,24,2.5,.8);a.hit('sine',120,40,1.2,.4,.1);});}
function sprayStep(dt){if(sprayT<=0){spray.visible=false;return;}sprayT-=dt;for(let i=0;i<DROPS;i++){dropVel[i*3+1]-=9.8*dt;for(let k=0;k<3;k++)dropPos[i*3+k]+=dropVel[i*3+k]*dt;}dropGeo.attributes.position.needsUpdate=true;}

// ---------- a body camera on a flat screen: red dot, clock, dirty lens, grain ----------
const cam2d=document.createElement('div');cam2d.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:3;display:none;font:bold 15px monospace;color:#fff;text-shadow:1px 0 #f33,-1px 0 #3cf';
{const n=document.createElement('canvas');n.width=n.height=128;const g=n.getContext('2d');for(let i=0;i<2600;i++){g.fillStyle=Math.random()<.5?'rgba(255,255,255,.5)':'rgba(0,0,0,.6)';g.fillRect(Math.random()*128,Math.random()*128,1,1);}
 cam2d.innerHTML=`<div style="position:absolute;inset:0;opacity:.16;background:url(${n.toDataURL()})"></div>
 <div style="position:absolute;inset:0;background:radial-gradient(ellipse at center,transparent 52%,rgba(0,0,0,.6) 100%),radial-gradient(circle at 12% 78%,rgba(200,210,190,.13),transparent 9%),radial-gradient(circle at 86% 24%,rgba(200,210,190,.10),transparent 6%),repeating-linear-gradient(0deg,rgba(0,0,0,.09) 0 1px,transparent 1px 3px)"></div>
 <div style="position:absolute;left:18px;bottom:16px"><span style="color:#ff2a2a">●</span> REC <span></span></div><div style="position:absolute;right:18px;bottom:16px">BODY CAM 01</div>`;}
document.body.appendChild(cam2d);const camClock=cam2d.querySelector('span+span');

// ---------- thinking out loud ----------
const said=new Set();function think(key,text){if(said.has(key))return;said.add(key);toast(text);}

// ---------- the Depths: ten more floors under the drain, each a big maze with its own look and puzzle ----------
// steps 12-71 on the server: six per floor (five things to find, then the way down). Only the floor you are on is built.
const FLOORS=10,CELL=5,WIDE=18,DX=200,DZ=-106;
const DEPTHS=[
 {name:'The White Halls',kind:'order',wall:()=>M.wall,floor:()=>M.floor,water:0x5fd8ea,lamp:0xf0fbff,glow:4,look:{fog:0x9cc4ca,near:6,far:34,light:.85,lantern:0,wave:.05,expo:1.05}},
 {name:'The Green Baths',kind:'code',wall:()=>cream,floor:()=>cream,water:0x0f8a52,lamp:0xffefb0,glow:5,look:{fog:0x1c2c14,near:4,far:24,light:.38,lantern:.45,wave:.05,expo:1.08}},
 {name:'The Cloud Nursery',kind:'valves',wall:()=>clouds,floor:()=>M.floor,water:0x25b8cc,lamp:0xffffff,glow:5,look:{fog:0x5fb6c8,near:6,far:30,light:.65,lantern:0,wave:.07,expo:1.05}},
 {name:'The Tan Rooms',kind:'order',wall:()=>tan,floor:()=>tan,water:0xc89a62,lamp:0xffe0a0,glow:5,look:{fog:0x8a6a44,near:6,far:32,light:.6,lantern:.2,wave:.06,expo:1}},
 {name:'The Blue Mosaic',kind:'code',wall:()=>M.mosaic,floor:()=>M.mosaic,water:0x1d6a86,lamp:0xbfe8ff,glow:7,look:{fog:0x06202c,near:3,far:22,light:.24,lantern:.8,wave:.07,expo:1.1}},
 {name:'The Pipe Works',kind:'valves',wall:()=>M.damp,floor:()=>M.damp,water:0x2a4a44,lamp:0xff3b30,glow:6,look:{fog:0x140504,near:2,far:20,light:.14,lantern:1,wave:.06,expo:1.1}},
 {name:'The Night Pool',kind:'order',wall:()=>M.mosaic,floor:()=>M.damp,water:0x0a3a44,lamp:0x8fb8ff,glow:9,look:{fog:0x02060c,near:2,far:17,light:.09,lantern:1.05,wave:.09,expo:1.12}},
 {name:'The Flooded Nursery',kind:'code',wall:()=>clouds,floor:()=>cream,water:0x3fd0b0,lamp:0xfff0d0,glow:8,look:{fog:0x22505a,near:3,far:24,light:.34,lantern:.55,wave:.08,expo:1.05}},
 {name:'The Black Water',kind:'valves',wall:()=>M.damp,floor:()=>M.mosaic,water:0x020a0e,lamp:0xd8fff0,glow:11,look:{fog:0x010203,near:2,far:15,light:.06,lantern:1.1,wave:.1,expo:1.15}},
 {name:'The Last Halls',kind:'order',wall:()=>M.wall,floor:()=>M.damp,water:0x14404a,lamp:0xffffff,glow:7,look:{fog:0x0c1416,near:3,far:21,light:.2,lantern:.85,wave:.09,expo:1.1}}];
const stepOf=(k,j)=>12+k*6+j;
const stageNow=()=>{for(let k=0;k<FLOORS;k++)if(!has(stepOf(k,5)))return k;return FLOORS;};
const hallNav={x:-72,z:-126,w:216,d:204,s:.75,pad:.15,start:POOL_START,lairs:[[-49,-63],[49,-63],[-3,-103],[3,-91]]};
let deepG=null,DEEP=null;
function throwAway(g){g.traverse(o=>{if(o.geometry&&!o.isSprite)o.geometry.dispose();if(o.material&&o.material.map&&o.userData.own){o.material.map.dispose();o.material.dispose();}});poolG.remove(g);}
function buildFloor(k){if(deepG)throwAway(deepG);const th=DEPTHS[k],g=deepG=new THREE.Group(),list=[new THREE.Box3(V(DX-1,-2,DZ-1),V(DX+WIDE*CELL+1,0,DZ+WIDE*CELL+1))];poolG.add(g);
 const entry=(WIDE-1)*WIDE+(WIDE>>1),mz=maze(DX,DZ,WIDE,WIDE,CELL,5003+k*977,.05,entry),S0=WIDE*CELL,wm=th.wall();
 const block=(x0,x1,z0,z1)=>{slab(x0,x1,0,3.8,z0,z1,wm,false,g);list.push(new THREE.Box3(V(x0,0,z0),V(x1,3.8,z1)));};
 for(let i=0;i<=WIDE;i++)for(let j=0;j<WIDE;j++){if(i>0&&i<WIDE&&mz.open.has(mz.key(mz.id(i-1,j),mz.id(i,j))))continue;const x=DX+i*CELL,z=DZ+j*CELL;block(x-.2,x+.2,z-.2,z+CELL+.2);}
 for(let j=0;j<=WIDE;j++)for(let i=0;i<WIDE;i++){if(j>0&&j<WIDE&&mz.open.has(mz.key(mz.id(i,j-1),mz.id(i,j))))continue;const x=DX+i*CELL,z=DZ+j*CELL;block(x-.2,x+CELL+.2,z-.2,z+.2);}
 slab(DX,DX+S0,-.4,0,DZ,DZ+S0,th.floor(),false,g);slab(DX,DX+S0,3.8,4.2,DZ,DZ+S0,M.ceil,false,g);
 squash(g);
 const water=mesh(new THREE.PlaneGeometry(S0,S0),ripple(th.water,{envMap,reflectivity:.3,combine:THREE.AddOperation,emissive:0x041820,depthWrite:false,opacity:.34}),DX+S0/2,.07,DZ+S0/2,g);water.rotation.x=-Math.PI/2;water.renderOrder=2;
 // lamps, far apart in the dark floors
 rn=311+k*41;const lm=new THREE.MeshBasicMaterial({color:th.lamp,toneMapped:false}),disc=new THREE.CircleGeometry(.4,18);
 for(let c=0;c<WIDE*WIDE;c++){const [x,z]=mz.at(c);if((c*7+Math.floor(c/WIDE)*3)%th.glow===0){const o=mesh(disc,lm,x,3.78,z,g);o.rotation.x=Math.PI/2;bloomAt(g,x,3.66,z,1.7,th.lamp,.5);}
   else if(rand()<.07&&!mz.open.has(mz.key(c,c-WIDE))){const o=mesh(new THREE.PlaneGeometry(3,2.25),eyeMats[c%3],x,2,z-CELL/2+.23,g);}}
 const board_=(w,h,cw,ch,x,y,z,ry)=>{const s=flatSign(g,w,h,cw,ch,x,y,z,ry);s.m.userData.own=true;return s;};
 const spots=mz.far(9),exit=spots[0],items=spots.slice(1,6),start=mz.at(entry),things=[];
 // the way down, at the far end
 const [ex,ez]=mz.at(exit),door=mesh(new THREE.TorusGeometry(1.3,.11,10,40),new THREE.MeshBasicMaterial({color:0xff3b30,toneMapped:false}),ex,1.5,ez,g),doorGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:haloTex,color:0xff3b30,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));doorGlow.position.set(ex,1.5,ez);doorGlow.scale.set(3.4,3.4,1);g.add(doorGlow);
 const code=items.map(()=>Math.floor(rand()*SIGNS.length)),plates=[];
 items.forEach((c,j)=>{const [x,z]=mz.at(c),o=new THREE.Group();o.position.set(x,1.15,z);g.add(o);
  if(th.kind==='valves'){o.add(new THREE.Mesh(new THREE.TorusGeometry(.42,.06,10,28),wheelMat));for(let i=0;i<3;i++){const s=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.84,8),wheelMat);s.rotation.z=i*Math.PI/3;o.add(s);}bloomAt(o,0,0,0,1.6,0xff7040,.35);}
  else{const s=board_(1,1,256,256,0,0,0,0);o.add(s.m);fade(s,'#10262e','#06141a');
    if(th.kind==='order')words(s,[[String(j+1),128,110,150,'#ffe37a'],['TOUCH IN ORDER',128,216,26,'#fff']]);else words(s,[[SIGNS[code[j]],128,112,140,'#7dffe0'],['PLATE '+(j+1),128,216,40,'#fff']]);
    bloomAt(o,0,0,-.1,2.2,th.kind==='order'?0xffd060:0x60ffd0,.4);}
  things.push({o,x,z,turn:0,near:false});});
 if(th.kind==='code')for(let j=0;j<5;j++){const x=ex-2+j,z=ez+.9,pad=mesh(new THREE.CylinderGeometry(.34,.38,.1,24),M.chrome,x,.07,z,g),s=board_(.7,.7,256,256,x,2.7,ez-2.25,0);const d={x,z,s,v:0,in:false};dialDraw(d);plates.push(d);}
 const info=board_(3.2,1.5,640,300,start[0],2.55,start[1]-CELL/2+.26,0);
 const nav={x:DX-1,z:DZ-1,w:Math.ceil((S0+2)/.75),d:Math.ceil((S0+2)/.75),s:.75,pad:.15,boxes:list,start,lairs:[mz.at(exit),mz.at(items[0]),mz.at(items[2])]};
 DEEP={k,th,list,nav,start,items:things,door,doorGlow,ex,ez,code,plates,info,shown:'',mz,exit};}
// how far a perfect player walks: to the five things, then to the way down
function routeLength(k){const mz=DEEP.mz,path=(a,b)=>{const d=new Map([[a,0]]),q=[a];for(const c of q){if(c===b)return d.get(c)*CELL;const i=c%WIDE,j=Math.floor(c/WIDE);for(const n of [i>0?c-1:-1,i<WIDE-1?c+1:-1,j>0?c-WIDE:-1,j<WIDE-1?c+WIDE:-1])if(n>=0&&!d.has(n)&&mz.open.has(mz.key(c,n))){d.set(n,d.get(c)+1);q.push(n);}}return 0;};
 let at=(WIDE-1)*WIDE+(WIDE>>1),sum=0;for(const c of mz.far(9).slice(1,6).concat(mz.far(9)[0])){sum+=path(at,c);at=c;}return sum;}
function useNav(nav,list){NAVS[11]=nav;navLevel=0;hunt.path=null;if(playing&&level===11){boxes.length=0;boxes.push(...poolBoxes,...list);cells=null;}}
function goDeep(k){buildFloor(k);useNav(DEEP.nav,DEEP.list);const [x,z]=DEEP.start;rig.position.set(x-head.x,renderingVR?-drop:0,z-head.z);vel.set(0,0,0);dropHands();
 const [lx,lz]=DEEP.nav.lairs[0];hunt.pos.set(lx,0,lz);hunt.wait=18;hunt.safe=10;hunt.hold=0;say('FLOOR '+(k+1)+' OF '+FLOORS,DEEP.th.name,4);}
function leaveDeep(){if(!DEEP)return;throwAway(deepG);deepG=null;DEEP=null;useNav(Object.assign({boxes:poolBoxes.concat(noSwim)},hallNav),[]);}
function goWood(){leaveDeep();leaveLong();rig.position.set(WOOD.x-head.x,renderingVR?-drop:0,WOOD.z1-2-head.z);vel.set(0,0,0);dropHands();think('wood','Trees? Head for the light.');}
function descend(){const k=stageNow();if(k<FLOORS)goDeep(k);else goLong();}
function deepStep(dt,t,x,z){const d=DEEP,k=d.k;if(!boxes.includes(d.list[0]))useNav(d.nav,d.list);
 if(stageNow()!==k){descend();return;}
 const feel=(a,b)=>Math.hypot(x-a,z-b),found=d.items.filter((q,j)=>has(stepOf(k,j))).length;
 d.items.forEach((q,j)=>{const done=has(stepOf(k,j)),near=feel(q.x,q.z)<1.5;
  if(d.th.kind==='valves'){if(!done&&near){q.turn+=dt;q.o.rotation.z+=dt*2.4;q.sq=(q.sq||0)-dt;if(q.sq<=0){q.sq=.35;sfxAt(a=>{a.hit('square',210+q.turn*60,150,.12,.14);a.hit('noise',0,0,.2,.1);});}if(q.turn>5)takeStep(stepOf(k,j));}else if(!done)q.turn=Math.max(0,q.turn-dt*.5);if(done)q.o.rotation.z+=dt*.4;}
  else{q.o.visible=!done;q.o.rotation.y=Math.atan2(x-q.x,z-q.z);q.o.position.y=1.15+Math.sin(t*1.5+j)*.07;
    if(!done&&near&&!q.near){if(d.th.kind==='order'&&j>0&&!has(stepOf(k,j-1)))toast('Find number '+(found+1)+' first');else{takeStep(stepOf(k,j));sfxAt(a=>a.hit('sine',520+j*90,900+j*90,.4,.3));}}}
  q.near=near;});
 const all=found===5,open=all&&d.th.kind!=='code';d.door.material.color.set(open?0x35ff8a:0xff3b30);d.doorGlow.material.color.set(open?0x35ff8a:0xff3b30);d.door.rotation.y=Math.atan2(x-d.ex,z-d.ez);
 if(d.th.kind==='code'){d.plates.forEach(p=>{const near=feel(p.x,p.z)<.45;if(near&&!p.in){p.v=(p.v+1)%SIGNS.length;dialDraw(p);sfxAt(a=>a.hit('square',300+p.v*80,300+p.v*80,.09,.2));
     if(d.plates.every((q,j)=>q.v===d.code[j])){if(all)takeStep(stepOf(k,5));else toast('Find all five signs first ('+found+'/5)');}}p.in=near;});}
 else{const at=feel(d.ex,d.ez)<1.4;if(at&&all)takeStep(stepOf(k,5));else if(at&&!d.atDoor)toast('Locked: '+found+' of 5');d.atDoor=at;}
 const key=found+'/'+d.k;if(key!==d.shown){d.shown=key;fade(d.info,'#06202c','#0a3544');words(d.info,[['FLOOR '+(k+1)+' OF '+FLOORS+': '+d.th.name.toUpperCase(),320,52,30,'#7dffe0'],
   [d.th.kind==='order'?'Touch lamps 1 to 5 in order':d.th.kind==='valves'?'Open all five valves':'Read five signs, set five plates',320,130,34],['Found '+found+' of 5',320,200,38,'#ffe37a'],[d.th.kind==='code'?'The plates are at the red ring':'Then find the green ring',320,262,28]]);}}
// your place is saved on this device, so a long game can be finished another day
const SAVE='aeroPool';let kept=[];try{kept=JSON.parse(localStorage.getItem(SAVE))||[];}catch(e){}
function keep(list){kept=list;save_(SAVE,list);}
function saveStep(){if(has(11)){if(kept.length)keep([]);return;}
 if(S.inFor>2.5&&!NET.got.length&&kept.length){if(NET.online)NET.resume=kept;else NET.got=kept.slice();if(!S.said){S.said=true;toast('Picking up where you left off');}}
 else if(S.inFor>3&&!S.fresh&&NET.got.length>kept.length)keep(NET.got.slice());}

// ---------- what happens as you play ----------
const S={seed:0,order:[0,1,2,3],code:[0,1,2],ride:null,clock:0,done:0,whale:0,shown:'',bank:0,surf:0,surfT:25};
const step=i=>has(i);
const carried=()=>[0,1,2,3].filter(step).length;
function setSeed(){S.seed=NET.seed;rn=(NET.seed%99991)+5;S.order=[0,1,2,3];for(let i=3;i>0;i--){const j=Math.floor(rand()*(i+1));[S.order[i],S.order[j]]=[S.order[j],S.order[i]];}
 S.code=[0,1,2].map(()=>Math.floor(rand()*SIGNS.length));
 {const s=orderSign;fade(s,'#f4f8f8','#cfdde0');words(s,[['ALL EYES ON ME',384,52,56,'#10161a']]);const c=s.c;S.order.forEach((b,i)=>{const x=140+i*164,y=160;c.lineWidth=10;c.strokeStyle='#10161a';c.beginPath();c.moveTo(x-60,y);c.quadraticCurveTo(x,y-50,x+60,y);c.quadraticCurveTo(x,y+50,x-60,y);c.stroke();c.fillStyle='#'+BALLS[b][1].toString(16).padStart(6,'0');c.beginPath();c.arc(x,y,24,0,7);c.fill();c.fillStyle='#10161a';c.font='bold 30px Game,system-ui';c.fillText(i+1,x,y+54);});s.t.needsUpdate=true;}
 clues.forEach((s,i)=>{fade(s,'#10262e','#06141a');words(s,[[SIGNS[S.code[i]],128,112,140,'#7dffe0'],['PLATE '+(i+1),128,216,40,'#fff']]);});}
function dialDraw(d){fade(d.s,'#eaf6f8','#b8d4da');words(d.s,[[SIGNS[d.v],128,134,150,'#0a3a4a']]);}
let placed=[];// balls set on the pedestals so far
function taskBoard(){const k=[4,0,1,2,3,5,6,7,8,9].map(step).join();if(k===S.shown)return;S.shown=k;const v=[5,6,7,8].filter(step).length,done=b=>b?'✔ ':'◻ ';
 fade(board3,'#06202c','#0a3544');words(board3,[['WAY OUT: 3 LOCKS',320,44,44,'#7dffe0'],[done(step(4))+'West: the eyes ('+carried()+'/4 balls)',320,122,36],[done(v===4)+'East: the pumps ('+v+'/4)',320,184,36],[done(step(9))+'North: three plates',320,246,36],['Then cross the water.',320,330,32,'#ffe37a']]);
 fade(lockSign,'#06202c','#06202c');words(lockSign,[[step(9)?'UNLOCKED':'PLATES 1  2  3',384,80,62,step(9)?'#7dffb0':'#fff']]);}
window.poolReset=function(){S.inFor=0;S.said=false;S.fresh=false;said.clear();S.burst=false;S.ride=null;placed=[];S.done=0;blur.style.display='none';S.shown='';for(const d of dials){d.v=0;d.in=false;dialDraw(d);}S.seed=0;S.surf=0;S.surfT=25;if(S.long){hunt.pos.set(LONG.x,0,LONG.z1-1);hunt.wait=4;}};
for(const d of dials)dialDraw(d);
const open3=()=>step(4)&&[5,6,7,8].every(step)&&step(9);
// where the floor is missing: the deep water, unless you are on the island or the causeway
const wet=(x,z)=>{const r=Math.hypot(x-C.x,z-C.z);return r<R_WATER-.25&&r>ISLE&&!(causeway.position.y>-.25&&Math.abs(x)<1.55&&z>C.z);};
window.poolTop=(x,z)=>S.ride?60:x>190||x>160&&x<180?3.75:x>95?20:zoneOf(x,z)==='hall'&&Math.hypot(x-C.x,z-C.z)<R_WALL-3.7?22:3.75;
function backToStart(){const [x,z]=POOL_START;rig.position.x=x-head.x;rig.position.z=z-head.z;rig.position.y=renderingVR?-drop:0;vel.set(0,0,0);dropHands();hunt.safe=6;}
function sfxAt(list){const a=sounds();if(a)list(a);}
function coins(n,why){STYLE.coins+=n;save_('aeroCoins',STYLE.coins);drawStyle();toast('+'+n+' coins: '+why);}
window.poolStep=function(dt){const on=playing&&level===11;if(!on){leaveDeep();leaveLong();body.visible=false;cam2d.style.display='none';if(S.wasOn){S.wasOn=false;waveSound(0);blur.style.display='none';S.ride=null;}return;}
 if(window.L37&&L37.on){S.wasOn=true;hunt.safe=6;body.visible=false;cam2d.style.display='none';waveSound(.25);L37.step();return;}
 S.wasOn=true;S.clock+=dt;const t=S.clock;if(S.seed!==NET.seed)setSeed();
 const x=rig.position.x+head.x,z=rig.position.z+head.z,zone=S.ride?'hall':zoneOf(x,z),want=zone==='deep'&&DEEP?DEEP.th.look:LOOK[zone]||LOOK.south,k=Math.min(1,dt*1.8),feel=(a,b)=>{const dx=x-a,dz=z-b;return dx*dx+dz*dz;};
 for(const key of ['light','lantern','near','far','expo'])now[key]+=(want[key]-now[key])*k;now.fog.lerp(tmp.set(want.fog),k);
 const flick=zone==='north'&&Math.sin(t*13)*Math.sin(t*3.3)>.82?.35:1,hush_=S.surf>0&&zone==='hall'?.55:1;
 skyLights.forEach(l=>l.intensity=0);hemi.intensity=now.light*flick*hush_;sun.intensity=now.light*.3*flick*hush_;lantern.intensity=now.lantern;
 scene.background.copy(now.fog);scene.fog.color.copy(now.fog);scene.fog.near=now.near;scene.fog.far=now.far;R.toneMappingExposure=now.expo;
 waveSound(hunt.caught>0?0:want.wave*(speaking?.4:1));
 cam2d.style.display=renderingVR?'none':'block';{const s=S.clock|0;camClock.textContent='00:'+String(s/60|0).padStart(2,'0')+':'+String(s%60).padStart(2,'0');}
 if(t>2)think('start','...how did I get into the poolrooms?');
 if(littles.some(l=>l.down))think('little','Where are they going?');
 sprayStep(dt);S.inFor=(S.inFor||0)+dt;saveStep();
 if(feel(5.9,24.9)<.5&&(kept.length||NET.got.length)&&!S.fresh){S.fresh=true;keep([]);say('START OVER','Go back to the menu, wait 15 seconds, come back in',5);}
 // the first time you cross the water, what lives there shows itself
 if(!S.burst&&!S.ride&&open3()&&zone==='hall'&&Math.abs(x)<1.6&&z<-46&&z>C.z){S.burst=true;S.surf=11;S.whale=Math.atan2(-50-C.z,7-C.x);splash(7,-50,1.3);think('burst','WHAT WAS THAT?!');}
 S.shake=Math.max(0,(S.shake||0)-dt);
 // the water
 {const p=deepGeo.attributes.position;for(let i=0;i<p.count;i++){const px=deepBase[i*3],py=deepBase[i*3+1],edge=Math.min(1,(R_WATER+.3-Math.hypot(px,py))/3);
    p.setZ(i,edge*(Math.sin(px*.42+t*1.1)*.08+Math.sin(py*.33-t*.8)*.09+Math.sin((px+py)*.9+t*2.1)*.025));}p.needsUpdate=true;}
 for(const s of mist){s.userData.a+=s.userData.v*dt;s.position.x=C.x+Math.cos(s.userData.a)*s.userData.r;s.position.z=C.z+Math.sin(s.userData.a)*s.userData.r;}
 floats.forEach((f,i)=>{f.position.y=.24+Math.sin(t*1.3+i*1.7)*.05;f.rotation.set(Math.PI/2+Math.sin(t*.9+i)*.07,Math.sin(t*.7+i*2)*.07,t*.08*(i%2?1:-1));});
 if(Math.hypot(x-C.x,z-C.z)<R_WALL+6)swim(Math.min(dt,.05),t,x,z);watchers(Math.min(dt,.05),t,x,z);body.visible=monster.visible&&serpent.visible;
 // the creature circles below, its back breaking the surface now and then
 S.surfT-=dt;if(S.surfT<=0){S.surfT=38+Math.random()*22;S.surf=11;sfxAt(a=>{a.hit('sine',52,31,4.5,.5);a.hit('sine',78,40,3.5,.25,.6);a.hit('noise',0,0,1.4,.12,1.2);});}
 S.surf=Math.max(0,S.surf-dt);S.whale+=dt*.11;const up=S.surf>0?Math.sin(Math.min(1,(11-S.surf)/11)*Math.PI):0,risen=open3()&&!step(10)?.75:up;
 whale.position.set(C.x+Math.cos(S.whale)*13.5,-3.6+risen*3.6+Math.sin(t*.7)*.12,C.z+Math.sin(S.whale)*13.5);whale.rotation.set(Math.sin(t*.5)*.05,-S.whale,0);
 // the causeway rises once every lock is open
 const target=open3()?0:-2.6;causeway.position.y+=Math.max(-dt*.6,Math.min(dt*.6,target-causeway.position.y));
 if(open3()&&!S.told){S.told=true;say('THE WATER MOVES','A path rises from the south side',5);sfxAt(a=>{a.hit('sine',60,120,3,.4);a.hit('noise',0,0,2.5,.2);});}if(!open3())S.told=false;
 // riding a slide
 if(S.ride){const r=S.ride;r.t+=dt;const k2=Math.min(1,r.t/r.slide.dur),at=r.slide.curve.getPointAt(k2*k2*(3-2*k2)*.35+k2*.65);
   rig.position.set(at.x-head.x,at.y-.55+(renderingVR?-drop:0),at.z-head.z);vel.set(0,0,0);hunt.safe=Math.max(hunt.safe,3);dropHands();
   if(!renderingVR){blur.style.display=k2>.12&&k2<.9?'block':'none';rig.position.x+=(Math.random()-.5)*.07;rig.position.y+=(Math.random()-.5)*.07;}
   r.hiss-=dt;if(r.hiss<=0){r.hiss=.18;sfxAt(a=>{a.hit('noise',0,0,.3,.13);a.hit('sine',300+Math.sin(r.t*4)*90,240,.2,.05);});}
   if(k2>=1){const [ox,oz]=r.slide.out;rig.position.set(ox-head.x,renderingVR?-drop:0,oz-head.z);S.ride=null;blur.style.display='none';S.bank=1.5;sfxAt(a=>{a.hit('noise',0,0,.9,.35);a.hit('sine',140,50,.5,.4);});
     if(r.slide.to)say(r.slide.to,'The slide dropped you here',3);if(r.slide===slides[0]){takeStep(10);say('THE DRAIN','Run for the white door',4);hunt.pos.set(83,0,-93.5);hunt.wait=5;hunt.path=null;}}
   taskBoard();return;}
 S.bank-=dt;if(hunt.caught>0){taskBoard();return;}
 // into the deep
 if(wet(x,z)){splash(x,z,.8);say('TOO DEEP','Something pulled you under',3);backToStart();return;}
 // the balls, the pedestals
 balls.forEach((b,i)=>{b.visible=!step(i);b.position.y=.5+Math.sin(t*1.6+i*2)*.09;if(b.visible&&feel(b.position.x,b.position.z)<1.1){takeStep(i);sfxAt(a=>a.hit('sine',520+i*110,900+i*110,.4,.3));}});
 pedestals.forEach((p,i)=>{p.top.visible=step(4)||(step(i)&&!placed.includes(i))?true:false;p.top.position.y=1.06+(placed.includes(i)||step(4)?.22:0);
   const near=feel(p.x,p.z)<.85;if(near&&!p.in&&!step(4)){if(!step(i))toast('The '+BALLS[i][0]+' ball is still somewhere in the gallery');
     else if(carried()<4)toast('Find all four balls first ('+carried()+'/4)');
     else if(!placed.includes(i)){if(S.order[placed.length]===i){placed.push(i);sfxAt(a=>a.hit('triangle',440+placed.length*140,450+placed.length*140,.6,.3));if(placed.length===4){takeStep(4);say('THE EYES CLOSE','One lock is open',3.5);}}
       else{placed=[];say('THEY SAW THAT','Wrong order. Read the eyes',3);sfxAt(a=>a.hit('sawtooth',160,70,1,.3));hunt.pos.set(-49,0,-63);hunt.path=null;}}}p.in=near;});
 // the valves
 valves.forEach((v,i)=>{const done=step(5+i),near=feel(v.x,v.z)<1.6;if(!done&&near){v.turn+=dt;v.g.rotation.z+=dt*2.4;v.sq=(v.sq||0)-dt;if(v.sq<=0){v.sq=.35;sfxAt(a=>{a.hit('square',210+v.turn*60,150,.12,.14);a.hit('noise',0,0,.2,.1);});}
     // turning takes a while, and it is loud
     if(v.turn>4){takeStep(5+i);sfxAt(a=>{a.hit('noise',0,0,1.6,.3);a.hit('sine',120,60,1.2,.3);});}}else if(!done)v.turn=Math.max(0,v.turn-dt*.5);if(done)v.g.rotation.z+=dt*.4;});
 // the plates: each time you step on one, its symbol changes
 dials.forEach((d,i)=>{const near=feel(d.x,d.z)<1;if(near&&!d.in&&!step(9)){d.v=(d.v+1)%SIGNS.length;dialDraw(d);sfxAt(a=>a.hit('square',300+d.v*80,300+d.v*80,.09,.2));
     if(dials.every((q,j)=>q.v===S.code[j])){takeStep(9);say('CLICK','The plates are open',3.5);}}d.in=near;if(step(9)&&d.v!==S.code[i]){d.v=S.code[i];dialDraw(d);}});
 // ducks
 for(const d of ducks){d.g.visible=!d.found;d.g.rotation.y+=dt;if(!d.found&&feel(d.x,d.z)<1.2){d.found=true;coins(60,'secret '+ducks.filter(q=>q.found).length+' of 4');sfxAt(a=>[880,1175,1568].forEach((f,i)=>a.hit('triangle',f,f,.25,.25,i*.1)));}}
 // slides
 if(S.bank<=0)for(const s of slides){if(s.need==='causeway'&&!open3())continue;if(feel(s.at[0],s.at[1])<(s.r||1.5)){S.ride={slide:s,t:0,hiss:0};sfxAt(a=>a.hit('sine',220,660,.5,.3));break;}}
 // out
 if(step(10)&&zone==='drain'&&z<-118.4){descend();return;}
 if(zone==='forest'){hunt.safe=Math.max(hunt.safe,3);for(const f of flies){const [fx,fy,fz,ph]=f.userData;f.position.set(fx+Math.sin(t*.6+ph)*.8,fy+Math.sin(t*1.1+ph*2)*.3,fz+Math.cos(t*.5+ph)*.8);}
   if(!step(11)&&Math.hypot(x-WOOD.x,z+117)<1.6)takeStep(11);}
 if(step(11)||S.done>0){if(!S.done){S.done=4;say('YOU GOT OUT','The Poolrooms let you go',4);coins(200,'escaped the Poolrooms');}else{S.done-=dt;if(S.done<=0){S.done=0;show(true);}}}
 // under the drain: down through the floors
 if(S.ride)return;
 if(has(10)&&!has(11)){if(S.long){if(!boxes.includes(longList[0]))useNav(longNav,longList);if(zone==='long'&&z<LONG.z0+4)goWood();return;}if(DEEP){deepStep(dt,t,x,z);return;}if(S.inFor>3&&zone==='south'&&!S.fresh){descend();return;}}else if((DEEP||S.long)&&!has(11)&&!has(10)&&!kept.length){leaveDeep();leaveLong();backToStart();}
 taskBoard();};
const tmp=new THREE.Color();
NAVS[11]={x:-72,z:-126,w:216,d:204,s:.75,pad:.15,boxes:poolBoxes,start:POOL_START,lairs:[[-49,-63],[49,-63],[-3,-103],[3,-91]]};
// the monster may not walk on the deep water (too low to block its sight, or yours)
const noSwim=[];for(let x=-R_WATER;x<R_WATER;x+=1.5)for(let z=-R_WATER;z<R_WATER;z+=1.5){const r=Math.hypot(x+.75,z+.75);if(r<R_WATER-.6)noSwim.push(new THREE.Box3(V(C.x+x,0,C.z+z),V(C.x+x+1.5,1.05,C.z+z+1.5)));}
NAVS[11].boxes=poolBoxes.concat(noSwim);
window.POOL_DEBUG={deep:()=>DEEP,goDeep,routeLength,DEPTHS,splash,floats,fishMesh,littles,body,face,S,balls,valves,dials,ducks,slides,whale,serpent,causeway};
})();
