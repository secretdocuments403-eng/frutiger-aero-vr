// The five horror chapters, rebuilt big. Each chapter is a chain of areas; an area is a grid of squares.
// Items are shared by everyone in the level (the server keeps the list); the last one is always the way out.
(()=>{
const TAU=Math.PI*2;
const seeded=s=>()=>(s=(s*48271)%2147483647)/2147483647;
const blank=(N,v)=>Array.from({length:N},()=>Array(N).fill(v));

// ---------- floor plans ----------
// a maze with loops and a few open rooms
function maze(N,seed,braid,rooms){const g=blank(N,'#'),r=seeded(seed),stack=[[1,1]];g[1][1]='.';
 while(stack.length){const [i,j]=stack[stack.length-1],near=[[2,0],[-2,0],[0,2],[0,-2]].map(([a,b])=>[i+a,j+b,a/2,b/2]).filter(([a,b])=>a>0&&b>0&&a<N-1&&b<N-1&&g[b][a]==='#');
  if(!near.length){stack.pop();continue;}const [a,b,dx,dy]=near[Math.floor(r()*near.length)];g[j+dy][i+dx]='.';g[b][a]='.';stack.push([a,b]);}
 for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++)if(g[j][i]==='#'&&r()<braid&&((g[j][i-1]!=='#'&&g[j][i+1]!=='#')||(g[j-1][i]!=='#'&&g[j+1][i]!=='#')))g[j][i]='.';
 for(let n=0;n<rooms;n++){const w=3+Math.floor(r()*3),h=3+Math.floor(r()*3),x=1+Math.floor(r()*(N-2-w)),y=1+Math.floor(r()*(N-2-h));for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)g[j][i]='.';}
 return g;}
// a mall: wide walkways and shops with glass window displays, doorways and stock inside
function mall(N,seed){const g=blank(N,'.'),r=seeded(seed),P=7,shops=[],taken=new Set();
 for(let by=0;by+P<N;by+=P)for(let bx=0;bx+P<N;bx+=P){const x0=bx+2,y0=by+2,type=Math.floor(r()*5),skin='ABCDE'[type],kind=r();
  if(bx>=P&&bx<N-2*P&&by>=P&&by<N-2*P&&kind<.2){g[y0+2][x0+2]='p';continue;} // an open square with a fountain
  const doors=[0,1,2,3].sort(()=>r()-.5).slice(0,2+(r()<.4?1:0));
  for(let j=0;j<5;j++)for(let i=0;i<5;i++){if(x0+i>=N-1||y0+j>=N-1)continue;taken.add((x0+i)+','+(y0+j));
   const side=j===0&&i>0&&i<4?0:j===4&&i>0&&i<4?1:i===0&&j>0&&j<4?2:i===4&&j>0&&j<4?3:-1;
   if(i>0&&i<4&&j>0&&j<4)continue;g[y0+j][x0+i]=side>=0&&doors.includes(side)?((side<2?i:j)===2?'.':'W'):skin;}
  if(x0+4<N-1&&y0+4<N-1)shops.push({x0,y0,type,doors});}
 for(let k=0;k<N;k++)g[0][k]=g[N-1][k]=g[k][0]=g[k][N-1]='#';
 // long rows of hoardings, so the walkways are not one open floor
 for(let n=0;n<N*1.2;n++){const x=1+Math.floor(r()*(N-4)),y=1+Math.floor(r()*(N-4)),dx=r()<.5?1:0;for(let k=0;k<3;k++){const xx=x+k*dx,yy=y+k*(1-dx);if(!taken.has(xx+','+yy)&&g[yy][xx]==='.')g[yy][xx]='#';}}
 g.shops=shops;return g;}
// a neighbourhood that wraps round on itself: streets, yards, fences and houses you can walk into
function hood(N,seed){const g=blank(N,'.'),r=seeded(seed),P=10;
 for(let by=0;by<N;by+=P)for(let bx=0;bx<N;bx+=P){const x0=bx+2+Math.floor(r()*2),y0=by+2+Math.floor(r()*2),w=5,h=4+Math.floor(r()*2),skin='ABC'[Math.floor(r()*3)];
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(i===0||j===0||i===w-1||j===h-1)g[y0+j][x0+i]=skin;
  g[y0+(r()<.5?0:h-1)][x0+2]='.';if(r()<.5)g[y0+2][x0+(r()<.5?0:w-1)]='.';
  for(let k=1;k<P-1;k++){if(r()<.45)g[by+1][bx+k]=g[by+1][bx+k]==='.'?'f':g[by+1][bx+k];if(r()<.45&&g[by+k][bx+1]==='.')g[by+k][bx+1]='f';}
  if(r()<.8&&g[by+P-2][bx+P-2]==='.')g[by+P-2][bx+P-2]='t';if(r()<.6&&g[by+P-3][bx+2]==='.')g[by+P-3][bx+2]='o';
  // trees, lamps and junk in the yards and along the road, so there is always something ahead
  for(let k=0;k<3;k++){const x=bx+Math.floor(r()*P),y=by+Math.floor(r()*P);if(g[y][x]==='.'&&g[y][(x+1)%N]==='.'&&g[y][(x+N-1)%N]==='.')g[y][x]=r()<.5?'t':'o';}}
 return g;}
// a floor of the big building: rooms joined by doorways round an aquarium in the middle
function offices(N,seed){const g=blank(N,'.'),r=seeded(seed),P=6;
 for(let k=0;k<N;k++)for(let a=0;a<N;a+=P){g[a][k]='A';g[k][a]='A';}
 for(let y=0;y+P<N;y+=P)for(let x=0;x+P<N;x+=P){
  // every room has a way to the one above it or left of it, so none is ever shut off
  const up=y>0&&(x===0||r()<.5);if(up){g[y][x+2]=g[y][x+3]='.';}else if(x>0){g[y+2][x]=g[y+3][x]='.';}
  if(y>0&&r()<.45)g[y][x+2]=g[y][x+3]='.';if(x>0&&r()<.45)g[y+2][x]=g[y+3][x]='.';
  if(r()<.55)g[y+3][x+3]=r()<.5?'o':'p';}
 const m=(N-1)/2;for(let j=m-4;j<=m+4;j++)for(let i=m-4;i<=m+4;i++)g[j][i]=Math.abs(i-m)<=2&&Math.abs(j-m)<=2?'G':'.';
 return g;}
// an open playground in the snow, with fences, drifts and climbing frames to get round
function playground(N,seed){const g=blank(N,'.'),r=seeded(seed);
 for(let k=0;k<N;k++)g[0][k]=g[N-1][k]=g[k][0]=g[k][N-1]='f';
 for(let n=0;n<70;n++){const x=2+Math.floor(r()*(N-9)),y=2+Math.floor(r()*(N-9)),dx=r()<.5?1:0,len=3+Math.floor(r()*5);for(let k=0;k<len;k++)g[y+k*(1-dx)][x+k*dx]='f';}
 for(let n=0;n<150;n++){const x=2+Math.floor(r()*(N-4)),y=2+Math.floor(r()*(N-4));g[y][x]=r()<.55?'t':'o';}
 return g;}

// ---------- the Poolrooms' floor plans ----------
// every floor square must be reachable: carve a way to any part that got shut off
function connect(g){const N=g.length,side=[[1,0],[-1,0],[0,1],[0,-1]];
 for(;;){let first;for(let j=1;j<N-1&&!first;j++)for(let i=1;i<N-1;i++)if(g[j][i]==='.'){first=[i,j];break;}
  const seen=new Set([first.join()]),q=[first];for(const [i,j] of q)for(const [a,b] of side){const x=i+a,y=j+b;if(g[y][x]==='.'&&!seen.has(x+','+y)){seen.add(x+','+y);q.push([x,y]);}}
  const from=new Map(q.map(c=>[c.join(),null])),w=q.slice();let hit=null;
  for(let k=0;k<w.length&&!hit;k++){const [i,j]=w[k];for(const [a,b] of side){const x=i+a,y=j+b,id=x+','+y;if(x<1||y<1||x>N-2||y>N-2||from.has(id))continue;from.set(id,[i,j]);if(g[y][x]==='.'&&!seen.has(id)){hit=[x,y];break;}w.push([x,y]);}}
  if(!hit)return g;for(let c=hit;c;c=from.get(c.join()))g[c[1]][c[0]]='.';}}
const edge=g=>{const N=g.length;for(let k=0;k<N;k++)g[0][k]=g[N-1][k]=g[k][0]=g[k][N-1]='#';return g;};
// room after room, like the Backrooms: walls on a lattice, some whole, some with a doorway, some missing
function rooms(N,seed){const g=blank(N,'.'),r=seeded(seed),P=6;
 for(let line=P;line<N-1;line+=P)for(const flip of [0,1])for(let s=0;s<N-1;s+=P){const t=r(),door=1+Math.floor(r()*3),wide=r()<.5?1:2;
  for(let k=1;k<P&&s+k<N-1;k++){if(t>=.74||t>=.44&&k>=door&&k<door+wide)continue;const [x,y]=flip?[line,s+k]:[s+k,line];g[y][x]='#';}}
 for(let y=P;y<N-1;y+=P)for(let x=P;x<N-1;x+=P)if(r()<.85)g[y][x]='#';
 for(let n=0;n<N*.7;n++){const x=2+Math.floor(r()*(N-5)),y=2+Math.floor(r()*(N-5)),dx=r()<.5?1:0;g[y][x]=g[y+1-dx][x+dx]='#';}
 return connect(edge(g));}
// a great hall of square pillars, cut up by a few long walls
function pillars(N,seed){const g=blank(N,'.'),r=seeded(seed);
 for(let y=3;y<N-2;y+=3)for(let x=3;x<N-2;x+=3)if(r()<.86)g[y][x]='#';
 for(let n=0;n<N*.6;n++){const x=2+Math.floor(r()*(N-12)),y=2+Math.floor(r()*(N-12)),dx=r()<.5?1:0,len=4+Math.floor(r()*7),gap=1+Math.floor(r()*(len-2));
  for(let k=0;k<len;k++)if(k!==gap)g[y+k*(1-dx)][x+k*dx]='#';}
 return connect(edge(g));}
// one very long straight hall, with side rooms you can glimpse and nothing to do but run
function longHall(N,seed){const g=blank(N,'#'),r=seeded(seed),m=Math.floor(N/2);for(let i=1;i<N-1;i++)g[m][i]='.';
 for(let i=5;i<N-6;i+=6)for(const s of [-1,1])if(r()<.7){const w=1+Math.floor(r()*3),d=1+Math.floor(r()*3);g[m+s][i+1]='.';for(let a=0;a<w;a++)for(let b=2;b<2+d;b++)g[m+s*b][i+a]='.';if(w>1)g[m+s][i]='.';}
 g.plan={start:[6,m],door:[N-3,m],spots:[],lairs:[[1,m],[2,m],[1,m],[2,m]],open:[]};return g;}

// ---------- the chapters ----------
const area=(name,rows,cell,theme,count,extra)=>Object.assign({name,rows,cell,theme,count},extra);
const LEVELS={
 3:{items:'a golden key',found:'keys',areas:[area('The Ground Floor',mall(37,11),3.4,'mall',5),area('The Upper Floor',mall(37,23),3.4,'mall2',5),area('The Parking Garage',maze(33,31,.45,10),3.6,'garage',5)],
  chapter:['Chapter 1: After Closing','You dozed off on the old computer. Now it is night, the mall is shut, and a really tall guy does not want you leaving. The mall goes a long way up and down.','Find 5 keys on each of the 3 floors.'],win:'The doors burst open',unlock:2},
 5:{items:'an artifact',found:'artifacts',areas:[area('The Outer Galleries',maze(29,41,.14,4),3.2,'tomb',2),area('The Scribes\' Halls',maze(31,43,.12,4),3.2,'tomb2',2),area('The Flooded Crypt',maze(31,47,.14,6),3.2,'crypt',2),area('The Golden Vault',maze(33,53,.12,5),3.2,'gold',2),area('The King\'s Heart',maze(35,59,.1,5),3.2,'king',2)],
  chapter:['Chapter 2: The Great Pyramid','That was not the way out. You are inside one enormous pyramid. Ten treasures were taken from the mummy king, and he is mad about it.','Find 2 artifacts in each of the 5 halls. Go deeper.'],win:'You climb out into the moonlight',unlock:3},
 6:{items:'one of your things',found:'things',areas:[area('The Street That Never Ends',hood(50,61),3.6,'night',15,{wrap:true})],
  chapter:['Chapter 3: The Long Sleep','The mummy cursed you to sleep. The street looks like home, but it never ends. Walk far enough and you come round again. Your stuff is all over it.','Find your 15 things.'],win:'You wake up'},
 8:{items:'a battery',found:'batteries',areas:[area('Floor 1: The Lagoon Lobby',offices(37,71),3.6,'aero1',6),area('Floor 2: The Sky Gardens',offices(37,73),3.6,'aero2',6),area('Floor 3: The Bubble Offices',offices(37,79),3.6,'aero3',6)],
  chapter:['Chapter 4: The Sunny Tower','Blue glass, green gardens, fish tanks, bubbles. Too nice. The lift is out of power, and Sunny wants you to stay. Sunny comes closer when you look away.','Find 6 batteries on each floor to run the lift.'],win:'The lift takes you up into the real sky'},
 11:{items:'a bottle of almond water',found:'bottles of almond water',areas:[area('The Yellow Shallows',rooms(37,131),2.4,'pool1',5),area('The Pillar Halls',pillars(37,137),2.4,'pool2',5),area('The Dark Water',maze(31,139,.5,12),2.4,'pool3',5),area('The Long Hallway',longHall(45,149),2.8,'pool4',0,{chase:true})],
  chapter:['Level 37: The Poolrooms','The yellow halls sank. Tiles go on for ever, the water is ankle deep, and the lights never stop humming. Something that drowned down here is still walking.','Find 5 bottles of almond water in each of the 3 halls. Then run.'],win:'You step out of the water into a dry yellow room'},
 12:{items:'a radio part',found:'radio parts',areas:[area('The Red House',maze(31,83,.3,9),2.8,'red',5),area('The Drowned Station',maze(29,89,.5,14),3.6,'station',5),area('The Snow Playground',playground(41,97),3.4,'snow',5)],
  chapter:['Chapter 5: The Red Signal','A red light comes on in the hall. Under the house there is a station on the sea floor, and above it a playground where it is always night. Something tall carries the red light.','Build the radio: 5 parts in each place.'],win:'Someone answers the radio'}};
for(const [id,L] of Object.entries(LEVELS)){L.id=+id;let n=0;L.areas.forEach((a,k)=>{a.k=k;a.first=n;n+=a.count;a.N=a.rows.length;a.W=a.N*a.cell;a.ox=600+k*260;a.oz=-a.W/2;});L.total=n+1;}

// where things go: as far from the start and from each other as the plan allows
const walk=c=>c==='.';
function plan(a){if(a.open)return;if(a.rows.plan){Object.assign(a,a.rows.plan);return;}const {N,rows}=a,near=(i,j)=>[[1,0],[-1,0],[0,1],[0,-1]].map(([x,y])=>a.wrap?[(i+x+N)%N,(j+y+N)%N]:[i+x,j+y]).filter(([x,y])=>x>=0&&y>=0&&x<N&&y<N&&walk(rows[y][x]));
 const from=seeds=>{const d=new Int32Array(N*N).fill(-1),q=seeds.slice();for(const [i,j] of q)d[j*N+i]=0;for(const [i,j] of q)for(const [x,y] of near(i,j))if(d[y*N+x]<0){d[y*N+x]=d[j*N+i]+1;q.push([x,y]);}return{d,q};};
 let start;for(let j=1;j<N&&!start;j++)for(let i=1;i<N;i++)if(walk(rows[j][i])&&near(i,j).length){start=[i,j];break;}
 // keep to the part you can reach
 let reach=from([start]).q;if(reach.length<N*N*.2){for(let j=N-2;j>0;j--)for(let i=1;i<N-1;i++){if(!walk(rows[j][i]))continue;const q=from([[i,j]]).q;if(q.length>reach.length){reach=q;start=[i,j];}}}
 const taken=[start],pick=()=>{const {d}=from(taken);let best=reach[0],far=-1;for(const [i,j] of reach)if(d[j*N+i]>far){far=d[j*N+i];best=[i,j];}taken.push(best);return best;};
 a.start=start;a.door=pick();a.spots=Array.from({length:a.count},pick);a.lairs=Array.from({length:4},pick);a.open=reach;a.dist=from;}
const at=(a,[i,j])=>[a.ox+(i+.5)*a.cell,a.oz+(j+.5)*a.cell];

