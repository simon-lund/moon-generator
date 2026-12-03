import { CENTER, COLORS, GLOW, SIZE, glowStops } from './moon.js';

const alpha = (opacity) => Math.round(opacity * 255).toString(16).padStart(2, '0').toUpperCase();

/** The foreground of an adaptive icon. The app brings the colours @color/moon and @color/moon_shade. */
export function launcherXml(number, { whole, lit }) {
	const r = GLOW.radius;
	const items = glowStops().map((s) => `                <item android:offset="${s.offset.toFixed(3)}" android:color="#${alpha(s.opacity)}${COLORS.moon.slice(1)}" />`);
	return `<?xml version="1.0" encoding="utf-8"?>
<!-- Moon ${number} from moon-generator (node cli.js android ${number} <res>); don't edit by hand. The craters are holes in the
     lit part, so they show the shade under it. One colour only: ic_moon.xml. -->
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:aapt="http://schemas.android.com/aapt"
    android:width="${SIZE}dp"
    android:height="${SIZE}dp"
    android:viewportWidth="${SIZE}"
    android:viewportHeight="${SIZE}">
    <path android:pathData="M${CENTER - r},${CENTER}a${r},${r} 0 1 0 ${2 * r},0a${r},${r} 0 1 0 ${-2 * r},0Z">
        <aapt:attr name="android:fillColor">
            <!-- The moon's yellow, fading out; a gradient can't fade a colour resource. -->
            <gradient
                android:centerX="${CENTER}"
                android:centerY="${CENTER}"
                android:gradientRadius="${r}"
                android:type="radial">
${items.join('\n')}
            </gradient>
        </aapt:attr>
    </path>
    <path
        android:fillColor="@color/moon_shade"
        android:pathData="${whole}" />
    <path
        android:fillColor="@color/moon"
        android:pathData="${lit}" />
</vector>
`;
}

/** The moon in one colour, for themed icons and notifications: no glow, the craters are true holes. */
export function oneColourXml(number, { one }) {
	return `<?xml version="1.0" encoding="utf-8"?>
<!-- Moon ${number} from moon-generator in one colour, for themed icons and notifications; don't edit by hand. -->
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="${SIZE / 2}"
    android:viewportHeight="${SIZE / 2}">
    <group
        android:translateX="${-SIZE / 4}"
        android:translateY="${-SIZE / 4}">
        <path
            android:fillColor="@android:color/white"
            android:pathData="${one}" />
    </group>
</vector>
`;
}
