// world.js — nights, the difference pool, and where every detail lives.
// Panel space is 560x420. The right harbor carries the changed variant of
// each chosen difference; the left harbor always shows the true detail.
export const PANEL = { w: 560, h: 420, leftX: 40, rightX: 680, y: 148 };
export const LAMP = { x: 112, y: 96 };

export const DIFFERENCES = [
  { id: 'moon',    label: 'the moon',          x: 498, y: 54,  r: 40 },
  { id: 'lamp',    label: 'the lighthouse lamp', x: 112, y: 96, r: 42 },
  { id: 'flag',    label: 'the lighthouse flag', x: 96, y: 36, r: 36 },
  { id: 'sail',    label: 'the sail',          x: 262, y: 238, r: 52 },
  { id: 'cat',     label: 'the dock cat',      x: 486, y: 352, r: 40 },
  { id: 'lantern', label: 'the pier lantern',  x: 524, y: 262, r: 38 },
  { id: 'window',  label: 'the lit door',      x: 428, y: 214, r: 38 },
  { id: 'barrels', label: 'the barrels',       x: 96,  y: 356, r: 44 },
  { id: 'sign',    label: 'the harbor sign',   x: 392, y: 306, r: 42 },
  { id: 'buoy',    label: 'the night gull',    x: 252, y: 72,  r: 42 },
];

export const NIGHTS = [
  { name: 'First Watch',  seconds: 95, beamSpeed: 0.55, picks: [0, 1, 3, 4, 5, 7] },
  { name: 'Fog Bell',     seconds: 90, beamSpeed: 0.70, picks: [2, 3, 5, 6, 8, 9] },
  { name: 'Low Tide',     seconds: 85, beamSpeed: 0.85, picks: [0, 2, 4, 6, 7, 9] },
  { name: 'Storm Lantern', seconds: 80, beamSpeed: 1.00, picks: [1, 3, 5, 6, 8, 9] },
];

export const TOOLS = [
  { id: 'wide',  name: 'WIDE BEAM',  text: 'The beam cone widens.\nMore details glow x3.' },
  { id: 'tide',  name: 'SLOW TIDE',  text: '+25 seconds of tide\non every later night.' },
  { id: 'flare', name: 'KEEPER FLARE', text: '+2 flares. A flare rings\none hidden difference.' },
];

export function nightDifferences(nightIndex) {
  return NIGHTS[nightIndex].picks.map((i) => ({ ...DIFFERENCES[i], found: false }));
}
