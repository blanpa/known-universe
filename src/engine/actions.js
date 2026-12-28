// Actions: everything a button, a key or a search can ask the engine to do.
import { api } from '../lib/api.js';
import { refreshLive } from '../lib/live.js';
import { facColor as facColorStore, searchMsg as searchMsgStore, timeBar as timeBarStore } from '../lib/stores.js';
import { clickToggle, syncToggle } from './controls.js';
import { GAL, PC2LY, STARS } from './data.js';
import { nameOf, physPos, worldPos } from './entity.js';
import { crossmatch } from './crossmatch.js';
import { exportTable } from './exports.js';
import { queryField } from './fieldquery.js';
import { fmt } from './hud.js';
import { zoomRange } from './interact.js';
import { ENCOUNTERS, hostPos, hygPos, tNow } from './motion.js';
import { CLUSTERS, DSO, PULSARS, SGRA } from './sky-data.js';
import { FAC, HYG, PROBES, SMALL, SOLAR_BODIES, SUN, TNOS, dateStr, eclToWorld, solarJD, updateSolarPositions } from './solar-data.js';
import { ISO, placeBody } from './solar.js';
import { STATIONS, inOrbitAt } from './stations.js';
import { S, V } from './state.js';
import { ST, setBlink, setSurvey } from './survey.js';
import { setTime, sliderOf } from './timeline.js';
import { computeRoute, computeTransfer } from './transfer.js';
import { USER, clearUser, importUser, removeSet } from './userdata.js';
import { H, W, camCosmos, camSolar, compress, ctr, invScale, lookAlong, scale, tgtCtr } from './view.js';
// Each is a plain function; the ones the UI needs are published on `api` at the end.

// ---- one-line feedback (search, measure, share) ----
let _lastMsg='';
export function msg(t){ _lastMsg=t||''; searchMsgStore.set(_lastMsg); }
export const msgText=()=>_lastMsg;

// ---- the selected object ----
const current=()=>S.pinned||S.hover;
export function deselect(){ S.pinned=null; S.hover=null; V.FOLLOW=null; V.lastInfo=undefined; V.dirty=true; }
export function lockToggle(){                 // keep it centred while zooming / time-travelling
  const b=current(); if(!b) return;
  if(V.FOLLOW===b) V.FOLLOW=null;
  else { const w=worldPos(b);
    if(w&&isFinite(w[0]+w[1]+w[2])){ tgtCtr.x=w[0]; tgtCtr.y=w[1]; tgtCtr.z=w[2]; V.FOLLOW=b; S.autorot=false; syncToggle('t-rot',false); } }
  V.lastInfo=undefined; V.dirty=true;
}
export function setCourse(){ const b=current(); if(!b||!physPos(b)) return; V.navTarget=b; V.lastInfo=undefined; V.dirty=true; }
export function clearCourse(){ V.navTarget=null; V.lastInfo=undefined; V.dirty=true; }
export function engageCourse(){
  const t=V.navTarget; if(!t) return;
  if(t.p&&t._dx!==undefined){ V.focusSys=t; V.focusSysW=objWorld(t); }
  if(objWorld(t)) flyTo(t);
  else { const w=worldPos(t); if(w) aim(w[0],w[1],w[2], scale(3e-6)); }
}
export function routeToggle(){                // 1g starship to a star / galaxy / anything cosmic
  const b=current(); if(!b) return;
  if(V.ROUTE&&V.ROUTE.o===b){ V.ROUTE=null; V.lastInfo=undefined; V.dirty=true; } else computeRoute(b);
}
export function transferToggle(){             // Lambert transfer Earth → a solar-system body
  const b=current(); if(!b) return;
  if(V.TRANSFER&&V.TRANSFER.to===b){ V.TRANSFER=null; V.lastInfo=undefined; V.dirty=true; } else computeTransfer(b);
}

