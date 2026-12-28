# Data pipeline

Everything that produces `site/data/`. Nothing here runs in the browser.

```
pipeline/
├── build_data.py         raw dumps      -> site/data/data.json   (the main dataset)
├── build_belt.py         sb_*.json      -> site/data/belt.bin     (small-body field)
├── build_gaia.py         gaia_100pc.csv -> site/data/gaia.bin     (star point cloud)
├── build_extragal.py     2MRS/Milliquas -> site/data/cosmicweb.bin, quasars.bin
├── build_moons.py        JPL Horizons   -> site/data/catalog.json  (`moonEph`)
├── build_solar_extra.py  JPL Horizons   -> site/data/catalog.json  (`probes`, `tnos`)
├── catalog.py            helper: update one key of catalog.json, keep the rest
├── refresh_data.py       download + run build_data + build_belt in one go
├── fetch_live_extra.py   GraceDB + CNEOS -> live-extra.json (run by CI, not by hand)
├── inputs/               curated, hand-maintained, version-controlled
└── raw/                  downloaded catalogue dumps — gitignored, regenerable
```

Every builder resolves its paths from its own location, so they work from any
working directory:

| constant | resolves to        |
|----------|--------------------|
| `RAW`    | `pipeline/raw`     |
| `IN`     | `pipeline/inputs`  |
| `OUT`    | `site/data`        |

`build_data.py` and `build_belt.py` additionally honour `SRC` / `GSRC` / `HSRC` /
`DST` and `BELT_SRC` / `BELT_DST` — that is how `refresh_data.py` and the Docker
updater point them at a scratch directory.

## The two kinds of output

**Files** — `data.json` and the `*.bin` clouds are written straight into
`site/data/` and shipped as-is.

**`catalog.json`** — the small, effectively static catalogues the app loads next
to `data.json`: `moonEph` (moon ephemerides), `probes`, `tnos`, `comets` (182
numbered comets, JPL SBDB), `pulsars` (ATNF), `clusters` (Cantat-Gaudin 2020),
`globs` (globular clusters), `frbs`. `build_moons.py` and `build_solar_extra.py`
update their own keys through `catalog.py`; the other keys were produced by one-off
VizieR/SBDB queries (see the repository README) and only change when re-queried.
Nothing is pasted into source any more — `src/` holds code, `site/data/` holds data.

## Running the whole refresh

```bash
python3 pipeline/refresh_data.py /tmp/work site/data/data.json pipeline
```

Downloads fresh catalogues into `/tmp/work`, then rebuilds `data.json` and
`belt.bin`. This is exactly what the `weekly-data` workflow and the Docker
updater run. A download is retried twice, and a build whose counts (stars, planets,
galaxies, Gaia matches) fall by more than a tenth is refused: the last good
`data.json` stays.

## inputs/

| file               | read by         | what it is                                        |
|--------------------|-----------------|---------------------------------------------------|
| `constlines.json`  | `build_data.py` | constellation line segments (d3-celestial)        |
| `galaxy_pa.json`   | `build_data.py` | measured position angles (LEDA) for oriented disks |
| `galaxies-raw.csv` | `build_data.py` | Local Volume galaxies (Karachentsev+ 2013, VizieR J/AJ/145/101): a published table, it does not change |
| `hip_gaia.csv`     | `build_data.py` | Gaia DR3 astrometry of the 8,081 HYG stars with a Hipparcos match; written by `fetch_gaia.py` (`--pack-hip` cuts it again from `raw/`) |
| `sat_ids.json`     | — nothing       | JPL Horizons natural-satellite IDs; superseded by the inline `MOONS` table in `build_moons.py`. Kept as a reference list; safe to delete. |

## raw/

Gitignored — a couple of hundred MB of catalogue dumps, all regenerable. The
fetch commands live in the repository README under *Regenerate the data
manually*; `refresh_data.py` automates the ones that change weekly.

## Gotcha

`build_data.py` is a flat top-level script with no `if __name__ == "__main__"`
guard: **importing it rebuilds and overwrites `data.json`.** Always invoke it as
a subprocess (`python3 pipeline/build_data.py`), which is what every caller does.
