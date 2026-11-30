// Small DOM helpers shared by the UI modules.
// The watch* setters remember their last value and only touch the DOM when it changes,
// so widgets can call them every frame without causing style or layout work.

const UNSET = Symbol('unset');

export function el(tag, className, parent) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (parent) parent.append(node);
  return node;
}

export function textEl(tag, className, text, parent) {
  const node = el(tag, className, parent);
  node.textContent = text;
  return node;
}

export function button(className, content, onClick, parent) {
  const node = el('button', className, parent);
  node.type = 'button';
  node.append(content);
  node.addEventListener('click', onClick);
  return node;
}

// Parses our own trusted markup (glyphs, filter defs) into a node.
export function fromMarkup(markup) {
  const template = document.createElement('template');
  template.innerHTML = markup.trim();
  return template.content.firstElementChild;
}

export function watch(apply) {
  let last = UNSET;
  return (value) => {
    if (value === last) return;
    last = value;
    apply(value);
  };
}

export const watchText = (node) => watch((value) => { node.textContent = value; });
export const watchClass = (node, className) => watch((on) => { node.classList.toggle(className, on); });
export const watchStyle = (node, property) => watch((value) => { node.style.setProperty(property, value); });
export const watchHidden = (node) => watch((hidden) => { node.hidden = hidden; });

// Replays a short CSS keyframe animation (e.g. a counter bump) without forcing layout.
export function pulse(node, keyframes, duration = 260) {
  node.animate(keyframes, { duration, easing: 'cubic-bezier(.3,1.6,.5,1)' });
}
