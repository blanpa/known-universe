// The animation loop: easing, flight, idle skipping.
import { dragging } from './interact.js';
import { navWorld } from './nav.js';
import { render } from './render.js';
import { SUN } from './solar-data.js';
import { S, V } from './state.js';
import { camDist, camFwd, camRight, camUp, ctr, keys, tgtCtr } from './view.js';
// ---- loop ----
let last=0, lastDraw=0;
// the easing constants are per frame at 60 Hz; this makes them per time, so a 120-Hz screen is not twice as fast
const ease=(k,n)=>1-Math.pow(1-k,n);
export function frame(t){
  const dt=Math.min(0.05,(t-last)/1000||0); last=t;
  const n60=dt*60;                         // this frame in units of a 60-Hz one
  if(V.FOLLOW){                            // locked body → view centre tracks it every frame
    const w=V.FOLLOW===SUN?[0,0,0]:navWorld(V.FOLLOW);
    if(w&&isFinite(w[0]+w[1]+w[2])){ tgtCtr.x=w[0]; tgtCtr.y=w[1]; tgtCtr.z=w[2]; } else V.FOLLOW=null;
  }
  if(S.autorot&&!dragging) V.tgtYaw+=dt*0.10;
  // free-flight thrust (WASD / arrows, R·F up·down) — step scales with zoom level
  if(keys.size){
    if(S.realScale) V.flySpeed=Math.min(V.flySpeed*Math.pow(1.06,n60)+0.06*n60,150); else V.flySpeed=1;
    const step=(S.realScale?S.camZ*V.flySpeed:Math.max(S.camZ,camDist))*0.06*n60; let mx=0,my=0,mz=0;
    if(keys.has('w')){mx+=camFwd[0];my+=camFwd[1];mz+=camFwd[2];}
    if(keys.has('s')){mx-=camFwd[0];my-=camFwd[1];mz-=camFwd[2];}
    if(keys.has('d')){mx+=camRight[0];my+=camRight[1];mz+=camRight[2];}
    if(keys.has('a')){mx-=camRight[0];my-=camRight[1];mz-=camRight[2];}
    if(keys.has('r')){mx+=camUp[0];my+=camUp[1];mz+=camUp[2];}
    if(keys.has('f')){mx-=camUp[0];my-=camUp[1];mz-=camUp[2];}
    tgtCtr.x+=mx*step; tgtCtr.y+=my*step; tgtCtr.z+=mz*step;
    S.autorot=false; S.pinned=null; V.FOLLOW=null;
  } else V.flySpeed=1;
  if(t-lastDraw>=V.nextMs) V.dirty=true;   // a moving layer asked for this frame, see wake()
  // render only when the view is changing or something is V.dirty (idle → ~0 CPU)
  // the centre has arrived when it is a ten-thousandth of the framing off (or at the precision of a
  // double): an absolute threshold let it stop up to 2 AU short of its target in real scale
  const near=Math.max(S.camZ*1e-4, (Math.abs(ctr.x)+Math.abs(ctr.y)+Math.abs(ctr.z))*1e-14);
  const anim=(S.autorot&&!dragging)||dragging||keys.size>0
    ||Math.abs(V.tgtYaw-S.yaw)>1e-4||Math.abs(V.tgtPitch-S.pitch)>1e-4
    ||Math.abs(V.tgtCamZ-S.camZ)>S.camZ*2e-4+1e-12
    ||(Math.abs(tgtCtr.x-ctr.x)+Math.abs(tgtCtr.y-ctr.y)+Math.abs(tgtCtr.z-ctr.z))>near;
  if(V.dirty||anim){
    const kc=ease(0.18,n60), kv=ease(0.12,n60);
    ctr.x+=(tgtCtr.x-ctr.x)*kc; ctr.y+=(tgtCtr.y-ctr.y)*kc; ctr.z+=(tgtCtr.z-ctr.z)*kc;
    S.yaw+=(V.tgtYaw-S.yaw)*kv; S.pitch+=(V.tgtPitch-S.pitch)*kv;
    // Zoom eases GEOMETRICALLY. The additive lerp moved a fixed fraction of the absolute
    // gap, which over a range spanning 22 orders of magnitude meant the last decades
    // crawled — a hard scroll took hundreds of frames to land. A constant ratio per unit
    // of time covers each decade in the same time, which is also how a log zoom should feel.
    S.camZ = (S.camZ>0 && V.tgtCamZ>0) ? S.camZ*Math.pow(V.tgtCamZ/S.camZ, kv)
                                     : S.camZ+(V.tgtCamZ-S.camZ)*kv;
    V.dirty=false; lastDraw=t;             // before the frame: an image that arrives while it draws asks for the next one
    try{ render(); }catch(err){ if(!window.__rerr){ window.__rerr=1; console.error('render error:',err); } }
  }
  requestAnimationFrame(frame);
}
