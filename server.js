// Web server + public lobby for Frutiger Aero VR. No packages needed.
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto'),{pipeline}=require('stream');
const root=path.join(__dirname,'public'),MAX=40,clients=new Set();let nextId=1;
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.webmanifest':'application/manifest+json','.zip':'application/zip','.mp4':'video/mp4','.apk':'application/vnd.android.package-archive'};
// what the Windows app compares with, so it only downloads the files that changed
const listing=(()=>{const out={},dir=path.join(root,'play');(function walk(d){for(const f of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,f.name);
  if(f.isDirectory())walk(p);else if(!/\.(apk|zip)$/.test(f.name))out[path.relative(dir,p).split(path.sep).join('/')]=crypto.createHash('sha1').update(fs.readFileSync(p)).digest('hex');}})(dir);
  return JSON.stringify(out);})();
const server=http.createServer((req,res)=>{
  let p;try{p=decodeURIComponent(req.url.split('?')[0]);}catch{res.writeHead(400);return res.end();}
  if(p==='/play'){res.writeHead(301,{Location:'/play/'});return res.end();}
  // lets the Quest app open this site full screen, without a browser bar (the fingerprint of the app's signing key, which is public)
  if(p==='/.well-known/assetlinks.json'){res.writeHead(200,{'Content-Type':'application/json'});return res.end(JSON.stringify([{relation:['delegate_permission/common.handle_all_urls'],
    target:{namespace:'android_app',package_name:'com.frutigeraero.vr',sha256_cert_fingerprints:['03:C5:0F:93:69:05:97:A1:53:90:20:10:69:65:21:6B:63:5E:E9:BA:87:5C:90:A5:4C:74:16:7B:1F:B1:B0:0E']}}]));}
  if(p==='/play/files.json'){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});return res.end(listing);}
  if(p.endsWith('/'))p+='index.html';
  const file=path.join(root,p);
  if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end();}
  // sent in small pieces: the Android app is 44 MB and must not fill the server's memory
  fs.stat(file,(e,s)=>{if(e||!s.isFile()){res.writeHead(404);return res.end('Not found');}
    res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Content-Length':s.size});pipeline(fs.createReadStream(file),res,()=>{});});
});
function send(sock,text){const b=Buffer.from(text);let h;
  if(b.length<126)h=Buffer.from([0x81,b.length]);else if(b.length<65536){h=Buffer.from([0x81,126,0,0]);h.writeUInt16BE(b.length,2);}
  else{h=Buffer.alloc(10);h[0]=0x81;h[1]=127;h.writeBigUInt64BE(BigInt(b.length),2);}
  sock.write(Buffer.concat([h,b]));}
// a position or angle. The horror chapters sit far out from the middle of the world
const num=v=>Number.isFinite(v)&&Math.abs(v)<4000;
const num0=v=>Number.isFinite(v)&&v>0;
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(num)?v:null;
const clean=v=>String(v||'').replace(/[^A-Za-z0-9 _-]/g,'').trim().slice(0,12);
// shared game state for each level: who is "it", what has been found, and the one monster
// ---- moderators and bans. OWNER_CODE is a secret set on the host, never written in the code ----
const OWNER=process.env.OWNER_CODE||'',BAN_MS=30*60*1000;
const sign=s=>crypto.createHmac('sha256',OWNER).update(s).digest('hex').slice(0,32);
const passFor=(role,dev)=>role+'.'+sign(role+':'+dev);
// who the owner or a co-owner chose, by device. Every device that has played since the server woke up is remembered in `seen`
const RANK={owner:3,coowner:2,mod:1},rank=r=>RANK[r]||0,assigned=new Map(),seen=new Map(),devBans=new Map(),ipBans=new Map(),tries=new Map();let unbanAt=0;
function roleOf(dev,pass){if(!OWNER||!dev)return '';if(pass===passFor('owner',dev))return 'owner';
  if(assigned.has(dev))return assigned.get(dev);return ['coowner','mod'].find(r=>pass===passFor(r,dev))||'';}
