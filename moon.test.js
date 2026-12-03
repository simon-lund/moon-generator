import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CENTER, R, RULES, craterRadius, fault, gaps, moon, outline, pointOnDisc, randomFrom, shapes } from './moon.js';

const numbers = (count) => Array.from({ length: count }, (_, i) => i + 1);
const near = (value, expected, by) => assert.ok(Math.abs(value - expected) <= by, `${value} is not within ${by} of ${expected}`);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('a number always gives the same moon', () => {
	assert.deepEqual(moon(58), moon(58));
	assert.notDeepEqual(moon(58).craters, moon(59).craters);
	// Moon 76 is Moonshot's icon. If this fails, a change gave every number a different moon.
	assert.equal(shapes(moon(76)).whole, MOONSHOT);
});

test('every moon follows the rules', () => {
	for (const m of numbers(1000).map((i) => moon(i))) {
		assert.equal(fault(m.craters), null);
		for (const [i, c] of m.craters.entries()) {
			assert.ok(c.r >= RULES.radius[0] && c.r <= RULES.radius[1]);
			for (const o of m.craters.slice(i + 1)) assert.ok(distance(c, o) >= c.r + o.r + RULES.gap);
			if (!c.bite) {
				assert.ok(distance(c, { x: CENTER, y: CENTER }) + c.r + RULES.gap <= R);
				assert.ok(distance(c, m.light) + c.r + RULES.shadeGap <= m.light.r);
			}
		}
	}
});

test('the outline encloses exactly what is inside the circles we keep and outside the ones we cut', () => {
	const disc = { x: CENTER, y: CENTER, r: R };
	for (const m of numbers(60).map((i) => moon(i))) {
		const inside = [disc, m.light];
		const loops = outline(inside, m.craters);
		// How often the loops wind around a point: each arc adds the angle it sweeps as seen from there.
		const winding = (p) => {
			let sum = 0;
			for (const { c, from, to } of loops.flat()) {
				const steps = 160;
				let last = Math.atan2(c.y + c.r * Math.sin(from) - p.y, c.x + c.r * Math.cos(from) - p.x);
				for (let i = 1; i <= steps; i++) {
					const a = from + ((to - from) * i) / steps;
					const next = Math.atan2(c.y + c.r * Math.sin(a) - p.y, c.x + c.r * Math.cos(a) - p.x);
					sum += ((next - last + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
					last = next;
				}
			}
			return Math.round(sum / (2 * Math.PI)) + 0; // not -0
		};
		const random = randomFrom(m.seed);
		for (let i = 0; i < 150; i++) {
			const p = pointOnDisc(random, R + 4);
			if ([...inside, ...m.craters].some((c) => Math.abs(distance(c, p) - c.r) < 0.02)) continue;
			const expected = inside.every((c) => distance(c, p) < c.r) && m.craters.every((c) => distance(c, p) > c.r);
			assert.equal(winding(p), expected ? 1 : 0, `moon ${m.seed} at ${p.x}, ${p.y}`);
		}
	}
});

test('crater sizes: the number larger than r falls with the square of r', () => {
	const random = randomFrom(1);
	const [low, high] = [1, 1000];
	const radii = Array.from({ length: 400_000 }, () => craterRadius(random, [low, high], 2));
	for (const r of [2, 4, 8]) near(radii.filter((v) => v > r).length / radii.length, r ** -2, 0.003);
});

test('points land evenly on the disc', () => {
	const random = randomFrom(2);
	const points = Array.from({ length: 100_000 }, () => pointOnDisc(random, 10));
	// Half the area lies within 1/√2 of the radius.
	near(points.filter((p) => distance(p, { x: CENTER, y: CENTER }) < 10 / Math.SQRT2).length / points.length, 0.5, 0.006);
});

test('three random bites: how rare an even triangle is', () => {
	const random = randomFrom(3);
	const turn = () => random() * 2 * Math.PI;
	const widest = Array.from({ length: 400_000 }, () => gaps([turn(), turn(), turn()])[0]);
	const share = (match) => widest.filter(match).length / widest.length;
	// The first icon's bites left gaps of 110°, 110° and 140°. No gap over 140°: (3 · 140/360 − 1)² = 1 in 36.
	near(share((g) => g <= 140 / 360), 1 / 36, 0.001);
	// The widest gap is at least half the circle three times out of four.
	near(share((g) => g >= 0.5), 3 / 4, 0.003);
	// On average it takes up 11/18 of the circle, 220°.
	near(widest.reduce((a, b) => a + b) / widest.length, 11 / 18, 0.001);
});

const MOONSHOT =
	'M58.71,78.55A25,25 0 0 1 29.64,48.39A25,25 0 0 1 68.97,33.98A6.4,6.4 0 0 0 68.15,42.78A6.4,6.4 0 0 0 76.91,44A25,25 0 0 1 64.59,76.65A3.1,3.1 0 0 0 60.74,74.79A3.1,3.1 0 0 0 58.71,78.55Z';
