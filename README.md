# Known Universe

A spatial 3D map of humanity's confirmed exoplanets, the real stars of the
solar neighbourhood **and** the measured galaxies of the local universe — all
in a true coordinate system around the Sun, with a time slider (discovery year)
as a fourth dimension.

![The landing view: the solar system at real scale, 61 AU out — planets, dwarf planets, comets, the deep-space probes, the interstellar visitors and the trans-Neptunian field, with the scale ladder from 1 AU to the CMB at the right edge](docs/screenshots/solar-system.jpg)

- **Data sources (real catalogues):**
  - [NASA Exoplanet Archive](https://exoplanetarchive.ipac.caltech.edu/)
    (`pscomppars`) → 4,708 star systems, 6,292 planets, discoveries 1992–2026,
    incl. discovery instrument (`disc_facility`) and orbital elements.
  - [HYG star catalogue](https://github.com/astronexus/HYG-Database)
    (Hipparcos + Yale Bright Star + Gliese) → 11,604 real stars: every
    naked-eye star (mag ≤ 6.5) plus the solar neighbourhood (< 25 pc, incl.
    Proxima, Barnard's Star), 387 with proper names.
  - [Gaia DR3](https://gea.esac.esa.int/archive/) → **540,859 real stars
    within 100 pc** of the Sun (`parallax > 10 mas`, `parallax_over_error > 5`),
    the dense point cloud you see filling the solar neighbourhood — rendered on
    the GPU (WebGL). Colour from `bp_rp`, apparent size from `phot_g_mean_mag`.
  - [Local Volume galaxy catalogue](https://cdsarc.cds.unistra.fr/viz-bin/cat/J/AJ/145/101)
    (Karachentsev+ 2013, VizieR) → 869 galaxies with *measured* distance
    (0.01–26.2 Mpc), incl. physical size.
  - [2MRS redshift survey](https://cdsarc.cds.unistra.fr/viz-bin/cat/J/ApJS/199/26)
    (Huchra+ 2012) → **43,504 galaxies** tracing the **cosmic web** to ~430 Mpc
    (distance from cz, H₀ = 70). GPU-rendered point cloud.
  - [Million Quasars catalogue](https://cdsarc.cds.unistra.fr/viz-bin/cat/VII/294)
    (Milliquas) → **20,000 quasars**, comoving distance from redshift (flat ΛCDM).
  - [ATNF Pulsar Catalogue](https://www.atnf.csiro.au/research/pulsar/psrcat/)
    (VizieR B/psr) → **2,475 pulsars** with distances from their dispersion measure.
  - [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) → real state vectors for the
    human deep-space probes (Voyager 1/2, Pioneer 10/11, New Horizons, JWST,
    Parker Solar Probe, Gaia) **and the active missions en route** (JUICE,
    BepiColombo, Lucy, Psyche, Europa Clipper), plus **185 moon ephemerides**
    and trans-Neptunian objects / Centaurs.
  - [JPL SBDB Query API](https://ssd-api.jpl.nasa.gov/doc/sbdb_query.html) →
    **48,999-object asteroid field**: 30 k main belt + 8 k Jupiter trojans +
    8 k near-Earth objects + 3 k TNOs, positions propagated to the build date
    (snapshot; the named bodies stay time-aware).
  - [Cantat-Gaudin+ 2020](https://cdsarc.cds.unistra.fr/viz-bin/cat/J/A+A/640/A1)
    → **1,867 open clusters** with Gaia distances, all clickable by name.
  - [Gaia DR3 variables](https://gea.esac.esa.int/archive/) → **2,950 Cepheids +
    31,578 RR Lyrae** (quality parallaxes) as a typed GPU layer.
  - **20 molecular clouds** at their Gaia 3D-dust distances (Zucker+ 2020) and
    **oriented galaxy disks**: 861 Local-Volume galaxies with measured axial
    ratio, 349 with measured position angle (LEDA) — Andromeda tilts for real.
  - [Solar System Scope textures](https://www.solarsystemscope.com/textures/)
    (CC BY 4.0) → equirect surface maps for the Moon and Mercury–Neptune,
    rendered on a lit WebGL sphere with the real sun direction and rotation.
  - [GOES SUVI](https://www.swpc.noaa.gov/products/goes-solar-ultraviolet-imager-suvi)
    → the Sun's live chromosphere (304 Å, ~4 min cadence) on the solar disc.
  - Hand-curated context layers: the 12 nearest **brown dwarfs**, the
    **Local Bubble** (≈Zucker+ 2022 extents), the growing **human radio
    bubble** (signals since 1901, time-slider aware), and **orbital debris**
    (Cosmos-2251, Iridium-33, Fengyun-1C clouds via CelesTrak).
- **Two scales (toggle "Compact view"):**
  - *Real* (default): **true, proportional distances** (1 pc = 1 unit, linear).
    Space is realistically vast and empty — you fly/zoom through the real gaps
    and never see two scales at once, from the solar system all the way out to
    the CMB shell (22 orders of magnitude; zooming out never leaves this mode).
    Switching keeps your current viewing distance.
  - *Compact view* (logarithmic): everything in one view, distances
    compressed — for comprehension and navigation.
- **One continuous scale, anchored at the solar system:** All layers —
  planets, moons, stars, exoplanets, galaxies — live in *one* space with real
  sky direction and a logarithmic distance (world radius =
  `(log10(distance_pc) − LOG0) · K`). Scrolling flies you continuously across
  ~13 orders of magnitude: from the solar system (AU) through the stellar
  neighbourhood (parsec) to the galaxies (megaparsec). The real emptiness
  between the solar system and the nearest star stays visible as a true gap.
  *(Physical object sizes are necessarily symbolic across 13 decades. A body's
  glyph follows its real radius with a power law (radius^0.35: Jupiter 7 px,
  Earth 3, Mars 2.4 at the framing distance; the Sun is capped at 4× Earth's,
  12 px, or its disc would swallow the inner orbits), so the ordering is real
  and the spread stays legible. In real scale a glyph is a marker for a body
  that is not resolved yet: it holds its size as you zoom in and shrinks as you
  zoom out past Neptune's orbit, and the true disc takes over as you fly at a
  body — the Sun's from 0.01 AU, Jupiter's from 0.04 AU. Moons are drawn at
  their true size ratio to their planet's glyph, and only once they stand clear
  of it; inside it they are unresolved and neither drawn nor pickable.)*
- **Tech:** Svelte 5 + Vite for the UI chrome; the renderer is a set of
  framework-free ES modules (`src/engine/`). The engine publishes state through
  Svelte stores (selection, camera band, course, tour, timeline) and the
  components call back through one `api` object — the engine touches no panel
  DOM, only its two canvases. Build: `npm install && npm run build` → static `site/`
  (committed — Pages needs no CI build); `npm run build:artifact` emits the
  self-contained single-file HTML. Stars render on the **GPU via WebGL 2**: the binary catalogues
  (Gaia, asteroid field, 2MRS, quasars, …) are uploaded to the GPU
  **byte-for-byte** and decoded in the vertex shader (8 bytes/star — no CPU
  decode, 5× less GPU memory), point layers accumulate in a **half-float HDR
  buffer with tonemapping** (dense star fields saturate softly instead of
  clipping to white), and the renderer **survives GPU context loss** (all
  layers rebuild automatically). Falls back to the Canvas 2D renderer where
  WebGL 2 is unavailable. Data in `site/data/data.json`; the Gaia point cloud
  in `site/data/gaia.bin` (a compact 8-bytes-per-star binary). Toggle
  **GPU stars** / **Gaia stars** in the panel.

## Screenshots

The app as it runs today, taken in headless Chrome by `npm run shots:readme`
(`tools/readme-shots.mjs`, output in `docs/screenshots/`).

<table>
<tr>
<td width="50%"><img src="docs/screenshots/earth.jpg" alt="Earth from 3,000 km up: the lit globe with today's satellite imagery, the ISS and Tiangong on their orbits"><br><sub><b>Earth, real scale.</b> Today's NASA GIBS true-colour imagery on a lit globe, the terminator where it really is, the ISS and Tiangong placed from CelesTrak elements.</sub></td>
<td width="50%"><img src="docs/screenshots/saturn.jpg" alt="Saturn and its rings from 15,000 km, Tethys standing clear of the disc"><br><sub><b>Saturn.</b> The textured sphere lit by the real sun direction, the ring system with the Cassini division, Tethys clear of the disc. Every body sits where JPL Horizons puts it today.</sub></td>
</tr>
<tr>
<td width="50%"><img src="docs/screenshots/earth-surface.jpg" alt="The Earth's surface at 11 km per pixel: the North Atlantic, Europe and the Sahara under today's clouds"><br><sub><b>Keep zooming and the globe becomes a map.</b> NASA GIBS true-colour tiles from two days ago at 11 km per pixel, drag to pan, scroll out to leave.</sub></td>
<td width="50%"><img src="docs/screenshots/exoplanet-system.jpg" alt="The TRAPPIST-1 system: seven planets on their orbits, the habitable zone, and the transit light curve a telescope would see"><br><sub><b>An exoplanet system.</b> TRAPPIST-1's seven planets on their orbits, the habitable zone from the star's real luminosity, and <i>what a telescope sees</i>: the transit light curve over twenty days.</sub></td>
</tr>
<tr>
<td width="50%"><img src="docs/screenshots/stellar-neighbourhood.jpg" alt="The stellar neighbourhood from 489 light-years out: the Gaia DR3 point cloud, the Pleiades and Hyades, the Taurus cloud"><br><sub><b>The stellar neighbourhood, 489 ly out.</b> The Gaia DR3 point cloud — 540,859 real stars within 100 pc — with the Pleiades, the Hyades, the Taurus cloud and the edge of our radio bubble.</sub></td>
<td width="50%"><img src="docs/screenshots/milky-way.jpg" alt="The Milky Way from 65,000 light-years out: clusters, nebulae, pulsars and the spiral arms"><br><sub><b>The Milky Way, 65,000 ly out.</b> Open and globular clusters, nebulae, pulsars, Cepheids and RR Lyrae at their measured distances, the spiral arms, the Sculptor galaxy beyond.</sub></td>
</tr>
<tr>
<td width="50%"><img src="docs/screenshots/cosmic-web.jpg" alt="The cosmic web from 489 million light-years out: 2MRS galaxies, Laniakea and the Great Attractor, the Coma, Perseus-Pisces and Hydra clusters"><br><sub><b>The cosmic web, 489 Mly out.</b> 43,504 galaxies of the 2MRS redshift survey, with Laniakea and the Great Attractor, the Coma, Perseus–Pisces, Hydra and Norma clusters, and the gravitational-wave sources.</sub></td>
<td width="50%"><img src="docs/screenshots/observable-universe.jpg" alt="The observable universe from 32 billion light-years out: the quasar distribution"><br><sub><b>The observable universe, 32 Gly out.</b> 20,000 quasars of the Million Quasars catalogue at their comoving distances — the top rung of the ladder is the CMB.</sub></td>
</tr>
<tr>
<td width="50%"><img src="docs/screenshots/sky-pleiades.jpg" alt="The telescope view: the Pleiades on DSS2 survey tiles, a 6-degree field, north up"><br><sub><b>The telescope.</b> The Pleiades on DSS2 tiles, a 6° field, north up, the catalogue positions propagated to today's epoch. Four surveys to choose from, two epochs to blink.</sub></td>
<td width="50%"><img src="docs/screenshots/sgr-a-star.jpg" alt="Sagittarius A*: a ray-traced black hole bending the galactic disc behind it"><br><sub><b>Sagittarius A*.</b> A ray-traced black hole at its true position, 27,000 ly away, bending the real scene behind it — the galactic disc wraps around the shadow.</sub></td>
</tr>
<tr>
<td width="50%"><img src="docs/screenshots/course-layers.jpg" alt="The compact view with a course set to Mars and the Layers pane open"><br><sub><b>A course and the Layers pane.</b> Compact view, a course set to Mars — distance, light time, bearing, Engage — and the pane with its five presets, 40 switches and the colour-by-instrument filter.</sub></td>
<td width="50%"><img src="docs/screenshots/tour.jpg" alt="The cosmic tour at Proxima Centauri, with the star's card: Gaia DR3 astrometry, uncertainties, space velocity"><br><sub><b>The cosmic tour, stop 3 of 9.</b> Proxima Centauri, with its card: Gaia DR3 astrometry with uncertainties, RUWE, the space velocity, and the provenance of every number.</sub></td>
</tr>
<tr>
<td colspan="2" align="center"><img src="docs/screenshots/phone.jpg" width="31%" alt="The phone layout: band and distance in the header, the bottom bar, the ladder as a strip"> &nbsp; <img src="docs/screenshots/phone-card.jpg" width="31%" alt="The phone layout with Saturn's card docked above the bar"><br><sub><b>On a phone.</b> Band and distance in the header, a bar for Search · Layers · Sky · Time · Tour, the ladder as a strip at the right edge; a card docks above the bar, the scene stays visible.</sub></td>
</tr>
</table>

## Controls

| Action              | Input                                                    |
|---------------------|----------------------------------------------------------|
| Rotate (orbit)      | Left-drag with the mouse                                 |
| Pan (free)          | Right-drag (or Shift + drag)                             |
| Free flight         | **WASD** / arrow keys, **R/F** up·down                   |
| Free-look flight    | Toggle **Free-look flight** → left-drag turns the camera in place (spaceship style) |
| Travel to           | Click an object → the camera flies there                 |
| Zoom                | Mouse wheel, or the **scale ladder** at the right edge: click a rung (1 AU … 10 Gly) to frame that scale, drag to zoom |
| Where am I          | Header top-left: the band of the map you are in (Solar system · Stellar neighbourhood · Milky Way · Local Group · Cosmic web · Observable universe) and your distance from the Sun |
| 4th dimension       | **Timeline** (View → Timeline): one slider from −50,000 to +50,000 years — planets on their orbits (±100 yr), stars along their proper motions |
| Search              | Field at the top-left — finds **everything**: `Sirius`, `TRAPPIST-1`, `Andromeda`, `PSR J0332+5434`, `Melotte 22`, `Voyager 1`, `Sedna` |
| Info card           | Hover or click an object: data, catalogue links and the actions **Lock** (keep it centred) · **Course** (distance, light time, bearing, Engage) · **1 g route** · **Transfer** |
| 🧭 Cosmic tour      | Rail, bottom — a guided 9-stop flight from Earth to the CMB |
| 📏 Measure          | Rail, bottom — click two objects → real distance & light-travel time |
| Touch               | One finger rotate · two-finger pinch zoom · the ladder is a strip at the right edge |
| Share a view        | Rail, bottom — copies a URL that restores this exact camera position, scale and layer set |
| Into the solar system | Button in the header, or click the Sun |
| 📄 Your data (CSV) | Drop a CSV/TSV anywhere on the map, or *Sky* → **Import a file…** — rows with RA/Dec become a layer of amber rings: click, search, point the telescope at them. Kept in this browser only |
| 🌟 Sky from a star | Pin a star → *Sky* → **Stand at … and look around**: the telescope moves there, brightnesses follow, the Sun becomes a star |
| 🗄 Data | Rail: **Data** — every outside source with its state: running, ok, partial, failed (with the HTTP status or reason), file dates and counts; a dot on the rail button while something runs or after something failed; a field for a personal NASA API key |
| 🔭 Sky view (telescope) | Rail: **Sky** → *Telescope view*. The camera stands at the Sun and looks out; the wheel zooms the **field of view** (78° … 1′), left-drag grabs the sky, north stays up. Search or the quick-jump chips point the telescope instead of flying. Choose a survey (DSS2 · 2MASS · AllWISE · Pan-STARRS) and **Blink** two epochs |
| Layers on/off       | Rail: **Layers** — presets (Solar system · Neighbourhood · Deep sky · Cosmos · Everything), a filter, 40 switches |

**Layers & tools**

- **Navigation:** Click an object → **🎯 Set course**. The nav console (top)
  shows **real distance**, **light travel time** (e.g. Andromeda 2.54 million
  years @ c) and the **bearing**. A **reticle** marks the target when in view,
  an **edge arrow** points the way when it's off-screen. **Engage course** flies
  there automatically. Works in both scales.
- **Nebulae & star clusters:** ~33 of the most famous deep-sky objects at their
  real positions — Orion Nebula, Pleiades, Hyades, Crab Nebula, Ring Nebula,
  Lagoon Nebula, Omega Centauri, M13, Helix Nebula … coloured by type (open/
  globular cluster, emission/planetary nebula, supernova remnant), searchable
  and clickable. Toggle **Nebulae & clusters**. *(Representative distances —
  astronomically uncertain for nebulae anyway.)*
- **Milky Way & Sagittarius A\*:** The galactic centre (our supermassive black
  hole, 4.3 million M☉, 8.18 kpc = ~27,000 ly) is marked at its true 3D
  position and clickable. The **galactic plane** is drawn as a great-circle band
  (the Milky Way as we see it from inside). A **top-down schematic** (top-left)
  shows the spiral arms, bar, Sgr A\* and "you are here" (Sun at ~8 kpc). Toggle
  **Milky Way · Sgr A\***.
- **Solar system:** fly from the galactic view right into our solar system —
  Sun, 8 planets, 5 dwarf planets (Pluto, Ceres, Eris, Haumea, Makemake) and the
  major moons (the Moon, Galilean moons, Titan, Triton, Charon …). **Moons**
  toggle. *(Not included: the ~280 tiny minor moons — only the significant ones.)*
  - **Real orbital positions:** All 8 planets (JPL Standish elements) **and** the
    5 dwarf planets (real osculating elements from the JPL Small-Body Database)
    sit at their actual positions — with true elliptical, inclined orbits.
    Verified: Pluto 35.6 AU, Eris 95.5 AU (near aphelion), Earth near aphelion in July.
  - **Time travel:** In the solar system a date slider (±100 years) with play
    appears — the planets and dwarf planets run live along their orbits forward
    and back (~1 year/sec). "today" snaps back to the current date.
  - **Large asteroids & comets** (JPL SBDB, real elements, time-travel aware):
    Vesta, Pallas, Hygiea, Juno, Psyche, Eros, Bennu, Ryugu, plus the comets
    1P/Halley (retrograde), 2P/Encke, 67P, 9P/Tempel 1 and Hale-Bopp (e=0.995,
    nearly polar orbit) — comets with an anti-solar tail. Toggle
    **Asteroids & comets**. Verified: Halley currently 35.2 AU (near aphelion).
  - **Rings & moons:** Saturn with a stepped ring (Cassini division), Uranus with
    its nearly vertical ring system.
  - **Space stations:** all thirteen crewed stations humanity has flown, from Salyut 1
    (1971) to Tiangong. The ISS and Tiangong are placed from CelesTrak elements like
    every satellite, with their orbit drawn; the eleven before them appear on a schematic
    orbit (altitude, inclination and period real, the phase not) whenever the map's date
    lies within their lifetime — set the time to 1995 and Mir is there, 1975 and Skylab.
    Searching a station that is not in orbit today takes the date into its lifetime.
    Each has a card: operator, years in orbit, crews, mass, orbit, source. Toggle
    **Space stations**; `pipeline/stations.json` holds the catalogue.
  - **Real moon positions:** all 26 major moons sit at their **true orbital phase
    and in their true orbit plane** (JPL Horizons state vectors, circular
    propagation — verified ≤ 1° drift over 10 days for Io/Titan/Titania/Triton;
    the eccentric Earth-Moon wobbles ~10°, Nereid e=0.75 is approximate). The
    Uranus moons visibly orbit sideways, Triton retrograde. In **real scale** each
    moon is projected where it really is (its planet's position plus its true
    offset) and appears once it clears the planet's glyph — Callisto from 0.85 AU
    out, Io from 0.2 AU; the Moon beside a 15-px Earth from 0.003 AU. In the
    compact map the separations are exploded onto a ring in world units (phases
    stay real), so the ring zooms with the map instead of hanging a fixed 100 px
    off the planet. The small irregular moons appear only once the planet itself
    is a disc. The moons run live along their orbits with the time slider
    (`python3 build_moons.py` re-bakes the epoch).
- **Constellations:** the 89 constellations as line figures on the celestial
  sphere (d3-celestial), with names — the night sky as you know it. Toggle
  **Constellations**.
- **Deep time — the stars move in 3D:** the timeline reaches ±2 million years.
  Every HYG star and every exoplanet host flies along its measured velocity
  (proper motion × distance plus radial velocity, straight-line motion, which is
  exact enough at this range); the Gaia field, which carries no velocities,
  fades out instead of standing still. The Big Dipper falls apart, Barnard's
  Star races past.
- **Close encounters** (rail → **Time**): the stars whose paths bring them within
  1.5 pc of the Sun, with the moment and the miss distance — Alpha Centauri in
  28,000 years at 2.9 ly, Ross 248 in 36,000 years at 3.1 ly, Gliese 710 in
  1.4 million years. Click one to set the clock and fly there. Computed from
  the catalogue's proper motions and radial velocities, so the miss distances
  are rough: a tenth of a milliarcsecond per year decides them.
- **Transit light curve** (inside an exoplanet system): what a telescope sees —
  the star's brightness over twenty days as its planets cross it. Depth from the
  planet's and star's radii, duration from the orbit, timing from the transit
  epochs that also place the planets on their orbits.
- **Habitable zone:** a green band around the Sun and in every foreign system
  view, computed from the real stellar luminosity (`st_lum`, 4,415 systems).
  Verified: TRAPPIST-1 e/f fall inside it. Toggle **Habitable zone**.
- **Enter foreign solar systems:** Click a host star → the camera travels there,
  and as you zoom in **its planets appear on their orbits** — spaced by real
  semi-major axis (JPL: 6,285/6,292 planets), scaled by real radius and coloured
  by size class (rocky · super-Earth · Neptune-like · gas giant). So every
  system is recognisable like ours. Click a planet for its data. *(Phase along
  the orbit is schematic — there are no ephemerides for exoplanets like there
  are for the solar system.)*
- **Stars (HYG):** a real star field, point size by apparent magnitude; famous
  stars labelled.
- **Discovery instrument (in the controls, right):** colour host stars by telescope
  (Kepler / TESS / K2 / radial velocity / microlensing / …) and toggle individual
  instruments — shows each instrument's footprint on the sky.
- **Red veil:** everything beyond the charted neighbourhood (90th percentile of
  distances) is increasingly reddened and hazy.
- **Deep links:** Click an object → info panel with links to **SIMBAD**,
  **Aladin** (sky atlas), **NASA Exoplanet Archive** or **NED**.

**Ask the catalogues — live field queries**

In the telescope view the Sky pane fetches what the catalogues hold in the field on
screen, straight from the CDS into the *Your data* layer (`src/engine/fieldquery.js`):
**Gaia DR3** through VizieR's cone search (the brightest 4,000 of the cone with
parallax, proper motion, G and BP−RP; VizieR can take a minute when busy — its TAP
service sends the CORS header twice, which browsers reject, so the cone search it is)
and **SIMBAD** through its TAP service (2,000 objects with identifiers, types and
spectral types). No key, no backend; the browser asks the services directly.

**Guided blinking — expected jumps**

Blinking only finds what moves, and the catalogues already say what should: for every
star on screen with a proper motion — the HYG stars, the **540 k Gaia stars within
100 pc** (their DR3 proper motions ship in `site/data/gaia_pm.bin`, a 2 MB side file
to `gaia.bin`, packed by `pipeline/build_gaia.py`) and your own rows — the pane lists
the jump between the two blink epochs (μ × Δt; DSS 1992, 2MASS 1999, AllWISE 2010.5,
Pan-STARRS 2012) in arcseconds and screen pixels, and arrows on the sky run from the
first epoch's position to the second's. Barnard's star hops 3.5′ between DSS and
Pan-STARRS. A hop with no entry in the list is the interesting case. The Gaia cloud
also moves with the timeline now (great-circle motion in the shader), so the whole
neighbourhood drifts, not only the bright stars.

**The sky from another star**

Pin a star and the Sky pane offers *Stand at … and look around*: the telescope moves
to that star. Every star's brightness is recomputed for the new vantage (the distance
modulus, in the shaders and the 2D pass alike), the Sun appears among the stars with
its magnitude from there — from Alpha Centauri a 0.4-mag star in Cassiopeia, where
Alpha Centauri would see it — and the constellation figures, the photographs, the jump
list and the catalogue queries, all of which are the Sun's sky, stay off until *Back to
the Sun's sky*.

**Sky surveys — the sky as photographed**

The *Sky* pane puts real survey imagery under the catalogue: HiPS tiles from the
CDS (DSS2 colour, 2MASS J·H·K, AllWISE W1·W2·W4, Pan-STARRS DR1 g·r·z), HEALPix
cells textured onto a sphere far outside the stellar neighbourhood and drawn into
the HDR pass before the stars. In the telescope view the camera sits at the Sun,
so the view direction *is* the sky direction and every catalogue star lands on its
own photograph — the tile orientation was settled empirically against the HYG
positions at the Pleiades, Orion's belt and a polar field. The field of view goes
from the map's 78° down to about an arcminute; tiles load on demand (order 3 … 11,
ancestors fill in while a level loads) and nothing is stored. **Blink** alternates
two surveys at 0.7 s: the photographic DSS plates (1983–1999) against Pan-STARRS or
WISE (2010s), the way moving stars have been found since Tombaugh. With the
timeline off *today* the catalogue stars drift away from the fixed photographs by
their measured proper motion. The pane links the current field to Aladin Lite and
the stars to Backyard Worlds and Planet Hunters TESS for real searches.
Image credits: DSS2 © STScI/ROE/AAO/UKSTU · 2MASS/IPAC-Caltech · WISE/NASA-JPL ·
Pan-STARRS/IfA, all via CDS/alasky.

**Your data — raw rows on the map**

Any CSV or TSV with positions becomes a layer (`src/engine/userdata.js`): a Gaia or
SIMBAD cone search, a list of candidates from a blink session, a survey's output.
Columns are matched by name in any order — `ra`, `dec` (degrees or sexagesimal,
`03:47:24.5` / `+24 07 00`), a distance as `dist` (pc), `plx` (mas) or `ly`, `mag`,
`name`, `pmra`/`pmdec` (mas/yr, honoured by the timeline); a file without a header is
read as *ra, dec, dist, mag, name*. Rows without a distance sit on the sky sphere
and are flagged as such. The rows are drawn as amber rings over everything, picked
first, searchable, carried in the info card with their extra columns and SIMBAD /
Aladin links at that position, and kept in `localStorage` (up to ~4 MB, 50,000
rows). An example file is at `site/data/sample-stars.csv`. Files and field queries
are separate sets in the same layer; each can be removed on its own. HYG star directions are
now stored with six decimals (0.2″) so catalogue and imported positions agree at
telescope zoom; they used to be rounded to 4 (up to an arcminute off).

**Cross-identification — is this row already known?**

Every set in the *Sky* pane can be checked against the catalogues
(`src/engine/crossmatch.js`). *Check against loaded catalogues* is instant and local:
each row is compared with the HYG stars within the chosen radius (default 3″) and with
the Gaia point cloud, whose positions are packed to ±20″ and therefore only count as a
*coarse* counterpart. *Identify · Gaia DR3* and *Identify · SIMBAD* send the set (5,000
rows per request) to the CDS X-Match service and come back with the catalogue's own
identifiers — `Gaia DR3 4472832130942575872`, `* alf CMa` — plus the counterpart's
parallax, proper motion and their errors, RUWE, magnitude and object type. Epochs are
honoured: a row with proper motion is moved to the catalogue's epoch (Gaia J2016.0,
SIMBAD J2000.0) before the comparison, a row without one is compared where it is, so a
fast star needs a radius that covers its motion since (the pane says so). A counterpart
whose parallax or brightness disagrees with the row's own is flagged *doubtful* rather
than silently accepted. Rows without a counterpart are drawn red and listed first; the
card of a row names its counterpart and the doubt. Note that Gaia DR3 has no entry for
the very brightest stars (Sirius, Vega): a *no match* there is the catalogue's gap, not a
discovery.

**Export — tables out**

Any set, its cross-match, the expected-jump list and the measurement log leave as CSV or
VOTable 1.4 (`src/lib/export.js`): positions ICRS with the epoch stated, units and UCDs
on every column, readable by TOPCAT, Aladin and `astropy.io.votable` (checked in the e2e
run). A measurement can also be typed instead of clicked: `measureBetween('Sirius',
'Vega')` logs the physical distance, the angular separation and the position angle from
the current vantage point.

**SAMP — talking to TOPCAT, Aladin, DS9**

`src/engine/samp.js` is a SAMP Web Profile client: *Connect to the hub* registers this
page with the hub on `localhost:21012` (TOPCAT and Aladin start one; the hub asks you to
allow the page in its own window), declares its metadata and subscriptions and long-polls
the hub for callbacks. Out: the telescope's field as `coord.pointAt.sky`, a set as
`table.load.votable`. In: a `coord.pointAt.sky` from any other client turns the telescope
there; calls are answered with `samp.ok`. The Web Profile has no upload, and this page
has no server, so a table travels as a `data:` URL — hubs built on JSAMP resolve those;
if yours does not, the export buttons give the same VOTable to load by hand. The protocol
exchange is checked in the e2e run against a mock hub (`tools/samp-mockhub.mjs`, also
runnable by hand to watch the calls); it has not been exercised against a real TOPCAT
here, which needs Java.

**Your image — a FITS exposure in the telescope**

A FITS image with a TAN WCS (any plate-solved exposure: astrometry.net, PixInsight, a
survey cutout) becomes a survey of its own (`src/lib/fits.js`, `src/engine/fitsimg.js`):
dropped on the map or picked in the *Sky* pane, it is read (BITPIX 8…64, −32, −64,
BZERO/BSCALE, BLANK), stretched (asinh between the 0.5 and 99.7 percentiles), textured
onto the sky sphere through its WCS (CD matrix, PC + CDELT, or CDELT + CROTA2; SIP terms
are ignored with a warning; other projections are refused, not guessed) and drawn under
the catalogue like DSS2 — so the catalogue stars sit on *your* exposure and it can be
blinked against the surveys. Its epoch comes from DATE-OBS or MJD-OBS and feeds the
expected-jump list. The WCS maths agree with astropy to 10⁻⁵″ (pixel → sky) and 3×10⁻⁴ px
(sky → pixel) on synthetic frames with rotation, both matrix forms and all three number
formats; in the telescope the synthetic Pleiades stars land on their HYG counterparts.

**Uncertainties — drawn, not just printed**

Every astrometric number now travels with its error where the source has one
(`src/engine/errors.js`, the cards, the exports):

- **Gaia cloud** — `gaia_q.bin` (12 bytes per star, same order as `gaia.bin`) carries the
  parallax error, the proper-motion error, RUWE, the Bailer-Jones geometric distance
  percentiles (16th/84th; `r_lo_geo`, `r_hi_geo`) and the radial velocity where DR3 has one.
  The cloud's distances are the Bailer-Jones medians (`r_med_geo`) rather than 1/ϖ, which is
  biased for faint stars. The sample is every DR3 source within 150 pc with ϖ/σ > 3
  (2.1 million; the default set is the 100 pc subset) — the earlier pull had an undocumented
  cut that dropped Proxima Centauri, among others.
- **HYG stars** — placed from Gaia DR3 astrometry through the Hipparcos cross-match
  (`gaiadr3.hipparcos2_best_neighbour`) where it exists (10,000 of 11,600): DR3 position moved
  from J2016.0 to J2000.0 with the DR3 proper motion, 1/ϖ when the parallax is good, DR3
  proper motion, radial velocity, and the errors. HYG v3 had Proxima Centauri 18″ off; it is
  now within 0.1″. The brightest stars (Sirius, Vega …) are not in DR3 and keep HYG.
- **Cards** state ϖ ± σ with the significance, the 16–84 % distance range, μ ± σ, RUWE with a
  verdict (> 1.4: the single-star astrometric model does not fit — a binary or a crowded
  field) and the source of the astrometry.
- **Map**: the pinned object's distance range is a bar along its line of sight (end-on from
  the Sun's side, side-on once you orbit). **Telescope**: a dashed 1σ ellipse shows how far a
  propagated position may be off — the proper-motion error times the years since the
  catalogue epoch — for every row, Gaia star or HYG star that carries one; the
  expected-jump list prints the same ± on each jump.
- **Your rows**: `e_plx` / `parallax_error`, `e_pmra`, `e_pmdec`, `ruwe` and distance
  percentiles (`b_Dist`/`B_Dist`, `r_lo_geo`/`r_hi_geo`) are read on import; the field
  queries ask VizieR for them (Gaia: `e_Plx`, `e_pmRA`, `e_pmDE`, `RUWE`, `Dist`,
  `b_Dist`, `B_Dist`; SIMBAD: `plx_err`, `pm_err_maj/min`).
- **Hide suspect astrometry · RUWE > 1.4** (Layers → Stars) culls those sources from the
  Gaia cloud in the vertex shader, so a kinematic picture is drawn from clean solutions only.

**Apparent places, the observer, the instrument**

Everything is stored in ICRS, and that stays the frame of the catalogue. For pointing a
telescope the *Sky* pane adds (`src/lib/astro.js`, `src/engine/observe.js`):

- **Coordinates of date** — a switch turns every readout (status line, cursor, cards) into
  apparent places: IAU 2006 precession, IAU 2000B nutation (its 20 largest terms, 0.01″ from
  the full series), frame bias and annual aberration. Checked against astropy/ERFA on five
  dates and six stars: 0.03″ in the apparent place, 0.009″ in the nutation
  (`npm run test:astro`, references from `pipeline/make_reference.py`).
- **Observer** — latitude, longitude, height (or *Use my location*): altitude, azimuth,
  airmass (Kasten–Young) and hour angle for the field, the cursor and every card; rise,
  transit and set; sunset, sunrise and astronomical night; the horizon and the zenith drawn
  across the sky, with refraction (Bennett) on by default. Alt/az agree with astropy to the
  ΔUT1 the app does not know (UT1 = UTC, up to 13″ of hour angle). The clock is the
  timeline's.
- **Planets from JPL Horizons** — `site/data/ephem.bin` holds DE441 positions for the planets,
  Pluto (daily, Mercury twice a day) and the Moon (6-hourly) for 2015–2045
  (`pipeline/fetch_horizons.py`); while the date is inside, the solar system is placed from
  it, otherwise from the Keplerian elements as before, and the card says which. Interpolation
  error against off-grid Horizons samples: 0.02″ for the planets, 0.1″ for the Moon
  (`npm run test:ephem`). Apparent planet positions — light-time, aberration, precession,
  nutation — agree with astropy on the DE440s kernel to 0.2″ (Moon 1″).
- **Instrument** — focal length, sensor, pixel size and position angle (or a preset) draw the
  camera's field as a frame on the sky with its size and scale; *Finder chart · PNG* saves the
  field as drawn with north, east, centre (ICRS and of date), scale and time in a strip.

**Analysis — light curves, field diagrams, kinematics**

The *Analyse* pane works on what is pinned or in the field (`src/engine/lightcurve.js`,
`fielddiag.js`, `kinematics.js`; the maths in `src/lib/periodogram.js` and `kinematics.js`):

- **Light curves.** MAST's observation search lists the TESS 2-minute SPOC sectors and the
  Kepler quarters at the pinned star; the FITS files come from the public STScI bucket and
  are parsed in the browser (PDCSAP flux, quality 0, normalised per file). A generalised
  Lomb–Scargle periodogram finds periodic signals (with a false-alarm probability), a box
  least-squares search finds transits, and the fold at the BLS period shows the event. On
  pi Mensae, sector 89, BLS finds pi Men c at 6.283 d with a depth of 0.021 % (published
  6.2679 d, 0.03 %); on synthetic series the recovery is checked by
  `npm run test:periodogram`. The curve exports as CSV.
- **Field diagrams.** The Gaia stars on screen as a colour–magnitude diagram (absolute G
  from the Bailer-Jones distance against BP−RP) and a vector-point diagram of proper
  motions. A box dragged on the VPD picks members — ringed on the sky, drawn in the CMD —
  and *Members → set* hands them to the data layer for export or identification.
- **Kinematics.** U, V, W from parallax, proper motion and radial velocity (Johnson &
  Soderblom 1987 in the Hipparcos Galactic frame; agrees with astropy to 1 m/s,
  `npm run test:kinematics`) on every star card that has all three, and the star's orbit
  for ±500 Myr in a Miyamoto–Nagai disc + Hernquist bulge + NFW halo tuned to 232.8 km/s at
  R₀ = 8.122 kpc, leapfrog-integrated and drawn on the map (dashed past, solid future). The
  Sun on that potential: R 8.0–9.2 kpc, |z| ≤ 110 pc, e 0.07, 228 Myr.

Exoplanet host positions are now stored to 0.04″ and moved from the archive's J2015.5 to
J2000 with their proper motion (they used to come from x, y, z at two decimals: 1–2′ off at
20 pc, and pi Mensae sat 17″ from its light curve).

**Provenance, builds, figures**

- Every card ends with a *Provenance* row: the catalogue the numbers come from (Gaia DR3 via
  the Hipparcos cross-match, HYG v4.1, the Exoplanet Archive, the Horizons table or the
  Keplerian elements, SBDB, your own file …), the catalogue build date (`data.json` →
  `meta.built`, with `meta.sources`) and the app build. Share links carry the app build they
  were made on (`…_b20261024-1430`); opening one on a different build says so, because the
  catalogues may have moved since.
- **What came in, and when.** `pipeline/data_history.py` walks the git history of the
  catalogue file, diffs every build by name and writes `site/data/changelog.json` (newest
  first: counts, deltas, the names of the exoplanet systems, planets and galaxies that
  arrived) and the table in `DATA_CHANGELOG.md`; the weekly workflow runs it before it
  commits. The Data pane lists it under **Data updates**, each build expandable to its
  new names. The Gaia clouds and the Horizons table are static releases outside that
  history; the live feeds refresh on their own schedules and are not builds.
- `CITATION.cff` says how to cite the map with its build.
- *View → SVG* (Sky pane, Export) renders one frame through a recording context: every
  line, ring, grid, orbit and label is a path or a text, the point clouds and the sky image
  sit underneath as one raster. Figures for a paper come out of this.

## Accuracy budget

What the app's own numbers are checked against, how far off they are at worst, and where
that is tested (`npm run test:astro`, `test:ephem`, `test:periodogram`, `test:kinematics`
run without a browser and in CI; the e2e run drives the built site in Chrome):

| quantity | reference | worst difference | test |
|---|---|---|---|
| precession + frame bias (IAU 2006) | ERFA `pmat06` | 0.0000″ | astro |
| nutation (2000B, 20 of 77 terms) | ERFA `nut00b` | 0.009″ in Δψ, 0.004″ in Δε | astro |
| bias–precession–nutation (2006/2000A) | ERFA `pnm06a` | 0.009″ | astro |
| annual aberration | astropy GCRS | 0.025″ | astro |
| apparent place of a star | astropy TETE | 0.033″ | astro |
| sidereal time, alt/az | astropy (UT1 unknown here) | 5.5″ (ΔUT1 = 0.36 s on that date; ≤ 13.5″) | astro |
| the Sun's apparent place (Meeus) | astropy TETE | 27″ (twilight and rise/set only) | astro |
| planets, Horizons table interpolated | Horizons off-grid samples | 0.02″ (Mercury 0.009″) | ephem |
| the Moon, interpolated | Horizons off-grid samples | 0.10″ | ephem |
| planets, apparent (light-time, aberration, PN) | astropy on DE440s | 0.22″ (Moon 0.04″) | astro |
| U, V, W space velocities | astropy Galactic frame | 0.001 km/s | kinematics |
| the Sun's Galactic orbit | textbook | 228 Myr, R 8.0–9.2 kpc, \|z\| 110 pc, e 0.066 | kinematics |
| Lomb–Scargle period, 1 % sinusoid, 0.5 % noise | synthetic | 0.07 % of the period | periodogram |
| BLS transit period / depth, 0.8 % box | synthetic | 0.1 % / 9 % | periodogram |
| pi Men c from TESS sector 89 | published 6.2679 d, 0.03 % | 6.283 d, 0.021 % | e2e |
| FITS WCS pixel → sky / sky → pixel | astropy WCS | 10⁻⁵″ / 3·10⁻⁴ px | scratch + e2e |
| HYG positions (Gaia-placed) vs J2000 | SIMBAD | 0.03″ Proxima, 0.12″ Barnard (18″ before) | pipeline check |
| exoplanet host positions | SIMBAD | 0.01–0.5″ (1–2′ before) | pipeline check |
| Gaia cloud positions | packed | ±20″ (16-bit RA/Dec); the quality file is exact | — |
| cross-match separations | CDS X-Match | as returned, 0.1″ | e2e |
| measured separation Sirius–Vega | astropy | 0.007° (HYG propagated to today) | e2e |

Known gaps, stated rather than hidden: no light deflection by the Sun (≤ 0.004″ away from it,
up to 0.1″ for Mercury near conjunction); UT1 = UTC; refraction is a standard-atmosphere
formula; the Gaia cloud sits at packed positions, so identities come from the CDS pass, not
from the cloud; Meeus' Sun is good to 0.01°.

## Data sources and their state

The map pulls from about fifteen services at run time and from a pipeline at build
time; the **Data** pane shows all of it live (`src/lib/sources.js`, `DataPane.svelte`):

- **Catalogue files of this build** — `data.json`, `catalog.json`, the packed point
  clouds — with size, record count and the file's date (the server's Last-Modified).
- **Live services** — NOAA SWPC space weather (Kp, solar wind, X-rays, sunspot regions,
  SUVI image), NASA DONKI (CMEs), NEO (flybys, orbit lookups), EPIC; CelesTrak
  elements; Launch Library; the 6-hourly `live-extra.json` (GW events, fireballs).
- **Earth imagery** — GIBS VIIRS tiles, GOES-19 full disk, the EPIC photo.
- **Sky survey tiles** per survey, **catalogue queries** (SIMBAD, VizieR).

Each row says *running*, *ok*, *partial*, *failed* with the HTTP status (429 is NASA's
`DEMO_KEY` rate limit — a personal key, free at api.nasa.gov, can be stored in the pane
and stays in the browser) or the reason (timeout, no CORS), or *not present* for
optional files. *Refresh live data* re-runs every poller.

## Scientific conventions

The map is meant to be used as an instrument, so its conventions are fixed and stated:

- **Frame.** World axes are ICRS/J2000 equatorial: x toward RA 0h, z toward the north
  celestial pole. Nothing is precessed (ICRS axes do not move); no aberration,
  refraction or annual parallax is applied — the vantage is the Sun, not the Earth.
  The solar system is rotated into this frame by the J2000 obliquity (23.439 291°).
- **Epochs.** Catalogue positions are propagated to the displayed date: HYG (J2000.0)
  and the exoplanet hosts (J2000.0) along their 3D space velocities (proper motion +
  radial velocity, straight lines), the Gaia clouds (2016.0) along great circles from
  their DR3 proper motions, imported rows from their own epoch. The telescope status
  line shows the epoch in use; the timeline adds its offset to it. Survey images stay at
  their own epochs (DSS2 ≈ 1992, 2MASS ≈ 1999, AllWISE 2010.5, Pan-STARRS ≈ 2012).
- **Coordinates** are shown sexagesimal to the data's precision (0.1 s, 1″), with
  galactic l, b (Hipparcos definition) and, in the telescope, the position under the
  pointer, the field, the plate scale in ″/px and the epoch.
- **Measure** gives, besides the 3D distance and light time, the angular separation and
  the position angle (east of north) of two objects as seen from the vantage.
- **Magnitudes** are labelled by band: HYG V, Gaia G with BP−RP, 2MRS K. Parallaxes are
  quoted as 1000/d. Uncertainties are not carried by the packed catalogues and are not
  shown; Gaia cloud positions are packed to 20″ and said so on the card.
- **Ephemerides.** Planets and moons from JPL Horizons osculating elements within ±2 yr
  of their epoch, Standish mean elements beyond; verified against Horizons to 0.07°
  (Sun from Earth), 0.02° (Moon), 0.3° (Io). Exoplanet orbits are drawn edge-on at the
  true phase from the archive's epoch of transit.
- **Distances.** HYG and Gaia from parallax; exoplanet hosts from the archive; 2MRS
  galaxies from cz in the CMB frame (Planck dipole) through a flat ΛCDM comoving
  distance; quasars from redshift, comoving. The ladder, the rings and the header use
  these; the *compact view* is a visualisation and is off by default.
- **Glyphs** are not physical: star sizes follow apparent magnitude, body sizes a
  radius^0.35 law; the survey images are the only thing drawn to scale on the sky.
- **Space is black.** The GL clear colour and the page background are #000.

## What's *not* (yet) included

"Everything humanity knows" is literally billions of objects and terabytes of
catalogues — impossible to embed in a web page. This map aims for **every *kind*
of object**, with the large catalogues scaled up to 10⁴–10⁶ points. What is still
missing or simplified, honestly:

**Scale / coverage limits**

- **Stars:** 484 k Gaia within 100 pc (browser Artifact) / 1.61 M within 150 pc (Docker), every
  DR3 source with ϖ/σ > 3 placed at its Bailer-Jones distance, out of Gaia's **1.8 billion**. No individual stars beyond ~150 pc (they'd need
  photometric, not parallax, distances). HYG adds only the bright/near ~11.6 k.
- **Galaxies:** 869 Local Volume (< 26 Mpc) + 43.5 k from 2MRS (cosmic web to
  ~430 Mpc). No deeper redshift surveys (SDSS/DESI, ~10⁶–10⁷ galaxies), nothing
  between ~430 Mpc and the quasar shell.
- **Quasars:** the full ~1.01 M Million-Quasars catalogue on Docker
  (`quasarsbig.bin`); the browser Artifact embeds a 20 k sample.
- **Exoplanets:** confirmed planets only (`pscomppars`); no **candidates**
  (TESS TOIs, Kepler KOIs) and orbital **phase is schematic** — there are no
  ephemerides for exoplanets as there are for solar-system bodies.

**Solar system**

- **Moons:** **185 of the ~290 known** — every satellite JPL Horizons can
  ephemeris (only tiny Daphnis failed). The ~160 small irregular ones appear
  when you zoom close to their planet. Still missing: unnumbered 2020s discoveries.
- **Small bodies:** a 49 k **sample** field (belt/trojans/NEOs/TNOs) of the
  ~1.37 M numbered asteroids. The field carries its epoch in `belt.bin` and
  drifts with the time slider via a circular-orbit approximation (exact
  eccentric orbits only for the named bodies); the updater refreshes the
  snapshot weekly. No comet catalogue beyond the 5 famous ones.
- **No Oort cloud** (it's theoretical/unobserved), no meteor-shower radiants.
- **Spacecraft:** 8 probes (incl. Parker Solar Probe and Gaia at L2) — no
  planetary orbiters (JUICE, Mars fleet, …).

**Stellar / galactic**

- **Supernova remnants:** ~10 famous ones with known distances (Green's 294 SNRs
  lack reliable distances, so the bulk is omitted).
- **Open clusters:** full Cantat-Gaudin catalogue (1,867). **Globulars:** ~40
  curated of the ~157 (the Harris/Baumgardt tables aren't on the VizieR TAP
  mirror used here).
- **White/brown dwarfs:** famous ones only (Sirius B, Luhman 16, WISE 0855, …) —
  no full catalogues, no variable stars, no molecular clouds / dark nebulae.
  The labelled **spiral-arm curves** are still a model (Reid+ 2019), but they
  are now complemented by **131,791 real Gaia OB stars** (hot young arm tracers
  to ~4 kpc, toggle "OB stars"). The star **S2** rides its real measured orbit
  around Sgr A*.

**High-energy / transient / cosmological**

- **Gravitational waves:** 2 landmark events of the ~90+ in GWTC (most have very
  large sky-localisation regions, so they can't be drawn as points).
- **GRBs/FRBs:** landmark events only (GRB 221009A "BOAT", the naked-eye
  GRB 080319B, z=8.2 GRB 090423; repeating FRB 121102, FRB 20200120E in M81) —
  no full Swift/CHIME catalogues, no IceCube neutrinos or TeV sources.
- **Galaxy clusters / superclusters:** ~13 named ones only; no cluster catalogue,
  no explicit filaments/voids.
- The **CMB boundary is a schematic shell** at ~46 Gly, not the actual
  temperature map; no dark-matter / dark-energy representation.

**Data-quality caveats**

- Distances are best-available and **heterogeneous**: pulsar distances from
  dispersion measure, nebula/SNR distances representative, galaxy/quasar
  distances from redshift (flat ΛCDM, H₀ = 70; 2MRS velocities first moved to
  the CMB rest frame, peculiar velocities of ±300 km/s remain). Positions are
  real; some distances carry large uncertainties.
- Solar-system positions: JPL osculating elements at a recent epoch within ±2
  years of it (arcminutes), the Standish long-term formulas beyond (a degree over
  centuries). Moons run on their JPL osculating orbits about their planet — true
  phase, plane and eccentricity. Exoplanets with a transit epoch sit at their true
  phase on an orbit edge-on to us; the node's orientation around the line of sight
  is unknown and drawn through celestial north.

## Repository layout

```
src/            the app — Svelte components + the framework-free engine
  engine/         the renderer, one module per concern (index.js boots it):
                  view (camera · scale · projection), render (the frame),
                  one file per layer (solar, earth, galaxies, deep, mw, …),
                  pick, interact, controls, gl (WebGL point clouds), loop
  lib/api.js      the UI ↔ engine contract (api, UI) — components import this
  lib/icons.js    the inline SVG icon set, shared with the engine
  components/     panels, rail, sheet — the DOM; the engine binds by id
site/           exactly what gets served (GitHub Pages + nginx)
  assets/         the built bundle    (npm run build writes it)
  data/           the datasets        (the pipeline writes them)
pipeline/       everything that produces site/data — see pipeline/README.md
  inputs/         curated inputs, version-controlled
  raw/            downloaded catalogue dumps, gitignored
tools/          dev tooling: single-file artifact build, mount test
deploy/         Dockerfile, nginx.conf, the auto-update container
docs/           screenshots/ — the README's pictures (npm run shots:readme)
```

Two rules that keep this honest:

- **`src/` is the only source of truth for the app.** `site/index.html` and
  `site/assets/` are build output — never edit them by hand.
- **`site/data/` is written by `pipeline/`, never by the app.**

```bash
npm run build           # src/ -> site/
npm run test:mount      # mounts the real bundle (happy-dom) — seconds, no browser
npm run test:engine     # the engine's regressions in Chrome, without the network (needs a GPU)
npm run test:e2e        # the built site in a real browser: boot, chrome, interaction,
                        # render() CPU budget, one screenshot per scale band (tools/e2e-out/)
npm run shots:readme    # the README's screenshots -> docs/screenshots/ (real Chrome on the GPU)
npx eslint src          # no-undef / no-import-assign across the engine modules
npm run build:artifact  # single self-contained HTML with the data embedded
```

## Deployment with Docker

```bash
docker compose up -d --build      # web + weekly auto-updater
open http://localhost:8477
```

Snapshot only, without auto-update:

```bash
docker compose up -d --build web  # web service only
# or without Compose at all:
docker build -f deploy/Dockerfile -t galactica .
docker run -d -p 8477:80 --name galactica galactica
```

Stop: `docker compose down`.

## Auto-update

The `updater` service (see `docker-compose.yml`) periodically fetches fresh raw
data from all three sources, runs `pipeline/build_data.py` and writes a new
`site/data/data.json`, which the web service serves via a bind mount. The map
stays up to date automatically — the NASA archive grows weekly.

- Interval configurable via `UPDATE_INTERVAL` (seconds) in `docker-compose.yml`
  (default `604800` = 7 days).
- Watch progress: `docker compose logs -f updater`.
- The updater runs once immediately on start and then at the chosen interval.

> Note: the browser-only preview (Artifact) **cannot** update — the data is
> embedded there (a snapshot). Auto-update applies only to the Docker deployment.

## Regenerate the data manually

```bash
# Exoplanets (NASA Exoplanet Archive)
curl -G "https://exoplanetarchive.ipac.caltech.edu/TAP/sync" \
  --data-urlencode "query=select pl_name,hostname,ra,dec,sy_dist,disc_year,discoverymethod,disc_facility,st_teff,st_spectype,st_mass,st_lum,st_rad,pl_rade,pl_bmasse,pl_orbsmax,pl_orbper,pl_tranmid,sy_pnum,sy_pmra,sy_pmdec,st_radv from pscomppars where sy_dist is not null and ra is not null and dec is not null" \
  --data-urlencode "format=csv" -o pipeline/raw/data-raw.csv

# Galaxies (Local Volume, VizieR TAP) — a published table, kept in pipeline/inputs/; only to fetch it again
curl -G "https://tapvizier.cds.unistra.fr/TAPVizieR/tap/sync" \
  --data-urlencode "REQUEST=doQuery" --data-urlencode "LANG=ADQL" --data-urlencode "FORMAT=csv" \
  --data-urlencode 'QUERY=SELECT * FROM "J/AJ/145/101/catalog" WHERE Dist IS NOT NULL AND Dist>0' \
  -o pipeline/inputs/galaxies-raw.csv

# Stars (full HYG catalogue; build_data.py filters to mag ≤ 6.5 or < 25 pc)
curl -L "https://raw.githubusercontent.com/astronexus/HYG-Database/main/hyg/CURRENT/hygdata_v41.csv" \
  -o pipeline/raw/hyg-raw.csv

python3 pipeline/build_data.py   # -> site/data/data.json

# Gaia DR3 point clouds: see fetch_gaia.py / build_gaia.py below (one pull serves both sets)

# Complete outer solar system — human probes + TNOs (JPL Horizons + SBDB, live)
python3 pipeline/build_solar_extra.py   # -> site/data/catalog.json (probes, tnos)

# Deep-sky / extragalactic point clouds (VizieR TAP; see the queries in each script)
#   raw/pulsars_raw.csv (ATNF)  -> catalog.json `pulsars`
#   raw/twomrs_raw.csv (2MRS), raw/quasars_raw.csv (Milliquas)
python3 pipeline/build_extragal.py      # -> site/data/cosmicweb.bin, site/data/quasars.bin

# Gaia DR3 within 150 pc with uncertainties, Bailer-Jones distances and radial velocities, and the
# Hipparcos cross-match that places the HYG stars: 72 asynchronous TAP jobs in 5° RA bands
# (the archive drops bigger anonymous jobs), resumable, ~20 min
python3 pipeline/fetch_gaia.py          # -> raw/gaia_150pc_q.csv (2.10 M rows), raw/hip_gaia.csv (99.5 k),
                                        #    inputs/hip_gaia.csv (the 8,081 rows the map uses)
python3 pipeline/build_gaia.py          # -> site/data/gaia.bin + gaia_pm.bin + gaia_q.bin (100 pc subset)
python3 pipeline/build_gaia.py --big    # -> site/data/gaiabig*.bin (150 pc, for the Docker image)
python3 pipeline/build_data.py          # data.json: HYG stars now placed from DR3 via the HIP match
```

**Rendering layers (toggles in the Layers panel, via the icon rail on the right):** GPU stars, Gaia stars,
cosmic web (2MRS), quasars (20 k embedded / 1.01 M on Docker), pulsars, open
clusters (catalog), asteroid field (49 k), spacecraft, trans-Neptunian &
Centaurs, heliosphere, Milky Way structure (3D spiral arms/bar/bulge),
observable universe (CMB shell), plus everything from before (galaxies,
nebulae & clusters, constellations, proper motion, habitable zone, …).

```bash
# Small-body field + open clusters (snapshot; re-run to refresh positions)
python3 pipeline/build_belt.py          # raw/sb_*.json (SBDB Query API) -> site/data/belt.bin
# quasarsbig.bin: full Milliquas -> Docker-only (see git history for the query)
```

The `pipeline/raw/*.csv` files are the raw dumps (gitignored, all regenerable);
`site/data/data.json` is computed from them (RA/Dec/distance → Cartesian
coordinates, Sun at the origin). Constellation lines come from
`pipeline/inputs/constlines.json` (d3-celestial). See `pipeline/README.md`.

## License

The code in this repository is released under the [MIT License](LICENSE).

The bundled astronomical data comes from third-party catalogues, each with its
own terms — they are **not** covered by the MIT license:

- **NASA Exoplanet Archive, JPL Horizons / SBDB** — US government data, freely
  usable with acknowledgement.
- **Gaia DR3** — ESA/Gaia/DPAC, [CC BY-SA 3.0 IGO](https://creativecommons.org/licenses/by-sa/3.0/igo/);
  credit: "This work has made use of data from the European Space Agency (ESA)
  mission Gaia, processed by the Gaia Data Processing and Analysis Consortium (DPAC)."
- **HYG database** (astronexus) — [CC BY-SA](https://github.com/astronexus/HYG-Database#license).
- **VizieR catalogues** (Local Volume, 2MRS, Milliquas, ATNF pulsars,
  Cantat-Gaudin clusters, …) — free for scholarly/non-commercial use with
  citation of the original papers (linked above).
- **Constellation lines** — from [d3-celestial](https://github.com/ofrohn/d3-celestial)
  (BSD-3-Clause).

The same terms, file by file, with the credit lines the sources ask for, ship
next to the data as [`site/data/LICENSE.md`](site/data/LICENSE.md) — so GitHub
Pages and the Docker image carry them too.
