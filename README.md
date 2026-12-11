# Microreactor: Interactive 3D Power Plant

A fully interactive 3D world for microreactors.org: a sodium-cooled microreactor (10 MWe class) in its building, the switchyard and transmission line, and the data center campus it powers. Built with Three.js. No build step. Six static files.

Live: **https://jonlaw19.github.io/microreactor/**

## Files

| File | Purpose |
|---|---|
| `index.html` | Page shell, controls markup, Three.js import map (jsDelivr CDN) |
| `styles.css` | UI styling. Design tokens mirror aalo.com: warm black, off-white, space grey, Aspekta type |
| `app.js` | Scene, materials, geometry, animation, camera, search, labels, cutaway, explode, tour, start-up |
| `parts.js` | The 51 labeled parts (33 on the main plant, 18 in the demonstration park): names, descriptions, specs, search keywords, explode offsets, tour order |
| `physics.js` | Lumped plant model: drum reactivity, fuel and coolant feedback, pump coast-down, decay heat, trips, batteries, generators |
| `textures.js` | Procedural PBR texture sets: concrete, painted and galvanized metal, brushed steel, asphalt, grass, rubber, water, grime, stains, rust |
| `walk.js` | Walk mode: capsule controller, colliders and walkable surfaces, animated doors, the articulated figure, touch joystick |
| `audio.js` | Synthesized soundscape: transformer hum, turbine whine, cooler fans, data hall, generators, highway, crickets, wind, rain, thunder, footsteps, doors, the SCRAM alarm |
| `cine.js` | The 60-second intro tour: shot-list camera driver, captions, dip-to-black cuts, and the tour script as text |
| `map.js` | Site map, minimap, compass, fast travel, and the field checklist |
| `secrets.js` | Hidden places off the map: the uranium mine, the mill, the enrichment hall, the fuel port, the bunker reactor and its vault, and the server halls inside the data hall |
| `quests.js` | Things to do with what the hidden places give you: the fuel desk that buys uranium, the store with the nuclear history exam and the energy drinks, the camera and the Y feed, highway traffic that can hit you, the rooftop parachute landing |
| `missions.js` | Ten missions with sub-tasks, cash bounties, one waypoint at a time (a beacon in the world, a pin on the compass and the map), and the payroll: a salary until you own the plant, the plant's revenue after |
| `store.js` | Critical Mass, the big store next to the mart: outfits that recolour the figure, cars you drive away, The Ridge estate behind its wall, and the reactor rights |
| `tools/build-guide.mjs` | Generates the crawlable guide and JSON-LD from `parts.js` into `index.html` |
| `tools/content.mjs` | The written guide: overview essay, FAQ, system intros, reactor-type comparison |
| `tools/build-pages.mjs` | Generates `/guide/` and its pages, `llms.txt`, `llms-full.txt`, and `sitemap.xml` |
| `guide/`, `guide.css` | The generated static pages and their stylesheet |
| `llms.txt`, `llms-full.txt`, `robots.txt`, `sitemap.xml` | Crawler files |
| `og.png` | Social sharing image |
| `godaddy-embed.html` | The ~600-character snippet to paste into GoDaddy |
| `.github/workflows/pages.yml` | Deploys the repo root to GitHub Pages on every push to `main` |

## What the viewer can do

