# Changelog

## 0.1.0

Initial release. A from-scratch successor to
[PF2e Skill Actions](https://github.com/Rowiz49/pf2e-skill-actions) by Rowiz49, for
Foundry v14 with the Pathfinder 2e (8.x) and Starfinder 2e (1.x) systems.

- **Skill Actions** button on a character's Proficiencies tab adds every skill
  action the character can use: untrained actions always, trained-only actions for
  the skills the character is trained in.
- Running it again only fills gaps, so it doubles as an update after training a
  skill.
- Collapsible **Skill Actions** section on the Encounter, Exploration and Downtime
  action lists.
- Starfinder 2e support, including the Computers and Piloting actions and the
  Starfinder exploration activities.
- **Choose Actions** settings dialog to pick which actions are handed out.
- Spellcasting-only and focus-only activities are added only to characters that can
  use them.
- Remove button that deletes only the actions the module added.
- **Show in Skill Actions** checkbox on action items.
- Actions added by the original PF2e Skill Actions module are recognised.
- Macro API: `addSkillActions`, `removeSkillActions`, `getWantedEntries`.
