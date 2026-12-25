/**
 * Every character in the game, drawn as SVG in a 100 x 100 box centred on
 * (0, 0). The same drawings appear on the battlefield and on the menus.
 * Light falls from the upper left throughout.
 */

/** A round body with a shadow that hugs its lower right edge. */
export function ball({ x = 0, y = 0, rx, ry = rx, base, shade }) {
  const at = (degrees) => {
    const angle = (degrees * Math.PI) / 180;
    return `${(x + rx * Math.cos(angle)).toFixed(1)} ${(y + ry * Math.sin(angle)).toFixed(1)}`;
  };
  return `
    <ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${base}"/>
    <path d="M${at(-38)}A${rx} ${ry} 0 0 1 ${at(128)}Q${x + rx * 0.55} ${y + ry * 0.6} ${at(-38)}z" fill="${shade}"/>`;
}

const eyes = (x, y, gap, size = 5) => `
  <circle cx="${x - gap}" cy="${y}" r="${size}" fill="#fff"/>
  <circle cx="${x + gap}" cy="${y}" r="${size}" fill="#fff"/>
  <circle cx="${x - gap + 1}" cy="${y + 1}" r="${size * 0.5}" fill="#1c1420"/>
  <circle cx="${x + gap - 1}" cy="${y + 1}" r="${size * 0.5}" fill="#1c1420"/>`;

const angryBrows = (x, y, gap, colour = '#1c1420') => `
  <path d="M${x - gap - 7} ${y - 4}l12 5M${x + gap + 7} ${y - 4}l-12 5"
        stroke="${colour}" stroke-width="3.5" stroke-linecap="round" fill="none"/>`;

const holly = (x, y, scale = 1) => `
  <g transform="translate(${x} ${y}) scale(${scale})">
    <path d="M-2 0C-8-8-14-3-22-6c1 7-2 9 2 14 7-2 12 1 18-8z" fill="#2f8f4e"/>
    <path d="M2 0C8-8 14-3 22-6c-1 7 2 9-2 14C13 6 8 9 2 0z" fill="#24733e"/>
    <circle cx="-4" cy="1" r="4.5" fill="#d11f3a"/><circle cx="4" cy="1" r="4.5" fill="#b3152e"/>
    <circle cx="0" cy="-5" r="4.5" fill="#e8364f"/><circle cx="-1.5" cy="-6.5" r="1.3" fill="#fff"/>
  </g>`;

const santaHat = (x, y, scale = 1, turn = 0) => `
  <g transform="translate(${x} ${y}) rotate(${turn}) scale(${scale})">
    <path d="M-15 0C-12-20 2-28 20-20c6 3 7 9 5 14-5-6-10-5-10 6z" fill="#d11f3a"/>
    <path d="M4 0c0-9 3-16 11-20 8 1 12 8 10 14-5-6-10-5-10 6z" fill="#a8142c"/>
    <rect x="-19" y="-3" width="37" height="10" rx="5" fill="#fff"/>
    <circle cx="25" cy="-4" r="6" fill="#fff"/>
  </g>`;

const crown = (x, y, scale = 1) => `
  <g transform="translate(${x} ${y}) scale(${scale})">
    <path d="M-20 8l-4-22 12 9 12-16 12 16 12-9-4 22z" fill="#f3b93f"/>
    <path d="M0 8v-29l12 16 12-9-4 22z" fill="#d99a22"/>
    <circle cx="0" cy="1" r="3.5" fill="#d11f3a"/><circle cx="-11" cy="2" r="2.5" fill="#2f8f4e"/>
    <circle cx="11" cy="2" r="2.5" fill="#2f8f4e"/>
  </g>`;

const puddingBody = `
  <ellipse cx="-13" cy="38" rx="10" ry="6" fill="#2f1710"/><ellipse cx="13" cy="38" rx="10" ry="6" fill="#2f1710"/>
  ${ball({ y: 4, rx: 36, base: '#6b3420', shade: '#4d2214' })}
  <g fill="#2f1710"><circle cx="-24" cy="16" r="3"/><circle cx="-6" cy="32" r="3"/><circle cx="24" cy="20" r="3"/><circle cx="10" cy="29" r="2.5"/></g>
  <path d="M-35-4C-34-24-18-34 0-34s34 10 35 30c-3 9-10 8-12 0-2-5-8-4-9 2-1 11-11 11-12 0-1-6-8-6-9 0-2 8-11 9-13 0-2-5-7-4-8 0-3 6-9 4-7-2z" fill="#fff6e5"/>
  <path d="M10-32c14 4 24 13 25 28-3 9-10 8-12 0C22-16 20-25 10-32z" fill="#ead9bd"/>`;