// ---- camera moves ----
// the compact overview: everything in one view, distances compressed (the tour uses it)
export function goCosmos(){ if(S.skyMode) skyView(false); if(S.realScale) clickToggle('t-real'); V.tgtCamZ=camCosmos(); }
export function enterSolar(){ if(S.skyMode) skyView(false);
  S.pinned=null; S.hover=null; V.FOLLOW=null;            // a lock on Jupiter would pull the centre straight back
  V.tgtCamZ=camSolar(); V.tgtPitch=-0.5;
  tgtCtr.x=tgtCtr.y=tgtCtr.z=0; }
// Neither of these changes the scale mode: "Back out" and "Reset" used to jump to the
// compact overview, so switching the compact view off never stuck — it came back with
// the next button. The mode is the user's choice; only the tour and the far rungs of
// the ladder (beyond what real scale can hold) switch it, and say so.
export function toggleSolar(){                 // fly in / back out — a pure camera move along the scale
  if(!S.skyMode&&V.solarA>0.5){                // out to the nearest stars, in the current mode
    V.FOLLOW=null; V.focusSys=null; V.tgtPitch=-0.35; tgtCtr.x=tgtCtr.y=tgtCtr.z=0; V.tgtCamZ=scale(6); }
  else enterSolar();
  S.pinned=null; V.dirty=true;
}
export function resetView(){                   // the view you started with
  V.tgtYaw=0.5; V.tgtPitch=-0.5; S.focusStar=null; S.pinned=null; S.hover=null;
  V.focusSys=null; V.FOLLOW=null; V.navTarget=null; V.ROUTE=null; V.TRANSFER=null;
  if(S.skyMode) skyView(false);
  if(!S.realScale) clickToggle('t-real');          // the start is real scale: first, it converts the old centre …
  V.FOLLOW=null; tgtCtr.x=tgtCtr.y=tgtCtr.z=0;     // … and then back to the Sun
  V.tgtCamZ=camSolar();                            // … framing Neptune's orbit
  S.autorot=false; syncToggle('t-rot',false); V.lastInfo=undefined; V.dirty=true;
}
// the scale ladder: frame `pc` parsec around the current centre, keeping the heading
// and the scale mode (real scale reaches the CMB, so no rung needs the compact view).
export function flyToScale(pc){
  if(!(pc>0)) return;
  if(S.skyMode) skyView(false);
  const zr=zoomRange(); V.FOLLOW=null;
  V.tgtCamZ=Math.max(zr[0],Math.min(zr[1],scale(pc))); V.dirty=true;
}

// ---- discovery instruments: colour switch + filter chips ----
export function facColorToggle(){ S.facColor=!S.facColor; facColorStore.set(S.facColor); V.dirty=true; return S.facColor; }
const facCount={}; for(const s of STARS) facCount[s.fac]=(facCount[s.fac]||0)+1;
export const facList=Object.keys(FAC).filter(k=>facCount[k]).sort((a,b)=>facCount[b]-facCount[a])
  .map(k=>({k, l:FAC[k].l, c:FAC[k].c, n:facCount[k]}));
export function toggleFac(k){ if(S.facHidden.has(k)) S.facHidden.delete(k); else S.facHidden.add(k);
  V.dirty=true; return S.facHidden.has(k); }

