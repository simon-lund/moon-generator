<img src="moon-76.svg" width="160" alt="Moon 76: a yellow moon with a glow, craters and two bites out of its outline">

# Moon generator

A number goes in, a cheesy little moon comes out. The same number always gives the same moon.

[Try it](https://simon-lund.com/demos/moon-generator.html) · [How it works](https://simon-lund.com/blog/1wd74dq/say-cheese-a-moon-for-every-number)

It needs Node 20 or newer and nothing else.

```sh
node cli.js svg 76 > moon.svg       # one moon
node cli.js explore                 # a sheet of the first hundred, out/moons-1-100.svg
node cli.js android 76 <res folder> # the two drawables for an Android icon
node cli.js build                   # the page as a single file, out/moons.html
node --test
```

`moon.js` is the whole generator: it throws craters, throws again until they follow the `RULES`, and draws the result as
arcs. Changing a rule gives every number a different moon, so the tests pin number 76, the icon of the camera app this
was made for.

The Android files expect the colours `@color/moon` (`#FFD84D`) and `@color/moon_shade` (`#E8B833`). `ic_moon.xml` goes into
the icon's `<monochrome>` layer with an inset of 25 %.

Written with Claude. MIT licensed. The random numbers come from mulberry32 by Tommy Ettinger.
