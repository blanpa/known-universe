// The period and transit search on one light curve, pure: lcsearch.worker.js runs it off the
// main thread. Both grids follow the baseline: a peak is about 1/baseline wide in frequency, so
// a fixed number of trials that suits one TESS sector steps over most periods in four years of Kepler.
import { bestPeak, binned, bls, fap, fold, lombScargle } from './periodogram.js';
export function searchPeriods({ t, y, baseline, cadenceMin }, opts={}){
  const n=t.length;
  const pmax=Math.max(opts.pmax||0, baseline/2), pmin=opts.pmin||Math.max(0.05, 4*cadenceMin/1440);
  const ls=lombScargle(t,y,{ fmin:1/pmax, fmax:1/pmin, ofac:5, nmax:40000 }), pk=bestPeak(ls.f,ls.p);
  // half a day at least once the series is longer than 200 days: the trials go as baseline/pmin
  const bmin=Math.max(opts.pmin||(baseline>200?0.5:0.3), pmin);
  const nP=Math.round(Math.min(150000, Math.max(500, baseline*120*Math.min(1,200/baseline), 20*baseline*(1/bmin-1/pmax))));
  // a transit of a few hours is a small part of a long period: without the 0.5 % box a 23-day planet is smeared over two bins
  const B=bls(t,y,{ pmin:bmin, pmax, nP, nPhase:400, qs:[0.0025,0.005,0.0075,0.01,0.02,0.03,0.05,0.08] });
  const A={ ls:pk?{ period:pk.period, power:pk.power, fap:fap(pk.power,n,ls.n), nf:ls.n }:null, bls:B?{ period:B.period, depth:B.depth, duration:B.duration, t0:B.t0, nIn:B.nIn, nP }:null,
    pg:{ f:ls.f, p:ls.p }, blsSr:B?{ periods:B.periods, sr:B.sr }:null };
  if(B){ const ph=fold(t,y,B.period,B.t0+B.duration/2); A.fold={ ph, bins:binned(ph,y,120) }; }
  return A;
}
