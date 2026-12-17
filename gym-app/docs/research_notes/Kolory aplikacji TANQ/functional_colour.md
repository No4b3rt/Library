# Functional colour system for TANQ (status, data viz, muscle highlights, dark-UI palette)

Scope note: Research done 2026-12-17. Many vendor sites (hevyapp.com, help.fitbod.me, muscleandmotion.com, radix-ui.com, unpkg.com) were **not fetchable** from this session's network. Claims about those sites come from **search-engine snippets only** and are marked "(snippet)". Palette hex values from Radix, IBM Carbon, Material and Tableau were pulled **directly from the published packages/source** (npm and GitHub) and are marked "(verified from source)". All contrast ratios, OKLCH values and colour-vision-deficiency (CVD) distances were **computed by me** with `culori` 4.x (WCAG 2.x relative-luminance formula; OKLab Euclidean ΔE; Brettel/Viénot-style full-severity deficiency filters) and `@material/material-color-utilities`. They are marked "(computed)". Hex values I remember but could not confirm are marked "(unverified)".

Current TANQ tokens, read from `web/src/styles.css`: `--bg #0f1012`, `--surface-1 #17181b`, `--surface-2 #1f2125`, `--surface-3 #2a2d32`, `--border #2e3136`, `--text-primary #efefef`, `--text-secondary #9c9c9c`, `--text-muted #6f7378`, `--accent #e76624`, `--accent-ink #17181b`, `--good #0aac23`, `--warn #d28e05`, `--danger #eb6263`. The SVG muscle map (`web/src/lib/figure/MuscleMap.tsx`) uses `base #33363c`, `fill #26282d`, `primary #e76624`, `secondary #f0a77c`.

## 1. How established apps colour workout states (completed set, PR, warning, set types, rest timer)

### Takeaway
Documented conventions are thin. Hevy marks set types with **letters** (W / D / F), and its own site says the drop set is a **"blue D"**. A PR earns a **medal** icon plus a live banner. No vendor documents the colours of completed sets, warm-ups, failures or PRs, so the green-check / gold-PR / yellow-W / red-F scheme is folk convention, not a documented standard. Apple's Activity rings are the only fitness palette with published exact values, and Apple calls them fixed.

