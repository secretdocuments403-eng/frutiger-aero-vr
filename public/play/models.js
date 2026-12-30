// Detailed 3D shapes made in code: rounded-off boxes, turned shapes (lathe), trees, mannequins and party things.
window.MODELS=(()=>{
const T=THREE,V=(x,y,z)=>new T.Vector3(x,y,z);

// a box with its edges rounded off, so it catches the light like a real object (44 triangles)
const boxes=new Map();
function box(w,h,d,bevel){const a=w/2,b=h/2,c=d/2,e=Math.min(bevel===undefined?.04:bevel,a*.45,b*.45,c*.45),key=[w,h,d,e].map(n=>n.toFixed(4)).join();
 if(boxes.has(key))return boxes.get(key);
 const pos=[],nor=[],uv=[];
 // every corner has three points, one on each of the faces that meet there
 const P=(axis,sx,sy,sz)=>({p:axis===0?[sx*a,sy*(b-e),sz*(c-e)]:axis===1?[sx*(a-e),sy*b,sz*(c-e)]:[sx*(a-e),sy*(b-e),sz*c],n:axis===0?[sx,0,0]:axis===1?[0,sy,0]:[0,0,sz]});
 const tri=(q,r,s)=>{const u=V(...r.p).sub(V(...q.p)),v=V(...s.p).sub(V(...q.p)),f=u.cross(v),mid=V(...q.p).add(V(...r.p)).add(V(...s.p));
  if(f.dot(mid)<0){const t=r;r=s;s=t;f.negate();}
  const ax=Math.abs(f.x),ay=Math.abs(f.y),az=Math.abs(f.z);
  for(const k of [q,r,s]){pos.push(...k.p);nor.push(...k.n);const [x,y,z]=k.p;
   // pictures lie on each face the same way as on an ordinary box
   if(ax>=ay&&ax>=az)uv.push(.5-(f.x>0?z:-z)/d,.5+y/h);else if(ay>=az)uv.push(.5+x/w,.5-(f.y>0?z:-z)/d);else uv.push(.5+(f.z>0?x:-x)/w,.5+y/h);}};
 const quad=(q,r,s,t)=>{tri(q,r,s);tri(q,s,t);};
 for(const s of [-1,1]){quad(P(0,s,-1,-1),P(0,s,1,-1),P(0,s,1,1),P(0,s,-1,1));quad(P(1,-1,s,-1),P(1,1,s,-1),P(1,1,s,1),P(1,-1,s,1));quad(P(2,-1,-1,s),P(2,1,-1,s),P(2,1,1,s),P(2,-1,1,s));}
 for(const s of [-1,1])for(const t of [-1,1]){quad(P(0,s,t,-1),P(0,s,t,1),P(1,s,t,1),P(1,s,t,-1));quad(P(0,s,-1,t),P(0,s,1,t),P(2,s,1,t),P(2,s,-1,t));quad(P(1,-1,s,t),P(1,1,s,t),P(2,1,s,t),P(2,-1,s,t));}
 for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])tri(P(0,x,y,z),P(1,x,y,z),P(2,x,y,z));
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 boxes.set(key,g);return g;}

// a shape turned round its middle, from [how far out, how high] points going upwards
const lathe=(points,seg=14)=>new T.LatheGeometry(points.map(p=>new T.Vector2(p[0],p[1])),seg);
const cached=f=>{let g;return()=>g||(g=f());};
const ball=cached(()=>new T.SphereGeometry(.5,12,9));
// balls with few triangles, for leaves, petals and other small things there are lots of
const tuft=cached(()=>new T.SphereGeometry(.5,7,4)),bud=cached(()=>new T.SphereGeometry(.5,5,3));
// an arm or a leg: one unit tall, thin at the bottom
const limb=cached(()=>lathe([[0,0],[.26,0],[.33,.09],[.3,.34],[.42,.56],[.37,.74],[.49,.93],[.4,1],[0,1]],9));
// shoulders, chest and waist: one unit tall and wide
const torso=cached(()=>lathe([[0,0],[.36,.01],[.39,.09],[.31,.34],[.4,.6],[.5,.78],[.47,.88],[.2,.95],[.12,1],[0,1]],14));
// a shirt cut out flat, one unit tall, lying along the z axis and thin along x
const shirt=cached(()=>{const s=new T.Shape();s.moveTo(-.19,1);s.lineTo(-.5,.84);s.lineTo(-.41,.65);s.lineTo(-.29,.71);s.lineTo(-.32,0);s.lineTo(.32,0);s.lineTo(.29,.71);s.lineTo(.41,.65);s.lineTo(.5,.84);s.lineTo(.19,1);s.quadraticCurveTo(0,.86,-.19,1);
 const g=new T.ExtrudeGeometry(s,{depth:1,bevelEnabled:false,curveSegments:5});g.translate(0,0,-.5);g.rotateY(Math.PI/2);return g;});

