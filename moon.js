// One number in, one moon out. Everything is drawn on a 108 × 108 square, the size of an Android icon layer.

export const SIZE = 108;
export const CENTER = SIZE / 2;
/** The moon's radius. Every other length here was chosen against it. */
export const R = 25;

export const COLORS = { night: '#1B1916', moon: '#FFD84D', shade: '#E8B833' };

/** The rules a moon has to follow. Change one, and every number gives a different moon. */
export const RULES = {
	craters: [6, 9],
	// Crater radii. The smallest is about three pixels wide on a 48 px icon.
	radius: [2.2, 6.6],
	// How fast big craters get rare: the number larger than r falls with r^-2, as on the real moon.
	slope: 2,
	// Free space between two craters, and between a crater and the outline.
	gap: 2.2,
	// Free space between a crater and the shade, which has the same colour: one that touches it looks like a bump.
	shadeGap: 1.4,
	// Where a bite's middle may sit, in its own radii from the outline. Further in and it leaves thin horns, further out it's only a dent.
	bite: [-0.35, 0.15],
	bites: [2, 4],
	// Smaller bites look like dirt on the outline.
	smallestBite: 2.7,
	// The face has a crater at least this big, and the outline a bite, so there's something to see from far away.
	big: 4.4,
	// The widest gap between the middles of two bites is at least this share of the outline. Half means: never a triangle around the moon's middle.
	calm: 0.5,
	// The biggest bite is at least this much bigger than the smallest, so they don't look like a set.
	contrast: 1.35,
	// How far the light's circle is pushed to the top left. The rest of the moon is the shade.
	light: [5.2, 7.2]
};

const TAU = 2 * Math.PI;
const between = (random, [low, high]) => low + random() * (high - low);

/** Random numbers that always come out the same for the same seed (mulberry32, by Tommy Ettinger). */
export function randomFrom(seed) {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
	};
}

/** A crater radius between low and high, with the number of craters larger than r falling like r^-slope. */
export function craterRadius(random, [low, high] = RULES.radius, slope = RULES.slope) {
	const a = low ** -slope;
	const b = high ** -slope;
	return (a - random() * (a - b)) ** (-1 / slope);
}

/** A point anywhere on a disc, every spot equally likely. Without the root they would crowd in the middle. */
export function pointOnDisc(random, radius) {
	const d = radius * Math.sqrt(random());
	const angle = random() * TAU;
	return { x: CENTER + d * Math.cos(angle), y: CENTER + d * Math.sin(angle) };
}

/** The gaps between points on a circle, as shares of the whole circle, largest first. */
export function gaps(angles) {
	const a = angles.map((v) => ((v % TAU) + TAU) % TAU).sort((p, q) => p - q);
	return a.map((v, i) => (i + 1 < a.length ? a[i + 1] - v : a[0] + TAU - v) / TAU).sort((p, q) => q - p);
}

const fromCenter = (c) => Math.hypot(c.x - CENTER, c.y - CENTER);
const angleOf = (c) => Math.atan2(c.y - CENTER, c.x - CENTER);

/** Throws the craters, biggest first. One that lands on the outline is a bite. Null when one finds no place. */
function throwCraters(random, rules, light) {
	const count = Math.floor(between(random, [rules.craters[0], rules.craters[1] + 1]));
	const radii = Array.from({ length: count }, () => craterRadius(random, rules.radius, rules.slope)).sort((a, b) => b - a);
	const placed = [];
	for (const r of radii) {
		let spot = null;
		for (let i = 0; i < 300 && !spot; i++) {
			const p = { ...pointOnDisc(random, R + r * rules.bite[1]), r };
			const d = fromCenter(p);
			p.bite = d >= R + r * rules.bite[0];
			const onMoon = p.bite ? r >= rules.smallestBite : d + r + rules.gap <= R && Math.hypot(p.x - light.x, p.y - light.y) + r + rules.shadeGap <= light.r;
			if (onMoon && placed.every((q) => Math.hypot(p.x - q.x, p.y - q.y) >= p.r + q.r + rules.gap)) spot = p;
		}
		if (!spot) return null;
		placed.push(spot);
	}
	return placed;
}

/** Why a throw isn't good enough, or null when it is. */
export function fault(craters, rules = RULES) {
	if (!craters) return 'no room';
	const bites = craters.filter((c) => c.bite);
	if (bites.length < rules.bites[0] || bites.length > rules.bites[1]) return 'number of bites';
	if (bites[0].r < rules.big) return 'no big bite';
	if (craters.find((c) => !c.bite)?.r < rules.big) return 'no big crater';
	if (gaps(bites.map(angleOf))[0] < rules.calm) return 'too even';
	if (bites[0].r / bites.at(-1).r < rules.contrast) return 'same size';
	return null;
}

/**
 * The moon for a number. It throws craters until one throw follows the rules, so the same number always ends
 * at the same moon.
 * @returns {{ seed: number, throws: number, craters: {x: number, y: number, r: number, bite: boolean}[], light: {x: number, y: number, r: number} }}
 */
export function moon(seed, rules = RULES) {
	const random = randomFrom(seed);
	for (let throws = 1; throws <= 5000; throws++) {
		const push = between(random, rules.light) / Math.SQRT2;
		const light = { x: CENTER - push, y: CENTER - push, r: R + 0.4 };
		const craters = throwCraters(random, rules, light);
		if (!fault(craters, rules)) return { seed, throws, craters, light };
	}
	throw new Error(`No moon for ${seed}: the rules are too strict.`);
}

// ── geometry ──

const within = (c, p) => Math.hypot(p.x - c.x, p.y - c.y) < c.r;
const at = (c, angle) => ({ x: c.x + c.r * Math.cos(angle), y: c.y + c.r * Math.sin(angle) });

