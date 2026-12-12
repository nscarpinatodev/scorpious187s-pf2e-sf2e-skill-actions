/**
 * The skill action catalog: which actions exist, which skills they belong to,
 * and whether they need training. Only slugs and rules facts live here — the
 * names, text and automation all come from the system's own compendium.
 *
 * One list serves both systems. An action the current system's compendium does
 * not contain (Hack in a Pathfinder world, Identify Alchemy in a Starfinder
 * one) is simply skipped, and a skill a character does not have is ignored.
 *
 * Sources: Pathfinder Player Core and Starfinder Player Core, Chapter 4.
 *
 * @typedef {object} CatalogEntry
 * @property {string} slug            The action's `system.slug` in the compendium.
 * @property {string[]} skills        Skills that can use it. `lore` means any Lore. Empty = not tied to a skill.
 * @property {boolean} trained        Needs at least trained rank in one of `skills`.
 * @property {'spellcasting'|'focus'} [requires]  Extra thing the character must have.
 * @property {boolean} [optional]     Off unless the user switches it on.
 */

const TRADITION_SKILLS = ['arcana', 'nature', 'occultism', 'religion'];

/** @returns {CatalogEntry} */
function entry(slug, skills, trained, extra = {}) {
  return { slug, skills: [skills].flat(), trained, ...extra };
}
const untrained = (skill, ...slugs) => slugs.map((s) => entry(s, skill, false));
const trained = (skill, ...slugs) => slugs.map((s) => entry(s, skill, true));
const general = (...slugs) => slugs.map((s) => entry(s, [], false));

/** @type {CatalogEntry[]} */
export const CATALOG = [
  // ---- Actions shared by several skills --------------------------------
  entry('recall-knowledge',
    ['arcana', 'computers', 'crafting', 'lore', 'medicine', 'nature', 'occultism', 'performance', 'piloting', 'religion', 'society'],
    false),
  entry('decipher-writing', ['arcana', 'computers', 'occultism', 'religion', 'society'], true),
  entry('earn-income', ['crafting', 'lore', 'performance'], true),
  entry('identify-magic', TRADITION_SKILLS, true),
  entry('learn-a-spell', TRADITION_SKILLS, true),
  entry('subsist', ['society', 'survival'], false),
  entry('disable-a-device', ['computers', 'thievery'], true),
  entry('tap-ley-line', TRADITION_SKILLS, true, { optional: true }),

  // ---- Single-skill actions --------------------------------------------
  ...untrained('acrobatics', 'balance', 'tumble-through'),
  ...trained('acrobatics', 'maneuver-in-flight', 'squeeze'),

  ...trained('arcana', 'borrow-an-arcane-spell'),

  ...untrained('athletics', 'climb', 'force-open', 'grapple', 'high-jump', 'long-jump', 'reposition', 'shove', 'swim', 'trip'),
  ...trained('athletics', 'disarm'),

  ...untrained('computers', 'access-infosphere', 'operate-device'),
  ...trained('computers', 'hack'),

  ...untrained('crafting', 'repair'),
  ...trained('crafting', 'craft', 'identify-alchemy'),

  ...untrained('deception', 'create-a-diversion', 'impersonate', 'lie'),
  ...trained('deception', 'feint'),

  ...untrained('diplomacy', 'gather-information', 'make-an-impression', 'request'),

  ...untrained('intimidation', 'coerce', 'demoralize'),

  ...untrained('medicine', 'administer-first-aid'),
  ...trained('medicine', 'treat-disease', 'treat-poison', 'treat-wounds'),

  ...untrained('nature', 'command-an-animal'),

  ...untrained('performance', 'perform'),

  ...trained('piloting', 'drive', 'navigate', 'plot-course', 'run-over', 'stop', 'stunt', 'take-control'),

  ...trained('society', 'create-forgery'),

  ...untrained('stealth', 'conceal-an-object', 'hide', 'sneak'),

  ...untrained('survival', 'sense-direction'),
  ...trained('survival', 'cover-tracks', 'track'),

  ...untrained('thievery', 'palm-an-object', 'steal'),
  ...trained('thievery', 'pick-a-lock'),

  // ---- Exploration and downtime activities anyone can use --------------
  ...general(
    'analyze-environment', 'avoid-notice', 'defend', 'follow-the-expert', 'hustle', 'investigate',
    'livestream', 'recharge', 'scout', 'search', 'long-term-rest', 'retraining',
  ),
  entry('detect-magic', [], false, { requires: 'spellcasting' }),
  entry('repeat-a-spell', [], false, { requires: 'spellcasting' }),
  entry('sustain-an-effect', [], false, { requires: 'spellcasting' }),
  entry('refocus', [], false, { requires: 'focus' }),
];

export const CATALOG_BY_SLUG = new Map(CATALOG.map((e) => [e.slug, e]));

/** Display order of the config-dialog groups: shared actions, then each skill alphabetically, then general activities. */
export const GROUP_ORDER = { shared: 0, skill: 1, general: 2 };

/* -------------------------------------------- */

/**
 * Does the character meet an entry's non-skill requirement?
 * @param {CatalogEntry} catalogEntry
 * @param {Actor} actor
 */
function meetsRequirement(catalogEntry, actor) {
  switch (catalogEntry.requires) {
    case 'spellcasting':
      return (actor.itemTypes?.spellcastingEntry?.length ?? 0) > 0;
    case 'focus':
      return (actor.system?.resources?.focus?.max ?? 0) > 0;
    default:
      return true;
  }
}

/**
 * Can this character use the action?
 *
 * Untrained actions need the character to *have* one of the skills (always
 * true for the system's own skills; it keeps Starfinder-only skills from
 * leaking in). Trained actions need trained rank or better in one of them.
 *
 * @param {CatalogEntry} catalogEntry
 * @param {Actor} actor  A PF2e/SF2e character.
 */
export function qualifies(catalogEntry, actor) {
  if (!meetsRequirement(catalogEntry, actor)) return false;
  if (!catalogEntry.skills.length) return true;

  const skills = actor.skills ?? {};
  const minRank = catalogEntry.trained ? 1 : 0;
  const lores = Object.values(skills).filter((s) => s?.lore);
  return catalogEntry.skills.some((slug) => {
    if (slug === 'lore') return lores.some((s) => (s.rank ?? 0) >= minRank);
    const skill = skills[slug];
    return !!skill && (skill.rank ?? 0) >= minRank;
  });
}
