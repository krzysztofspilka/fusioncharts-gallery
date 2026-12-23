# The home page story: the design contract

The home page is a scroll story, "From stardust to thinking machines". It opens on a quotation in the dark, follows the human story in six dated chapters, and ends on Turing's last sentence, the folded sources, and the name. It is always dark, whatever the site's theme. It is slow and quiet: few words, silence between beats, light used as discovery.

Read this before changing the story. A later director's pass should start from the architecture notes at the end.

## The storyline

| Screen | Words | Image | Chart |
| --- | --- | --- | --- |
| Opening | The page's `h1`, "FusionCharts 4.3", then Rosling's quotation | The globe's rim of light rising below, calm stars | None |
| 1. The Earth formed | 4.54 billion years ago. Our story began. Then: "For almost all of that time, no one was there to see it." | Stardust gathers into the Earth as the reader scrolls | None |
| 2. Our species appeared | 300,000 years ago, Jebel Irhoud. Then five short lines, one per column: the Earth formed 4.54 billion years ago; our species, 300,000; writing, over 5,000; the first flight, 123; the Moon, 57 | The globe in firelight | Columns on a logarithmic scale, "How long ago, in years". Each line lights its own column with its age and dims the rest. Five plain gridlines at 100, 10,000, 1 million, 100 million and 10 billion years, with the note "Each line is 100 times further back than the one below it" |
| 3. We took to the sky | 17 December 1903, 120 feet. 66 years later, the Moon. Voyager 1 left in 1977; one light-day away in November 2026. Then Sagan | The Moon appears; Earth pulls back to a dot at the start of Voyager's route; the spacecraft, a small point of light, flies the one smooth route past Jupiter and Saturn and through the heliopause; the Pale Blue Dot beam, with Earth still where the voyage began | None |
| 4. We populate the land | The big number counts with the lights, from 3.0 billion in 1960 to 8.2 billion in 2025; each point of light is three million people | Points of light multiply over the land, with the year beside the globe. Number, year and lights come from one function (`countAt` in `geo.ts`) and the same World Bank series | A thin glowing line over a faint haze, drawn by the scroll through its pinned stretch, with 3 and 6 billion marked and the last point at 8.2 billion |
| 5. We connect | 74% of people are online. In 2005 it was 16% | The night side, dark, then its cities light up | A ring round the globe: the share online. It settles round the globe, holds for most of a screen, and leaves with it |
| 6. Machines learn | 1950, Turing's question. Nobel prizes in 2024 | A glass globe and a network of violet and white | Points on a line of years: six milestones |
| Ending | Turing's last sentence, then the folded Sources line | The globe as a horizon | None. Below the site footer, a huge "FUSIONCHARTS" wordmark closes the page, the full width of the screen, its lower third cut off by the page's bottom edge |

Every chart has a different form, each the one that suits its fact. A chart rises a little out of the mist as it fades in, and never moves towards the reader.

### What was cut, and why

| Cut | Why |
| --- | --- |
| The "fusioncharts 4.3" hero, with its masked cosmos and black-hole lettering | The user asked to open on the quotation instead |
| What the universe is made of, and what a body is made of (two doughnuts) | Abstract, and two doughnuts in a row; the story now starts with the Earth |
| Earth's axis laser, its orbit and the daylight chart | Seasons are not a beat on the timeline |
| Life expectancy, and electricity | Two more rising lines next to the population line; the opening quotation was the life chapter's |
| The Voyager 1 distance chart | A second line next to the population line; Voyager stays as the scene |
| The Sagan "star-stuff", Armstrong, Lovelace and Tukey quotations | Fewer words, more silence |
| The first life on Earth and Newton's Principia as beats | Not confirmed by two independent sources in time; left out rather than shipped thin |

## The numbers and their sources

Every number has two independent sources, read on 23 December 2026. World Bank series are World Development Indicators, last updated 16 December 2026, for the world aggregate.

