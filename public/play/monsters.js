// the horror monsters from Sketchfab (credits in CREDITS-monsters.txt). Each loads the first time its level is played
(()=>{
// level: file, height in metres, facing turn
const LIST={3:['mall',2.9],5:['pyramid',2.5],6:['street',2.3],8:['sunny',2.5],9:['back',2.6],11:['pool',2.6],12:['red',3]};
const made={},last=new THREE.Vector3(),at=new THREE.Vector3(),v=new THREE.Vector3();
// ---------- animation: the files mostly only stand there, so walking, warning and grabbing are done here, bone by bone ----------
// bones in order: thighs, shins, upper arms, forearms (left then right), chest, head
const MIX=['LeftUpLeg','RightUpLeg','LeftLeg','RightLeg','LeftArm','RightArm','LeftForeArm','RightForeArm','Spine1','Head'];
// walk: the file has no walk of its own. reach: how far the arms come up to grab. freeze: stops dead mid-step. hold: its roar is kept for standing
// eye and back: how high and how far off it is when it has you, so its face is what you see
const POSE={3:{rig:MIX,reach:1},5:{rig:MIX,reach:.25},
 6:{rig:['L_upper_leg','R_upper_leg','L_knee','R_knee','L_shoulder','R_shoulder','L_elbow','R_elbow','C_spine_02','C_Head'],jaw:'C_jaw__',walk:true,reach:1},
 8:{rig:MIX,walk:true,reach:1,freeze:true},
 9:{rig:['thighL','thighR','shinL','shinR','upper_armL','upper_armR','forearmL','forearmR','spine002','spine006'],walk:true,reach:.8,eye:.74},
 11:{rig:['thigh_stretchl','thigh_stretchr','leg_stretchl','leg_stretchr','arm_stretchl','arm_stretchr','forearm_stretchl','forearm_stretchr','spine_02x','headx'],jaw:'c_jawbonex',walk:true,reach:1},
 12:{rig:MIX,walk:true,reach:.6,hold:true,eye:.76,back:.55}};
const X=new THREE.Vector3(1,0,0),Y=new THREE.Vector3(0,1,0),Z=new THREE.Vector3(0,0,1),qa=new THREE.Quaternion(),qp=new THREE.Quaternion(),qh=new THREE.Quaternion();
// turn a bone about one of the monster's own directions (it faces +z), however its own joints happen to lie
function turn(me,b,axis,angle){if(!b||!angle)return;me.holder.getWorldQuaternion(qh).invert();b.parent.getWorldQuaternion(qp).premultiply(qh);
 b.quaternion.premultiply(qa.setFromAxisAngle(axis,angle).premultiply(qh.copy(qp).invert()).multiply(qp));}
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
  const P=POSE[lv],find=k=>{let hit=null;if(k)m.traverse(o=>{if(!hit&&o.isBone&&new RegExp('^(mixamorig_?)?'+k).test(o.name))hit=o;});return hit;};
  const bones=P.rig.map(find),jaw=find(P.jaw),touched=bones.concat(jaw).filter(Boolean).map(b=>({b,q:b.quaternion.clone()}));
  Object.assign(me,{ready:true,holder,fit,mixer,hips,home,base:fit.position.clone(),H,P,bones,jaw,touched,clock:0,phase:0,amp:0,bite:0,roar:0});monster.add(holder);holder.visible=false;
 },undefined,e=>{delete made[lv];console.error('monster '+name+' failed',e);});}
window.MON={made,
 // show the right one and put away the old shapes, once its file has arrived
 show(lv,old){for(const k in made)if(made[k].ready)made[k].holder.visible=+k===lv;
  if(!LIST[lv])return null;if(!made[lv])load(lv);const me=made[lv];if(!me||!me.ready)return null;
  if(old)for(const c of old.children)c.visible=false;return me;},
 step(me,dt,biting,still,warn){const gone=Math.hypot(monster.position.x-last.x,monster.position.z-last.z),speed=gone<2?gone/Math.max(dt,.001):0;last.copy(monster.position);
  const P=me.P,moving=speed>.3,froze=P.freeze&&!moving&&!biting;
  // take off what the last frame added, then let the file's own animation play
  for(const t of me.touched)t.b.quaternion.copy(t.q);
  if(!froze){const a=me.mixer._actions[0];
   if(P.hold&&a&&moving&&!biting){a.time*=Math.exp(-6*dt);me.mixer.update(0);}
   else me.mixer.update(dt*(biting?2.2:moving?Math.min(2.2,.5+speed*.35):warn?(P.hold?1.6:0):still?0:.4));}
  for(const t of me.touched)t.q.copy(t.b.quaternion);
  me.fit.position.copy(me.base);if(me.hips){monster.updateMatrixWorld(true);me.holder.worldToLocal(me.hips.getWorldPosition(at));me.fit.position.x-=at.x-me.home.x;me.fit.position.z-=at.z-me.home.z;}
  if(!froze){me.clock+=dt;const ease=Math.min(1,dt*8);
   me.amp+=((moving&&!biting?Math.min(.75,.25+speed*.11):0)-me.amp)*ease;
   if(moving)me.phase+=dt*Math.PI*2*Math.min(2.4,speed/(me.H*.9));
   me.roar+=((warn&&!biting?1:0)-me.roar)*ease;me.bite=biting?Math.min(1,me.bite+dt*5):0;}
  const [tl,tr,sl,sr,al,ar,fl,fr,chest,head]=me.bones,t=me.clock,f=me.phase,sin=Math.sin(f),w=me.amp,g=me.bite,q=me.roar,idle=!moving&&!biting&&!still&&!warn?1:0;
  // standing: it breathes and looks about. Warning: arms out, head thrown back. Caught you: it grabs and shakes
  turn(me,chest,X,idle*Math.sin(t*2)*.04+(P.walk?w*.2:0)+g*.2-q*.12);if(P.walk)turn(me,chest,Y,w*.14*sin);
  turn(me,head,Y,idle*Math.sin(t*.7)*.45);turn(me,head,X,-q*.4+g*Math.sin(t*31)*.12);turn(me,head,Z,q*Math.sin(t*34)*.12+g*Math.sin(t*23)*.25);
  if(P.walk){turn(me,tl,X,-w*sin);turn(me,tr,X,w*sin);turn(me,sl,X,w*1.4*Math.max(0,Math.cos(f)));turn(me,sr,X,w*1.4*Math.max(0,-Math.cos(f)));
   me.fit.position.y+=Math.abs(Math.cos(f))*w*.05*me.H;}
  const swing=P.walk?w*.75*sin:0,claw=g*Math.sin(t*17)*.2;
  turn(me,al,X,swing-g*(1.2+claw)*P.reach);turn(me,al,Z,q*.9);
  turn(me,ar,X,-swing-g*(1.2-claw)*P.reach);turn(me,ar,Z,-q*.9);
  for(const [b,k] of [[fl,1],[fr,-1]])turn(me,b,X,-(P.walk?w*.45:0)-q*.5-g*(.45+claw*k)*P.reach);
  turn(me,me.jaw,X,g*(.45+Math.sin(t*19)*.15)+q*.35);
  me.holder.rotation.x=biting?-.12:0;}};
})();