// ---------- looks ----------
const pics=new Map();
function paint(key,draw,rx=1,ry=1){if(!REAL.ready())key='~'+key;if(!pics.has(key)){const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d'),r=seeded(key.length*97+key.charCodeAt(0));g.scale(2,2);draw(g,r);
 if(draw!==bars&&draw!==glass&&draw!==tank){for(let n=0;n<90;n++){const x=r()*256,y=r()*256,s=8+r()*40,k=g.createRadialGradient(x,y,0,x,y,s);k.addColorStop(0,r()<.6?'rgba(0,0,0,.09)':'rgba(255,255,255,.07)');k.addColorStop(1,'rgba(128,128,128,0)');fill(g,k,x-s,y-s,s*2,s*2);}speck(g,r,5000,.07,.09);}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;pics.set(key,t);}
 const t=pics.get(key).clone();t.repeat.set(rx,ry);t.needsUpdate=true;return t;}
const fill=(g,c,x=0,y=0,w=256,h=256)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
const speck=(g,r,n,light=.14,dark=.2)=>{for(let i=0;i<n;i++)fill(g,r()<.5?'rgba(0,0,0,'+dark*r()+')':'rgba(255,255,255,'+light*r()+')',r()*256,r()*256,1+r()*3,1+r()*3);};
const tiles=(base,line,n=4)=>(g,r)=>{fill(g,base);const s=256/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++){fill(g,'rgba('+(r()<.5?'0,0,0,':'255,255,255,')+r()*.12+')',i*s,j*s,s,s);}g.strokeStyle=line;g.lineWidth=3;for(let i=0;i<=n;i++){g.beginPath();g.moveTo(i*s,0);g.lineTo(i*s,256);g.moveTo(0,i*s);g.lineTo(256,i*s);g.stroke();}speck(g,r,500);REAL.lay(g,'tiles',n/4);};
const shop=(wall,glow,name)=>(g,r)=>{fill(g,wall);speck(g,r,700);fill(g,'#1a1220',18,86,220,150);const k=g.createLinearGradient(0,86,0,236);k.addColorStop(0,glow);k.addColorStop(1,'#120c18');fill(g,k,26,94,204,134);
 for(let i=0;i<5;i++){fill(g,'rgba(10,6,14,.75)',34+i*40,150+r()*30,24,80);g.beginPath();g.arc(46+i*40,140+r()*30,11,0,7);g.fill();}fill(g,'#2b2030',126,94,5,134);
 fill(g,'#fff2c8',30,24,196,44);g.fillStyle='#6a1b3a';g.font='bold 30px Game,system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(name,128,47,184);fill(g,'#00000055',0,244,256,12);REAL.lay(g,'plaster',2);};
// a framed poster: a picture and a few big words
function poster(g,r,x,y,w,h){fill(g,'rgba(0,0,0,.3)',x+5,y+6,w,h);fill(g,'#c9ccd2',x,y,w,h);fill(g,'#6a6d76',x+2,y+2,w-4,h-4);fill(g,'#f6f2e8',x+4,y+4,w-8,h-8);
 const [top,low,word]=[['#ff7ac0','#7a2a68','SALE'],['#5ad0e8','#12507a','NEW!'],['#ffc040','#c0502a','50% OFF'],['#88d060','#1e6a48','OPEN']][Math.floor(r()*4)],ix=x+6,iy=y+6,iw=w-12,ih=h-34;
 const k=g.createLinearGradient(0,iy,0,iy+ih);k.addColorStop(0,top);k.addColorStop(1,low);fill(g,k,ix,iy,iw,ih);
 g.save();g.beginPath();g.rect(ix,iy,iw,ih);g.clip();g.fillStyle='rgba(255,246,200,.95)';g.beginPath();g.arc(ix+iw*.68,iy+ih*.3,9,0,7);g.fill();
 for(const [c,up,dx] of [['rgba(255,255,255,.35)',.62,0],['rgba(0,0,0,.28)',.78,iw*.4]]){g.fillStyle=c;g.beginPath();g.ellipse(ix+dx+iw*.25,iy+ih*(up+.35),iw*.62,ih*.4,0,0,7);g.fill();}g.restore();
 g.fillStyle='#2a2430';g.textAlign='center';g.textBaseline='middle';g.font='bold 15px Game,system-ui';g.fillText(word,x+w/2,y+h-18,w-12);fill(g,'#9a94a4',x+14,y+h-9,w-28,2);
 fill(g,'rgba(255,255,255,.2)',ix,iy,iw*.22,ih);}
const inside=(wall,trim)=>(g,r)=>{fill(g,wall);speck(g,r,900,.06,.08);fill(g,trim,0,64,256,7);fill(g,'#3a2e30',0,236,256,20);fill(g,'#ffffff30',0,236,256,3);
 REAL.lay(g,'plaster',2);for(const x of [34,150])poster(g,r,x,90,72,100);};
const glass=(g,r)=>{g.clearRect(0,0,256,256);fill(g,'rgba(190,225,240,.13)');g.fillStyle='rgba(255,255,255,.16)';g.beginPath();g.moveTo(30,0);g.lineTo(90,0);g.lineTo(20,256);g.lineTo(0,256);g.lineTo(0,110);g.fill();g.beginPath();g.moveTo(150,0);g.lineTo(168,0);g.lineTo(98,256);g.lineTo(80,256);g.fill();
 for(const x of [0,126,250])fill(g,'#b8bcc4',x,0,6,256);fill(g,'#b8bcc4',0,0,256,5);fill(g,'#8a8e98',0,238,256,18);};
const plaster=base=>(g,r)=>{fill(g,base);speck(g,r,2600,.06,.1);fill(g,'#00000030',0,70,256,2);fill(g,'#4a3c40',0,232,256,24);fill(g,'#ffffff40',0,232,256,3);for(let i=0;i<5;i++)fill(g,'rgba(40,20,10,'+r()*.12+')',r()*250,70+r()*40,2,30+r()*120);fill(g,'#00000025',126,0,3,232);REAL.lay(g,'plaster',2);};
const brick=(base,mortar)=>(g,r)=>{if(REAL.ready()){fill(g,base);REAL.lay(g,'stone');return;}fill(g,mortar);for(let j=0;j<8;j++)for(let i=-1;i<4;i++){const x=i*86+(j%2)*43,y=j*32;fill(g,base,x+2,y+2,82,28);fill(g,'rgba('+(r()<.5?'0,0,0,':'255,235,190,')+r()*.2+')',x+2,y+2,82,28);}speck(g,r,1800,.16,.25);};
const glyphs=(base,ink)=>(g,r)=>{brick(base,'#3a2a18')(g,r);g.strokeStyle=ink;g.lineWidth=4;for(let i=0;i<4;i++)for(let j=0;j<3;j++){const x=36+i*62,y=66+j*56,k=Math.floor(r()*4);g.beginPath();
 if(k===0){g.arc(x,y-10,8,0,7);g.moveTo(x,y-2);g.lineTo(x,y+18);g.moveTo(x-11,y+4);g.lineTo(x+11,y+4);}else if(k===1){g.moveTo(x-15,y);g.quadraticCurveTo(x,y-14,x+15,y);g.quadraticCurveTo(x,y+12,x-15,y);g.moveTo(x+4,y);g.arc(x,y,4,0,7);}
 else if(k===2){for(let n=0;n<3;n++){g.moveTo(x-14,y-8+n*9);g.lineTo(x-7,y-13+n*9);g.lineTo(x,y-8+n*9);g.lineTo(x+7,y-13+n*9);g.lineTo(x+14,y-8+n*9);}}else{g.ellipse(x,y,9,16,0,0,7);g.moveTo(x-16,y-6);g.lineTo(x+16,y-6);}g.stroke();}};
const house=(wall,trim)=>Object.assign((g,r)=>{fill(g,wall);for(let y=0;y<256;y+=18)fill(g,'rgba(0,0,0,.22)',0,y,256,3);speck(g,r,500);fill(g,trim,70,66,116,104);fill(g,r()<.5?'#ffd98a':'#141c2c',78,74,100,88);fill(g,trim,125,74,6,88);fill(g,trim,78,115,100,6);fill(g,'#00000066',0,236,256,20);REAL.lay(g,'plaster',2);},{house:[wall,trim]});
const aero=(a,b)=>(g,r)=>{const k=g.createLinearGradient(0,0,0,256);k.addColorStop(0,a);k.addColorStop(1,b);fill(g,k);
 for(let i=0;i<14;i++){const x=r()*256,y=r()*200,s=6+r()*22;g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=2;g.beginPath();g.arc(x,y,s,0,7);g.stroke();g.fillStyle='rgba(255,255,255,.8)';g.beginPath();g.arc(x-s*.35,y-s*.35,s*.18,0,7);g.fill();}
 g.fillStyle='rgba(255,255,255,.22)';g.beginPath();g.moveTo(0,40);g.bezierCurveTo(80,0,160,90,256,30);g.lineTo(256,0);g.lineTo(0,0);g.fill();g.fillStyle='rgba(90,200,70,.85)';g.beginPath();g.moveTo(0,232);g.bezierCurveTo(70,190,150,260,256,212);g.lineTo(256,256);g.lineTo(0,256);g.fill();};
const tank=(g,r)=>{const k=g.createLinearGradient(0,0,0,256);k.addColorStop(0,'#7ff0ff');k.addColorStop(1,'#04507a');fill(g,k);for(let i=0;i<7;i++){const x=r()*230+12,y=r()*200+25,s=9+r()*14,d=r()<.5?-1:1;g.fillStyle=['#ff9a2a','#ffe23a','#ff5fa0','#e8f6ff'][i%4];g.beginPath();g.ellipse(x,y,s,s*.55,0,0,7);g.fill();g.beginPath();g.moveTo(x-d*s*.8,y);g.lineTo(x-d*s*1.7,y-s*.6);g.lineTo(x-d*s*1.7,y+s*.6);g.fill();g.fillStyle='#021018';g.beginPath();g.arc(x+d*s*.55,y-s*.1,2,0,7);g.fill();}
 g.strokeStyle='rgba(20,60,30,.8)';g.lineWidth=6;for(let x=20;x<256;x+=44){g.beginPath();g.moveTo(x,256);g.bezierCurveTo(x-18,220,x+20,190,x+r()*14,150+r()*40);g.stroke();}fill(g,'#0b1c26',0,0,256,12);fill(g,'#0b1c26',0,244,256,12);fill(g,'#0b1c26',0,0,10,256);fill(g,'#0b1c26',246,0,10,256);};
const sea=(g,r)=>{const k=g.createLinearGradient(0,0,0,256);k.addColorStop(0,'#8ff6ff');k.addColorStop(1,'#0a7896');fill(g,'#1a1c14');fill(g,k,14,48,228,164);for(let i=0;i<5;i++){const x=40+r()*170,y=70+r()*110,s=7+r()*12;g.fillStyle='rgba(8,50,70,.75)';g.beginPath();g.ellipse(x,y,s*1.4,s*.6,0,0,7);g.fill();g.beginPath();g.moveTo(x-s,y);g.lineTo(x-s*2.2,y-s*.7);g.lineTo(x-s*2.2,y+s*.7);g.fill();}
 for(const x of [14,128,242]){fill(g,'#20261c',x-7,40,14,180);for(let y=56;y<210;y+=30){g.fillStyle='#0c100a';g.beginPath();g.arc(x,y,4,0,7);g.fill();}}fill(g,'#20261c',0,40,256,12);fill(g,'#20261c',0,208,256,14);speck(g,r,900,.08,.35);};
const rust=(g,r)=>{fill(g,'#2a2c22');speck(g,r,3500,.1,.4);for(let i=0;i<40;i++)fill(g,'rgba(120,70,20,'+r()*.35+')',r()*256,r()*200,3+r()*9,20+r()*60);fill(g,'#161810',0,30,256,14);fill(g,'#161810',0,214,256,14);for(let x=12;x<256;x+=32){g.fillStyle='#6a6450';g.beginPath();g.arc(x,37,3,0,7);g.arc(x,221,3,0,7);g.fill();}REAL.lay(g,'metal');};
const paper=(g,r)=>{fill(g,'#8a5a56');for(let x=0;x<256;x+=32)fill(g,'rgba(40,0,0,.25)',x,0,10,256);speck(g,r,2500,.08,.25);fill(g,'#3a1c1a',0,200,256,56);fill(g,'#5a2c28',0,196,256,8);for(let i=0;i<5;i++)fill(g,'rgba(20,0,0,'+r()*.3+')',r()*240,r()*190,3,10+r()*50);REAL.lay(g,'plaster',2);};
const concrete=(g,r)=>{fill(g,'#7d7f84');speck(g,r,4000,.15,.3);for(let i=0;i<8;i++)fill(g,'rgba(20,20,25,'+r()*.25+')',r()*256,r()*180,2,20+r()*80);fill(g,'#d9b11e',0,176,256,26);for(let x=-30;x<260;x+=40){g.fillStyle='#1a1a1a';g.beginPath();g.moveTo(x,202);g.lineTo(x+20,202);g.lineTo(x+46,176);g.lineTo(x+26,176);g.fill();}REAL.lay(g,'concrete');};
const planks=(g,r)=>{if(REAL.ready()){fill(g,'#76502f');g.save();g.translate(256,0);g.rotate(Math.PI/2);REAL.lay(g,'wood');g.restore();return;}fill(g,'#5a3a22');for(let x=0;x<256;x+=32){fill(g,'rgba('+(r()<.5?'0,0,0,':'255,220,170,')+r()*.18+')',x,0,30,256);fill(g,'#2a180c',x+30,0,2,256);}speck(g,r,900);};
const snowy=(g,r)=>{fill(g,'#dfe6ef');speck(g,r,3000,.5,.12);for(let i=0;i<30;i++){g.fillStyle='rgba(120,140,170,.22)';g.beginPath();g.ellipse(r()*256,r()*256,6+r()*12,4+r()*6,r()*3,0,7);g.fill();}REAL.lay(g,'plaster',2);};
const grass=(g,r)=>{fill(g,'#1d2a1c');speck(g,r,5000,.08,.35);REAL.lay(g,'grass',2);};
const bars=(g,r)=>{g.clearRect(0,0,256,256);for(let x=10;x<256;x+=36)fill(g,'#6a4a2c',x,40,16,216);fill(g,'#54381f',0,86,256,14);fill(g,'#54381f',0,190,256,14);};
// small square tiles, grubby where the water has stood, with one coloured row
const pooltile=(base,grout,accent)=>(g,r)=>{fill(g,grout);for(let i=0;i<8;i++)for(let j=0;j<8;j++){const x=i*32+1,y=j*32+1;fill(g,accent&&j===5?accent:base,x,y,30,30);
  fill(g,'rgba('+(r()<.5?'0,0,0,':'255,255,255,')+r()*.11+')',x,y,30,30);fill(g,'rgba(255,255,255,.28)',x+2,y+2,26,2);if(r()<.012)fill(g,grout,x,y,30,30);}
 const k=g.createLinearGradient(0,190,0,256);k.addColorStop(0,'rgba(60,80,40,0)');k.addColorStop(1,'rgba(50,70,35,.42)');fill(g,k,0,190,256,66);fill(g,'rgba(40,60,30,.45)',0,243,256,3);REAL.lay(g,'tiles',2);};
const dropCeil=base=>(g,r)=>{fill(g,base);speck(g,r,2600,.08,.14);g.strokeStyle='rgba(60,55,35,.55)';g.lineWidth=4;for(let i=0;i<=2;i++){g.beginPath();g.moveTo(i*128,0);g.lineTo(i*128,256);g.moveTo(0,i*128);g.lineTo(256,i*128);g.stroke();}REAL.lay(g,'plaster',2);};
const pool=(o)=>Object.assign({panel:true,arch:true,ripple:true,decor:[]},o);
const T={
 pool1:pool({H:3.4,lamp:7.2,amb:.4,power:1.55,gloss:.75,lc:0xfff0c0,fog:[0x6a6238,7,46],water:0x8fd8c0,floor:['p0',pooltile('#c3ccae','#6c7658')],ceil:['p1',dropCeil('#c9c096')],walls:{'#':['p2',pooltile('#dbcf92','#857a48','#b59f3e')]}}),
 pool2:pool({H:4.4,lamp:7.2,amb:.4,power:1.55,gloss:.9,lc:0xe4fff4,fog:[0x4f7a74,8,50],water:0x62e0d4,floor:['p3',pooltile('#9fd0c8','#4c7a76')],ceil:['p4',dropCeil('#cfdcd6')],walls:{'#':['p5',pooltile('#d6e6e0','#779590','#3f9aa0')]}}),
 pool3:pool({H:3,lamp:12,amb:.13,power:2.1,gloss:.6,lc:0x8ff0e0,fog:[0x03100f,3,28],water:0x2aa098,floor:['p6',pooltile('#3c6562','#1b3230')],ceil:['p7',dropCeil('#2c4240')],walls:{'#':['p8',pooltile('#5f8480','#213a38','#2c6a68')]}}),
 pool4:pool({H:3.2,lamp:8.4,amb:.2,power:2.1,gloss:.7,lc:0xffe8a0,fog:[0x171303,5,40],water:0xc8b860,floor:['p9',pooltile('#a89c62','#564c24')],ceil:['p10',dropCeil('#aca074')],walls:{'#':['p11',pooltile('#c9b466','#66572a','#8a7422')]}}),
 mall:{H:6,lamp:8,amb:.34,power:2.3,lc:0xfff0e4,gloss:.7,fog:[0x17101a,9,72],floor:['t1',tiles('#b8aca6','#837872',4)],ceil:['t2',tiles('#77727a','#4a464e',4)],
  walls:{'#':['m0',plaster('#b9a7a8')],A:['ma',inside('#4a3a6a','#ff4fb0')],B:['mb',inside('#3a6a68','#7affd0')],C:['mc',inside('#d0b060','#e05030')],D:['md',inside('#b88a92','#ffffff')],E:['me',inside('#56687e','#40d0ff')],W:['gl',glass,0,{transparent:true,depthWrite:false}]},decor:['couch','bench','bin','lamp','bush']},
 mall2:{H:6,lamp:10,amb:.28,power:2.2,lc:0xe4ecff,gloss:.6,fog:[0x0e0f1c,8,62],floor:['t3',tiles('#8d909c','#5c606c',4)],ceil:['t2',tiles('#77727a','#4a464e',4)],
  walls:{'#':['m4',plaster('#969aac')],A:['na',inside('#a86a40','#ffd060')],B:['nb',inside('#6a5a8a','#c8b0ff')],C:['nc',inside('#8a3a40','#ffffff')],D:['nd',inside('#607868','#e0f0c0')],E:['ne',inside('#705840','#e8c890')],W:['gl',glass,0,{transparent:true,depthWrite:false}]},decor:['armchair','bench','crates','lamp','bin']},
 garage:{H:3.6,lamp:12,amb:.2,power:2.3,gloss:.25,lc:0xfff0c0,fog:[0x07070a,5,44],floor:['t4',tiles('#46484e','#2a2c30',2)],ceil:['t5',concrete],walls:{'#':['g0',concrete]},decor:['car1','car2','car3','barrel','dumpster','barrels']},
 tomb:{H:4,lamp:11,amb:.3,power:2.4,lc:0xffc080,fire:true,fog:[0x120a04,5,40],floor:['s0',brick('#8a7050','#3a2c1c')],ceil:['s1',brick('#6a5438','#2a1e10')],walls:{'#':['s2',glyphs('#b08a58','#2c1a08')]},decor:['skull','ribcage','candles','barrel']},
 tomb2:{H:4.4,lamp:12,amb:.26,power:2.4,lc:0xffcc90,fire:true,fog:[0x100804,5,40],floor:['s0',brick('#8a7050','#3a2c1c')],ceil:['s1',brick('#6a5438','#2a1e10')],walls:{'#':['s3',glyphs('#9a6a48','#f0c860')]},decor:['column','candles','chest','skull']},
 crypt:{H:3.8,lamp:13,amb:.24,power:2.2,lc:0x60e0c0,water:0x1a6a5a,fog:[0x03100e,4,36],floor:['s4',brick('#4a6458','#1c2c28')],ceil:['s5',brick('#38483c','#14201a')],walls:{'#':['s6',glyphs('#5a7c6a','#0c2018')]},decor:['coffin','ribcage','skull','column']},
 gold:{H:5,lamp:10,amb:.36,power:2,lc:0xffd860,fire:true,fog:[0x1a1004,7,50],floor:['s7',tiles('#b08a2c','#5a4210',4)],ceil:['s8',brick('#5a3a18','#241606')],walls:{'#':['s9',glyphs('#d0a840','#4a2c04')]},decor:['chest','pillar','column','candles']},
 king:{H:6,lamp:12,amb:.24,power:2.6,lc:0xff7a50,fire:true,fog:[0x140402,6,44],floor:['s10',tiles('#4a2420','#1a0808',4)],ceil:['s11',brick('#2a1410','#0c0404')],walls:{'#':['s12',glyphs('#8a4438','#f4d070')]},decor:['coffin','pillar','candles','skull','chest']},
 night:{H:5,open:true,lamp:18,amb:.2,power:2.6,lc:0xffd890,fog:[0x0b0e1e,6,52],floor:['h0',grass],walls:{'#':['h1',house('#6a5a7a','#d8d0e0')],A:['h2',house('#b06a7a','#f0e0d8')],B:['h3',house('#5a8a8a','#e0f0ec')],C:['h4',house('#a89058','#f4ecd0')],f:['h5',bars,2.2]},decor:['bench','bin','hydrant','bush','streetlight','couch','armchair','lamp','car1','car2'],trees:['pine','pine2','deadtree']},
 aero1:{H:6,lamp:9,amb:.52,power:1.5,gloss:.8,lc:0xd8fbff,fog:[0x9fdcf4,14,85],floor:['a0',tiles('#8fdcee','#e8ffff',4)],ceil:['a1',tiles('#e8fbff','#9fd8f0',2)],walls:{A:['a2',aero('#38b8f0','#d8f8ff')],G:['a3',tank]},decor:['bush','couch','bench','bush'],bubbles:true},
 aero2:{H:6,lamp:9,amb:.48,power:1.5,gloss:.6,lc:0xf0ffd8,fog:[0xbfeccb,14,80],floor:['a4',tiles('#79c95c','#d8ffc8',4)],ceil:['a5',tiles('#f0fff0','#a8e0b0',2)],walls:{A:['a6',aero('#58d8b0','#f0fff0')],G:['a3',tank]},decor:['bush','pine2','bush','bench'],bubbles:true},
 aero3:{H:6,lamp:9,amb:.44,power:1.6,gloss:.8,lc:0xe8e0ff,fog:[0xbcc4f4,12,72],floor:['a7',tiles('#9aa8ee','#f0f0ff',4)],ceil:['a8',tiles('#f4f0ff','#b8b0e8',2)],walls:{A:['a9',aero('#8a80f0','#f4e8ff')],G:['a3',tank]},decor:['armchair','lamp','bush','couch'],bubbles:true},
 red:{H:3.2,lamp:11,amb:.11,power:2.3,gloss:.18,lc:0xff3020,fog:[0x0c0001,3,30],floor:['r0',planks],ceil:['r1',(g,r)=>{fill(g,'#8a6260');speck(g,r,2000,.1,.2);}],walls:{'#':['r2',paper]},decor:['armchair','lamp','candles','couch','crates']},
 station:{H:5,lamp:14,amb:.14,power:2,gloss:.45,lc:0x50e8e0,fog:[0x02141a,5,42],floor:['w0',rust],ceil:['w1',rust],walls:{'#':['w2',rust],W:['w3',sea]},decor:['barrel','crates','barrels'],pipes:true},
 snow:{H:4,open:true,sky:'orange',lamp:22,amb:.34,power:1.9,lc:0xffa050,fog:[0x2a0d04,8,60],floor:['n0',snowy],walls:{f:['n1',bars,2]},decor:['bench','streetlight'],trees:['pine','pine2','deadtree'],play:true,snowfall:true}};

// ---------- building an area ----------
// the light is worked out per pixel: lamps on a grid, soft shade where walls meet, and your own small lantern
function light(m,th,a,occ){m.onBeforeCompile=s=>{Object.assign(s.uniforms,{occMap:{value:occ},gloss:{value:th.gloss||0},aBox:{value:new THREE.Vector4(a.ox,a.oz,a.W,a.W)},lampC:{value:new THREE.Color(th.lc)},lp:{value:new THREE.Vector4(th.lamp,th.H,th.amb,th.power)},flick:FLICK});
  s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvec4 wp=vec4(transformed,1.0);\n#ifdef USE_INSTANCING\nwp=instanceMatrix*wp;\n#endif\nvW=(modelMatrix*wp).xyz;');
  s.fragmentShader='varying vec3 vW;uniform sampler2D occMap;uniform vec4 aBox;uniform vec3 lampC;uniform vec4 lp;uniform float flick;uniform float gloss;\n'+s.fragmentShader.replace('#include <tonemapping_fragment>',`
  { float o=texture2D(occMap,fract((vW.xz-aBox.xy)/aBox.zw)).r;
    vec2 q=mod(vW.xz-aBox.xy,lp.x)-lp.x*0.5;
    float d=length(vec3(q.x,(lp.y*0.92-vW.y)*0.7,q.y));
    float near=length(vW-cameraPosition);
    vec3 l=vec3(lp.z)+lampC*lp.w*flick/(1.0+0.12*d*d)+vec3(0.55,0.5,0.45)/(1.0+0.2*near*near);
    float ao=(vW.y<0.05||vW.y>lp.y-0.05)?1.0-0.55*smoothstep(0.05,0.6,o):mix(0.5,1.0,smoothstep(0.0,0.9,vW.y));
    vec3 hdr=gl_FragColor.rgb*l*ao*0.85; if(gloss>0.0&&vW.y<0.12){vec3 e=normalize(vW-cameraPosition);vec3 rf=vec3(e.x,-e.y,e.z);float up=(lp.y-vW.y)/max(rf.y,0.05);vec2 hit=vW.xz+rf.xz*up;vec2 qq=mod(hit-aBox.xy,lp.x)-lp.x*0.5;float fres=0.25+0.75*pow(1.0-max(rf.y,0.0),3.0);hdr+=lampC*flick*gloss*fres*(1.6*exp(-dot(qq,qq)*2.2)+0.08);} gl_FragColor.rgb=clamp((hdr*(2.51*hdr+0.03))/(hdr*(2.43*hdr+0.59)+0.14),0.0,1.0); }
  #include <tonemapping_fragment>`);};return m;}
const FLICK={value:1};
let parts=null,partsAsked=false;const waiting=[];
function props(fn){if(parts)return fn();waiting.push(fn);if(partsAsked)return;partsAsked=true;loader.load('models/props.glb',g=>{parts={};g.scene.children.forEach(o=>parts[o.name]=o);waiting.splice(0).forEach(f=>f());},undefined,e=>{partsAsked=false;console.error('Props failed to load',e);});}
const DECOR={car1:1.5,car2:1.6,car3:1.5,couch:1.2,armchair:1.2,bench:.96,bin:1.05,lamp:2.2,bush:1.1,crates:1.6,barrel:1.3,barrels:1.4,dumpster:1.35,hydrant:.85,streetlight:5,pine:8,pine2:6,deadtree:5,column:3.4,pillar:4,skull:.45,ribcage:.6,candles:.9,chest:1,coffin:.9};
// real window frames, shutters, sills, eaves and roofs on the houses, over the painted walls
const roofShape=(()=>{const g=new THREE.ConeGeometry(Math.SQRT1_2,1,4,1,true).toNonIndexed();g.rotateY(Math.PI/4);g.computeVertexNormals();const n=g.attributes.normal,c=new Float32Array(n.count*3);
 for(let i=0;i<n.count;i++){const s=Math.abs(n.getX(i))>Math.abs(n.getZ(i))?(n.getX(i)>0?1:.62):(n.getZ(i)>0?.84:.72);c.set([s,s,s],i*3);}g.setAttribute('color',new THREE.BufferAttribute(c,3));return g;})();
const picket=(()=>{const g=new THREE.BoxGeometry(1,1,1),p=g.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>0){p.setX(i,p.getX(i)*.12);p.setZ(i,p.getZ(i)*.6);}
 const flat=g.toNonIndexed(),q=flat.attributes.position,c=new Float32Array(q.count*3);flat.computeVertexNormals();const n=flat.attributes.normal;
 for(let i=0;i<q.count;i++){const s=Math.abs(n.getX(i))>.5?.66:.95;c.set([s,s,s],i*3);}flat.setAttribute('color',new THREE.BufferAttribute(c,3));return flat;})(); // the pointed top of a picket
