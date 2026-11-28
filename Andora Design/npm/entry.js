const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const htmlEntities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHTML = value => String(value).replace(/[&<>"']/g, character => htmlEntities[character]);
const generalTooltip = undefined;
const buttonVariants = new Set(['regular', 'primary', 'inverse', 'caution', 'text-button']);
const iconInks = ['icon-canvas', 'icon-input', 'button-border', 'text-primary'];
let nextSelectId = 0;

function catalogueAssetURL(file) {
  return catalogueIconURLs[file];
}

function mountMarkup(host, markup) {
  const template = host.ownerDocument.createElement('template');
  template.innerHTML = markup;
  const element = template.content.firstElementChild;
  host.append(element);
  return element;
}

function ensureIconFilters(doc) {
  if (doc.getElementById('andora-ui-icon-filters')) return;
  const filters = iconInks.map(ink =>
    `<filter id="andora-ui-theme-${ink}" color-interpolation-filters="sRGB">
      <feFlood flood-color="var(--${ink})"/>
      <feComposite in2="SourceGraphic" operator="in"/>
    </filter>`
  ).join('');
  doc.body.insertAdjacentHTML('afterbegin',
    `<svg id="andora-ui-icon-filters" width="0" height="0" aria-hidden="true" style="position:absolute"><defs>${filters}</defs></svg>`
  );
}

export function renderButton({ label, variant = 'regular', disabled = false, small = false, submit = false } = {}) {
  if (!buttonVariants.has(variant)) throw new RangeError('Unknown Andora button variant: ' + variant);
  return catalogueButton({ label, title: label, type: variant }, disabled, small, { demo: false, submit });
}

export function renderTag({ label, tone = '' } = {}) {
  const variant = catalogueTagVariants.find(item => item.color === tone);
  if (!variant) throw new RangeError('Unknown Andora tag tone: ' + tone);
  return catalogueTag(variant, false, { label });
}

export function mountInput(host, {
  label, id, placeholder, value, disabled = false, readOnly = false, required = false,
  search = false, invalid = false, clearable = true, size = 'regular'
} = {}) {
  ensureIconFilters(host.ownerDocument);
  const element = mountMarkup(host, catalogueField(search ? 'search' : 'input', disabled, {
    label, id, placeholder, value, readOnly, required, error: invalid, clearable, size
  }));
  const unbind = $('.catalogue-clear', element) ? wireCatalogueField(element) : undefined;
  return {
    element,
    input: $('input', element),
    destroy() {
      unbind?.();
      element.remove();
    }
  };
}

export function mountSelect(host, {
  label = '下拉选择框', options = [], value, placeholder, disabled = false,
  searchable = false, fitOptions = false, size = 'regular', onChange
} = {}) {
  const doc = host.ownerDocument;
  ensureIconFilters(doc);
  let id;
  do {
    id = 'andora-ui-select-' + ++nextSelectId;
  } while (doc.getElementById('select-popup-' + id));
  const element = mountMarkup(host, selectControl(id, label, disabled, { placeholder, size }));
  const portal = doc.createElement('div');
  portal.className = 'andora-ui andora-ui-portal';
  (host.closest('dialog') ?? doc.body).append(portal);
  try {
    const selection = createSelect(element, {
      label, options, onChange, fitOptions, variant: searchable ? 'searchable' : 'single',
      closedArrow: disabled ? 'inside-stroke/cfc49' : 'inside-stroke/1053d',
      portalRoot: portal, assetURL: catalogueAssetURL
    });
    if (value !== undefined) selection.setValue(value);
    return {
      ...selection,
      element,
      destroy() {
        selection.destroy();
        portal.remove();
        element.remove();
      }
    };
  } catch (error) {
    portal.remove();
    element.remove();
    throw error;
  }
}
