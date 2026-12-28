// The light-curve search off the main thread: half a minute of arithmetic for a Kepler star.
import { searchPeriods } from './lcsearch.js';
onmessage=e=>{ postMessage(searchPeriods(e.data.series, e.data.opts)); };