// a ban ticket is kept by the banned player's browser, so the ban still holds if the server restarts
function ticketUntil(dev,ticket){const [until,sig]=String(ticket||'').split('.');return OWNER&&sig===sign('ban:'+dev+':'+until)&&until-BAN_MS>unbanAt?+until:0;}
function bannedUntil(c){const now=Date.now(),until=Math.max(devBans.get(c.dev)||0,c.ticketUntil||0,c.role?0:ipBans.get(c.ip)||0);return until>now?until:0;}
const tell=(c,o)=>send(c.sock,JSON.stringify({mod:o}));
function command(c,m){const now=Date.now();
  if(typeof m.auth==='string'){const t=(tries.get(c.ip)||[]).filter(x=>now-x<60000);if(t.length>=5)return tell(c,{note:'Too many tries. Wait a minute',wrongCode:true});
    if(OWNER&&c.dev&&m.auth===OWNER){c.pass=passFor('owner',c.dev);c.role='owner';console.log('owner code used: '+nameOf(c)+' | '+c.kind+' | '+c.dev.slice(0,6));return tell(c,{grant:c.pass});}
    t.push(now);tries.set(c.ip,t);return tell(c,{wrongCode:true});}
  if(!rank(c.role)||bannedUntil(c))return;
  const boss=rank(c.role)>=2;
  if(m.unbanAll&&boss){devBans.clear();ipBans.clear();unbanAt=now;for(const o of clients){o.ticketUntil=0;tell(o,{ticket:''});}return;}
  // the owner's saved choices come back after the server has been asleep
  if(m.roles&&c.role==='owner'&&typeof m.roles==='object'){for(const [d,r] of Object.entries(m.roles).slice(0,200))if(!assigned.has(d)&&['','mod','coowner'].includes(r))assigned.set(d,r);return;}
  if(m.devices&&boss){const online=new Set([...clients].filter(o=>now-o.seen<5000).map(o=>o.dev));
    return tell(c,{devices:[...seen].filter(([d])=>d!==c.dev).slice(-200).map(([d,v])=>({dev:d,name:v.name,kind:v.kind,last:v.last,online:online.has(d),role:v.owner?'owner':assigned.get(d)||''}))});}
  if(m.set&&boss){const {dev,role}=m.set,v=seen.get(dev),had=assigned.get(dev)||'';
    if(typeof dev!=='string'||!/^[0-9a-f]{24}$/.test(dev)||dev===c.dev||!['','mod','coowner'].includes(role))return;
    if(v&&v.owner)return tell(c,{note:v.name+' is an owner already'});
    // only the owner can make or unmake a co-owner
    if(c.role!=='owner'&&(role==='coowner'||had==='coowner'))return;
    assign(dev,role);return tell(c,{note:(v?v.name:'That device')+(role==='mod'?' is now a moderator':role?' is now a co-owner':' has no role now')});}
  const to=m.ban&&[...clients].find(o=>o.id===m.ban);if(!to||to===c||!to.dev||to.dev===c.dev||rank(to.role)>=rank(c.role))return;
  if(now-(c.lastBan||0)<1500)return;c.lastBan=now;
  const until=now+BAN_MS;devBans.set(to.dev,until);if(to.ip!==c.ip)ipBans.set(to.ip,until);to.ticketUntil=until;to.state=null;if(rank(to.role))assign(to.dev,'');to.role='';to.pass='';
  tell(to,{ticket:until+'.'+sign('ban:'+to.dev+':'+until),grant:''});announce(0,nameOf(to)+' was banned for 30 minutes');}
function assign(dev,role){assigned.set(dev,role);
  for(const o of clients){if(o.dev===dev&&o.role!=='owner'){o.role=role;o.pass=role?passFor(role,dev):'';tell(o,{grant:o.pass});}
    if(o.role==='owner')tell(o,{saved:{dev,role}});}}
