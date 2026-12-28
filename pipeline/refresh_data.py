#!/usr/bin/env python3
"""Download the fresh source catalogues and rebuild data.json + belt.bin.

Sources: NASA Exoplanet Archive (pscomppars), HYG star catalogue, JPL SBDB small-body
populations. The Local Volume galaxies and the Hipparcos–Gaia match are published tables
that do not change; they come from pipeline/inputs/. Shared by the docker
updater (hot loop) and the weekly-data GitHub Action (Pages refresh) so the
queries live in exactly one place.

Usage: refresh_data.py <work_dir> <data_json_dst> [builders_dir]
"""
import json, os, shutil, subprocess, sys, time, urllib.parse, urllib.request

EXO_Q = ("select pl_name,hostname,ra,dec,sy_dist,disc_year,discoverymethod,"
         "disc_facility,st_teff,st_spectype,st_mass,st_lum,st_rad,pl_rade,"
         "pl_bmasse,pl_orbsmax,pl_orbper,pl_tranmid,sy_pnum,sy_pmra,sy_pmdec,st_radv "
         "from pscomppars where sy_dist is not null and ra is not null and dec is not null")
SBDB = ("https://ssd-api.jpl.nasa.gov/sbdb_query.api"
        "?fields=a,e,i,om,w,ma,epoch,H&")


def urls(work):
    return {
        os.path.join(work, "data-raw.csv"):
            "https://exoplanetarchive.ipac.caltech.edu/TAP/sync?"
            + urllib.parse.urlencode({"query": EXO_Q, "format": "csv"}),
        os.path.join(work, "hyg-raw.csv"):
            "https://raw.githubusercontent.com/astronexus/HYG-Database/main/hyg/CURRENT/hygdata_v41.csv",
        # small-body populations (positions are a snapshot -> refresh them each run)
        os.path.join(work, "sb_mba.json"): SBDB + "sb-class=MBA&limit=30000",
        os.path.join(work, "sb_tjn.json"): SBDB + "sb-class=TJN&limit=8000",
        os.path.join(work, "sb_neo.json"): SBDB + "sb-group=neo&limit=8000",
        os.path.join(work, "sb_tno.json"): SBDB + "sb-class=TNO&limit=3000",
    }


def download(url, path, tries=3):
    req = urllib.request.Request(url, headers={"User-Agent": "galactica-updater"})
    for k in range(tries):
        try:
            with urllib.request.urlopen(req, timeout=300) as r, open(path, "wb") as f:
                shutil.copyfileobj(r, f)
            return
        except OSError as e:                       # URLError, timeouts, resets
            if k == tries - 1: raise
            print(f"  {e!r} - retry {k + 1}", flush=True)
            time.sleep(20 * (k + 1))


# A source that answers with half a table, or an input that is missing, must not replace a good
# build: every count may grow, but not shrink by more than a tenth (or vanish).
GUARDED = ("nStars", "nPlanets", "nGal", "nHyg", "nHygGaia")


def check(old_meta, new_meta):
    bad = [f"{k} {old_meta[k]} -> {new_meta.get(k)}" for k in GUARDED
           if old_meta.get(k) and (new_meta.get(k) or 0) < 0.9 * old_meta[k]]
    if bad: raise RuntimeError("refusing the new build, counts collapsed: " + ", ".join(bad))


def refresh(work, dst, builders="/app"):
    os.makedirs(work, exist_ok=True)
    for path, url in urls(work).items():
        print("fetch", url.split("?")[0], flush=True)
        download(url, path)
    fresh = os.path.join(work, "data.json")
    env = dict(os.environ,
               SRC=os.path.join(work, "data-raw.csv"),
               HSRC=os.path.join(work, "hyg-raw.csv"),
               DST=fresh)
    subprocess.run([sys.executable, os.path.join(builders, "build_data.py")], env=env, check=True)
    if os.path.exists(dst):
        with open(dst) as f, open(fresh) as g: check(json.load(f)["meta"], json.load(g)["meta"])
    shutil.copyfile(fresh, dst + ".tmp"); os.replace(dst + ".tmp", dst)   # atomic: the web server reads dst
    env2 = dict(os.environ, BELT_SRC=work,
                BELT_DST=os.path.join(os.path.dirname(dst), "belt.bin"))
    subprocess.run([sys.executable, os.path.join(builders, "build_belt.py")], env=env2, check=True)
    changelog(dst)


def changelog(dst):
    """DATA_CHANGELOG.md and site/data/changelog.json: what came in, and when — derived from git by
    pipeline/data_history.py (every build of data.json, diffed by name)."""
    try:
        import data_history; data_history.main()
    except Exception as e:
        print("changelog:", e)


if __name__ == "__main__":
    work = sys.argv[1] if len(sys.argv) > 1 else "/tmp/galactica-work"
    dst = sys.argv[2] if len(sys.argv) > 2 else "site/data/data.json"
    builders = sys.argv[3] if len(sys.argv) > 3 else os.path.dirname(os.path.abspath(__file__))
    refresh(work, os.path.abspath(dst), builders)
