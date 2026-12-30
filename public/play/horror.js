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
// a mall: wide walkways, shops you can cut through, and a few that are boarded up
function mall(N,seed){const g=blank(N,'.'),r=seeded(seed),P=7;
 for(let by=0;by+P<N;by+=P)for(let bx=0;bx+P<N;bx+=P){const x0=bx+2,y0=by+2,n=P-2,skin='ABC'[Math.floor(r()*3)],kind=r();
  if(bx>=P&&bx<N-2*P&&by>=P&&by<N-2*P&&kind<.3){g[y0+2][x0+2]='p';continue;} // an open square with a fountain
  for(let j=0;j<n;j++)for(let i=0;i<n;i++)if(kind<.42||i===0||j===0||i===n-1||j===n-1)g[y0+j][x0+i]=skin;
  if(kind>=.42){const doors=[[2,0],[2,n-1],[0,2],[n-1,2]].sort(()=>r()-.5).slice(0,2+(r()<.35?1:0));for(const [i,j] of doors)g[y0+j][x0+i]='.';
   if(r()<.7){g[y0+2][x0+2]='o';}}}
 for(let k=0;k<N;k++)g[0][k]=g[N-1][k]=g[k][0]=g[k][N-1]='#';
 // long rows of hoardings, so the walkways are not one open floor
 for(let n=0;n<N*1.6;n++){const x=1+Math.floor(r()*(N-4)),y=1+Math.floor(r()*(N-4)),dx=r()<.5?1:0;for(let k=0;k<3;k++)if(g[y+k*(1-dx)][x+k*dx]==='.')g[y+k*(1-dx)][x+k*dx]='#';}
 return g;}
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
 12:{items:'a radio part',found:'radio parts',areas:[area('The Red House',maze(31,83,.3,9),2.8,'red',5),area('The Drowned Station',maze(29,89,.5,14),3.6,'station',5),area('The Snow Playground',playground(41,97),3.4,'snow',5)],
  chapter:['Chapter 5: The Red Signal','A red light comes on in the hall. Under the house there is a station on the sea floor, and above it a playground where it is always night. Something tall carries the red light.','Build the radio: 5 parts in each place.'],win:'Someone answers the radio'}};
for(const [id,L] of Object.entries(LEVELS)){L.id=+id;let n=0;L.areas.forEach((a,k)=>{a.k=k;a.first=n;n+=a.count;a.N=a.rows.length;a.W=a.N*a.cell;a.ox=600+k*260;a.oz=-a.W/2;});L.total=n+1;}

// where things go: as far from the start and from each other as the plan allows
const walk=c=>c==='.';
function plan(a){if(a.open)return;const {N,rows}=a,near=(i,j)=>[[1,0],[-1,0],[0,1],[0,-1]].map(([x,y])=>a.wrap?[(i+x+N)%N,(j+y+N)%N]:[i+x,j+y]).filter(([x,y])=>x>=0&&y>=0&&x<N&&y<N&&walk(rows[y][x]));
 const from=seeds=>{const d=new Int32Array(N*N).fill(-1),q=seeds.slice();for(const [i,j] of q)d[j*N+i]=0;for(const [i,j] of q)for(const [x,y] of near(i,j))if(d[y*N+x]<0){d[y*N+x]=d[j*N+i]+1;q.push([x,y]);}return{d,q};};
 let start;for(let j=1;j<N&&!start;j++)for(let i=1;i<N;i++)if(walk(rows[j][i])&&near(i,j).length){start=[i,j];break;}
 // keep to the part you can reach
 let reach=from([start]).q;if(reach.length<N*N*.2){for(let j=N-2;j>0;j--)for(let i=1;i<N-1;i++){if(!walk(rows[j][i]))continue;const q=from([[i,j]]).q;if(q.length>reach.length){reach=q;start=[i,j];}}}
 const taken=[start],pick=()=>{const {d}=from(taken);let best=reach[0],far=-1;for(const [i,j] of reach)if(d[j*N+i]>far){far=d[j*N+i];best=[i,j];}taken.push(best);return best;};
 a.start=start;a.door=pick();a.spots=Array.from({length:a.count},pick);a.lairs=Array.from({length:4},pick);a.open=reach;a.dist=from;}
const at=(a,[i,j])=>[a.ox+(i+.5)*a.cell,a.oz+(j+.5)*a.cell];

// ---------- looks ----------
const pics=new Map();
function paint(key,draw,rx=1,ry=1){if(!pics.has(key)){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),r=seeded(key.length*97+key.charCodeAt(0));draw(g,r);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;pics.set(key,t);}
 const t=pics.get(key).clone();t.repeat.set(rx,ry);t.needsUpdate=true;return t;}