function patches(geo,m,list){const CH=36,by=new Map(),col=new THREE.Color();
 for(const [mm,c] of list){const x=mm.elements[12],z=mm.elements[14],k=Math.floor(x/CH)+','+Math.floor(z/CH);if(!by.has(k))by.set(k,{x:(Math.floor(x/CH)+.5)*CH,z:(Math.floor(z/CH)+.5)*CH,list:[]});by.get(k).list.push([mm,c]);}
 return[...by.values()].map(q=>{const g=new THREE.BufferGeometry();g.index=geo.index;for(const [n,at_] of Object.entries(geo.attributes))g.setAttribute(n,at_);g.boundingSphere=new THREE.Sphere(V(q.x,3,q.z),CH*.75+5);
  const o=new THREE.InstancedMesh(g,m,q.list.length);q.list.forEach(([mm,c],n)=>{o.setMatrixAt(n,mm);o.setColorAt(n,col.set(c));});o.userData.mid=g.boundingSphere.center;return o;});}
function fenceRails(faces,th,a,occ){const parts=[],tips=[],d=new THREE.Object3D(),spin=new THREE.Object3D(),wood=['#76685a','#665648','#7e705e','#5a4c40'];
 for(const [ax,az,bx,bz,h] of faces){const L=Math.hypot(bx-ax,bz-az),nx=-(bz-az)/L,nz=(bx-ax)/L;spin.position.set((ax+bx)/2,0,(az+bz)/2);spin.rotation.set(0,Math.atan2(nx,nz),0);spin.updateMatrixWorld(true);
  const put=(list,c,x,y,z,w,t,dp)=>{d.position.set(x,y,z);d.scale.set(w,t,dp);d.updateMatrix();list.push([new THREE.Matrix4().multiplyMatrices(spin.matrixWorld,d.matrix),c]);};
  const n=Math.max(2,Math.round(L/.5)),step=L/n,top=h*.84-.12;
  for(let i=0;i<n;i++){const x=-L/2+(i+.5)*step,c=wood[(i*5+Math.round(ax+az))&3];put(parts,c,x,top/2,0,step*.48,top,.05);put(tips,c,x,top+.09,0,step*.48,.18,.05);}
  for(const y of [h*.22,h*.6])put(parts,'#4a3c30',0,y,-.06,L,.14,.07);
  put(parts,'#4a3c30',-L/2,h*.44,-.03,.16,h*.88,.16);}
 const look=()=>{const m=light(new THREE.MeshBasicMaterial({vertexColors:true}),th,a,occ);m.userData.real=['grainUp',1.1];return m;},m=look();
 return patches(shadedBox,m,parts).concat(patches(picket,m,tips));}
function houseTrim(faces,roofs,C,th,a,occ){const parts=[],d=new THREE.Object3D(),spin=new THREE.Object3D();
 for(const [ax,az,bx,bz,h,[wall,trim]] of faces){const L=Math.hypot(bx-ax,bz-az),nx=-(bz-az)/L,nz=(bx-ax)/L;spin.position.set((ax+bx)/2,0,(az+bz)/2);spin.rotation.set(0,Math.atan2(nx,nz),0);spin.updateMatrixWorld(true);
  const add=(c,x,y,z,w,t,dp)=>{d.position.set(x,y,z);d.scale.set(w,t,dp);d.updateMatrix();parts.push([new THREE.Matrix4().multiplyMatrices(spin.matrixWorld,d.matrix),c]);};
  const ww=L*116/256,wh=h*104/256,cy=h*(1-118/256),dark='#3a2c2a';
  for(const s of [-1,1]){add(trim,0,cy+s*wh/2,.05,ww+.14,.1,.12);add(trim,s*ww/2,cy,.05,.1,wh,.12);
   add(wall,s*(ww/2+ww*.19),cy,.035,ww*.3,wh+.04,.05);for(let n=-1.5;n<=1.5;n++)add(dark,s*(ww/2+ww*.19),cy+n*wh*.22,.065,ww*.26,.035,.02);}
  add(trim,0,cy,.035,.05,wh,.06);add(trim,0,cy,.035,ww,.05,.06);
  add(trim,0,cy-wh/2-.1,.1,ww+.34,.08,.24);add(trim,0,cy+wh/2+.12,.07,ww+.26,.09,.16);
  add(dark,0,h-.09,.2,L+.04,.18,.46);add('#8a8c94',0,h-.2,.42,L+.02,.07,.08);add('#4c4440',0,.17,.03,L,.34,.08);}
 const tiles=['#7a4038','#4e4a56','#6a5444'],tops=roofs.map(([x,h,z],n)=>{d.position.set(x,h+.7,z);d.rotation.set(0,0,0);d.scale.set(C*1.1,1.4,C*1.1);d.updateMatrix();return[d.matrix.clone(),tiles[(n*7)%3]];});
 return patches(shadedBox,light(new THREE.MeshBasicMaterial({vertexColors:true}),th,a,occ),parts).concat(patches(roofShape,light(new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}),th,a,occ),tops));}