// gathers many shapes into one mesh, each with its own colour, with soft light from above painted in
function builder(){const pos=[],nor=[],col=[],c=new T.Color(),m=new T.Matrix4(),nm=new T.Matrix3(),q=new T.Quaternion(),e=new T.Euler(),v=V(),n=V();
 return{add(geo,color,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,glow=false){
   const g=geo.index?geo.toNonIndexed():geo,p=g.attributes.position,nn=g.attributes.normal;
   m.compose(V(x,y,z),q.setFromEuler(e.set(rx,ry,rz,'YXZ')),V(sx,sy,sz));nm.getNormalMatrix(m);c.setHex(color);
   for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m);pos.push(v.x,v.y,v.z);n.fromBufferAttribute(nn,i).applyMatrix3(nm).normalize();nor.push(n.x,n.y,n.z);
    const s=glow?1:(n.y>0?.82+.18*n.y:.82+.42*n.y)-.17*Math.abs(n.x)+.02*n.z;col.push(c.r*s,c.g*s,c.b*s);}},
  geometry(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeBoundingSphere();return g;},
  get size(){return pos.length/9;}};}

// ---------- a leafy tree ----------
const canvas=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));return c;};
const rand=seed=>()=>(seed=(seed*48271)%2147483647)/2147483647;
const leafPicture=cached(()=>{const r=rand(7),c=canvas(256,256,g=>{
  for(let i=0;i<190;i++){const a=r()*6.283,d=Math.sqrt(r())*104,x=128+Math.cos(a)*d,y=128+Math.sin(a)*d,len=15+r()*13,turn=r()*6.283;
   g.save();g.translate(x,y);g.rotate(turn);g.fillStyle=['#2f6b22','#3f8a2b','#54a336','#6dbb40','#86c94e'][(r()*5)|0];
   g.beginPath();g.moveTo(-len,0);g.quadraticCurveTo(0,-len*.62,len,0);g.quadraticCurveTo(0,len*.62,-len,0);g.fill();
   g.strokeStyle='rgba(210,240,160,.5)';g.lineWidth=1.3;g.beginPath();g.moveTo(-len,0);g.lineTo(len*.8,0);g.stroke();g.restore();}});
 const t=new T.CanvasTexture(c);t.anisotropy=4;return t;});