// ---- search ----
// name → [kind, object] over every catalogue, exact match first, then substring
const findMoon=f=>{ for(const b of SOLAR_BODIES) for(const m of b.moons||[]) if(f(m.n)) return m; return null; };
export function findByName(q){
  q=(q||'').trim().toLowerCase(); if(!q) return null;
  const eq=s=>s&&s.toLowerCase()===q, has=s=>s&&s.toLowerCase().includes(q);
  const cands=[];
  const push=(t,o)=>{ if(o) cands.push([t,o]); };
  if(/^(sgr ?a\*?|sagittarius a\*?|galactic cent(er|re))$/.test(q)) return ['sgra',SGRA];
  // exact first
  push('user',USER.rows.find(o=>eq(o.n)));
  push('station',STATIONS.find(s=>eq(s.n)||eq(s.full)||(s.alias||[]).some(eq)));
  push('iso', ISO.find(o=>eq(o.n)));
  push('moon',findMoon(eq));                                  // before the asteroids: "Europa" means the moon
  push('small',SMALL.find(o=>eq(o.n)));
  push('dso', DSO.find(o=>eq(o.n)));
  push('hyg', HYG.find(s=>eq(s.n)));
  push('gal', GAL.find(g=>eq(g.n)||eq(g.id)));
  push('star',STARS.find(s=>eq(s.h)));
  push('body',SOLAR_BODIES.find(b=>eq(b.n))||(eq('sun')?SUN:null));
  push('probe',PROBES.find(p=>eq(p.n)));
  push('tno2',TNOS.find(t2=>eq(t2.n)));
  push('psr',PULSARS.find(o=>eq(o.n)));
  push('clu',CLUSTERS.find(c=>eq(c.n)));
  // substring fallback — ISO first: "borisov"/"atlas" should hit 2I/3I, not namesake comets
  push('iso', ISO.find(o=>has(o.n)));
  push('user',USER.rows.find(o=>has(o.n)));
  push('station',STATIONS.find(s=>has(s.n)||has(s.full)));
  push('small',SMALL.find(o=>has(o.n)));
  push('dso', DSO.find(o=>has(o.n)));
  push('hyg', HYG.find(s=>has(s.n)));
  push('gal', GAL.find(g=>has(g.n)||has(g.id)));
  push('star',STARS.find(s=>s._search.includes(q)));
  push('body',SOLAR_BODIES.find(b=>has(b.n)));
  push('moon',findMoon(has));
  push('probe',PROBES.find(p=>has(p.n)));
  push('tno2',TNOS.find(t2=>has(t2.n)));
  push('psr',PULSARS.find(o=>has(o.n)));
  push('clu',CLUSTERS.find(c=>has(c.n)));
  return cands.length?cands[0]:null;
}
export function doSearch(q){
  if(!q.trim()){msg('');return;}
  const found=findByName(q);
  if(!found){msg('nothing found');return;}
  const [t,o]=found;
  // the galactic centre is a special object, not in any catalogue list
  if(t==='sgra'){ msg('→ Sgr A* · galactic centre');
    if(!S.mw){S.mw=true;syncToggle('t-mw',true);}
    V.focusSys=null; S.pinned=SGRA; flyTo(SGRA); return; }
  if(t==='user'){ msg('→ '+(o.n||'row')+' · your data'+(o.noDist?' (no distance)':' · '+fmt(o.d*PC2LY)+' ly'));
    if(!S.user){S.user=true;syncToggle('t-user',true);} V.focusSys=null; S.pinned=o; flyTo(o); return; }
  if(t==='station'){ gotoStation(o); return; }
  if(t==='moon'){ msg('→ '+o.n+' · moon of '+o.parent); gotoMoon(o); return; }
  if(t==='iso'){ msg('→ '+o.n+' (interstellar)');
    if(!S.iso){S.iso=true;syncToggle('t-iso',true);} toSolarBody(o); return; }
  if(t==='small'){ msg('→ '+o.n+' ('+o.kind+')');
    if(!S.ast){S.ast=true;syncToggle('t-ast',true);} toSolarBody(o); return; }
  if(t==='body'){ msg('→ '+o.n+' ('+(o.kind||'')+')');
    toSolarBody(o); return; }
  if(t==='probe'||t==='tno2'){ msg('→ '+o.n+' ('+(o.kind||'')+')');
    if(t==='probe'&&!S.probes){S.probes=true;syncToggle('t-probes',true);}
    if(t==='tno2'&&!S.tno){S.tno=true;syncToggle('t-tno',true);}
    toSolarBody(o); return; }
  if(t==='psr'||t==='clu'){ msg('→ '+o.n+' · '+fmt(o.d*PC2LY)+' ly');
    if(t==='psr'&&!S.psr){S.psr=true;syncToggle('t-psr',true);}
    if(t==='clu'&&!S.oclu){S.oclu=true;syncToggle('t-oclu',true);}
    V.focusSys=null; S.pinned=o;
    const R=scale(o.d); aim(o._dir[0]*R,o._dir[1]*R,o._dir[2]*R, scale(o.d*0.25)); return; }
  if(t==='dso'){ msg('→ '+o.n+' · '+fmt(o.d*PC2LY)+' ly');
    V.focusSys=null; S.pinned=o; if(!S.dso){S.dso=true;syncToggle('t-dso',true);}
    const R=scale(o.d); aim(o._dir[0]*R,o._dir[1]*R,o._dir[2]*R, scale(o.d*0.25)); }
  else if(t==='gal'){ msg('→ '+o.n+' · '+fmt(o.mpc*3.2616)+' Mly'); focusOnGalaxy(o); }
  else if(t==='hyg'){ msg('→ '+(o.n||'star')+' · '+fmt(o.d*PC2LY)+' ly'); focusOnHyg(o); }
  else { msg('→ '+o.h+' · '+fmt(o.d*PC2LY)+' ly'); focusOn(o); }
}