function build(L,a){plan(a);if(a.g)return a;const th=T[a.theme],{N,cell:C,rows,ox,oz,W}=a,H=th.H,g=new THREE.Group(),r=seeded(L.id*100+a.k+7);a.g=g;g.visible=false;scene.add(g);
 const boxes3=[new THREE.Box3(V(ox-4,-2,oz-4),V(ox+W+4,0,oz+W+4))];a.boxes=boxes3;
 const solidCell=c=>!walk(c)&&c!=='o'&&c!=='p'&&c!=='t';
 const wallChar=c=>th.walls[c]?c:th.walls['#']?'#':Object.keys(th.walls)[0];
 // walls, joined into rows so there are few blocks to bump into
 for(let j=0;j<N;j++)for(let i=0;i<N;){if(!solidCell(rows[j][i])){i++;continue;}let k=i,h=th.walls[wallChar(rows[j][i])][2]||H;while(k<N&&solidCell(rows[j][k])&&(th.walls[wallChar(rows[j][k])][2]||H)===h)k++;
  boxes3.push(new THREE.Box3(V(ox+i*C,0,oz+j*C),V(ox+k*C,h,oz+(j+1)*C)));i=k;}
 // the shade map
 const oc=document.createElement('canvas'),P=Math.min(5,1024/W);oc.width=oc.height=Math.round(W*P);const o=oc.getContext('2d');o.fillStyle='#000';o.fillRect(0,0,oc.width,oc.height);o.fillStyle='rgba(255,255,255,.22)';
 const occ=new THREE.CanvasTexture(oc);occ.flipY=false;occ.generateMipmaps=false;occ.minFilter=THREE.LinearFilter;
 const mats={},mat=(key,draw,rx,ry,extra)=>light(new THREE.MeshBasicMaterial(Object.assign({map:paint(key,draw,rx,ry),side:THREE.DoubleSide},extra)),th,a,occ);
 // wall faces: only the sides you can see
 const faces={},houses=[],roofs=[],fences=[];const open=(i,j)=>a.wrap?!solidCell(rows[(j+N)%N][(i+N)%N]):i>=0&&j>=0&&i<N&&j<N&&!solidCell(rows[j][i]);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const c=rows[j][i];if(!solidCell(c))continue;let key=wallChar(c);
  // some walls of the station are windows onto the sea
  if(a.theme==='station'&&(i*7+j*3)%4===0)key='W';
  const h=th.walls[key][2]||H,f=faces[key]||(faces[key]={pos:[],uv:[],h}),x=ox+i*C,z=oz+j*C;
  const look=th.walls[key][1].house;if(look&&[[1,0],[-1,0],[0,1],[0,-1]].some(([p,q])=>open(i+p,j+q)))roofs.push([x+C/2,h,z+C/2]);
  const quad=(ax,az,bx,bz)=>{if(th.walls[key][1]===bars){fences.push([ax,az,bx,bz,h]);return;}if(look)houses.push([ax,az,bx,bz,h,look]);for(const [px,py,pz,u,v] of [[ax,0,az,0,0],[bx,0,bz,1,0],[bx,h,bz,1,1],[ax,0,az,0,0],[bx,h,bz,1,1],[ax,h,az,0,1]]){f.pos.push(px,py,pz);f.uv.push(u,v);}};
  if(key!=='G'){if(open(i-1,j))quad(x,z,x,z+C);if(open(i+1,j))quad(x+C,z+C,x+C,z);if(open(i,j-1))quad(x+C,z,x,z);if(open(i,j+1))quad(x,z+C,x+C,z+C);}
  for(const k of [1.2,.8,.5,.25])o.fillRect((i*C-k)*P,(j*C-k)*P,(C+k*2)*P,(C+k*2)*P);}
 const fixed=[];
 for(const [key,f] of Object.entries(faces)){const [name,draw,h]=th.walls[key];if(!f.pos.length)continue;const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(f.pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(f.uv,2));
  const w=new THREE.Mesh(geo,mat(name,draw,1,1,draw===bars?{transparent:false,alphaTest:.5}:Object.assign({},th.walls[key][3])));g.add(w);fixed.push(w);}
 if(houses.length)for(const m of houseTrim(houses,roofs,C,th,a,occ)){g.add(m);fixed.push(m);}
 if(fences.length)for(const m of fenceRails(fences,th,a,occ)){g.add(m);fixed.push(m);}
 const flat=(m,y,w=W)=>{const p=new THREE.Mesh(new THREE.PlaneGeometry(w,w),m);p.rotation.x=-Math.PI/2;p.position.set(ox+W/2,y,oz+W/2);g.add(p);return p;};
 if(th.arch)arches(a,th,occ,g,solidCell);
 const big=a.wrap?W*2:W;if(th.open||L.id===5){g.add(terrain(L,a,th,occ,mat(th.floor[0],th.floor[1],1,1)));}else flat(mat(th.floor[0],th.floor[1],big/3.2,big/3.2),0,big);
 if(th.ceil)flat(mat(th.ceil[0],th.ceil[1],W/3.2,W/3.2),H);
 if(th.water){const map=th.ripple?causticTex():null;if(map)map.repeat.set(W/3.6,W/3.6);const w=flat(new THREE.MeshBasicMaterial({color:th.water,map,transparent:true,opacity:map?.5:.45,depthWrite:false}),.14);a.water=w;
  if(map){const under=causticTex();under.repeat.set(W/2.7,W/2.7);flat(new THREE.MeshBasicMaterial({color:th.water,map:under,transparent:true,opacity:.16,depthWrite:false,blending:THREE.AdditiveBlending}),.03);a.ripple=[map,under];}}
 // lamps and their glow
 const spots=[];for(let x=th.lamp/2;x<W;x+=th.lamp)for(let z=th.lamp/2;z<W;z+=th.lamp){const c=rows[Math.floor(z/C)][Math.floor(x/C)];if(!solidCell(c))spots.push([ox+x,oz+z]);}
 if(!th.open&&spots.length){const m=new THREE.InstancedMesh(new THREE.BoxGeometry(th.panel?1.2:th.fire?.3:1.3,th.panel?.06:.12,th.panel?1.2:th.fire?.3:1.3),new THREE.MeshBasicMaterial({color:th.lc,toneMapped:false}),spots.length),d=new THREE.Object3D();
  spots.forEach(([x,z],i)=>{d.position.set(x,th.fire?H*.8:H-.08,z);d.updateMatrix();m.setMatrixAt(i,d.matrix);});m.frustumCulled=false;g.add(m);}
 for(const [x,z] of spots.filter((s,i)=>spots.length<90||i%2===0))bloomAt(g,x,th.fire?H*.82:th.open?4.6:H-.4,z,th.open?3:2.6,th.lc,th.panel?.3:.5);
 if(rows.shops)stores(a,th,occ,g,boxes3);
 aquarium(a,th,occ,g);
 // things standing about
 const things=[];const thing=(name,x,z,h,ry,solid)=>{things.push({name,x,z,h,ry});if(solid){const s=PROPS[name],k=h/s[1],w=Math.min(C*.45,Math.max(s[0],s[2])*k/2*.8);boxes3.push(new THREE.Box3(V(x-w,0,z-w),V(x+w,Math.min(h,2.4),z+w)));}};
 const keep=new Set([a.start,a.door,...a.spots].map(p=>p.join()));
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const c=rows[j][i],x=ox+(i+.5)*C,z=oz+(j+.5)*C;if(keep.has(i+','+j))continue;
  if(c==='o'){const n=th.decor[Math.floor(r()*th.decor.length)];thing(n,x,z,DECOR[n],r()*TAU,true);}
  if(c==='t'){const n=th.trees[Math.floor(r()*th.trees.length)];thing(n,x,z,DECOR[n],r()*TAU,false);boxes3.push(new THREE.Box3(V(x-.5,0,z-.5),V(x+.5,2.4,z+.5)));}
  if(c==='p'){const pot=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.3,.7,24),new THREE.MeshBasicMaterial({color:0xe8f4ff}));pot.position.set(x,.35,z);g.add(pot);const water=new THREE.Mesh(new THREE.CircleGeometry(1,24),new THREE.MeshBasicMaterial({color:0x35c8f0}));water.rotation.x=-Math.PI/2;water.position.set(x,.72,z);g.add(water);
   const ball=new THREE.Mesh(new THREE.SphereGeometry(.55,24,18),new THREE.MeshPhongMaterial({color:0x6adcff,specular:0xffffff,shininess:160,transparent:true,opacity:.7,emissive:0x0a3850}));ball.position.set(x,1.7,z);g.add(ball);boxes3.push(new THREE.Box3(V(x-1,0,z-1),V(x+1,2.4,z+1)));}
  // small things against the walls
  if(c==='.'&&th.decor.length&&r()<(a.theme==='snow'?.008:.05)){const side=[[1,0],[-1,0],[0,1],[0,-1]].filter(([dx,dz])=>rows[j+dz]&&rows[j+dz][i+dx]&&solidCell(rows[j+dz][i+dx]));if(side.length!==1)continue;const [dx,dz]=side[0],n=th.decor[Math.floor(r()*th.decor.length)];if(/car|dumpster|street/.test(n)&&C<3.5)continue;thing(n,x+dx*C*.32,z+dz*C*.32,DECOR[n],Math.atan2(-dx,-dz),false);}}
 const loose=clutter(L,a,th,occ,r);g.add(loose);a.broken=breakables(L,a,th,occ,r);g.add(a.broken.m);
 props(()=>{const by=new Map();const packs=new Map(),CH=30,far=a.far=[];
 for(const o of fixed)if(o.isInstancedMesh&&o.userData.mid)far.push([o,null]);
 for(const t of things){const src=parts[t.name];if(!src)continue;const o=src.clone(true),k=t.h/PROPS[t.name][1];o.position.set(t.x,0,t.z);o.rotation.set(0,t.ry,0);o.scale.setScalar(k);o.updateMatrixWorld(true);
  const cx=Math.floor((t.x-ox)/CH),cz=Math.floor((t.z-oz)/CH);
  o.traverse(m=>{if(!m.isMesh)return;const id=m.geometry.uuid+m.material.uuid+cx+','+cz;let q=packs.get(id);if(!q)packs.set(id,q={geo:m.geometry,mat:m.material,cx,cz,list:[]});q.list.push(m.matrixWorld.clone());});}
 // every copy of a prop in one patch of the map is one draw call
 for(const q of packs.values()){let m=by.get(q.mat);if(!m){m=light(new THREE.MeshBasicMaterial({map:q.mat.map,color:q.mat.color,vertexColors:!!q.mat.vertexColors,side:q.mat.side}),th,a,occ);by.set(q.mat,m);}
  const geo=new THREE.BufferGeometry();geo.index=q.geo.index;for(const [n,at_] of Object.entries(q.geo.attributes))geo.setAttribute(n,at_);
  geo.boundingSphere=new THREE.Sphere(V(ox+(q.cx+.5)*CH,3,oz+(q.cz+.5)*CH),CH*.75+6);
  const o=new THREE.InstancedMesh(geo,m,q.list.length);q.list.forEach((w,n)=>o.setMatrixAt(n,w));o.castShadow=!a.wrap;o.userData.mid=geo.boundingSphere.center;g.add(o);fixed.push(o);far.push([o,null]);}
  // the street carries on past its own edge: copies that step round with you
  if(a.wrap)a.tiles=[0,1,2].map(()=>{const c=new THREE.Group();fixed.forEach(o=>{if(!o.isInstancedMesh)return c.add(o.clone());const n=new THREE.InstancedMesh(o.geometry,o.material,o.count);n.instanceMatrix=o.instanceMatrix;n.instanceColor=o.instanceColor;n.frustumCulled=o.frustumCulled;c.add(n);if(o.userData.mid){n.userData.mid=o.userData.mid;far.push([n,c]);}});const l=new THREE.InstancedMesh(loose.geometry,loose.material,loose.count);l.instanceMatrix=loose.instanceMatrix;l.frustumCulled=false;c.add(l);g.add(c);return c;});});
 // the playground from the photo: slides, climbing arches and swings
 // the playground model (by Tetiana_Andronova), snowed on: faces that look up are white
 if(th.play){const spots=[];const open9=(i,j)=>[-1,0,1].every(x=>[-1,0,1].every(y=>a.rows[j+y]&&a.rows[j+y][i+x]==='.'));
  for(const [i,j] of a.open){if((i*13+j*7)%11||!open9(i,j)||keep.has(i+','+j)||spots.some(([x,y])=>Math.hypot(x-i,y-j)<7))continue;spots.push([i,j]);if(spots.length>9)break;}
  playModel(model=>spots.forEach(([i,j],n)=>{const o=model.clone();o.position.set(ox+(i+.5)*C,.02,oz+(j+.5)*C);o.rotation.y=n%4*Math.PI/2;o.traverse(m=>{if(m.isMesh)m.material=m.material.map(q=>light(new THREE.MeshBasicMaterial({map:q.map,color:q.color,alphaTest:q.alphaTest,side:THREE.DoubleSide}),th,a,occ));});g.add(o);}));}
 if(false){const tube=(pts,color,rad)=>{const m=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V(...p))),24,rad,8,false),light(new THREE.MeshBasicMaterial({color}),th,a,occ));g.add(m);};
  let n=0;for(const [i,j] of a.open){if((i*13+j*7)%61||keep.has(i+','+j)||n>16)continue;const x=ox+(i+.5)*C,z=oz+(j+.5)*C,kind=n++%3;
   if(kind===0){tube([[x-1.6,0,z],[x-1.4,1.9,z],[x,2.4,z],[x+1.4,1.9,z],[x+1.6,0,z]],0xc8d4e8,.08);for(let k=-2;k<=2;k++)tube([[x+k*.5,2.3-k*k*.1,z-.5],[x+k*.5,2.3-k*k*.1,z+.5]],0xd86a5a,.04);}
   else if(kind===1){tube([[x-1.5,.15,z],[x-.6,.5,z],[x+.5,1.6,z],[x+1,2,z]],0xc87ad0,.22);for(const s of [-.3,.3]){tube([[x+1,2,z+s],[x+1.7,0,z+s]],0xf0c830,.06);tube([[x+1,2,z+s],[x+1,3,z+s],[x+1.5,2.4,z+s]],0xd83a3a,.05);}}
   else{for(const s of [-1.6,1.6]){tube([[x+s,0,z-.8],[x+s,2.7,z]],0xc8a060,.07);tube([[x+s,0,z+.8],[x+s,2.7,z]],0xc8a060,.07);}tube([[x-1.6,2.7,z],[x+1.6,2.7,z]],0xc8a060,.07);for(const s of [-.6,.6]){for(const e of [-.2,.2])tube([[x+s+e,2.7,z],[x+s+e,.7,z]],0x888888,.015);const seat=new THREE.Mesh(new THREE.BoxGeometry(.55,.07,.3),new THREE.MeshBasicMaterial({color:0x222222}));seat.position.set(x+s,.68,z);g.add(seat);a.swings=a.swings||[];a.swings.push(seat);}}}}
 if(th.pipes){const pm=light(new THREE.MeshBasicMaterial({color:0x4a4a30}),th,a,occ);for(let k=C*2.5;k<W;k+=C*4)for(const [along,x,z] of [[0,ox+W/2,oz+k],[1,ox+k,oz+W/2]]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,W,8),pm);p.position.set(x,H-.35-along*.5,z);if(along)p.rotation.x=Math.PI/2;else p.rotation.z=Math.PI/2;g.add(p);}}
 if(th.bubbles||th.snowfall){const n=th.snowfall?900:160,pos=new Float32Array(n*3);for(let i=0;i<n;i++){pos[i*3]=(r()-.5)*40;pos[i*3+1]=r()*7;pos[i*3+2]=(r()-.5)*40;}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const c=document.createElement('canvas');c.width=c.height=64;const q=c.getContext('2d');q.strokeStyle='#fff';q.lineWidth=5;q.beginPath();q.arc(32,32,26,0,7);if(th.snowfall){q.fillStyle='#fff';q.fill();}else q.stroke();q.fillStyle='#fff';q.beginPath();q.arc(22,22,6,0,7);q.fill();
  const p=new THREE.Points(geo,new THREE.PointsMaterial({map:new THREE.CanvasTexture(c),size:th.snowfall?.09:.28,transparent:true,depthWrite:false}));p.frustumCulled=false;g.add(p);a.drift={p,up:th.bubbles?.35:-.8};}
 if(th.open){const c=document.createElement('canvas');c.width=64;c.height=256;const q=c.getContext('2d'),k=q.createLinearGradient(0,0,0,256);for(const [s,col] of th.sky==='orange'?[[0,'#050201'],[.34,'#5a1c04'],[.5,'#1a0802'],[1,'#000']]:[[0,'#02030c'],[.4,'#10163a'],[.52,'#3a2440'],[1,'#000']])k.addColorStop(s,col);q.fillStyle=k;q.fillRect(0,0,64,256);
  const sky=new THREE.Mesh(new THREE.SphereGeometry(140,32,20),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),side:THREE.BackSide,fog:false,depthWrite:false}));sky.renderOrder=-2;g.add(sky);a.sky=sky;}
 // the door onwards
 {const last=a.k===L.areas.length-1,c=document.createElement('canvas');c.width=256;c.height=320;const q=c.getContext('2d'),t=new THREE.CanvasTexture(c);const [x,z]=at(a,a.door);
  const post=new THREE.Group();post.position.set(x,0,z);g.add(post);const m=new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide,fog:false,toneMapped:false});for(const ry of [0,Math.PI/2]){const p=new THREE.Mesh(new THREE.PlaneGeometry(1.7,2.2),m);p.position.y=1.1;p.rotation.y=ry;post.add(p);}
  const beam=bloomAt(g,x,2.8,z,4,0xff4040,.7);a.sign={beam,draw(open,got){fill2(q,open?'#0c6a30':'#4a0a14');q.fillStyle='#fff';q.textAlign='center';q.textBaseline='middle';q.font='bold 46px Game,system-ui';q.fillText(last?'EXIT':a.theme.startsWith('aero')?'LIFT':'ONWARD',128,70,236);q.font='bold 34px Game,system-ui';q.fillText(open?'WALK IN':'LOCKED',128,160);q.font='28px Game,system-ui';if(a.count)q.fillText(got+' / '+a.count,128,230);t.needsUpdate=true;beam.material.color.setHex(open?0x40ff80:0xff4040);}};}
 // what you are looking for
 a.things=a.spots.map((p,i)=>{const [x,z]=at(a,p),o=L.id===11?bottle():relic(['key',0,1,2][(L.id+i)%4]);if(L.id===3)o.copy(relic('key'));bloomAt(o,0,0,0,1.6,[0xffe080,0x80f0ff,0xff90d0,0x90ff90][(a.k+i)%4],.7);o.position.set(x,1.15,z);g.add(o);return o;});
 occ.needsUpdate=true;return a;}
