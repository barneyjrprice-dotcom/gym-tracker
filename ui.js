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

// For anything that can't be undone: the first tap says what will happen, the second does it.
export function tapTwice(text, warning, action) {
  const node = button(text, 'plain', () => {
    if (node.classList.contains('red')) return action();
    node.classList.add('red');
    node.textContent = warning;
  });
  return node;
}

export const back = (text, onclick) => el('nav', {}, button(`‹ ${text}`, 'back', onclick));

// The big title, which is also where you rename it. An empty name is ignored.
export function nameBox(value, label, rename) {
  const input = el('input', { id: 'name', className: 'title', type: 'text', value, label, autocomplete: 'off' });
  input.oninput = () => input.value.trim() && rename(input.value.trim());
  input.onfocus = () => input.select();
  input.onkeydown = (event) => { if (event.key === 'Enter') input.blur(); }; // braces matter: returning false would block the key
  return input;
}