// a body of the solar system: the map frames the system, the telescope turns to it
function toSolarBody(o){
  V.focusSys=null;
  if(S.skyMode){ placeBody(o); const p=physPos(o); if(p) turnTo([p[0]-ctr.x,p[1]-ctr.y,p[2]-ctr.z]); }
  else enterSolar();
  S.pinned=o;                                          // after enterSolar, which clears the pin
}
// a space station: the view goes to the Earth and stays locked on it; a station that is
// not in orbit on the map's date takes the date into its lifetime first (Mir needs 1995)
const KM_PC=3.2408e-14;                                // one kilometre in parsec
export function gotoStation(st){
  const jd=solarJD(); let when='';
  if(!inOrbitAt(st,jd)){
    const mid=(st.jd0+Math.min(st.jd1,st.jd0+365.25*40))/2;
    setTime(sliderOf((mid-jd)/365.25)); when=' · the date is set to '+dateStr(mid)+' — it is not in orbit today';
  }
  if(!S.stations){ S.stations=true; syncToggle('t-stations',true); }
  lockOnto('Earth', foc=>S.realScale ? foc*6371*KM_PC/150 : 9.6*foc/(560*150));   // frame: the Earth about 150 px in radius
  S.pinned=st;
  msg('→ '+st.n+(st.to?` · in orbit ${st.from.slice(0,4)}–${st.to.slice(0,4)}`:` · in orbit since ${st.from.slice(0,4)}`)+when);
}
// a moon: the view locks onto its planet, wide enough for the moon's orbit
function gotoMoon(m){
  const b=SOLAR_BODIES.find(x=>x.n===m.parent); if(!b) return;
  if(S.skyMode) toSolarBody(b);                        // from the Earth's distance the planet's place is the moon's
  else lockOnto(b.n, foc=>S.realScale ? foc*m.am*1000*KM_PC/(Math.min(W,H)*0.3) : 9.6*foc/(560*150));
  S.pinned=m;
}
function lockOnto(name,camZ){
  if(!S.solar){ S.solar=true; syncToggle('t-solar',true); }
  enterSolar();
  // the planet of that date, now — the planets are only repositioned when a frame draws them,
  // and the view centre eases at a pace set by the zoom, which from Earth orbit would take
  // minutes to cross the 0.6 AU between today's Earth and 1993's: the centre jumps, the zoom flies
  updateSolarPositions(solarJD());
  const b=SOLAR_BODIES.find(x=>x.n===name), w=b&&b._e&&eclToWorld(b._e[0],b._e[1],b._e[2]);
  if(w){ ctr.x=tgtCtr.x=w[0]; ctr.y=tgtCtr.y=w[1]; ctr.z=tgtCtr.z=w[2]; V.FOLLOW=b; }
  V.tgtCamZ=camZ(Math.min(W,H)*0.62);
}