let caustic=null;
function causticTex(){if(!caustic){const N=256,c=document.createElement('canvas');c.width=c.height=N;const q=c.getContext('2d'),im=q.createImageData(N,N),r=seeded(77),pts=Array.from({length:26},()=>[r()*N,r()*N]);
  // bright seams between cells, and it tiles without a join
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){let a=1e9,b=1e9;for(const [px,py] of pts){const dx=Math.min(Math.abs(x-px),N-Math.abs(x-px)),dy=Math.min(Math.abs(y-py),N-Math.abs(y-py)),d=dx*dx+dy*dy;if(d<a){b=a;a=d;}else if(d<b)b=d;}
   const v=Math.pow(Math.max(0,1-(Math.sqrt(b)-Math.sqrt(a))/14),2),i=(y*N+x)*4;im.data[i]=im.data[i+1]=im.data[i+2]=Math.round(70+185*v);im.data[i+3]=Math.round(60+180*v);}
  q.putImageData(im,0,0);caustic=c;}
 const t=new THREE.CanvasTexture(caustic);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;}
// arches over the doorways: any gap one or two squares wide with a wall on both sides
function arches(a,th,occ,g,solidCell){const {rows,cell:C,N,ox,oz}=a,H=th.H,S_=(i,j)=>!rows[j]||rows[j][i]===undefined||solidCell(rows[j][i]),done=new Set(),lists={1:[],2:[]};
 for(const turn of [0,1])for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){const at_=(u,v)=>turn?S_(i+v,j+u):S_(i+u,j+v);
  if(at_(0,0)||!at_(-1,0))continue;const w=at_(1,0)?1:at_(2,0)?2:0;if(!w)continue;let thin=true,side=false;for(let u=0;u<w;u++){if(at_(u,-1)||at_(u,1))thin=false;}if(!thin)continue;
  for(const v of [-1,1])if(!at_(-1,v)||!at_(w,v))side=true;if(!side)continue;
  lists[w].push(turn?[ox+(i+.5)*C,oz+(j+w/2)*C,Math.PI/2]:[ox+(i+w/2)*C,oz+(j+.5)*C,0]);}
 const [name,draw]=th.walls['#'],map=paint(name,draw,1/C,1/H),m=light(new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide}),th,a,occ),d=new THREE.Object3D();
 for(const w of [1,2]){if(!lists[w].length)continue;const h=w*C/2,spring=H-Math.min(h,H*.34)-.22,s=new THREE.Shape();
  s.moveTo(-h,H);s.lineTo(-h,spring);s.absellipse(0,spring,h,H-.22-spring,Math.PI,0,true);s.lineTo(h,H);s.lineTo(-h,H);
  const geo=new THREE.ExtrudeGeometry(s,{depth:C*.5,bevelEnabled:false,curveSegments:14});geo.translate(0,0,-C*.25);
  const inst=new THREE.InstancedMesh(geo,m,lists[w].length);lists[w].forEach(([x,z,ry],k)=>{d.position.set(x,0,z);d.rotation.set(0,ry,0);d.updateMatrix();inst.setMatrixAt(k,d.matrix);});inst.frustumCulled=false;g.add(inst);}}
// a bottle of almond water
let bottleLabel=null;
function bottle(){const g=new THREE.Group(),add=(geo,m,y)=>{const o=new THREE.Mesh(geo,m);o.position.y=y;g.add(o);};
 if(!bottleLabel){const c=document.createElement('canvas');c.width=512;c.height=128;const q=c.getContext('2d');q.fillStyle='#f4ecd2';q.fillRect(0,0,512,128);q.fillStyle='#6a4a22';q.textAlign='center';q.textBaseline='middle';q.font='bold 40px Game,system-ui';for(const x of [128,384]){q.fillText('ALMOND',x,42);q.fillText('WATER',x,90);}bottleLabel=new THREE.CanvasTexture(c);}
 const glass_=new THREE.MeshBasicMaterial({color:0xe8fbff,transparent:true,opacity:.6}),cap=new THREE.MeshBasicMaterial({color:0xd8a430});
 add(new THREE.CylinderGeometry(.13,.13,.42,20),glass_,0);add(new THREE.CylinderGeometry(.133,.133,.17,20,1,true),new THREE.MeshBasicMaterial({map:bottleLabel}),-.02);
 add(new THREE.CylinderGeometry(.05,.13,.12,20),glass_,.27);add(new THREE.CylinderGeometry(.055,.055,.08,16),cap,.36);return g;}
function fill2(q,c){q.fillStyle=c;q.fillRect(0,0,256,320);q.strokeStyle='#ffffffaa';q.lineWidth=8;q.strokeRect(8,8,240,304);}

// loaded once. Each mesh gets two materials: its own, dimmed for night, and snow for the tops
let playAsked=null;
function playModel(use){if(!playAsked)playAsked=new Promise((ok,no)=>{const l=new THREE.GLTFLoader();l.setMeshoptDecoder(MeshoptDecoder);l.load('models/playground.glb',f=>{
  f.scene.updateMatrixWorld(true);f.scene.traverse(o=>{if(!o.isMesh)return;const geo=o.geometry,ix=geo.index.array,p=geo.attributes.position,up=[],rest=[],A=V(),B=V(),C_=V(),n=V(),e=V();
   for(let i=0;i<ix.length;i+=3){A.fromBufferAttribute(p,ix[i]);B.fromBufferAttribute(p,ix[i+1]);C_.fromBufferAttribute(p,ix[i+2]);n.subVectors(B,A).cross(e.subVectors(C_,A)).transformDirection(o.matrixWorld);(n.y>.75?up:rest).push(ix[i],ix[i+1],ix[i+2]);}
   geo.setIndex(rest.concat(up));geo.clearGroups();geo.addGroup(0,rest.length,0);geo.addGroup(rest.length,up.length,1);const m=o.material,map=m.map||m.emissiveMap||null;if(map)map.encoding=THREE.LinearEncoding;
   o.material=[{map,color:new THREE.Color(map?0x8a92b0:0x505870),alphaTest:.3},{map:null,color:new THREE.Color(0xaab6d8),alphaTest:0}];});
  ok(f.scene);},undefined,no);});
 playAsked.then(use).catch(e=>{playAsked=null;console.error(e);});}

// ---------- chapter 5's monster: tall, thin, carrying the red light ----------
const lamplighter=new THREE.Group();lamplighter.name='lamplighter';lamplighter.visible=false;monster.add(lamplighter);monster.userData.lamp=lamplighter;
const LL=(()=>{const skin=new THREE.MeshPhongMaterial({color:0x0c0808,emissive:0x140202,shininess:30}),glow=new THREE.MeshBasicMaterial({color:0xff2020,toneMapped:false}),bone=new THREE.MeshPhongMaterial({color:0xcfc4b8,emissive:0x221111});
 const add=(to,geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);to.add(o);return o;},limb=(len,r)=>{const g=new THREE.CylinderGeometry(r*.55,r,len,8);g.translate(0,-len/2,0);return g;};
 const legs=[-1,1].map(s=>{const hip=new THREE.Group();hip.position.set(s*.14,1.45,0);lamplighter.add(hip);add(hip,limb(.75,.07),skin,0,0,0);const knee=new THREE.Group();knee.position.y=-.73;hip.add(knee);add(knee,limb(.74,.05),skin,0,0,0);add(knee,new THREE.BoxGeometry(.12,.06,.3),skin,0,-.72,.08);return{hip,knee};});
 add(lamplighter,new THREE.CylinderGeometry(.2,.12,1,10),skin,0,1.95,0);for(let i=0;i<5;i++){const rib=add(lamplighter,new THREE.TorusGeometry(.17-i*.008,.016,6,18,4.6),bone,0,2.3-i*.13,.03);rib.rotation.set(Math.PI/2,0,-.75);}
 const arms=[-1,1].map(s=>{const sh=new THREE.Group();sh.position.set(s*.25,2.38,0);lamplighter.add(sh);add(sh,limb(.8,.05),skin,0,0,0);const el=new THREE.Group();el.position.y=-.78;sh.add(el);add(el,limb(.82,.035),skin,0,0,0);for(let f=-2;f<=2;f++){const c=add(el,new THREE.ConeGeometry(.012,.3,5),bone,f*.035,-.96,0);c.rotation.set(Math.PI,0,f*.12);}
  if(s>0){add(el,new THREE.BoxGeometry(.22,.3,.22),glow,0,-1.2,0);add(el,new THREE.BoxGeometry(.27,.05,.27),skin,0,-1.03,0);bloomAt(el,0,-1.2,0,1.8,0xff2020,.8);}return{sh,el};});
 const head=new THREE.Group();head.position.set(0,2.75,0);lamplighter.add(head);add(head,new THREE.SphereGeometry(.21,20,16),skin,0,.04,0).scale.set(.85,1.25,.9);add(head,new THREE.SphereGeometry(.16,18,14),bone,0,-.01,.08).scale.set(.8,1.15,.55);
 for(const s of [-1,1]){add(head,new THREE.SphereGeometry(.035,10,8),skin,s*.06,.05,.16);add(head,new THREE.SphereGeometry(.013,8,6),glow,s*.06,.05,.19);}add(head,new THREE.BoxGeometry(.13,.014,.02),skin,0,-.09,.165);
 return{legs,arms,head};})();
let lastX=0,lastZ=0,stride=0;
function moveLamp(t,dt,me){const p=hunt.pos,speed=Math.hypot(p.x-lastX,p.z-lastZ)/Math.max(dt,.001);lastX=p.x;lastZ=p.z;const going=Math.min(1,speed/2),biting=hunt.caught>0;stride+=dt*(2+Math.min(speed,6)*1.5);
 LL.legs.forEach((l,i)=>{const s=Math.sin(stride+i*Math.PI);l.hip.rotation.x=s*.55*going;l.knee.rotation.x=Math.max(0,-Math.cos(stride+i*Math.PI))*.8*going;});
 LL.arms.forEach((q,i)=>{q.sh.rotation.x=biting?-1.9:Math.sin(stride+i*Math.PI+Math.PI)*.35*going-(hunt.act===1?1.4:0);q.el.rotation.x=biting?-.4+Math.sin(t*.03+i)*.2:-.15;q.sh.rotation.z=(i?1:-1)*.08;});
 LL.head.rotation.z=Math.sin(t*.0011)*.25+(biting?Math.sin(t*.08)*.15:0);
 // its head finds you even while its body faces away, its chest heaves, and close up it reaches
 lamplighter.updateWorldMatrix(true,false);const see=lamplighter.worldToLocal(me.clone());LL.head.rotation.y+=(Math.max(-1.3,Math.min(1.3,Math.atan2(see.x,see.z)))-LL.head.rotation.y)*Math.min(1,dt*5);
 const near=Math.max(0,Math.min(1,(6-Math.hypot(me.x-p.x,me.z-p.z))/3));if(!biting)LL.arms[0].sh.rotation.x-=near*1.3;
 lamplighter.scale.set(1+Math.sin(t*.002)*.015,1+Math.sin(t*.002+1)*.01,1+Math.sin(t*.002)*.03);lamplighter.position.y=Math.abs(Math.sin(stride))*.05*going;}

// ---------- effects: procedural ground, instanced clutter, shadows, particles, things that smash ----------
const noise=(x,z,per)=>{const h=(i,j)=>{if(per){i=((i%per)+per)%per;j=((j%per)+per)%per;}const s=Math.sin(i*127.1+j*311.7)*43758.5453;return s-Math.floor(s);};
 const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,s=u*u*(3-2*u),t=v*v*(3-2*v);return (h(i,j)*(1-s)+h(i+1,j)*s)*(1-t)+(h(i,j+1)*(1-s)+h(i+1,j+1)*s)*t;};
// the ground is grown from noise: almost flat where you walk, drifts against walls, hills past the fence
function terrain(L,a,th,occ,mat){const outside=th.open&&!a.wrap,size=a.wrap?a.W*2:outside?a.W+90:a.W,seg=Math.min(130,Math.round(size/1.6)),geo=new THREE.PlaneGeometry(size,size,seg,seg);geo.rotateX(-Math.PI/2);
 const pos=geo.attributes.position,uv=geo.attributes.uv,cells=a.wrap?24:0,f=a.wrap?cells/a.W:.16;
 for(let k=0;k<pos.count;k++){const x=pos.getX(k)+a.W/2,z=pos.getZ(k)+a.W/2,wx=a.wrap?((x%a.W)+a.W)%a.W:x,wz=a.wrap?((z%a.W)+a.W)%a.W:z;
  const n=noise(wx*f,wz*f,cells)*.7+noise(wx*f*3,wz*f*3,cells*3)*.3,i=Math.floor(wx/a.cell),j=Math.floor(wz/a.cell),row=a.rows[j],wall=row&&row[i]!==undefined&&!walk(row[i]);
  const away=outside?Math.max(0,-x,x-a.W,-z,z-a.W):0;pos.setY(k,n*(wall?.3:.07)+(away?Math.min(1,away/14)*(1+noise(x*.07,z*.07)*7):0));uv.setXY(k,x/3.2,z/3.2);}
 const m=new THREE.Mesh(geo,mat);m.position.set(a.ox+a.W/2,-.02,a.oz+a.W/2);return m;}
// thousands of small things, drawn by the graphics card in one go (GPU instancing)
const tuft=(()=>{const p=[];for(let i=0;i<7;i++){const a=i*2.4,o=.025+.05*((i*3)%4)/4,h=.2+.16*((i*5)%7)/7,lean=.07+.06*((i*2)%3)/3,x=Math.cos(a)*o,z=Math.sin(a)*o,sx=-Math.sin(a)*.014,sz=Math.cos(a)*.014;
  p.push(x-sx,-.1,z-sz,x+sx,-.1,z+sz,x+Math.cos(a)*lean,h-.1,z+Math.sin(a)*lean);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));return g;})();
function clutter(L,a,th,occ,r){const kinds={night:[tuft,0x3f7440,1600,.08],snow:[new THREE.IcosahedronGeometry(.12,0),0xe8f0ff,1400,.03]};
 const byLevel={3:[new THREE.BoxGeometry(.22,.008,.16),0xd8d4c4,500,.02],5:[new THREE.DodecahedronGeometry(.07,0),0xb89058,1100,.03],8:[tuft,0x58c848,1200,.08],12:[new THREE.BoxGeometry(.14,.02,.1),0x6a4038,500,.02],11:[new THREE.BoxGeometry(.13,.015,.13),0xdfe8d8,260,.02]};
 const [geo,color,count,y]=kinds[a.theme]||byLevel[L.id],m=new THREE.InstancedMesh(geo,light(new THREE.MeshBasicMaterial({color,side:geo===tuft?THREE.DoubleSide:THREE.FrontSide}),th,a,occ),count),d=new THREE.Object3D();
 let n=0;for(let tries=0;n<count&&tries<count*4;tries++){const x=r()*a.W,z=r()*a.W;if(!walk(a.rows[Math.floor(z/a.cell)][Math.floor(x/a.cell)]))continue;
  d.position.set(a.ox+x,y,a.oz+z);d.rotation.set((r()-.5)*.5,r()*TAU,(r()-.5)*.5);d.scale.setScalar(.5+r());d.updateMatrix();m.setMatrixAt(n++,d.matrix);}
 m.count=n;m.frustumCulled=false;return m;}
