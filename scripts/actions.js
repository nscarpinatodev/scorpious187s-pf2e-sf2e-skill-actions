import { MODULE_ID, LEGACY_MODULE_ID, FLAGS, ACTION_PACKS } from './constants.js';
import { CATALOG, CATALOG_BY_SLUG, qualifies } from './catalog.js';
import { isEnabled, getOverrides } from './settings.js';

const loc = (key, data) => (data ? game.i18n.format(key, data) : game.i18n.localize(key));

/* -------------------------------------------- */
/*  Item helpers                                */
/* -------------------------------------------- */

/** Should this item be shown in the Skill Actions section? */
export function isSkillAction(item) {
  const own = item.flags?.[MODULE_ID]?.[FLAGS.SKILL_ACTION];
  if (typeof own === 'boolean') return own;
  return !!item.flags?.[LEGACY_MODULE_ID]?.added;
}

/** Was this item created by this module (or by the original PF2e Skill Actions)? */
export function wasAddedByModule(item) {
  return !!item.flags?.[MODULE_ID]?.[FLAGS.ADDED] || !!item.flags?.[LEGACY_MODULE_ID]?.added;
}

function sluggify(text) {
  const system = game.pf2e?.system?.sluggify;
  if (typeof system === 'function') return system(text);
  return String(text ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

/** The slug an owned item answers to: its own, or one derived from its name. */
function itemSlug(item) {
  return item.system?.slug || sluggify(item._source?.name ?? item.name);
}

/* -------------------------------------------- */
/*  Compendium index                            */
/* -------------------------------------------- */

/** @type {Promise<Map<string, {slug: string, uuid: string, name: string, img: string, traits: string[]}>>|null} */
let indexPromise = null;

/**
 * Catalog slug -> compendium entry, for every catalog action the current
 * system (plus an active Anachronism crossover module) actually ships.
 * Matched on `system.slug`, never on the name, so translated compendiums work.
 */
export function getActionIndex() {
  indexPromise ??= buildActionIndex().catch((err) => {
    indexPromise = null;
    throw err;
  });
  return indexPromise;
}

async function buildActionIndex() {
  const found = new Map();
  for (const packId of ACTION_PACKS[game.system.id] ?? []) {
    const pack = game.packs.get(packId);
    if (!pack) continue;
    const index = await pack.getIndex({ fields: ['system.slug', 'system.traits.value'] });
    for (const row of index) {
      const slug = row.system?.slug;
      if (!slug || found.has(slug) || !CATALOG_BY_SLUG.has(slug)) continue;
      found.set(slug, {
        slug,
        uuid: row.uuid ?? pack.getUuid(row._id),
        name: row.name,
        img: row.img,
        traits: row.system?.traits?.value ?? [],
      });
    }
  }
  return found;
}

/* -------------------------------------------- */
/*  Add / remove                                */
/* -------------------------------------------- */

/**
 * The catalog entries this character should have right now: shipped by the
 * system, switched on by the user, and usable with the character's skills.
 * @param {Actor} actor
 */
export async function getWantedEntries(actor) {
  const index = await getActionIndex();
  const overrides = getOverrides();
  return CATALOG.filter((e) => index.has(e.slug) && isEnabled(e, overrides) && qualifies(e, actor));
}

/**
 * Add every skill action the character can use and does not already have.
 * Safe to run again after training a new skill: only the gaps are filled.
 *
 * @param {Actor} actor                 A PF2e/SF2e character the user owns.
 * @param {object} [options]
 * @param {boolean} [options.notify=true]  Show a notification with the outcome.
 * @returns {Promise<Item[]>} The items that were created.
 */
export async function addSkillActions(actor, { notify = true } = {}) {
  if (actor?.type !== 'character') {
    if (notify) ui.notifications.warn(loc('S187SA.Notify.CharactersOnly'));
    return [];
  }
  if (!actor.isOwner) {
    if (notify) ui.notifications.warn(loc('S187SA.Notify.NotOwner', { name: actor.name }));
    return [];
  }

  const index = await getActionIndex();
  if (!index.size) {
    if (notify) ui.notifications.error(loc('S187SA.Notify.NoCompendium'));
    return [];
  }

  const wanted = await getWantedEntries(actor);

  // Anything the character already owns, however it got there, is left alone.
  const ownedSlugs = new Set();
  const ownedSources = new Set();
  for (const item of actor.items) {
    if (item.type !== 'action') continue;
    ownedSlugs.add(itemSlug(item));
    const source = item._stats?.compendiumSource ?? item.sourceId;
    if (source) ownedSources.add(source);
  }
  const missing = wanted.filter((e) => !ownedSlugs.has(e.slug) && !ownedSources.has(index.get(e.slug).uuid));

  if (!missing.length) {
    if (notify) ui.notifications.info(loc('S187SA.Notify.UpToDate', { name: actor.name }));
    return [];
  }

  const documents = await Promise.all(missing.map((e) => fromUuid(index.get(e.slug).uuid)));
  const data = documents.filter(Boolean).map((doc) => {
    const source = game.items.fromCompendium(doc, { clearFolder: true, clearSort: true, keepId: false });
    foundry.utils.setProperty(source, `flags.${MODULE_ID}`, { [FLAGS.SKILL_ACTION]: true, [FLAGS.ADDED]: true });
    return source;
  });

  const created = await actor.createEmbeddedDocuments('Item', data);
  if (notify) ui.notifications.info(loc('S187SA.Notify.Added', { count: created.length, name: actor.name }));
  return created;
}

/**
 * Delete the actions this module (or the original PF2e Skill Actions) added.
 * Actions the user created or flagged by hand are never touched.
 *
 * @param {Actor} actor
 * @param {object} [options]
 * @param {boolean} [options.confirm=true]  Ask before deleting.
 * @param {boolean} [options.notify=true]
 * @returns {Promise<number>} How many items were deleted.
 */
export async function removeSkillActions(actor, { confirm = true, notify = true } = {}) {
  if (!actor?.isOwner) return 0;
  const ids = actor.items.filter((i) => i.type === 'action' && wasAddedByModule(i)).map((i) => i.id);
  if (!ids.length) {
    if (notify) ui.notifications.info(loc('S187SA.Notify.NothingToRemove', { name: actor.name }));
    return 0;
  }

  if (confirm) {
    const proceed = await foundry.applications.api.DialogV2.confirm({
      window: { title: loc('S187SA.Remove.Title') },
      content: `<p>${loc('S187SA.Remove.Content', { count: ids.length, name: foundry.utils.escapeHTML(actor.name) })}</p>`,
      rejectClose: false,
    });
    if (!proceed) return 0;
  }

  await actor.deleteEmbeddedDocuments('Item', ids);
  if (notify) ui.notifications.info(loc('S187SA.Notify.Removed', { count: ids.length, name: actor.name }));
  return ids.length;
}