const fill=(g,c,x=0,y=0,w=256,h=256)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
const speck=(g,r,n,light=.14,dark=.2)=>{for(let i=0;i<n;i++)fill(g,r()<.5?'rgba(0,0,0,'+dark*r()+')':'rgba(255,255,255,'+light*r()+')',r()*256,r()*256,1+r()*3,1+r()*3);};
const tiles=(base,line,n=4)=>(g,r)=>{fill(g,base);const s=256/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++){fill(g,'rgba('+(r()<.5?'0,0,0,':'255,255,255,')+r()*.12+')',i*s,j*s,s,s);}g.strokeStyle=line;g.lineWidth=3;for(let i=0;i<=n;i++){g.beginPath();g.moveTo(i*s,0);g.lineTo(i*s,256);g.moveTo(0,i*s);g.lineTo(256,i*s);g.stroke();}speck(g,r,500);};
const shop=(wall,glow,name)=>(g,r)=>{fill(g,wall);speck(g,r,700);fill(g,'#1a1220',18,86,220,150);const k=g.createLinearGradient(0,86,0,236);k.addColorStop(0,glow);k.addColorStop(1,'#120c18');fill(g,k,26,94,204,134);
 for(let i=0;i<5;i++){fill(g,'rgba(10,6,14,.75)',34+i*40,150+r()*30,24,80);g.beginPath();g.arc(46+i*40,140+r()*30,11,0,7);g.fill();}fill(g,'#2b2030',126,94,5,134);
 fill(g,'#fff2c8',30,24,196,44);g.fillStyle='#6a1b3a';g.font='bold 30px Game,system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(name,128,47,184);fill(g,'#00000055',0,244,256,12);};
const brick=(base,mortar)=>(g,r)=>{fill(g,mortar);for(let j=0;j<8;j++)for(let i=-1;i<4;i++){const x=i*86+(j%2)*43,y=j*32;fill(g,base,x+2,y+2,82,28);fill(g,'rgba('+(r()<.5?'0,0,0,':'255,235,190,')+r()*.2+')',x+2,y+2,82,28);}speck(g,r,1800,.16,.25);};
const glyphs=(base,ink)=>(g,r)=>{brick(base,'#3a2a18')(g,r);g.strokeStyle=ink;g.lineWidth=4;for(let i=0;i<4;i++)for(let j=0;j<3;j++){const x=36+i*62,y=66+j*56,k=Math.floor(r()*4);g.beginPath();
 if(k===0){g.arc(x,y-10,8,0,7);g.moveTo(x,y-2);g.lineTo(x,y+18);g.moveTo(x-11,y+4);g.lineTo(x+11,y+4);}else if(k===1){g.moveTo(x-15,y);g.quadraticCurveTo(x,y-14,x+15,y);g.quadraticCurveTo(x,y+12,x-15,y);g.moveTo(x+4,y);g.arc(x,y,4,0,7);}
 else if(k===2){for(let n=0;n<3;n++){g.moveTo(x-14,y-8+n*9);g.lineTo(x-7,y-13+n*9);g.lineTo(x,y-8+n*9);g.lineTo(x+7,y-13+n*9);g.lineTo(x+14,y-8+n*9);}}else{g.ellipse(x,y,9,16,0,0,7);g.moveTo(x-16,y-6);g.lineTo(x+16,y-6);}g.stroke();}};
const house=(wall,trim)=>(g,r)=>{fill(g,wall);for(let y=0;y<256;y+=18)fill(g,'rgba(0,0,0,.22)',0,y,256,3);speck(g,r,500);fill(g,trim,70,66,116,104);fill(g,r()<.5?'#ffd98a':'#141c2c',78,74,100,88);fill(g,trim,125,74,6,88);fill(g,trim,78,115,100,6);fill(g,'#00000066',0,236,256,20);};
const aero=(a,b)=>(g,r)=>{const k=g.createLinearGradient(0,0,0,256);k.addColorStop(0,a);k.addColorStop(1,b);fill(g,k);
 for(let i=0;i<14;i++){const x=r()*256,y=r()*200,s=6+r()*22;g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=2;g.beginPath();g.arc(x,y,s,0,7);g.stroke();g.fillStyle='rgba(255,255,255,.8)';g.beginPath();g.arc(x-s*.35,y-s*.35,s*.18,0,7);g.fill();}
 g.fillStyle='rgba(255,255,255,.22)';g.beginPath();g.moveTo(0,40);g.bezierCurveTo(80,0,160,90,256,30);g.lineTo(256,0);g.lineTo(0,0);g.fill();g.fillStyle='rgba(90,200,70,.85)';g.beginPath();g.moveTo(0,232);g.bezierCurveTo(70,190,150,260,256,212);g.lineTo(256,256);g.lineTo(0,256);g.fill();};
const tank=(g,r)=>{const k=g.createLinearGradient(0,0,0,256);k.addColorStop(0,'#7ff0ff');k.addColorStop(1,'#04507a');fill(g,k);for(let i=0;i<7;i++){const x=r()*230+12,y=r()*200+25,s=9+r()*14,d=r()<.5?-1:1;g.fillStyle=['#ff9a2a','#ffe23a','#ff5fa0','#e8f6ff'][i%4];g.beginPath();g.ellipse(x,y,s,s*.55,0,0,7);g.fill();g.beginPath();g.moveTo(x-d*s*.8,y);g.lineTo(x-d*s*1.7,y-s*.6);g.lineTo(x-d*s*1.7,y+s*.6);g.fill();g.fillStyle='#021018';g.beginPath();g.arc(x+d*s*.55,y-s*.1,2,0,7);g.fill();}
 g.strokeStyle='rgba(20,60,30,.8)';g.lineWidth=6;for(let x=20;x<256;x+=44){g.beginPath();g.moveTo(x,256);g.bezierCurveTo(x-18,220,x+20,190,x+r()*14,150+r()*40);g.stroke();}fill(g,'#0b1c26',0,0,256,12);fill(g,'#0b1c26',0,244,256,12);fill(g,'#0b1c26',0,0,10,256);fill(g,'#0b1c26',246,0,10,256);};
const sea=(g,r)=>{const k=g.createLinearGradient(0,0,0,256);k.addColorStop(0,'#8ff6ff');k.addColorStop(1,'#0a7896');fill(g,'#1a1c14');fill(g,k,14,48,228,164);for(let i=0;i<5;i++){const x=40+r()*170,y=70+r()*110,s=7+r()*12;g.fillStyle='rgba(8,50,70,.75)';g.beginPath();g.ellipse(x,y,s*1.4,s*.6,0,0,7);g.fill();g.beginPath();g.moveTo(x-s,y);g.lineTo(x-s*2.2,y-s*.7);g.lineTo(x-s*2.2,y+s*.7);g.fill();}
 for(const x of [14,128,242]){fill(g,'#20261c',x-7,40,14,180);for(let y=56;y<210;y+=30){g.fillStyle='#0c100a';g.beginPath();g.arc(x,y,4,0,7);g.fill();}}fill(g,'#20261c',0,40,256,12);fill(g,'#20261c',0,208,256,14);speck(g,r,900,.08,.35);};
const rust=(g,r)=>{fill(g,'#2a2c22');speck(g,r,3500,.1,.4);for(let i=0;i<40;i++)fill(g,'rgba(120,70,20,'+r()*.35+')',r()*256,r()*200,3+r()*9,20+r()*60);fill(g,'#161810',0,30,256,14);fill(g,'#161810',0,214,256,14);for(let x=12;x<256;x+=32){g.fillStyle='#6a6450';g.beginPath();g.arc(x,37,3,0,7);g.arc(x,221,3,0,7);g.fill();}};
const paper=(g,r)=>{fill(g,'#8a5a56');for(let x=0;x<256;x+=32)fill(g,'rgba(40,0,0,.25)',x,0,10,256);speck(g,r,2500,.08,.25);fill(g,'#3a1c1a',0,200,256,56);fill(g,'#5a2c28',0,196,256,8);for(let i=0;i<5;i++)fill(g,'rgba(20,0,0,'+r()*.3+')',r()*240,r()*190,3,10+r()*50);};
const concrete=(g,r)=>{fill(g,'#7d7f84');speck(g,r,4000,.15,.3);for(let i=0;i<8;i++)fill(g,'rgba(20,20,25,'+r()*.25+')',r()*256,r()*180,2,20+r()*80);fill(g,'#d9b11e',0,176,256,26);for(let x=-30;x<260;x+=40){g.fillStyle='#1a1a1a';g.beginPath();g.moveTo(x,202);g.lineTo(x+20,202);g.lineTo(x+46,176);g.lineTo(x+26,176);g.fill();}};
const planks=(g,r)=>{fill(g,'#5a3a22');for(let x=0;x<256;x+=32){fill(g,'rgba('+(r()<.5?'0,0,0,':'255,220,170,')+r()*.18+')',x,0,30,256);fill(g,'#2a180c',x+30,0,2,256);}speck(g,r,900);};
const snowy=(g,r)=>{fill(g,'#dfe6ef');speck(g,r,3000,.5,.12);for(let i=0;i<30;i++){g.fillStyle='rgba(120,140,170,.22)';g.beginPath();g.ellipse(r()*256,r()*256,6+r()*12,4+r()*6,r()*3,0,7);g.fill();}};
const grass=(g,r)=>{fill(g,'#1d2a1c');speck(g,r,5000,.08,.35);};
const bars=(g,r)=>{g.clearRect(0,0,256,256);for(let x=10;x<256;x+=36)fill(g,'#6a4a2c',x,40,16,216);fill(g,'#54381f',0,86,256,14);fill(g,'#54381f',0,190,256,14);};
const T={
 mall:{H:6,lamp:9,amb:.5,power:2.2,lc:0xffe6f0,fog:[0x241423,8,70],floor:['t1',tiles('#c9a9b4','#8a6a76',4)],ceil:['t2',tiles('#4a3a4a','#2a2030',4)],
  walls:{'#':['m0',brick('#c98a9a','#7a4a5a')],A:['m1',shop('#d9a9b6','#ff9ad0','PIXEL ARCADE')],B:['m2',shop('#9fc9bc','#9affd8','CD PALACE')],C:['m3',shop('#a9bde0','#8ab8ff','TOY PLANET')]},decor:['couch','bench','bin','lamp','bush']},
 mall2:{H:6,lamp:11,amb:.38,power:2,lc:0xe0e8ff,fog:[0x14142a,7,60],floor:['t3',tiles('#8f9ec4','#4a5680',4)],ceil:['t2',tiles('#4a3a4a','#2a2030',4)],
  walls:{'#':['m4',brick('#8a92c0','#4a4a70')],A:['m5',shop('#c9b48a','#ffd98a','FOOD COURT')],B:['m6',shop('#b69ac9','#d89aff','DREAM BEDS')],C:['m7',shop('#c99a8a','#ffa88a','PHOTO BOOTH')]},decor:['armchair','bench','crates','lamp','bin']},
 garage:{H:3.6,lamp:12,amb:.24,power:2.2,lc:0xfff0c0,fog:[0x07070a,5,44],floor:['t4',tiles('#46484e','#2a2c30',2)],ceil:['t5',concrete],walls:{'#':['g0',concrete]},decor:['car1','car2','car3','barrel','dumpster','barrels']},
 tomb:{H:4,lamp:11,amb:.3,power:2.4,lc:0xffa040,fire:true,fog:[0x120a04,5,40],floor:['s0',brick('#8a7050','#3a2c1c')],ceil:['s1',brick('#6a5438','#2a1e10')],walls:{'#':['s2',glyphs('#b08a58','#2c1a08')]},decor:['skull','ribcage','candles','barrel']},
 tomb2:{H:4.4,lamp:12,amb:.26,power:2.4,lc:0xffb460,fire:true,fog:[0x100804,5,40],floor:['s0',brick('#8a7050','#3a2c1c')],ceil:['s1',brick('#6a5438','#2a1e10')],walls:{'#':['s3',glyphs('#9a6a48','#f0c860')]},decor:['column','candles','chest','skull']},
 crypt:{H:3.8,lamp:13,amb:.24,power:2.2,lc:0x60e0c0,water:0x1a6a5a,fog:[0x03100e,4,36],floor:['s4',brick('#4a6458','#1c2c28')],ceil:['s5',brick('#38483c','#14201a')],walls:{'#':['s6',glyphs('#5a7c6a','#0c2018')]},decor:['coffin','ribcage','skull','column']},
 gold:{H:5,lamp:10,amb:.36,power:2,lc:0xffd860,fire:true,fog:[0x1a1004,7,50],floor:['s7',tiles('#b08a2c','#5a4210',4)],ceil:['s8',brick('#5a3a18','#241606')],walls:{'#':['s9',glyphs('#d0a840','#4a2c04')]},decor:['chest','pillar','column','candles']},
 king:{H:6,lamp:12,amb:.24,power:2.6,lc:0xff5030,fire:true,fog:[0x140402,6,44],floor:['s10',tiles('#4a2420','#1a0808',4)],ceil:['s11',brick('#2a1410','#0c0404')],walls:{'#':['s12',glyphs('#8a4438','#f4d070')]},decor:['coffin','pillar','candles','skull','chest']},
 night:{H:5,open:true,lamp:18,amb:.2,power:2.6,lc:0xffd890,fog:[0x0b0e1e,6,52],floor:['h0',grass],walls:{'#':['h1',house('#6a5a7a','#d8d0e0')],A:['h2',house('#b06a7a','#f0e0d8')],B:['h3',house('#5a8a8a','#e0f0ec')],C:['h4',house('#a89058','#f4ecd0')],f:['h5',bars,2.2]},decor:['bench','bin','hydrant','bush','streetlight','couch','armchair','lamp','car1','car2'],trees:['pine','pine2','deadtree']},
 aero1:{H:6,lamp:9,amb:.78,power:1.3,lc:0xd8fbff,fog:[0x9fdcf4,14,85],floor:['a0',tiles('#8fdcee','#e8ffff',4)],ceil:['a1',tiles('#e8fbff','#9fd8f0',2)],walls:{A:['a2',aero('#38b8f0','#d8f8ff')],G:['a3',tank]},decor:['bush','couch','bench','bush'],bubbles:true},
 aero2:{H:6,lamp:9,amb:.72,power:1.3,lc:0xf0ffd8,fog:[0xbfeccb,14,80],floor:['a4',tiles('#79c95c','#d8ffc8',4)],ceil:['a5',tiles('#f0fff0','#a8e0b0',2)],walls:{A:['a6',aero('#58d8b0','#f0fff0')],G:['a3',tank]},decor:['bush','pine2','bush','bench'],bubbles:true},
 aero3:{H:6,lamp:9,amb:.66,power:1.4,lc:0xe8e0ff,fog:[0xbcc4f4,12,72],floor:['a7',tiles('#9aa8ee','#f0f0ff',4)],ceil:['a8',tiles('#f4f0ff','#b8b0e8',2)],walls:{A:['a9',aero('#8a80f0','#f4e8ff')],G:['a3',tank]},decor:['armchair','lamp','bush','couch'],bubbles:true},
 red:{H:3.2,lamp:11,amb:.1,power:2.3,lc:0xff1818,fog:[0x0c0001,3,30],floor:['r0',planks],ceil:['r1',(g,r)=>{fill(g,'#8a6260');speck(g,r,2000,.1,.2);}],walls:{'#':['r2',paper]},decor:['armchair','lamp','candles','couch','crates']},
 station:{H:5,lamp:14,amb:.16,power:1.9,lc:0x50e8e0,fog:[0x02141a,5,42],floor:['w0',rust],ceil:['w1',rust],walls:{'#':['w2',rust],W:['w3',sea]},decor:['barrel','crates','barrels'],pipes:true},
 snow:{H:4,open:true,sky:'orange',lamp:22,amb:.34,power:1.9,lc:0xffa050,fog:[0x2a0d04,8,60],floor:['n0',snowy],walls:{f:['n1',bars,2]},decor:['bench','streetlight'],trees:['pine','pine2','deadtree'],play:true,snowfall:true}};

// ---------- building an area ----------
// the light is worked out per pixel: lamps on a grid, soft shade where walls meet, and your own small lantern
function light(m,th,a,occ){m.onBeforeCompile=s=>{Object.assign(s.uniforms,{occMap:{value:occ},aBox:{value:new THREE.Vector4(a.ox,a.oz,a.W,a.W)},lampC:{value:new THREE.Color(th.lc)},lp:{value:new THREE.Vector4(th.lamp,th.H,th.amb,th.power)},flick:FLICK});
  s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvec4 wp=vec4(transformed,1.0);\n#ifdef USE_INSTANCING\nwp=instanceMatrix*wp;\n#endif\nvW=(modelMatrix*wp).xyz;');
  s.fragmentShader='varying vec3 vW;uniform sampler2D occMap;uniform vec4 aBox;uniform vec3 lampC;uniform vec4 lp;uniform float flick;\n'+s.fragmentShader.replace('#include <tonemapping_fragment>',`
  { float o=texture2D(occMap,fract((vW.xz-aBox.xy)/aBox.zw)).r;
    vec2 q=mod(vW.xz-aBox.xy,lp.x)-lp.x*0.5;
    float d=length(vec3(q.x,(lp.y*0.92-vW.y)*0.7,q.y));
    float near=length(vW-cameraPosition);
    vec3 l=vec3(lp.z)+lampC*lp.w*flick/(1.0+0.12*d*d)+vec3(0.55,0.5,0.45)/(1.0+0.2*near*near);
    float ao=(vW.y<0.05||vW.y>lp.y-0.05)?1.0-0.55*smoothstep(0.05,0.6,o):mix(0.5,1.0,smoothstep(0.0,0.9,vW.y));
    vec3 hdr=gl_FragColor.rgb*l*ao*0.85; gl_FragColor.rgb=clamp((hdr*(2.51*hdr+0.03))/(hdr*(2.43*hdr+0.59)+0.14),0.0,1.0); }
  #include <tonemapping_fragment>`);};return m;}
const FLICK={value:1};
let parts=null,partsAsked=false;const waiting=[];
function props(fn){if(parts)return fn();waiting.push(fn);if(partsAsked)return;partsAsked=true;loader.load('models/props.glb',g=>{parts={};g.scene.children.forEach(o=>parts[o.name]=o);waiting.splice(0).forEach(f=>f());},undefined,e=>{partsAsked=false;console.error('Props failed to load',e);});}
const DECOR={car1:1.5,car2:1.6,car3:1.5,couch:1.2,armchair:1.2,bench:.8,bin:1,lamp:2.2,bush:1.1,crates:1.6,barrel:1.3,barrels:1.4,dumpster:1.7,hydrant:.8,streetlight:5,pine:8,pine2:6,deadtree:6,column:3.4,pillar:4,skull:.45,ribcage:.6,candles:.9,chest:1,coffin:.9};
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
 const faces={};const open=(i,j)=>a.wrap?!solidCell(rows[(j+N)%N][(i+N)%N]):i>=0&&j>=0&&i<N&&j<N&&!solidCell(rows[j][i]);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const c=rows[j][i];if(!solidCell(c))continue;let key=wallChar(c);
  // some walls of the station are windows onto the sea
  if(a.theme==='station'&&(i*7+j*3)%4===0)key='W';
  const h=th.walls[key][2]||H,f=faces[key]||(faces[key]={pos:[],uv:[],h}),x=ox+i*C,z=oz+j*C;
  const quad=(ax,az,bx,bz)=>{for(const [px,py,pz,u,v] of [[ax,0,az,0,0],[bx,0,bz,1,0],[bx,h,bz,1,1],[ax,0,az,0,0],[bx,h,bz,1,1],[ax,h,az,0,1]]){f.pos.push(px,py,pz);f.uv.push(u,v);}};
  if(open(i-1,j))quad(x,z,x,z+C);if(open(i+1,j))quad(x+C,z+C,x+C,z);if(open(i,j-1))quad(x+C,z,x,z);if(open(i,j+1))quad(x,z+C,x+C,z+C);
  for(const k of [1.2,.8,.5,.25])o.fillRect((i*C-k)*P,(j*C-k)*P,(C+k*2)*P,(C+k*2)*P);}
 const fixed=[];
 for(const [key,f] of Object.entries(faces)){const [name,draw,h]=th.walls[key],geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(f.pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(f.uv,2));
  const w=new THREE.Mesh(geo,mat(name,draw,1,1,draw===bars?{transparent:false,alphaTest:.5}:{}));g.add(w);fixed.push(w);}
 const flat=(m,y,w=W)=>{const p=new THREE.Mesh(new THREE.PlaneGeometry(w,w),m);p.rotation.x=-Math.PI/2;p.position.set(ox+W/2,y,oz+W/2);g.add(p);return p;};
 const big=a.wrap?W*2:W;if(th.open||L.id===5){g.add(terrain(L,a,th,occ,mat(th.floor[0],th.floor[1],1,1)));}else flat(mat(th.floor[0],th.floor[1],big/3.2,big/3.2),0,big);
 if(th.ceil)flat(mat(th.ceil[0],th.ceil[1],W/3.2,W/3.2),H);
 if(th.water){const w=flat(new THREE.MeshBasicMaterial({color:th.water,transparent:true,opacity:.45,depthWrite:false}),.14);a.water=w;}
 // lamps and their glow
 const spots=[];for(let x=th.lamp/2;x<W;x+=th.lamp)for(let z=th.lamp/2;z<W;z+=th.lamp){const c=rows[Math.floor(z/C)][Math.floor(x/C)];if(!solidCell(c))spots.push([ox+x,oz+z]);}
 if(!th.open&&spots.length){const m=new THREE.InstancedMesh(new THREE.BoxGeometry(th.fire?.3:1.3,.12,th.fire?.3:1.3),new THREE.MeshBasicMaterial({color:th.lc,toneMapped:false}),spots.length),d=new THREE.Object3D();
  spots.forEach(([x,z],i)=>{d.position.set(x,th.fire?H*.8:H-.08,z);d.updateMatrix();m.setMatrixAt(i,d.matrix);});m.frustumCulled=false;g.add(m);}
 for(const [x,z] of spots.filter((s,i)=>spots.length<90||i%2===0))bloomAt(g,x,th.fire?H*.82:th.open?4.6:H-.4,z,th.open?3:2.6,th.lc,.5);
 // things standing about
 const things=[];const thing=(name,x,z,h,ry,solid)=>{things.push({name,x,z,h,ry});if(solid){const s=PROPS[name],k=h/s[1],w=Math.min(C*.45,Math.max(s[0],s[2])*k/2*.8);boxes3.push(new THREE.Box3(V(x-w,0,z-w),V(x+w,Math.min(h,2.4),z+w)));}};
 const keep=new Set([a.start,a.door,...a.spots].map(p=>p.join()));
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const c=rows[j][i],x=ox+(i+.5)*C,z=oz+(j+.5)*C;if(keep.has(i+','+j))continue;
  if(c==='o'){const n=th.decor[Math.floor(r()*th.decor.length)];thing(n,x,z,DECOR[n],r()*TAU,true);}
  if(c==='t'){const n=th.trees[Math.floor(r()*th.trees.length)];thing(n,x,z,DECOR[n],r()*TAU,false);boxes3.push(new THREE.Box3(V(x-.5,0,z-.5),V(x+.5,2.4,z+.5)));}
  if(c==='p'){const pot=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.3,.7,24),new THREE.MeshBasicMaterial({color:0xe8f4ff}));pot.position.set(x,.35,z);g.add(pot);const water=new THREE.Mesh(new THREE.CircleGeometry(1,24),new THREE.MeshBasicMaterial({color:0x35c8f0}));water.rotation.x=-Math.PI/2;water.position.set(x,.72,z);g.add(water);
   const ball=new THREE.Mesh(new THREE.SphereGeometry(.55,24,18),new THREE.MeshPhongMaterial({color:0x6adcff,specular:0xffffff,shininess:160,transparent:true,opacity:.7,emissive:0x0a3850}));ball.position.set(x,1.7,z);g.add(ball);boxes3.push(new THREE.Box3(V(x-1,0,z-1),V(x+1,2.4,z+1)));}
  // small things against the walls
  if(c==='.'&&r()<(a.theme==='snow'?.008:.05)){const side=[[1,0],[-1,0],[0,1],[0,-1]].filter(([dx,dz])=>rows[j+dz]&&rows[j+dz][i+dx]&&solidCell(rows[j+dz][i+dx]));if(side.length!==1)continue;const [dx,dz]=side[0],n=th.decor[Math.floor(r()*th.decor.length)];if(/car|dumpster|street/.test(n)&&C<3.5)continue;thing(n,x+dx*C*.32,z+dz*C*.32,DECOR[n],Math.atan2(-dx,-dz),false);}}
 const loose=clutter(L,a,th,occ,r);g.add(loose);a.broken=breakables(L,a,th,occ,r);g.add(a.broken.m);
 props(()=>{const by=new Map();const packs=new Map(),CH=30,far=a.far=[];
 for(const t of things){const src=parts[t.name];if(!src)continue;const o=src.clone(true),k=t.h/PROPS[t.name][1];o.position.set(t.x,0,t.z);o.rotation.set(0,t.ry,0);o.scale.setScalar(k);o.updateMatrixWorld(true);
  const cx=Math.floor((t.x-ox)/CH),cz=Math.floor((t.z-oz)/CH);
  o.traverse(m=>{if(!m.isMesh)return;const id=m.geometry.uuid+m.material.uuid+cx+','+cz;let q=packs.get(id);if(!q)packs.set(id,q={geo:m.geometry,mat:m.material,cx,cz,list:[]});q.list.push(m.matrixWorld.clone());});}
 // every copy of a prop in one patch of the map is one draw call
 for(const q of packs.values()){let m=by.get(q.mat);if(!m){m=light(new THREE.MeshBasicMaterial({map:q.mat.map,color:q.mat.color}),th,a,occ);by.set(q.mat,m);}
  const geo=new THREE.BufferGeometry();geo.index=q.geo.index;for(const [n,at_] of Object.entries(q.geo.attributes))geo.setAttribute(n,at_);
  geo.boundingSphere=new THREE.Sphere(V(ox+(q.cx+.5)*CH,3,oz+(q.cz+.5)*CH),CH*.75+6);
  const o=new THREE.InstancedMesh(geo,m,q.list.length);q.list.forEach((w,n)=>o.setMatrixAt(n,w));o.castShadow=!a.wrap;o.userData.mid=geo.boundingSphere.center;g.add(o);fixed.push(o);far.push([o,null]);}
  // the street carries on past its own edge: copies that step round with you
  if(a.wrap)a.tiles=[0,1,2].map(()=>{const c=new THREE.Group();fixed.forEach(o=>{if(!o.isInstancedMesh)return c.add(o.clone());const n=new THREE.InstancedMesh(o.geometry,o.material,o.count);n.instanceMatrix=o.instanceMatrix;c.add(n);if(o.userData.mid){n.userData.mid=o.userData.mid;far.push([n,c]);}});const l=new THREE.InstancedMesh(loose.geometry,loose.material,loose.count);l.instanceMatrix=loose.instanceMatrix;l.frustumCulled=false;c.add(l);g.add(c);return c;});});
 // the playground from the photo: slides, climbing arches and swings
 if(th.play){const tube=(pts,color,rad)=>{const m=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V(...p))),24,rad,8,false),light(new THREE.MeshBasicMaterial({color}),th,a,occ));g.add(m);};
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
  const beam=bloomAt(g,x,2.8,z,4,0xff4040,.7);a.sign={beam,draw(open,got){fill2(q,open?'#0c6a30':'#4a0a14');q.fillStyle='#fff';q.textAlign='center';q.textBaseline='middle';q.font='bold 46px Game,system-ui';q.fillText(last?'EXIT':a.theme.startsWith('aero')?'LIFT':'ONWARD',128,70,236);q.font='bold 34px Game,system-ui';q.fillText(open?'WALK IN':'LOCKED',128,160);q.font='28px Game,system-ui';q.fillText(got+' / '+a.count,128,230);t.needsUpdate=true;beam.material.color.setHex(open?0x40ff80:0xff4040);}};}
 // what you are looking for
 a.things=a.spots.map((p,i)=>{const [x,z]=at(a,p),o=relic(['key',0,1,2][(L.id+i)%4]);if(L.id===3)o.copy(relic('key'));bloomAt(o,0,0,0,1.6,[0xffe080,0x80f0ff,0xff90d0,0x90ff90][(a.k+i)%4],.7);o.position.set(x,1.15,z);g.add(o);return o;});
 occ.needsUpdate=true;return a;}