// things that smash when you (or the monster) walk into them
function breakables(L,a,th,occ,r){const snow=a.theme==='snow'||a.theme==='night',kind=snow?[new THREE.SphereGeometry(.34,12,9),0xf0f4ff]:L.id===5?[new THREE.LatheGeometry([[0,0],[.2,0],[.32,.22],[.3,.45],[.14,.6],[.18,.7],[0,.7]].map(q=>new THREE.Vector2(...q)),14),0xc87848]:L.id===8||a.theme==='station'?[new THREE.SphereGeometry(.3,18,13),0x80e0ff]:[new THREE.BoxGeometry(.55,.55,.55),0x9a6a3a];
 const up=L.id===5?0:.3,glass=L.id===8||a.theme==='station',keep=new Set([a.start,a.door,...a.spots].map(q=>q.join())),spots=[];
 for(let tries=0;spots.length<(L.id===11?0:45)&&tries<4000;tries++){const i=1+Math.floor(r()*(a.N-2)),j=1+Math.floor(r()*(a.N-2));if(a.rows.shops&&a.rows.shops.some(s=>i>s.x0&&i<s.x0+4&&j>s.y0&&j<s.y0+4))continue;if(!walk(a.rows[j][i])||keep.has(i+','+j))continue;
  const x=a.ox+(i+.3+r()*.4)*a.cell,z=a.oz+(j+.3+r()*.4)*a.cell;if(spots.every(s=>Math.hypot(s.x-x,s.z-z)>3))spots.push({x,z,whole:true,turn:r()*TAU});}
 const m=new THREE.InstancedMesh(kind[0],new THREE.MeshPhongMaterial({color:kind[1],emissive:new THREE.Color(kind[1]).multiplyScalar(th.open?.08:.18),shininess:glass?120:12,transparent:glass,opacity:glass?.75:1}),Math.max(1,spots.length)),d=new THREE.Object3D();
 spots.forEach((s,i)=>{d.position.set(s.x,up,s.z);d.rotation.set(0,s.turn,0);d.updateMatrix();m.setMatrixAt(i,d.matrix);});m.count=spots.length;m.frustumCulled=false;m.castShadow=true;
 return{m,spots,color:kind[1],glass};}
// broken pieces: they fly, spin, fall, bounce and settle
const BITS=260,bits=new THREE.InstancedMesh(new THREE.TetrahedronGeometry(.13),new THREE.MeshPhongMaterial({color:0xffffff,emissive:0x222222,flatShading:true}),BITS),
 bit=Array.from({length:BITS},()=>({life:0,p:new THREE.Vector3(),v:new THREE.Vector3(),a:new THREE.Euler()})),dummy=new THREE.Object3D();
{const c=new THREE.Color();for(let i=0;i<BITS;i++){bits.setColorAt(i,c);dummy.scale.setScalar(0);dummy.updateMatrix();bits.setMatrixAt(i,dummy.matrix);}}bits.frustumCulled=false;bits.castShadow=true;bits.visible=false;scene.add(bits);let nextBit=0,shown=false;
// sparks and dust
const SPARKS=300,sparkPos=new Float32Array(SPARKS*3).fill(-99),sparkCol=new Float32Array(SPARKS*3),sparkGeo=new THREE.BufferGeometry(),spark=Array.from({length:SPARKS},()=>({life:0,v:new THREE.Vector3()}));
sparkGeo.setAttribute('position',new THREE.BufferAttribute(sparkPos,3));sparkGeo.setAttribute('color',new THREE.BufferAttribute(sparkCol,3));
const dot=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const q=c.getContext('2d'),g=q.createRadialGradient(32,32,1,32,32,30);g.addColorStop(0,'#fff');g.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=g;q.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);})();
const sparks=new THREE.Points(sparkGeo,new THREE.PointsMaterial({size:.16,map:dot,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));sparks.frustumCulled=false;sparks.visible=false;scene.add(sparks);let nextSpark=0;
const motePos=new Float32Array(500*3);for(let i=0;i<500;i++){motePos[i*3]=Math.random()*24-12;motePos[i*3+1]=Math.random()*3.4;motePos[i*3+2]=Math.random()*24-12;}
const moteGeo=new THREE.BufferGeometry();moteGeo.setAttribute('position',new THREE.BufferAttribute(motePos,3));
const motes=new THREE.Points(moteGeo,new THREE.PointsMaterial({size:.035,map:dot,transparent:true,opacity:.6,depthWrite:false,blending:THREE.AdditiveBlending}));motes.frustumCulled=false;motes.visible=false;scene.add(motes);
function burst(x,y,z,color,n,speed){const c=new THREE.Color(color);while(n--){const i=nextSpark++%SPARKS,s=spark[i];s.life=.5+Math.random()*.6;s.v.set(Math.random()-.5,Math.random()*.8,Math.random()-.5).normalize().multiplyScalar(speed*(.4+Math.random()));sparkPos.set([x,y,z],i*3);sparkCol.set([c.r,c.g,c.b],i*3);}}
function smash(b,s,i){s.whole=false;dummy.scale.setScalar(0);dummy.position.set(s.x,0,s.z);dummy.updateMatrix();b.m.setMatrixAt(i,dummy.matrix);b.m.instanceMatrix.needsUpdate=true;
 const c=new THREE.Color(b.color);for(let n=0;n<20;n++){const k=nextBit++%BITS,q=bit[k];q.life=5+Math.random()*2;q.p.set(s.x+(Math.random()-.5)*.4,.15+Math.random()*.5,s.z+(Math.random()-.5)*.4);q.v.set((Math.random()-.5)*4,1.5+Math.random()*3,(Math.random()-.5)*4);q.a.set(Math.random()*6,Math.random()*6,0);bits.setColorAt(k,c);}
 bits.instanceColor.needsUpdate=true;burst(s.x,.4,s.z,b.color,18,2.2);const q=sounds();if(q){if(b.glass){q.hit('triangle',2400,900,.25,.18);q.hit('noise',0,0,.2,.2);}else{q.hit('noise',0,0,.35,.3);q.hit('square',180,60,.2,.14);}}hands.forEach(h=>buzz(h,.3));}
// shadows: one moving lamp that only characters and loose things block
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const lampS=new THREE.DirectionalLight(0xffffff,.16);lampS.castShadow=true;lampS.shadow.mapSize.set(1024,1024);Object.assign(lampS.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:1,far:30});lampS.shadow.bias=-.002;lampS.visible=false;scene.add(lampS,lampS.target);
const catcher=new THREE.Mesh(new THREE.PlaneGeometry(28,28),new THREE.ShadowMaterial({opacity:.45,depthWrite:false}));catcher.rotation.x=-Math.PI/2;catcher.receiveShadow=true;catcher.visible=false;scene.add(catcher);
function effects(dt,t,L,a,me){
 if(!lampS.visible){lampS.visible=catcher.visible=motes.visible=bits.visible=sparks.visible=true;}
 monster.traverse(o=>{if(o.isMesh)o.castShadow=true;});
 lampS.castShadow=high;catcher.visible=high;
 lampS.position.set(me.x+3,9,me.z+5);lampS.target.position.set(me.x,0,me.z);catcher.position.set(me.x,.045,me.z);
 motes.material.color.setHex(L.id===5?0xffa040:L.id===12?0xff6050:0xbfe8ff);motes.position.set(me.x,Math.sin(t*.0004)*.25,me.z);motes.rotation.y=Math.sin(t*.00007)*.5;motes.visible=a.theme!=='snow';
 const b=a.broken;if(b)b.spots.forEach((s,i)=>{if(!s.whole)return;if(Math.hypot(me.x-s.x,me.z-s.z)<.75||monster.visible&&Math.hypot(hunt.pos.x-s.x,hunt.pos.z-s.z)<.8||renderingVR&&hands.some(h=>h.on&&Math.hypot(h.mesh.position.x-s.x,h.mesh.position.y-.35,h.mesh.position.z-s.z)<.45))smash(b,s,i);});
 let moving=false;bit.forEach((q,i)=>{if(q.life<=0)return;moving=true;q.life-=dt;q.v.y-=12*dt;q.p.addScaledVector(q.v,dt);if(q.p.y<.07){q.p.y=.07;if(q.v.y<-1){q.v.y*=-.35;q.v.x*=.6;q.v.z*=.6;}else q.v.set(0,0,0);}
  const speed=q.v.length();q.a.x+=speed*dt*3;q.a.y+=speed*dt*2;dummy.position.copy(q.p);dummy.rotation.copy(q.a);dummy.scale.setScalar(Math.max(0,Math.min(1,q.life)));dummy.updateMatrix();bits.setMatrixAt(i,dummy.matrix);});
 if(moving||shown)bits.instanceMatrix.needsUpdate=true;shown=moving;
 spark.forEach((s,i)=>{if(s.life<=0)return;s.life-=dt;s.v.y-=4*dt;sparkPos[i*3]+=s.v.x*dt;sparkPos[i*3+1]+=s.v.y*dt;sparkPos[i*3+2]+=s.v.z*dt;if(s.life<=0)sparkPos[i*3+1]=-99;});
 sparkGeo.attributes.position.needsUpdate=true;sparkGeo.attributes.color.needsUpdate=true;}
function effectsOff(){lampS.visible=catcher.visible=motes.visible=bits.visible=sparks.visible=false;}

// ---------- shops you can walk into ----------
const shadedBox=(()=>{const g=new THREE.BoxGeometry(1,1,1),n=g.attributes.normal,c=new Float32Array(n.count*3);for(let i=0;i<n.count;i++){const s=n.getY(i)>.5?1:n.getY(i)<-.5?.4:Math.abs(n.getX(i))>.5?.66:.82;c.set([s,s,s],i*3);}g.setAttribute('color',new THREE.BufferAttribute(c,3));return g;})();
const shadedBall=(()=>{const g=new THREE.SphereGeometry(.5,12,9),n=g.attributes.normal,c=new Float32Array(n.count*3);for(let i=0;i<n.count;i++){const s=.6+.4*Math.max(0,n.getY(i))+.15*n.getX(i);c.set([s,s,s],i*3);}g.setAttribute('color',new THREE.BufferAttribute(c,3));return g;})();
const signs=new Map();
function signMat(text,color){if(!signs.has(text)){const c=document.createElement('canvas');c.width=512;c.height=128;const q=c.getContext('2d');q.fillStyle='#17121c';q.fillRect(0,0,512,128);q.strokeStyle=color;q.lineWidth=6;q.strokeRect(8,8,496,112);q.fillStyle=color;q.shadowColor=color;q.shadowBlur=18;q.font='bold 62px Game,system-ui';q.textAlign='center';q.textBaseline='middle';q.fillText(text,256,68,470);signs.set(text,new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),toneMapped:false}));}return signs.get(text);}
const SHOPS={mall:[['PIXEL ARCADE','arcade','#ff6ac0'],['CD PALACE','cd','#6affd0'],['TOY PLANET','toys','#ffd040'],['STYLE CO','clothes','#ffffff'],['TECH WORLD','tech','#50c8ff']],
 mall2:[['FOOD COURT','food','#ffb040'],['DREAM BEDS','beds','#c8a8ff'],['PHOTO BOOTH','photo','#ff7060'],['URBAN WEAR','clothes','#c8f080'],['PAGE TURNERS','books','#f0c890']]};