| Number | Value | First source | Second source |
| --- | --- | --- | --- |
| Age of the Earth | 4.54 billion years, give or take 50 million | USGS, Age of the Earth | Natural History Museum, London |
| Our species | About 300,000 years | Smithsonian Human Origins | Nature, Hublin et al. 2017 (315,000 ± 34,000) |
| Writing | Before 3200 BC, cuneiform, for accounts | British Museum | The Met, "The Origins of Writing" |
| First powered flight | 17 December 1903, 120 feet | Smithsonian National Air and Space Museum (also gives 12 seconds) | US National Park Service |
| People who walked on the Moon | 12, 1969 to 1972 | NASA Science | Royal Museums Greenwich |
| Voyager 1 | Jupiter 5 March 1979, Saturn 12 November 1980, heliopause 25 August 2012, one light-day 18 November 2026 | NASA | LASP; Johns Hopkins APL; The Planetary Society |
| World population | 3.02 billion in 1960; 6 billion passed in 1999; 8 billion in 2023; 8.22 billion in 2025 | World Bank, SP.POP.TOTL (from UN World Population Prospects) | US Census Bureau, 8.09 billion on 1 January 2025 |
| Internet use | 15.7% in 2005, 74.1% in 2025 | World Bank, IT.NET.USER.ZS (from the ITU) | ITU Facts and Figures 2025, 74%; Kepios, 73.9% |
| Milestones in machines that learn | 1950, 1956, 1997, 2016, 2020, 2024 | Computer History Museum; Stanford Encyclopedia; IBM; NobelPrize.org | Nature; BBC; the Dartmouth proposal |

The data live in `src/lib/real-data/story.ts`, shaped like every real-data module, so the site-wide unit test checks them.

## The quotations

Each was checked word for word against a scan or a primary transcript. The page shows the words, the name and the work; the sources section shows the citation.

| Quotation | Who and where | Checked against |
| --- | --- | --- |
| "The world cannot be understood without numbers. But the world cannot be understood with numbers alone." | Hans Rosling, with Ola Rosling and Anna Rosling Rönnlund, *Factfulness*, 2018, chapter 8, p. 192 | Gapminder; Café Hayek |
| "That's here. That's home. That's us." | Carl Sagan, *Pale Blue Dot*, 1994, chapter 1 | The Planetary Society; NASA |
| "We can only see a short distance ahead, but we can see plenty there that needs to be done." | Alan Turing, "Computing Machinery and Intelligence", *Mind* 59 (236), 1950, p. 460 | Oxford Academic; Internet Archive scan |

## Built with

The sources section and the Markdown twin list every library, font and dataset with its licence, from `BUILT_WITH` in `copy.ts`. Software licences are the `license` field of each installed package. Font licences are the packages' own LICENSE files. Data licences are the publishers' terms: the World Bank's default CC BY 4.0, and Natural Earth's public domain. FusionCharts runs under its trial, so the trial notice shows on each chart; the charts keep a bottom margin so it never covers data.

## Look and feel

- **Always dark.** The root carries `data-theme="dark"` and Nova Dark charts. `html:has(.story)` paints the page behind it dark too.
- **Violet underneath everything.** A violet-black sky, a low violet haze, and violet on the key lights. Each chapter adds a muted accent: cold blue for the young Earth, firelight for us, pale blue for space, warm points for people, blue for the network, violet and white for minds.
- **The grade.** The sky shader's last step holds colour back by a fifth and tints the shadows violet, so glows read as accents.
- **Calm stars.** Small, soft and faint. Now and then a bright one glints with a faint cross, on its own cycle of 18 to 42 seconds. No glints under reduced motion.
- **Type.** Bricolage Grotesque for display and Instrument Serif italic for quotations, self-hosted through Fontsource, scoped to the story, with metric-matched fallbacks so nothing moves when they arrive. The quotation face, which the opening needs, is preloaded.
- **Words.** One short line per screen at most. US English, sentence case, never three or more items listed in one sentence, no "·".

## Motion

