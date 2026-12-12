# Merry Christmas

Turn any website into a Christmas show with one script and one button. No dependencies, no image or audio files, about 37 KB minified.

```html
<script src="merrychristmas.min.js"></script>
<button onclick="return merryChristmas();">Merry Christmas</button>
```

Open `index.html` to see it.

## What happens

- The page dims to a winter night, and **Merry Christmas** is written in lights.
- Snow falls and settles on your real headings, images, buttons and tables. Strings of lights hang from them.
- A nativity stands at the foot of the page under the Star of Bethlehem, beside a village and a Christmas tree.
- **Jingle Bells:** Santa flies over and drops presents. Click one to open it.
- **Silent Night:** the northern lights come out, the wise men arrive, and *Glory to God in the highest* appears.
- **We Wish You a Merry Christmas:** fireworks and a last greeting. Then everything fades and your page is as it was.

The carols are synthesized in the browser, and the lights keep time with them. The show runs about two minutes. Press **Esc** or **End show** to stop early.

Your page is never restyled. Everything is drawn on an overlay that lets clicks pass through, and removing it leaves no trace.

## Options

Pass them in, or set them on the script tag:

```html
<script src="merrychristmas.min.js" data-message="Happy Christmas, Mum" data-snow="2"></script>
```

```js
merryChristmas({ music: '/our-song.mp3', night: 0.8 });
```

| Option | Default | What it does |
|---|---|---|
| `message` | `Merry Christmas` | The words written in lights |
| `blessing` | `Glory to God in the highest` | Written during Silent Night; `false` to skip |
| `music` | built-in carols | URL of your own song, or `false` for silence |
| `volume` | `0.6` | 0 to 1 |
| `night` | `0.95` | How far the page dims, 0 to 1 |
| `snow` | `1` | Amount of snow, 0 to 3 |
| `loop` | `false` | Start over when the music ends |
| `sky`, `lights`, `village`, `tree`, `nativity`, `santa`, `presents`, `controls` | `true` | Turn any part off |

With your own `music`, the show ends when the song does. With `music: false`, it runs until stopped.

## Send it to someone

Add `?merrychristmas` to the address of any page that has the script, and the show starts on load. Browsers block sound until the visitor clicks, so they get a **Turn sound on** button.

`data-autostart` on the script tag does the same for every visit.

## Other calls

`merryChristmas()` starts the show, or stops it if it is running. There are also `merryChristmas.start(options)`, `merryChristmas.stop()` and `merryChristmas.isPlaying()`. The document fires `merrychristmas:start` and `merrychristmas:stop` events.

Add `data-snow` to any element you want snow to settle on.

Visitors who ask their system for reduced motion get still lights, slower snow, and no flying sleigh or fireworks.

## Building

```sh
npx esbuild merrychristmas.js --minify --legal-comments=inline --outfile=merrychristmas.min.js
```

## License

GPL-3.0
