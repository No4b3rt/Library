# Colour systems of dedicated strength-training / gym-logging apps (state as of Dec 2026)

Research context: input for the palette of TANQ (Polish Hevy-like gym-logging PWA, dark theme, current accent orange #e76624, 3D exercise animations with worked muscles in orange).

Method note / limitations (important for the report writer):
- This session's network blocked direct fetches of almost all vendor sites (hevyapp.com, strong.app, fitbod.me, jefit.com, boostcamp.app, lyfta.app, strengthlog.com, alphaprogression.com, setgraph.app), Mobbin, and the App Store/iTunes API. So website CSS could NOT be scraped and app icons could NOT be colour-sampled.
- Hex values come from three tiers, labelled throughout:
  - **[VERIFIED-SOURCE]** read directly from the app's own source code (only possible for Liftosaur, which is open source) or from the Simple Icons dataset (raw GitHub JSON, which records the brand's official colour with a source URL).
  - **[AGGREGATOR]** Brandfetch listings (auto-extracted from the brand's website/logo; not an official brand guide, can be stale).
  - **[DESCRIBED]** colour named in words by an official page or a review, without a hex value.
- No hex below is "estimated from screenshots"; where only a colour name was found, no hex is invented.

---

## 1. Per-app teardown: theme, backgrounds, accent, icon, semantic colours

### Takeaway
The category leaders split into a **blue camp** (Hevy #267FE8, JEFIT #3179FF, Strong's dark-teal/blue look, Liftosaur's links/muscle map) and a **red/pink camp** (Fitbod #F2305A), with outliers in purple (Liftosaur's primary button #8356F6, Setgraph highlights) and gold/yellow (Boostcamp). Almost all are dark-mode capable with near-black or black backgrounds; none of the major loggers uses orange as its primary brand colour.

### Cited Findings

**Hevy**
- Brandfetch's listing for hevyapp.com gives the main brand colour as **#267FE8** ("Royal Blue"), with **#C7FDA0** ("Reef", a pale lime) and **#000000** as the other palette colours [AGGREGATOR] — [Brandfetch – Hevy](https://brandfetch.com/hevyapp.com)
- A separate Brandfetch entry for hevy.com lists **#008CFF** ("Azure Radiance"); the two entries conflict, and hevyapp.com is the app's real domain, so #267FE8 is the more relevant value [AGGREGATOR] — [Brandfetch – hevy.com](https://brandfetch.com/hevy.com)
- Simple Icons (curated open-source brand-colour dataset) records Hevy's official icon colour as **#000000**, sourced from https://www.hevyapp.com — i.e. the wordmark/logo is used in black, the blue is a UI/brand accent [VERIFIED-SOURCE] — [Simple Icons data JSON](https://raw.githubusercontent.com/simple-icons/simple-icons/develop/data/simple-icons.json)
- Hevy's own gym-progress feature page says the muscle-distribution view shows a muscle diagram with trained areas highlighted **in blue**, and the calendar highlights workout days in blue [DESCRIBED] — [Hevy – Gym progress](https://www.hevyapp.com/features/gym-progress/) (via search summary; page not directly fetchable)
- Dark mode is supported (App Store release notes mention "a smoother dark mode experience"); share-image backgrounds can be transparent, light or dark — [Hevy App Store](https://apps.apple.com/us/app/hevy-workout-tracker-gym-log/id1458862350?platform=mac); [Hevy – Track workouts](https://www.hevyapp.com/features/track-workouts/)
- An App Store reviewer asked for the "ability to do some accent color changes", implying the accent is fixed (not user-themable) — [Hevy App Store](https://apps.apple.com/us/app/hevy-workout-tracker-gym-log/id1458862350?platform=mac)
- Set types: Warm-up, Normal, Failure ("F"), Drop set ("D"). Hevy's own page says a drop set is "indicated as **blue D** on the left" [DESCRIBED] — [Hevy – Workout set types](https://www.hevyapp.com/features/workout-set-types/); [Hevy Help – Set types](https://help.hevyapp.com/hc/en-us/articles/34896293707927-Set-Types-in-Hevy-Explained-Drop-Sets-Warm-Up-Sets-and-More)
- PRs: a live PR banner appears when a set is completed above a previous best, and a **medal** icon is attached to the PR set and to the workout summary (colour not stated in the docs) — [Hevy Help – Set records vs PRs](https://help.hevyapp.com/hc/en-us/articles/38279531346455-Set-Records-vs-Personal-Records); [Hevy – Live PR](https://www.hevyapp.com/features/live-pr/)
- Third-party MagicMirror module for Hevy data defaults targeted muscles to rgba(194,95,96) (#C25F60, muted red) — this is NOT Hevy's palette, just a community choice — [MMM-Hevy on GitHub](https://github.com/wathmal/MMM-Hevy)

**Strong**
- Brandfetch lists Strong's brand colours as **#FFFFFF** and **#0A242D** ("Firefly", very dark teal-black); no accent listed [AGGREGATOR] — [Brandfetch – Strong](https://brandfetch.com/strong.app)
- DesignRush review: main interface is "a data-dense logbook"; "dark mode with green and blue accents is easy to read in a gym" (review ~400+ days old) [DESCRIBED] — [DesignRush – fitness app designs](https://www.designrush.com/best-designs/apps/trends/fitness-app-design-examples)

**Fitbod**
- Brandfetch lists **#F2305A** ("Amaranth", red-pink) as primary, **#FECDA5** (peach) and **#191923** (blue-black) as the other brand colours [AGGREGATOR] — [Brandfetch – Fitbod](https://brandfetch.com/fitbod.me)
- Devlogos lists the Fitbod app icon colour as "Red" (no hex) — [Devlogos – Fitbod](https://devlogos.com/logos/fitbod-gym-fitness-planner-1041517543)
- Muscle recovery: each muscle has a 0–100% recovery score shown as a heat map in the Body tab; below 50% is labelled "mostly fatigued". Fitbod docs do not publish the colour legend — [Fitbod Help – Muscle Recovery](https://help.fitbod.me/hc/en-us/articles/360006269014-Muscle-Recovery); [Fitbod blog – muscle recovery](https://fitbod.me/blog/muscle-recovery/)
- Only anecdotal evidence of the colours: a 2026 review describes "quads glowing red on the heat map the morning after leg day" — [FitnessDrum – Fitbod review 2026](https://fitnessdrum.com/fitbod-review/)

**JEFIT**
- Brandfetch lists **#3179FF** ("Dodger Blue"), **#F7F9FD** and **#000000** (data ~5 years old) [AGGREGATOR] — [Brandfetch – JEFIT](https://brandfetch.com/jefit.com)
- JEFIT's muscle-recovery body map uses lightness, not hue: "dark means recently trained; light means recovered" — [JEFIT FAQ](https://www.jefit.com/support/faq); [JEFIT – training analysis guide](https://www.jefit.com/blog/jefit-training-analysis-guide); feature pages: [JEFIT muscle recovery](https://www.jefit.com/features/muscle-recovery), [JEFIT body map](https://www.jefit.com/features/bodymap)

**Liftosaur** (open source — all values below read from the repo at commit dated 2026-12-16, branch master) [VERIFIED-SOURCE]
- Raw palette file defines yellow, purple, red, green, blue, lightgray, darkgray (purple-tinted), redgray/greengray/yellowgray (dark-mode tints) and Tailwind orange — [tailwind.colors.json](https://github.com/astashov/liftosaur/blob/master/tailwind.colors.json)
- Semantic tokens — [tailwind.semantic.json](https://github.com/astashov/liftosaur/blob/master/tailwind.semantic.json):
  - Primary button background: **#8356F6** (purple-500) in both light and dark; label white.
  - Background default: #FFFFFF (light) / **#000000** (dark, true black); subtle: #F4F6F7 / **#0C0819**; neutral: #E3E8EA / **#252034** (dark surfaces are purple-tinted greys: #252034, #332D42, #393248, #453D58).
  - Set row background: #FAF8FF (light) / #332D42 (dark); active set: white / #453D58.
  - **Current/active element border: orange #F97316 (light) / #FB923C (dark)**.
  - Success text: #009F6C / #2BDC9B (green); success background dark #3C695B; error text #ED2E15 / #FF8066; error bg dark #824344.
  - Links: #28839F / #45B3CB (teal-blue). Secondary "orange" button: #B76506 / #FFDD7E.
  - Graph series: blue #2A97B0/#45B3CB, red #FF543E/#FF8066, orange #DD8E02/#FFB544, yellow #FFB544/#FFD820, purple #8356F6/#A48BFA.
  - Plate/band colours mimic IWF/real plate colours: red #D7322E, blue #1F55C4, yellow #F0C419, green #2E9C4B.
- **Muscle diagrams are coloured with `icon.blue` (#28839F light / #45B3CB dark)** as the primary-muscle colour, `icon.light` for secondary, on the default background — [muscleImage.tsx](https://github.com/astashov/liftosaur/blob/master/src/components/muscleImage.tsx)
- Dark theme shipped 2025-08-26 ("By default it uses your phone's current system theme"); web manifest theme_color is #ffffff — [Liftosaur CHANGELOG](https://github.com/astashov/liftosaur/blob/master/CHANGELOG.md); [manifest.webmanifest](https://github.com/astashov/liftosaur/blob/master/manifest.webmanifest)

**Boostcamp**
- Third-party Behance brand-identity project describes a palette "rooted in black, white, and gold yellow", gold as accent — this is a concept/case study, not confirmed as official; no hex — [Behance – Boostcamp brand identity](https://www.behance.net/gallery/198961671/Boostcamp-Fitness-App-Brand-Identity-Logo-Design?locale=en_US)

**StrengthLog**
- Developer changed the app icon to the new mascot "Oxis"; the app lets users choose among **8 accent colours** (user-themable accent) — [StrengthLog – new app icon](https://www.strengthlog.com/new-app-icon/) (via search summary; page not fetchable)

**Setgraph**
- Dark interface across screens; users can colour-code folders/programs by muscle group or training type; theme option "Match Device" — [Setgraph App Store](https://apps.apple.com/us/app/setgraph-gym-workout-tracker/id1209781676); [Setgraph articles](https://setgraph.app/articles/all-articles)
- Charts: orange line for weight, green line for reps; help articles mention purple highlights for values/formulas [DESCRIBED] — [Setgraph News](https://setgraph.app/articles/whats-new)

**Alpha Progression**
- Official site confirms light and dark mode; no brand hex found — [Alpha Progression](https://alphaprogression.com/en)

**Lyfta**
- No reliable colour information found (searches return Lyft, the ride-share company, which must not be confused with Lyfta).

**Adjacent fitness brands (context for differentiation)** [VERIFIED-SOURCE, Simple Icons]
- Strava **#FC4C02** (orange), Fitbit **#00B0B9** (teal), Peloton #181A1D, Nike #111111, Under Armour #1D1D1D, Garmin #000000 — [Simple Icons data JSON](https://raw.githubusercontent.com/simple-icons/simple-icons/develop/data/simple-icons.json)

### Inferences
- Hevy (market leader) is a black/white UI with a medium "royal" blue (#267FE8) accent; its muscle diagrams use the same blue, so blue = brand = "worked muscle" in Hevy. TANQ's orange muscle highlight is therefore visually distinct from Hevy, not a copy.
- Liftosaur shows a coherent semantic pattern worth copying structurally: one primary hue for CTAs (purple), green = success/completed, red = error, orange = "current set/you are here", a separate cool hue for muscle maps, and hue-tinted dark greys rather than neutral greys.
- Dark-mode backgrounds in this category are true black (#000000: Hevy palette, Liftosaur) or blue/teal/purple-tinted near-blacks (Strong #0A242D, Fitbod #191923, Liftosaur #0C0819/#252034).

### Gaps
- No in-app hex values for Hevy's dark surfaces, Strong's accent blue/green, Fitbod's in-app red, Boostcamp, Alpha Progression, Lyfta, StrengthLog or Setgraph — vendor sites, Mobbin and App Store were blocked in this session, so CSS/icon sampling was impossible.
- Hevy's warm-up ("W") and failure ("F") colours, and PR medal colour, were not documented in any source found (common belief is yellow/orange warm-up and red failure, but unverified).
- App icon colours were not sampled; only Fitbod (red) has a documented icon colour.

---

## 2. Muscle highlight / heat-map colours

### Takeaway
There is no category standard: Hevy and Liftosaur colour worked muscles **blue** (brand-linked), Fitbod uses a **red** fatigue heat map, JEFIT uses **dark-vs-light** shading, and third-party/indie apps default to red→orange→green traffic-light recovery scales. Orange as the "worked muscle" colour is used by none of the leading loggers found.

### Cited Findings
- Hevy: trained areas highlighted in blue in the muscle-distribution diagram — [Hevy – Gym progress](https://www.hevyapp.com/features/gym-progress/)
- Liftosaur: primary muscles drawn in #28839F (light) / #45B3CB (dark) teal-blue — [muscleImage.tsx](https://github.com/astashov/liftosaur/blob/master/src/components/muscleImage.tsx); [tailwind.semantic.json](https://github.com/astashov/liftosaur/blob/master/tailwind.semantic.json)
- Fitbod: 0–100% recovery heat map; fatigued muscles described by a reviewer as "glowing red" — [Fitbod Help](https://help.fitbod.me/hc/en-us/articles/360006269014-Muscle-Recovery); [FitnessDrum review](https://fitnessdrum.com/fitbod-review/)
- JEFIT: dark = recently trained, light = recovered — [JEFIT FAQ](https://www.jefit.com/support/faq)
- Traffic-light recovery convention elsewhere: green 100% recovered, orange/yellow <80%, red <50% (GymMane proposal); "red or orange muscles are still recovering while green ones are ready" (Built) — [GymMane issue #47](https://github.com/InlitX/GymMane/issues/47); [Built – muscle recovery](https://www.builtworkout.com/blog/muscle-recovery-after-workout-2)

### Inferences
- In heat-map semantics, red/orange already means "fatigued / still recovering". If TANQ ever adds a recovery map, using orange for "worked" is consistent (worked = hot), but it then needs a cool hue (e.g. teal/green) for "recovered" rather than reusing orange for a positive state.
- Because orange reads as "heat/effort", it is a semantically strong choice for the 3D exercise animations (muscle being worked right now).

### Gaps
- Exact hex of Hevy's muscle-highlight blue and Fitbod's heat-map gradient not obtained (vendor assets blocked).
- Could not verify whether Hevy's newer 3D/animated exercise media use a different (e.g. red/orange) highlight than the static muscle diagram; no source found for the claim that Hevy's exercise animations highlight muscles in orange/red.

---

## 3. Stated reasons behind colour choices

### Takeaway
Almost no first-party rationale was found; the only explicit reasoning comes from design commentators (dark mode = gym readability, one energetic accent) and from Liftosaur's changelog (dark theme follows system setting).

### Cited Findings
- DesignRush on Strong: dark mode with green/blue accents "is easy to read in a gym" — [DesignRush](https://www.designrush.com/best-designs/apps/trends/fitness-app-design-examples)
- General guidance in fitness-design writing: training apps favour dark interfaces with a single energetic accent (lime, orange or electric blue); dark mode makes bright rings/charts stand out and suits dark gyms — [Inspo AI – fitness app colour palette](https://www.inspoai.io/blogs/fitness-app-color-palette); [CanvasBuilder – dark-mode fitness designs 2026](https://canvasbuilder.co/blog/fitness-website-design-trends-2026)
- Liftosaur's author shipped dark theme defaulting to system theme and invited feedback on contrast — [Liftosaur CHANGELOG](https://github.com/astashov/liftosaur/blob/master/CHANGELOG.md)
- StrengthLog's icon rebrand was driven by a mascot (Oxis) rather than a colour rationale — [StrengthLog – new app icon](https://www.strengthlog.com/new-app-icon/)

### Inferences
- Blue's dominance is likely inherited from "trust/data/tool" conventions (iOS system blue, productivity apps) rather than any fitness-specific reasoning; no founder statement confirms this.

### Gaps
- No founder/designer interviews, press kits or rebrand posts with colour rationale found for Hevy, Strong, Fitbod, JEFIT, Boostcamp, Lyfta, Alpha Progression or Setgraph. Hevy's press page (https://www.hevyapp.com/press/) offers brand assets but could not be opened.

---

## 4. Category patterns and under-used hue space

### Takeaway
Blue is the dominant accent among pure gym loggers (Hevy, JEFIT, Strong, Liftosaur's muscle maps); red/pink is owned by Fitbod; purple and yellow appear in smaller apps. **Orange is essentially unclaimed among dedicated gym loggers** (its strongest fitness owner is Strava #FC4C02, a cardio app), so TANQ's #e76624 is a differentiating choice on a gym-app home screen — but it sits close to Strava's orange and to Fitbod's warm red, so the icon should be distinguished by shape/contrast, not just hue.

### Cited Findings
- Blue accents: Hevy #267FE8 / #008CFF [AGGREGATOR] — [Brandfetch](https://brandfetch.com/hevyapp.com); JEFIT #3179FF [AGGREGATOR] — [Brandfetch](https://brandfetch.com/jefit.com); Strong dark teal #0A242D + blue/green accents — [Brandfetch](https://brandfetch.com/strong.app), [DesignRush](https://www.designrush.com/best-designs/apps/trends/fitness-app-design-examples); Liftosaur muscle/link teal-blue #45B3CB — [tailwind.semantic.json](https://github.com/astashov/liftosaur/blob/master/tailwind.semantic.json)
- Red/pink: Fitbod #F2305A — [Brandfetch](https://brandfetch.com/fitbod.me)
- Purple: Liftosaur primary #8356F6 — [tailwind.semantic.json](https://github.com/astashov/liftosaur/blob/master/tailwind.semantic.json); Setgraph purple highlights — [Setgraph](https://setgraph.app/articles/whats-new)
- Gold/yellow: Boostcamp (concept case study) — [Behance](https://www.behance.net/gallery/198961671/Boostcamp-Fitness-App-Brand-Identity-Logo-Design?locale=en_US)
- Orange in fitness generally: Strava #FC4C02 [VERIFIED-SOURCE] — [Simple Icons](https://raw.githubusercontent.com/simple-icons/simple-icons/develop/data/simple-icons.json); orange is used inside loggers only as a secondary signal (Liftosaur current-set border #F97316/#FB923C; Setgraph weight chart line)
- Teal: Fitbit #00B0B9 — [Simple Icons](https://raw.githubusercontent.com/simple-icons/simple-icons/develop/data/simple-icons.json)
- Semantic conventions observed: green = success/completed (Liftosaur #009F6C/#2BDC9B; Strong green accent), red = error/failure (Liftosaur #ED2E15/#FF8066), blue = drop set in Hevy ("blue D") — sources above.

### Inferences
- Under-used hues among gym loggers: **orange** (TANQ's current choice), **lime/acid green** as a primary (only Hevy's secondary #C7FDA0 hints at it), and **warm amber**. Purple and teal are moderately used by indie apps.
- If TANQ keeps orange #e76624 as brand + muscle highlight, it needs: (a) a separate success colour (green) for completed sets so "done" doesn't compete with "worked muscle"; (b) a distinct PR colour (gold/amber is risky next to orange — consider a cooler highlight or a gold with clear lightness difference); (c) warm-up/drop/failure tags in hues other than orange (e.g. amber/yellow warm-up is too close — consider neutral grey or blue for warm-up, purple for drop, red for failure).
- Dark surfaces with a slight warm or cool tint (like Liftosaur's purple-tinted greys or Strong's teal-black) are the norm among more polished apps vs. flat #121212; a slightly warm/neutral charcoal would harmonise with orange.

### Gaps
- No quantitative survey of app-icon hues in the Health & Fitness store category was found; the "orange is unclaimed" conclusion rests on the ~10 apps reviewed here.
- Icon colours of Lyfta, Alpha Progression, Boostcamp, Setgraph, StrengthLog (current Oxis icon) are unverified.
