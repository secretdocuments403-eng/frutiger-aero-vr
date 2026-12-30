// Realistic surfaces: grain, grooves and depth on walls, floors and furniture.
// The pictures in tex/ are grey light-and-shade (made in code) that each surface's colour is multiplied by.
window.REAL=(()=>{
const names=['grain','plaster','concrete','tiles','wood','stone','carpet','fabric','asphalt','grass','metal'],imgs={},tex={},waiting=[];
let left=names.length;
const flat=new THREE.DataTexture(new Uint8Array([214,214,214,255]),1,1,THREE.RGBAFormat);flat.needsUpdate=true; // changes nothing until the picture arrives
const arrived=()=>{if(!--left)waiting.splice(0).forEach(f=>f());};
for(const n of names){const u=tex[n]={value:flat},im=new Image();
 im.onload=()=>{imgs[n]=im;const t=new THREE.Texture(im);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=4;t.needsUpdate=true;u.value=t;arrived();};
 im.onerror=arrived;im.src='tex/'+n+'.jpg';}

// multiplies a surface picture over part of a canvas painting. False while the picture is still loading
function lay(g,kind,repeat=1,x=0,y=0,w=256,h=256){const im=imgs[kind];if(!im)return false;
 g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.globalCompositeOperation='multiply';const sw=w/repeat,sh=h/repeat;
 for(let i=0;i<repeat;i++)for(let j=0;j<repeat;j++)g.drawImage(im,x+i*sw,y+j*sh,sw,sh);
 g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='lighter';g.globalAlpha=.19;g.drawImage(g.canvas,0,0); // give back the brightness
 g.restore();return true;}

// gives a plain coloured material a surface, worked out from where each point of the object is
const done=new WeakSet();
function surface(m,kind,scale=.5,amount=1){const up=/Up$/.test(kind);kind=kind.replace(/Up$/,'');if(done.has(m)||!tex[kind])return;done.add(m);
 m.userData.realKind=[kind,scale,up];
 const before=m.onBeforeCompile,key=before.toString();
 m.onBeforeCompile=(s,r)=>{before.call(m,s,r);s.uniforms.rDet=tex[kind];s.uniforms.rScale={value:scale};s.uniforms.rAmt={value:amount};s.uniforms.rTurn={value:up?1:0};
  // measured on the object itself, so the grain stays put on things that move
  s.vertexShader='varying vec3 vRL;varying float vRY;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
{vec4 rp=vec4(transformed,1.0);
#ifdef USE_INSTANCING
rp=instanceMatrix*rp;
#endif
vRL=rp.xyz*vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));vRY=(modelMatrix*rp).y;}`);
  s.fragmentShader='varying vec3 vRL;varying float vRY;uniform sampler2D rDet;uniform float rScale,rAmt,rTurn;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
{vec3 rn=abs(normalize(cross(dFdx(vRL),dFdy(vRL))));vec2 ruv=rn.y>max(rn.x,rn.z)?vRL.xz:(rn.x>rn.z?vRL.zy:vRL.xy);if(rTurn>0.5&&rn.y<0.5)ruv=ruv.yx;
 diffuseColor.rgb*=mix(1.0,texture2D(rDet,ruv*rScale).r*1.19,rAmt);
 if(rn.y<0.5&&vRY>-0.05)diffuseColor.rgb*=mix(0.76,1.0,smoothstep(0.0,0.9,vRY));}`);}; // darker where walls meet the ground
 m.customProgramCacheKey=()=>'real'+key;m.needsUpdate=true;}

// picks a surface from a thing's colour and size
const size=new THREE.Vector3(),grow=new THREE.Vector3(),hsl={};
function choose(o,m){const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();g.boundingBox.getSize(size).multiply(o.getWorldScale(grow));
 if(Math.max(Math.abs(size.x),Math.abs(size.y),Math.abs(size.z))<.45)return null;
 const named=m.userData.real||o.userData.real;if(named)return [].concat(named).concat(.6);
 const floor=Math.abs(size.y)<1.2&&Math.abs(size.x)>6&&Math.abs(size.z)>6;m.color.getHSL(hsl);const h=hsl.h*360;
 if(h>70&&h<165&&hsl.s>.3)return ['grass',floor?.3:.7];
 if(h>=12&&h<=48&&hsl.s>.25&&hsl.l<.55)return ['wood',.55];
 if(floor)return ['tiles',.5];
 if(hsl.s<.2)return hsl.l>.55?['plaster',.6]:['concrete',.35];
 return ['plaster',.7];}
function dress(root){if(!root||root.userData.noReal||!root.visible)return;
 if(root.isMesh&&!root.isSkinnedMesh)for(const m of [].concat(root.material)){
  if(m.isMeshBasicMaterial&&m.onBeforeCompile===THREE.Material.prototype.onBeforeCompile)continue; // lamps and glowing things
  if(done.has(m)||!m.color||m.map||m.transparent||m.vertexColors&&!m.userData.real||m.toneMapped===false||m.isShaderMaterial||m.isShadowMaterial||m.wireframe)continue;
  const c=choose(root,m);if(c)surface(m,c[0],c[1]);}
 for(const c of root.children)dress(c);}
// puts a surface into a painting made in the game, once the picture has loaded
function paintOn(t,kind,repeatX=1,repeatY=repeatX){whenReady(()=>{const c=t.image,g=c.getContext('2d'),im=imgs[kind];if(!im)return;
 g.save();g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='multiply';const w=c.width/repeatX,h=c.height/repeatY;
 for(let i=0;i<repeatX;i++)for(let j=0;j<repeatY;j++)g.drawImage(im,i*w,j*h,w,h);
 g.globalCompositeOperation='lighter';g.globalAlpha=.19;g.drawImage(c,0,0);g.restore();t.needsUpdate=true;});}
const whenReady=f=>left?waiting.push(f):f();
let next=0;
function tick(t,scene,renderer){if(left||t<next||!renderer.capabilities.isWebGL2)return;next=t+1200;dress(scene);}
return{lay,surface,dress,tick,paintOn,whenReady,image:k=>imgs[k],ready:()=>!left};})();