function fill2(q,c){q.fillStyle=c;q.fillRect(0,0,256,320);q.strokeStyle='#ffffffaa';q.lineWidth=8;q.strokeRect(8,8,240,304);}

// ---------- chapter 5's monster: tall, thin, carrying the red light ----------
const lamplighter=new THREE.Group();lamplighter.visible=false;monster.add(lamplighter);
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
function clutter(L,a,th,occ,r){const kinds={night:[new THREE.ConeGeometry(.05,.3,4),0x2f5a34,1100,.12],snow:[new THREE.IcosahedronGeometry(.12,0),0xe8f0ff,1400,.03]};
 const byLevel={3:[new THREE.BoxGeometry(.22,.008,.16),0xd8d4c4,500,.02],5:[new THREE.DodecahedronGeometry(.07,0),0xb89058,1100,.03],8:[new THREE.ConeGeometry(.04,.2,5),0x58c848,900,.08],12:[new THREE.BoxGeometry(.14,.02,.1),0x6a4038,500,.02]};
 const [geo,color,count,y]=kinds[a.theme]||byLevel[L.id],m=new THREE.InstancedMesh(geo,light(new THREE.MeshBasicMaterial({color}),th,a,occ),count),d=new THREE.Object3D();
 let n=0;for(let tries=0;n<count&&tries<count*4;tries++){const x=r()*a.W,z=r()*a.W;if(!walk(a.rows[Math.floor(z/a.cell)][Math.floor(x/a.cell)]))continue;
  d.position.set(a.ox+x,y,a.oz+z);d.rotation.set((r()-.5)*.5,r()*TAU,(r()-.5)*.5);d.scale.setScalar(.5+r());d.updateMatrix();m.setMatrixAt(n++,d.matrix);}
 m.count=n;m.frustumCulled=false;return m;}
