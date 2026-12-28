// Picking: 2D projections and the GPU point clouds.
import { cluProj, dsoProj, pulsarProj } from './deep.js';
import { SURF } from './earth.js';
import { galProj } from './galaxies.js';
import { beltEpoch, beltRaw, gaiaPm, gaiaQ, gaiaRange, gaiaRaw, glOK, needGaiaQ, qsoRaw, webRaw } from './gl.js';
import { hygProj } from './hyg.js';
import { tSince } from './motion.js';
import { sgraScreen } from './mw.js';
import { lastSun, order } from './render.js';
import { SGRA } from './sky-data.js';
import { SUNHIT, solarJD } from './solar-data.js';
import { solarProj } from './solar.js';
import { S, V } from './state.js';
import { sysProj } from './system.js';
import { userProj } from './userdata.js';
import { AU_PC, camBasis, camFwd, camRight, camUp, ctr, scale } from './view.js';
// ---- picking ----
export function pick(mx,my){
  if(SURF.on) return null;                 // surface map: nothing to pick
  if(V.ROUTE&&V.ROUTE._sx!==undefined){        // interstellar route craft (outside the solar LOD)
    const dx=V.ROUTE._sx-mx, dy=V.ROUTE._sy-my;
    if(dx*dx+dy*dy<14*14) return V.ROUTE._o;
  }
  if(V.sysA>0.5){                            // planets of a focused exoplanet system
    let best=null,bd=1e9;
    for(const it of sysProj){ const dx=it.x-mx,dy=it.y-my,d=dx*dx+dy*dy;
      const rr=Math.max(12,it.px+8); if(d<rr*rr && d<bd){bd=d;best=it.o;} }
    if(best) return best;
  }
  if(V.solarA>0.5){                          // zoomed into the solar system
    let best=null,bd=1e9;
    for(const it of solarProj){ const dx=it.x-mx,dy=it.y-my,d=dx*dx+dy*dy;
      const rr=Math.max(13,it.px+8); if(d<rr*rr && d<bd){bd=d;best=it.o;} }
    if(best) return best;
  }
  let best=null,bd=18*18;
  if(S.user) for(const o of userProj){        // imported rows first: they are what you are checking
    const dx=o._sx-mx,dy=o._sy-my,d=dx*dx+dy*dy;
    if(d<12*12 && d<bd){bd=d;best=o;}
  }
  for(const s of order){
    const dx=s._sx-mx,dy=s._sy-my,d=dx*dx+dy*dy;
    if(d<bd){bd=d;best=s;}
  }
  if(S.galaxies) for(const g of galProj){
    const dx=g._sx-mx,dy=g._sy-my,d=dx*dx+dy*dy;
    if(d<bd){bd=d;best=g;}
  }
  if(S.dso) for(const o of dsoProj){
    const dx=o._sx-mx,dy=o._sy-my,d=dx*dx+dy*dy;
    if(d<17*17 && d<bd){bd=d;best=o;}
  }
  if(S.psr) for(const o of pulsarProj){
    const dx=o._sx-mx,dy=o._sy-my,d=dx*dx+dy*dy;
    if(d<13*13 && d<bd){bd=d;best=o;}
  }
  if(S.oclu) for(const o of cluProj){
    const dx=o._sx-mx,dy=o._sy-my,d=dx*dx+dy*dy;
    if(d<13*13 && d<bd){bd=d;best=o;}
  }
  if(S.hyg){ let hb=13*13;                 // tighter radius for dense field
    for(const g of hygProj){
      const dx=g._sx-mx,dy=g._sy-my,d=dx*dx+dy*dy;
      if(d<hb && d<bd){bd=d;best=g;}
    }
  }
  if(S.mw && sgraScreen){                  // Sagittarius A*
    const dx=sgraScreen.x-mx,dy=sgraScreen.y-my,d=dx*dx+dy*dy;
    if(d<15*15 && d<bd){ bd=d; best=SGRA; }
  }
  if(V.solarA<0.3 && lastSun.depth>V.NEAR){    // Sun = fly-in target (when zoomed out)
    const dx=lastSun.x-mx,dy=lastSun.y-my;
    if(dx*dx+dy*dy<16*16) return SUNHIT;
  }
  return best;
}
// CPU picking of the anonymous GPU point clouds (click only — too heavy for hover). It places each
// record as the vertex shader does — proper motion, the belt's drift, the RUWE filter — so a click
// lands on the point that is drawn. The records store 16-bit angles and distances: tables of all
// 65,536 values replace the trigonometry, and 1.6 million stars take tens of milliseconds.
const D2R=Math.PI/180, U16=65536;
let TRIG=null;
function trigTables(){
  if(!TRIG){ TRIG={ cr:new Float64Array(U16), sr:new Float64Array(U16), cd:new Float64Array(U16), sd:new Float64Array(U16) };
    for(let i=0;i<U16;i++){ const r=i*(360/65535)*D2R, d=(i*(180/65535)-90)*D2R;
      TRIG.cr[i]=Math.cos(r); TRIG.sr[i]=Math.sin(r); TRIG.cd[i]=Math.cos(d); TRIG.sd[i]=Math.sin(d); } }
  return TRIG;
}
const KP=[0,-0.39777716,0.91748206];                           // the ecliptic pole, as in the shader
export function gpuPick(mx,my){
  if(SURF.on||!glOK||!S.gpu) return null;
  const layers=[];
  if(gaiaRaw&&S.gaia) layers.push(['gaia',gaiaRaw,gaiaRange]);
  if(V.solarA<0.5){ if(webRaw&&S.web) layers.push(['web',webRaw,600e6]); if(qsoRaw&&S.qso) layers.push(['qso',qsoRaw,13000e6]); }
  if(V.solarA>0.05&&beltRaw&&S.belt) layers.push(['belt',beltRaw,120*AU_PC]);
  const {cr,sr,cd,sd}=trigTables(), R=new Float64Array(U16), dir=[0,0,0], bdir=[0,0,0];
  // the projection of view.js, written out on the camera's axes: this loop runs 1.6 million times
  camBasis(); const [r0,r1,r2]=camRight, [u0,u1,u2]=camUp, [f0,f1,f2]=camFwd, foc=V.foc*V.fovK, camZ=S.camZ, near=V.NEAR, ox=mx-V.cx, oy=V.cy-my;
  let best=null, bd=9*9;
  for(const [type,bytes,range] of layers){
    const rec=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength), n=(bytes.length/8)|0;
    for(let i=0;i<U16;i++) R[i]=scale(i/65535*range);
    const pm=type==='gaia'&&gaiaPm&&(gaiaPm.length/4|0)===n ? new DataView(gaiaPm.buffer,gaiaPm.byteOffset,gaiaPm.byteLength) : null;
    const q=type==='gaia'&&S.ruwe&&gaiaQ&&(gaiaQ.length/12|0)===n ? gaiaQ : null;
    const k=tSince(2016)*4.84813681e-9, drift=type==='belt'&&beltEpoch ? solarJD()-beltEpoch : 0;
    for(let i=0;i<n;i++){ const b=i*8;
      if(q&&q[i*12+4]>28) continue;                              // RUWE × 20, hidden above 1.4
      const ir=rec.getUint16(b,true), id=rec.getUint16(b+2,true), iu=rec.getUint16(b+4,true), c=cd[id];
      let x=c*cr[ir], y=c*sr[ir], z=sd[id];
      if(pm){ const pr=pm.getInt16(i*4,true)*k, pd=pm.getInt16(i*4+2,true)*k, th=Math.sqrt(pr*pr+pd*pd);
        if(th>1e-9){ const ct=Math.cos(th), st=Math.sin(th)/th;   // along a great circle: east·pr + north·pd
          const ex=-sr[ir]*pr-z*cr[ir]*pd, ey=cr[ir]*pr-z*sr[ir]*pd, ez=c*pd;
          x=x*ct+ex*st; y=y*ct+ey*st; z=z*ct+ez*st; } }
      if(drift){ const a=0.0172021242/Math.pow(Math.max(0.05,iu/65535*120),1.5)*drift, ca=Math.cos(a), sa=Math.sin(a), kd=(KP[1]*y+KP[2]*z)*(1-ca);
        const cx=KP[1]*z-KP[2]*y, cy=KP[2]*x, cz=-KP[1]*x;
        x=x*ca+cx*sa; y=y*ca+cy*sa+KP[1]*kd; z=z*ca+cz*sa+KP[2]*kd; }
      const r=R[iu], X=x*r-ctr.x, Y=y*r-ctr.y, Z=z*r-ctr.z, depth=camZ+X*f0+Y*f1+Z*f2;
      if(depth<=near) continue;
      const dx=foc*(X*r0+Y*r1+Z*r2)/depth-ox, dy=foc*(X*u0+Y*u1+Z*u2)/depth-oy, d2=dx*dx+dy*dy;
      if(d2<bd){ bd=d2; best={type,rec,i,n,dist:iu/65535*range}; bdir[0]=x; bdir[1]=y; bdir[2]=z;
        dir[0]=c*cr[ir]; dir[1]=c*sr[ir]; dir[2]=sd[id]; }
    }
  }
  if(!best) return null;
  const {type,rec,i,n}=best, b6=rec.getUint8(i*8+6), b7=rec.getUint8(i*8+7);
  // a star keeps its catalogue direction (epoch 2016), a small body the place it has drifted to
  const o={gpick:type, _dir:type==='belt'?bdir:dir, d:best.dist};
  if(type==='gaia'){ o.n='Gaia DR3 star'; o.mag=b6/255*28-2; o.bprp=b7/255*6-1;
    if(gaiaPm&&(gaiaPm.length/4|0)===n){ const pv=new DataView(gaiaPm.buffer,gaiaPm.byteOffset,gaiaPm.byteLength);
      o.pr=pv.getInt16(i*4,true); o.pd=pv.getInt16(i*4+2,true); }
    if(gaiaQ) gaiaQuality(o,i,n);
    else needGaiaQ().then(()=>{ gaiaQuality(o,i,n); V.lastInfo=undefined; V.dirty=true; }); }   // the card fills in when the file is here
  else if(type==='web'){ o.n='2MRS galaxy'; o.kmag=b6/255*16; }
  else if(type==='qso'){ o.n='Quasar'; o.z=b6/20; }
  else { o.n=['Main-belt asteroid','Jupiter trojan','Near-Earth object','Trans-Neptunian object'][b7]||'Asteroid'; o.H=b6/10; o.rAU=best.dist/AU_PC; }
  return o;
}
function gaiaQuality(o,i,n){
  if(!gaiaQ||(gaiaQ.length/12|0)!==n) return;
  const qv=new DataView(gaiaQ.buffer,gaiaQ.byteOffset,gaiaQ.byteLength), b=i*12, fl=qv.getUint8(b+5);
  o.eplx=qv.getUint16(b,true)/100; o.epm=qv.getUint16(b+2,true)/100; o.ruwe=qv.getUint8(b+4)/20;
  o.dlo=qv.getUint16(b+6,true)/65535*gaiaRange; o.dhi=qv.getUint16(b+8,true)/65535*gaiaRange; o.bj=!!(fl&1);
  if(fl&2) o.rv=qv.getInt16(b+10,true)/10;
}
