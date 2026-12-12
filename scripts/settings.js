import { MODULE_ID, SETTINGS } from './constants.js';
import { CATALOG } from './catalog.js';
import { SkillActionsConfig } from './config-app.js';

export function registerSettings() {
  game.settings.registerMenu(MODULE_ID, 'configureActions', {
    name: 'S187SA.Settings.Configure.Name',
    label: 'S187SA.Settings.Configure.Label',
    hint: 'S187SA.Settings.Configure.Hint',
    icon: 'fa-solid fa-list-check',
    type: SkillActionsConfig,
    restricted: false,
  });

  game.settings.register(MODULE_ID, SETTINGS.OVERRIDES, {
    scope: 'client',
    config: false,
    type: Object,
    default: {},
  });

  game.settings.register(MODULE_ID, SETTINGS.SEPARATE_SECTION, {
    name: 'S187SA.Settings.SeparateSection.Name',
    hint: 'S187SA.Settings.SeparateSection.Hint',
    scope: 'client',
    config: true,
    type: Boolean,
    default: true,
    onChange: rerenderCharacterSheets,
  });

  game.settings.register(MODULE_ID, SETTINGS.COLLAPSED, {
    scope: 'client',
    config: false,
    type: Object,
    default: {},
  });
}

/** Re-render every open character sheet so a display setting takes effect at once. */
export function rerenderCharacterSheets() {
  for (const actor of game.actors ?? []) {
    if (actor.type === 'character' && actor.sheet?.rendered) actor.sheet.render(false);
  }
}

/* -------------------------------------------- */
/*  Which actions are switched on               */
/* -------------------------------------------- */

/** Is this catalog entry switched on for the current user? */
export function isEnabled(catalogEntry, overrides = getOverrides()) {
  const choice = overrides[catalogEntry.slug];
  return typeof choice === 'boolean' ? choice : !catalogEntry.optional;
}

export function getOverrides() {
  const stored = game.settings.get(MODULE_ID, SETTINGS.OVERRIDES);
  return stored && typeof stored === 'object' ? stored : {};
}

/**
 * Save the user's choices. Only differences from the catalog defaults are
 * stored, so actions added to the catalog later follow their default.
 * @param {Set<string>|string[]} enabledSlugs  Every slug the user left ticked.
 * @param {Iterable<string>} shownSlugs        The slugs the dialog offered (others keep their stored choice).
 */
export async function saveEnabled(enabledSlugs, shownSlugs) {
  const enabled = new Set(enabledSlugs);
  const shown = new Set(shownSlugs);
  const overrides = { ...getOverrides() };
  for (const catalogEntry of CATALOG) {
    if (!shown.has(catalogEntry.slug)) continue;
    const on = enabled.has(catalogEntry.slug);
    if (on === !catalogEntry.optional) delete overrides[catalogEntry.slug];
    else overrides[catalogEntry.slug] = on;
  }
  await game.settings.set(MODULE_ID, SETTINGS.OVERRIDES, overrides);
}

/* -------------------------------------------- */
/*  Collapsed sections                          */
/* -------------------------------------------- */

export function isCollapsed(panel) {
  return !!game.settings.get(MODULE_ID, SETTINGS.COLLAPSED)?.[panel];
}

export async function setCollapsed(panel, collapsed) {
  const state = { ...(game.settings.get(MODULE_ID, SETTINGS.COLLAPSED) ?? {}) };
  state[panel] = !!collapsed;
  await game.settings.set(MODULE_ID, SETTINGS.COLLAPSED, state);
}
