import { editTracker } from "../modspec/edits.js";
import { linkedParts } from "../modspec/catalog.js";
import { createPager } from "../modspec/pages.js";
import { acceptDecoded, prunePreviews, releaseAssets } from "../modspec/cache.js";
import { isPreview, previewId, promote } from "../modspec/preview.js";
import { bodyStatus } from "../modspec/identity.js";
import { snapshot, restoreAssets, modelDigest, saveSnapshot } from "../modspec/snapshot.js";
import { canPaint, canTintRim } from "../modspec/finish.js";
import React, { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { stock, fields, restore, radius, mph, poke, assetIds, attachAsset, MAX_GLB_BYTES } from "../modspec/model.js";
import "../modspec/style.css";
import { readAsset, uploadAsset } from "../modspec/storage.js";

export default function Modspec() {
  const [search, searchParts] = useState("");
  const [user, U] = useState(null),
    [cars, C] = useState([]),
    [{ items: parts, more: moreParts }, P] = useState({items:[], more:false}),
    [{ items: saves, more: moreSaves }, S] = useState({items:[], more:false}),
    [{ items: assets, more: moreAssets }, A] = useState({items:[], more:false}),
    [loaded, M] = useState({});
  const [v, V] = useState(() => stock()),
    [tab, T] = useState("Wheels"),
    [side, F] = useState("front"),
    [both, B] = useState(true),
    [name, N] = useState("Project 01"),
    [compare, K] = useState(false),
    [msg, E] = useState("Loading studio…"),
    [error, H] = useState(""),
    [ready, R] = useState(false),
    [busy, J] = useState(false),
    [refresh, Q] = useState(0);
  const [meta, D] = useState({
      part_id: "",
      name: "",
      license: "",
      revision: "1",
      slot: "wheel",
      raise: 0,
      yaw: 0,
      published: false,
    });
  const [edits] = useState(editTracker);
  const [qualityIndex, setQualityIndex] = useState(1);
  const savedView = useRef(null);
  const past = useRef([]),
    future = useRef([]),
    host = useRef(null),
    engine = useRef(null),
    root = useRef(null),
    lifetime = useRef(null),
    cache = useRef({});
  const db = base44.entities,
    a = v[side],
    initial = stock(v.kind),
    ref = initial[side];
  const admin = user?.role === "admin";
  const [pageParts] = useState(() => createPager(50, P));
  const partList = (append = false) => pageParts(
    (limit, skip) => db.Part.list("-created_date", limit, skip,
      ["id", "brand", "name", "part_number"]), append
  );
  const [pageSaves] = useState(() => createPager(50, S));
  const [pageAssets] = useState(() => createPager(50, A));
  const saveList = (append = false) => pageSaves(
    (limit, skip) => db.ModBuild.list("-created_date", limit, skip), append
  );
  const assetList = (append = false) => pageAssets(
    (limit, skip) => db.ModAsset.list("-created_date", limit, skip, [
      "id", "name", "revision", "slot", "published", "part_id",
    ]), append
  );
  useEffect(() => {
    base44.auth
      .me()
      .then(async (u) => {
        U(u);
        const results = await Promise.allSettled([
          saveList(),
          assetList(),
          db.Vehicle.filter({ created_by_id: u.id }, "-created_date", 100, 0, [
            "id",
            "year",
            "make",
            "model",
            "trim",
          ]).then((rows) => {
            C(rows);
            const id = new URLSearchParams(window.location.search).get(
              "vehicle",
            );
            if (id && rows.some((row) => row.id === id)) {
              edits.changed();
              V((current) => ({ ...current, vehicle: id }));
              T("Builds");
            }
          }),
          partList(),
        ]);
        if (results.some((r) => r.status === "rejected"))
          H("Some garage, build or catalog records could not load.");
      })
      .catch(() => H("Sign in to AutoIQ to save and access your garage."));
  }, []);
  useEffect(() => {
    R(false);
    let alive = true,
      api;
    import("../modspec/studio.js")
      .then(({ studio }) => {
        if (!alive) return;
        api = studio(host.current, (slot) => {
          if (slot === "paint") T("Paint");
          else {
            T("Wheels");
            F(slot);
            B(false);
          }
        }, [0.75, 1.45, 2][qualityIndex]);
        engine.current = api;
        api.update(v, loaded, null);
        api.recover(savedView.current);
        savedView.current = null;
        const canvas = host.current.firstChild;
        canvas.onwebglcontextlost = (e) => {
          e.preventDefault();
          if (!alive) return;
          savedView.current = api.capture();
          R(false);
          H("Graphics interrupted. Retry the studio.");
        };
        canvas.onwebglcontextrestored = () => {
          if (!alive) return;
          H(message => message.startsWith("Graphics interrupted") ? "" : message);
          Q(n => n + 1);
        };
        R(true);
        E("");
      })
      .catch(() =>
        H("WebGL 2 is unavailable. Enable graphics acceleration or retry."),
      );
    return () => {
      alive = false;
      api?.dispose();
      engine.current = null;
    };
  }, [refresh]);
  useEffect(() => {
    engine.current?.update(
      compare ? stock(v.kind) : v,
      compare ? {} : loaded,
      !compare && tab === "Wheels" && !both ? side : null,
    );
  }, [v, compare, loaded, side, both, tab, ready]);
  useEffect(() => {
    if (busy || loaded !== cache.current) return;
    const next = prunePreviews(loaded, v, past.current, future.current);
    if (next !== loaded) {
      cache.current = next;
      M(next);
    }
  }, [v, loaded, busy]);
  useEffect(() => {
    const owner = new AbortController();
    lifetime.current = owner.signal;
    return () => {
      owner.abort();
      releaseAssets(Object.values(cache.current));
      cache.current = {};
    };
  }, []);
  // Undo/redo and saved versions may reference assets not currently visible.
  useEffect(() => {
    if (!user) return;
    let active = true;
    Promise.all(assetIds(v).filter(id => !isPreview(id) && !cache.current[id])
      .map(id => fetchAsset(id))).catch(e => {
        if (active) H(e.message || "Unable to load build assets");
      });
    return () => { active = false; };
  }, [v.bodyAsset, v.front.asset, v.rear.asset, user]);
  function storeAsset(item) {
    cache.current = { ...cache.current, [item.id]: item };
    M(cache.current);
    return item;
  }
  function change(diff) {
    edits.changed();
    past.current = [...past.current.slice(-49), v];
    future.current = [];
    V({ ...v, ...diff });
    K(false);
    E("");
  }
  function step(from, to) {
    if (from.current.length) {
      edits.changed();
      to.current.push(v);
      const next = from.current.pop();
      const restored = cache.current[assetIds(next).find(isPreview)]?.draft;
      if (restored) D(restored.meta);
      V(next);
      K(false);
    }
  }
  function adjust(diff) {
    change(
      Object.fromEntries(
        (both ? ["front", "rear"] : [side]).map((k) => [
          k,
          { ...v[k], ...diff },
        ]),
      ),
    );
  }
  async function run(task) {
    if (busy) return;
    J(true);
    H("");
    try {
      await task();
    } catch (e) {
      H(e.message || "Action failed");
    } finally {
      J(false);
    }
  }
  async function save() {
    if (!user || !name.trim()) throw Error("Name the build first");
    const started = edits.capture();
    const confirmation = await saveSnapshot(db.ModBuild, {
      name: name.trim(),
      configuration: snapshot(v, loaded),
    }, saveList);
    E(started.current() ? confirmation : confirmation + " Later edits are unsaved.");
  }
  async function load(b) {
    const started = edits.capture();
    const next = restore(b.configuration);
    await restoreAssets(next, id => db.ModAsset.get(id), fetchAsset);
    started.check();
    change(next);
    N(b.name);
  }
  async function fetchAsset(id, fresh, expected) {
    const signal = lifetime.current;
    if (signal.aborted) throw signal.reason;
    if (!fresh && cache.current[id]) return cache.current[id];
    const row = fresh ?? await db.ModAsset.get(id);
    if (!row || (!admin && !row.published)) throw Error("Asset unavailable");
    const bytes = await readAsset(base44.integrations.Core, row, undefined, signal);
    const sha256 = await modelDigest(bytes, expected, cache.current[id]);
    if (cache.current[id]) return cache.current[id];
    const { decode } = await import("../modspec/studio.js");
    if (signal.aborted) throw signal.reason;
    return storeAsset(acceptDecoded(await decode(bytes, { ...row, sha256 }), signal));
  }
  async function attach(item, started) {
    started.check();
    const { products, unavailable } = await linkedParts(
      v.products, parts, item.part_id, id => db.Part.get(id)
    );
    if (lifetime.current.aborted) return;
    started.check();
    change({ products, ...attachAsset(v, item, side, both) });
    if (unavailable) E("Model loaded. Linked part unavailable and omitted from the parts list.");
  }
  async function preview(file) {
    const started = edits.capture();
    const signal = lifetime.current;
    if (
      !file ||
      !file.name.toLowerCase().endsWith(".glb") ||
      file.size > MAX_GLB_BYTES
    )
      throw Error("Choose a GLB up to 20 MiB");
    const bytes = await file.arrayBuffer();
    const { decode } = await import("../modspec/studio.js");
    if (assetIds(v).some(isPreview)) throw Error("Save the active draft or replace its slot before previewing another file");
    const sha256 = await modelDigest(bytes);
    if (signal.aborted) throw signal.reason;
    const obj = acceptDecoded(await decode(bytes, { ...meta, id: previewId(), sha256 }), signal);
    D(meta);
    obj.draft = { id: obj.id, meta: { ...meta }, file };
    storeAsset(obj);
    await attach(obj, started);
  }
  const car = cars.find((c) => c.id === v.vehicle);
  const selectedBody = loaded[v.bodyAsset];
  const bodyNote = selectedBody?.slot === "body" ? bodyStatus(car, selectedBody.bodyLabels) : "";
  const estimate = v.products.reduce((sum, p) => sum + (p.cost || 0), 0);
  function reviseProduct(id, patch) {
    change({
      products: v.products.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    });
  }
  const selectedIds = assetIds(v);
  const draft = loaded[selectedIds.find(isPreview)]?.draft;
  const custom = selectedIds.length > 0;
  const missing = selectedIds.some(id => !loaded[id]);
  const unsavable = missing || selectedIds.some(isPreview);
  const sections = ["Wheels", "Stance", "Paint", "Parts", "Builds", "Assets"];
  function range(label, key, value, min, max, step, unit, fn) {
    return (
      <label key={key}>
        {label}
        <strong>
          {value} {unit}
        </strong>
        <input
          type="range"
          aria-label={label}
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => fn({ [key]: +e.target.value })}
        />
      </label>
    );
  }
  return (
    <div ref={root} className="ms">
      <header>
        <a href="/Garage">‹ Garage</a>
        <h1>
          MOD<span>SPEC</span>
        </h1>
        <button
          onClick={() => step(past, future)}
          disabled={!past.current.length}
        >
          Undo
        </button>
        <button
          onClick={() => step(future, past)}
          disabled={!future.current.length}
        >
          Redo
        </button>
        <button
          className="hot"
          disabled={
            !user ||
            busy ||
            unsavable
          }
          onClick={() => run(save)}
        >
          Save
        </button>
      </header>
      <div className="ms-grid">
        <section>
          <div className="ms-stage" ref={host} />
          <div className="ms-top">
            <small>
              DEVELOPMENT MODEL　 /　 {compare ? "STOCK" : "CUSTOM"}
            </small>
            <h2>
              {custom && !compare ? "Asset preview" : "Generic " + v.kind}
            </h2>
            {car && (
              <p>
                {car.year} {car.make} {car.model} · reference only
              </p>
            )}
            {!compare && bodyNote && <p role="status">{bodyNote}</p>}
            <p>{msg || "Drag to orbit • Pinch to zoom • Tap a wheel"}</p>
          </div>
          <div className="ms-tools">
            {["Studio", "Front", "Side", "Rear"].map((c) => (
              <button key={c} onClick={() => engine.current?.camera(c)}>
                {c}
              </button>
            ))}
            <button className={compare ? "on" : ""} onClick={() => K(!compare)}>
              {compare ? "Show build" : "Compare"}
            </button>
            <button
              disabled={!ready || busy || (!compare && missing)}
              onClick={() => run(() => engine.current?.shot())}
            >PNG</button>
            {document.fullscreenEnabled && (
              <button
                aria-label="Fullscreen"
                onClick={() =>
                  run(() =>
                    document.fullscreenElement
                      ? document.exitFullscreen()
                      : root.current.requestFullscreen(),
                  )
                }
              >
                ⛶
              </button>
            )}
          </div>
        </section>
        <aside>
          <nav>
            {sections.map((x) => (
              <button
                className={tab === x ? "on" : ""}
                key={x}
                onClick={() => T(x)}
              >
                {x}
              </button>
            ))}
          </nav>
          {error && (
            <p role="alert">
              {error}{" "}
              <button
                onClick={() => {
                  H("");
                  if (!ready || error.includes("Graphics")) Q(refresh + 1);
                }}
              >
                {ready && !error.includes("Graphics") ? "Dismiss" : "Retry"}
              </button>
            </p>
          )}
          <div className="ms-scroll">
            {missing && (
              <p role="alert">Asset offline. Showing generic geometry.</p>
            )}
            {compare && <p>Stock preview · Editing returns to your build.</p>}
            {["Wheels", "Stance"].includes(tab) && (
              <>
                <div className="ms-row">
                  {["Both", "Front", "Rear"].map((x) => (
                    <button
                      key={x}
                      className={
                        (both ? x === "Both" : side === x.toLowerCase())
                          ? "on"
                          : ""
                      }
                      onClick={() => {
                        B(x === "Both");
                        if (x !== "Both") F(x.toLowerCase());
                      }}
                    >
                      {x}
                    </button>
                  ))}
                </div>
                {tab === "Wheels" && (
                  <>
                    <h3>Development wheels</h3>
                    <div className="ms-row">
                      {["Blade 05", "Split 08", "Mesh 16"].map((w, i) => (
                        <button
                          key={w}
                          className={a.design === i && !a.asset ? "on" : ""}
                          onClick={() => adjust({ design: i, asset: null })}
                        >
                          <svg viewBox="0 0 60 60" width="48">
                            <circle
                              cx="30"
                              cy="30"
                              r="25"
                              stroke="currentColor"
                              fill="#121418"
                              strokeWidth="3"
                            />
                            {Array.from({ length: [5, 8, 16][i] }, (_, j) => (
                              <path
                                key={j}
                                d={i === 1 ? "M24 6L30 30L36 6" : "M30 5V30"}
                                strokeWidth={i === 0 ? 5 : 2}
                                stroke="currentColor"
                                transform={
                                  "rotate(" +
                                  (j * 360) / [5, 8, 16][i] +
                                  " 30 30)"
                                }
                              />
                            ))}
                            <circle cx="30" cy="30" r="5" fill="currentColor" />
                          </svg>
                          {w}
                        </button>
                      ))}
                    </div>
                    {!a.asset || canTintRim(loaded?.[a.asset]?.mesh) ? (
                      <label>
                        Wheel finish
                        <input
                          aria-label="Wheel finish"
                          type="color"
                          value={a.finish}
                          onChange={(e) => adjust({ finish: e.target.value })}
                        />
                      </label>
                    ) : (
                      <p>This wheel keeps its original finish. Custom color requires a modspec_rim material.</p>
                    )}
                    <label>
                      Brake caliper
                      <input
                        type="color"
                        value={a.brake}
                        onChange={(e) => adjust({ brake: e.target.value })}
                      />
                    </label>
                  </>
                )}
                {fields
                  .slice(...(tab === "Wheels" ? [0, 4] : [4]))
                  .map(([k, min, max, step, l, u]) =>
                    range(l, k, a[k], min, max, step, u, adjust),
                  )}
                <p>
                  {side} · Ø {(radius(a) * 2).toFixed(1)} mm · outer rim Δ{" "}
                  {(poke(a) - poke(ref)).toFixed(1)} mm
                  <br />
                  At indicated 60 mph ≈ {mph(a, ref).toFixed(1)} mph
                </p>
                {a.lift < -45 ||
                poke(a) > 145 ||
                a.tire / 2 + 30 - a.offset + a.spacer > 150 ? (
                  <p>Possible visual overlap. Inspect the arches.</p>
                ) : null}
              </>
            )}
            {tab === "Paint" && (
              <>
                <h3>Body finish</h3>
                {v.bodyAsset && !canPaint(loaded?.[v.bodyAsset]?.mesh) ? (
                  <p>Paint controls require a body material named modspec_paint. Other materials keep their original finish.</p>
                ) : (
                  <>
                    <div className="ms-row">
                      {[
                        "#ff590e",
                        "#c60b25",
                        "#095ab5",
                        "#eaecec",
                        "#36383e",
                        "#86ae75",
                      ].map((c) => (
                        <button
                          key={c}
                          aria-label={c}
                          style={{ background: c, height: 42 }}
                          onClick={() => change({ paint: c })}
                        />
                      ))}
                    </div>
                    <label>
                      Custom paint
                      <input
                        aria-label="Custom paint"
                        type="color"
                        value={v.paint}
                        onChange={(e) => change({ paint: e.target.value })}
                      />
                    </label>
                    {range(
                      "Roughness",
                      "roughness",
                      v.roughness,
                      0.05,
                      0.95,
                      0.01,
                      "",
                      change,
                    )}
                  </>
                )}
                <h3>Rendering</h3>
                <div className="ms-row">
                  {["Eco", "Balanced", "High"].map((x, i) => (
                    <button
                      key={x}
                      disabled={!ready}
                      aria-pressed={qualityIndex === i}
                      className={qualityIndex === i ? "on" : ""}
                      onClick={() => {
                        setQualityIndex(i);
                        engine.current?.quality([0.75, 1.45, 2][i]);
                      }}
                    >
                      {x}
                    </button>
                  ))}
                </div>
              </>
            )}
            {tab === "Builds" && (
              <>
                <h3>My workshop</h3>
                <input
                  aria-label="Build name"
                  value={name}
                  maxLength={70}
                  onChange={(e) => { edits.changed(); N(e.target.value); }}
                />
                <select
                  aria-label="Garage vehicle"
                  value={v.vehicle}
                  onChange={(e) => change({ vehicle: e.target.value })}
                >
                  <option value="">No garage link</option>
                  {cars.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.year} {c.make} {c.model} {c.trim}
                    </option>
                  ))}
                </select>
                <input
                  placeholder="Year / make / model / trim"
                  value={v.identity}
                  onChange={(e) => change({ identity: e.target.value })}
                />
                <p>
                  {bodyNote || "Reference only."} Exact geometry and fitment remain unverified. Saving never edits
                  Garage.
                </p>
                <textarea
                  placeholder="Build notes"
                  value={v.notes}
                  onChange={(e) => change({ notes: e.target.value })}
                />
                <button
                  disabled={
                    !user ||
                    busy ||
                    unsavable
                  }
                  onClick={() => run(save)}
                >
                  Save new snapshot
                </button>
                <h3>Saved versions</h3>
                {saves.map((b) => (
                  <button key={b.id} onClick={() => run(() => load(b))}>
                    {b.name} · {new Date(b.created_date).toLocaleString()}
                  </button>
                ))}
                {moreSaves && (
                  <button disabled={busy} onClick={() => run(() => saveList(true))}>
                    Load older snapshots
                  </button>
                )}
                {!saves.length && <p>No saved versions.</p>}
              </>
            )}
            {tab === "Parts" && (
              <>
                <h3>AutoIQ parts • {v.products.length} selected</h3>
                <p>
                  Catalog references only. Exact 3D and retailer links
                  unverified.
                </p>
                <label>
                  Budget $
                  <input
                    type="number"
                    min="0"
                    value={v.budget}
                    onChange={(e) =>
                      change({ budget: Math.max(0, +e.target.value) })
                    }
                  />
                </label>
                <p>
                  Entered costs ${estimate.toFixed(2)} ·{" "}
                  {v.products.filter((p) => p.cost == null).length} unpriced
                  {v.budget > 0
                    ? " · $" + (v.budget - estimate).toFixed(2) + " left"
                    : ""}
                </p>
                {v.products.map((p) => (
                  <div className="ms-part" key={p.id}>
                    <b>{p.name}</b>
                    <p>{p.number}</p>
                    <label>
                      Cost $
                      <input
                        style={{ width: 100 }}
                        type="number"
                        step=".01"
                        min="0"
                        value={p.cost ?? ""}
                        onChange={(e) =>
                          reviseProduct(p.id, {
                            cost:
                              e.target.value === ""
                                ? null
                                : Math.max(0, +e.target.value),
                          })
                        }
                      />
                    </label>
                    <select
                      aria-label="Part status"
                      value={p.status || "Planned"}
                      onChange={(e) =>
                        reviseProduct(p.id, { status: e.target.value })
                      }
                    >
                      {["Planned", "Purchased", "Installed"].map((status) => (
                        <option key={status}>{status}</option>
                      ))}
                    </select>
                    <button
                      onClick={() =>
                        change({
                          products: v.products.filter((x) => x.id !== p.id),
                        })
                      }
                    >
                      Remove
                    </button>
                  </div>
                ))}
                <input
                  aria-label="Filter parts"
                  placeholder="Filter loaded parts by brand, name or SKU"
                  value={search}
                  onChange={(e) => searchParts(e.target.value)}
                />
                {parts
                  .filter(
                    (p) =>
                      [p.brand, p.name, p.part_number]
                        .join(" ")
                        .toLowerCase()
                        .includes(search.toLowerCase()) &&
                      !v.products.some((x) => x.id === p.id),
                  )
                  .map((p) => (
                    <button
                      key={p.id}
                      onClick={() =>
                        change({
                          products: [
                            ...v.products,
                            {
                              id: p.id,
                              name: p.name,
                              number: p.part_number,
                              status: "Planned",
                              cost: null,
                            },
                          ],
                        })
                      }
                    >
                      + {p.brand} {p.name}
                    </button>
                  ))}
                {moreParts && (
                  <button disabled={busy} onClick={() => run(() => partList(true))}>
                    Load more parts
                  </button>
                )}
                {!parts.length && <p>No AutoIQ parts available.</p>}
                <button
                  onClick={() => {
                    const a = document.createElement("a");
                    a.href = URL.createObjectURL(
                      new Blob([JSON.stringify(v, null, 2)], {
                        type: "application/json",
                      }),
                    );
                    a.download = "modspec-build.json";
                    a.click();
                    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
                  }}
                >
                  Export build + parts
                </button>
              </>
            )}
            {tab === "Assets" && (
              <>
                <h3>Generic chassis</h3>
                <div className="ms-row">
                  {["Coupe", "Pickup"].map((k) => (
                    <button
                      className={v.kind === k && !custom ? "on" : ""}
                      key={k}
                      onClick={() => {
                        change({ ...stock(k), bodyAsset: null, vehicle: v.vehicle, identity: v.identity });
                      }}
                    >
                      {k}
                    </button>
                  ))}
                </div>
                <p>
                  Changing chassis resets the configuration. Body and wheel assets
                  can coexist. Wheel assets follow the selected axle.
                </p>
                {assets.map((item) => (
                  <div key={item.id}>
                    <button
                      onClick={() =>
                        run(async () => {
                          const started = edits.capture();
                          await attach(await fetchAsset(item.id), started);
                        })
                      }
                    >
                      {item.name} · {item.slot} v{item.revision}
                    </button>
                    {admin && (
                      <button
                        onClick={() =>
                          run(async () => {
                            await db.ModAsset.update(item.id, {
                              published: !item.published,
                            });
                            await assetList();
                          })
                        }
                      >
                        {item.published ? "Unlist" : "Approve & list"}
                      </button>
                    )}
                  </div>
                ))}
                {moreAssets && (
                  <button disabled={busy} onClick={() => run(() => assetList(true))}>
                    Load more assets
                  </button>
                )}
                {admin && (
                  <>
                    <h3>Admin / GLB studio</h3>
                    <p>
                      Self-contained static GLB ≤ 20 MiB, embedded PNG/JPEG textures up to 4096px. Body faces +X, Y up.
                      Wheel face +Z. For full rims, place an empty modspec_wheel_center at the axle center on the rim midplane. Configure before selecting file. Confirm
                      rights before listing.
                    </p>
                    {draft && <p>Undo the preview to change file settings or choose another file.</p>}
                    <fieldset disabled={Boolean(draft) || busy}>
                    <select
                      value={meta.slot}
                      onChange={(e) => {
                        D({ ...meta, part_id: "", slot: e.target.value });
                      }}
                    >
                      <option value="wheel">Wheel</option>
                      <option value="body">Body shell</option>
                    </select>
                    {meta.slot === "wheel" && (
                      <select
                        aria-label="Reference part"
                        value={meta.part_id}
                        onChange={(e) => {
                          D({ ...meta, part_id: e.target.value });
                        }}
                      >
                        <option value="">No part association</option>
                        {parts.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    )}
                    {meta.slot === "wheel" && moreParts && (
                      <button disabled={busy} onClick={() => run(() => partList(true))}>
                        Load more reference parts
                      </button>
                    )}
                    {[
                      "name",
                      "license",
                      "revision",
                      ...(meta.slot === "body" ? ["raise", "yaw"] : []),
                    ].map((k) => (
                      <label key={k}>
                        {k}
                        <input
                          type={
                            ["raise", "yaw"].includes(k) ? "number" : "text"
                          }
                          value={meta[k]}
                          onChange={(e) => {
                            D({
                              ...meta,
                              [k]:
                                e.target.type === "number"
                                  ? +e.target.value
                                  : e.target.value,
                            });
                          }}
                        />
                      </label>
                    ))}
                    <input
                      type="file"
                      disabled={busy || selectedIds.some(isPreview)}
                      accept=".glb"
                      onChange={(e) => {
                        const f = e.target.files[0];
                        e.target.value = "";
                        run(() => preview(f));
                      }}
                    />
                    </fieldset>
                    <button
                      disabled={
                        !draft || !selectedIds.includes(draft.id) ||
                        busy ||
                        !draft.meta.license.trim() ||
                        !draft.meta.name.trim() ||
                        !draft.meta.revision.trim()
                      }
                      onClick={() =>
                        run(async () => {
                          const stored = await uploadAsset(base44.integrations.Core, draft.file);
                          const row = await db.ModAsset.create({ ...draft.meta, ...stored, published: false });
                          if (lifetime.current.aborted) return;
                          const local = draft.id;
                          const replace = build => promote(build, local, row.id);
                          const saved = { ...cache.current[local], id: row.id };
                          delete saved.draft;
                          const remaining = { ...cache.current };
                          delete remaining[local];
                          cache.current = remaining;
                          storeAsset(saved);
                          past.current = past.current.map(replace);
                          future.current = future.current.map(replace);
                          edits.changed();
                          V(replace);
                          await assetList();
                          E("Draft stored");
                        })
                      }
                    >
                      Upload as private draft
                    </button>
                  </>
                )}
              </>
            )}
          </div>
          <footer>
            <span>Fitment unknown · Visual only</span>
            <button
              onClick={() =>
                change({
                  ...initial,
                  bodyAsset: null,
                  vehicle: v.vehicle,
                  identity: v.identity,
                })
              }
            >
              Reset
            </button>
          </footer>
        </aside>
      </div>
    </div>
  );
}