// ---- tell the Discord group who is playing. DISCORD_WEBHOOK is a secret set on the host ----
const HOOK=process.env.DISCORD_WEBHOOK||'',WAIT=+process.env.NOTIFY_WAIT||20000,told=new Map();let lastPost=0;
function notify(c){const now=Date.now();
  // wait a little after they arrive (or change code), so the message has the code they ended up in
  if(c.noteCode!==c.code){c.noteCode=c.code;c.noteSince=now;return;}
  const key=(c.dev||c.ip)+':'+c.code;
  if(!HOOK||now-c.noteSince<WAIT||now-(told.get(key)||0)<30*60000||now-lastPost<60000)return;
  told.set(key,now);lastPost=now;
  const content='@everyone **'+nameOf(c).replace(/_/g,' ')+'** is playing Frutiger Aero VR! '+(c.code?'Room code: **'+c.code+'**':'They are in the public lobby (no code).')+'\nhttps://frutiger-aero-vr-y3ir.onrender.com/play/';
  fetch(HOOK,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({content,allowed_mentions:{parse:['everyone']}})})
    .then(r=>{if(!r.ok)console.log('discord notice refused: '+r.status);}).catch(()=>console.log('discord notice failed'));}
// every level has its own room, and every private code has its own set of them. '' is the public one
const LEVELS=[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14],rooms=new Map();
const fresh=()=>({start:0,it:0,cool:0,got:[],seed:1+Math.floor(Math.random()*1e6),mon:null,empty:0,done:0});
function roomFor(code,n){const k=code+':'+n;let r=rooms.get(k);if(!r){r=Object.assign(fresh(),{code,n});rooms.set(k,r);}return r;}
const codeOf=v=>String(v||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,8);
// what there is to find in each horror level, in order; the last is the way out
const things={11:[...Array(15).fill('a bottle of almond water'),'the way out'],3:[...Array(15).fill('a golden key'),'the way out'],5:[...Array(10).fill('an artifact'),'the way out'],6:[...Array(15).fill('one of their things'),'the way out'],8:[...Array(18).fill('a battery'),'the way up'],12:[...Array(15).fill('a radio part'),'the signal']};
// the horror chapters: collect everything, and only then can the last step (the way out) be taken
const chapter=r=>r===11||r===3||r===5||r===6||r===8||r===12;
const events=[];let eventId=0;
// room 0 means everyone
function announce(room,text,code){events.push({n:++eventId,room,text,code,at:Date.now()});}
const nameOf=c=>c.name||'Player'+c.id;
function onText(c,text){let m;try{m=JSON.parse(text);}catch{return;}
  if(m&&m.cmd&&typeof m.cmd==='object')return command(c,m.cmd);
  // voice for players a direct call cannot reach: passed on to others in the same level
  if(m&&m.say){const {to,d}=m.say;
    if(c.state&&Array.isArray(to)&&typeof d==='string'&&d.length<=8000)for(const o of clients)if(o!==c&&to.includes(o.id)&&o.state&&o.code===c.code&&o.state.room===c.state.room&&o.sock.writableLength<1e5)send(o.sock,JSON.stringify({say:{from:c.id,d}}));
    return;}
  // voice chat: pass the set-up message on to one other player in the same level
  if(m&&m.sig){const to=[...clients].find(o=>o.id===m.sig.to),d=m.sig.data;
    if(to&&to!==c&&c.state&&to.state&&to.code===c.code&&to.state.room===c.state.room&&d&&typeof d==='object')send(to.sock,JSON.stringify({sig:{from:c.id,data:{sdp:d.sdp,ice:d.ice}}}));return;}
  if(!m||!LEVELS.includes(m.room)||!vec(m.h)||!num(m.yaw))return;
  c.code=codeOf(m.code);
  c.name=clean(m.name);c.kind=clean(m.kind)||'Unknown';
  if(typeof m.dev==='string'&&/^[0-9a-f]{24}$/.test(m.dev))c.dev=c.dev||m.dev;
  c.role=roleOf(c.dev,m.pass||c.pass); // c.pass covers messages sent before the new pass arrived
  // chosen while they were away: hand over the pass (or take it back) now
  if(c.role!=='owner'&&assigned.has(c.dev)){const pass=c.role?passFor(c.role,c.dev):'';if((m.pass||'')!==pass&&Date.now()-(c.told||0)>2000){c.told=Date.now();c.pass=pass;tell(c,{grant:pass});}}
  // one line for each new device, so the list can be looked up in the host's logs later
  if(c.dev&&!seen.has(c.dev))console.log('player joined: '+nameOf(c)+' | '+c.kind+' | '+c.dev.slice(0,6));
  if(c.dev)seen.set(c.dev,{name:nameOf(c),kind:c.kind,last:Date.now(),owner:c.role==='owner'});
  if(c.role==='owner'){if(num0(m.unban))unbanAt=Math.max(unbanAt,Math.min(Date.now(),m.unban));}
  c.ticketUntil=ticketUntil(c.dev,m.ticket);c.seen=Date.now();
  if(bannedUntil(c)){c.state=null;return;}
  c.state={away:!!m.away,tag:c.role,god:!!(c.role&&m.god),hammer:!!(c.role&&m.hammer),id:c.id,name:nameOf(c),room:m.room,h:m.h,yaw:m.yaw,e:num(m.e)?m.e:1.6,l:vec(m.l),r:vec(m.r),voice:!!m.voice,
    col:Number.isInteger(m.col)&&m.col>=0&&m.col<=0xffffff?m.col:-1,wear:Array.isArray(m.wear)?m.wear.slice(0,10).map(clean).filter(Boolean):[]};c.seen=Date.now();
  const room=roomFor(c.code,m.room);
  notify(c);
  // the hidden chess pieces: tell everyone once when a player finds one
  for(const piece of ['queen','king'])if(Array.isArray(m.pieces)&&m.pieces.includes(piece)&&!c.pieces.has(piece)){c.pieces.add(piece);announce(0,nameOf(c)+' found the secret '+piece+'!',c.code);}
  if(Array.isArray(m.mon)&&(m.mon.length===3||m.mon.length===4)&&m.mon.every(num)&&hostOf(c.code,m.room)===c.id)room.mon=m.mon;
  const i=m.take;
  // a long game can be picked up again: an empty level takes back the place saved on a player's device
  if(chapter(m.room)&&!room.got.length&&Array.isArray(m.resume))room.got=[...new Set(m.resume.filter(k=>Number.isInteger(k)&&k>=0&&k<things[m.room].length-1))];
  const total=things[m.room]?things[m.room].length:0;
  // the dream is played in order: a later place stays shut until the one before it is done
  if(total&&Number.isInteger(i)&&i>=0&&i<total&&!room.got.includes(i)&&(!chapter(m.room)||i<total-1||room.got.length===total-1)){room.got.push(i);
    announce(0,nameOf(c)+' found '+things[m.room][i]+' ('+room.got.length+'/'+total+')',c.code);
    if(i===total-1&&chapter(m.room)){announce(0,nameOf(c)+(m.room===11?' got out of the Poolrooms!':' made it out of a horror chapter!'),c.code);room.done=Date.now();}}}
