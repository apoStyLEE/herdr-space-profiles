# Space Profiles

Keep work and personal projects apart in the [Herdr](https://herdr.dev) desktop app. Profiles are separate sets of spaces and folders, for example **Work** and **Hobby**. Only the shown profile appears in the Spaces sidebar and the Agents list. The others keep running out of sight.

![Space Profiles](preview.png)

- **Switch from the header.** With two or more profiles, the top of the Spaces sidebar becomes a switcher. Click a profile to show it. Herdr goes back to the space you last had open there.
- **New things stay where you are.** A new space or folder joins the shown profile.
- **Nothing is closed.** Hidden profiles' terminals and agents keep working.
- **Nothing gets missed.** When an agent in a hidden profile needs you or finishes, that profile gets a dot in the switcher. A line also appears under the Agents list ("Hobby · 1 needs you"); click it to show that profile. Clicking a notification or picking a space from another profile switches to that profile.
- **Keys follow the profile.** The shown profile's spaces come first in Herdr's space order, so `space.select:1..9` reaches them first. `agent.next` and `agent.select` only see its agents.
- **Everything from Spaces Sidebar.** It is built on Stefano Ginella's [Spaces Sidebar](https://github.com/stefanoginella/herdr-powertools/tree/main/packages/spaces-sidebar), so you keep its folders, worktree nesting, agent badges and DDEV/Docker controls. Its folders are reused as they are.

## Install

Ask your agent:

> Read ~/.config/herdr-app/AGENTS.md, then add this mod: https://github.com/apoStyLEE/herdr-space-profiles

Or do it by hand:

1. Copy `mods/space-profiles` and `mods/space-profiles-agents` into `~/.config/herdr-app/mods/`.
2. In your own layout (clone Herdr's first: `herdr-app do layout.clone '{"name":"main","as":"my-main"}'`), set the `spaces` block's `content.mod` to `space-profiles` and the `agents` block's to `space-profiles-agents`.
3. Run `herdr-app check ~/.config/herdr-app/mods/space-profiles` and `herdr-app check ~/.config/herdr-app/mods/space-profiles-agents`.

## Use

- **New profile:** right-click the Spaces header and choose **New profile…**, or run **New Profile** from the command palette. You start in the new profile, which is empty.
- **Rename, recolor, reorder or delete:** right-click a profile in the switcher. When you delete a profile, its spaces move to its neighbour; nothing closes.
- **Move a space or folder:** right-click it and choose **Move to profile**. A space that was in a folder leaves the folder.
- **Keys:** the palette has **Next Profile**, **Previous Profile** and **New Profile**. To bind keys, add `"space-profiles.next-profile"` and friends in `keys.json`:
  ```json
  { "global": { "cmd-alt-p": "space-profiles.next-profile" } }
  ```

With only one profile, the sidebar looks exactly like Spaces Sidebar.

## Limits

- Notifications and sounds from hidden profiles' agents still come; clicking one switches profile.
- `space.next` / `space.prev` can walk past the shown profile's last space into the next profile's.
- Profiles are kept in Herdr's shared state on this computer (`space.profiles`), not per machine.

## What it runs

Like Spaces Sidebar, it runs `git`, `ddev`, `docker`, `find` and `herdr-app do space.new`. It runs `hc machine rm/add` only when you click Connect on a rebuilt machine. It reads `external-apps.json` and Obsidian's vault list for its Open in… menu items. It makes no network requests of its own.

## Tests

```sh
node --test tests/profiles.test.mjs
```

## License

Apache-2.0. See [NOTICE](NOTICE) for what is derived from Herdr and Herdr Power Tools.
