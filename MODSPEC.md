# MODSPEC • AutoIQ development report

Private branch modspec-prototype, based on 6fc837a. No main merge, production deployment, paid activation or changes to MechanicHQ. In branch preview, choose MODSPEC from navigation or open a vehicle and choose Open 3D workshop. Choose Assets for the alternate chassis. Select a wheel or use Both / Front / Rear, edit paint and stance, then use Builds to name and save a snapshot. Saving always creates a new version. Compare temporarily displays the original generic chassis. Editing exits comparison. PNG exports the viewport. Parts exports JSON, which can contain notes and garage identifiers. Review before sharing.

## Audit and design

AutoIQ uses React 18, Vite, the Base44 SDK, React Query, Tailwind and a page registry. Before development the six entity schemas covered Vehicle, Part, AffiliateClick, ChatMessage, DiagnosticCode and MaintenanceLog. No GLB inventory or custom backend functions were found in the original source tree. The original Garage requested all accessible vehicles and the Vehicle file had no explicit row rules. The two scanned records both carried creator IDs. The branch scopes vehicle access to the creating account. Confirm that shared or imported records should follow this policy before merging. No records were migrated. The existing VIN input uses AI inference. Treat it as unverified. The existing three Part records had no purchase URLs. No mechanical compatibility or shopping claims are made.

## Files and boundaries

- src/pages.config.js, src/Layout.jsx and src/pages/VehicleDetail.jsx register the lazy route and entry links. Existing screens remain available.
- src/pages/Modspec.jsx and src/modspec/style.css contain the responsive workshop, account-aware data access, history, build snapshots, notes, catalog association, budget, manual costs and per-part purchase/installation labels. No writeback to real vehicles. Users can duplicate or rename by saving another snapshot.
- src/modspec/model.js holds versioned state, input bounds and dimensional calculations. Rolling diameter in mm equals rim inches × 25.4 plus twice section width × aspect percent / 100. Outer rim change uses nominal width / 2 minus offset plus spacer. Speed at indicated 60 mph scales by new / original diameter. No loaded radius, lip thickness, sensor calibration, tire stretch or suspension engineering is modeled.
- src/modspec/vehicle.js generates independent generic coupe and pickup bodies with four mount groups and three distinct development wheels. Coordinates are meters, +X forward, +Y up, +Z toward the visible side. Front and rear settings are independent. Height moves the sprung body, offset and spacer move wheels laterally. Camber rotates wheels about their centers. Extreme changes can clip. Axle dimensions and arches are illustrative.
- src/modspec/studio.js uses the existing Three.js dependency directly. On-demand WebGL rendering, RoomEnvironment reflections, shadows, orbit, zoom, pan, presets, raycast selection, resolution controls, screenshot and disposal. The studio uses procedural lighting. There is no external HDRI dependency.
- base44/entities/Vehicle.jsonc and ModBuild.jsonc enforce creator scope. ModBuild stores a structured versioned JSON snapshot as configuration. ModAsset.jsonc permits admin creation, updates and deletion and signed-in user reads of listed assets. Admin listing only affects the branch catalog. Treat the listing action as a distribution decision.
- package.json and package-lock.json add matching Three development declarations. tests/modspec.test.mjs runs with node --test tests/modspec.test.mjs.

## Admin import contract

Use static self-contained GLB 2.0 files up to 20 MiB with embedded PNG or JPEG textures only. Wheel faces point toward +Z. The XY span scales to rim diameter. Full rims can use an empty modspec_wheel_center at the axle center on the rim midplane. Untagged models retain face-only positioning. Body shells face +X and exclude wheels. Configure height in meters and yaw in degrees before previewing. A body and separate front and rear wheel designs can coexist. New drafts use private file storage. Confirm rights before any listing. Asset geometry alone cannot establish fitment.

## Verification

The final branch passed npm run build and seven Node tests. Tests cover creator and admin rule shapes, rim and speed math, spoke geometry, independent axle transforms on both chassis, material color, saved reconstruction, malformed inputs, GLB mounting and external reference rejection. Baseline lint has 19 unused imports. Baseline type checking has 254 errors, including shared UI typings and AI results. The branch retained those counts and the sorted TypeScript diagnostics matched after excluding locations.

