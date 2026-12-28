// Engine entry: wires the modules together and boots.
import { bodyWorld } from './solar.js';
import { api } from '../lib/api.js';
import { render } from './render.js';
import './samp.js';
import { ERRSTAT } from './errors.js';
import { FITS } from './fitsimg.js';
import { loadEphem } from './ephem.js';
import './lightcurve.js';
import { KIN } from './kinematics.js';
import { FD } from './fielddiag.js';
import './svgexport.js';
import { OBS, OBSSTAT, restoreObserver } from './observe.js';
import { fieldCentre } from './fieldquery.js';
import { LIVE, startLive } from '../lib/live.js';
import { facList as facListStore } from '../lib/stores.js';
import { facList, objWorld } from './actions.js';
import { clickToggle } from './controls.js';
import { STARS } from './data.js';
import { SKYSTAT, gaiaPm, gaiaQ, gaiaRaw, gaiaRange, glClearColor, initGL, loadExtragal, loadGaia, needGaiaQ } from './gl.js';
import { zoomFactorAt } from './interact.js';
import { frame } from './loop.js';
import { suggestList } from './search.js';
import { applyHash } from './share.js';
import { HYG } from './solar-data.js';
import { S, V } from './state.js';
import { SKY_R_PC, ST, cacheSize } from './survey.js';
import { USER, restoreUser, userProj } from './userdata.js';
import { H, W, ctr, project, projectInto, scale, tgtCtr } from './view.js';
// This module runs at import time and expects the data to be there: main.js imports it
// dynamically once data.json and catalog.json have arrived (or were embedded).
import './timeline.js';
import './tour.js';
import './measure.js';
import './solar-live.js';   // live layers register their draw hooks

api.clickToggle=clickToggle; api.suggest=suggestList; api.getS=()=>S;
api.getCam=()=>({camZ:S.camZ, tgt:V.tgtCamZ, real:S.realScale, ctr:[ctr.x,ctr.y,ctr.z], tgtCtr:[tgtCtr.x,tgtCtr.y,tgtCtr.z]});
api.searchInput=q=>{ if(q&&q.trim().length>2) api.doSearch(q); };
api.zoomBy=f=>{ let ax=W/2, ay=H/2;
  if(S.pinned){ const w=objWorld(S.pinned);
    if(w){ const p=project(w[0],w[1],w[2]);
      if(p.depth>V.NEAR&&p.x>0&&p.x<W&&p.y>0&&p.y<H){ ax=p.x; ay=p.y; } } }
  zoomFactorAt(ax,ay,f); V.dirty=true; };
api.liveStats=()=>{ const y=new Date().getFullYear();
  let n=0; for(const st of STARS) if(st.fy===y) n++;
  return {exoY:n, year:y}; };
LIVE.onUpdate=()=>{ V.dirty=true; };
// headless-verify hook: lets the test harness inspect/inject live-layer state
restoreUser();
restoreObserver();
window.__ku={api, live:LIVE, redraw:()=>{V.dirty=true;}, survey:{ST, SKYSTAT, cacheSize}, user:USER, userProj, hyg:HYG, projDir:(x,y,z)=>{ const R=scale(SKY_R_PC), o={}; projectInto(x*R,y*R,z*R,o); return o; }, get gaiaPm(){ return gaiaPm; }, get gaiaRaw(){ return gaiaRaw; }, needGaiaQ, get gaiaQ(){ return gaiaQ; }, fieldCentre, get fits(){ return FITS.img; }, errStat:ERRSTAT, obsStat:OBSSTAT, obs:OBS, kin:KIN, fd:FD, get gaiaRange(){ return gaiaRange; }, sunScreen:()=>{ const o={}; projectInto(0,0,0,o); return o; }, clearColor:()=>glClearColor(), bodyWorld};
api.renderNow=()=>{ V.dirty=true; render(); };          // one frame now (the finder chart reads the GL buffer right after)
window.__kuapi=api;

facListStore.set(facList);
startLive();
// real scale is the default view — boot into it via the tested toggle conversion,
// unless a share link (hash) decides the scale itself
if(!(location.hash||'').includes('v1_')) clickToggle('t-real');
applyHash();
initGL();
loadEphem();
loadGaia();
loadExtragal();
requestAnimationFrame(frame);