const snowmanBody = `
  ${ball({ y: 22, rx: 26, base: '#fff', shade: '#cfe0f5' })}
  ${ball({ y: -12, rx: 19, base: '#fff', shade: '#cfe0f5' })}
  <path d="M-24 14l-20-12M-36 7l-3-9M24 14l20-12M36 7l3-9" stroke="#6b4329" stroke-width="3.5" stroke-linecap="round" fill="none"/>
  <path d="M-19 1C-8 9 8 9 19 1l2 7C8 16-8 16-21 8z" fill="#2f8f4e"/><path d="M8 9l11-3 5 20-10 3z" fill="#24733e"/>
  <path d="M-1-11l20 5-19 4z" fill="#f07c1f"/>
  <g fill="#1c1420"><circle cy="20" r="2.6"/><circle cy="30" r="2.6"/><circle cx="-8" cy="-17" r="3"/><circle cx="7" cy="-17" r="3"/></g>
  ${angryBrows(0, -22, 5)}`;

const turkeyBody = `
  <g stroke="#4d2a16" stroke-width="1.5">
    <path d="M0 10C-44 18-50-6-42-16c12-4 28 6 42 26z" fill="#d9832e"/><path d="M0 10C44 18 50-6 42-16 30-20 14-10 0 10z" fill="#b8651d"/>
    <path d="M0 10C-36-6-36-30-24-38c12 2 22 20 24 48z" fill="#f3b93f"/><path d="M0 10c36-16 36-40 24-48C12-36 2-18 0 10z" fill="#d99a22"/>
    <path d="M0 10C-14-14-10-40 0-46c10 6 14 32 0 56z" fill="#d9832e"/>
  </g>
  <path d="M-9 36v9m-6 0h10M9 36v9m-4 0h10" stroke="#f3a02c" stroke-width="3.5" stroke-linecap="round"/>
  ${ball({ y: 18, rx: 24, ry: 22, base: '#8a4a2b', shade: '#6b3420' })}
  <circle cy="-8" r="14" fill="#a65a34"/>
  <path d="M-5-4h10l-5 9z" fill="#f3a02c"/><path d="M3 0c6 2 5 12 0 14-3-4-3-10 0-14z" fill="#d11f3a"/>
  ${eyes(0, -11, 6, 4.5)}${angryBrows(0, -16, 5)}`;

