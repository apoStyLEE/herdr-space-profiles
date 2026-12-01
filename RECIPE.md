# Space Profiles

Separate sets of spaces in one Herdr window, such as Work and Hobby. A switcher at the top of the Spaces sidebar shows one profile at a time. The Spaces sidebar and the Agents list then show only that profile's folders, spaces and agents. Hidden profiles keep running, and an agent in one that needs you still gets noticed.

![Space Profiles](preview.png)

## What you see

**Spaces sidebar, top to bottom.**
- **Header.** With one profile it is unchanged from Spaces Sidebar: "Spaces", a new-folder button and a +.
- **Profile switcher.** With two or more profiles, the header becomes 38px tall and a switcher replaces "Spaces".
  - The track is 28px tall, rounded 8, with a `background` fill and a 1px `border`, padded 2.
  - One segment per profile, all equal width, rounded 6. Each segment holds a 7px dot in the profile's color, then its name in 12px text.
  - The shown profile's segment is `raised`, its text `foreground` and medium weight. The others are `muted` and turn `hover` on hover.
  - A hidden profile with an agent that needs you or finished shows that status's `●` glyph after its name.
  - The new-folder and + buttons stay to the right.
- **Rail mode** (sidebar under 160px). A 22px chip sits under the header: the shown profile's initial in white on its color. It gets a 7px status dot at its corner when another profile has something waiting.
- **The list.** Only the shown profile's folders and loose spaces, drawn exactly as Spaces Sidebar draws them.
- **Empty profile.** "No spaces in <name> yet" with a bordered "+ New space" button under it.

Profile colors use the avatar palette: `#5b8def`, `#8b7cf6`, `#3fae6a`, `#e3814f`, `#22a99a`, `#d9649a` (stored as ansi4, ansi5, ansi2, ansi3, ansi6, ansi1).

**Agents list.**
- Herdr's own list, holding only agents in the shown profile's spaces.
- For each hidden profile with blocked or done agents, a 30px bordered line at the bottom. It shows the profile's color dot, its name, "N need(s) you" in `blocked` (or "N finished" in `done`), and a chevron.
- When the profile has no agents but others do, the list reads "No agents in this profile."

## How it behaves

- **Switching.** Clicking a segment shows that profile. Herdr selects the space last shown there, else its first space. With no spaces, nothing is selected and the empty state shows.
- **Following focus.** When the shown space changes to one in another profile (a notification click, the picker, an agent line), that profile shows.
- **New things.** A new space or folder belongs to the shown profile. A new space whose project is filed in a hidden profile's folder still lands in the shown profile, loose.
- **Space order.** The shown profile's spaces come first in Herdr's real space order, per machine. `space.select:N` therefore counts them first, and the agents list's `setAgentOrder` holds only shown agents.
- **Agent status.** Agent statuses look as in Herdr. Hidden profiles signal only blocked (needs you) and done (finished). Working and idle stay quiet.
- **Right-click a segment.** Show, Rename…, a row of six color swatches, Move left / Move right, New profile…, and Delete profile ("spaces go to <neighbour>").
- **Right-click the header.** Adds New profile… to Spaces Sidebar's root menu.
- **Space and folder menus.** They gain a "Move to profile" section listing the other profiles with their dots. Moving a space that sits in a folder takes it out of the folder; worktree spaces under it go with it. If the shown space moved away, the shown profile's first space is selected.
- **Naming.** The naming dialog says "Profile name, like Work or Hobby". A new profile is shown at once.
- **Palette.** Next Profile, Previous Profile and New Profile, as `space-profiles.next-profile`, `.prev-profile` and `.new-profile`.
- **Hide names.** With shared `names.hidden`, profile names are drawn as made-up folder names.

## Built from

- **Layout.** In a personal copy of Herdr's `main` layout, the `spaces` block's `content.mod` is `space-profiles` and the `agents` block's is `space-profiles-agents`. Neither takes props.
- **`space-profiles`.** A clone of Spaces Sidebar (herdr-powertools). Its shared request keys are renamed to `space-profiles.*`. Its folders stay in shared `space.folders`, so an existing Spaces Sidebar setup carries over.
- **`profiles.js`.** New. It keeps shared `space.profiles = { list: [{id, name, color}], active, of: {entryId: profileId}, last: {profileId: spaceId} }`.
  - An entry is a top-level item of `space.folders`, either a folder id or a loose space id. A space in a folder belongs to the folder's profile.
  - `claim()` files unassigned top-level entries into the active profile and forgets keys that are no longer top level. The sidebar's `arrange()` runs it after the folder model is saved.
  - `activate(id)` saves the switch and runs `space.select`.
  - Pure functions above a marker, tested under node with `tests/mod-view.mjs`.
- **`main.js`.** `arrange()` tags each top entry `hidden` and sorts hidden ones last, which feeds the existing `space.move` ordering. `section()` skips hidden entries. `follow()` in `render` switches the profile when the active space id changes to another profile's space. `profileBar`, `profileChip` and `emptyProfile` draw the header, rail chip and empty state.
- **`space-profiles-agents`.** `mod.clone` of Herdr's `agents` (0.1.18), with copies of `model.js` and `profiles.js`. It filters `agents()` by `profiles.shows(...)` before sorting and `setAgentOrder`, and adds `elsewhere()` lines.
- **Herdr functions and commands.** `spaces`, `agents`, `shared`/`setShared`, `space.select`, `space.move`, `space.new`, `openOverlay`.
- **Art.** Icons are Herdr's `mods/workspace-chrome/*.svg`.

## Watch out

- Herdr mods can't import from another mod's folder. Keep `profiles.js` and `model.js` identical in both mods.
- Write shared state only on real change (`canon()` comparison). Every write redraws every mod.
- `follow()` must act only when the active space id changes. Switching to an empty profile leaves the old space shown, and acting on every render would switch straight back.
- A space created moments ago isn't in `space.folders` until its git is known (≤1.5s). `follow()` ignores spaces not yet in the model, and `claim()` files them on the next arrange.
- Notifications and sounds from hidden profiles aren't filtered: toasts are app-wide. `space.next` walks Herdr's whole order.
- Profiles live in this computer's shared state, not per machine.

## Done when

- With one profile, the sidebar matches Spaces Sidebar. Adding a second shows the switcher and moves you into the empty new profile.
- A space made there stays there. Switching back selects the space you left, and both profiles' terminals keep running.
- "Move to profile" on a folder takes all its spaces along. On a space inside a folder, it takes only that space out.
- An agent finishing in a hidden profile puts a dot on its segment and a line under the Agents list. Clicking either shows that profile.
- `ctrl-1` selects the first space of the shown profile.
- Deleting a profile moves its spaces to the neighbour and closes nothing.
- `node --test tests/profiles.test.mjs` passes, and `herdr-app check` passes for both mods.
