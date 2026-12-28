// Stars move. Proper motion and radial velocity give every catalogue star a 3D velocity
// relative to the Sun; over ±2 Myr straight-line motion is exact enough (the Galactic
// potential bends a nearby star's path by far less than the catalogue errors do). The
// Sun stays at the origin — the velocities are relative to it already.
import { encounters as encountersStore } from '../lib/stores.js';
import { STARS } from './data.js';
import { HYG } from './solar-data.js';
import { S } from './state.js';
import { scale } from './view.js';

const MAS2RAD=Math.PI/(180*3600*1000), KMS2PCYR=1.0227e-6;
// unit direction, distance (pc), proper motion (mas/yr), radial velocity (km/s) → pc/yr
export function velocityOf(dir,d,pr,pd,rv){
  const cd=Math.hypot(dir[0],dir[1])||1e-6;
  const ex=-dir[1]/cd, ey=dir[0]/cd;                                  // east
  const nx=-dir[2]*dir[0]/cd, ny=-dir[2]*dir[1]/cd, nz=cd;            // north
  const vE=(pr||0)*MAS2RAD*d, vN=(pd||0)*MAS2RAD*d, vR=(rv||0)*KMS2PCYR;
  return [ex*vE+nx*vN+dir[0]*vR, ey*vE+ny*vN+dir[1]*vR, nz*vN+dir[2]*vR];
}
for(const s of HYG)   s._v=velocityOf([s.dx,s.dy,s.dz], s.d, s.pr, s.pd, s.rv);
for(const s of STARS) s._v=velocityOf([s._dx,s._dy,s._dz], s._r, s.pr, s.pd, s.rv);

// Catalogue positions carry an epoch (HYG and the exoplanet hosts J2000.0, Gaia DR3 2016.0,
// imported rows their own). The map shows the sky at the displayed date: today, or today
// plus the timeline's offset — so a fast star stands where it is now, not where it was in 2000.
export const yearsSinceJ2000=()=> (Date.now()/86400000+2440587.5-2451545.0)/365.25;
export const tNow=()=> yearsSinceJ2000() + (S.pm ? S.pmYears : 0);   // years from J2000.0 to the displayed date
export const tSince=epoch=> tNow() - (epoch-2000);                     // the same from another catalogue epoch
export const epochNow=()=> 2000 + tNow();                              // the displayed date as a Julian epoch
export function hygPos(s,t){ return [s.dx*s.d+s._v[0]*t, s.dy*s.d+s._v[1]*t, s.dz*s.d+s._v[2]*t]; }
export function hostPos(s,t){ return [s._dx*s._r+s._v[0]*t, s._dy*s._r+s._v[1]*t, s._dz*s._r+s._v[2]*t]; }

// Where every catalogue star stands on the scaled world (_wx,_wy,_wz) and how far it is (_dNow, pc)
// at the displayed date. That changes with the date and the scale mode, not with the camera, so a
// drag or a zoom reuses it; 1e-4 yr is 52 minutes, a thousandth of an arcsecond for Barnard's star.
let _placed='';
function place(s,q){ const L=Math.hypot(q[0],q[1],q[2])||1e-9, k=scale(L)/L;
  s._wx=q[0]*k; s._wy=q[1]*k; s._wz=q[2]*k; s._dNow=L; }
export function placeStars(){
  const t=tNow(), key=Math.round(t*1e4)+'|'+S.realScale; if(key===_placed) return; _placed=key;
  for(const s of HYG) place(s,hygPos(s,t));
  for(const s of STARS) place(s,hostPos(s,t));
}

// Close encounters: for a straight path r + v·t the nearest point to the Sun is at
// t* = −(r·v)/|v|², d* = |r + v·t*|. Stars with a measured radial velocity only.
export const ENCOUNTERS=(()=>{
  const out=[];
  for(const s of HYG){
    if(s.rv===undefined) continue;
    const v=s._v, rx=s.dx*s.d, ry=s.dy*s.d, rz=s.dz*s.d;
    const vv=v[0]*v[0]+v[1]*v[1]+v[2]*v[2]; if(vv<=0) continue;
    const t=-(rx*v[0]+ry*v[1]+rz*v[2])/vv; if(Math.abs(t)>2e6) continue;
    const d=Math.hypot(rx+v[0]*t, ry+v[1]*t, rz+v[2]*t);
    if(d<1.5 && d<s.d*0.9) out.push({s, t:Math.round(t-yearsSinceJ2000()), d, v:Math.sqrt(vv)/KMS2PCYR});   // t from today, not from J2000
  }
  out.sort((a,b)=>a.d-b.d);
  return out.slice(0,40);
})();
encountersStore.set(ENCOUNTERS.map((e,i)=>({ i, name:e.s.n||'HIP '+e.s.hip, t:e.t, d:e.d, v:e.v, dNow:e.s.d })));
