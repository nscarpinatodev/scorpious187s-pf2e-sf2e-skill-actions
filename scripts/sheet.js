import { MODULE_ID, FLAGS, SETTINGS } from './constants.js';
import { addSkillActions, removeSkillActions, isSkillAction, wasAddedByModule } from './actions.js';
import { isCollapsed, setCollapsed } from './settings.js';

const loc = (key) => game.i18n.localize(key);
const PANELS = ['encounter', 'exploration', 'downtime'];

/** The sheet's root element, whichever shape the render hook handed us. */
function rootOf(html) {
  return html instanceof HTMLElement ? html : html?.[0] ?? null;
}

function makeButton({ action, icon, label, tooltip }) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.s187sa = action;
  if (tooltip) button.dataset.tooltip = tooltip;
  const i = document.createElement('i');
  i.className = `fa-solid fa-fw ${icon}`;
  button.append(i);
  if (label) button.append(label);
  return button;
}

/** Build the Add / Remove controls and wire them to the actor. */
function makeControls(actor, { withLabel }) {
  const controls = document.createElement('div');
  controls.className = 'controls s187sa-controls';

  const add = makeButton({
    action: 'add',
    icon: withLabel ? 'fa-plus' : 'fa-arrows-rotate',
    label: withLabel ? loc('S187SA.SkillActions') : loc('S187SA.Sheet.Update'),
    tooltip: 'S187SA.Sheet.AddTooltip',
  });
  add.addEventListener('click', async (event) => {
    event.preventDefault();
    event.stopPropagation();
    add.disabled = true;
    try {
      await addSkillActions(actor);
    } finally {
      add.disabled = false;
    }
  });
  controls.append(add);

  if (actor.items.some((i) => i.type === 'action' && wasAddedByModule(i))) {
    const remove = makeButton({ action: 'remove', icon: 'fa-trash', tooltip: 'S187SA.Sheet.RemoveTooltip' });
    remove.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      removeSkillActions(actor);
    });
    controls.append(remove);
  }
  return controls;
}

/* -------------------------------------------- */
/*  Character sheet                             */
/* -------------------------------------------- */

/** Proficiencies tab: an "add skill actions" button on the skills header. */
function injectProficiencyControls(root, actor) {
  const header = root.querySelector('.tab.proficiencies > header, section[data-tab="proficiencies"] > header');
  if (!header || header.querySelector('.s187sa-controls')) return;
  header.append(makeControls(actor, { withLabel: true }));
}

/** Actions tab: gather flagged actions under a collapsible "Skill Actions" header in each panel. */
function buildSkillActionSections(root, actor, editable) {
  for (const panelName of PANELS) {
    const panel = root.querySelector(`.actions-panel[data-tab="${panelName}"]`);
    if (!panel || panel.querySelector('.s187sa-list')) continue;

    const rows = [];
    for (const row of panel.querySelectorAll('li.action[data-item-id]')) {
      const item = actor.items.get(row.dataset.itemId);
      if (!item || item.type !== 'action' || !isSkillAction(item)) continue;
      // An exploration activity the character is currently doing stays in the system's "Active" list.
      if (row.querySelector('[data-action="toggle-exploration"].active')) continue;
      rows.push({ row, name: item.name });
    }
    if (!rows.length) continue;
    rows.sort((a, b) => a.name.localeCompare(b.name, game.i18n.lang));

    const collapsed = isCollapsed(panelName);

    const header = document.createElement('header');
    header.className = 's187sa-header';
    header.classList.toggle('collapsed', collapsed);

    const toggle = document.createElement('a');
    toggle.className = 's187sa-toggle';
    toggle.dataset.tooltip = 'S187SA.Sheet.ToggleTooltip';
    toggle.innerHTML = '<i class="fa-solid fa-fw fa-caret-down"></i>';
    toggle.append(`${loc('S187SA.SkillActions')} `);
    const count = document.createElement('span');
    count.className = 's187sa-count';
    count.textContent = `(${rows.length})`;
    toggle.append(count);
    header.append(toggle);
    if (editable) header.append(makeControls(actor, { withLabel: false }));

    const list = document.createElement('ol');
    list.className = 'actions-list item-list directory-list s187sa-list';
    list.hidden = collapsed;
    for (const { row } of rows) list.append(row);

    toggle.addEventListener('click', (event) => {
      event.preventDefault();
      const nowCollapsed = !header.classList.contains('collapsed');
      header.classList.toggle('collapsed', nowCollapsed);
      list.hidden = nowCollapsed;
      setCollapsed(panelName, nowCollapsed);
    });

    panel.append(header, list);
  }
}

export function onRenderCharacterSheet(sheet, html) {
  const actor = sheet.actor;
  const root = rootOf(html);
  if (!root || actor?.type !== 'character') return;

  const editable = !!sheet.isEditable && actor.isOwner;
  if (editable) injectProficiencyControls(root, actor);
  if (game.settings.get(MODULE_ID, SETTINGS.SEPARATE_SECTION)) buildSkillActionSections(root, actor, editable);
}

/* -------------------------------------------- */
/*  Action item sheet                           */
/* -------------------------------------------- */

/** Details tab of an action: a checkbox to move it in or out of the Skill Actions section. */
export function onRenderItemSheet(sheet, html) {
  const item = sheet.item ?? sheet.document;
  const root = rootOf(html);
  if (!root || item?.type !== 'action' || !item.isEmbedded) return;

  const details = root.querySelector('.tab[data-tab="details"]');
  if (!details || details.querySelector('.s187sa-flag')) return;

  const id = `${MODULE_ID}-${item.id}-skill-action`;
  const group = document.createElement('div');
  group.className = 'form-group s187sa-flag';
  group.innerHTML = `
    <label for="${id}"></label>
    <div class="form-fields"><input type="checkbox" id="${id}" /></div>
    <p class="hint"></p>`;
  group.querySelector('label').textContent = loc('S187SA.Item.ShowInSection');
  group.querySelector('.hint').textContent = loc('S187SA.Item.ShowInSectionHint');

  const input = group.querySelector('input');
  input.checked = isSkillAction(item);
  input.disabled = !sheet.isEditable;
  input.addEventListener('change', (event) => {
    // Ours alone: keep the sheet's own submit-on-change from firing a second update.
    event.stopPropagation();
    item.setFlag(MODULE_ID, FLAGS.SKILL_ACTION, input.checked);
  });

  const deathNote = details.querySelector('[name="system.deathNote"]')?.closest('.form-group');
  if (deathNote) deathNote.before(group);
  else details.prepend(group);
}
