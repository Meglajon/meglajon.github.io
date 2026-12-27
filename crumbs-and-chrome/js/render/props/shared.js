// Bits used in more than one room.
export const bark = (k, r, long, o = {}) => k.at(o.x || 0, o.y || 0, o.z || 0, o.ry || 0, 1, () => {
  k.pic('bark', new k.T.CylinderGeometry(r, r * 1.05, long, 14, 1, true), { rx: Math.PI / 2 - (o.rx || 0) }); for (const s of [-1, 1]) k.add(new k.T.CircleGeometry(r, 14).rotateX((-Math.PI / 2) * s).translate(0, (long / 2) * s, 0), 0xd9b27a, { rx: Math.PI / 2 - (o.rx || 0) });
});