- **Intro tour**: on a first visit the site opens with a 60-second camera flight over the town, the plant, the core, the power train, the data center, the safety systems, and the park, with ten captions. Once the scene is ready, a sunset flyover loops live behind the title card in place of the poster (attract mode): the light aircraft crosses the airfield, the plant, and the town on a banked arc and lines up on a low sun, and the sky, the sun, the fog, the lights, and the grade shift to golden hour (`setGolden` in `app.js`). The loading poster is a frame from it. The tour itself stays on the reactor. Skip is one click, Esc, or Space. Later visits land on the title card with an Enter button and a "Play the 60-second tour" link. `#intro` or `?tour=1` plays it, and Views has an "Intro tour" entry. The shot list lives in `app.js` (`INTRO_CAMS`), the words in `cine.js` (`INTRO_SCRIPT`), and the guide page prints the words.
- Orbit, pan, and zoom with mouse or touch. WASD / Q / E free-fly on desktop (Shift = fast).
- Click or tap any of 33 labeled parts. Search by name (press `/`). Browse the grouped **Parts** list.
- Each part has a two-sentence description and four specs.
- **Cutaway** slider: the section plane always faces the camera. **Explode** slider: components separate and the shield silo splits open.
- **X-ray others**: ghosts everything except the selected part.
- **Tour**: guided pass through all parts. **Start-up**: drums rotate out, the core comes to power, the turbine rolls.
- **Physics**: a live plant model. Turn the drums and watch power settle. Stop the pumps and watch natural circulation take over. Trip the generator and watch batteries, then backup generators, carry the data hall. Drop the rods. Readouts, a 90-second chart, and plain-language explanations of each response. Drums out past about 85% trigger the overpower trip, on purpose.
- **Guide**: the full text of every part in a reading drawer, with "Show in 3D" links.
- **Deep links**: `#core`, `#drums`, `#dchall`, or any part id opens that part. `#view-datacenter` opens a preset view. The URL updates as you click.
- **Walk**: drop onto the site as a hi-vis figure. `W S` walk, `A D` turn and the camera follows, the mouse or a drag looks around, `Shift` runs (6 m/s), `Space` jumps, `E` opens doors, climbs ladders, runs the console, inspects parts, talks to workers, takes the badge and boards the pickup or the plane, `V` switches between third and first person, `Esc` leaves. Doors close behind you. Workers stop and step aside for you. Ladders with safety cages lead to the reactor building roof and the data hall roof. Doors swing, slide, or roll up. You can enter the reactor hall, climb the stair tower to the silo top, read the live video wall in the control room, walk the cold aisles of the data hall, and look around the warehouse and gatehouse. On phones a joystick appears under your left thumb and the right half of the screen looks around. `#walk` opens the page in walk mode.
- **Site map (M)**: a top-down blueprint drawn from the walk colliders, with the roads, fences, pond, labels, workers, and your position and heading. Click open ground or a marker to travel there. A round minimap and a compass strip sit in the walk HUD. Indoors the view switches to first person on its own; V sets your preference for the zone you are in.
- **Field checklist**: seventeen things to find or do on foot (enter the hall, reach the silo top, climb a roof, take the badge, open the keypad, run a console, trip the reactor, walk a cold aisle, visit the gate, the casks, and the three park reactors, talk to a worker, drive the pickup, fly over the plant, bail out). Progress shows in the map panel and saves in the browser. A second list, **Secrets**, appears under it once you find the first hidden place.
- **Badge and keypad**: the visitor badge sits on the gatehouse counter and goes in your inventory. The reactor hall door has a keypad; the code is the boiling point of sodium in degrees Celsius, and the gatehouse notice board says so. It unlocks for good once done.
- **Drive the pickup**: E at the pickup by the control building. Anything you can drive carries a floating DRIVE tag inside 30 m (FLY on the aircraft). The boom barrier at the gatehouse rises for anyone who comes up to it, on foot or at the wheel, and blocks the lane while it is down. `W S` drive, `A D` steer, `E` gets out. A bicycle model with corner checks against the colliders, a chase camera, and a synthesized engine.
- **Fly the plane**: an airfield north of the road has a 200 m runway, an apron, a hangar, and a light aircraft. E boards it. `W S` set the throttle, `A D` steer on the ground and bank in the air, `Space` or the up arrow climbs, the down arrow dives (`R F` work too), and `Space` brakes on the ground. Full throttle climbs on its own. It rotates past 80 km/h, stalls below about 47 km/h, tops out at 150 m, and turns back at the edge of the world. `V` gives a cockpit view. Land anywhere flat; the HUD shows speed and height. The site map has a fast-travel pin for it. `P` above 12 m bails out: the canopy opens in two seconds, `A D` steer, `W` speeds up, `S` flares for a soft landing, and the plane flies on and parks itself.
- **Front page**: two doors. *Learn* plays the 60-second film and then a lesson that walks through fifteen reactor parts with Next and Back (arrow keys work), ending in free play. *Free play* enters the world on foot at once. `?intro=0` skips the page.
- **Hidden places**: none of these are on the map or in the tour. A dirt track leaves the highway shoulder east of the gate and runs south to a hill with a timber adit: **Claim No. 92**, a uranium mine. The pickaxe is in the tool shed. Ore faces glow in the drift and the chamber; three swings each. The **mill** beside the portal turns three ore into one drum of yellowcake. Far to the north, a fenced hall marked restricted holds a centrifuge **cascade** (the door wants the badge): feed a drum, wait half a minute, and a HALEU canister appears; the **fuel bench** at the far end turns it into a fuel assembly. The **fuel transfer port** on the silo top deck takes the assembly into the core. To the west, a grass mound with a blast door is **ATX-1**, a 1960s pool reactor in a bunker: a catwalk over water that glows blue, an old desk of dials, plaques on Cherenkov light, and a **vault** with a two-digit keypad. The code is the element. A sample vial inside is the last secret. A timber-lined **shaft** in the chamber's south-east corner drops eight metres by ladder to **level 2**: a flat gallery with timber sets and lamps runs north to a deep stope under the flat with twelve more ore faces, timber cribs, a vent fan and a handrail. Press E at the collar railing to climb down, and E at the foot of the ladder to climb back up. `walk.js` treats the terrain as a roof inside registered underground zones (each with a ceiling height, so the ground above the gallery still holds you), and the ground mesh is cut away over the shaft collar (`TERRAIN_HOLES`) so you can see down it from the chamber. Stock (ore, yellowcake, HALEU, assemblies) shows in the walk HUD and saves in the browser; a worked-out ore face grows back after four minutes. Keys and the vial come back on the next visit, the pickaxe stays at the shed, and it shows in the figure's hand only around the mine. Smaller things hide in plain sight: a rubber duck on the pond, a cat asleep on the switchyard transformer, a vending machine in the office lobby, a periodic table in the gatehouse with one element circled, a plate on the pickup, a horn on `H`, and a board on the control building that counts the days since the last SCRAM (it resets when you trip the reactor).
- **Quests** (`quests.js`): a glass lobby against the south face of the tall office in the industrial park, reached from the open ground to its east, is the **fuel desk** of Kestrel Reactor Co.; the buyer pays cash for ore ($1,000), yellowcake ($22,500), HALEU ($300,000) and fuel assemblies ($2,000,000), and the cash shows in the walk HUD. Ore grows back three minutes after it is mined, so the chain can run again. Across the highway, at the edge of town, **Half-Life Mart** sells FAST NEUTRON energy drinks to certificate holders only: the **nuclear history exam** on the kiosk by the snacks asks five questions from a bank of fifteen, four to pass, retakes free; the first can is on the house, then $12, and a can gives ninety seconds of extra speed. `C` takes a **photo** and posts it to **Y**, the feed on your phone (`X` opens it): eighteen special spots score likes, the old pool reactor most of all, and enough likes make a post go viral. Y pays almost nothing: only an epic shot (the bunker, the vault, the canopy, the cascade, the mine, the deep stope, the summit, the plant from the air, The Ridge) earns a few hundred dollars the first time and pocket change after, and about one epic photo in three hundred gets bought by a brand for $500,000 to $2,000,000. Trees line the access road, the highway median between the lights, and the drive up to The Ridge. Highway **traffic hits you** if you stand in a lane (the drivers honk first), and the little car on the access road does too. A parachute landing on the data hall roof counts as a rooftop delivery. The pond is two metres deep in the middle: wade in and you **swim**, slower, with no jumping, a ripple ring behind you and a splash on the way in; trucks stop at the shore. The **ore cart** at the mine yard rides you into the chamber and back (E). **Space at any fence climbs it**. The two hills are walkable, with a cairn on the claim's summit. All six are secret objectives on the checklist. Nineteen places are tracked for the See-it-all mission. Every gain (ore, yellowcake, HALEU, an assembly, cash, a certificate, a post) rises as a pill by the HUD with a chime, and the product you carry sits in a card tray at the bottom right: a card jumps, glows and floats the change when its count moves. The store's north wall carries the **wall of criticality**: the five DOE-authorized reactors that went critical in 2026 (Antares Mark-0, Valar Ward 250, Deployable Energy Unity, Aalo-X, Oklo Groves), each a readable frame; drop a photo into `photos/critical/` (see its README) and the frame shows it.
- **Missions** (`missions.js`): the panel under the minimap lists ten missions, each a short list of sub-tasks that tick off as you do them: Start the reactor (badge, keypad, hall, console, trip it, bring it back), Make reactor fuel (mine, mill, cascade, bench, port), Sell uranium, Night out in town (mart, exam, drink), Take to the air (pickup, plane, parachute, roof landing), Go viral on Y, Into the deep (cart, stope, summit), Cold War secrets (bunker, vault), See it all (every place, a roof, a swim, a fence, the highway) and Own the plant. A finished mission pays a bounty, about $5M across the nine; the real money is in fuel and ad deals. One mission is active at a time, its current step shows a distance, and a **waypoint** marks it: a yellow beacon in the world, a pin on the compass with the metres, a pulsing ring on the map. Click a mission to pin it. The missions reuse the objective and place ids the checklist already tracks.
- **Payroll**: you draw nothing until you have run the reactor from the console, then $1,000 a game year while it makes power (a game day is two minutes). The plant's revenue, $25,000 a second at full electric output, goes to its owner, and stops when it trips. The chip next to your cash says which you are on.
- **Critical Mass** (`store.js`): the big store north of the Half-Life Mart, glass front to the highway. Press E at the sales desk, a mannequin, a car or a display to open the catalogue. *Outfitters*: the Keynote jacket kit (black leather, $250,000), the Lab coat ($120,000), the Boardroom suit ($600,000) and the Gold rush kit ($5,000,000) recolour the figure and come off the hard hat; press V to see yourself. *Motors*: the Sodium Roadster ($900,000, 95 km/h), the Neutron Coupe ($2.4M, 110 km/h) and the Criticality GT ($8M, 135 km/h) park outside the door when bought and remember where you left them; "Call it" brings a car back to the lot, or to the carport once you own the estate. *Realty*: **The Ridge**, $40,000,000, a walled estate on the rise behind town: a gate and a front door that only open for the deed holder (the gate slides open on its own when the deed holder drives up), a podium with a grand stair, a glass pavilion with a great room, a pool court, a bedroom wing, a roof terrace with sunbeds, a hot tub and a fire bowl, and a carport. Press E at a sunbed to lie down: the view goes to first person, the sun drops to golden hour, and you can look around from the bed; any move key or E gets you up. *The plant*: the **reactor rights**, $100,000,000, the deed to the microreactor and its revenue; you get the owner's kit with the gold hat, the banner, and the title in the HUD. Everything bought survives a reload, cars save where you leave them, and the map and minimap show every car and the aircraft. Leaving walk mode remembers your spot; the next Walk drops you back there.
- **Keypad Reveal**: every keypad has a Reveal button at the bottom that types the code in for players who are stuck.
- **Live gauges**: six canvas panels in the world (net electric, dry cooler, sodium loop, hall load, battery, plant status) redraw from the plant model once a second when you are within 60 m.
- **Workers you can talk to**: press E on a worker for a line about their job. They stop and face you. **L** toggles the headlamp.
- **Views**: Reactor, Core section, Top-down, Power train, Data center, Whole site, Reactor park, Intro tour.
- **Weather**: calm evening, breezy, or a thunderstorm. Wind moves the leaves, grass, clouds, smoke, and turbines together. The storm darkens the sky, wets the ground, adds rain, and flashes lightning with thunder a moment later.
- **Sound**: a synthesized soundscape with positional sources. Off by default; the Sound button turns it on. Indoors, the outdoor sources duck.
- **A control room you can run**: stand at a console in walk mode and press E. The physics panel opens, and the video wall shows the result. The red button on the centre desk trips the reactor.
- **Life**: workers walk routes between the buildings, a guard keeps the gate, two operators sit at the consoles, birds circle the pond, moths orbit the lamps, and traffic runs on the highway.
- **Light**: fixture cones and dust motes indoors in walk mode, heat haze over the generator stacks, the cooler, and the decay-heat stack, and lightning in a storm.
- **Safe rendering** (Layers menu, or `?safe=1`): caps quality at Medium, drops MSAA and ambient occlusion, and persists. For machines that show black patches or lose the WebGL context.
- **Layers**: building, silo, vessels, sodium, data hall roof, solid walls, quality.
- Animations: sodium flow (hot and cold), electricity flow from generator to servers, rotating control drums, fuel glow, turbine coupling, cooler fans, server LEDs.
- Keys: `/` search · `L` labels · `T` tour · `R` reset · `F` fullscreen · `?` help · `Esc` close.