const inRoom=(code,n)=>[...clients].filter(c=>c.state&&!c.state.away&&c.code===code&&c.state.room===n&&Date.now()-c.seen<3000);
function hostOf(code,n){const list=inRoom(code,n);return list.length?Math.min(...list.map(c=>c.id)):0;}
// tag: a touch by body or hand passes "it" on
function touching(a,b){const d=(p,x,y,z)=>Math.hypot(p[0]-x,p[1]-y,p[2]-z),[x,y,z]=b.h;
  if(Math.hypot(a.h[0]-x,a.h[2]-z)<1&&Math.abs(a.h[1]-y)<1.6)return true;
  return [a.l,a.r].some(h=>h&&d(h,x,y-.3,z)<.7);}
function step(){const now=Date.now();
  for(const [key,room] of rooms){const {code,n}=room,list=inRoom(code,n);
    if(n===0||n===7||n===10)continue;
    // a room nobody has been in for a while is forgotten, and starts again next time
    if(!list.length){if(!room.empty)room.empty=now;else if(now-room.empty>10000)rooms.delete(key);continue;}
    room.empty=0;if(!room.start)room.start=now;
    if(room.done&&now-room.done>9000){room.done=0;room.got=[];room.mon=null;room.seed=1+Math.floor(Math.random()*1e6);}
    if(n>2&&n!==13)continue;
    const playing_=list.filter(c=>!c.state.god);
    if(playing_.length<2){room.it=0;continue;}
    let it=playing_.find(c=>c.id===room.it);
    if(!it){it=playing_[Math.floor(Math.random()*playing_.length)];room.it=it.id;room.cool=now+4000;announce(n,nameOf(it)+' is it!',code);}
    if(now<room.cool)continue;
    const hit=playing_.find(c=>c!==it&&touching(it.state,c.state));
    if(hit){room.it=hit.id;room.cool=now+3000;announce(n,nameOf(it)+' tagged '+nameOf(hit)+'!',code);}}
  while(events.length&&now-events[0].at>5000)events.shift();}