/** The angles on circle c where it crosses circle o. */
function crossings(c, o) {
	const d = Math.hypot(o.x - c.x, o.y - c.y);
	if (d === 0 || d >= c.r + o.r || d <= Math.abs(c.r - o.r)) return [];
	const toward = Math.atan2(o.y - c.y, o.x - c.x);
	const half = Math.acos((c.r ** 2 + d ** 2 - o.r ** 2) / (2 * c.r * d));
	return [toward - half, toward + half];
}

/**
 * The outline of everything that is inside all of `inside` and outside all of `outside`, as closed loops of arcs.
 * Cut every circle where the others cross it, keep the pieces that border the shape, and join them up.
 */
export function outline(inside, outside) {
	const circles = [...inside.map((c) => ({ ...c, keep: true })), ...outside.map((c) => ({ ...c, keep: false }))];
	const arcs = [];
	for (const c of circles) {
		const others = circles.filter((o) => o !== c);
		const cuts = others.flatMap((o) => crossings(c, o)).map((a) => ((a % TAU) + TAU) % TAU).sort((a, b) => a - b);
		const pieces = cuts.length ? cuts.map((a, i) => [a, i + 1 < cuts.length ? cuts[i + 1] : cuts[0] + TAU]) : [[0, TAU]];
		for (const [from, to] of pieces) {
			if (to - from < 1e-9) continue;
			const middle = at(c, (from + to) / 2);
			if (!others.every((o) => within(o, middle) === o.keep)) continue;
			// A circle we are outside of is walked backwards, so the shape always stays on the same side.
			arcs.push(c.keep ? { c, from, to } : { c, from: to, to: from });
		}
	}
	const loops = [];
	while (arcs.length) {
		const loop = [arcs.shift()];
		const start = at(loop[0].c, loop[0].from);
		for (;;) {
			const end = at(loop.at(-1).c, loop.at(-1).to);
			if (Math.hypot(end.x - start.x, end.y - start.y) < 1e-6) break;
			const next = arcs.findIndex((a) => {
				const p = at(a.c, a.from);
				return Math.hypot(p.x - end.x, p.y - end.y) < 1e-6;
			});
			if (next < 0) throw new Error('The outline does not close.');
			loop.push(...arcs.splice(next, 1));
		}
		loops.push(loop);
	}
	return loops;
}

const n = (v) => String(+v.toFixed(2));

/**
 * Loops of arcs as SVG path data, which is also what Android's vector drawables read. An arc is written as where it
 * ends and its radius, so on a half circle a rounding of 0.005 would move the middle by 0.2. Pieces of up to a third
 * of a turn keep it in place, and a full circle needs no special case.
 */
export function pathData(loops) {
	const arc = ({ c, from, to }) => {
		const pieces = Math.ceil(Math.abs(to - from) / (TAU / 3) - 1e-9);
		return Array.from({ length: pieces }, (_, i) => {
			const end = at(c, from + ((to - from) * (i + 1)) / pieces);
			return `A${n(c.r)},${n(c.r)} 0 0 ${+(to > from)} ${n(end.x)},${n(end.y)}`;
		}).join('');
	};
	return loops
		.map((loop) => {
			const start = at(loop[0].c, loop[0].from);
			return `M${n(start.x)},${n(start.y)}${loop.map(arc).join('')}Z`;
		})
		.join('');
}

/** The three shapes of a moon: `whole` with its bites, the `lit` part with its craters cut out, and both in `one` colour. */
export function shapes({ craters, light }) {
	const disc = { x: CENTER, y: CENTER, r: R };
	const bites = craters.filter((c) => c.bite);
	return {
		whole: pathData(outline([disc], bites)),
		lit: pathData(outline([disc, light], craters)),
		one: pathData(outline([disc], craters))
	};
}

// ── drawing ──

export const GLOW = { radius: 46, strength: 0.34, falloff: 1.8 };

/** The glow's steps from the middle outwards: strongest at the outline, then falling off, quickly at first. */
export function glowStops(steps = 6) {
	const edge = R / GLOW.radius;
	const fall = (t) => GLOW.strength * (1 - t) ** GLOW.falloff;
	return [
		// Behind the moon it only shows through the bites.
		{ offset: 0, opacity: GLOW.strength * 0.85 },
		{ offset: edge - 0.12, opacity: GLOW.strength * 0.85 },
		...Array.from({ length: steps + 1 }, (_, i) => ({ offset: edge + ((1 - edge) * i) / steps, opacity: fall(i / steps) }))
	];
}

export function glowGradient(id = 'glow') {
	const stops = glowStops().map((s) => `<stop offset="${s.offset.toFixed(3)}" stop-color="${COLORS.moon}" stop-opacity="${s.opacity.toFixed(3)}"/>`);
	return `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${CENTER}" cy="${CENTER}" r="${GLOW.radius}">${stops.join('')}</radialGradient>`;
}

/** What goes inside an <svg> with the viewBox 0 0 108 108 and a gradient called `glow`. */
export function drawing(m, glow = 'glow') {
	const s = shapes(m);
	return (
		`<rect width="${SIZE}" height="${SIZE}" fill="${COLORS.night}"/>` +
		`<circle cx="${CENTER}" cy="${CENTER}" r="${GLOW.radius}" fill="url(#${glow})"/>` +
		`<path fill="${COLORS.shade}" d="${s.whole}"/>` +
		`<path fill="${COLORS.moon}" d="${s.lit}"/>`
	);
}

/** A complete SVG file. */
export function svg(m, size = 432) {
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${SIZE} ${SIZE}">${glowGradient()}${drawing(m)}</svg>\n`;
}