// ---- travel ----
export function aim(x,y,z,margin){        // move the view centre onto the target
  if(!isFinite(x+y+z+margin)) return;              // a NaN camera is a black screen
  if(S.skyMode){ turnTo([x-ctr.x,y-ctr.y,z-ctr.z]); return; }   // the telescope turns instead of flying
  V.FOLLOW=null;
  tgtCtr.x=x; tgtCtr.y=y; tgtCtr.z=z;
  V.tgtCamZ=Math.max(scale(3e-6), margin);
  S.autorot=false; syncToggle('t-rot',false);
}
// world position of a clickable cosmic object (null for solar bodies → handled by zoom)
export function objWorld(o){
  if(o.usr){ const R=scale(o.d); return [o.dx*R,o.dy*R,o.dz*R]; }   // an imported row
  // compute from direction × distance — the cached _x is only set once the layer
  // has drawn, which never happens while parked in the solar system (NaN camera)
  if((o.psr||o.oclu||o.gpick||o.sgra||o.dso)&&o._dir&&o.d!==undefined){
    const R=scale(o.d); return [o._dir[0]*R,o._dir[1]*R,o._dir[2]*R]; }
  if(o.sgra||o.dso) return [o._x,o._y,o._z];                     // Sgr A* / deep-sky (fallback)
  if(o.mpc!==undefined){ const R=scale(o.mpc*1e6); return [o.dx*R,o.dy*R,o.dz*R]; }   // galaxy
  const t=tNow();
  if(o.p && o._dx!==undefined){                                         // exoplanet host
    if(t){ const q=hostPos(o,t), L=Math.hypot(q[0],q[1],q[2])||1e-9, d=compress(L)/L; return [q[0]*d,q[1]*d,q[2]*d]; }
    const d=compress(o._r); return [o._dx*d,o._dy*d,o._dz*d]; }
  if(o.m!==undefined && o.dx!==undefined){                              // HYG star
    if(t){ const q=hygPos(o,t), L=Math.hypot(q[0],q[1],q[2])||1e-9, d=compress(L)/L; return [q[0]*d,q[1]*d,q[2]*d]; }
    const d=compress(o.d); return [o.dx*d,o.dy*d,o.dz*d]; }
  return null;
}
export function flyTo(o){
  const w=objWorld(o); if(!w) return;
  if(S.skyMode||(o.usr&&o.noDist)){ if(!S.skyMode) skyView(true); turnTo([w[0]-ctr.x,w[1]-ctr.y,w[2]-ctr.z]); return; }   // the telescope turns instead of flying
  const physPc=invScale(Math.hypot(w[0],w[1],w[2]))||1;
  let m;
  if(o.p) m=S.realScale?scale(physPc*0.12):scale(3e-5);   // host: beside it (real) / into its system (log)
  else if(o.m!==undefined&&o.dx!==undefined) m=scale(physPc*0.2);   // field star
  else m=scale(physPc*0.25);                          // galaxy / DSO / Sgr A*
  aim(w[0],w[1],w[2],m);
}
export function focusOn(s){                       // exoplanet host → fly in & open its system
  if(S.skyMode){ S.pinned=s; flyTo(s); return; }    // the telescope turns, it does not fly
  S.pinned=s; S.focusStar=s; V.focusSys=s; V.focusSysW=objWorld(s);
  aim(V.focusSysW[0],V.focusSysW[1],V.focusSysW[2], S.realScale?scale(s._r*0.12):scale(3e-5));
}
export function focusOnGalaxy(g){
  if(!S.galaxies){S.galaxies=true;syncToggle('t-gal',true);}
  S.pinned=g; S.focusStar=null; V.focusSys=null;
  if(S.skyMode){ flyTo(g); return; }
  const R=scale(g.mpc*1e6);
  aim(g.dx*R,g.dy*R,g.dz*R, scale(g.mpc*1e6*0.25));
}
export function focusOnHyg(s){
  if(!S.hyg){S.hyg=true;syncToggle('t-hyg',true);}
  S.pinned=s; S.focusStar=null; V.focusSys=null;
  if(S.skyMode){ flyTo(s); return; }
  const w=objWorld(s); aim(w[0],w[1],w[2], scale(s.d*0.2));   // where it stands on the displayed date
}

