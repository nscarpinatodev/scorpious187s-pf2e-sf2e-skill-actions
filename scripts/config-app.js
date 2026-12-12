import { MODULE_ID, TEMPLATES } from './constants.js';
import { CATALOG, GROUP_ORDER } from './catalog.js';
import { getActionIndex } from './actions.js';
import { getOverrides, isEnabled, saveEnabled } from './settings.js';

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

/** Traits worth flagging in the list, shown as a small icon. */
const TRAIT_ICONS = { exploration: 'fa-compass', downtime: 'fa-hourglass-half' };

/** Localized label of a skill slug, e.g. `arcana` -> "Arcana". */
function skillLabel(slug) {
  if (slug === 'lore') return game.i18n.localize('S187SA.Config.Lore');
  const label = CONFIG.PF2E?.skills?.[slug]?.label;
  return label ? game.i18n.localize(label) : slug.charAt(0).toUpperCase() + slug.slice(1);
}

function groupLabel(group) {
  if (group === 'shared') return game.i18n.localize('S187SA.Config.Group.Shared');
  if (group === 'general') return game.i18n.localize('S187SA.Config.Group.General');
  return skillLabel(group);
}

/**
 * Settings menu: choose which skill actions the Add button hands out.
 * Only actions the current system actually ships are listed.
 */
export class SkillActionsConfig extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: `${MODULE_ID}-config`,
    tag: 'form',
    classes: ['s187sa-config'],
    window: {
      title: 'S187SA.Config.Title',
      icon: 'fa-solid fa-list-check',
      contentClasses: ['standard-form'],
      resizable: true,
    },
    position: { width: 560, height: 680 },
    form: {
      handler: SkillActionsConfig.#onSubmit,
      closeOnSubmit: true,
    },
    actions: {
      checkAll: SkillActionsConfig.#onCheckAll,
      checkNone: SkillActionsConfig.#onCheckNone,
      checkDefaults: SkillActionsConfig.#onCheckDefaults,
      toggleGroup: SkillActionsConfig.#onToggleGroup,
    },
  };

  static PARTS = {
    body: { template: TEMPLATES.CONFIG, scrollable: ['.s187sa-groups'] },
    footer: { template: 'templates/generic/form-footer.hbs' },
  };

  /** Slugs offered by the dialog on its last render. */
  #shown = [];

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const index = await getActionIndex();
    const overrides = getOverrides();
    const trainedTag = game.i18n.localize('S187SA.Config.Trained');
    const actorSkills = new Set(Object.keys(CONFIG.PF2E?.skills ?? {}));
    actorSkills.add('lore');

    const groups = new Map();
    for (const entry of CATALOG) {
      const row = index.get(entry.slug);
      if (!row) continue;
      // A skill-bound action is only offered when the system has at least one of its skills.
      const skills = entry.skills.filter((s) => actorSkills.has(s));
      if (entry.skills.length && !skills.length) continue;

      // Grouped by the skills this system actually has: one skill -> that skill's group.
      const group = !skills.length ? 'general' : skills.length === 1 ? skills[0] : 'shared';

      const tags = [];
      if (entry.trained) tags.push({ label: trainedTag });
      if (group === 'shared') tags.push({ label: skills.map(skillLabel).join(', ') });
      if (entry.requires) tags.push({ label: game.i18n.localize(`S187SA.Config.Requires.${entry.requires}`) });
      for (const [trait, icon] of Object.entries(TRAIT_ICONS)) {
        if (row.traits.includes(trait)) tags.push({ icon, label: game.i18n.localize(`S187SA.Config.Trait.${trait}`) });
      }

      if (!groups.has(group)) groups.set(group, { id: group, label: groupLabel(group), entries: [] });
      groups.get(group).entries.push({
        slug: entry.slug,
        name: row.name,
        img: row.img,
        checked: isEnabled(entry, overrides),
        default: !entry.optional,
        trained: entry.trained,
        tags,
      });
    }

    const rank = (group) => GROUP_ORDER[group.id] ?? GROUP_ORDER.skill;
    const sorted = [...groups.values()].sort(
      (a, b) => rank(a) - rank(b) || a.label.localeCompare(b.label, game.i18n.lang),
    );
    for (const group of sorted) group.entries.sort((a, b) => a.name.localeCompare(b.name, game.i18n.lang));

    this.#shown = sorted.flatMap((g) => g.entries.map((e) => e.slug));
    return {
      ...context,
      groups: sorted,
      empty: !sorted.length,
      buttons: [{ type: 'submit', icon: 'fa-solid fa-floppy-disk', label: 'S187SA.Config.Save' }],
    };
  }

  #boxes(scope = this.element) {
    return scope.querySelectorAll('input[type="checkbox"][data-slug]');
  }

  static #onCheckAll() {
    for (const box of this.#boxes()) box.checked = true;
  }

  static #onCheckNone() {
    for (const box of this.#boxes()) box.checked = false;
  }

  static #onCheckDefaults() {
    for (const box of this.#boxes()) box.checked = box.dataset.default === 'true';
  }

  /** Tick the whole group, or clear it when everything in it is already ticked. */
  static #onToggleGroup(_event, target) {
    const group = target.closest('fieldset');
    if (!group) return;
    const boxes = [...this.#boxes(group)];
    const allOn = boxes.every((b) => b.checked);
    for (const box of boxes) box.checked = !allOn;
  }

  static async #onSubmit() {
    const enabled = [...this.#boxes()].filter((b) => b.checked).map((b) => b.dataset.slug);
    await saveEnabled(enabled, this.#shown);
    ui.notifications.info(game.i18n.localize('S187SA.Notify.Saved'));
  }
}
