// Hours or degrees as sexagesimal text, for the cards, the telescope panes and the finder chart.
// Rounded once, as a count of the last digit: rounding the seconds alone gave 05h59m00.0s for 05h59m59.97s.
export function sexa(v,digits){ const k=Math.pow(10,digits), t=Math.round(v*3600*k), s=(t%(60*k))/k, m=Math.floor(t/(60*k));
  return [Math.floor(m/60), String(m%60).padStart(2,'0'), s.toFixed(digits).padStart(digits?3+digits:2,'0')]; }
export function hmsOf(ra,secDigits=1){ const [h,m,s]=sexa((((ra%360)+360)%360)/15,secDigits); return `${String(h%24).padStart(2,'0')}h${m}m${s}s`; }
export function dmsOf(dec,secDigits=0){ const [d,m,s]=sexa(Math.abs(dec),secDigits); return `${dec<0?'−':'+'}${String(d).padStart(2,'0')}°${m}′${s}″`; }
