import test from "node:test";
import assert from "node:assert/strict";
import { functionsFrom } from "./mod-view.mjs";

const dir = new URL("../mods/space-profiles", import.meta.url).pathname;
const src = (f) => new URL(`file://${dir}/${f}`);
const store = {};
const host = { shared: (k) => store[k], setShared: (k, v) => { store[k] = v; } };
const model = functionsFrom(src("model.js"), host, ["load", "folderOf", "folder", "file", "moveSpace", "has", "admit", "addFolder", "removeFolder", "machineOf"]);
const P = functionsFrom(src("profiles.js"), { ...host, model }, [
  "read", "canon", "many", "get", "entryOf", "ofEntry", "ofSpace", "shows", "claim", "add", "rename", "recolor",
  "shift", "remove", "give", "step", "spacesIn", "enter", "attention", "COLORS",
]);
const json = (x) => JSON.parse(JSON.stringify(x));

function setup() {
  store["space.folders"] = { root: [
    { id: "fw", name: "Work", folded: false, on: null, spaces: ["s1", "s2"] },
    "s3",
  ], projects: {} };
  const m = model.load();
  const p = P.read(undefined);
  P.claim(p, m);
  return { m, p };
}

test("a fresh store has one profile holding everything, and no switcher", () => {
  const { m, p } = setup();
  assert.equal(p.list.length, 1);
  assert.equal(P.many(p), false);
  assert.deepEqual(json(p.of), { fw: "pf-main", s3: "pf-main" });
  assert.ok(P.shows(p, m, "s1") && P.shows(p, m, "s3"));
});

test("a new profile starts empty; what is made there stays there", () => {
  const { m, p } = setup();
  const hobby = P.add(p, "  Hobi  ", "pf-h");
  assert.equal(P.get(p, hobby).name, "Hobi");
  assert.notEqual(P.get(p, hobby).color, P.get(p, "pf-main").color);
  assert.equal(P.enter(p, m, hobby, "s1", new Set(["s1", "s2", "s3"])), null);
  assert.equal(p.last["pf-main"], "s1");
  assert.equal(P.shows(p, m, "s1"), false);
  model.admit(m, "s4", null);
  P.claim(p, m);
  assert.equal(P.ofSpace(p, m, "s4"), hobby);
  assert.deepEqual(json(P.spacesIn(p, m, hobby)), ["s4"]);
  // Back: the space last shown there.
  assert.equal(P.enter(p, m, "pf-main", "s4", new Set(["s1", "s2", "s3", "s4"])), "s1");
  assert.equal(p.last[hobby], "s4");
});

test("a space follows its folder; out of it, it keeps a profile of its own", () => {
  const { m, p } = setup();
  P.add(p, "Hobi", "pf-h");
  P.give(p, "fw", "pf-h");
  assert.equal(P.ofSpace(p, m, "s2"), "pf-h");
  model.file(m, "s2", { folder: null, after: "fw" });
  P.give(p, "s2", "pf-main");
  P.claim(p, m);
  assert.equal(P.ofSpace(p, m, "s2"), "pf-main");
  assert.equal(P.ofSpace(p, m, "s1"), "pf-h");
  // Filed into a folder again: the folder decides, the old key goes.
  model.file(m, "s2", { folder: "fw" });
  P.claim(p, m);
  assert.equal(p.of.s2, undefined);
  assert.equal(P.ofSpace(p, m, "s2"), "pf-h");
});

test("removing a profile hands its entries to a neighbour and never the last one", () => {
  const { p } = setup();
  P.add(p, "Hobi", "pf-h");
  P.give(p, "s3", "pf-h");
  p.active = "pf-h";
  assert.equal(P.remove(p, "pf-h"), "pf-main");
  assert.equal(p.active, "pf-main");
  assert.equal(p.of.s3, "pf-main");
  assert.equal(P.remove(p, "pf-main"), null);
  assert.equal(p.list.length, 1);
});

test("step wraps both ways; shift moves within bounds", () => {
  const { p } = setup();
  P.add(p, "B", "b"); P.add(p, "C", "c");
  assert.equal(P.step(p, 1), "b");
  assert.equal(P.step(p, -1), "c");
  assert.equal(P.shift(p, "pf-main", -1), false);
  assert.equal(P.shift(p, "c", -1), true);
  assert.deepEqual(json(p.list.map((x) => x.id)), ["pf-main", "c", "b"]);
});

test("attention reports hidden profiles only, blocked over done", () => {
  const { m, p } = setup();
  P.add(p, "Hobi", "pf-h");
  P.give(p, "s3", "pf-h");
  const list = [{ id: "s1", status: "blocked" }, { id: "s3", status: "done" }];
  assert.deepEqual(json(P.attention(p, m, list)), { "pf-h": "done" });
  p.active = "pf-h";
  assert.deepEqual(json(P.attention(p, m, list)), { "pf-main": "blocked" });
});

test("read repairs junk: unknown profiles, bad colors, a missing active", () => {
  const p = P.read({ list: [{ id: "a", name: "", color: "pink" }, { id: "a" }, { id: "b", name: "B", color: "ansi1" }], active: "zz", of: { x: "a", y: "gone" }, last: { gone: "s1", b: 4 } });
  assert.deepEqual(json(p.list.map((x) => [x.id, x.name])), [["a", "Profile"], ["b", "B"]]);
  assert.ok(P.COLORS.includes(p.list[0].color));
  assert.equal(p.active, "a");
  assert.deepEqual(json(p.of), { x: "a" });
  assert.deepEqual(json(p.last), {});
  assert.equal(P.canon(p), P.canon(P.read(json(p))));
});
