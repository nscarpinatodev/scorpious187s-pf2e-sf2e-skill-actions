export const MODULE_ID = 'scorpious187s-pf2e-sf2e-skill-actions';
export const LIB_ID = 'scorpious187s-lib';

/** Rowiz49's original module. Its item flag is still honoured so migrated characters keep their grouping. */
export const LEGACY_MODULE_ID = 'pf2e-skill-actions';

/** Item flags, stored under `flags[MODULE_ID]`. */
export const FLAGS = {
  /** `true`/`false`: show this action in the Skill Actions section. Set by this module and by the item-sheet checkbox. */
  SKILL_ACTION: 'skillAction',
  /** `true` when this module created the item, so "Remove" only ever deletes what it added. */
  ADDED: 'added',
};

export const SETTINGS = {
  /** Client, Object: `{ [slug]: boolean }` — explicit per-action choices; anything absent uses the catalog default. */
  OVERRIDES: 'actionOverrides',
  /** Client, Boolean: group skill actions under their own header on the Actions tab. */
  SEPARATE_SECTION: 'separateSection',
  /** Client, Object: `{ [panel]: boolean }` — which Skill Actions sections are collapsed. */
  COLLAPSED: 'collapsedSections',
};

/** Compendiums searched for action items, in priority order, per system. */
export const ACTION_PACKS = {
  pf2e: ['pf2e.actionspf2e', 'sf2e-anachronism.actions'],
  sf2e: ['sf2e.actions', 'pf2e-anachronism.actions'],
};

export const TEMPLATES = {
  CONFIG: `modules/${MODULE_ID}/templates/config.hbs`,
};
