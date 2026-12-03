#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launcherXml, oneColourXml } from './android.js';
import { glowGradient, drawing, moon, shapes, svg } from './moon.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const USAGE = `node cli.js explore [first] [count]   a numbered sheet of moons, out/moons-<first>-<last>.svg
node cli.js svg <number>              one moon as an SVG file, on standard output
node cli.js android <number> <res>    ic_launcher_foreground.xml and ic_moon.xml in an app's res folder
node cli.js build                     the page as one file, out/moons.html`;

const number = (value, fallback) => {
	const v = value === undefined ? fallback : Number(value);
	if (!Number.isInteger(v) || v < 0) {
		console.error(USAGE);
		process.exit(1);
	}
	return v;
};
const save = (path, text) => {
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, text);
	console.log(path);
};

/** Round icons in rows of ten, each with its number and, beside it, the size it has on a phone's home screen. */
export function sheet(numbers, columns = 10) {
	const [w, h] = [164, 136];
	const rows = Math.ceil(numbers.length / columns);
	const cells = numbers.map((i, k) => {
		const art = drawing(moon(i));
		const icon = (x, y, size) => `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="18 18 72 72"><g clip-path="url(#round)">${art}</g></svg>`;
		return (
			`<g transform="translate(${(k % columns) * w + 12} ${Math.floor(k / columns) * h + 12})">${icon(0, 0, 100)}${icon(106, 60, 40)}` +
			`<text x="126" y="20" text-anchor="middle" font-family="system-ui, sans-serif" font-size="15" font-weight="600" fill="#24231D">${i}</text></g>`
		);
	});
	const [W, H] = [columns * w + 12, rows * h + 6];
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${glowGradient()}<clipPath id="round"><circle cx="54" cy="54" r="36"/></clipPath><rect width="${W}" height="${H}" fill="#D9DADF"/>${cells.join('')}</svg>\n`;
}

/** The page with the generator written into it, so it works as a single file. */
function page() {
	const code = readFileSync(join(HERE, 'moon.js'), 'utf8').replace(/^export /gm, '');
	const html = readFileSync(join(HERE, 'index.html'), 'utf8');
	const line = /^\s*import \{[^}]*\} from '\.\/moon\.js';\n/m;
	if (!line.test(html)) throw new Error('index.html no longer imports ./moon.js in one line.');
	return html.replace(line, () => `${code}\n`);
}

const [command, ...args] = process.argv.slice(2);
if (command === 'explore') {
	const [first, count] = [number(args[0], 1), number(args[1], 100)];
	save(join(HERE, `out/moons-${first}-${first + count - 1}.svg`), sheet(Array.from({ length: count }, (_, i) => first + i)));
} else if (command === 'svg') {
	process.stdout.write(svg(moon(number(args[0]))));
} else if (command === 'android' && args[1]) {
	const i = number(args[0]);
	const s = shapes(moon(i));
	save(join(args[1], 'drawable/ic_launcher_foreground.xml'), launcherXml(i, s));
	save(join(args[1], 'drawable/ic_moon.xml'), oneColourXml(i, s));
} else if (command === 'build') {
	save(join(HERE, 'out/moons.html'), page());
} else {
	console.error(USAGE);
	process.exit(1);
}