export const SPRITES = {
  sprout: `
    ${ball({ rx: 40, base: '#8cc63f', shade: '#5f9a28' })}
    <path d="M0 38C-26 20-30-10-8-34M0 38C24 22 30-8 8-34M-34 14C-22-4-8-8 0-2 10-10 26-4 34 12" fill="none" stroke="#d3eda0" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="-16" cy="-20" rx="9" ry="6" fill="#dff5b4" transform="rotate(-35 -16 -20)"/>`,

  pudding: `${puddingBody}${holly(0, -36, 0.8)}${eyes(0, 12, 10, 6)}${angryBrows(0, 5, 9, '#f3d9b8')}
    <path d="M-8 26q8-7 16 0" stroke="#f3d9b8" stroke-width="3" fill="none" stroke-linecap="round"/>`,

  gingerbread: `
    <g stroke-linecap="round" stroke-width="17"><path d="M-8 6L-32-4M8 6l24-10M-8 24l-10 18M8 24l10 18" stroke="#b5652b"/></g>
    <rect x="-16" y="-6" width="32" height="38" rx="14" fill="#c97a38"/>${ball({ y: -22, rx: 22, base: '#c97a38', shade: '#a5581f' })}
    <path d="M16 6v12a14 14 0 0 1-22 12C8 28 14 20 16 6z" fill="#a5581f"/>
    <path d="M-36-10q4 5 1 10M36-10q-4 5-1 10M-26 39q7-1 11 5M26 39q-7-1-11 5M-9-11q9 7 18 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
    <circle cy="6" r="3.5" fill="#d11f3a"/><circle cy="18" r="3.5" fill="#2f8f4e"/>
    ${eyes(0, -23, 8, 5)}${angryBrows(0, -29, 7, '#fff')}`,

  bauble: `
    <rect x="-8" y="-46" width="16" height="13" rx="3" fill="#f3b93f"/><path d="M0-46v13h8v-10a3 3 0 0 0-3-3z" fill="#d99a22"/>
    ${ball({ y: 4, rx: 38, base: '#e8364f', shade: '#b3152e' })}
    <path d="M-37 20l12-9 12 10 13-10 13 10 12-10 12 9" fill="none" stroke="#ffd980" stroke-width="5" stroke-linejoin="round"/>
    <ellipse cx="-17" cy="-17" rx="9" ry="6" fill="#ffb3bf" transform="rotate(-38 -17 -17)"/>
    ${eyes(0, -3, 11, 7)}${angryBrows(0, -11, 11)}`,

  cracker: `
    <g transform="rotate(-14)">
      <path d="M-24-13L-48-19l5 9-5 5 5 5-5 5 5 5-5 9 24-6zM24-13l24-6-5 9 5 5-5 5 5 5-5 5 5 9-24-6z" fill="#7a1fa2"/>
      <rect x="-25" y="-17" width="50" height="34" rx="6" fill="#9b34c4"/><path d="M-25 5h50v6a6 6 0 0 1-6 6h-38a6 6 0 0 1-6-6z" fill="#7a1fa2"/>
      <path d="M-20-17h7v34h-7zM13-17h7v34h-7z" fill="#f3b93f"/>
      ${eyes(0, -3, 7, 5)}${angryBrows(0, -9, 6)}<path d="M-5 9h10" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
    </g>
    <path d="M-34-26l-4-10M34-32l5-9M0-28v-12" stroke="#ff9d2e" stroke-width="4" stroke-linecap="round"/>`,

  snowman: `${snowmanBody}
    <rect x="-20" y="-32" width="40" height="5" rx="2.5" fill="#1d1b2e"/><rect x="-13" y="-49" width="26" height="19" rx="2" fill="#2c2942"/>
    <path d="M-13-37h26v5h-26z" fill="#d11f3a"/>`,

  snowball: `
    ${ball({ rx: 38, base: '#fff', shade: '#cfe0f5' })}
    <circle cx="-12" cy="-12" r="4" fill="#e3edfa"/><circle cx="6" cy="8" r="5" fill="#e3edfa"/>`,

  elf: `
    <path d="M-10 26l-4 14h-8q0 7 8 7h9l3-19zM10 26l4 14h8q0 7-8 7H5L2 28z" fill="#a8142c"/>
    <path d="M-15 2h30l7 28q-22 9-44 0z" fill="#2f8f4e"/><path d="M4 2h11l7 28q-8 4-18 4z" fill="#24733e"/>
    <path d="M-19 19h38v6h-38z" fill="#1d1b2e"/><rect x="-5" y="17" width="10" height="10" rx="2" fill="#f3b93f"/>
    <path d="M14 7l19-16" stroke="#2f8f4e" stroke-width="9" stroke-linecap="round"/>${ball({ x: 36, y: -13, rx: 10, base: '#fff', shade: '#cfe0f5' })}
    <path d="M-14 7l-14 10" stroke="#2f8f4e" stroke-width="9" stroke-linecap="round"/>
    <path d="M-17-14l-15-5 13 14zM17-14l12-9-9 18z" fill="#e8b88d"/>
    ${ball({ y: -10, rx: 18, base: '#f6cfa8', shade: '#e8b88d' })}
    <path d="M-19-17C-14-34 0-46 16-47 10-38 17-28 19-17q-19-7-38 0z" fill="#d11f3a"/><path d="M6-43l10-4C10-38 17-28 19-17l-10-3C6-30 4-36 6-43z" fill="#a8142c"/>
    <path d="M-20-15q20-8 40 0v5q-20-7-40 0z" fill="#fff"/><circle cx="16" cy="-46" r="4" fill="#f3b93f"/>
    ${eyes(0, -5, 7, 4.5)}<path d="M-6 3q7 5 11-1" stroke="#7a3a1e" stroke-width="2.5" fill="none" stroke-linecap="round"/>`,

  nutcracker: `
    <path d="M-13 26h10v20h-14zM13 26H3v20h14z" fill="#1d1b2e"/>
    <rect x="-17" y="-2" width="34" height="30" rx="4" fill="#d11f3a"/><path d="M5-2h8a4 4 0 0 1 4 4v22a4 4 0 0 1-4 4H5z" fill="#a8142c"/>
    <path d="M-17 1h-7a5 5 0 0 0-5 5v16h9V9h3zM17 1h7a5 5 0 0 1 5 5v16h-9V9h-3z" fill="#a8142c"/>
    <path d="M-29-1h14v7h-14zM15-1h14v7H15z" fill="#f3b93f"/><path d="M-10 4h20M-10 12h20M-10 20h20" stroke="#f3b93f" stroke-width="3" stroke-linecap="round"/>
    <rect x="-15" y="-27" width="30" height="26" rx="4" fill="#f6cfa8"/><path d="M6-27h5a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4H6z" fill="#e8b88d"/>
    <path d="M-17-28v-15q17-9 34 0v15z" fill="#2c2942"/><path d="M6-47q6 1 11 4v15H6z" fill="#1d1b2e"/><path d="M-19-30h38v5h-38z" fill="#f3b93f"/>
    <path d="M-15-8h30l-3 7q-12 8-24 0z" fill="#fff"/><rect x="-8" y="-9" width="16" height="7" fill="#fff" stroke="#1c1420" stroke-width="1.5"/><path d="M-4-9v7M0-9v7M4-9v7" stroke="#1c1420" stroke-width="1.2"/>
    <path d="M-12-11q6-6 12 0 6-6 12 0" fill="none" stroke="#4d2a16" stroke-width="4" stroke-linecap="round"/>${eyes(0, -18, 7, 3.6)}`,

  turkey: `${turkeyBody}${santaHat(-2, -19, 0.62, -8)}`,

  puddingKing: `
    <path d="M-34-18C-44-38-26-36-28-50c12 4 12 12 16 14 0-6 4-11 12-13-2 8 8 8 10 14 5-3 6-9 16-13-2 12 14 14 8 30z" fill="#ff9d2e"/>
    <path d="M-22-22c-6-12 4-12 4-20 7 4 6 8 11 11 2-5 4-7 8-9 0 7 5 8 8 11 3-3 4-6 10-9-1 8 8 9 3 18z" fill="#ffe07a"/>
    ${puddingBody}${eyes(0, 12, 12, 7.5)}${angryBrows(0, 3, 10, '#ffb14a')}
    <path d="M-15 25q15-6 30 0-2 11-15 11t-15-11z" fill="#1c0c08"/><path d="M-11 25l4 5 4-6 3 6 4-6 3 6 4-5" fill="#fff"/>${crown(0, -36, 0.7)}`,

  snowKing: `${snowmanBody}${crown(0, -35, 0.85)}
    <path d="M-9-3q9 6 18 0" stroke="#1c1420" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M42 34V-22" stroke="#9fc4ee" stroke-width="4" stroke-linecap="round"/><path d="M42-36l6 10-6 12-6-12z" fill="#dff0ff" stroke="#7fb0e6" stroke-width="2"/>`,

  turkeyKing: `${turkeyBody}${crown(0, -25, 0.62)}
    <path d="M-20 24q20 12 40 0" stroke="#fff" stroke-width="3" fill="none"/><path d="M-20 24q20 12 40 0l-8 14q-12 6-24 0z" fill="#d11f3a"/>`,

  tree: `
    <ellipse cy="44" rx="27" ry="5" fill="#000" opacity=".16"/><rect x="-5" y="32" width="10" height="13" fill="#6b4329"/>
    <path d="M0-12L34 36q-34 8-68 0z" fill="#2b7a4b"/><path d="M0-12L34 36q-14 4-26 4z" fill="#1f5f3a"/>
    <path d="M0-30L27 12q-27 8-54 0z" fill="#338a56"/><path d="M0-30L27 12q-10 3-20 4z" fill="#24733e"/>
    <path d="M0-48L20-10q-20 7-40 0z" fill="#3c9a62"/><path d="M0-48L20-10q-8 3-15 3z" fill="#2b7a4b"/>
    <path d="M0-48L9-31q-4 5-8 0-4 6-10 1zM-27 12l8-12q5 7 11 3 5 6 11 1 6 4 10-2l14 10q-27 8-54 0zM-34 36l9-12q6 7 12 3 6 6 12 2 7 4 13-1l22 8q-34 8-68 0z" fill="#fff" opacity=".93"/>`,

  tower: `
    <ellipse cy="45" rx="45" ry="6" fill="#23305c" opacity=".28"/>
    <path d="M-32-22h64l5 66q-37 8-74 0z" fill="#c97a38"/><path d="M12-22h20l5 66q-12 3-25 4z" fill="#a5581f"/>
    <path d="M-40-40h16v9h10v-9h28v9h10v-9h16v20q-40 9-80 0z" fill="#d98a45"/><path d="M14-40v9h10v-9h16v20q-10 3-24 4z" fill="#b5652b"/>
    <path d="M-41-23q5 9 9 2 4 13 10 1 5 9 10 0 6 14 12 0 5 9 10 0 6 11 11-1 5 10 10-1 6 6 10-2l1-5q-42 9-84 0z" fill="#fff"/>
    <path d="M-42-42h19q2 5-9 6-12 0-10-6zM-15-42h30q3 5-15 6-18-1-15-6zM23-42h19q2 6-10 6-11-1-9-6z" fill="#fff"/>
    <path d="M-10 47V26a10 10 0 0 1 20 0v21q-10 1-20 0z" fill="#7a3a1e"/><path d="M-10 47V26a10 10 0 0 1 20 0v21" fill="none" stroke="#fff" stroke-width="3"/><circle cx="5" cy="35" r="2" fill="#f3b93f"/>
    <g stroke="#fff" stroke-width="3"><rect x="-28" y="2" width="14" height="15" rx="3" fill="#ffd566"/><rect x="14" y="2" width="14" height="15" rx="3" fill="#ffc240"/><path d="M-21 2v15M21 2v15" stroke-width="2"/></g>
    <g fill="none" stroke="#fff" stroke-width="5"><path d="M-39 45V17q0-7 7-7M39 45V17q0-7-7-7"/></g><g fill="none" stroke="#d11f3a" stroke-width="5" stroke-dasharray="5 6"><path d="M-39 45V17q0-7 7-7M39 45V17q0-7-7-7"/></g>
    <circle cx="-22" cy="28" r="3.5" fill="#d11f3a"/><circle cx="22" cy="28" r="3.5" fill="#2f8f4e"/><circle cx="-24" cy="38" r="3.5" fill="#2f8f4e"/><circle cx="24" cy="38" r="3.5" fill="#d11f3a"/>`,

  cracks: `
    <path d="M-20-16l6 14-9 8 8 12M22 44l-7-12 8-7M3-15l-5 11 8 7-4 9" fill="none" stroke="#54270f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`,

  rubble: `
    <path d="M-34-24l12 0-4 11 7 6-13 5z" fill="#54270f"/><path d="M36 20l-13 5 4 9-9 6 21 4z" fill="#54270f"/>
    <g fill="#c97a38" stroke="#54270f" stroke-width="1.5"><path d="M-46 38l12-5 4 11-14 3zM36 47l5-9 9 4-3 7z"/></g>`,

  robin: `
    <path d="M-30 6l-16-6 6 13z" fill="#6b4329"/><path d="M-5 36v9M8 36v9" stroke="#4d2a16" stroke-width="3.5" stroke-linecap="round"/>
    <ellipse cy="8" rx="32" ry="29" fill="#8a5a36"/><path d="M3-20A32 29 0 0 1 8 36C-10 30-12 0 3-20z" fill="#ea5a2a"/><path d="M8 36.500A32 29 0 0 0 31 14C24 25 16 30 8 36.500z" fill="#f6e3cf"/>
    <path d="M-28 4C-22-8-6-4-2 10-8 22-22 20-28 4z" fill="#6b4329"/><path d="M32-6l16 4-16 6z" fill="#3a2a20"/>
    <circle cx="18" cy="-7" r="5.5" fill="#1c1420"/><circle cx="16" cy="-9" r="2" fill="#fff"/>${santaHat(4, -21, 0.75, -6)}`,

  present: `
    <ellipse cy="43" rx="40" ry="6" fill="#23305c" opacity=".25"/>
    <rect x="-36" y="-14" width="72" height="56" rx="5" fill="#d11f3a"/><path d="M10-14h21a5 5 0 0 1 5 5v46a5 5 0 0 1-5 5H10z" fill="#a8142c"/>
    <rect x="-41" y="-24" width="82" height="18" rx="5" fill="#e8364f"/><path d="M10-24h26a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H10z" fill="#b3152e"/>
    <path d="M-7-24H7v66H-7z" fill="#fff"/><path d="M0-24C-10-48-34-44-30-31c3 8 20 7 30 7zM0-24c10-24 34-20 30-7-3 8-20 7-30 7z" fill="#fff"/><path d="M0-24c-6-12-20-14-21-7 1 5 12 6 21 7zM0-24c6-12 20-14 21-7-1 5-12 6-21 7z" fill="#e3dbe6"/>`,
};

/** Wraps a drawing so that it can be used in a page or as an image. */
export function spriteSvg(name, size = 100) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="-50 -50 100 100" aria-hidden="true">${SPRITES[name]}</svg>`;
}