## Rendering

- Every surface uses a procedurally generated PBR set (albedo, normal, roughness) from `textures.js`, so there are no texture downloads.
- Image-based lighting comes from the sky itself: a brighter copy of the sky dome plus a sun disc is baked into an environment map at start-up.
- Low sun to the east-north-east, warm key light with three-cascade shadow maps (CSM), cool fill and sky light, ground-truth ambient occlusion (GTAO), and bloom.
- Image stage: AgX tone mapping, a film-style grade (lifted blacks, warm shadows, cool highlights, vignette, fine grain), sun shafts when the sun is on screen, soft shadows, and SMAA anti-aliasing at every quality level. MSAA is added at Medium and above. The sun-shaft, bloom, and grade passes scrub NaN and infinite pixels, so one bad pixel cannot spread through the bloom blur into a black box.
- Night sky: a moon with a soft glow, point stars, and a faint Milky Way band. All of them fade near the horizon, toward the sun, and under storm cloud.
- Lamp halos on every fixture head, wall pack, and highway light. They swell in storm air and fade when you stand under them.
- Surfaces: a tileable detail normal blended in near the camera on concrete, paint, panel, galvanized, and asphalt, and edge wear that finds bevels from the curvature of the normal and shows bare metal through the paint.
- Small motion: a flag on the control building and a windsock at the gate, both driven by the shared wind value, vapour off the roof coolers and the dry cooler fans, a sweeping camera on the gatehouse, and a radar bar turning on the control building mast.
- Labels: each label pill sits above its anchor on a hairline leader with an anchor dot, in the style of a technical drawing. The selected part gets a turning dashed ring.
- Beveled edges on boxes and cylinders, hatched caps on the cutaway, grime at wall bases, oil stains, rust streaks, grass tufts and leaf cards that sway in the wind, pond ripples.
- Flags for slower machines: `?q=low` (half resolution), `?detail=low`, `?shadows=0`, `?csm=0` (single shadow map), `?ao=0`, `?rays=0`, `?grade=0`, `?smaa=0`.
- Draw-call budget: the hidden places merge their static pieces per material and per place (`solid()` / `flush()` in `secrets.js`), borrow two of the plant's walk lights instead of adding lights, and small pieces you can pick up cast no shadow. Across the whole scene, any mesh under 0.3 m casts no shadow and skips the ambient-occlusion pass; that alone removes about 500 draw calls per frame in walk mode. `?skip=mine,mill,enr,port,bunker,dc,micro` leaves the hidden places out for diagnosis.

