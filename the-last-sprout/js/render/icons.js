import { SPRITES, ball } from './sprites.js';

/**
 * Pictures for the upgrade cards and presents, in the same 100 x 100 box as
 * the characters.
 */
const miniSprout = (x, y, scale) => `<g transform="translate(${x} ${y}) scale(${scale})">${SPRITES.sprout}</g>`;

const star = (x, y, size, fill) => `
  <path transform="translate(${x} ${y}) scale(${size})" fill="${fill}"
        d="M0-10l2.6 6.400L9.5-3.1 4.2 1.4 5.9 8.1 0 4.400l-5.9 3.7 1.7-6.7-5.3-4.5 6.9-.5z"/>`;

const arm = `<path d="M0 0v-38M-9-33l9 8 9-8M-7-20l7 7 7-7"/>`;

export const ICONS = {
  cannon: `
    <path d="M-34 10L18-28l16 22-52 38z" fill="#d11f3a"/><path d="M-26 21l52-38 8 11-52 38z" fill="#a8142c"/>
    <path d="M-20 0l16 22M-4-12l16 22" stroke="#fff" stroke-width="7"/>
    <circle cx="-18" cy="26" r="17" fill="#6b4329"/><circle cx="-18" cy="26" r="8" fill="#f3b93f"/>${miniSprout(34, -26, 0.3)}`,
  rapid: `${miniSprout(26, -20, 0.4)}${miniSprout(0, 0, 0.34)}${miniSprout(-22, 18, 0.28)}
    <path d="M-44 0h16M-20-20h16M-44 34h8" stroke="#5f9a28" stroke-width="5" stroke-linecap="round"/>`,
  heavy: `${miniSprout(0, 2, 0.95)}
    <path d="M-38 0q6 14 10 2 5 18 12 2 6 12 12 0 6 18 13 1 5 12 11-1 6 12 14-5C32-26 18-38 0-38S-34-24-38 0z" fill="#bfe3ff" opacity=".85"/>${eyesOnIce()}`,
  barrels: `
    <g transform="rotate(-24)"><rect x="-10" y="-42" width="20" height="58" rx="5" fill="#d11f3a"/><path d="M-10-28h20M-10-10h20" stroke="#fff" stroke-width="6"/></g>
    <g transform="rotate(24)"><rect x="-10" y="-42" width="20" height="58" rx="5" fill="#e8364f"/><path d="M-10-28h20M-10-10h20" stroke="#fff" stroke-width="6"/></g>
    <circle cy="22" r="20" fill="#6b4329"/><circle cy="22" r="9" fill="#f3b93f"/>`,
  skewer: `
    <path d="M-44 34L42-32" stroke="#d9a066" stroke-width="5" stroke-linecap="round"/><path d="M46-36l-14 3 8 9z" fill="#b5762f"/>
    ${miniSprout(-20, 16, 0.34)}${miniSprout(6, -4, 0.34)}<circle cx="-36" cy="28" r="7" fill="#d11f3a"/>`,
  heart: `
    <path d="M0 40C-50 6-44-34-20-34-8-34-2-26 0-18c2-8 8-16 20-16 24 0 30 40-20 74z" fill="#e8364f"/>
    <path d="M0 40C50 6 44-34 20-34c18 12 12 48-20 74z" fill="#b3152e"/><ellipse cx="-21" cy="-18" rx="8" ry="5" fill="#ffb3bf" transform="rotate(-40 -21 -18)"/>`,
  robin: SPRITES.robin,
  shield: `
    <path d="M0-44l36 12v24C36 18 20 34 0 44-20 34-36 18-36-8v-24z" fill="#4b8fdc"/><path d="M0-44l36 12v24C36 18 20 34 0 44z" fill="#2f6fbd"/>
    <g transform="scale(.62) translate(0 -4)" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none">${snowArms()}</g>`,
  icing: `
    <path d="M-24-30h48L6 34H-6z" fill="#f7efe2"/><path d="M4-30h20L6 34H1z" fill="#dccdb4"/><path d="M-26-40h52v13h-52z" fill="#d11f3a"/>
    <path d="M-7 32h14l-3 9h-8z" fill="#8b93a8"/><path d="M-26 45q8-9 14 0 6-8 12 0 6-8 12 0 6-8 14 0z" fill="#fff" stroke="#dccdb4" stroke-width="2"/>`,
  snowflake: `<g stroke="#4b9be0" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none">${snowArms()}</g><circle r="6" fill="#fff"/>`,
  spring: `
    <path d="M-22 40h44M-20 32L20 24M-20 20L20 12M-20 8L20 0M-20-4l40-8M-20 32q-6-6 0-12M20 24q6-7 0-12M-20 20q-6-6 0-12M20 12q6-7 0-12M-20 8q-6-6 0-12" stroke="#8b93a8" stroke-width="5.5" stroke-linecap="round" fill="none"/>${miniSprout(0, -28, 0.45)}`,
  lights: `
    <path d="M-46-22Q0 18 46-22" fill="none" stroke="#24733e" stroke-width="5"/>
    <g><path d="M-34-12c-10 12-4 24 2 24s12-10 8-22z" fill="#e8364f"/><path d="M-9 0c-6 14 2 26 9 26S14 14 9 0z" fill="#f3b93f"/><path d="M24-10c-4 12 2 22 8 22s12-12 2-24z" fill="#4b8fdc"/></g>
    <path d="M-34-14l10 4M-8-1H8M24-10l10-4" stroke="#24733e" stroke-width="7" stroke-linecap="round"/>`,
  gravy: `
    <path d="M30-14c18-2 18 26-4 26" fill="none" stroke="#dbe2f0" stroke-width="7"/><path d="M-46-20C-34-24-30-14-22-14h52C34 14 20 28 2 28S-26 16-28 4c-4-10-14-14-18-24z" fill="#fff"/>
    <path d="M12-14h18C34 14 20 28 2 28 14 20 16 4 12-14z" fill="#dbe2f0"/><path d="M-24-14h52l-2 8q-24 6-46 0z" fill="#7a3a1e"/><path d="M-14 38h32v5h-32z" fill="#dbe2f0"/><path d="M-46-20c-4 8 0 14-3 20-2 5 6 6 6 0 0-7 2-10 1-19z" fill="#7a3a1e"/>`,
  target: `<circle r="42" fill="#d11f3a"/><circle r="30" fill="#fff"/><circle r="18" fill="#d11f3a"/><circle r="7" fill="#fff"/><path d="M5-5l34-34M30-42l1 12 12 1" stroke="#1d1b2e" stroke-width="5" stroke-linecap="round" fill="none"/>`,
  telescope: `
    <path d="M-42 14l28-16 8 14-28 16z" fill="#6b4329"/><path d="M-16-3L10-18l10 18-26 15z" fill="#8a5a36"/><path d="M6-19l28-16 14 24-28 16z" fill="#f3b93f"/><path d="M13-7l28-16 7 12-28 16z" fill="#d99a22"/>
    <path d="M0 12l-14 32M2 12l16 32" stroke="#4d2a16" stroke-width="5" stroke-linecap="round"/>${star(-24, -28, 1.1, '#f3b93f')}`,
  gingerbread: SPRITES.gingerbread,
  flour: `
    <path d="M-28-30q28-9 56 0l6 68q-34 9-68 0z" fill="#f7efe2"/><path d="M8-34q12 1 20 4l6 68q-10 3-24 4z" fill="#dccdb4"/><path d="M-30-42q30-7 60 0l-2 13q-28-8-56 0z" fill="#dccdb4"/>
    <circle cy="6" r="19" fill="#4aa05f"/><path d="M0-5v22M-11 6h22" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`,
  sherry: `
    <path d="M-24-40h48C24-10 14 2 0 4-14 2-24-10-24-40z" fill="#e6eef8"/><path d="M-22-22h44C19-6 10 2 0 4c-10-2-19-10-22-26z" fill="#b3452a"/><path d="M4-22h18C19-6 10 2 0 4c4-6 5-16 4-26z" fill="#8a2f1b"/>
    <path d="M0 4v32" stroke="#c9d6ea" stroke-width="6"/><path d="M-18 40q18-9 36 0z" fill="#c9d6ea"/>${star(34, -28, 0.9, '#f3b93f')}${star(-36, 2, 0.7, '#f3b93f')}`,
  coin: `${ball({ rx: 38, base: '#c3cbdc', shade: '#98a3bb' })}<circle r="29" fill="none" stroke="#7f8aa3" stroke-width="3"/>${star(0, 1, 2, '#fff')}`,
  flame: `
    <path d="M2-46c4 20 30 30 30 58 0 20-14 32-32 32s-32-12-32-32C-32-6-20-10-18-26c8 4 10 8 12 14 6-8 10-20 8-34z" fill="#ff7a1f"/>
    <path d="M2-12c2 14 16 18 16 34 0 13-8 20-18 20S-18 35-18 22C-18 10-8 4 2-12z" fill="#ffd24a"/>`,
  present: SPRITES.present,
  mug: `
    <path d="M24-6c20-4 20 30-2 28" fill="none" stroke="#b3152e" stroke-width="8"/><path d="M-30-16h56v44q0 12-12 12h-32q-12 0-12-12z" fill="#e8364f"/><path d="M8-16h18v44q0 12-12 12H4q6-6 4-56z" fill="#b3152e"/>
    <ellipse cx="-2" cy="-16" rx="28" ry="8" fill="#5a1430"/><path d="M-14-28q-6-6 0-12t0-10M4-28q-6-6 0-12t0-10" stroke="#a9b8d8" stroke-width="4.5" stroke-linecap="round" fill="none"/>
    <circle cx="-8" cy="-16" r="5" fill="#f3a02c"/><path d="M-22 10h40" stroke="#fff" stroke-width="5" stroke-dasharray="6 6"/>`,
  cracker: SPRITES.cracker,
  globe: `
    <circle cy="-8" r="36" fill="#a9d4f7"/><path d="M-33 8Q0-10 33 8A36 36 0 0 1-33 8z" fill="#fff"/>
    <g transform="translate(0 -8) scale(.5)">${SPRITES.tree}</g><g fill="#fff"><circle cx="-20" cy="-20" r="3"/><circle cx="18" cy="-26" r="3"/><circle cx="22" cy="-6" r="2.5"/><circle cx="-24" cy="-2" r="2.5"/></g>
    <path d="M-20-32q-10 6-12 18" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M-26 24h52l8 20h-68z" fill="#d11f3a"/><path d="M8 24h18l8 20H10z" fill="#a8142c"/>`,
};

function snowArms() {
  return [0, 60, 120, 180, 240, 300].map((turn) => `<g transform="rotate(${turn})">${arm}</g>`).join('');
}

function eyesOnIce() {
  return '<path d="M-20-20l8-8M-8-14l12-12" stroke="#fff" stroke-width="5" stroke-linecap="round"/>';
}

export function iconSvg(name, size = 100) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="-50 -50 100 100" aria-hidden="true">${ICONS[name]}</svg>`;
}