const BRIGHT=[0xe8413c,0x2f86e0,0xf2b91f,0x3fb65a,0x9a55c8,0xf27a2b,0x25b8b0,0xe8e4da];
function stores(a,th,occ,g,boxes3){const r=seeded(a.N*31+a.k),C=a.cell,H=th.H,M=MODELS;
 // one mesh for each shop, so shops that are out of view are not drawn
 const mat=light(new THREE.MeshBasicMaterial({vertexColors:true}),th,a,occ);
 // small things get fewer triangles than big ones: a headset has to draw every one of them
 const cube=new THREE.BoxGeometry(1,1,1),round=[[.06,5,3],[.14,7,5],[.34,9,6],[99,12,9]].map(([to,u,v])=>[to,new THREE.SphereGeometry(.5,u,v)]);
 const roundFor=s=>round.find(q=>s<q[0])[1];
 const pick=()=>BRIGHT[Math.floor(r()*BRIGHT.length)];
 for(const shop of a.rows.shops){const [name,kind,neon]=SHOPS[a.theme][shop.type],cx=a.ox+(shop.x0+2.5)*C,cz=a.oz+(shop.y0+2.5)*C,half=1.5*C,B=M.builder();
  const slab=(x,y,z,w,h,d,c,bevel)=>{if(Math.max(w,h,d)<.75&&Math.min(w,h,d)<.17)B.add(cube,c,x,y,z,w,h,d);else B.add(M.box(w,h,d,bevel),c,x,y,z);};
  for(let side=0;side<4;side++){const [nx,nz]=[[0,-1],[0,1],[-1,0],[1,0]][side],tx=-nz,tz=nx,door=shop.doors.includes(side);
   // along the wall, out from the middle of the shop, height
   const at=(al,out,y)=>[cx+tx*al+nx*out,y,cz+tz*al+nz*out],face=Math.atan2(nx,nz);
   // every block has rounded edges, so shelves and furniture look like things and not cubes
   const box=(al,out,y,w,h,d,c,bevel=.03)=>{const [x,yy,z]=at(al,out,y);slab(x,yy,z,nx?d:w,h,nx?w:d,c,bevel);};
   const ball=(al,out,y,s,c,sy=s,sz=s)=>{const [x,yy,z]=at(al,out,y);B.add(roundFor(Math.max(s,sy,sz)),c,x,yy,z,s,sy,sz,0,face);};
   const shape=(geo,c,al,out,y,w,h,d,tilt=0)=>{const [x,yy,z]=at(al,out,y);B.add(geo,c,x,yy,z,w,h,d,0,face,tilt);};
   // a shop mannequin: stand, legs, shoes, hips, shaped body, arms, hands, neck and head
   const dummy=(al,out,y,shirt)=>{const skin=0xe8d4c4,pants=[0x2c3040,0x4a5a78,0x6a5040,0x20242c][Math.floor(r()*4)],k=nz||-nx; // k: which way "along" is for a turned shape
    shape(M.lathe([[0,0],[.29,0],[.28,.035],[0,.045]],18),0x9aa2ac,al,out,y,1,1,1);
    for(const s of [-1,1]){shape(M.limb(),pants,al+s*.1,out,y+.06,.17,.86,.17);box(al+s*.1,out+.06,y+.09,.12,.09,.25,0x22242a,.04);}
    ball(al,out,y+.92,.34,pants,.22,.23);shape(M.torso(),shirt,al,out,y+.9,.46,.68,.27);
    for(const s of [-1,1]){shape(M.limb(),shirt,al+s*.29*k,out,y+.83,.115,.69,.115,s*.11);ball(al+s*.295*k,out,y+.81,.075,skin,.1,.06);}
    shape(M.lathe([[0,0],[.055,0],[.048,.12],[0,.12]],10),skin,al,out,y+1.53,1,1,1);ball(al,out,y+1.73,.2,skin,.26,.22);};
   // a shirt on a hanger
   const garment=(al,out,c)=>{shape(M.shirt(),c,al,out,.98,.075,.8,.56);box(al,out,1.82,.03,.05,.44,0x8a6444,.012);box(al,out,1.87,.015,.08,.015,0x9aa2ac,.005);};
   const teddy=(al,out,y)=>{const fur=0xc08850,pale=0xe8c590;ball(al,out,y+.45,.62,fur,.72,.55);ball(al,out+.16,y+.42,.4,pale,.46,.3);ball(al,out,y+.98,.48,fur,.44,.42);
    for(const s of [-1,1]){ball(al+s*.2,out,y+1.2,.19,fur,.19,.1);ball(al+s*.2,out+.04,y+1.2,.11,pale,.11,.06);ball(al+s*.33,out+.08,y+.55,.22,fur,.4,.24);ball(al+s*.24,out+.26,y+.14,.27,fur,.24,.34);ball(al+s*.24,out+.43,y+.14,.16,pale,.16,.05);ball(al+s*.09,out+.205,y+1.04,.055,0x1a1410);}
    ball(al,out+.19,y+.91,.2,pale,.15,.14);ball(al,out+.265,y+.95,.07,0x2a1a12,.05,.05);};
   // a burger on a plate
   const burger=(al,out,y)=>{shape(M.lathe([[0,0],[.13,0],[.19,.02],[.18,.028],[0,.012]],12),0xf4f2ea,al,out,y,1,1,1);
    shape(M.lathe([[0,0],[.11,0],[.125,.025],[.11,.045],[0,.045]],10),0xd8973f,al,out,y+.015,1,1,1);shape(M.lathe([[0,0],[.13,0],[.132,.02],[.12,.032],[0,.032]],10),0x6a3318,al,out,y+.06,1,1,1);
    shape(M.lathe([[0,0],[.15,0],[.135,.014],[0,.016]],9),0x5ca83c,al,out,y+.09,1,1,1);box(al,out,y+.112,.2,.016,.2,0xf2c33a,.006);
    shape(M.lathe([[0,0],[.12,0],[.128,.03],[.1,.075],[.05,.098],[0,.103]],10),0xdc9c42,al,out,y+.118,1,1,1);
    for(let i=0;i<6;i++){const q=i*1.05;ball(al+Math.cos(q)*.055,out+Math.sin(q)*.055,y+.208,.018,0xfff0c8,.012,.014);}};
   // a soft drink with a straw
   const drink=(al,out,y,c)=>{shape(M.lathe([[0,0],[.045,0],[.062,.19],[0,.19]],9),c,al,out,y,1,1,1);shape(M.lathe([[.064,0],[.066,.012],[.02,.025],[0,.025]],9),0xf4f2ea,al,out,y+.19,1,1,1);box(al+.015,out,y+.27,.012,.14,.012,0xe8413c,.004);};
   const tv=(al,out,y,w)=>{box(al,out,y+w*.34,w,w*.62,.08,0x16161c,.025);box(al,out-.05,y+w*.34,w*.9,w*.52,.02,pick(),.006);box(al,out,y+.05,.07,.1,.06,0x2a2a32);box(al,out,y+.015,w*.4,.035,.3,0x16161c,.014);};
   const cabinet=(al,out,y)=>{const c=pick();box(al,out,y+.55,.8,1.1,.7,c,.07);box(al,out+.1,y+1.5,.8,.8,.5,0x1c1824,.06);box(al,out-.17,y+1.5,.62,.52,.03,pick(),.01);box(al,out-.33,y+1.08,.8,.08,.34,0x2a2632);
    box(al-.16,out-.38,y+1.17,.025,.13,.025,0x9aa2ac,.008);ball(al-.16,out-.38,y+1.25,.09,0xff3040);for(const [dx,c2] of [[.08,0x30e0ff],[.2,0xffd040],[.32,0x60e060]])ball(al+dx,out-.38,y+1.135,.07,c2,.045,.07);
    box(al,out-.02,y+2.02,.82,.22,.54,pick(),.06);for(const s of [-.41,.41])box(al+s,out+.02,y+1.15,.03,1.8,.62,0x14121a,.012);box(al,out-.36,y+.55,.3,.34,.02,0x2a2632,.008);};
   // the header over the whole shopfront, with the sign outside
   box(0,half+C/2,(3.6+H)/2,C*3,H-3.6,C+.06,0x3c3440);box(0,half+C+.05,3.56,C*3,.1,.14,0xc8ccd4);
   const sign=new THREE.Mesh(new THREE.PlaneGeometry(5.2,1.3),signMat(name,neon));sign.position.set(cx+nx*(half+C+.07),4.55,cz+nz*(half+C+.07));sign.rotation.y=Math.atan2(nx,nz);if(door)g.add(sign);
   if(door)for(const al of [-C,C]){const out=half+C/2;
    box(al,out,.22,C-.1,.44,C-.3,0xd8d4cc,.06);box(al,out,3.5,1.2,.08,.3,0xfff6e0);
    if(kind==='clothes'){dummy(al-.75,out,.44,pick());dummy(al+.75,out+.4,.44,pick());}
    else if(kind==='tech'||kind==='photo'){box(al,out,.72,2.2,.56,1.1,0x8a909c);tv(al-.55,out,1,1);tv(al+.6,out,1,.9);}
    else if(kind==='arcade'){cabinet(al-.55,out,.44);cabinet(al+.55,out,.44);}
    else if(kind==='beds'){box(al,out,.62,1.7,.36,2.4,0x8a5a3a,.08);box(al,out,.9,1.6,.22,2.3,0xf4f0ea,.1);box(al,out+.2,1.04,1.64,.1,1.6,pick(),.045);box(al,out-.85,1.08,.9,.18,.45,0xffffff,.085);box(al,out-1.16,1.05,1.7,.9,.1,0x6a4028,.045);for(const s of [-.78,.78])for(const t of [-1.1,1.1])box(al+s,out+t,.5,.1,.14,.1,0x5a3a22);}
    else if(kind==='food'){box(al,out,.75,.12,.6,.12,0x888888,.05);box(al,out,1.08,1.6,.08,1.6,0xf0ece0,.035);for(const [dx,dz] of [[-.45,-.4],[.42,-.3],[-.3,.42]])burger(al+dx,out+dz,1.12);for(const [dx,dz] of [[0,0],[.45,.4],[-.55,.05]])drink(al+dx,out+dz,1.12,pick());}
    else if(kind==='toys'){teddy(al-.7,out,.44);for(let i=0;i<6;i++){const s=.35+r()*.3,u=al+.25+(i%3)*.45,v=out-.4+(i>2)*.8;box(u,v,.44+s/2,s,s,s,pick(),s*.14);box(u,v,.44+s,s*.55,.025,s*.55,0xf4f2ea,.01);ball(u,v,.455+s,s*.3,pick(),s*.12,s*.3);}ball(al+.7,out,1.4,.55,pick());shape(new THREE.TorusGeometry(.278,.028,6,24),0xf4f2ea,al+.7,out,1.4,1,1,1);}
    else for(let i=0;i<4;i++){const h=.5+i*.22;box(al-1+i*.66,out,.44+h/2,.5,h,.5,0x9a9088);box(al-1+i*.66,out,.44+h+.22,.34,.44,.07,pick());}}
   else{ // the far walls hold the stock
    for(const al of [-C,C]){const out=half-.5;
     if(kind==='arcade'){for(const k of [-.95,0,.95])cabinet(al+k,half-.45,0);}
     else if(kind==='clothes'){box(al,out,1.9,3,.05,.05,0xc8ccd4,.02);for(const e of [-1.5,1.5]){box(al+e,out,.95,.06,1.9,.06,0xc8ccd4,.025);box(al+e,out,.03,.1,.06,.7,0x8a909c,.025);}for(let k=-1.35;k<1.4;k+=.19)garment(al+k,out,pick());
      box(al,out,.3,2.8,.06,.5,0x6a4a34);for(let k=-1.2;k<1.3;k+=.48){box(al+k,out,.38,.3,.1,.36,pick(),.04);box(al+k,out,.47,.28,.08,.34,pick(),.035);}}
     else if(kind==='beds'){box(al,out-.5,.3,2,.5,1.9,0x8a5a3a,.08);box(al,out-.5,.66,1.9,.22,1.8,0xf4f0ea,.1);box(al,out-.6,.8,1.94,.08,1.3,pick(),.035);for(const e of [-.45,.45])box(al+e,out+.18,.84,.75,.17,.4,0xffffff,.08);box(al,half-.1,.9,2,1.2,.12,0x6a4028,.055);}
     else if(kind==='tech'){box(al,out,.45,3,.9,.8,0x50545e);for(const k of [-.95,0,.95]){tv(al+k,out,.9,.85);tv(al+k,half-.1,1.9,.9);}}
     else if(kind==='photo'){box(al,out-.2,1.15,1.7,2.3,1.3,0x8a2030);box(al-.45,out-.87,1,.75,2,.06,0xd8b040);box(al+.35,out-.86,1.9,.6,.3,.04,0xfff6d0);for(let i=0;i<6;i++)box(al-1.35+(i>2)*2.7,half-.08,1.2+(i%3)*.55,.4,.46,.05,pick());}
     else if(kind==='food'){box(al,out-.4,.55,3,1.1,.7,0xb04830,.05);box(al,out-.4,1.13,3.1,.07,.8,0xf0ece0,.03);for(let i=0;i<6;i++)if(i%3===2)drink(al-1.2+i*.48,out-.4,1.165,pick());else burger(al-1.2+i*.48,out-.4,1.165);for(const e of [-1,0,1])box(al+e,out-.76,.55,.7,.7,.03,0x8a3424,.012);box(al,half-.08,2.6,2.8,1,.06,0x20181c);for(let i=0;i<9;i++)box(al-1+(i%3),half-.12,2.95-Math.floor(i/3)*.3,.7,.1,.02,0xffe0a0);}
     else{box(al,half-.06,1.35,3,2.7,.1,0x4a3428);for(const k of [-1.5,0,1.5])box(al+k,out+.15,1.35,.08,2.7,.6,0x6a4a34);
      for(const y of [.25,.9,1.55,2.2]){box(al,out+.15,y,3,.07,.62,0x8a6444);for(let x=-1.4;x<1.4;){const w=kind==='toys'?.34:kind==='cd'?.07:.09+r()*.07,tall=kind==='cd'?.34:.3+r()*.22;
        if(kind==='toys'&&r()<.45)ball(al+x+w/2,out+.05,y+.19,.3,pick());else box(al+x+w/2,out+.05,y+.035+tall/2,w-.012,tall,kind==='cd'?.3:.34,pick());x+=w+(r()<.08?.14:0);}}}
     const w=nx?1.1:3.2,d=nx?3.2:1.1,px=cx+tx*al+nx*(half-.55),pz=cz+tz*al+nz*(half-.55);boxes3.push(new THREE.Box3(V(px-w/2,0,pz-d/2),V(px+w/2,2.2,pz+d/2)));}}}
  // in the middle, the till (or somewhere to sit)
  const mid=(x,y,z,w,h,d,c,bevel=.03)=>slab(cx+x,y,cz+z,w,h,d,c,bevel);
  const turned=(points,c,x,y,z)=>B.add(M.lathe(points,12),c,cx+x,y,cz+z);
  if(kind==='food'){for(const [x,z] of [[-1.6,-1.6],[1.6,1.6]]){turned([[0,0],[.34,0],[.3,.04],[.07,.1],[.055,.76],[0,.76]],0x8a909c,x,0,z);turned([[0,0],[.55,0],[.57,.03],[.55,.06],[0,.06]],0xf0ece0,x,.79,z);
    for(const s of [-.85,.85]){mid(x+s,.45,z,.5,.08,.5,0xd05040,.035);mid(x+s*1.28,.82,z,.06,.5,.46,0xd05040,.028);for(const lx of [-.2,.2])for(const lz of [-.2,.2])mid(x+s+lx,.21,z+lz,.05,.43,.05,0x8a909c,.018);for(const lz of [-.19,.19])mid(x+s*1.28,.62,z+lz,.04,.36,.04,0x8a909c,.014);}}}
  else{mid(0,.5,0,1.8,1,.8,0x5a4a58,.06);mid(0,1.03,0,1.96,.07,.94,0xe8e4dc,.03);for(const x of [-.58,0,.58]){mid(x,.52,.41,.46,.66,.03,0x6e5c6c,.012);mid(x,.52,-.41,.46,.66,.03,0x6e5c6c,.012);}
    mid(-.4,1.16,0,.44,.18,.4,0x30303a,.05);mid(-.4,1.3,.08,.4,.03,.18,0x50545e,.012);for(let i=0;i<12;i++)mid(-.54+(i%4)*.09,1.32,.03+Math.floor(i/4)*.05,.06,.02,.035,0xe8e4dc,.008);
    mid(-.4,1.34,-.14,.04,.18,.04,0x30303a);mid(-.4,1.47,-.14,.36,.24,.05,0x22222a,.02);mid(-.4,1.47,-.11,.31,.19,.01,0x70e0a0,.004);
    mid(.45,1.11,0,.34,.09,.3,0x9aa2ac,.03);turned([[0,0],[.07,0],[.085,.11],[.07,.11],[.06,.015],[0,.015]],0xe8413c,.72,1.065,.22);
    boxes3.push(new THREE.Box3(V(cx-.9,0,cz-.4),V(cx+.9,1.05,cz+.4)));}
  const mesh=new THREE.Mesh(B.geometry(),mat);mesh.userData.noReal=true;g.add(mesh);}}

// ---------- the big fish tank in the middle of each floor of the tower ----------
const fishGeo=(()=>{const body=new THREE.SphereGeometry(.5,14,10).toNonIndexed();body.scale(.22,.42,1);const tail=new THREE.ConeGeometry(.24,.36,4).toNonIndexed();tail.rotateX(Math.PI/2);tail.scale(.18,1,1);tail.translate(0,0,-.62);
 const fin=new THREE.ConeGeometry(.12,.26,4).toNonIndexed();fin.scale(.15,1,1.6);fin.translate(0,.27,0);
 const g=new THREE.BufferGeometry();for(const n of ['position','normal']){const list=[body,tail,fin].map(q=>q.attributes[n].array),out=new Float32Array(list.reduce((s,q)=>s+q.length,0));let at_=0;for(const q of list){out.set(q,at_);at_+=q.length;}g.setAttribute(n,new THREE.BufferAttribute(out,3));}return g;})();
function aquarium(a,th,occ,g){const cells=[];a.rows.forEach((row,j)=>row.forEach((c,i)=>{if(c==='G')cells.push([i,j]);}));if(!cells.length)return;
 const C=a.cell,xs=cells.map(c=>c[0]),zs=cells.map(c=>c[1]),half=(Math.max(...xs)-Math.min(...xs)+1)*C/2,cx=a.ox+Math.min(...xs)*C+half,cz=a.oz+Math.min(...zs)*C+half,r=seeded(77+a.k),H=th.H,low=.55,top=H-.9,tank=new THREE.Group();tank.position.set(cx,0,cz);g.add(tank);
 const add=(geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);tank.add(o);return o;},box=(w,h,d)=>new THREE.BoxGeometry(w,h,d),side=half*2;
 const steel=new THREE.MeshPhongMaterial({color:0x2a3440,emissive:0x10161c,specular:0x99aacc,shininess:80}),sand=new THREE.MeshPhongMaterial({color:0xd8c48a,emissive:0x3a3018}),rock=new THREE.MeshPhongMaterial({color:0x55606a,emissive:0x0c141a,flatShading:true});
 add(box(side+.2,low,side+.2),steel,0,low/2,0);add(box(side+.2,H-top,side+.2),steel,0,(H+top)/2,0);add(box(side-.3,.16,side-.3),sand,0,low+.06,0);
 for(const sx of [-1,1])for(const sz of [-1,1])add(box(.22,top-low,.22),steel,sx*half,(top+low)/2,sz*half);
 for(const k of [-half/3,half/3])for(const s of [-1,1]){add(box(.09,top-low,.09),steel,k,(top+low)/2,s*half);add(box(.09,top-low,.09),steel,s*half,(top+low)/2,k);}
 // rocks, coral and weed
 const many=(geo,m,n,place,colors)=>{const inst=new THREE.InstancedMesh(geo,m,n),d=new THREE.Object3D(),col=new THREE.Color();for(let i=0;i<n;i++){const edge=r()<.5,u=(r()*2-1)*(half-.6),w=(r()<.5?-1:1)*(side*.17+r()*(half*.6));d.position.set(edge?u:w,low+.14,edge?w:u);d.rotation.set(0,r()*TAU,0);d.scale.setScalar(1);place(d);d.updateMatrix();inst.setMatrixAt(i,d.matrix);if(colors)inst.setColorAt(i,col.setHex(colors[Math.floor(r()*colors.length)]));}inst.frustumCulled=false;tank.add(inst);};
 many(new THREE.DodecahedronGeometry(.45,0),rock,70,d=>{d.scale.set(.4+r(),.35+r()*.8,.4+r());d.rotation.set(r()*3,r()*3,r()*3);});
 const weed=new THREE.ConeGeometry(.07,1,5);weed.translate(0,.5,0);many(weed,new THREE.MeshPhongMaterial({color:0x2a9a4a,emissive:0x0c3018}),260,d=>{d.scale.set(.6+r(),.4+r()*1.9,.35);d.rotation.set((r()-.5)*.35,r()*TAU,(r()-.5)*.35);});
 many(new THREE.TorusKnotGeometry(.16,.055,32,6),new THREE.MeshPhongMaterial({color:0xffffff,emissive:0x301418}),34,d=>{d.position.y+=.14;d.scale.setScalar(.6+r());},[0xff6070,0xff9a40,0xc060d0,0xffd060]);
 // a tall reef up the middle, so there is something for the fish to swim round
 for(let i=0;i<60;i++){const h=i/60,o=add(new THREE.DodecahedronGeometry(.5+(1-h)*1.1,0),rock,(r()-.5)*side*.22*(1.2-h),low+h*(top-low-.9),(r()-.5)*side*.22*(1.2-h));o.rotation.set(r()*3,r()*3,r()*3);
  if(i%3===0){const coral=add(new THREE.TorusKnotGeometry(.22,.07,40,6),new THREE.MeshPhongMaterial({color:[0xff6070,0xff9a40,0xc060d0,0xffd060][i%4],emissive:0x301418}),o.position.x*1.7,o.position.y+.3,o.position.z*1.7);coral.rotation.set(r()*3,r()*3,0);}}
 // the fish
 const count=112,fish=new THREE.InstancedMesh(fishGeo,new THREE.MeshPhongMaterial({color:0xffffff,emissive:0x2a2a2a,specular:0xffffff,shininess:90}),count),col=new THREE.Color(),list=[];
 for(let i=0;i<count;i++){const school=Math.floor(i/28);list.push({rad:half*(.5+.36*((school*.37)%1))+(r()-.5)*.9,y:low+.7+school*.75+(r()-.5)*.7,sp:(school%2?-1:1)*(.14+school*.04+r()*.04),ph:school*1.7+r()*1.1,s:.36+r()*.22+(school===3?.34:0)});fish.setColorAt(i,col.setHex([0xff8a20,0xffe040,0xc8d8ff,0xff5080][school]));}
 fish.frustumCulled=false;tank.add(fish);
 const bub=new Float32Array(200*3);for(let i=0;i<200;i++){const u=(r()*2-1)*(half-.4),w=(r()<.5?-1:1)*(side*.2+r()*half*.5),e=i%2;bub.set([e?u:w,low+r()*(top-low),e?w:u],i*3);}
 const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.BufferAttribute(bub,3));const bubbles=new THREE.Points(bg,new THREE.PointsMaterial({color:0xdff8ff,size:.07,map:dot,transparent:true,depthWrite:false}));bubbles.frustumCulled=false;tank.add(bubbles);
 // glass and the surface of the water
 const pane=document.createElement('canvas');pane.width=pane.height=256;const pq=pane.getContext('2d');pq.fillStyle='rgba(10,120,190,.3)';pq.fillRect(0,0,256,256);pq.fillStyle='rgba(255,255,255,.13)';pq.beginPath();pq.moveTo(40,0);pq.lineTo(100,0);pq.lineTo(30,256);pq.lineTo(0,256);pq.lineTo(0,120);pq.fill();pq.fillRect(150,0,10,256);
 const gm=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(pane),transparent:true,depthWrite:false});for(const [x,z,ry] of [[0,half,0],[0,-half,Math.PI],[half,0,Math.PI/2],[-half,0,-Math.PI/2]]){const o=add(new THREE.PlaneGeometry(side,top-low),gm,x,(top+low)/2,z);o.rotation.y=ry;}
 add(box(side-.2,.03,side-.2),new THREE.MeshBasicMaterial({color:0xaef0ff,transparent:true,opacity:.35,depthWrite:false}),0,top-.22,0);
 a.tank={fish,list,bg,bubbles,low,top};}
