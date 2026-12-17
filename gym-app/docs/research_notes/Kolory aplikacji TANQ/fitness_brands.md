# Colour systems of major fitness / wellness / sport apps (for TANQ palette)

Research date: 2026-12-17. Method note: only developer.apple.com could be fetched in full. strava.com developer pages, developer.whoop.com (incl. the Brand & Design Guidelines PDF), developer.garmin.com, mobbin.com, aiiconcreator.com and spikeapi.com were blocked by this session's network allowlist, so facts from those come from search-engine extracts of the pages (marked "via search extract"). Treat those as likely but not word-for-word verified. Hex legend: **[V]** = from an official brand/developer document; **[V-extract]** = official document, seen only via search extract; **[E]** = third-party aggregator or estimate.

## 1. Per-brand teardown: primary colour, theme, accent vs neutral, status/metric colours

### Takeaway
The big wearable/data brands (Whoop, Oura, Garmin, Apple Fitness) run near-black UIs and keep brand colour minimal, using saturated colour mainly for *data states*. Content/coaching brands use one loud signature accent on a black/white base: Strava orange, Ladder chartreuse, Peloton red until 2023, Gymshark black. Orange belongs to Strava (and visually to Zwift) in this category.

### Cited Findings

**Strava**
- Primary orange: #FC4C02 ("Tangelo") is the value most palette sites repeat, and they say the palette changed in 2016 [E]. Strava's own API brand guidelines specify text links as "bold weight, underline, or orange color #FC5200" [V-extract]. A secondary/darker "Grenadier" #CC4200 also appears [E]. — [Strava API Brand Guidelines](https://developers.strava.com/guidelines/) (via search extract); [designpieces](https://www.designpieces.com/palette/strava-color-palette-hex-and-rgb/); [mobbin](https://mobbin.com/colors/brand/strava)
- A third-party brand guide describes Strava's palette as "Strava orange, asphalt and chalk", with the orange carrying the identity. — [madegooddesigns](https://madegooddesigns.com/strava-brand-guidelines/) (via search extract)
- Rationale: I found no primary-source explanation of why Strava chose orange. Third-party commentary says it "represents energy" and "differentiates Strava within crowded fitness app markets dominated by blues and blacks". This is interpretation, not a Strava statement. — [mobbin](https://mobbin.com/colors/brand/strava); [Latana Strava deep dive](https://resources.latana.com/post/strava-deep-dive/) (via search extract)
- Strava also commissioned Illo to redesign its challenge badges "with motivation in mind". The search extract carries no colour detail. — [It's Nice That](https://itsnicethat.com/news/illo-strava-graphic-design-illustration-200123)

**WHOOP**
- Official Brand & Design Guidelines (developer PDF), recovery colours [V-extract]: High Recovery (100–67%) **#16EC06** green; Medium (66–34%) **#FFDE00** yellow; Low (33–0%) **#FF0026** red. The guide says: "These three colors should be used for Recovery". Colours "should be used to indicate specific sets of data and performance indicators throughout the app". — [WHOOP Brand & Design Guidelines PDF](https://developer.whoop.com/assets/files/WHOOP%20-%20Brand%20&%20Design%20Guidelines-bdea3554e94b4ea09e68695b1e8dc8e7.pdf) (via search extract)
- The same PDF lists teal **#00F19F** for calls to action and positive evaluations, and black **#000000** as a core brand colour. It says the app palette is separate from the web/print palettes [V-extract]. Mobbin gives near-black #0B0B0B as primary [E], and one Mobbin page claims red #FF0100 as a brand colour, which conflicts with the official PDF where red is a status colour only. — same PDF; [mobbin Whoop](https://mobbin.com/colors/brand/whoop)
- Logo: the wordmark may be used "only white or black", must not be distorted or rotated, must stay off illegible backgrounds, and must be kept away from visualised WHOOP data [V-extract]. — [WHOOP Brand & Design Guidelines PDF](https://developer.whoop.com/assets/files/WHOOP%20-%20Brand%20&%20Design%20Guidelines-bdea3554e94b4ea09e68695b1e8dc8e7.pdf)
- BASIC/DEPT redesigned WHOOP's website and design system from fall 2022. Its 2025–26 fashion line with Samuel Ross is all-black ("technical garment system"), so the black aesthetic carries into physical product. — [BASIC/DEPT case study](https://basicagency.com/case-studies/whoop); [the5krunner](https://the5krunner.com/2025/02/15/how-whoop-shapes-its-brand-identity/); [TechRadar](https://www.techradar.com/health-fitness/whoop-calls-its-new-clothing-range-a-technical-garment-system-and-i-honestly-dont-know-what-else-i-expected)

**Apple Fitness / Activity rings** (fully fetched, official)
- Official ring label colours (Apple HIG, updated 29 March 2024) [V]: Move **RGB 250,17,79 = #FA114F**; Exercise **RGB 166,255,0 = #A6FF00**; Stand **RGB 0,255,246 = #00FFF6**. — [Apple HIG: Activity rings](https://developer.apple.com/design/human-interface-guidelines/activity-rings)
- Rules: "Never change the colors of the rings"; "Always display Activity rings on a black background"; "design the surrounding interface to blend with the rings; never change the rings to blend with the surrounding interface"; "Never use Activity rings in your app's icon or marketing materials"; "Never show Move, Exercise, and Stand progress in another ring-like element". — same
- The only colour rationale Apple documents: the HIG intro artwork "is tinted red to subtly reflect the red in the original six-color Apple logo". Nothing explains why Apple chose red, green and blue for the rings. — same
- Ring meanings per Jay Blahnik: Move = active calories; Exercise = brisk-walk-or-faster minutes; Stand = prompts to move after sitting. — [NY1 2015](https://ny1.com/nyc/all-boroughs/tech-talk/2015/08/10/a-closer-look-at-how-apple-watch-actually-keeps-you-fit)

**Garmin Connect**
- Garmin's developer site gives Connect IQ blue **#11A9ED**, with black and white approved for the logo [V-extract]. A third-party site gives #007CC3 as the primary blue [E]. Garmin also hosts a "Beat Yesterday" colours style page. — [Garmin Developers brand guidelines](https://developer.garmin.com/brand-guidelines/connect) (via search extract); [designpieces Garmin](https://www.designpieces.com/palette/garmin-color-palette-hex-and-rgb/); [garmin.com style/colors](https://www8.garmin.com/style/beatyesterday/colors)
- Training Status levels (Productive, Peaking, Maintaining, Unproductive, Detraining, Overreaching, plus Recovery/No status on some devices) are documented in manuals, but the manuals give no colours. — [Garmin Forerunner 945 manual](https://www8.garmin.com/manuals/webhelp/forerunner945/EN-US/GUID-6F81BF5B-B49A-4506-95E2-0F4A04D8B319.html)

**Peloton**
- The 2023 relaunch: Peloton "is also saying goodbye to its trademark fire engine red and black colors in favor of a new mix of hues". Its own release describes "a bold color palette that evokes the energy of a great workout and the afterglow that follows". — [CNBC 2023](https://www.cnbc.com/2023/05/23/peloton-relaunches-brand-subscription-pricing-and-app.html); [Peloton IR](https://investor.onepeloton.com/news-releases/news-release-details/peloton-reintroduces-itself-anyone-anywhere)
- Legacy palette [E]: Woodsmoke #101113, Pumice #CED0CF, Cardinal red #C41F2F. Another token site gives "Peloton Red" #DF1C2F. Made Good Designs says Peloton publishes no confirmed official hex. — [mobbin Peloton](https://mobbin.com/colors/brand/peloton); [madegooddesigns](https://madegooddesigns.com/peloton-brand-guidelines/)

**Oura**
- October 2025 redesign: Oura says the new design system "uses color to signal your body's different states according to your biometrics". Reviewers say the Vitals tab is colour-coded to signal how you are doing at a glance, and a later iOS update added Liquid Glass and reworked fonts and colours. — [Oura blog](https://ouraring.com/blog/hi/new-app-design/); [9to5Google](https://9to5google.com/2025/10/20/oura-app-redesign/); [Wareable](https://www.wareable.com/wearable-tech/oura-cumulative-stress-cycle-insights-advisor-update-rollout-app-redesign)
- Palette [E]: "Oura Black" and "Enso Blue" (Nordic palette) per Made Good Designs; a token site lists #1E2427 and sandstone #F7F1E8. — [madegooddesigns](https://madegooddesigns.com/?p=59269); [shadcn.io Oura](https://www.shadcn.io/design/oura)

**Ladder** [E]: Cod Gray #0E0E0E, Mercury #E1E1E1, Chartreuse Yellow **#E5FF00** accent, so a near-black UI with one neon accent. — [mobbin Ladder](https://mobbin.com/colors/brand/ladder)

**Future** [E]: Shark #272A2C (deep grey), Calypso #386B8A (muted blue), Anakiwa #A6EFFE (light blue). — [mobbin Future](https://mobbin.com/colors/brand/future-research-inc)

**Gymshark** [E]: black-first; a token site gives primary #000000, hover #1B1B1B. Made Good Designs says Gymshark publishes no official public hex palette. — [shadcn.io Gymshark](https://www.shadcn.io/design/gymshark); [madegooddesigns](https://madegooddesigns.com/gymshark-brand-guidelines/)

**Nike Training Club / Nike Run Club**: I found no source on NTC's current palette. In Nike Run Club, "Volt" is the run-level colour for the top tier (>15,000 km). — [9to5Mac NRC update](https://9to5mac.com/2020/03/30/nike-run-club-update/)

**Fitbod** (extra Hevy-like comparator) [E]: Mine Shaft #313131, White, Carnation **#F26A5E** (coral). — [mobbin Fitbod](https://mobbin.com/colors/brand/fitbod)

**Zwift**: a logo site describes the Zwift logo as orange, but I found no hex. — [logotyp.us Zwift](https://logotyp.us/logo/zwift/)

**Hevy**: the App Store listing confirms a Dark Mode feature. I found no source for its accent hex. — [App Store Hevy](https://apps.apple.com/app/id1458862350)

### Inferences
- Pattern A, "black + data colours" (Whoop, Oura, Apple Fitness, Garmin): neutral near-black chrome, with saturated colour used only to encode state (recovery, rings, status). Apple even requires a black background behind its rings. TANQ should keep orange as a *brand/action* colour and use a separate semantic set (green/amber/red) for status, as Whoop does.
- Pattern B, "black/white + one signature accent" (Strava orange, Ladder chartreuse, Fitbod coral, Peloton red until 2023): this is the closest model for a Hevy-like logger.
- WHOOP's recovery green/yellow/red is effectively a protected, recognisable data language. If TANQ shows Whoop recovery after integrating, showing it in Whoop's own colours is natural, but TANQ's own readiness/fatigue metrics should not copy those exact hues, to avoid confusion.
- Apple's ring colours sit at hot pink-red #FA114F, lime #A6FF00 and cyan #00FFF6. A TANQ accent in orange (~20° hue) does not collide with them.

### Gaps
- No official/primary rationale for Strava orange, Apple ring hues or Whoop black: only third-party interpretation.
- No hex values found for Centr, Freeletics, Zwift, NTC (current), Garmin Training Status colours, Oura's readiness colours or Hevy's accent.
- The WHOOP PDF version date could not be confirmed, so it may be superseded.

## 2. Partner-branding rules (Strava, Whoop, Garmin, Apple) and whether a TANQ orange looks derivative of Strava

### Takeaway
Strava requires its own official "Connect with Strava" button (orange or white) and "Powered by/Compatible with Strava" marks. These must never outrank the partner's own branding or be used as an app icon. Whoop allows its logo only in black or white. TANQ's #E76624 is almost the same hue as Strava orange (Δhue ≈ 2.5°), so inside the "Connect with Strava" screen the two oranges will sit side by side and read as nearly identical.

### Cited Findings
- Strava API Brand Guidelines (last revised 29 Sept 2025 per search extract): the "Connect with Strava" button comes in orange and white, as EPS/SVG/PNG, at 48 px height (96 px @2x). When used for OAuth it must link to Strava's authorize endpoint. "Powered by Strava"/"Compatible with Strava" logos must follow the guidelines. The Strava logo may sit near your app's name/logo but "must stay separate" and must not be more prominent than yours. It "can't be used as your app icon". Attribution must not imply Strava developed or sponsors the app. Strava can change the guidelines, and developers must update to new versions. — [Strava API Brand Guidelines](https://developers.strava.com/guidelines/) (via search extract); [Strava API Agreement](https://www.strava.com/legal/api)
- Older v1.2 wording quoted on Strava's forum said apps "must" display the logo on all surfaces. The current text is looser, per the search extract. — [Strava Community Hub](https://communityhub.strava.com/developers-api-7/more-details-needed-mandatory-linking-to-strava-data-1654)
- Strava announced an updated developer program in late 2024. — [Strava Community Hub](https://communityhub.strava.com/t5/strava-insider-journal/introducing-strava-s-updated-developer-program/ba-p/9061)
- Branding at scale is contentious: Strava sued Garmin, and Strava publicly said "We don't agree with the extensive branding Garmin is forcing" before complying with Garmin's attribution rules. — [BikeRadar](https://www.bikeradar.com/news/strava-we-dont-agree-with-the-extensive-branding-garmin-is-forcing); [Marathon Handbook](https://marathonhandbook.com/strava-bends-to-garmins-branding-rules-amid-ongoing-lawsuit/)
- WHOOP: logo "only white or black", no distortion or rotation, kept away from visualised WHOOP data. Attribution examples "Data by" / "Powered by". Members must always be able to see that they granted access, and the app must offer an easy way to disable the integration. I found no button spec. — [WHOOP Brand PDF](https://developer.whoop.com/assets/files/WHOOP%20-%20Brand%20&%20Design%20Guidelines-bdea3554e94b4ea09e68695b1e8dc8e7.pdf); [WHOOP Design Guidelines](https://developer.whoop.com/docs/developing/design-guidelines) (both via search extract)
- Garmin: Connect IQ blue #11A9ED, black and white approved for the logo (via search extract). — [Garmin Developers](https://developer.garmin.com/brand-guidelines/connect)
- Apple: Activity rings cannot be recoloured, must sit on black and cannot appear in app icon or marketing. — [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/activity-rings)
- Computed comparison (own calculation, sRGB → CIELAB, CIE76 ΔE):
  - TANQ #E76624 is HSL hue 20.3°, S≈80%. Strava #FC4C02 is hue 17.8°, S≈98%.
  - ΔE: TANQ vs #FC4C02 = 20.5; vs #FC5200 = 19.1; vs Strava Grenadier #CC4200 = 12.2. That is the same colour family, with a visible but small difference in saturation and lightness.
  - Contrast ratio (WCAG): #E76624 on #000 = 6.32:1, on #121212 = 5.64:1, on #FFF = 3.32:1. Strava #FC4C02 gives 6.17, 5.51 and 3.40, so the two have nearly identical luminance.
  - TANQ vs Whoop red #FF0026: ΔE 34.3. TANQ vs Apple Move #FA114F: ΔE 42.5.

### Inferences
- On a "Connections" screen TANQ will have to show Strava's orange button next to its own orange UI. With near-equal hue *and* luminance, TANQ's CTAs and Strava's button will read as one family. Users may perceive TANQ as Strava-adjacent or derivative, and Strava's rule that its marks "must stay separate" and not imply sponsorship is easier to honour with a clearly different accent. One option is the white "Connect with Strava" variant, which keeps Strava orange from merging with TANQ orange.
- To keep orange, push it away from Strava: redder/deeper (toward ~10° hue, e.g. burnt red-orange), or warmer amber (~30–35°), or lower saturation. Alternatively, make orange secondary and pick a distinct primary.
- Also avoid the WHOOP-like pairing of neon green, yellow and red on black for TANQ's own scores.

### Gaps
- I could not read Strava's current guideline page verbatim (domain blocked), including clear-space rules and whether a black button variant still exists. One extract mentioned orange/white/black options, another only orange and white.
- No WHOOP "Connect" button spec was found.
- No legal analysis exists on whether a similar orange could be a trade-dress issue. The risk seems reputational/perceptual rather than legal, but that is unverified.

## 3. Category trends: icon hues in Health & Fitness and what stands out

### Takeaway
Health & Fitness icons are the most colour-diverse category in one 500-icon study. White leads at 28%, then red 14%, black 12%, orange 10% and blue 10%. Warm hues (red/orange) and black are crowded, while blues dominate the wider app grid. Other sources conflict, and none is rigorous.

### Cited Findings
- AI Icon Creator study (US App Store Top Free, 10 categories × 50 apps): Health & Fitness is "the most color-diverse category"; no colour passes 28% (white), then red 14%, black 12%, orange 10%, blue 10%. — [aiiconcreator.com](https://aiiconcreator.com/blog/app-icon-colors-by-category) (via search extract; marketing blog of an icon tool)
- Conflicting claims: one blog says red and orange are the most popular colours for fitness icons (35% combined), with green at 20%. Another says green leads health/fitness. Neither shows a traceable method. — [appilot.ai](https://appilot.ai/blog/app-icon-color-psychology); [appreviewbot](https://www.appreviewbot.com/blog/app-icon-color-trends-and-psychology-in-2023-painting-the-digital-canvas/)
- Individual examples: MyFitnessPal's icon is dominantly blue; Spring's is black. — [iconly MyFitnessPal](https://iconly.design/icons/myfitnesspal-341232718)
- SplitMetrics reviewed Health & Fitness creative trends (2021). — [SplitMetrics](https://splitmetrics.com/blog/top-health-fitness-apps-trends/)

### Inferences
- Peer set of a typical gym user's home screen, from the findings above: Strava (orange), Whoop (black), Apple Fitness (black with neon rings), Garmin Connect (blue/black), Ladder (black + chartreuse), Gymshark (black), Fitbod (coral), Peloton (red/black legacy). An orange TANQ icon would sit next to Strava, and a black icon would join a large black cluster.
- To stand out, these combinations look rarer:
  - a black/near-black tile with a single, distinctive non-Strava accent mark (deep red-orange or amber), or
  - a saturated icon in a hue the category under-uses (deep violet, electric blue or teal), avoiding Whoop's teal #00F19F and Apple's cyan #00FFF6.
  The shares above mean any hue can work; what matters is contrast with Strava specifically, since TANQ will be paired with it.

### Gaps
- No rigorous, peer-reviewed or App Store-wide (Google Play or Polish market) icon-colour dataset was found. The 500-icon study is a vendor blog, and its page could not be fetched to verify its method.