Local Chromium with software WebGL used the workshop source and a mock SDK. Desktop and 390 × 844 touch emulation exercised tap selection, orbit, zoom, rear wheel selection, paint, undo/redo, stock toggle, save and reload, pickup, camber, PNG download, hidden upload UI for non-admins, bad upload rejection and a generated torus GLB draft round trip. The test fixture is not a catalog item. These tests do not establish Base44 enforcement. No real customer or staff data was written.

## Release gates and next work

1. Exercise isolated test accounts in Base44. Confirm owner isolation for Vehicle and ModBuild, denied cross-user updates, admin-only uploads, draft invisibility, listing and unlisting, and storage limits. Recheck earlier Garage and VehicleDetail flows and service history. Review other legacy entity permissions separately.
2. Test physical iOS/Android devices, long sessions, GPU pressure, selection after camera rotation, multi-touch, context restoration and high-detail models. Undo after switching external assets may require reopening the saved snapshot. Builds, assets and parts load in pages.
3. Obtain licensed, separate meshes for the 2011 Camaro 2SS and 2020 Silverado 2500HD, including generation, trim and cab/bed metadata. Require commercial display, modification and redistribution rights, including textures and branding. Verify body dimensions and hub centers before exact previews. No exact models are included.
4. Add server-side file inspection, storage quotas, protected object storage, deployment review, per-mesh anchors, model revisions, material mapping, compressed textures and LOD. Avoid trusting client validation alone. The current admin controls are for trusted administrators.
5. Add authoritative VIN and fitment sources, licensed part feeds, provenance, price freshness and retailer URL verification before enabling checkout links. Manual status and budget entries are personal planning records. Never infer bolt pattern, load rating, brake clearance or safe fitment from appearance.
6. Candidate multi-view research only: https://docs.meshy.ai/en/api/v2/multi-image-to-3d and https://docs.tripo3d.ai/model-generation/multiview-to-model-p1-20260311.html . No requests sent. Require explicit provider selection, rights review, consent, geometry checks and scale calibration before connecting. Photo reconstruction, exact twins, external sharing, automatic installation sync and MechanicHQ authorization are future work.


### 2026-12-15 ET — Garage gesture selection (4b05af6)
Keep OrbitControls in charge of capture. Reject cancelled, multi-pointer and out-and-back drags beyond six CSS pixels. All 14 Node tests passed including four new gesture regressions. Production build passed with stale browser data warnings. Next verify pinch, orbit and fresh taps on iOS Safari and Android Chrome with actual WebGL. Licensed exact meshes remain outstanding.

### 2026-12-15 ET — Camera continuity
Resize now scales distance about the current target within OrbitControls limits. Quality changes redraw without preset resets. All 16 Node tests passed including two Three.js camera regressions. Vite build passed with stale browser data warnings. Pending device checks include rotating while zoomed near distance limits and switching graphics quality after panning.

### 2026-12-16 ET — Horizontal wheel anchors
Body GLBs can include empty nodes modspec_front_a, modspec_front_b, modspec_rear_a, modspec_rear_b at reference wheel centers (30 mm offset, zero spacer). After normalization and yaw, +X is forward and Z spans the axle. Both pairs must align within 1 cm and pass track and wheelbase checks or both use generic placement. Tire radius determines wheel height. These visual anchors do not verify fitment or exact identity.
18 Node tests passed including synthetic Three.js transforms, axle spacing and fallback. Production build passed with stale browser data warnings. Next validate vertical alignment and imported GLB markers on licensed models when available.

### 2026-12-16 ET — Imported panel finishes
Name paintable standard or physical body materials modspec_paint to opt into build color and roughness on load and live edits. Texture maps remain active and can tint the result. Untagged materials retain authored values. 20 Node tests passed including cloned multi-material isolation and eligibility. Vite production build passed with stale browser data warnings. Pending visual checks with textured GLBs and browser save/reopen.

### 2026-12-16 ET — Imported wheel finishes
Tag standard or physical rim materials modspec_rim for per-axle color using existing build fields. Keep roughness, maps and other materials intact. 22 Node tests passed including four wheel clones from one source and untagged eligibility. Vite production build passed with stale browser data warnings. Pending browser validation with textured wheels and mixed axle selections.

