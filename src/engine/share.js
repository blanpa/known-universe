// Shareable views (URL hash).
import { api } from '../lib/api.js';
import { findByName, msg } from './actions.js';
import { TOGGLE_REG, syncToggle } from './controls.js';
import { isSolar, nameOf } from './entity.js';
import { zoomRange } from './interact.js';
import { placeBody } from './solar.js';
import { S, V } from './state.js';
import { ST, setBlink, setSurvey } from './survey.js';
import { setTime, sliderOf } from './timeline.js';
import { ctr, tgtCtr } from './view.js';
// ---- shareable views: encode camera + layers in the URL hash ----
// fixed bit order: the original keys in their historical (sorted) positions,
// later additions appended — so old share links keep decoding correctly
const HASH_KEYS=['ast','autorot','belt','con','dso','edge','freelook','gaia','galaxies',
  'gpu','helio','hyg','hz','moons','mw','mw3d','ob','oclu','probes','psr','qso','rings',
  'size','tno','vars','veil','web','lag','lens','iso','eht','radio','bubble','grid','ggrid','stations',
  'user','ruwe','labels','cme','neo','sat','sunAR','met'];
const OLD_KEYS=36;                                       // links without a k<n> part know the first 36 only: the later layers stay as they are
// BigInt: 35 layer bits do not fit a 32-bit shift (`1<<33` is 2, so 'bubble' used to
// land on the 'ast' bit). The low 31 bits are unchanged, so older links still decode.
function viewHash(){
  let m=0n; HASH_KEYS.forEach((k,i)=>{ if(S[k]) m|=(1n<<BigInt(i)); });
  // the centre needs its digits: at 1 AU the fifth one is 1,500 km, and a view may frame the Earth
  const parts=[S.yaw.toFixed(4),S.pitch.toFixed(4),S.camZ.toExponential(4),
    ctr.x.toExponential(9),ctr.y.toExponential(9),ctr.z.toExponential(9),
    S.realScale?1:0,+S.tOffsetDays.toFixed(3),m.toString(36)];
  // the telescope, appended so older links stay valid: s<zoom>-<survey>-<blink partner or 0>
  parts.push(S.skyMode ? 's'+V.fovK.toPrecision(4)+'-'+(ST.on?ST.id:'0')+'-'+(ST.blink?ST.blinkWith:'0') : 'x');
  parts.push('k'+HASH_KEYS.length);
  if(S.pm&&Math.abs(S.pmYears)>100) parts.push('t'+S.pmYears);   // deep time: beyond the ±100 years of the solar ephemeris
  const f=followName(); if(f) parts.push('f'+f);                  // locked on a body: it moves on, the link goes with it
  parts.push('b'+__BUILD__);                              // the data build this view was made on: a link says what it was looking at
  return 'v1_'+parts.join('_');
}
// the name of the locked object, if the search finds the same object by it
let _fo=null, _fn='';
function followName(){
  if(V.FOLLOW!==_fo){ _fo=V.FOLLOW; const n=nameOf(_fo), hit=_fo&&findByName(n); _fn=hit&&hit[1]===_fo ? encodeURIComponent(n).replace(/_/g,'%5F') : ''; }
  return _fn;
}
function parse36(s){ let m=0n; for(const ch of s){ const d=parseInt(ch,36); if(isNaN(d)) return 0n; m=m*36n+BigInt(d); } return m; }
export function applyHash(){
  try{
    const h=(typeof location!=='undefined'&&location.hash||'').replace(/^#/,'');
    if(!h.startsWith('v1_')) return;
    const p=h.split('_'); if(p.length<10) return;
    const num=p.slice(1,7).map(Number); if(num.some(x=>!isFinite(x))||!(num[2]>0)) return;   // a damaged link: the start view, not a black screen
    S.realScale=p[7]==='1'; syncToggle('t-real',S.realScale);
    const zr=zoomRange();
    S.yaw=V.tgtYaw=num[0]; S.pitch=V.tgtPitch=Math.max(-1.57,Math.min(1.57,num[1])); S.camZ=V.tgtCamZ=Math.max(zr[0],Math.min(zr[1],num[2]));
    ctr.x=tgtCtr.x=num[3]; ctr.y=tgtCtr.y=num[4]; ctr.z=tgtCtr.z=num[5];
    const part=c=>{ const x=p.find((q,i)=>i>=10&&q[0]===c); return x&&x.slice(1); };
    const years=part('t')!==undefined ? +part('t') : +p[8]/365.25;
    if(years) setTime(sliderOf(years));                    // through the timeline, so its label and the stars agree with the planets
    const m=parse36(p[9]);
    const known=+part('k')||OLD_KEYS;
    HASH_KEYS.forEach((k,i)=>{ if(!TOGGLE_REG[k]||i>=known) return;
      const v=!!(m&(1n<<BigInt(i))); S[k]=v; syncToggle(TOGGLE_REG[k],v); });
    if(p[10]&&p[10][0]==='s'){                            // a shared telescope field
      const q=p[10].slice(1).split('-');
      S.skyMode=true; V.fovK=Math.max(1,Math.min(6000,+q[0]||1));
      setSurvey(q[1]&&q[1]!=='0'?q[1]:null); if(q[2]&&q[2]!=='0') setBlink(true,q[2]);
    }
    const f=part('f'), hit=f&&findByName(decodeURIComponent(f));
    if(hit){ if(isSolar(hit[1])) placeBody(hit[1]); V.FOLLOW=hit[1]; }
    const b=p.find((x,i)=>i>=10&&x[0]==='b'&&x.length>6);     // the build the link was made on
    if(b&&b.slice(1)!==__BUILD__){ linkBuild=b.slice(1); setTimeout(()=>msg(`This link was made on data build ${linkBuild}; this is ${__BUILD__} — the catalogues may have moved since`),1500); }
    V.dirty=true;
  }catch(e){}
}
export let linkBuild=null;
let lastHash='';
if(typeof history!=='undefined'&&history.replaceState){
  setInterval(()=>{ const h=viewHash();
    if(h!==lastHash){ lastHash=h; try{history.replaceState(null,'','#'+h);}catch(e){} } },2000);
}
export function share(){
  const h=viewHash(); try{history.replaceState(null,'','#'+h);}catch(e){}
  const u=(typeof location!=='undefined')?location.href:h;
  if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(()=>msg('View link copied'),()=>msg(u));
  else msg(u);
  return u;
}
api.share=share;
