// HYG background star field (2D fallback + projection for picking).
import { ctx } from './canvas.js';
import { glStars } from './gl.js';
import { LBL, P_SEL, P_STAR } from './labels.js';
import { placeStars } from './motion.js';
import { HYG } from './solar-data.js';
import { S, V } from './state.js';
import { H, W, _pj, camDist, camPos, lodDepth, project, projectInto } from './view.js';
// ---- HYG background starfield ----
export let hygProj=[];
export function projectHyg(){
  hygProj.length=0; if(!S.hyg) return;
  placeStars();                                    // J2000 positions, moved to the displayed date
  for(const s of HYG){
    const p=projectInto(s._wx,s._wy,s._wz,_pj);
    if(p.depth<=V.NEAR) continue;
    if(p.x<-90||p.x>W+90||p.y<-90||p.y>H+90) continue;
    s._mApp=s.m;
    if(S.skyMode&&camDist>1e-4){                     // from another star: the distance modulus shifts
      const dc=Math.hypot(s._wx-camPos[0],s._wy-camPos[1],s._wz-camPos[2]);
      s._mApp=s.m+5*Math.log10(Math.max(dc,1e-9)/Math.max(s._dNow,1e-9)); }
    let bright=6.8-s._mApp; if(bright<0) bright=0;
    // sky view: the camera is a point, so size follows apparent magnitude alone (as the GPU pass does)
    const size=S.skyMode ? Math.min(4.5,0.5+bright*0.42)*(1+0.1*Math.log2(V.fovK)) : (0.4+bright*0.34)*V.foc*0.0032/lodDepth(p.depth);
    if(size<0.34 && s!==S.hover && s!==S.pinned) continue;   // cull sub-pixel stars
    s._sx=p.x; s._sy=p.y; s._depth=p.depth; s._z2=p.z2; s._bright=bright; s._size=size;
    hygProj.push(s);
  }
  if(!glStars()) hygProj.sort((a,b)=>a._z2-b._z2);   // painter's order: only the 2D fallback paints them
}
export function drawHyg(){ LBL.prio=P_STAR;
  for(const s of hygProj){
    const bright=s._bright, size=Math.max(0.35, Math.min(3.6, s._size));
    const c=s.c, a=Math.max(.22,Math.min(1,(0.28+bright*0.12)*Math.min(1,1.9-(S.skyMode?0:lodDepth(s._depth))*0.4)));
    const sel=(s===S.hover||s===S.pinned);
    ctx.beginPath(); ctx.arc(s._sx,s._sy, sel?size+1.4:size, 0, 6.2832);
    ctx.fillStyle=`rgba(${c[0]},${c[1]},${c[2]},${a})`; ctx.fill();
    if(bright>5.2||sel){                               // glow for the bright named stars
      ctx.beginPath(); ctx.arc(s._sx,s._sy,size*2.6,0,6.2832);
      ctx.fillStyle=`rgba(${c[0]},${c[1]},${c[2]},${a*0.12})`; ctx.fill();
    }
    if(sel){ ctx.beginPath(); ctx.arc(s._sx,s._sy,size+7,0,6.2832);
      ctx.strokeStyle='rgba(79,214,200,.9)'; ctx.lineWidth=1.2; ctx.stroke(); }
    if(s.n && (sel || (s.m<hygLabelLimit() && S.camZ<3.2))){   // label very bright / selected
      ctx.font=(sel?'11px':'9.5px')+' ui-monospace,monospace';
      ctx.fillStyle=`rgba(${c[0]},${c[1]},${c[2]},${sel?1:.6})`;
      LBL.prio=sel?P_SEL:P_STAR;
      ctx.fillText(s.n, s._sx+size+4, s._sy+3); LBL.prio=P_STAR;
    }
  }
}

// the brightest names: on the map the first-magnitude stars, in the telescope ever fainter
// ones as the field narrows (2.5 mag per doubling of the zoom, about what a chart shows)
export function hygLabelLimit(){ return S.skyMode ? 2.9+2.5*Math.log2(V.fovK) : 1.7; }
// sky view with GPU stars: the points come from the GL pass, the names from here
export function drawHygLabels(){
  if(!S.skyMode) return;
  const lim=hygLabelLimit();
  if(camDist>1e-4){                                  // standing at another star: the Sun is one of the stars
    const sp=project(0,0,0);
    if(sp.depth>V.NEAR){
      const m=4.83+5*Math.log10(camDist/10), bright=Math.max(0,6.8-m), size=Math.min(4.5,0.5+bright*0.42)*(1+0.1*Math.log2(V.fovK));
      ctx.beginPath(); ctx.arc(sp.x,sp.y,Math.max(0.6,size),0,6.2832); ctx.fillStyle='rgba(255,240,190,0.95)'; ctx.fill();
      ctx.beginPath(); ctx.arc(sp.x,sp.y,size*2.6+1,0,6.2832); ctx.fillStyle='rgba(255,230,160,0.14)'; ctx.fill();
      ctx.font='10px ui-monospace,monospace'; ctx.fillStyle='rgba(255,238,178,0.9)'; LBL.prio=P_SEL;
      ctx.fillText(`Sun · ${m.toFixed(1)} mag`, sp.x+size+4, sp.y+3); LBL.prio=P_STAR;
    }
  }
  for(const s of hygProj){
    if(!s.n) continue;
    const sel=(s===S.hover||s===S.pinned); if(!(sel||(s._mApp??s.m)<lim)) continue;
    const c=s.c, size=Math.max(0.35, Math.min(4.5, s._size));
    if(sel){ ctx.beginPath(); ctx.arc(s._sx,s._sy,size+7,0,6.2832);
      ctx.strokeStyle='rgba(79,214,200,.9)'; ctx.lineWidth=1.2; ctx.stroke(); }
    ctx.font=(sel?'11px':'9.5px')+' ui-monospace,monospace';
    ctx.fillStyle=`rgba(${c[0]},${c[1]},${c[2]},${sel?1:.7})`;
    LBL.prio=sel?P_SEL:P_STAR;
    ctx.fillText(s.n, s._sx+size+4, s._sy+3); LBL.prio=P_STAR;
  }
}
