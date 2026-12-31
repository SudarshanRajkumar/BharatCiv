# BharatCiv — The Living Civilization of India

BharatCiv is an interactive regional atlas and a separate, seeded civilization sandbox. This edition prioritizes present-day India, the eight northeastern states and a curated historical record. It runs from static files after the Next.js build. Geography, terrain, fonts, historical data and the worker are bundled locally.

## Run on your Mac

Use Node.js 22.12 or later in the 22 series, or Node.js 24. Development and build checks used Node.js 24. Unzip the project, open Terminal in the directory containing package.json and run the following commands.

```sh
npm install
npm run dev
```

Open [localhost:3000](http://localhost:3000). No keys, database, .env file, account or tile server are required. Keep the browser tab open while developing. Use Control-C to stop the server.

For a repeatable installation from the lockfile and an optimized local build, use the commands below.

```sh
npm ci
npm run typecheck
npm test
npm run build
npm start
```

The production build goes in `out/`. Serve it at the root of an HTTP origin. Opening the HTML via the file protocol will break data and worker loading. The optional `NEXT_TELEMETRY_DISABLED=1` environment variable opts out of Next telemetry. No application environment variables are required.

## Try the atlas

1. Use / or Command-K to find **Imphal**, click the city, then open **Kangla Fort** or **Battle of Imphal**. The latter zooms to a schematic connection through Kohima. Esc returns to the overview.
2. Open **Explore regions** for the states, union territories and camera shortcuts to the Northeast and both island groups. Tap a state or use the search results to see its reference population and settlements.
3. Tap the year at bottom left to enter an exact date or choose a reconstruction. Try **300 BCE** and **1700 CE**. The split-panel icon stores a date. Pick a second date and switch between them on the same map. Timeline intervals are deliberately uneven. The playback buttons visit dated milestones. No year zero is stored.
4. **Warfare** opens an archive of conflicts, operations, diplomatic events and a separately labelled Vedic tradition. Search by a place, participant, date or event. Use the archive to distinguish records sharing a marker, including the three battles at Panipat. Markers span the chosen era. Warfare playback steps through dated events. A moving dashed link shows direction between documented campaign points only.
5. Use **Map layers** to adjust visibility and opacity. The book icon opens the legend, limitations and source links. Open the mode menu to start **Alternate History**. To return, save first if you want to keep the game.
6. Drag or pinch the map. On desktop, focus the map for arrow keys and + or −. WebGL 2 browsers support a north reset, rotation and an optional exaggerated terrain view. The 2D canvas rendering path retains the layers, pan, zoom, campaign arrows, selection and strategy overlay on systems without WebGL 2.

## What is included

| Dataset | Scope |
| --- | --- |
| Geography | 28 states, 8 union territories, 5,901 selected settlements, clipped river, lake, road and rail networks |
| Physical map | Locally rendered multiscale raster relief, bathymetry, independent elevation tiles and finer relief around Imphal and Kohima |
| Historical atlas | 43 overlapping, sourced windows and 18 regional geometry extracts from 500 BCE to 1900 CE |
| Conflict archive | 44 dated entries including three contextual records, an additional undated tradition and eight schematic campaign connections |
| Heritage | 23 selected regional sites and landscapes, including entries in all eight northeastern states |
| Thematic points | Selected agricultural export clusters, major ports, natural heritage areas and three examples of mineral occurrences in Odisha |
| Simulation | A single fictional polity, annual turns, regional influence, policies, settlements, economic indicators, diplomacy and local saving through 2100 |

Coverage is selective. The app is a regional learning tool. It cannot resolve village boundaries, streets, individual battle positions or legal territorial claims. The atlas uses present-day terrain for all dates. There is no continuous ancient frontier series, complete war catalogue, live weather, national economic time series, precise troop routing or calibrated population forecast. Alternative futures exist only as hypothetical scenarios. See [SOURCES.md](SOURCES.md) for provenance and licenses.

## Simulation rules

The engine in `lib/simulation.ts` is a pure reducer. Start from any civil year through 2099, choose a suggested polity or name a fictional one, choose a settlement and enter an integer seed. Modern place names serve as locators. Every game starts with the same fictional endowment. Polity names and real census counts never initialize the model.

Each turn draws a seeded rainfall shock and computes water, food, welfare, net migration, population, production income, upkeep, stability, research, trade and influence. Project costs and direct effects are in the project catalogue. Growth depends on welfare. Tax increases yield more treasury income and depress stability. Farm expansion consumes woodland. Education contributes to technology. Treaties require trust. Strategic contests use a seeded success probability and can reduce stability and influence. The neighbouring league is an abstract opponent. Territory is illustrated with influence circles, with arcs between settlements. These symbols do not imply surveyed land ownership or specific trade routes.

Annual turns use a Web Worker with a synchronous fallback. The RNG state, not just its initial seed, is stored with the game. Saving uses one IndexedDB slot per browser origin. Saving again replaces that slot. Reset recreates the starting conditions. Closing the tab or leaving the mode loses unsaved progress. Port availability uses a small explicit list. The rail unlock in 1853 is a game rule. Health, welfare, urbanization and employment indices are illustrative scores.

## Development

| Path | Responsibility |
| --- | --- |
| app | Next.js App Router entry, typography, layout and responsive styles |
| components/Map.tsx | MapLibre camera and event handling, deck.gl simulation overlays and terrain |
| components/CanvasMap.tsx | Projected Path2D and raster renderer with touch and keyboard handling |
| lib/style.ts, lib/labels.ts, lib/spatial.ts | Cartography, collision handling and geographic buckets |
| components/Header.tsx, Panel.tsx, Timeline.tsx | Search, selection, source panels, layer controls and date comparison |
| lib/atlas.ts, lib/store.ts | Typed atlas entries, timeline transforms and Zustand actions |
| data | Editorial records, URLs, approximate locations and regional catalogue |
| public | Local GeoJSON, XYZ tiles, elevation, history extracts and illustration |
| scripts | Optional GIS preparation tools, separate from runtime |
| tests | Vitest validation and Playwright interaction tests |

Add historical windows to `data/periods.ts` with inclusive civil years, representative longitude and latitude, a source and an uncertainty note. Add records to `data/battles.ts` in chronological order. Never enter a guessed year for an undated account. Calendar year zero is reserved exclusively as an internal sentinel outside the dated collection. A route needs a route note and documented endpoints. Historical shapes live separately in `public/history`. Update the available years in `lib/atlas.ts` and review nearby-date thresholds before adding geometry. Review both licenses and historic names before distributing new layers.

### Testing

```sh
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

The end-to-end suite serves the production export on port 3080 and defines desktop Chromium and mobile Chromium with WebGL disabled. It checks search, campaign details, date comparison, layers, region selection and save/restore. The unit tests validate administrative geometry, priority locations, all civil years, source fields, renderer style, deterministic outcomes, project restrictions and serialized continuation. Tests do not establish historical accuracy or external link availability.

### Vercel

Import the directory containing package.json into a Vercel project or deploy from that directory with the Vercel CLI. The included vercel.json uses the Next.js framework, `npm run build` and the `out` directory. No secrets are needed. Check a preview deployment before assigning a public domain. The included assets are static and are served from the same origin. There is no persistence service for cross-device saves.

## Design notes

The reference at [USA Civilization](https://karpathy.ai/usaciv/) was inspected visually. Its interface showed a hex map, national indicators, city/state search, map lenses, minimap and almanac. Its help described pan, scroll and pinch zoom, keyboard controls and click-through panels. No assumption was made about its internal renderer or backend. BharatCiv uses an independent implementation, Indian data and original art direction.