### 2026-12-16 ET — Snapshot revision checks
New snapshots store asset ID, slot and declared revision. Reopen checks current records and decoded cache before applying. Legacy builds cannot detect historical changes. Same-revision file replacement remains undetectable. Next validate authenticated browser round trips and consider content hashes. All 25 Node tests passed with simulated reads. Vite build passed with stale browser data warnings.

### 2026-12-16 ET — File fingerprints
New snapshots pin SHA-256 of GLB bytes. Reopen rereads each unique asset even on cache hits and checks the bytes before decoding or using cached geometry. Older snapshots lack historical hashes. Additional bandwidth is required. All 27 Node tests passed including a known digest, changed bytes and legacy snapshots. Production build passed with stale browser data warnings. Pending authenticated browser checks for private downloads, secure-context Web Crypto and mobile latency.

### 2026-12-16 ET — Stalled private downloads
45 seconds of inactivity ends a pending read. Signing replies arriving after timeout cannot initiate fetch. Each chunk resets the deadline. Retry stays manual to avoid duplicate requests. All 29 Node tests passed including simulated late signing, stream abort and lock release. Vite build passed with stale browser data warnings. Still verify on throttled mobile networks with authenticated storage.

### 2026-12-16 ET — Body identity comparison
GLB authors can set extras.modspecVehicle on the active scene with year, make, model and trim. Compare against the selected Garage record only. Conflicts override missing labels. No geometry or fitment certification. All 31 Node tests passed including actual Three.js decoding of a synthetic triangle GLB. Vite build passed with stale browser data warnings. Next verify UI on small screens and assess generation, cab and bed data when available.

### 2026-12-16 ET — Vertical hub alignment
Set active GLB scene extras.modspecHubHeights to true only for measured four-marker bodies. Solve pitch and vertical translation using tire radii and axle lifts, retaining manual raise as additional clearance. Legacy and inconsistent vertical pairs retain horizontal placement. Visual geometry only. All 33 Node tests passed including synthetic uneven heights, manual raise and invalid pair fallback. Production build passed with stale browser data warnings. Next verify with licensed body GLBs and physical reference dimensions.

### 2026-12-16 ET — Orientation-aware body scaling
Measure body vertices at configured yaw and convert the center back to local space before caching. Sideways imports now normalize against the intended chassis length. This remains a generic length target, not verified dimensions. All 39 Node tests passed including offset synthetic GLB decode and assembly at five yaw settings and invalid rotation rejection. Vite production build passed with stale browser data warnings. Pending licensed body and mobile performance checks for vertex measurement.

### 2026-12-16 ET — Reuse geometry for stance changes
Lift, camber, spacer and offset edits update transforms on the existing assembly. Other axle changes still rebuild. All 42 Node tests passed, including 100 updates per generic chassis with stable geometry IDs and final transforms matching fresh assemblies. Production build passed with stale browser data warnings. Next profile browser frame times, selection highlight allocations and imported bodies on mobile.

### 2026-12-16 ET — Two-sided axle selection
Both outward wheel faces now share reusable selection geometry outside the vehicle raycast tree. Markers track tire and rim width, radius, camber and stance. All 43 Node tests passed including 100 alternating axle updates and shared resource disposal. Production build passed with stale browser data warnings. Pending visual orbit checks on mobile browsers with imported wheels.

### 2026-12-16 ET — Bound garage drawing buffers
Use one physical resize per changed buffer size. CSS retains stage coverage. Respect WebGL dimension limits and cap pixel count at 1920 × 1080 times quality squared, up to 8.29 MP. PNG exports inherit this cap. All 46 Node tests passed including mock portrait, 8K and hardware limits. Production build passed with stale browser data warnings. Pending physical WebGL memory, touch targeting and PNG checks on mobile.

### 2026-12-16 ET — Clean garage PNG capture
Hide axle markers only during capture and restore before asynchronous encoding completes. Disable custom exports while selected files are unavailable and disable all exports during graphics loss. Use PNG blobs and revoke download URLs. All 49 Node tests passed including simulated lost context, encoder failure and overlay restoration. Vite build passed with stale browser data warnings. Pending real browser PNG pixel checks and iOS download behavior.

