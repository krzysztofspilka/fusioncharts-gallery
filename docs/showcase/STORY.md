# The Showcase story: the design contract

The Showcase, at `/showcase`, is a scroll story, "From stardust to a pale blue dot". It opens on a quotation in the dark and follows the human story in two dated chapters. It ends on the Pale Blue Dot and Sagan's words, then the folded sources and the name. It is always dark, whatever the site's theme. It is slow and quiet: few words, silence between beats, light used as discovery.

Read this before changing the story. A later director's pass should start from the architecture notes at the end.

## The storyline

The story is two chapters, one long scene each. On 24 December 2026 it ended at the Pale Blue Dot, and the population and machine chapters went. The four-chapter version measured 14,495 px at 1440 × 900 and 13,843 px at 390 × 844, from the opening to the wordmark. Measure the two-chapter page again on the next pass.

| Screen | Words | Image | Chart |
| --- | --- | --- | --- |
| Opening | The page's `h1`, "FusionCharts 4.3", then Rosling's quotation | The globe's rim of light rising below, turning, calm stars | None |
| 1. The Earth formed | 4.54 billion years ago. Our story began. If the Earth's history were one day, everything human would happen just before midnight. Our species would arrive about 6 seconds before midnight | Stardust gathers into the Earth; then the globe in firelight | A FusionCharts linear gauge in two honest linear zooms: the whole day, then the last minute, with "Our species, 5.7 s" marked |
| 2. We reached the Moon | 1969, first steps on another world. At its true size and distance, the Moon is 30 Earth widths away. Voyager 1 is now about 67,000 times as far. Then Sagan | One long, slow pull-back: the Earth shrinks until the Moon fits at its true distance (60.3 Earth radii) and size (27% of the Earth's width), a line tracing out to it labelled 384,400 km; then the Moon goes, and the Earth becomes the Pale Blue Dot, a few pixels in one soft band of sunlight, labelled 14 February 1990, still, behind Sagan's words | A bar chart on one linear scale: the Moon's 384,400 km, too short to see, beside Voyager 1's one light-day, 25.9 billion km |
| Ending | The folded Sources line, below the Pale Blue Dot | The Pale Blue Dot, still | None. The site's footer closes the page, with its huge "FUSIONCHARTS" at the bottom edge |

Every chart has a different form. A chart rises a little out of the mist as it fades in, and never moves towards the reader.

### What was cut, and why

| Cut | Why |
| --- | --- |
| The population chapter, the machines chapter and Turing's closing line | The story now ends on Sagan's "That's here. That's home. That's us." Their datasets and tests went with them |
| The "fusioncharts 4.3" hero, with its masked cosmos and black-hole lettering | The user asked to open on the quotation instead |
| What the universe is made of, and what a body is made of (two doughnuts) | Abstract, and two doughnuts in a row |
| Earth's axis laser, its orbit and the daylight chart | Seasons are not a beat on the timeline |
| Life expectancy, electricity, and the 74% online ring | Halving the story: one chapter about people is enough |
| The log-scale columns of how long ago | A log axis made 4.54 billion and 300,000 look about the same; the one-day clock shows the scale on plain linear zooms |
| The "Our species appeared" chapter and the writing and Moon zooms of the day | Halving the story: the Earth's chapter keeps the day and its last minute; the Moon has its own chapter. The twin's table keeps the whole clock |
| Voyager 1's route past Jupiter and Saturn, through the heliopause | Unclear and fast on screen; the Voyager bar chart tells the distance, and the Pale Blue Dot is now a still |
| The Sagan "star-stuff", Armstrong, Lovelace and Tukey quotations | Fewer words, more silence |
| The first life on Earth and Newton's Principia as beats | Not confirmed by two independent sources in time |

## The numbers and their sources

Every number has two independent sources, read on 23 December 2026. World Bank series are World Development Indicators, last updated 16 December 2026, for the world aggregate.

| Number | Value | First source | Second source |
| --- | --- | --- | --- |
| Age of the Earth | 4.54 billion years, give or take 50 million | USGS, Age of the Earth | Natural History Museum, London |
| Our species | About 300,000 years | Smithsonian Human Origins | Nature, Hublin et al. 2017 (315,000 ± 34,000) |
| Writing | Before 3200 BC, cuneiform, for accounts | British Museum | The Met, "The Origins of Writing" |
| The Pale Blue Dot | Taken by Voyager 1 on 14 February 1990 | NASA | The Planetary Society |
| The Moon's distance | 384,400 km on average | NASA Science, Moon facts; NASA Moon fact sheet (0.3844 million km) | Royal Museums Greenwich |
| The Moon's size | Radius 1,737.4 km, 0.2727 of the Earth's 6,371 km | NASA Moon fact sheet; NASA Earth fact sheet | NASA Science, Moon facts (about 1,740 km, "less than a third of the width of Earth"). A non-NASA second source was not found in time |
| The one-day clock | Our species 5.7 s before midnight; in the twin's table also writing 0.099 s and the Moon 0.0011 s | Years ago ÷ 4.54 billion × 86,400 s | Unit test |
| Voyager 1 against the Moon | One light-day, 299,792.458 km/s × 86,400 s = 25.9 billion km (173.14 AU), reached 18 November 2026; about 67,000 times the Moon's 384,400 km | NASA JPL; NIST (the speed of light, exact) | EarthSky; BIPM; unit test |

The data live in `src/lib/real-data/story.ts`, shaped like every real-data module, so the site-wide unit test checks them.

## The quotations

Each was checked word for word against a scan or a primary transcript. The page shows the words, the name and the work; the sources section shows the citation.

| Quotation | Who and where | Checked against |
| --- | --- | --- |
| "The world cannot be understood without numbers. But the world cannot be understood with numbers alone." | Hans Rosling, with Ola Rosling and Anna Rosling Rönnlund, *Factfulness*, 2018, chapter 8, p. 192 | Gapminder; Café Hayek |
| "That's here. That's home. That's us." | Carl Sagan, *Pale Blue Dot*, 1994, chapter 1 | The Planetary Society; NASA |

## Built with

The sources section and the Markdown twin list every library, font and dataset with its licence, from `BUILT_WITH` in `copy.ts`. Software licences are the `license` field of each installed package. Font licences are the packages' own LICENSE files. Data licences are the publishers' terms: the World Bank's default CC BY 4.0, and Natural Earth's public domain. FusionCharts runs under its trial, so the trial notice shows on each chart; the charts keep a bottom margin so it never covers data.

## Look and feel

- **Always dark.** The root carries `data-theme="dark"` and Nova Dark charts. `html:has(.story)` paints the page behind it dark too.
- **Violet underneath everything.** A violet-black sky, a low violet haze, and violet on the key lights. Each chapter adds a muted accent: cold blue for the young Earth, then pale blue for space. The opening and the ending stay violet.
- **The grade.** The sky shader's last step holds colour back by a fifth and tints the shadows violet, so glows read as accents.
- **Calm stars.** Small, soft and faint. Now and then a bright one glints with a faint cross, on its own cycle of 18 to 42 seconds. No glints under reduced motion.
- **Type.** Bricolage Grotesque for display and Instrument Serif italic for quotations, self-hosted through Fontsource, scoped to the story, with metric-matched fallbacks so nothing moves when they arrive. The quotation face, which the opening needs, is preloaded.
- **Words.** One short line per screen at most. US English, sentence case, never three or more items listed in one sentence, no "·".

## Motion

- **First paint.** The stage's CSS background is the opening frame: a violet-black gradient, calm stars and the globe's rim of light at the foot. The WebGL canvas fades in over it in 1.4 s. The heading fades in first, then the quotation; the scroll cue breathes twice and rests.
- **Scroll.** The director eases the scene between anchors. Things that grow between two screens grow with the scroll: stardust gathering into the Earth, the points of light multiplying, Voyager's flight.
- **The camera.** Between two scenes, a globe's place moves evenly and its size changes evenly in proportion, so a zoom from the whole globe to a dot never rushes at one end. The true-scale scenes carry the place the stage gives the Earth at true scale, so easing in and out never swells the globe on the way. The globe handle publishes the globe's place (`data-view`) for the slow-scroll checks.
- **Reveals.** Words fade up from the dark over 1.8 s, as a class set once by an IntersectionObserver. They use opacity and a small rise only, so the compositor runs them.
- **Pacing.** A chart shows only while its picture is pinned, with time left to fade out before it moves: it is never seen sliding in or out. A chapter's last chart screen is 200svh, so a single chart holds still for about 0.7 of a screen. Leaving takes 350 ms, arriving 1.6 s. On wide screens a chart screen's line is sticky beside it. `pace.mjs` in the scratch checks (wheel steps of 100 px) found no chart moving while visible, and at least 24 px clear of the header.
- **The opening globe** turns at 0.1 radians a second, by elapsed time, so it stays smooth at the capped frame rate; it does not turn under reduced motion.
- **Charts.** A chart draws in once and holds still. Its mist thins over 3 s. Where a chapter's lines each name one item of its chart (`focus` in `copy.ts`), the chart lights that item and dims the rest, so the words and the picture always say the same thing.
- **Reduced motion.** Nothing moves on its own. The scene still follows the scroll, and charts appear drawn.
- **Narrow screens.** Below 1024 px the picture sits high and the words low. The director brings each screen's line of words in and out with the scroll, in the same frame as the scene, so the words and the globe move as one however fast the thumb goes. A line lights and rises a little as it arrives. It rests at the foot of the screen and fades there, so it is never seen anywhere else and stays clear of the chart. With reduced motion the lines still light with the scroll, and nothing rises. Wide screens keep their lines in the flow of the page.
- **A phone's address bar.** The canvas fills the large viewport, and the scene is placed and timed by the small one. So the bar sliding away never moves the story.

## Performance

The budget: idle at the top for 8 seconds, the whole browser at or under 10% CPU and the GPU process at or under 6%; the same mid-story; scrolling at 60 frames a second.

How the stage stays inside it:

- frames are drawn at full rate only while something changes (scroll, drag, the intro, a chapter's bloom);
- ambient motion is capped at 30 frames a second, and at 14 after 6 seconds without input;
- the canvas renders at 1 pixel per CSS pixel on desktop and 0.75 on phones, lower after a run of slow frames, and back up after a long run of fast ones;
- noise comes from a 256-pixel texture at four octaves, and each layer is skipped when it is off;
- no CSS animation runs at rest, and no filter is ever animated.

Measured on an M1 in headless Chromium with the real GPU, each browser's own processes only:

| Size and place | GPU process | Whole browser | Stage draws a second |
| --- | --- | --- | --- |
| 1440 × 900, top, after 8 s idle | 3% | 5% | 14 |
| 1440 × 900, mid-story, after 8 s idle | 3% | 5% | 14 |
| 390 × 844 at 3×, top, after 8 s idle | 3% | 6% | 15 |
| 390 × 844 at 3×, mid-story, after 8 s idle | 2% | 4% | 16 |

Two things cost more than the whole WebGL scene at rest, and are worth guarding. An entrance animation that ends on a filter, even `blur(0)` kept by `fill-mode: both`, leaves the text on a filter layer that is composited again under every frame of the scene: use `backwards`. And any running CSS animation, however small, keeps the compositor drawing every frame: the scroll cue breathes twice and stops by about seven seconds.

Before this work the same top-of-page idle measured 20% in the GPU process and 31% for the whole browser, with 35 running CSS animations and a 2160 × 1350 canvas. Scrolling holds 59 to 60 frames a second.

## Accessibility

- All the words are in the HTML, in reading order. The page has one `h1`; each chapter an `h2`.
- Each chart has a role of `img`, a text alternative, and its data as tables for screen readers.
- The globe is a slider: drag it, or focus it and use the arrow keys; Home turns it back.
- Pause motion is the page's first stop, hidden until a keyboard reaches it, with `aria-pressed`.
- The wheel always scrolls the page over a chart, and touch always does.
- Nothing is clipped at 1440, 1280, 1024 or 390 pixels wide.

## Architecture notes, for the next pass

The story is one React island fed one prop.

| Part | File | What it does |
| --- | --- | --- |
| Words | `copy.ts` | Every word in reading order, the quotations with their citations, and `BUILT_WITH` |
| Model | `model.ts` | Built at build time from the copy and `src/lib/real-data/story.ts`: each chapter's figure, alt text, tables, demos, sources and notes |
| Island | `Story.tsx` | The stage, the opening, the chapters, the sources and the pause control. It creates the director and passes it the place callback |
| Charts | `StoryCharts.tsx`, `charts.ts` | One component and one configuration per figure kind. `Plot` stops the wheel reaching FusionCharts |
| Layout | `layout.ts` | Where charts sit, and the true scale of the Moon (`MOON`, `LUNAR`), shared by the scene and the charts |
| Stage | `engine/stage.ts` | The WebGL context, buffers and textures; `render(scene, input)` draws one frame. It owns resolution and adaptive quality |
| Shaders | `engine/shaders.ts` | `SKY_FRAG` draws the sky, the globe and the named things in one pass, then the grade. `POINTS_VERT` draws every particle: stars, stardust and people, arcs and field lines |
| Scenes | `engine/scenes.ts` | `SceneState` and `SCENES`: one state per `data-scene` anchor in the page. To change what a screen shows, change its scene |
| Director | `engine/director.ts` | Measures anchors and steps, turns scroll into a blended scene, reports the reader's place, schedules frames within the budget, and lays the HTML labels over the scene |
| Rotator | `engine/rotator.ts` | Drag, inertia and keys for the globe |
| Geography | `engine/geo.ts` | The land map from Natural Earth, and the point sets |
| Twin | `twin.ts` | The Markdown twin at `/index.md`, from the same model |

Two scenes go beyond the globe:

- **The Moon at true scale.** Scenes with `lunar` move the Earth to where the whole Earth–Moon gap fits on screen (`LUNAR` and `MOON` in `layout.ts`); the Moon is drawn at 60.3 Earth radii and 27% of the Earth's size, across the screen on wide screens and up it on narrow ones. `trace` draws the line from the Earth to the Moon.

- **The one-day gauge.** The day of 24 hours stays on the screen. At the second line its last minute opens under it as a second gauge, joined by a beam that spreads from midnight, so the reader sees where the minute sits in the day. Both scales read as a clock: 0:00 to 24:00, then 23:59:00 to midnight. A gauge can't write 23:59:20 under its scale, so `DayChart` writes the minute's times itself, over the ticks that FusionCharts drew.

To add a screen: add it to a chapter's `screens` in `copy.ts` with a new scene key, add that key to `SCENES`, and, if it names a new thing, add a uniform to `SKY_FRAG` and set it in `Stage.render`. Keep to the budget: measure idle CPU with the browser's own process tree, not every Chromium on the machine.

## Tests

`tests/showcase.spec.ts` checks:

- the opening, every chapter's words, and that every chart draws without errors;
- the folded sources with every licence;
- that the story stays dark under the light theme;
- that the wheel scrolls over a chart;
- the idle draw rate;
- reduced motion and the pause control;
- on a narrow screen, that a line comes in with the scroll, in step with the globe;
- on a narrow screen with reduced motion, that the lines still light with the scroll, and nothing rises;
- on three phone sizes, that a line is only ever seen at the foot of the screen, clear of the chart;
- that a phone's address bar never moves the scene;
- the Markdown twin;
- axe under both site themes.
