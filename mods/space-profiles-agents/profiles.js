// Profiles: separate sets of spaces ("Work", "Hobby"), one shown at a time. Kept in shared
// "space.profiles":
//
//   { list:   [{ id, name, color }],        the profiles, in the switcher's order
//     active: profileId,                    the one shown
//     of:     { entryId: profileId },       which profile each top-level entry belongs to
//     last:   { profileId: spaceId } }      the space last shown in each, to go back to it
//
// An entry is what sits at the top of the sidebar (model.js): a folder (its spaces go with it) or a
// loose space. Anything not filed yet (a space just made) joins the profile shown, so new work
// lands where you are. Hidden profiles keep running: their terminals and agents stay alive.
//
// Everything above `---- what touches the app ----` is pure and runs under `node`. The same file is
// in space-profiles and space-profiles-agents (a mod imports only from its own folder): keep the
// copies the same.

import { shared, setShared, spaces, run } from "herdr";
import * as model from "./model.js";

export const KEY = "space.profiles";
// Avatar colors, by stored name (the same as the sidebar's MARK).
export const COLORS = ["ansi4", "ansi5", "ansi2", "ansi3", "ansi6", "ansi1"];
const FIRST = { id: "pf-main", name: "Main", color: "ansi4" };

export const clean = (name) => String(name ?? "").replace(/\s+/g, " ").trim().slice(0, 32);
const isFolder = (e) => e !== null && typeof e === "object";

// A copy of the stored profiles, repaired: at least one profile, a valid active one, and only
// memberships of profiles that exist.
export function read(raw) {
  const list = [], ids = new Set();
  for (const p of Array.isArray(raw?.list) ? raw.list : []) {
    if (typeof p?.id !== "string" || !p.id || ids.has(p.id)) continue;
    ids.add(p.id);
    list.push({ id: p.id, name: clean(p.name) || "Profile", color: COLORS.includes(p.color) ? p.color : COLORS[list.length % COLORS.length] });
  }
  if (!list.length) { list.push({ ...FIRST }); ids.add(FIRST.id); }
  const active = ids.has(raw?.active) ? raw.active : list[0].id;
  const of = {}, last = {};
  if (isFolder(raw?.of)) for (const [k, v] of Object.entries(raw.of)) if (ids.has(v)) of[k] = v;
  if (isFolder(raw?.last)) for (const [k, v] of Object.entries(raw.last)) if (ids.has(k) && typeof v === "string") last[k] = v;
  return { list, active, of, last };
}

// The same text for the same profiles, however the store orders an object's keys.
export function canon(p) {
  const sorted = (o) => Object.entries(o).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return JSON.stringify([p.list.map((x) => [x.id, x.name, x.color]), p.active, sorted(p.of), sorted(p.last)]);
}

export const many = (p) => p.list.length > 1;
export const get = (p, id) => p.list.find((x) => x.id === id) ?? null;

// The top-level entry a space is drawn under: its folder, else itself.
export const entryOf = (m, space) => model.folderOf(m, space)?.id ?? space;
// The profile of an entry, or of a space. Not filed yet: the one shown.
export const ofEntry = (p, id) => p.of[id] ?? p.active;
export const ofSpace = (p, m, space) => ofEntry(p, entryOf(m, space));
export const shows = (p, m, space) => ofSpace(p, m, space) === p.active;

// Files every top-level entry that has no profile into the shown one, and forgets entries that
// left the top level (a space put in a folder goes with its folder now).
export function claim(p, m) {
  const top = new Set(m.root.map((e) => (isFolder(e) ? e.id : e)));
  for (const k of Object.keys(p.of)) if (!top.has(k)) delete p.of[k];
  for (const id of top) p.of[id] ??= p.active;
}

// A new profile, in the least used color. Returns its id.
export function add(p, name, id = `pf${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`) {
  const uses = (c) => p.list.filter((x) => x.color === c).length;
  const color = COLORS.reduce((best, c) => (uses(c) < uses(best) ? c : best));
  p.list.push({ id, name: clean(name) || "Profile", color });
  return id;
}

export function rename(p, id, name) {
  const x = get(p, id);
  if (!x || !clean(name)) return false;
  x.name = clean(name);
  return true;
}

export function recolor(p, id, color) {
  const x = get(p, id);
  if (!x || !COLORS.includes(color)) return false;
  x.color = color;
  return true;
}

// Moves a profile among the others: by -1 (left) or +1 (right).
export function shift(p, id, by) {
  const i = p.list.findIndex((x) => x.id === id), j = i + by;
  if (i === -1 || j < 0 || j >= p.list.length) return false;
  [p.list[i], p.list[j]] = [p.list[j], p.list[i]];
  return true;
}

// Removes a profile; what was in it goes to the next one (the previous one for the last). Nothing
// is closed. The last profile can't go.
export function remove(p, id) {
  const i = p.list.findIndex((x) => x.id === id);
  if (i === -1 || p.list.length < 2) return null;
  p.list.splice(i, 1);
  const heir = p.list[Math.min(i, p.list.length - 1)].id;
  for (const [k, v] of Object.entries(p.of)) if (v === id) p.of[k] = heir;
  delete p.last[id];
  if (p.active === id) p.active = heir;
  return heir;
}

// Gives an entry (a folder or a loose space) to another profile.
export function give(p, entry, to) {
  if (!get(p, to)) return false;
  p.of[entry] = to;
  return true;
}

// The profile `by` places away from the shown one, wrapping.
export function step(p, by) {
  const i = p.list.findIndex((x) => x.id === p.active);
  return p.list[(i + by + p.list.length * 2) % p.list.length].id;
}

// A profile's spaces, top to bottom as the sidebar has them. `live`: the ids that exist now.
export function spacesIn(p, m, id, live) {
  const out = [];
  for (const e of m.root) {
    if (ofEntry(p, isFolder(e) ? e.id : e) !== id) continue;
    for (const s of isFolder(e) ? e.spaces : [e]) if (!live || live.has(s)) out.push(s);
  }
  return out;
}

// Shows profile `id`. Remembers the space shown in the one left (`current`), and returns the space to
// show now: the one last shown there if it's still open, else its first; null when it has none.
export function enter(p, m, id, current, live) {
  if (!get(p, id)) return null;
  if (current && ofSpace(p, m, current) === p.active) p.last[p.active] = current;
  p.active = id;
  const mine = spacesIn(p, m, id, live);
  const back = p.last[id];
  return back && mine.includes(back) ? back : mine[0] ?? null;
}

// What each hidden profile has waiting: "blocked" (an agent needs you) or "done", the most urgent of
// its spaces' statuses; nothing for a quiet one. `list`: spaces() (each with id and status).
export function attention(p, m, list) {
  const out = {};
  for (const s of list) {
    const id = ofSpace(p, m, s.id);
    if (id === p.active) continue;
    if (s.status === "blocked") out[id] = "blocked";
    else if (s.status === "done" && out[id] !== "blocked") out[id] = "done";
  }
  return out;
}

// ---- what touches the app ----

export const load = () => read(shared(KEY));

// Writes only a real change: every write redraws every mod.
export function save(p) {
  if (canon(p) === canon(load())) return false;
  setShared(KEY, p);
  return true;
}

// Switches to profile `id` and shows its space. Used by the sidebar, its menus and the agents list.
export function activate(id) {
  const p = load(), m = model.load();
  if (id === p.active || !get(p, id)) return;
  const sp = spaces();
  const current = sp.find((s) => s.active)?.id ?? null;
  const target = enter(p, m, id, current, new Set(sp.map((s) => s.id)));
  save(p);
  if (target && target !== current) run("space.select", { id: target });
}