server.on('upgrade',(req,sock)=>{
  const ip=String(req.headers['x-forwarded-for']||req.socket.remoteAddress||'').split(',')[0].trim();
  const key=req.headers['sec-websocket-key'];
  if(!key||clients.size>=MAX)return sock.destroy();
  const accept=crypto.createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+accept+'\r\n\r\n');
  const c={id:nextId++,sock,ip,dev:'',role:'',pass:'',state:null,code:'',name:'',pieces:new Set(),lastEvent:eventId,seen:Date.now()};clients.add(c);let buf=Buffer.alloc(0);
  const drop=()=>{clients.delete(c);sock.destroy();};
  sock.on('error',drop);sock.on('close',drop);sock.on('end',drop);
  sock.on('data',d=>{buf=Buffer.concat([buf,d]);
    while(buf.length>=6){const op=buf[0]&15;let len=buf[1]&127,o=2;
      if(!(buf[1]&128)||len===127)return drop();
      if(len===126){len=buf.readUInt16BE(2);o=4;}
      if(len>20000)return drop();
      if(buf.length<o+4+len)return;
      const mask=buf.subarray(o,o+4),data=Buffer.from(buf.subarray(o+4,o+4+len));for(let i=0;i<len;i++)data[i]^=mask[i%4];
      buf=buf.subarray(o+4+len);
      if(op===8)return drop();
      if(op===1)onText(c,data.toString());}});
});
setInterval(()=>{const now=Date.now();
  for(const c of clients){if(now-c.seen>30000){clients.delete(c);c.sock.destroy();}}
  step();
  for(const c of clients){if(c.sock.writableLength>1e6)continue;
    const until=bannedUntil(c);if(until){c.state=null;send(c.sock,JSON.stringify({banned:Math.ceil((until-now)/1000),online:clients.size}));continue;}
    if(!c.state)continue;
    const n=c.state.room,room=roomFor(c.code,n),others=inRoom(c.code,n).filter(o=>o!==c).map(o=>o.state);
    const ev=events.filter(e=>e.n>c.lastEvent&&(e.code===undefined||e.code===c.code)&&(e.room===0||e.room===n)).map(e=>e.text);c.lastEvent=eventId;
    send(c.sock,JSON.stringify({you:c.id,role:c.role,people:c.role?[...clients].filter(o=>o!==c&&o.state).map(o=>({id:o.id,name:o.state.name,kind:o.kind,role:o.role})):undefined,room:n,code:c.code,online:[...clients].filter(o=>o.code===c.code).length,players:others,it:room.it,host:hostOf(c.code,n),mon:room.mon,got:room.got,seed:room.seed,clock:room.start?(Date.now()-room.start)/1000:0,ev}));}
},66);
server.listen(process.env.PORT||3000,()=>console.log('listening'));