## The world

**Reactor plant.** Shield silo with rebar visible on the cut faces, guard and reactor vessels, sodium pool, core with 61 wire-wrapped assemblies and one cut-open pin that shows pellets, reflector with 12 control drums, shutdown rods, EM pumps, IHX units, redan and upper internals, head with drives and bolted flange, RVACS ducts and stack, pipe rack, power conversion skid, dry cooler, bridge crane, stair tower, roof HVAC.

**Grid connection.** Switchyard transformer and switchgear, 69 kV line on steel monopoles with sagging conductors, campus substation with two step-down transformers and a switch house.

**Site.** Control and operations building (hollow, with a two-storey control room, console desks, and a video wall driven by the physics model),  used-fuel cask pad, fire-water tank and pump house, maintenance warehouse (pallet racking, workbench, forklift), gatehouse with barrier and entrance sign, perimeter fence, roads, an airfield with a lit runway, hangar, and windsock, parking with EV chargers, a pond, light poles, and three species of trees (live oak, ashe juniper, mesquite) built from leaf-card canopies with baked shading, branched trunks, and wind. A woodland fills the land beyond the fence. A grid-tie line on lattice towers runs to the horizon. A car drives the site road, a person walks the sidewalk, and the stack beacon blinks.

**Demonstration park.** Through the gate and across the access road, a fenced park holds three sister plants with their own labeled parts, specs, and guide entries. The **heat-pipe reactor** sits in an open transport canister under a canopy: a monolith core, 127 sodium heat pipes, control drums, a heat-pipe heat exchanger, and an open-air Brayton skid. The **gas-cooled reactor** building holds a helium pressure vessel with its circulator, a helium-to-salt heat exchanger, and a TRISO particle cut open in a display case; outside are two molten-salt storage tanks and a steam turbine under a canopy. The **molten-salt reactor** cell has thick concrete walls, a vessel opened to show the graphite core and glowing fuel salt, a fuel pump, a primary heat exchanger, the freeze plug and finned drain tank, an off-gas cabinet, and a steam plant next door. `#view-park` opens the park; `#hp_core`, `#ht_fuel`, `#ms_drain` and the rest deep-link to parts.

