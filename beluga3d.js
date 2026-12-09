/* Beluga 3D : modèle glTF affiché dans un canvas plein écran pendant le décollage.
   Expose window.Beluga3D = { ok, ready:Promise<boolean>, fly({duration}) }.
   Si WebGL ou le modèle échoue, ok reste false et script.js retombe sur le dessin SVG. */
import * as THREE from 'three';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {RoomEnvironment} from './vendor/RoomEnvironment.js';

const API=window.Beluga3D={ok:false,ready:null,fly:()=>Promise.resolve()};
const MODEL='assets/beluga.glb',LEN=13.06; /* longueur du modèle en unités */
const FOV=30,ZA=-.25,ZB=.3;                               /* profondeur de départ/arrivée, en fraction de la distance caméra */

const bez=(x1,y1,x2,y2)=>{
 const cx=3*x1,bx=3*(x2-x1)-cx,ax=1-cx-bx,cy=3*y1,by=3*(y2-y1)-cy,ay=1-cy-by;
 const X=t=>((ax*t+bx)*t+cx)*t,Y=t=>((ay*t+by)*t+cy)*t;
 return x=>{let t=x;for(let i=0;i<8;i++){const e=X(t)-x,d=(3*ax*t+2*bx)*t+cx;if(Math.abs(e)<1e-5||Math.abs(d)<1e-6)break;t-=e/d}return Y(Math.min(1,Math.max(0,t)))};
};
const ease=u=>Math.pow(u,1.3);                              /* accélération progressive, façon décollage */

API.ready=(async()=>{
 try{
  const cv=document.getElementById('beluga3d');
  const renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.setClearColor(0,0);
  const scene=new THREE.Scene();
  scene.environment=new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),.04).texture;
  const key=new THREE.DirectionalLight(0xfff0d8,2.2);key.position.set(5,8,6);scene.add(key);
  const rim=new THREE.DirectionalLight(0xd8b878,1.3);rim.position.set(-6,2,-8);scene.add(rim);
  const cam=new THREE.PerspectiveCamera(FOV,1,.5,300);

  const gltf=await new GLTFLoader().loadAsync(MODEL);
  const model=gltf.scene,rig=new THREE.Group();
  const box=new THREE.Box3().setFromObject(model);model.position.sub(box.getCenter(new THREE.Vector3()));
  rig.add(model);scene.add(rig);
  /* hélices : l'axe de rotation est le Y local du maillage, centré sur l'origine */
  const blades=['BladesLeft_1','BladesRight_2'].map(n=>model.getObjectByName(n)?.children[0]).filter(Boolean);

  /* préchauffage : envoie textures et shaders au GPU avant le décollage */
  renderer.setSize(64,64,false);cam.aspect=1;cam.updateProjectionMatrix();cam.position.z=40;
  renderer.compile(scene,cam);renderer.render(scene,cam);

  API.fly=({duration=7500}={})=>new Promise(resolve=>{
   const W=innerWidth,H=innerHeight,portrait=W<H;
   duration=Math.max(duration,9500);                         /* plus grand = plus lent, pour garder de la présence */
   renderer.setSize(W,H,false);cam.aspect=W/H;
   const pw=Math.min(W*(portrait?1.9:1.12),1700),k=pw/LEN;   /* longueur du Beluga à l'écran : plus long que l'écran */                /* pixels par unité à z=0 */
   const d=(H/k)/2/Math.tan(THREE.MathUtils.degToRad(FOV/2));cam.position.set(0,0,d);cam.lookAt(0,0,0);cam.updateProjectionMatrix();
   const Z0=d*ZA,Z1=d*ZB,mag=z=>d/(d-z);
   const sx=W+pw*.62*mag(Z0)+60,sy=H*.9,ex=-(pw*.62*mag(Z1)+60);
   const ey=sy-(sy-H*.48)/(sx-W/2)*(sx-ex);              /* trajectoire droite qui traverse le centre de l'écran */
   const pos=(e,o=new THREE.Vector3())=>{
    const z=Z0+(Z1-Z0)*e,m=mag(z)*k,X=sx+(ex-sx)*e,Y=sy+(ey-sy)*e;
    return o.set((X-W/2)/m,-(Y-H/2)/m,z);
   };
   const a=new THREE.Vector3(),b=new THREE.Vector3(),clock=new THREE.Clock();
   cv.style.display='block';const t0=performance.now();let last=t0;
   const step=now=>{
    const u=Math.min(1,(now-t0)/duration),e=ease(u),dt=(now-last)/1000;last=now;
    pos(e,a);pos(e<.99?e+.01:e-.01,b);if(e>=.99)b.sub(a).negate().add(a);
    rig.position.copy(a);rig.lookAt(b);
    rig.rotateZ(-.32+Math.sin(u*7)*.08);                   /* inclinaison dans le virage */
    rig.rotateX(Math.sin(u*5+1)*.025);
    blades.forEach(m=>m.rotation.y+=dt*34);
    renderer.render(scene,cam);
    if(u<1)requestAnimationFrame(step);else{cv.style.display='none';resolve()}
   };
   requestAnimationFrame(step);
  });
  API.ok=true;return true;
 }catch(err){console.warn('Beluga 3D indisponible, repli sur le dessin :',err);return false}
})();