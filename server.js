// Web server + public lobby for Frutiger Aero VR. No packages needed.
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=path.join(__dirname,'public'),MAX=40,clients=new Set();let nextId=1;
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.png':'image/png','.jpg':'image/jpeg','.webmanifest':'application/manifest+json','.apk':'application/vnd.android.package-archive'};
const server=http.createServer((req,res)=>{
  let p;try{p=decodeURIComponent(req.url.split('?')[0]);}catch{res.writeHead(400);return res.end();}
  if(p==='/play'){res.writeHead(301,{Location:'/play/'});return res.end();}
  if(p.endsWith('/'))p+='index.html';
  const file=path.join(root,p);
  if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end();}
  fs.readFile(file,(e,data)=>{if(e){res.writeHead(404);return res.end('Not found');}
    res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});res.end(data);});
});
function send(sock,text){const b=Buffer.from(text);let h;
  if(b.length<126)h=Buffer.from([0x81,b.length]);else if(b.length<65536){h=Buffer.from([0x81,126,0,0]);h.writeUInt16BE(b.length,2);}
  else{h=Buffer.alloc(10);h[0]=0x81;h[1]=127;h.writeBigUInt64BE(BigInt(b.length),2);}
  sock.write(Buffer.concat([h,b]));}
const num=v=>Number.isFinite(v)&&Math.abs(v)<200;
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(num)?v:null;
function onText(c,text){let m;try{m=JSON.parse(text);}catch{return;}
  if(!m||![0,1,2,3,4].includes(m.room)||!vec(m.h)||!num(m.yaw))return;
  c.state={id:c.id,room:m.room,h:m.h,yaw:m.yaw,l:vec(m.l),r:vec(m.r)};c.seen=Date.now();}
server.on('upgrade',(req,sock)=>{
  const key=req.headers['sec-websocket-key'];
  if(!key||clients.size>=MAX)return sock.destroy();
  const accept=crypto.createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+accept+'\r\n\r\n');
  const c={id:nextId++,sock,state:null,seen:Date.now()};clients.add(c);let buf=Buffer.alloc(0);
  const drop=()=>{clients.delete(c);sock.destroy();};
  sock.on('error',drop);sock.on('close',drop);sock.on('end',drop);
  sock.on('data',d=>{buf=Buffer.concat([buf,d]);
    while(buf.length>=6){const op=buf[0]&15;let len=buf[1]&127,o=2;
      if(!(buf[1]&128)||len===127)return drop();
      if(len===126){len=buf.readUInt16BE(2);o=4;}
      if(len>2000)return drop();
      if(buf.length<o+4+len)return;
      const mask=buf.subarray(o,o+4),data=Buffer.from(buf.subarray(o+4,o+4+len));for(let i=0;i<len;i++)data[i]^=mask[i%4];
      buf=buf.subarray(o+4+len);
      if(op===8)return drop();
      if(op===1)onText(c,data.toString());}});
});
setInterval(()=>{const now=Date.now();
  for(const c of clients){if(now-c.seen>30000){clients.delete(c);c.sock.destroy();}}
  for(const c of clients){if(!c.state||c.sock.writableLength>1e6)continue;
    const others=[...clients].filter(o=>o!==c&&o.state&&o.state.room===c.state.room&&now-o.seen<3000).map(o=>o.state);
    send(c.sock,JSON.stringify({online:clients.size,players:others}));}
},66);
server.listen(process.env.PORT||3000,()=>console.log('listening'));