// things that smash when you (or the monster) walk into them
function breakables(L,a,th,occ,r){const snow=a.theme==='snow'||a.theme==='night',kind=snow?[new THREE.SphereGeometry(.34,12,9),0xf0f4ff]:L.id===5?[new THREE.LatheGeometry([[0,0],[.2,0],[.32,.22],[.3,.45],[.14,.6],[.18,.7],[0,.7]].map(q=>new THREE.Vector2(...q)),14),0xc87848]:L.id===8||a.theme==='station'?[new THREE.SphereGeometry(.3,18,13),0x80e0ff]:[new THREE.BoxGeometry(.55,.55,.55),0x9a6a3a];
 const up=L.id===5?0:.3,glass=L.id===8||a.theme==='station',keep=new Set([a.start,a.door,...a.spots].map(q=>q.join())),spots=[];
 for(let tries=0;spots.length<45&&tries<4000;tries++){const i=1+Math.floor(r()*(a.N-2)),j=1+Math.floor(r()*(a.N-2));if(!walk(a.rows[j][i])||keep.has(i+','+j))continue;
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
 if(!quiet)say(a.name.toUpperCase(),'Find '+a.count+' '+L.found,4);}
function leave(){if(!S.on)return;const L=LEVELS[S.on];L.areas.forEach(a=>{if(a.g)a.g.visible=false;});S.on=0;S.area=-1;S.done=0;lamplighter.visible=false;flash.visible=false;effectsOff();}
function step(dt,t){const L=playing?LEVELS[level]:null;
 if(!L){leave();return;}
 if(S.on!==L.id){leave();S.on=L.id;S.wait=0;S.count=NET.got.length;let kept=[];try{kept=JSON.parse(localStorage.getItem(key(L.id)))||[];}catch(e){}S.kept=Array.isArray(kept)?kept:[];goArea(L,stageOf(L),true);}
 let a=L.areas[S.area];
 const where=rig.position.x+head.x;if(where<a.ox-8||where>a.ox+a.W+8){goArea(L,stageOf(L),true);a=L.areas[S.area];}
 a.g.visible=!(hunt.caught>0);
 if(boxes[0]!==a.boxes[0]){boxes.length=0;boxes.push(...a.boxes);cells=null;}
 // hide the old versions of these levels
 mallG.visible=egyptG.visible=dreamG.visible=sunG.visible=backG.visible=false;items.visible=false;
 lamplighter.visible=L.id===12;
 // pick a long game up where you left it
 S.wait+=dt;if(S.wait>2.5&&!NET.got.length&&S.kept.length){if(NET.online)NET.resume=S.kept;else NET.got=S.kept.slice();S.kept=[];toast('Picking up where you left off');S.jump=true;}
 if(S.jump&&NET.got.length){S.jump=false;goArea(L,stageOf(L));a=L.areas[S.area];}
 const th=T[a.theme];
 if(hunt.caught<=0){scene.background.setHex(th.fog[0]);scene.fog.color.setHex(th.fog[0]);scene.fog.near=th.fog[1];scene.fog.far=th.fog[2];}
 FLICK.value=th.fire?1+Math.sin(t*.013)*.07+Math.sin(t*.031)*.05:(a.theme==='red'||a.theme==='garage'||a.theme==='station')&&Math.sin(t*.0017)>.93&&Math.sin(t*.06)>0?.25:1;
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
 const open=got===a.count;if(a.shown!==got+'|'+open){a.shown=got+'|'+open;a.sign.draw(open,got);if(open&&got===a.count&&S.idle<1)say(a.k===L.areas.length-1?'THE EXIT IS OPEN':'THE WAY IS OPEN','Find the green light',4);}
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
 if(a.sky)a.sky.position.set(me.x,0,me.z);if(a.water)a.water.position.y=.14+Math.sin(t*.0016)*.03;if(a.swings)a.swings.forEach((s,i)=>s.position.z+=Math.cos(t*.0019+i)*dt*.25);
 effects(dt,t,L,a,me);
 // your flashlight in the endless street
 if(L.id===6){loadTorch();flash.visible=torchProp.visible=true;const q=renderingVR?headQ:cam.quaternion,dir=V(0,0,-1).applyQuaternion(q),from=me.clone().add(V(.2,-.17,-.42).applyQuaternion(q));torchProp.position.copy(from);torchProp.lookAt(from.clone().sub(dir));flash.position.copy(from);flash.target.position.copy(from).add(dir);flash.target.updateMatrixWorld();flash.intensity=1.6;}
 if(L.id===12)moveLamp(t,dt,me);}
window.EPIC={levels:LEVELS,state:S,step,has:n=>!!LEVELS[n],at,build,
 bounds(){const L=LEVELS[level];if(!L||S.area<0)return null;const a=L.areas[S.area],e=a.wrap?3:0;return[a.ox-e,a.ox+a.W+e,a.oz-e,a.oz+a.W+e];},
 ceiling(){const L=LEVELS[level];if(!L||S.area<0)return 0;return T[L.areas[S.area].theme].open?6:T[L.areas[S.area].theme].H-.3;}};
for(const L of Object.values(LEVELS)){CHAPTERS[L.id]=L.chapter;const a=L.areas[0];AREAS[L.id]=[a.ox+2,a.oz+2,a.W-4,a.W-4];
 NAVS[L.id]={x:a.ox,z:a.oz,w:1,d:1,s:1,boxes:[],start:[a.ox+5,0],lairs:[[a.ox+5,0]]};}
window.epicStep=step;
const coins=(n,why)=>{STYLE.coins+=n;save_('aeroCoins',STYLE.coins);drawStyle();toast('+'+n+' coins: '+why);};
})();