**Beyond the fence.** A two-lane access road runs from the gate to a four-lane highway with lit medians and moving traffic. Across the highway: an industrial park with four warehouses, dock doors, parked trailers, roof units, and two glass office towers. To the north-east, a town of lit buildings at the foot of the hills with a water tower and radio masts. To the west, crop fields with fence lines and a farmstead with a barn, silos, and a water tower. On the north-west ridge, six wind turbines turn. Every one of these is instanced or merged: the whole outskirts adds about twenty draw calls and casts no shadows.

**Data center campus.** 48 × 22 m data hall with a ghosted roof, three server halls split by glazed partition walls with sliding containment doors at each cold aisle, 312 racks in hot-aisle pairs with live LED fronts, overhead busway, UPS and electrical room, battery storage containers, backup generators with a fuel tank, six rooftop dry coolers with spinning fans, office annex, loading dock, parking, light poles, trees, perimeter fence, and the module delivery truck.

## Hosting

The site deploys from this repo with GitHub Actions on every push to `main`. Pages is set to **Source: GitHub Actions**.

## Embed in GoDaddy Website Builder

1. Edit the page on microreactors.org. Add a section and choose **HTML**.
2. Paste the contents of `godaddy-embed.html` into the Custom Code field.
3. Set the section **height to 700 px** or more. GoDaddy fixes the iframe height.
4. Preview, then publish.