// ---- sky view: the telescope. Park at the Sun, zoom the field of view, look around. ----
let _skySaved=null;
// on/off; `from` = 'selection' or an object: stand at that star instead of the Sun
export function skyView(on,from){
  if(on===undefined) on=!S.skyMode;
  let at=null, atName=null;
  if(on&&from){ const b=from==='selection'?current():from; const p=b&&physPos(b); if(p&&Math.hypot(p[0],p[1],p[2])>1e-4){ at=p; atName=nameOf(b); } }
  if(on&&!S.skyMode){
    _skySaved={camZ:S.camZ, tgt:V.tgtCamZ, ctr:[tgtCtr.x,tgtCtr.y,tgtCtr.z], real:S.realScale, follow:V.FOLLOW};
    if(!S.realScale) clickToggle('t-real');
    V.FOLLOW=null; S.pinned=null;
    S.camZ=V.tgtCamZ=scale(1e-7);                       // 0.02 AU: the sky from a point
    S.skyMode=true; V.fovK=1;
    if(!ST.on&&!at) setSurvey('dss');
  }
  if(on&&S.skyMode){                                    // (re)place the vantage: the Sun, or a star
    const c=at||[0,0,0]; tgtCtr.x=ctr.x=c[0]; tgtCtr.y=ctr.y=c[1]; tgtCtr.z=ctr.z=c[2];
    S.camZ=V.tgtCamZ=scale(1e-7); V.FOLLOW=null;        // a point, whatever happened in between
    V.skyFrom=atName; S.pinned=null;
    if(at) V.fovK=1;
  }
  if(!on&&S.skyMode){
    S.skyMode=false; V.fovK=1; V.skyFrom=null;
    if(_skySaved){                                        // back to the very view it was opened from: its scale first, the numbers are in its units
      if(S.realScale!==_skySaved.real) clickToggle('t-real');
      V.tgtCamZ=_skySaved.tgt; S.camZ=_skySaved.camZ; V.FOLLOW=_skySaved.follow;
      [ctr.x,ctr.y,ctr.z]=[tgtCtr.x,tgtCtr.y,tgtCtr.z]=_skySaved.ctr; _skySaved=null; }
    else { V.tgtCamZ=camSolar(); }                        // arrived by a shared link: back out to the solar system
  }
  V.lastInfo=undefined; V.dirty=true;
}
function turnTo(dir){                                  // ease to a direction, the short way round
  const yp=lookAlong(dir); let dy=yp.yaw-S.yaw; dy=((dy+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
  V.tgtYaw=S.yaw+dy; V.tgtPitch=yp.pitch; V.dirty=true;
}
export function lookAt(ra,dec){                        // point the view at RA/Dec (deg)
  const r=ra*Math.PI/180, d=dec*Math.PI/180;
  turnTo([Math.cos(d)*Math.cos(r),Math.cos(d)*Math.sin(r),Math.sin(d)]);
}
export function lookAtSelection(){ const b=current(); if(!b) return; const p=physPos(b); if(!p) return;
  if(!S.skyMode) skyView(true); turnTo([p[0]-ctr.x,p[1]-ctr.y,p[2]-ctr.z]); }
export function setFov(deg){ const f=Math.min(W,H)*0.62; V.fovK=Math.max(1,Math.min(6000, Math.max(W,H)/2/Math.tan(deg/2*Math.PI/180)/f)); V.dirty=true; }
// a close stellar encounter: set the clock to the moment of closest approach and fly to the star
export function gotoEncounter(i){
  const e=ENCOUNTERS[i]; if(!e) return;
  timeBarStore.set(true);
  setTime(sliderOf(e.t));
  if(!S.hyg){S.hyg=true;syncToggle('t-hyg',true);}
  S.pinned=e.s; S.focusStar=null; V.focusSys=null; V.FOLLOW=null;
  const q=hygPos(e.s,e.t), L=Math.hypot(q[0],q[1],q[2])||1e-9, d=compress(L)/L;
  aim(q[0]*d,q[1]*d,q[2]*d, scale(Math.max(L*0.35, 3e-5)));
}
api.liveRefresh=refreshLive;
Object.assign(api, { importUser, clearUser, removeSet, queryField, crossmatch, exportTable, skyView, lookAt, lookAtSelection, setFov, setSurvey, setBlink, gotoEncounter, lock:lockToggle, setCourse, clearCourse, engage:engageCourse, route:routeToggle,
  transfer:transferToggle, deselect, reset:resetView, toggleSolar, enterSolar, flyToScale,
  doSearch, toggleFac, facColorToggle, facList:()=>facList, msgText });
