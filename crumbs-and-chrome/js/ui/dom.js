// el('button.big', { onclick }, 'Play') makes a <button class="big">Play</button>.
export function el(tag, props = {}, ...children) {
  const [name, ...classes] = tag.split('.'), node = document.createElement(name || 'div');
  if (classes.length) node.className = classes.join(' ');
  if (props instanceof Node || typeof props !== 'object' || Array.isArray(props) || props === null) { children.unshift(props); props = {}; }
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === false) continue;
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key === 'style') for (const [name, v] of Object.entries(value)) name.startsWith('--') ? node.style.setProperty(name, v) : (node.style[name] = v);
    else if (key in node && typeof value !== 'string') node[key] = value;
    else node.setAttribute(key, value === true ? '' : value);
  }
  node.append(...children.flat(3).filter(c => c !== null && c !== undefined && c !== false));
  return node;
}
export const hexOf = colour => `#${colour.hex.toString(16).padStart(6, '0')}`;
export const placeName = n => `${n}${['th', 'st', 'nd', 'rd'][n % 10 > 3 || (n % 100 > 10 && n % 100 < 14) ? 0 : n % 10]}`;