- **First paint.** The stage's CSS background is the opening frame: a violet-black gradient, calm stars and the globe's rim of light at the foot. The WebGL canvas fades in over it in 1.4 s. The heading fades in first, then the quotation; the scroll cue breathes twice and rests.
- **Scroll.** The director eases the scene between anchors. Things that grow between two screens grow with the scroll: stardust gathering into the Earth, the points of light multiplying, Voyager's flight.
- **Voyager's route.** One smooth curve through Earth, Jupiter, Saturn, the turn out of the plane, the heliopause and the spacecraft today (`voyagerRoute` in `layout.ts`), resampled to 48 evenly spaced points that the shader reads. The spacecraft is drawn on that same curve, so it never leaves the line. The flown stretch is a fine bright line; the stretch ahead, faint dots. The route starts at a fixed point, where Earth sits on every voyage screen, and it appears only once the globe has arrived there.
- **Charts round the globe.** The ring of people online is drawn for the globe's orbit place, and the director moves and scales it to the globe's on-screen centre and radius every frame (`data-follow`), so the two are concentric at every scroll position. Its screen is taller (`hold`), so the pair holds for most of a screen.
- **Reveals.** Words fade up from the dark over 1.8 s, as a class set once by an IntersectionObserver. They use opacity and a small rise only, so the compositor runs them.
- **Pacing.** A chart shows only while its picture is pinned, with time left to fade out before it moves: it is never seen sliding in or out. A chapter's last chart screen is 250svh, so the chart holds still for about a screen. Leaving takes 350 ms, arriving 1.6 s. On wide screens a chart screen's line is sticky beside it. `pace.mjs` in the scratch checks (wheel steps of 100 px) found no chart moving while visible, and at least 24 px clear of the header.
- **The opening globe** turns at 0.1 radians a second, by elapsed time, so it stays smooth at the capped frame rate; it does not turn under reduced motion.
- **Charts.** A chart draws in once and holds still. Its mist thins over 3 s. The population line writes itself in from the left over 4.5 s. Where a chapter's lines each name one item of its chart (`focus` in `copy.ts`), the chart lights that item and dims the rest, so the words and the picture always say the same thing.
- **Reduced motion.** Nothing moves on its own. The scene still follows the scroll, and charts appear drawn.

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
| Island | `Story.tsx` | The stage, the opening, the chapters, the coda, the gallery, the sources and the pause control. It creates the director and passes it the place callback |
| Charts | `StoryCharts.tsx`, `charts.ts` | One component and one configuration per figure kind. `Plot` stops the wheel reaching FusionCharts |
| Layout | `layout.ts` | Where charts and the orbit globe sit, shared by the scene and the charts, and Voyager's route |
| Stage | `engine/stage.ts` | The WebGL context, buffers and textures; `render(scene, input)` draws one frame. It owns resolution and adaptive quality |
| Shaders | `engine/shaders.ts` | `SKY_FRAG` draws the sky, the globe and the named things in one pass, then the grade. `POINTS_VERT` draws every particle: stars, stardust and people, arcs, field lines, Voyager's route and the spacecraft on it |
| Scenes | `engine/scenes.ts` | `SceneState` and `SCENES`: one state per `data-scene` anchor in the page. To change what a screen shows, change its scene |
| Director | `engine/director.ts` | Measures anchors and steps, turns scroll into a blended scene, reports the reader's place, schedules frames within the budget, and lays the HTML labels over the scene |
| Rotator | `engine/rotator.ts` | Drag, inertia and keys for the globe |
| Geography | `engine/geo.ts` | The land map from Natural Earth, and the point sets |
| Twin | `twin.ts` | The Markdown twin at `/index.md`, from the same model |

To add a screen: add it to a chapter's `screens` in `copy.ts` with a new scene key, add that key to `SCENES`, and, if it names a new thing, add a uniform to `SKY_FRAG` and set it in `Stage.render`. Keep to the budget: measure idle CPU with the browser's own process tree, not every Chromium on the machine.

## Tests

`tests/showcase.spec.ts` checks:

- the opening, every chapter's words, and that every chart draws without errors;
- the folded sources with every licence;
- that the story stays dark under the light theme;
- that the wheel scrolls over a chart;
- the idle draw rate;
- reduced motion and the pause control;
- the Markdown twin;
- axe under both site themes.
