import { MODULE_ID, LIB_ID } from './constants.js';
import { CATALOG, qualifies } from './catalog.js';
import { registerSettings } from './settings.js';
import { addSkillActions, removeSkillActions, getWantedEntries, isSkillAction } from './actions.js';
import { onRenderCharacterSheet, onRenderItemSheet } from './sheet.js';

const SUPPORTED_SYSTEMS = ['pf2e', 'sf2e'];

Hooks.once('init', () => {
  if (!SUPPORTED_SYSTEMS.includes(game.system.id)) {
    console.warn(`${MODULE_ID} | Unsupported system "${game.system.id}"; the module does nothing here.`);
    return;
  }

  // Family theming for the settings dialog. The sheet controls follow the
  // PF2e/SF2e sheet's own styling, so the module still works without the library.
  const lib = game.modules.get(LIB_ID)?.api;
  if (lib?.theming?.register) {
    lib.theming.register({ moduleId: MODULE_ID, windowClass: 's187sa-config' });
  } else {
    console.warn(`${MODULE_ID} | ${LIB_ID} not found; continuing without family theming.`);
  }

  registerSettings();

  // The Starfinder system is built from the Pathfinder codebase and keeps its
  // sheet class names, so these hooks cover both.
  Hooks.on('renderCharacterSheetPF2e', onRenderCharacterSheet);
  Hooks.on('renderItemSheetPF2e', onRenderItemSheet);

  game.modules.get(MODULE_ID).api = {
    /** Add every missing, usable skill action to a character. */
    addSkillActions,
    /** Remove the skill actions this module added from a character. */
    removeSkillActions,
    /** The catalog entries a character should currently have. */
    getWantedEntries,
    isSkillAction,
    qualifies,
    catalog: CATALOG,
  };

  console.log(`${MODULE_ID} | Initialized for ${game.system.id}`);
});