const fishDummy=new THREE.Object3D();
function swim(k,t,dt){const s=t*.001;k.list.forEach((f,i)=>{const at_=f.ph+s*f.sp,dir=Math.sign(f.sp);fishDummy.position.set(Math.cos(at_)*f.rad,f.y+Math.sin(s*.9+f.ph*3)*.16,Math.sin(at_)*f.rad);fishDummy.rotation.set(0,Math.atan2(-Math.sin(at_)*dir,Math.cos(at_)*dir)+Math.sin(s*9+i)*.14,0);fishDummy.scale.setScalar(f.s*1.5);fishDummy.updateMatrix();k.fish.setMatrixAt(i,fishDummy.matrix);});k.fish.instanceMatrix.needsUpdate=true;
 const p=k.bg.attributes.position;for(let i=0;i<p.count;i++){let y=p.getY(i)+dt*(.35+(i%5)*.08);if(y>k.top-.25)y=k.low+.2;p.setY(i,y);}p.needsUpdate=true;}

// ---------- playing ----------
const S={on:0,area:-1,idle:0,count:0,hint:0,done:0,wait:0,boxes:null,saved:''};
const key=id=>'aeroEpic'+id;
const has=i=>NET.got.includes(i);
function take(i){if(has(i))return;if(NET.online)NET.take=i;else NET.got.push(i);}
const stageOf=L=>{const k=L.areas.findIndex(a=>Array.from({length:a.count},(_,i)=>a.first+i).some(i=>!has(i)));return k<0?L.areas.length-1:k;};
function chime(){const q=sounds();if(q){q.hit('sine',660,660,.25,.25);q.hit('sine',990,990,.5,.25,.15);}hands.forEach(h=>buzz(h,.6));}
function goArea(L,k,quiet){const a=build(L,L.areas[k]);S.area=k;S.idle=0;S.hint=0;L.areas.forEach(q=>{if(q.g)q.g.visible=q===a;});
 const [x,z]=at(a,a.start),lairs=a.lairs.map(p=>at(a,p));
 NAVS[L.id]={x:a.ox,z:a.oz,w:Math.ceil(a.W),d:Math.ceil(a.W),s:1,pad:.2,boxes:a.boxes,start:[x,z],lairs};
 boxes.length=0;boxes.push(...a.boxes);S.boxes=a.boxes;cells=null;navLevel=0;low=tall=null;hunt.path=null;
 rig.position.set(x-head.x,renderingVR?-drop:0,z-head.z);vel.set(0,0,0);dropHands();
 // face down the longest open way
 const dirs=[[0,-1,0],[1,0,-Math.PI/2],[0,1,Math.PI],[-1,0,Math.PI/2]].map(([dx,dz,y])=>{let n=0;while(n<12&&a.rows[a.start[1]+dz*(n+1)]&&walk(a.rows[a.start[1]+dz*(n+1)][a.start[0]+dx*(n+1)]))n++;return[n,y];}).sort((p,q)=>q[0]-p[0]);if(!renderingVR)yaw=dirs[0][1];
 hunt.pos.set(lairs[0][0],0,lairs[0][1]);hunt.wait=14;hunt.safe=10;hunt.hold=0;
 S.bit=false;
 // the last hallway: it is already behind you, and it does not slow down
 hunt.chase=!!a.chase;if(a.chase){hunt.wait=2.5;hunt.safe=4;}
 if(!quiet)say(a.name.toUpperCase(),a.chase?'Do not look back. Run!':'Find '+a.count+' '+L.found,4);}
// the hum of the lights, drips, and your own feet in the water
let hum=null,drip=2,walked=0,was=null;
function humOn(on){if(on&&!hum&&audio){const gain=audio.createGain(),low=audio.createBiquadFilter();gain.gain.value=.012;low.type='lowpass';low.frequency.value=520;low.connect(gain);gain.connect(audio.destination);
  hum={gain,o:[120,121.3,240].map((f,i)=>{const o=audio.createOscillator();o.type=i<2?'sawtooth':'sine';o.frequency.value=f;o.connect(low);o.start();return o;})};}
 if(!on&&hum){hum.o.forEach(o=>o.stop());hum.gain.disconnect();hum=null;}}
function wet(dt,me){const q=sounds();if(!q)return;drip-=dt;if(drip<=0){drip=1.5+Math.random()*4;const f=900+Math.random()*900;q.hit('sine',f,f*.45,.14,.05);}
 const d=was?Math.hypot(me.x-was.x,me.z-was.z):0;was={x:me.x,z:me.z};if(d<1)walked+=d;if(walked>1.25){walked=0;q.hit('noise',0,0,.11,.08);}}
function leave(){hunt.chase=false;humOn(false);if(!S.on)return;const L=LEVELS[S.on];L.areas.forEach(a=>{if(a.g)a.g.visible=false;});S.on=0;S.area=-1;S.done=0;lamplighter.visible=false;flash.visible=false;effectsOff();}
function step(dt,t){const L=playing?LEVELS[level]:null;
 if(!L){leave();return;}
 // the tiled hall you go through first has its own walls
 if(L.id===11&&window.L37&&L37.on){leave();return;}
 if(S.on!==L.id){leave();S.on=L.id;S.wait=0;S.count=NET.got.length;let kept=[];try{kept=JSON.parse(localStorage.getItem(key(L.id)))||[];}catch(e){}S.kept=Array.isArray(kept)?kept:[];goArea(L,stageOf(L),true);}
 let a=L.areas[S.area];
 const where=rig.position.x+head.x;if(where<a.ox-8||where>a.ox+a.W+8){goArea(L,stageOf(L),true);a=L.areas[S.area];}
 a.g.visible=!(hunt.caught>0);
 if(boxes[0]!==a.boxes[0]){boxes.length=0;boxes.push(...a.boxes);cells=null;}
 // hide the old versions of these levels
 mallG.visible=egyptG.visible=dreamG.visible=sunG.visible=backG.visible=poolG.visible=false;items.visible=false;
 lamplighter.visible=L.id===12;
 // pick a long game up where you left it
 S.wait+=dt;if(S.wait>2.5&&!NET.got.length&&S.kept.length){if(NET.online)NET.resume=S.kept;else NET.got=S.kept.slice();S.kept=[];toast('Picking up where you left off');S.jump=true;}
 if(S.jump&&NET.got.length){S.jump=false;goArea(L,stageOf(L));a=L.areas[S.area];}
 const th=T[a.theme];
 if(hunt.caught<=0){scene.background.setHex(th.fog[0]);scene.fog.color.setHex(th.fog[0]);scene.fog.near=th.fog[1];scene.fog.far=th.fog[2];}
 FLICK.value=th.fire?1+Math.sin(t*.013)*.07+Math.sin(t*.031)*.05:(a.theme==='pool3'||a.theme==='pool4'||a.theme==='red'||a.theme==='garage'||a.theme==='station')&&Math.sin(t*.0017)>.93&&Math.sin(t*.06)>0?.25:1;
 const me=head.clone().add(rig.position);
 // the neighbourhood has no edge: walk off one side and you come in at the other
 if(a.wrap){const x=me.x-a.ox,z=me.z-a.oz;if(x<0||x>a.W||z<0||z>a.W){rig.position.x+=x<0?a.W:x>a.W?-a.W:0;rig.position.z+=z<0?a.W:z>a.W?-a.W:0;hands.forEach(h=>{h.anchor=null;});hunt.path=null;}}
 let got=0;a.things.forEach((o,n)=>{const i=a.first+n;if(has(i)){got++;o.visible=false;return;}o.visible=true;o.rotation.y=t*.0016+n;o.position.y=1.15+Math.sin(t*.003+n)*.08;
  if(hunt.caught<=0&&(Math.hypot(me.x-o.position.x,me.z-o.position.z)<1.3&&Math.abs(me.y-1.2)<2||renderingVR&&hands.some(h=>h.on&&h.mesh.position.distanceTo(o.position)<.6))){take(i);chime();burst(o.position.x,o.position.y,o.position.z,0xffe080,40,2.5);if(!NET.online)toast('You found '+L.items);}});
 if(NET.got.length!==S.count){if(NET.got.length>S.count){S.idle=0;try{localStorage.setItem(key(L.id),JSON.stringify(NET.got));}catch(e){}}S.count=NET.got.length;}
 // a gentle nudge when you have been lost for a while
 S.idle+=dt;if(S.idle>150){S.hint-=dt;if(S.hint<=0){S.hint=45;const left=a.things.filter((o,n)=>!has(a.first+n)).map(o=>o.position);const target=left.length?left.reduce((p,q)=>p.distanceTo(me)<q.distanceTo(me)?p:q):V(at(a,a.door)[0],1,at(a,a.door)[1]);
   const dx=target.x-me.x,dz=target.z-me.z,v=V(0,0,-1).applyQuaternion(renderingVR?headQ:cam.quaternion),side=v.x*dz-v.z*dx,front=v.x*dx+v.z*dz,dir=Math.abs(side)>Math.abs(front)?(side>0?'to your right':'to your left'):front>0?'ahead of you':'behind you';
   toast((left.length?'Something is ':'The way on is ')+Math.round(Math.hypot(dx,dz))+' m away, '+dir);}}
 const open=got===a.count;if(a.shown!==got+'|'+open){a.shown=got+'|'+open;a.sign.draw(open,got);if(open&&got===a.count&&S.idle<1&&!a.chase)say(a.k===L.areas.length-1?'THE EXIT IS OPEN':'THE WAY IS OPEN','Find the green light',4);}
 const [dx,dz]=at(a,a.door);
 if(open&&hunt.caught<=0&&Math.hypot(me.x-dx,me.z-dz)<1.4){if(a.k<L.areas.length-1){goArea(L,a.k+1);chime();return;}if(!S.done)take(L.total-1);}
 // out
 if(has(L.total-1)){if(!S.done){S.done=6;say('YOU MADE IT',L.win,5);coins(200,'finished '+L.chapter[0]);try{localStorage.removeItem(key(L.id));}catch(e){}if(L.unlock)unlock(L.unlock);}
  hunt.safe=5;S.done-=dt;if(S.done<=0){S.done=0;show(true);return;}}
 // moving pieces
 if(a.drift){const p=a.drift.p.geometry.attributes.position;for(let i=0;i<p.count;i++){let y=p.getY(i)+a.drift.up*dt;if(y>7)y-=7;if(y<0)y+=7;p.setY(i,y);}p.needsUpdate=true;a.drift.p.position.set(me.x,0,me.z);}
 if(a.tiles){const x=me.x-a.ox<a.W/2?-a.W:a.W,z=me.z-a.oz<a.W/2?-a.W:a.W;a.tiles[0].position.set(x,0,0);a.tiles[1].position.set(0,0,z);a.tiles[2].position.set(x,0,z);}
 // skip whatever the fog has swallowed
 if(a.far)for(const [o,c] of a.far){const m=o.userData.mid;o.visible=Math.hypot(m.x+(c?c.position.x:0)-me.x,m.z+(c?c.position.z:0)-me.z)<T[a.theme].fog[2]+22;}
 if(a.tank)swim(a.tank,t,dt);
 if(a.ripple){a.ripple[0].offset.set(t*.000014,t*.00001);a.ripple[1].offset.set(-t*.000011,t*.000017);}
 if(L.id===11){humOn(hunt.caught<=0);wet(dt,me);}
 // caught in the last hallway: it goes back behind you, not between you and the way out
 if(a.chase){if(hunt.caught>0)S.bit=true;else if(S.bit){S.bit=false;const [hx,hz]=at(a,a.lairs[0]);hunt.pos.set(hx,0,hz);hunt.wait=2.5;hunt.path=null;}}
 if(a.sky)a.sky.position.set(me.x,0,me.z);if(a.water)a.water.position.y=.14+Math.sin(t*.0016)*.03;if(a.swings)a.swings.forEach((s,i)=>s.position.z+=Math.cos(t*.0019+i)*dt*.25);
 effects(dt,t,L,a,me);
 // your flashlight in the endless street
 if(L.id===6){loadTorch();flash.visible=torchProp.visible=true;const q=renderingVR?headQ:cam.quaternion,dir=V(0,0,-1).applyQuaternion(q),from=me.clone().add(V(.2,-.17,-.42).applyQuaternion(q));torchProp.position.copy(from);torchProp.lookAt(from.clone().sub(dir));flash.position.copy(from);flash.target.position.copy(from).add(dir);flash.target.updateMatrixWorld();flash.intensity=1.6;}
 if(L.id===12)moveLamp(t,dt,me);}
window.EPIC={levels:LEVELS,state:S,step,has:n=>!!LEVELS[n],at,build,
 bounds(){const L=LEVELS[level];if(!L||S.area<0||window.L37&&L37.on)return null;const a=L.areas[S.area],e=a.wrap?3:0;return[a.ox-e,a.ox+a.W+e,a.oz-e,a.oz+a.W+e];},
 ceiling(){const L=LEVELS[level];if(!L||S.area<0||window.L37&&L37.on)return 0;return T[L.areas[S.area].theme].open?6:T[L.areas[S.area].theme].H-.3;}};
for(const L of Object.values(LEVELS)){CHAPTERS[L.id]=L.chapter;const a=L.areas[0];AREAS[L.id]=[a.ox+2,a.oz+2,a.W-4,a.W-4];
 NAVS[L.id]={x:a.ox,z:a.oz,w:1,d:1,s:1,boxes:[],start:[a.ox+5,0],lairs:[[a.ox+5,0]]};}
window.epicStep=step;
// (called after the monster has moved) keeps it out of the entrance hall
window.poolStep=()=>{if(playing&&level===11&&window.L37&&L37.on){hunt.safe=6;hunt.wait=8;L37.step();}};
const coins=(n,why)=>{STYLE.coins+=n;save_('aeroCoins',STYLE.coins);drawStyle();toast('+'+n+' coins: '+why);};
})();