const barkPicture=cached(()=>{const r=rand(31),c=canvas(128,256,g=>{g.fillStyle='#6d5138';g.fillRect(0,0,128,256);for(let i=0;i<520;i++){g.fillStyle=['#4b3624','#87684a','#5b432f','#9a7b58'][i%4];g.fillRect(r()*128,r()*256,1.5+r()*3,8+r()*30);}});
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(2,2);return t;});
// one tree one unit tall, standing on 0,0,0. Returns {wood, leaves} shapes to draw as often as needed
const treeShapes=cached(()=>{const r=rand(1234),wood=[],limbs=[];
 const stick=(from,to,r0,r1,seg)=>{const d=to.clone().sub(from),g=new T.CylinderGeometry(r1,r0,d.length(),seg,3,true);g.translate(0,d.length()/2,0);
  g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize())));g.translate(from.x,from.y,from.z);wood.push(g);};
 stick(V(0,0,0),V(.012,.25,.006),.052,.036,10);stick(V(.012,.25,.006),V(-.006,.5,-.008),.036,.026,10);stick(V(-.006,.5,-.008),V(.004,.72,0),.026,.008,8);
 // roots flaring out at the bottom
 for(let i=0;i<5;i++){const a=i*1.257+.4;stick(V(Math.cos(a)*.085,0,Math.sin(a)*.085),V(Math.cos(a)*.02,.075,Math.sin(a)*.02),.02,.012,6);}
 for(let i=0;i<9;i++){const a=i*2.4,y=.34+.34*(i/9),out=.2+r()*.09,end=V(Math.cos(a)*out,y+.13+r()*.1,Math.sin(a)*out);stick(V(0,y,0),end,.016,.004,6);limbs.push(end);}
 const pos=[],nor=[],uv=[],col=[];
 const card=new T.PlaneGeometry(1,1).toNonIndexed(),m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),v=V(),n=V(),mid=V(0,.68,0);
 const clump=(at,radius,count,size)=>{for(let i=0;i<count;i++){const u=r()*2-1,a=r()*6.283,s=Math.sqrt(1-u*u),d=radius*(.45+.55*r()),p=V(at.x+Math.cos(a)*s*d,at.y+u*d*.8,at.z+Math.sin(a)*s*d),w=size*(.75+r()*.5);
   m.compose(p,q.setFromEuler(e.set((r()-.5)*2.4,r()*6.283,(r()-.5)*1.4)),V(w,w,w));
   n.copy(p).sub(mid).normalize().add(V(0,.55,0)).normalize();const shade=Math.max(.55,Math.min(1.08,.82+.55*(p.y-mid.y)+.25*(p.distanceTo(mid)-.2)));
   for(let k=0;k<card.attributes.position.count;k++){v.fromBufferAttribute(card.attributes.position,k).applyMatrix4(m);pos.push(v.x,v.y,v.z);nor.push(n.x,n.y,n.z);uv.push(card.attributes.uv.getX(k),card.attributes.uv.getY(k));col.push(shade,shade,shade);}}};
 for(const end of limbs)clump(end,.14,22,.15);
 clump(V(0,.78,0),.2,44,.17);clump(V(0,.62,0),.22,30,.17);
 const leaves=new T.BufferGeometry();leaves.setAttribute('position',new T.Float32BufferAttribute(pos,3));leaves.setAttribute('normal',new T.Float32BufferAttribute(nor,3));leaves.setAttribute('uv',new T.Float32BufferAttribute(uv,2));leaves.setAttribute('color',new T.Float32BufferAttribute(col,3));
 const all={position:[],normal:[],uv:[]};for(const g of wood){const f=g.toNonIndexed();for(const k in all)all[k].push(...f.attributes[k].array);}
 const trunk=new T.BufferGeometry();trunk.setAttribute('position',new T.Float32BufferAttribute(all.position,3));trunk.setAttribute('normal',new T.Float32BufferAttribute(all.normal,3));trunk.setAttribute('uv',new T.Float32BufferAttribute(all.uv,2));
 return{wood:trunk,leaves};});
// places: [x, y of the ground, z, height, how wide compared with normal]
function trees(places){const s=treeShapes(),g=new T.Group(),d=new T.Object3D(),r=rand(99);
 const wood=new T.InstancedMesh(s.wood,new T.MeshLambertMaterial({map:barkPicture()}),places.length);
 const leaves=new T.InstancedMesh(s.leaves,new T.MeshLambertMaterial({map:leafPicture(),alphaTest:.45,side:T.DoubleSide,vertexColors:true,emissive:0x18300e}),places.length);
 places.forEach(([x,y,z,h,wide=1],i)=>{d.position.set(x,y,z);d.rotation.set(0,r()*6.283,0);d.scale.set(h*wide,h,h*wide);d.updateMatrix();wood.setMatrixAt(i,d.matrix);leaves.setMatrixAt(i,d.matrix);});
 wood.frustumCulled=leaves.frustumCulled=false;g.add(wood,leaves);return g;}

return{box,lathe,ball,tuft,bud,limb,torso,shirt,builder,trees,rand};})();
