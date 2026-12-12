# Scorpious187's PF2e/SF2e Skill Actions

One click puts every skill action a character can actually use onto their sheet,
and keeps them under their own **Skill Actions** header so they never bury the
abilities you care about.

Works in both the **Pathfinder Second Edition** (`pf2e`) and **Starfinder Second
Edition** (`sf2e`) systems on Foundry VTT **v14**.

> **Credit where it is due.** This module is a from-scratch successor to
> [**PF2e Skill Actions** by Rowiz49](https://github.com/Rowiz49/pf2e-skill-actions),
> which came up with the idea and the workflow. It was written to bring that
> workflow to current PF2e releases and to Starfinder 2e, which the original never
> supported. If you like it, go give the original a star.

## What it does

- **Adds what the character can use, and only that.** Open a character's
  **Proficiencies** tab and press **+ Skill Actions**. Untrained actions (Climb,
  Demoralize, Recall Knowledge, …) are always added; trained-only actions (Disarm,
  Treat Wounds, Pick a Lock, Hack, Plot Course, …) are added only for skills the
  character is trained in. Lore counts for Earn Income.
- **Fills gaps, never duplicates.** Press it again after training a new skill and
  only the newly unlocked actions are added. Anything the character already has,
  however it got there, is left alone.
- **Keeps them out of the way.** Skill actions sit under a collapsible **Skill
  Actions** header at the bottom of the Encounter, Exploration and Downtime lists.
  They still work exactly like any other action: expand, send to chat, use, edit,
  mark as an active exploration activity.
- **Starfinder aware.** In an SF2e world the Computers and Piloting actions
  (Access Infosphere, Operate Device, Hack, Drive, Stunt, Navigate, Plot Course, …)
  and the Starfinder exploration activities (Analyze Environment, Livestream,
  Recharge) are handled alongside the shared ones.
- **You choose the list.** *Game Settings → Configure Settings → Skill Actions →
  Choose Actions* lists every action the current system offers, grouped by skill.
  Untick what your table does not use. The choice is per user.
- **Common activities too.** Avoid Notice, Search, Scout, Hustle, Retraining and the
  other exploration and downtime activities are included. Detect Magic and Repeat
  a Spell are only added to characters with a spellcasting entry, and Refocus only
  to characters with a focus pool.
- **Easy to undo.** The trash button next to **Update** removes exactly the actions
  this module added. Actions you made yourself are never touched.
- **Move anything in or out by hand.** Every action item on a character has a
  **Show in Skill Actions** checkbox on its Details tab.

Everything is pulled from the system's own Actions compendium by slug, so names,
descriptions, inline checks and automation are the system's, and translated
compendiums (Babele) work.

## Coming from PF2e Skill Actions

Disable the original and enable this one. Actions the original added are
recognised: they stay in the Skill Actions section, are not added a second time,
and are covered by the remove button.

## Requirements

- Foundry VTT v14
- Pathfinder 2e system 8.x **or** Starfinder 2e system 1.x
- [Scorpious187's Module Library](https://github.com/nscarpinatodev/scorpious187s-lib)
  v0.3.0+ (settings-dialog theming and update notifications)

If the Starfinder/Pathfinder *Anachronism* crossover module is active, its Actions
compendium is searched as well, so the other game's skill actions are available.

## Installation

Paste this manifest URL into Foundry's **Install Module** dialog:

```
https://github.com/nscarpinatodev/scorpious187s-pf2e-sf2e-skill-actions/releases/latest/download/module.json
```

## For macro and module authors

```js
const api = game.modules.get('scorpious187s-pf2e-sf2e-skill-actions').api;

await api.addSkillActions(actor);                         // returns the created Items
await api.addSkillActions(actor, { notify: false });      // quietly
await api.removeSkillActions(actor, { confirm: false });  // returns the number removed
await api.getWantedEntries(actor);                        // what the actor should have
```

Give the whole party their skill actions in one go:

```js
const api = game.modules.get('scorpious187s-pf2e-sf2e-skill-actions').api;
for (const member of game.actors.party?.members ?? []) await api.addSkillActions(member);
```

## Notes

- The module only acts on player characters. NPCs, familiars and vehicles are left
  alone.
- Which actions need training follows Pathfinder Player Core and Starfinder Player
  Core. The catalog lives in [`scripts/catalog.js`](scripts/catalog.js) and holds
  only action slugs and skill names — no rules text.

## License and credits

- Code: [MIT](LICENSE) © Scorpious187.
- Concept and original implementation:
  [PF2e Skill Actions](https://github.com/Rowiz49/pf2e-skill-actions) by
  [Rowiz49](https://github.com/Rowiz49). No code from the original is included.
- See [NOTICES.md](NOTICES.md) for the Paizo Community Use and ORC notices.