The fullscreen button works inside GoDaddy if the HTML section allows it. If GoDaddy blocks it, the button opens the model in a new tab.

## Fonts

The stylesheet asks for **Aspekta** (300–600) from `fonts/Aspekta-300.woff2` … `Aspekta-600.woff2`. Those files are not in the repo. Add the four woff2 files from the Aalo theme to a `fonts/` folder and the type switches over. Until then the page uses Inter from Google Fonts.

## Search engines and AI assistants

The site is one interactive page plus a set of static pages that search engines and AI assistants can read without JavaScript. All of them come from the same `parts.js`, so the copy never drifts.

- `/guide/` is the plain-language overview: what a microreactor is, how this plant works, how it stays safe, how it powers the data center, the 60-second tour as text, and a 13-question FAQ with `FAQPage` structured data.
- `/guide/<system>/` is one page per system (reactor core, sodium primary system, safety and shielding, power conversion, site and buildings, grid connection, data center, and the three park reactors). Each part is an H2 with its description, a spec table, and an "Open in 3D" link into the model.
- `/guide/reactor-types/` compares the four designs side by side.
- `llms.txt` lists the pages with one-line summaries, and `llms-full.txt` holds every page as plain text, for AI assistants that read those files.
- `robots.txt` allows the common search and AI crawlers by name. `sitemap.xml` lists every page with dates.
- Every page has a canonical URL, Open Graph and Twitter cards, `TechArticle` and `BreadcrumbList` JSON-LD, and the guide pages add `DefinedTermSet` for their parts. `index.html` keeps the full guide as static HTML inside the drawer and a `noscript` pointer to the pages.

