// Bits used in more than one room.
export const bark = (k, r, long, o = {}) => k.at(o.x || 0, o.y || 0, o.z || 0, o.ry || 0, 1, () => {
  k.pic('bark', new k.T.CylinderGeometry(r, r * 1.05, long, 14, 1, true), { rx: Math.PI / 2 - (o.rx || 0) }); for (const s of [-1, 1]) k.add(new k.T.CircleGeometry(r, 14).rotateX((-Math.PI / 2) * s).translate(0, (long / 2) * s, 0), 0xd9b27a, { rx: Math.PI / 2 - (o.rx || 0) });
});

// A cushion: a puffy box covered in cloth, or in any other picture from art.js.
export const cushion = (k, w, h, d, tint, o = {}) => {
  const g = new k.T.SphereGeometry(1, 28, 18), p = g.attributes.position, puff = v => Math.sign(v) * Math.abs(v) ** 0.36;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, (puff(p.getX(i)) * w) / 2, (puff(p.getY(i)) * h) / 2, (puff(p.getZ(i)) * d) / 2);
  g.computeVertexNormals(); k.pic(o.wear || 'cloth', g, { ...o, y: (o.y || 0) + h / 2, tint });
};
