// The pieces every screen is made from.

// Builds one element. Text always goes in as text, never as HTML.
export function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  if (props.label) node.setAttribute('aria-label', props.label);
  node.append(...children.flat().filter((child) => child !== null && child !== undefined));
  return node;
}

export const button = (text, className, onclick, label, disabled = false) =>
  el('button', { type: 'button', className, onclick, label, disabled }, text);

// Reads what was typed as a number, or null. Allows a comma for the decimal point.
export function typed(input) {
  const value = Number(input.value.replace(',', '.'));
  return input.value.trim() === '' || Number.isNaN(value) ? null : value;
}