After you edit `parts.js` or the written content in `tools/content.mjs`, regenerate everything:

```
node tools/build-guide.mjs    # the in-app guide drawer and the JSON-LD in index.html
node tools/build-pages.mjs    # /guide/ pages, llms.txt, llms-full.txt, sitemap.xml
```

Two steps only the site owner can do: add `https://microreactors.org/` as a property in Google Search Console and Bing Webmaster Tools, verify it with the DNS or HTML method, and submit `sitemap.xml`. Both tools then report which pages are indexed and which queries bring people in.

The site serves at the apex domain through GitHub Pages (Actions deploy, custom domain set in the repo's Pages settings). Canonicals, the sitemap, and the structured data all use `https://microreactors.org/`.

## Edit the content

- **Part names, descriptions, specs, keywords:** `parts.js`.
- **Tour order:** the `TOUR` array at the bottom of `parts.js`.
- **Colors and type:** the `:root` tokens at the top of `styles.css`.
- **Camera home view and presets:** `HOME_POS`, `HOME_TGT`, and `VIEWS` in `app.js`.
- **Walk spawn point:** `WALK_SPAWN` in `app.js`. Colliders are registered with `addBox`, `addCyl`, `addSurf`, `addRamp` from `walk.js`; walls with openings come from `wallSeg`.
- **Stamp text (top left):** `#stamp` in `index.html`.

Commit to `main`. GitHub Pages redeploys in about a minute. The GoDaddy embed does not change.

## Technical notes

- Three.js r170 via import map from jsDelivr. All geometry is procedural; all textures are generated in code.
- Desktop: MSAA 4×, PCF shadows, image-based lighting, bloom, pixel ratio up to 1.5. Mobile: direct render, lower pixel ratio, lighter geometry.
- URL flags: `?q=low` forces low quality, `?detail=low` uses the lighter geometry set, `?shadows=0` disables shadows, `?test=1` disables the render loop for screenshot tooling.
- The design is representative. Values are typical of a 10 MWe class pool-type sodium-cooled design and of a ~8 MW data center. They do not describe a specific product.

## Browser support

Current Chrome, Edge, Safari, and Firefox on desktop and mobile. WebGL 2 is required. The page shows a plain message if the 3D engine cannot load.