### Cited Findings
- Hevy has four set types: normal, warm-up ("W - Warmup set"), drop ("D-Dropset") and failure ("F - Failure set"). You pick one by tapping the set number. (snippet) — [Hevy Help: Set Types Explained](https://help.hevyapp.com/hc/en-us/articles/34896293707927-Set-Types-in-Hevy-Explained-Drop-Sets-Warm-Up-Sets-and-More)
- Hevy: "The automatic rest timer doesn't start if the next set is labeled as a Drop Set, indicated as **blue D** on the left." (snippet) This is the only set-type colour I found documented by a vendor. — [Hevy: Workout set types](https://www.hevyapp.com/features/workout-set-types/)
- Hevy PRs: a live "Personal Record" notification fires when you check off a set, and "a **medal** will appear for the set the PR was achieved". The medal also shows in saved workout details. Set Records do not trigger a medal. Medal colour is not stated. (snippet) — [Hevy Help: Set Records vs Personal Records](https://help.hevyapp.com/hc/en-us/articles/38279531346455-Set-Records-vs-Personal-Records); [Hevy Help: PRs explained](https://help.hevyapp.com/hc/en-us/articles/35649367857175-Personal-Records-PRs-and-Set-Records-Explained-How-They-Work-in-the-Hevy-App)
- Hevy's statistics show "muscles you've trained… highlighted in **blue** on a muscle diagram". Blue is also Hevy's brand accent, so Hevy uses one colour for both. (snippet) — [Hevy: muscle group workout chart](https://www.hevyapp.com/features/muscle-group-workout-chart/)
- Strong lets users tag sets as Warm Up, Failure or Drop Sets. Its colour coding is not documented in any source found. (snippet) — [Strong on App Store](https://apps.apple.com/app/strong/id464254577)
- Jefit offers Warm-up, Drop, Failure and Working set types. — [Jefit blog: Set Types](https://www.jefit.com/blog/set-types-new-in-jefit-customize-your-workouts-with-set-types)
- Apple Activity rings use fixed colours: Move RGB 250,17,79 (`#FA114F`), Exercise RGB 166,255,0 (`#A6FF00`) and Stand RGB 0,255,246 (`#00FFF6`). Apple says ring colours "should never be changed", whether by filters or by changing opacity. — [Apple HIG: Activity rings](https://developer.apple.com/design/human-interface-guidelines/activity-rings)
- Fitbod shows recovery as a 0–100% heat map per muscle group. Below 50% counts as "mostly fatigued". The colours are not named in any source found. (snippet) — [Fitbod blog: muscle recovery](https://fitbod.me/blog/muscle-recovery/); [Fitbod Help: Muscle Recovery](https://help.fitbod.me/hc/en-us/articles/360006269014-Muscle-Recovery)
- Arvo's recovery map has four states: fresh, recovering, fatigued ("red flag") and untrained. It colours fatigued muscles red/orange. (snippet) — [Arvo recovery map](https://arvo.guru/recovery-map)

### Inferences
- The pattern that holds across apps is a **letter plus colour** for each set type (W/D/F). TANQ should keep the letter, since it carries the meaning, and treat colour as secondary. That approach also covers WCAG 1.4.1 (use of colour), because the colour is not the only signal.
- Folk conventions, unverified but widely seen in the genre: completed set = **green** check / green-tinted row; PR = **gold/yellow** trophy or medal; warm-up = **yellow/amber**; failure = **red**; drop = **blue** (Hevy-verified) or **purple**.
- **Conflict for TANQ:** in OKLab, a PR gold like `#ffc53d` and a warm-up amber like `#ffb224` are only ΔE 0.044 apart (computed), which is close to indistinguishable at small sizes. Give PR and warm-up different hues or different forms. One option is warm-up as a muted letter only, and PR as a filled gold badge with a trophy icon.
- **Conflict for TANQ:** red failure/danger sits next to the orange brand accent. Current `--danger #eb6263` vs `--accent #e76624` is ΔE 0.065 (computed), and the hue angles are 23° vs 44° in OKLCH. On small elements they will be confused, and under tritanopia even more so (accent vs a Radix red-9 is ΔE 0.034). Failure and danger therefore need the **letter "F" or an icon**, plus a hue pushed further toward pink-red (OKLCH H ≈ 15–20) and/or lighter.
- Rest timer: no convention found. Using the brand accent for the timer ring/bar is the natural choice, since the timer is the primary live action.

### Gaps
- No source confirms the colours of Hevy's warm-up "W", failure "F", completed-set row or PR medal, or Strong's set-type colours. Verify with screenshots (Mobbin requires login and was not reachable).
- No vendor explains its rationale for state colours.

## 2. Muscle-highlight conventions and whether the UI accent should match the highlight

### Takeaway
Anatomy and exercise tools mostly use **red for the target/primary muscle and a lighter tint (pink) for synergists/secondary**. That is the same structure TANQ uses (orange primary, peach secondary). Hevy, the closest analogue, uses its **brand blue** for trained muscles. That is a precedent for **matching** the highlight to the UI accent. TANQ's current render colours have a real legibility problem: primary and secondary differ almost only in chroma, and the peach is close in luminance to a mid-grey body.

### Cited Findings
- Muscle & Motion colour coding: **red** = target muscle ("the primary muscle that is being focused on and actively worked"); **pink** = synergists ("muscles that assist the target muscle"). (snippet) — [Muscle & Motion: Color coding](https://www.muscleandmotion.com/docs/color-coding/)
- An open-source Vue anatomy component exposes separate primary and secondary highlight colours, both defaulting to `#ff0000`. — [vue-human-muscle-anatomy README](https://unpkg.com/@lucawahlen/vue-human-muscle-anatomy@1.1.0/README.md)
- One source warns that highlight colours vary between anatomy diagrams, so readers should not rely on colour alone. — [Your Health Magazine: identify highlighted muscle](https://yourhealthmagazine.net/article/health-education/how-to-identify-the-function-of-a-highlighted-muscle/)
- Hevy highlights trained muscles in blue (its brand colour), and its statistics depend on the primary and secondary muscles assigned to each exercise. (snippet) — [Hevy: muscle group workout chart](https://www.hevyapp.com/features/muscle-group-workout-chart/)
- Boostcamp's heat map counts a bench-press set as 1 chest set and **0.5 triceps sets**, so secondary muscles get half weight. — [Boostcamp muscle tracker](https://www.boostcamp.app/features/muscle-tracker)
- (computed) TANQ render colours:
  - Render lit `#FF894B` vs secondary peach `#F59E73`: luminance ratio **1.12**, OKLab ΔE **0.051**. Under deuteranopia ΔE is 0.047 and under protanopia 0.065. OKLCH is L75 C0.162 H47 vs L78 C0.119 H47, so the hue is identical, lightness is nearly identical, and only chroma differs.
  - Render shadow `#C25127` vs peach: ratio 2.23.
  - Peach vs an assumed grey body `#b5b5b5`: ratio **1.02**, ΔE 0.119, dropping to 0.087 under deuteranopia. Peach vs `#9a9a9a`: ratio 1.34. In both cases the peach separates from grey by hue alone, and deuteranopes lose much of that hue.
- (computed) TANQ SVG muscle map: primary `#e76624` vs base `#33363c` is 3.65:1. Secondary `#f0a77c` vs base is 6.07:1. Primary vs secondary is 1.66:1 with ΔE 0.149 (0.158 under deuteranopia). The SVG map separates primary from secondary much better than the 3D renders do.

### Inferences
- Red or orange for "worked muscle" reads as "muscle/effort/heat". It also contrasts with neutral grey or skin, because grey has no chroma and any saturated warm hue stands out. Orange is a defensible choice. It is also TANQ's brand hue, and the Hevy precedent (brand colour = muscle colour) supports **matching**: the user learns one "this is you/your work" colour.
- If the highlight matches the accent, it must not be reused for **other** status meanings on the same screen. For example, a "danger" red next to an orange muscle would read as "injured muscle".
- **Recommendation:** make primary vs secondary differ in **lightness**, not just chroma. Target a gap of at least 0.12–0.15 in OKLCH L, or at least about 1.5:1 luminance contrast, between the two highlight colours, and at least about 1.3:1 between secondary and the grey body. Two ways to get there:
  - (a) Primary as a mid orange around L0.62–0.66 (≈ `#d9590e`–`#e76624`), secondary as a pale tint around L0.85–0.88 with C ≈ 0.07, on a body grey around L0.65–0.70.
  - (b) Keep the current lit orange and render secondary at lower opacity with an outline/hatch.
  This is my inference from the computed numbers, not a sourced standard. The grey-body values above are assumptions, so measure the real render body colour.
- Legends (Primary / Secondary) should always label the swatches. Hevy-style text lists of primary/secondary muscles alongside the image cover the colour-only issue.

### Gaps
- MuscleWiki, Visible Body, Strength Level and Fitbod highlight colours could not be verified. No snippets were found, and the sites were not reachable.
- I found no documented rationale (research or vendor) for why red/orange is used for muscles. The "red = muscle tissue" association is inference.
- The real grey-body luminance of the TANQ renders was not measured.

## 3. Dark-UI palette construction (surface ramps, accent lightness, orange accessibility, OKLCH)

### Takeaway
The three main systems agree. Dark surfaces sit at a very low tone (M3 surface = tone 6, containers 4→22). Accents and text on dark should be **lighter and less saturated** than their light-mode versions (M3 primary = tone 80; M2 = "200" tone; Radix step 11 for coloured text). Text placed on a solid accent should be **dark**. TANQ's `#e76624` passes as text or icon on its backgrounds, but **white text on it fails AA (3.32:1)**. The current `--accent-ink #17181b` (5.35:1) is correct.

### Cited Findings
- **Material 3 dark tones** (verified from source, `color_spec_2021.ts`, standard contrast):
  - surface = tone **6**; surface_container_lowest **4**; low **10**; container **12**; high **17**; highest **22**; surface_bright **24**.
  - on_surface **90**; on_surface_variant **80**; outline **60**.
  - primary **80**; on_primary **20**; primary_container **30**; error **80**.
  — [material-color-utilities color_spec_2021.ts](https://github.com/material-foundation/material-color-utilities/blob/main/typescript/dynamiccolor/color_spec_2021.ts)
- (computed with material-color-utilities) The M3 tonal palette for seed `#e76624` (HCT hue 41.8, chroma 66.7, tone 58.6):
  - T6 `#290900`, T10 `#360f00`, T12 `#3d1200`, T17 `#4e1900`, T20 `#581e00`, T22 `#5f2100`, T24 `#672400`, T30 `#7d2d00`
  - T40 `#a43e00`, T50 `#ca510c`, T60 `#ec6927`, T70 `#ff8c58`, T80 `#ffb596`, T90 `#ffdbcd`
  
  The SchemeTonalSpot dark scheme gives:
  - primary `#ffb596`, onPrimary `#552106`, primaryContainer `#71361a`
  - surface `#1a110e`, surfaceContainer `#271e1a`, surfaceContainerHigh `#322824`
  - onSurface `#f1dfd9`, outline `#a08d85`, error `#ffb4ab`
  
  SchemeFidelity dark keeps the brand colour itself as primaryContainer (`#ec6927`) with onPrimaryContainer `#471700`. That is the closest M3 analogue to TANQ's "brand orange button with dark ink".
- **Material (M2) dark-theme guidance:** "Saturated colors also produce optical vibrations against a dark background, which can induce eye strain… desaturated colors can be used as a more legible alternative". Baseline dark uses the 200 tone for primary so it meets 4.5:1 on all elevation surfaces. — [Material Design 2: Dark theme](https://m2.material.io/design/color/dark-theme); the Wear OS guide says saturated colours fail 4.5:1 for body text on dark — [Android Wear OS colour (M2.5)](https://developer.android.com/design/ui/wear/guides/m2-5/styles/color)
- **Radix Colors** 12-step scales: steps 9–10 are for solid backgrounds (10 = hover), step 11 for low-contrast text, step 12 for high-contrast text. — [Radix: understanding the scale](https://radix-ui.com/colors/docs/palette-composition/scales). Dark-scale values (verified from `@radix-ui/colors` 3.0.0 on npm — [package](https://www.npmjs.com/package/@radix-ui/colors)):
  - orangeDark 1–12: `#17120e #1e160f #331e0b #462100 #562800 #66350c #7e451d #a35829 #f76b15 #ff801f #ffa057 #ffe0c2`
  - slateDark: `#111113 #18191b #212225 #272a2d #2e3136 #363a3f #43484e #5a6169 #696e77 #777b84 #b0b4ba #edeef0`
  - greenDark 9/11: `#30a46c` / `#3dd68c`; grassDark 9/11: `#46a758` / `#71d083`
  - amberDark 9/11: `#ffc53d` / `#ffca16`; yellowDark 9: `#ffe629`
  - redDark 9/10/11: `#e5484d` / `#ec5d5e` / `#ff9592`; tomatoDark 9: `#e54d2e`
  - violetDark 9/11: `#6e56cf` / `#baa7ff`; purpleDark 9/11: `#8e4ec6` / `#d19dff`
  - blueDark 9/11: `#0090ff` / `#70b8ff`
  
  TANQ's existing surfaces line up with slateDark: `#17181b` ≈ slate-2 `#18191b`, `#2e3136` = slate-5 exactly.
- **Apple system colours in dark mode** (third-party measured, approximate — Apple publishes them as adaptive tokens, not hex): systemOrange `#FF9F0A`, systemGreen `#32D74B`, systemRed `#FF453A`. The light-mode values are `#FF9500` / `#28CD41` / `#FF3B30`. — [gist: macOS system colours](https://gist.github.com/andrejilderda/8677c565cddc969e6aae7df48622d47c); Apple confirms the system colours adapt to dark mode — [Apple HIG: Color](https://developer.apple.com/design/human-interface-guidelines/color)
- **WCAG thresholds:** 4.5:1 for normal text and 3:1 for large text — [WCAG 2.2 Understanding 1.4.3](https://w3.org/WAI/WCAG22/Understanding/contrast-minimum.html); 3:1 for UI components and graphical objects against adjacent colours — [WCAG 2.2 Understanding 1.4.11](https://w3.org/WAI/WCAG22/Understanding/non-text-contrast)
- (computed) **Contrast of TANQ tokens** (vs `#0f1012` / `#17181b` / `#1f2125` / `#2a2d32`):

| token | vs bg | vs surface-1 | vs surface-2 | vs surface-3 |
|--|--|--|--|--|
| `--accent #e76624` | 5.73 | 5.35 | 4.86 | 4.16 |
| `--good #0aac23` | 6.29 | 5.87 | 5.33 | 4.57 |
| `--warn #d28e05` | 6.90 | 6.43 | 5.84 | 5.01 |
| `--danger #eb6263` | 5.86 | 5.46 | 4.96 | 4.25 |
| `--text-primary #efefef` | 16.56 | 15.44 | 14.02 | 12.02 |
| `--text-secondary #9c9c9c` | 6.93 | 6.47 | 5.87 | 5.03 |
| `--text-muted #6f7378` | 3.99 | **3.72** | **3.38** | **2.89** |
| `--border #2e3136` | 1.46 | 1.36 | 1.24 | 1.06 |

- (computed) **Text on accent:**

| fill | white text | `#111` text |
|--|--|--|
| `#e76624` | **3.32** (fails 4.5) | 5.69 |
| Radix orange-9 `#f76b15` | 2.97 | 6.36 |
| `#ff801f` | 2.51 | 7.52 |
| `#FF894B` | 2.35 | 8.03 |

- (computed) **Accent lightness ramp at constant OKLCH hue 44°** (contrast vs `#17181b`):

| OKLCH L | hex | contrast |
|--|--|--|
| 0.55 | `#c04200` | 3.40 |
| 0.62 | `#d9590e` | 4.55 |
| 0.66 | `#e76624` (current) | 5.35 |
| 0.70 | `#f57334` | 6.24 |
| 0.74 | `#ff7f42` | 7.07 |
| 0.78 | `#ff8c50` | 7.71 |
| 0.84 | `#ffa064` | 8.85 |
| 0.90 | `#ffceb3` | 12.45 |

### Inferences
- `#e76624` (OKLCH L0.66 C0.177) is a good **solid-fill** accent on dark. Keep dark ink on it, which is TANQ's current practice and the M3 on_primary pattern. Do **not** use white labels on orange buttons unless the text is ≥ 18.66 px bold / 24 px regular, and even then 3.32 is marginal.
- For **orange text/links on dark surfaces**, add an `--accent-text` token around L0.74–0.80. Examples: `#ff8c50`, Radix orange-11 `#ffa057` (8.81:1), or M3 T80 `#ffb596`. The base accent falls to 4.16:1 on surface-3, which is below 4.5 for small text.
- `--text-muted #6f7378` fails 4.5:1 on every surface. Use it only for non-essential text, or raise it to about slate-10 `#777b84` or lighter. My estimate is that L ≈ 0.62–0.65 is needed to reach 4.5 on `#1f2125`, so this needs checking.
- `--border #2e3136` is decorative (1.36:1). Input or control borders that identify a component need 3:1 under 1.4.11, or must be identifiable by another cue such as fill.
- Practical construction: anchor neutrals on a slightly cool slate ramp (TANQ already matches Radix slateDark). Generate each functional hue as a short OKLCH ramp with three steps: (1) a dark tinted background around L0.25–0.30 for row tints and badges, (2) a solid fill around L0.62–0.70, and (3) a text/icon colour around L0.78–0.85. That mirrors Radix steps 3 / 9 / 11 and M3 tones 30 / 60 / 80.
- Keep chroma moderate on dark (≤0.18 in OKLCH for large areas) to avoid the "optical vibration" Material warns about. The current accent at C0.177 is at that ceiling, so use it for small and medium elements and use tinted dark backgrounds for big areas.

### Gaps
- I could not open the M3 web docs (material.io), so the tone values come from the official code, not the prose docs. The 2021 spec is the one in code; a newer "2025" spec variant may adjust these values.
- Official Apple hex values do not exist (Apple publishes adaptive tokens, not hex). The numbers above are third-party measurements.

## 4. Data visualisation on dark backgrounds (categorical CVD-safe, sequential heat maps, category count)

### Takeaway
Use at most **6–7 distinct categorical colours** and fold the rest into a grey "Other". With ~10 muscle groups, prefer a **sorted single-hue bar chart** over a pie or donut. If you use colour categories, the **IBM Carbon dark 14** or **Okabe-Ito** sequences (with black swapped for a light grey) are the best-documented starting points. For the weekly calendar heat map, a **single-hue (brand orange) lightness ramp** of 4–6 steps works on dark, with each step about 1.4–1.6:1 apart.

### Cited Findings
- **Okabe-Ito** (CVD-safe): `#E69F00` orange, `#56B4E9` sky blue, `#009E73` bluish green, `#F0E442` yellow, `#0072B2` blue, `#D55E00` vermillion, `#CC79A7` reddish purple, `#000000` black. Popularised by Bang Wong (Nature Methods 2011) and the default of R's `palette.colors()`. — [ConceptViz: Okabe-Ito hex reference](https://conceptviz.app/blog/okabe-ito-palette-hex-codes-complete-reference); [NYU Siegal lab colour palette](https://siegal.bio.nyu.edu/color-palette/)
- **IBM Carbon Charts, dark theme (g90/g100), 14-colour categorical sequence**, verified from `@carbon/charts` 1.27.28 `scss/_color-palette.scss` and resolved through `@carbon/colors` 11.64.0, in order: `#8a3ffc` purple60, `#33b1ff` cyan40, `#007d79` teal60, `#ff7eb6` magenta40, `#fa4d56` red50, `#fff1f1` red10, `#6fdc8c` green30, `#4589ff` blue50, `#d02670` magenta60, `#d2a106` yellow40, `#08bdba` teal40, `#bae6ff` cyan20, `#ba4e00` orange60, `#d4bbff` purple30. Carbon also ships 1-, 2-, 3-, 4- and 5-colour subsets for small series counts. — [@carbon/charts on npm](https://www.npmjs.com/package/@carbon/charts); [Carbon: data-vis colour palettes](https://carbondesignsystem.com/data-visualization/color-palettes/)
- Carbon reports that its dark-theme palette performed better than its light one in accessibility testing. (snippet) — [Carbon Design on Medium](https://medium.com/carbondesign/color-palettes-and-accessibility-features-for-data-visualization-7869f4874fca)
- **Tableau Colorblind 10:** `#006BA4 #FF800E #ABABAB #595959 #5F9ED1 #C85200 #898989 #A2C8EC #FFBC79 #CFCFCF` (verified from source). — [matplotlib tableau-colorblind10.mplstyle](https://github.com/matplotlib/matplotlib/blob/main/lib/matplotlib/mpl-data/stylelib/tableau-colorblind10.mplstyle)
- **How many categories:**
  - EU data-vis guide: seven is "a good maximum" — [data.europa.eu: colour for categories](https://data.europa.eu/apps/data-visualisation-guide/colour-for-categories)
  - Adobe Spectrum: fewer than 6 categorical colours — [Spectrum: colour for data vis](https://spectrum.adobe.com/page/color-for-data-visualization)
  - CARTO: up to 10 unique colours, the rest as a grey "Other" — [CARTO help](https://carto.com/help/building-maps/style-more-than-ten-categories/)
  - Datawrapper: group the smallest pieces into "Other", merge categories, or use small multiples — [Datawrapper: 10 ways to use fewer colors](https://www.datawrapper.de/blog/10-ways-to-use-fewer-colors-in-your-data-visualizations)
  - Research: heuristics range from 5 to 12 categories, and performance drops non-linearly as categories increase — [arXiv 2404.03787](https://arxiv.org/html/2404.03787v2)
- **WCAG 1.4.11 and charts:** each line or coloured shape in a graph is a "graphical object" that should reach 3:1 against the background. Pie slices with visible labels and values can pass without that. — [WCAG 2.2 Understanding 1.4.11](https://w3.org/WAI/WCAG22/Understanding/non-text-contrast); [Calgary 1.4.11 example](https://summit-prd-cdn.calgary.ca/user-experience-design/accessibility/web-content-accessibility-guidelines-2-1/perceivable-principle/1411-non-text-contrast.html)
- **GitHub's contribution heat map** (the reference for calendar heat maps) drew accessibility complaints in dark mode, and GitHub says it iterated on the scale several times. — [GitHub community: contribution chart less accessible](https://github.community/t/contribution-chart-is-less-accessible/148250). A non-official mirror of GitHub's dark CSS shows `#033a16 #196c2e #2ea043 #56d364` (unverified as current). — [mirror CSS](https://github.consilium.europa.eu/assets/dark-bd1cb5575fff.css)
- (computed) Categorical colours vs `#17181b`:
  - Okabe-Ito: blue `#0072B2` = 3.42 (borderline), vermillion 4.59, bluish green 5.19, others 5.8–13.4. **Black is unusable on dark.**
  - Carbon dark 14: lowest are purple60 3.55, teal60 3.56, magenta60 3.54 and orange60 3.53, so all pass 3:1.
  - Tableau CB10: `#595959` = **2.53 (fails)** and `#006BA4` = 3.08 (borderline).
- (computed) **Proposed orange sequential ramp** for the calendar heat map (OKLCH hue 44°, on `#17181b`), with empty days = surface-2/3 grey:

| step | hex | contrast vs `#17181b` |
|--|--|--|
| 1 | `#352118` | 1.17 |
| 2 | `#5b301d` | 1.59 |
| 3 | `#89401e` | 2.38 |
| 4 | `#bd531e` | 3.74 |
| 5 | `#ed6d2e` | 5.77 |
| 6 | `#ff9b6a` | 8.58 |

  Adjacent steps differ by 1.36–1.57:1 in luminance and OKLab ΔE 0.096–0.117, so they are monotonic in lightness and stay readable for CVD users because the scale is lightness-based.

### Inferences
- **Muscle-group distribution (~10 groups):** use a horizontal bar chart sorted by sets, in one colour (accent, or accent plus a muted grey for below-target groups). It reads better than a 10-colour donut and avoids the CVD problem. If a donut or stacked bar is needed, colour the top 5–6 groups and fold the rest into "Other" grey, with direct labels.
- If muscle groups need **stable identity colours** (the same chest colour everywhere), take 6–8 from Carbon dark 14 or Okabe-Ito. Skip any colour too close to the brand orange: Carbon `#ba4e00`, Okabe-Ito `#D55E00` and `#E69F00`, and Tableau `#FF800E` / `#C85200` all clash with `#e76624`. Reserve orange for "you / current / selected".
- **Volume over time / 1RM progress (1–2 series):** the accent orange line or bars for the main series. Add a neutral grey (slate-9/10) for comparison or previous period, and gold `#ffc53d` dots for PR markers, which stay distinct from orange even under deuteranopia (ΔE 0.237, computed).
- **Calendar heat map:** the orange ramp above, 4 or 5 of the 6 steps, with an explicit legend. Show binary "trained / not trained" as filled accent vs empty surface cells. That is clearer than a ramp when most days are 0 or 1 workout.
- Gridlines and axes are decorative and can stay low-contrast. Data marks must reach 3:1 against the chart background.

### Gaps
- I could not open the Carbon or Spectrum web pages to quote their prose rationale. The Carbon values come from the npm source.
- No fitness-app-specific research found on chart colour choices (Hevy, Strong charts).

## 5. Computed contrast and CVD checks for candidate functional colours

### Takeaway
Light, desaturated versions of green, gold, blue and violet all clear 4.5:1 on TANQ's surfaces with room to spare. The real risks are elsewhere:
- **Red vs orange accent** are too similar, in all vision types.
- **Green vs red** collapses under deuteranopia (ΔE 0.053–0.083).
- **Green vs orange accent** also converges under deuteranopia (ΔE ≈ 0.10).

Set state must therefore always carry an icon or letter.

### Cited Findings
- Method and sources of the hex inputs: Radix dark scales ([@radix-ui/colors](https://www.npmjs.com/package/@radix-ui/colors)); Carbon ([@carbon/charts](https://www.npmjs.com/package/@carbon/charts)); Apple ([gist](https://gist.github.com/andrejilderda/8677c565cddc969e6aae7df48622d47c)); WCAG formula ([WCAG 2.2 Understanding 1.4.3](https://w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)). All numbers below are computed with culori.
- (computed) WCAG contrast of candidates:

| candidate | hex | OKLCH | vs `#0f1012` | vs `#17181b` | vs white | `#111` on it |
|--|--|--|--|--|--|--|
| TANQ accent | `#e76624` | L66 C0.177 H44 | 5.73 | 5.35 | 3.32 | 5.69 |
| render lit | `#FF894B` | L75 C0.162 H47 | 8.10 | 7.55 | 2.35 | 8.03 |
| render shadow | `#C25127` | L58 C0.155 H40 | 4.08 | 3.80 | 4.67 | 4.05 |
| secondary peach | `#F59E73` | L78 C0.119 H47 | 9.08 | 8.47 | 2.10 | 9.01 |
| Radix orange-11 | `#ffa057` | L79 C0.143 H56 | 9.44 | 8.81 | 2.02 | 9.37 |
| Radix green-9 | `#30a46c` | L64 C0.133 H158 | 6.03 | 5.62 | 3.16 | 5.98 |
| Radix green-11 | `#3dd68c` | L78 C0.165 H157 | 10.15 | 9.46 | 1.88 | 10.07 |
| Apple green (dark) | `#32D74B` | L77 C0.224 H145 | 9.93 | 9.26 | 1.92 | 9.85 |
| Radix amber-9 (PR gold) | `#ffc53d` | L85 C0.157 H84 | 12.06 | 11.25 | 1.58 | 11.96 |
| Radix red-9 | `#e5484d` | L63 C0.193 H23 | 4.86 | 4.54 | 3.91 | 4.82 |
| Radix red-11 | `#ff9592` | L78 C0.128 H22 | 9.03 | 8.43 | 2.11 | 8.96 |
| Apple red (dark) | `#FF453A` | L66 C0.224 H28 | 5.59 | 5.21 | 3.41 | 5.54 |
| Radix violet-11 | `#baa7ff` | L78 C0.125 H293 | 9.12 | 8.50 | 2.09 | 9.05 |
| Radix purple-11 | `#d19dff` | L78 C0.145 H308 | 9.04 | 8.43 | 2.10 | 8.97 |
| Radix blue-11 | `#70b8ff` | L76 C0.126 H249 | 9.06 | 8.44 | 2.10 | 8.98 |
| Radix violet-9 | `#6e56cf` | L54 C0.179 H288 | 3.53 | 3.29 | 5.39 | 3.50 |
| slate-11 (muted text) | `#b0b4ba` | L77 | 9.14 | 8.52 | 2.08 | 9.07 |

- (computed) OKLab ΔE between key pairs (normal / deuteranopia / protanopia / tritanopia). As a rough guide, about 0.02 is barely noticeable and ≥0.1 is comfortably distinct for small UI marks (my working threshold, not a standard):

| pair | normal | deuter | protan | tritan |
|--|--|--|--|--|
| render lit vs peach | 0.051 | 0.047 | 0.065 | 0.057 |
| accent `#e76624` vs red-9 `#e5484d` | 0.077 | 0.093 | 0.110 | **0.034** |
| accent vs current `--danger #eb6263` | 0.065 | — | — | — |
| accent vs green-9 `#30a46c` | 0.261 | **0.096** | 0.117 | 0.340 |
| green-9 vs red-9 | 0.302 | **0.053** | 0.192 | 0.348 |
| current `--good #0aac23` vs `--danger #eb6263` | 0.332 | **0.065** | — | — |
| green-11 `#3dd68c` vs red `#ff6369` | 0.339 | **0.083** | — | — |
| accent vs amber `#ffc53d` | 0.225 | 0.237 | 0.275 | 0.176 |
| accent vs violet-11 `#baa7ff` | 0.275 | 0.266 | 0.316 | 0.244 |
| accent vs blue-11 `#70b8ff` | 0.312 | 0.269 | 0.320 | 0.339 |
| PR gold `#ffc53d` vs warm-up amber `#ffb224` | **0.044** | — | — | — |

- (computed) Under full deuteranopia the colours shift to: accent `#e76624` → `#a48725`, green `#30a46c` → `#86816f`, red `#e5484d` → `#81744b`, peach `#F59E73` → `#c8b473`. All of them land on a similar olive/khaki axis.

### Inferences
Candidate functional token set for TANQ dark theme. Inferred from the numbers above, to be validated visually:
- **accent** `#e76624` (fill, with `#17181b` ink) / **accent-text** `#ff8c50`–`#ffa057` / **accent-bg** about `#331e0b`–`#462100` (Radix orange-3/4) for selected rows.
- **success / completed set:** text/icon green-11 `#3dd68c`, fill green-9 `#30a46c` with dark ink (5.98:1), row tint about green-3 `#132d21`. Always pair with the ✓ icon. Current `--good #0aac23` passes contrast but is very saturated; the Radix pair is more consistent with a desaturated dark UI.
- **PR / record:** gold `#ffc53d` (amber-9) with dark ink (11.96:1) and a trophy/medal icon. It is strongly distinct from the orange accent in every CVD type, which makes it the safest "special" colour.
- **warning (too big a jump, injury note):** amber/yellow family, for example amber-11 `#ffca16` plus a ⚠ icon. Never warn with red-orange, which reads as accent. If PR uses gold, the warning has to be told apart by its **icon and component style** (inline banner vs badge), because the two hues are nearly the same.
- **danger / failure "F":** shift toward pink-red and lighter, for example red-11 `#ff9592` for text or a red around H15–20, L0.68. Always carry the "F" letter.
- **set types:** W = amber/yellow letter, or a neutral muted letter to avoid clashing with PR gold. D = blue-11 `#70b8ff` (matches Hevy's "blue D") or violet-11 `#baa7ff`. F = red as above. Normal = neutral text.
- **rest timer:** accent.
- **muscle highlights:** match the accent hue (Hevy precedent), but widen the lightness gap between primary and secondary (§2).
- **info / neutral chart comparison:** slate-9/10 greys.

Because green ≈ red ≈ orange under deuteranopia (about 8% of men), no state may be signalled by green-vs-red or green-vs-orange alone. Use the checkmark, the letters, the trophy and the ⚠ icon as the primary carriers.

### Gaps
- The CVD simulations are full-severity (dichromacy) filters. Anomalous trichromacy is milder.
- ΔE thresholds for "distinguishable at small sizes" are my working assumption, not a cited standard.
- None of the proposed tokens have been user-tested on real devices or OLED screens, where very dark tints like `#352118` may crush to black.