### 2026-12-16 ET — Preview history isolation
Each local GLB gets a unique ID and keeps its file and metadata with the preview. Private upload remaps only that ID across current, undo and redo states. Local IDs cannot enter snapshots. Undo before changing preview settings. All 51 Node tests passed including ID remapping and snapshot guards. Production build passed with stale browser data warnings. Pending authenticated browser undo/upload sequence and memory profiling for retained draft files.

### 2026-12-16 ET — Discard unreachable local previews
After a committed update and outside busy operations, drop local files absent from current, undo and redo builds. Retain stored assets. Dispose geometry, materials, textures and closable bitmaps only when unshared. All 53 Node tests passed including history retention and disposal counts. Production build passed with stale browser data warnings. Next profile browser memory over long preview sessions and check late downloads during navigation.

### 2026-12-16 ET — Cancel model reads on exit
Garage teardown cancels current private downloads, blocks late signed URLs and releases models decoded after exit. In-flight SDK signing and parsing may still finish. Private uploads remain independent. All 56 Node tests passed including simulated navigation during signing, active fetch cancellation and late geometry disposal. Production build passed with stale browser data warnings. Pending live navigation and memory profiling on mobile networks.

### 2026-12-16 ET — Older snapshots and assets
Load 50 entries at a time with one lookahead record. Asset lists request metadata only. Preserve rows on retry and ignore superseded responses. All 59 Node tests passed including simulated 123-record retrieval, page boundaries, overlap and stale responses. Vite production build passed with stale browser data warnings. Pending authenticated multi-page browser verification and parts catalog pagination.

### 2026-12-16 ET — Private garage hands-on readiness verified
Chrome private branch /Modspec rendered generic coupe, Eco orbit from front to rear, orange to blue #095ab5. Created one unlinked MODSPEC QA • Blue coupe • Dec 16 snapshot in preview using production data. Refreshed to orange Project 01, reopened snapshot and confirmed name and blue. No existing records edited. User readiness notice issued once. Subsequent save confirmation improvement separates failed refresh from failed creation. 60 Node tests and Vite build passed with stale browser data warnings. Pending browser retest of refresh failure, mobile performance, licensed models and fitment.

### 2026-12-16 ET — Snapshot validation
Reject malformed parts, nonnumeric costs, local preview references and invalid settings before model loading or state replacement. Restore missing optional fields from chassis defaults to avoid carrying over the previous build. No stored data rewritten. All 63 Node tests and production build passed with stale browser data warnings. Pending authenticated browser regression for older snapshots.

### 2026-12-16 ET — Catalog paging and exact record references
Parts and wheel reference selectors support additional 50-row pages. Filter applies to loaded pages. Fetch off-page links by ID and warn if unavailable without substituting another part. Catalog links are planning references only. All 66 Node tests and Vite build passed with stale browser data warnings. Pending live multi-page account checks and independent fitment evidence.

### 2026-12-16 ET — Protect edits during asynchronous loads
Capture the build revision before model, catalog and snapshot reads. Keep newer edits and require a fresh selection on conflict. Distinguish changes made after a save started. All 68 Node tests passed including delayed restoration and retry. Production build passed with stale browser data warnings. Pending slow-network browser verification of overlapping edits.

### 2026-12-16 ET — Body placement checks
Pin normalized yaw and raise for new body snapshots. Compare before download and after cache lookup. Older snapshots lack historical placement but still check the current record against the decoded model. All 71 Node tests passed including equivalent angles, changed height and legacy cache mismatch. Production build passed with stale browser data warnings. Pending live browser checks with calibrated GLBs.

### 2026-12-16 ET — Full rim center placement
Resolve the center marker in the transformed scene before scaling. Reject markers outside rim bounds. All 74 Node tests passed including synthetic GLB decoding with four transformed wheel origins, legacy offset and invalid marker cases. Vite production build passed with stale browser data warnings. Pending licensed full-rim visual and dimensional checks.

### 2026-12-16 ET — Graphics recovery
Capture orbit and target before rebuilding the studio. Restore relative zoom for the new aspect ratio only on the same chassis. Retain selected graphics quality in the garage session and expose the active setting. All 75 Node tests and production build passed with stale browser data warnings. Camera math tested with Three.js. Pending real WebGL loss and restoration in mobile browsers.
