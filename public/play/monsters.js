// the horror monsters from Sketchfab (credits in CREDITS-monsters.txt). Each loads the first time its level is played
(()=>{
// level: file, height in metres, facing turn
const LIST={3:['mall',2.9],5:['pyramid',2.5],6:['street',2.3],8:['sunny',2.5],9:['back',2.6],11:['pool',2.6],12:['red',3]};
const made={},last=new THREE.Vector3(),at=new THREE.Vector3(),v=new THREE.Vector3();let now=0;
function load(lv){const [name,H]=LIST[lv],me=made[lv]={ready:false};
 const l=new THREE.GLTFLoader();l.setMeshoptDecoder(MeshoptDecoder);
 l.load('models/mon-'+name+'.glb',g=>{const m=g.scene,skins=[],mats=new Map();
  m.traverse(o=>{if(!o.isMesh)return;o.frustumCulled=false;if(o.isSkinnedMesh)skins.push(o);const s=o.material;
   if(!mats.has(s)){const map=s.map||s.emissiveMap||null;if(map)map.encoding=THREE.LinearEncoding;
    mats.set(s,new THREE.MeshLambertMaterial({map,color:map?0xffffff:s.color,emissive:map?0x6a6a6a:0x141414,emissiveMap:map,skinning:!!o.isSkinnedMesh,alphaTest:s.alphaTest||(s.transparent?.3:0),side:s.side}));}
   o.material=mats.get(s);});
  const holder=new THREE.Group(),fit=new THREE.Group();fit.add(m);holder.add(fit);
  const mixer=new THREE.AnimationMixer(m),clip=g.animations.slice().sort((a,b)=>b.duration-a.duration)[0];if(clip)mixer.clipAction(clip).play();
  // measure it as it really stands, bones and all
  mixer.update(.01);m.updateMatrixWorld(true);const box=new THREE.Box3();
  // this three.js reads packed bone weights as whole numbers, so unpack them before measuring
  for(const o of skins){const w=o.geometry.attributes.skinWeight;if(!w.normalized)continue;const n=w.array instanceof Uint16Array?65535:255,f=new Float32Array(w.count*4);for(let i=0;i<w.count;i++)for(let c=0;c<4;c++)f[i*4+c]=(w.isInterleavedBufferAttribute?w.data.array[i*w.data.stride+w.offset+c]:w.array[i*4+c])/n;o.geometry.setAttribute('skinWeight',new THREE.BufferAttribute(f,4));}
  for(const o of skins){o.skeleton.update();const p=o.geometry.attributes.position;for(let i=0;i<p.count;i+=5){v.fromBufferAttribute(p,i);o.boneTransform(i,v);box.expandByPoint(v.applyMatrix4(o.matrixWorld));}}
  if(box.isEmpty())box.setFromObject(m);
  const k=H/(box.max.y-box.min.y)/1.3;fit.scale.setScalar(k);fit.position.set(-(box.min.x+box.max.x)/2*k,-box.min.y*k,-(box.min.z+box.max.z)/2*k);
  // the hips: held over the spot the monster is on, so a walking clip never wanders off
  let hips=null;for(const re of [/hips|pelvis/i,/spine/i,/root/i])m.traverse(o=>{if(!hips&&o.isBone&&re.test(o.name))hips=o;});if(!hips)m.traverse(o=>{if(!hips&&o.isBone)hips=o;});
  holder.updateMatrixWorld(true);const home=new THREE.Vector3();if(hips)holder.worldToLocal(hips.getWorldPosition(home));
  Object.assign(me,{ready:true,holder,fit,mixer,hips,home,base:fit.position.clone(),H});monster.add(holder);holder.visible=false;
 },undefined,e=>{delete made[lv];console.error('monster '+name+' failed',e);});}
window.MON={made,
 // show the right one and put away the old shapes, once its file has arrived
 show(lv,old){for(const k in made)if(made[k].ready)made[k].holder.visible=+k===lv;
  if(!LIST[lv])return null;if(!made[lv])load(lv);const me=made[lv];if(!me||!me.ready)return null;
  if(old)for(const c of old.children)c.visible=false;return me;},
 step(me,dt,biting,still){const gone=Math.hypot(monster.position.x-last.x,monster.position.z-last.z),speed=gone<2?gone/Math.max(dt,.001):0;last.copy(monster.position);
  const want=biting?2.2:speed>.3?Math.min(2.2,.5+speed*.35):still?0:.3;me.mixer.update(dt*want);
  me.fit.position.copy(me.base);if(me.hips){monster.updateMatrixWorld(true);me.holder.worldToLocal(me.hips.getWorldPosition(at));me.fit.position.x-=at.x-me.home.x;me.fit.position.z-=at.z-me.home.z;}
  me.holder.rotation.x=biting?-.12:0;}};
})();
