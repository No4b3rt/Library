# Colour psychology and usability for a mid-workout gym-logging app (TANQ)

Evidence grading used throughout:
- **[A] peer-reviewed** (meta-analysis > large/preregistered study > small single study)
- **[B] reputable UX / standards** (W3C, Material Design, Apple HIG, NN/g, HCI conference papers)
- **[C] opinion / anecdote** (blogs, forums, designer write-ups)

Method note: this session's network blocked full-text fetches for nngroup.com, w3.org, frontiersin.org, link.springer.com and pmc.ncbi.nlm.nih.gov. All findings below come from search-result abstracts, publisher/university press releases and search snippets, so numbers are abstract-level and should be treated as such. Contrast ratios for TANQ colours were computed locally with the WCAG 2.x relative-luminance formula.

## Colour psychology in sport and exercise: what is robust and what failed replication?

### Takeaway
There is no robust evidence that showing a user red, orange, blue or green in an app changes their strength, perceived exertion or motivation. The famous "red advantage" in combat sports has disappeared in recent data. Red-hurts-cognition effects (Elliot & Maier) failed several large replications. The small red-strength lab studies have never been directly replicated. Choose colours for usability and brand, not for performance claims.

### Cited Findings
**Red in competitive sport (the "red advantage")**
- [A, meta-analysis] Peperkoorn, Hill, Barton & Pollet (Sci Rep 14, 2024) looked at 6,589 contest outcomes in Olympic boxing, taekwondo and wrestling (1996–2020) and World Boxing Championships (2005–2021). The red advantage had disappeared in recent tournaments. Before 2005 red won only a small edge in close bouts (56.8% of those bouts). — [Northumbria research portal](https://researchportal.northumbria.ac.uk/en/publications/meta-analysis-of-the-red-advantage-in-combat-sports/); [Nature/Sci Rep 2023 taekwondo PDF](https://www.nature.com/articles/s41598-023-49103-3.pdf)
- [A] Press summary of the same meta-analysis: athletes in red won 50.5% of the time, "no significant effect" of the colour worn. The authors attribute the original 2005 effect to referee judgement before electronic scoring and rule changes. — [Northumbria press release](https://newsroom.northumbria.ac.uk/pressreleases/the-red-advantage-is-no-longer-true-for-olympic-combat-sports-3362646); [Durham University news, Jan 2025](https://www.durham.ac.uk/news-events/latest-news/2025/01/red-advantage-fades-in-power-)
- [A] An analysis of 878 Olympic taekwondo matches (2000–2020) in Sci Rep (8 Dec 2023) found that electronic scoring improved fairness. Red mattered a little more when opponents were evenly matched, "but not enough to give a competitive advantage." — [Sci Rep 2023](https://www.nature.com/articles/s41598-023-49103-3.pdf)
- [A] Football: Attrill et al. (2008) linked red shirts to long-term team success in English football. — [PubMed 18344128](https://pubmed.ncbi.nlm.nih.gov/18344128/). A 2022 reanalysis by Goldschmied et al. (Psychology of Sport and Exercise) covered the Premier League through 2018 plus six more European leagues and concluded that "red shirt color has no effect on winning in European soccer." — [search summary via doi.org/informahealthcare](https://informahealthcare.com/doi/abs/10.1080/1612197X.2022.2138497)
- [A, meta-analysis, contradicting direction] Weiß, Mentzel & Busch, "The influence of colour in the context of sport: a meta-analysis" (Int. J. Sport & Exercise Psychology; online 2022, issue 2024; 69 articles). The overall random-effects pooled effect was g = 0.56 (95% CI 0.40–0.72), with very high heterogeneity (I² ≈ 97%). Red was one of several significant moderators. The authors caution that the effects may overestimate colour's real influence. The pooled effect mixes all colours, outcomes and settings (e.g., referee judgement, opponent perception). It is not a red-specific or self-viewed-colour estimate. — [Informa/T&F abstract](https://informahealthcare.com/doi/abs/10.1080/1612197X.2022.2138497); [AMiner record](https://www.aminer.org/pub/63bfdd8f90e50fcafdc66e53/the-influence-of-colour-in-the-context-of-sport-a-meta-analysis)
- [A, critical review] "Critical review of uniform color effects in sports" (Int. Review of Sport & Exercise Psychology, 2020, pp. 311–336). — [OUCI record](https://ouci.dntb.gov.ua/works/4ORvoab7). (Full text not retrieved.)

**Red and strength or force output (closest to "a red UI makes you lift more")**
- [A, single small lab study, never directly replicated] Elliot & Aarts (2011, *Emotion*): viewing red rather than lightness-matched grey increased **pinch-grip** force and the velocity of force. It measured pinch grip, not a grip dynamometer or barbell lift. — [PubMed 21500913](https://pubmed.ncbi.nlm.nih.gov/21500913/)
- [A, mixed] Payen et al. (2011): strength rose while viewing red, but there was no significant difference in peak power amplitude. Crane et al. (2008): grip strength was higher under white light than under blue light. An older 1981 review concluded that reliable colour effects on muscle strength "remain to be established." — summarised in [Frontiers in Psychology 2021 (10.3389/fpsyg.2021.744913)](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2021.744913/pdf); [Crane et al. 2008 (Scribd copy)](https://www.scribd.com/document/461548752/Crane-et-al-2008)
- [A, small study] Frontiers in Psychology (2021) tested red vs blue on grip strength and dart throwing. The authors conclude that "the type of motor skill assessed moderates the influence of red and blue," so there is no uniform red benefit. — [Frontiers 2021](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2021.744913/pdf)
- No direct or preregistered replication of Elliot & Aarts (2011) was found. — (search result: [EurekAlert 2011 press release](https://www.eurekalert.org/news-releases/729117) only)

**Colour-in-context theory (Elliot & Maier) and red/avoidance: replication status**
- [A] Original claim (Elliot et al., 2007): brief red exposure lowers anagram/IQ-test performance through avoidance motivation. — summarised in [Steele poster 2017](https://www.appstate.edu/~steelekm/documents/Psychonomic2017Poster_Steele.pdf)
- [A, failed replications] Steele and colleagues ran three large replications with no red interference effect. Example: red vs green t(244) = 0.08, p = .93, d = 0.01. "The original finding may not be reliable." — [Steele Psychonomic 2017 poster](https://www.appstate.edu/~steelekm/documents/Psychonomic2017Poster_Steele.pdf); [Steele & Rash 2021](https://www.appstate.edu/~steelekm/documents/SteeleRash2021.pdf)
- [A, failed replication] Larsson & von Stumm (2015): large British adult sample, no effect of red on test performance. — cited via [PMC5045874](https://pmc.ncbi.nlm.nih.gov/articles/PMC5045874/)
- [A, meta-analysis] Gnambs (2020, *Psychonomic Bulletin & Review*): after correcting for publication bias, there was "no evidential value for an effect of red color on intellectual performance." — [Springer](https://link.springer.com/article/10.3758/s13423-020-01772-1); [PMC7704521](https://pmc.ncbi.nlm.nih.gov/articles/PMC7704521/)
- [A, failed replication] Red and men's attractiveness ratings: three studies with N = 830 men did not support the red effect. — [PMC10630698](https://pmc.ncbi.nlm.nih.gov/articles/PMC10630698)
- [A] Buechner & Maier (2016) report a direct effect of red on arousal, while effects on valence depend on context. This is consistent with colour-in-context theory but is not a performance outcome. — [search summary, PMC5045874 context](https://pmc.ncbi.nlm.nih.gov/articles/PMC5045874/)

**Green/blue and perceived exertion or mood**
- [A, n = 14] Akers et al. (2012, *Environ. Sci. Technol.* 46:8661–8666): cyclists watching a green (unedited) rural video reported lower mood disturbance and lower RPE than with grey or red-filtered video. — [PubMed 22857379](https://pubmed.ncbi.nlm.nih.gov/22857379/); [Essex repository](https://repository.essex.ac.uk/5060/)
- [A, conceptual replication, mixed/opposite] Briki & Majed (2019, *Frontiers in Psychology*): walking in a green environment lowered heart rate compared with red or white. For running, green was associated with **higher** perceived exertion, the opposite direction to Akers. — [Frontiers 2019](https://www.frontiersin.org/articles/10.3389/fpsyg.2019.00252/full)
- These studies manipulate the whole visual environment (full-field video or room colour). They do not test a small UI accent seen on a phone between sets.

### Inferences
- **Robust:** none of the "colour boosts performance" effects meet a robust standard. The most-cited ones (red in combat sport, red in football, red lowers cognitive performance) either disappeared in larger or more recent data or failed replication.
- **Weak or unreplicated:** red raises pinch-grip force (single study, small effect, no direct replication). Green lowers RPE (n = 14, and a conceptual replication went partly in the opposite direction).
- **Contested:** the Weiß et al. meta-analysis (g = 0.56) is the strongest pro-effect evidence. Its ~97% heterogeneity and the authors' own caveat mean it cannot support a specific claim like "orange UI improves lifting."
- **Design implication for TANQ:** an orange or red accent is defensible as a brand signal for energy and intensity (a cultural association), not as a performance intervention. Do not market "colours that make you stronger." Red's arousal and warning association (Buechner & Maier) is a reason to keep pure red for destructive or error states, not as the primary accent.

### Gaps
- No peer-reviewed study was found that tests UI colour on a phone (as opposed to clothing, full-field video or room lighting) on strength, RPE or adherence in resistance training.
- The red-specific effect size inside Weiß et al. (2022/2024) could not be retrieved (full text blocked).
- No orange-specific studies on exercise performance or motivation were found.

## Dark vs light theme for gym use

### Takeaway
Light-on-dark text is slightly less legible than dark-on-light in controlled studies, but the gap is mostly at night or in dark surroundings and disappears in bright ambient light. Dark mode saves only 3–9% display power at typical indoor brightness, rising to 39–47% at 100% brightness. A dark theme is acceptable and conventional for a gym logger if text is large and high-contrast. Offering a light or high-contrast option is the evidence-backed hedge.

### Cited Findings
- [A] Dobres, Chahine & Reimer (2017, *Applied Ergonomics*, MIT AgeLab): glance-like reading tested two type sizes, both polarities, and near-dark vs daylight ambient light. Negative polarity (light text on dark) in dark ambient light produced the **worst** legibility. Positive polarity in the dark, and **all** text in bright light, were significantly more legible. Proposed mechanism: bright light constricts the pupil and reduces optical aberration. — [PubMed 28166901](https://pubmed.ncbi.nlm.nih.gov/28166901/); [PMC5213401](https://pmc.ncbi.nlm.nih.gov/articles/PMC5213401); [MIT AgeLab Glance-Based Legibility](https://agelab.mit.edu/transportation-and-livable-communities/projects/glance-based-legibility)
- [B] NN/g ("Dark Mode vs. Light Mode: Which Is Better?") reviews the academic literature and concludes that positive polarity (light mode) generally performs better for reading. The light-mode advantage grows as font size shrinks. Participants did not *perceive* a readability difference, and no significant fatigue difference was found. — [NN/g dark mode](https://www.nngroup.com/articles/dark-mode/) (full text not fetched; via search summary)
- [B] NN/g's companion article: aesthetic appeal and accessibility (some low-vision users) are the strongest arguments for **supporting** dark mode as an option. — [NN/g dark-mode users issues](https://nngroup.com/articles/dark-mode-users-issues)
- [C] NN/g's Raluca Budiu told Fast Company that NN/g does not generally recommend dark mode for users with normal vision, while acknowledging NN/g had not run its own dark-mode study. — [Fast Company](https://www.fastcompany.com/90421232)
- [A/B, conference] Purdue (Dash & Hu, ACM MobiSys 2021): on several OLED phones, switching to dark mode saved only **3–9%** display power at 30–50% brightness. At 100% brightness (where auto-brightness sits outdoors) it saved **39–47%**. Brightness is the bigger lever. — [Purdue news, 28 Jul 2021](https://www.purdue.edu/newsroom/releases/2021/Q3/dark-mode-may-not-save-your-phones-battery-life-as-much-as-you-think,-but-there-are-a-few-silver-linings.html); [Purdue ECE](https://engineering.purdue.edu/ECE/News/2021/dark-mode-may-not-save-your-phones-battery-life-as-much-as-you-think-but-there-are-a-few-silver-linings); [Purdue ECE 2022 follow-up](https://engineering.purdue.edu/ECE/News/2022/shedding-light-on-dark-mode-to-save-energy)
- [C] Power difference between pure black and very dark grey is negligible. Bright content is what draws power. — [LookUp design, Medium](https://medium.com/lookup-design/designing-a-dark-theme-for-oled-iphones-e13cdfea7ffe)

### Inferences
- **Gym lighting:** commercial gyms are typically lit like indoor or bright-indoor spaces, not near-dark. Per Dobres et al., polarity matters less in bright light, so a dark theme's legibility penalty in a lit gym should be small. It would be larger in a dim home gym or a basement at night.
- **Glare and sweat:** a dark UI shows fingerprints, sweat smears and ceiling-light reflections more visibly than a light UI. This is a physical-optics inference; no study specific to sweaty screens was found.
- **Battery:** in a 60–90 minute session at mid-brightness, dark mode saves only single-digit percent of display power. Battery is a minor argument, not a decisive one.
- **Recommendation logic:** a dark default matches category convention and the current TANQ build. Compensate for the polarity penalty with larger type (the penalty grows as text shrinks), and consider a light or "high contrast" toggle (respect `prefers-color-scheme`).

### Gaps
- No peer-reviewed or NN/g data on user theme preference specifically for fitness or workout apps was found.
- No measured lux values for typical gym floors were found in this search.
- No study on readability on sweaty or smeared touchscreens was found.

## Readability and interaction under exertion

### Takeaway
Physical activity degrades touch accuracy. Enlarging targets by about 40% largely offsets the loss from walking. Between sets the user is breathing hard, possibly shaking and glancing, so TANQ's key controls (log set, +/- weight/reps, rest timer) should go well above the WCAG 24×24 px minimum and use large, high-contrast numerals.

### Cited Findings
- [B, HCI conference, n = 16] Schildbach & Rukzio (MobileHCI 2010): walking reduces targeting performance. Increasing target size by 20% gives significant improvements, and a 40% increase "could almost fully offset the negative effects of walking" (about 9% fewer errors at 120% size, about 14% fewer at 140%). — [Uni Ulm PDF](https://www.uni-ulm.de/fileadmin/website_uni_ulm/iui.inst.100/institut/Papers/Prof_Rukzio/2010/SchildbachMobileHCI2010.pdf); [LMU slides](https://www.mmi.ifi.lmu.de/lehre/ss10/os/material/DA_Abschlussvortrag_Bastian_Schildbach.pdf)
- [B, thesis] Ng (University of Glasgow, 2016): all studies showed reduced targeting performance when users were walking and encumbered. — [Glasgow thesis](https://theses.gla.ac.uk/7185/1/2016ngphd.pdf)
- [B, mixed] Some studies find walking mainly slows interaction and has little effect on accuracy, or affects only small targets. — [Wobbrock MobileHCI 2008](https://faculty.washington.edu/wobbrock/pubs/mobilehci-08.pdf); [Crossan et al. 2009](https://www.dcs.gla.ac.uk/~rod/publications/CroMcGBreMur09.pdf)
- [B, arXiv 2021] Touch-pointing time and error rates worsen as walking speed increases (FFitts law modelling). — [arXiv 2101.05244](https://arxiv.org/pdf/2101.05244.pdf)
- [B, standard] WCAG 2.2 SC 2.5.8 Target Size (Minimum), AA: targets at least 24×24 CSS px, or spaced so that a 24 px offset separates them. WCAG 2.2 became a W3C Recommendation on 5 Oct 2023. — [W3C Understanding 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum); [What's new in WCAG 2.2](https://w3.org/WAI/standards-guidelines/wcag/new-in-22/)
- [A] Smaller text increases the polarity penalty, and bright ambient light improves legibility of all text. — [Dobres et al. 2017](https://pubmed.ncbi.nlm.nih.gov/28166901/)
- [B] Apple HIG: contrast should be at least 4.5:1, and "strive for 7:1, especially in small text" for custom colours. — [Apple HIG Color](https://developer.apple.com/design/human-interface-guidelines/color.md)

### Inferences
- Treat the gym as a "situational impairment" context, like walking: elevated heart rate, hand tremor after heavy sets, chalk or sweat on the fingers, glance-only attention. The walking-study evidence is the closest proxy. Using it here is an inference; no study was found that tests touch accuracy immediately after resistance exercise.
- Practical spec derived from the evidence: primary in-workout targets of at least 48 dp/px (about 2× the WCAG floor; Material and Apple conventions of 48 dp / 44 pt are well known but not re-verified in this session), generous spacing, and set/rep/weight numerals at hero size. Aim for ≥7:1 text contrast on core workout screens (Apple's stricter target), since dark polarity plus glance reading is the hardest legibility case.
- Outdoor or bright conditions push auto-brightness to 100%. That is where dark mode saves the most battery (39–47%), and where all polarities read well.

### Gaps
- No study found on touch accuracy or reading speed right after resistance-training sets (heart rate, tremor, sweat).
- No study found specifically on minimum font size for glanceable numerals in fitness apps.

## Accessibility: contrast, CVD prevalence and status colours

### Takeaway
WCAG 2.2 AA requires 4.5:1 for normal text, 3:1 for large text, and 3:1 for UI components and graphics. Colour must never be the only signal. About 8% of men of Northern European ancestry have red–green colour-vision deficiency, which matters for a male-skewed Polish gym audience. So red/green "success/fail" colours need a second cue (icon, text, shape) or a CVD-safe pair such as blue/orange. TANQ's accent #e76624 passes as text and UI on dark backgrounds but fails with white text on top of it.

### Cited Findings
- [B, standard] WCAG 2.x: SC 1.4.3 Contrast (Minimum) requires 4.5:1 for text and 3:1 for large text (≥18 pt, or ≥14 pt bold). SC 1.4.11 Non-text Contrast requires 3:1 for UI component boundaries, states and meaningful graphics. SC 1.4.1 Use of Color says colour must not be the only visual means of conveying information. (Standard text of WCAG 2.2; the Understanding pages could not be fetched in this session.) — [W3C WCAG 2.2 Understanding: Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)
- [A] Red–green CVD affects about 8% of men and about 0.4% of women among European Caucasians (Birch 2012, JOSA A review). — [PubMed 22472762](https://pubmed.ncbi.nlm.nih.gov/22472762/)
- [B] MedlinePlus puts it at about 1 in 12 males and 1 in 200 females with Northern European ancestry. — [MedlinePlus Genetics](https://medlineplus.gov/genetics/condition/color-vision-deficiency)
- [C/B] Deuteranomaly alone mildly affects about 5% of European males and is the most common subtype. — [Wikipedia, Color blindness](https://wikipedia.com/wiki/Daltonian)
- [Computed] WCAG contrast of TANQ's accent:
  - #e76624 on #121212 = **5.64:1**, which passes AA for normal text and UI.
  - #e76624 on #000000 = 6.32:1.
  - #e76624 on #1e1e1e = 5.02:1, which still passes AA text.
  - White #ffffff on #e76624 = **3.32:1**, which fails AA for normal text and passes only for large text or UI.
  - #121212 on #e76624 = 5.64:1, so dark text passes on orange buttons.
  - #ffffff on #121212 = 18.73:1.
  - (Calculated locally with the WCAG 2.x relative-luminance formula.)
- APCA (WCAG 3 candidate contrast method): its current standing could not be confirmed. WCAG 3 remains a draft and is not a conformance target. — [search returned no authoritative status; see W3C What's New in 2.2](https://w3.org/WAI/standards-guidelines/wcag/new-in-22/)

### Inferences
- With roughly 1 in 12 male users affected, red-vs-green status (e.g., PR achieved vs failed rep, set done vs skipped, "up vs down" progress charts) is a real usability risk for TANQ. Use redundant encoding (check/x icons, text labels, filled vs outlined) and prefer blue vs orange (or blue vs red) pairs for chart up/down. TANQ's orange accent pairs naturally with a blue secondary for CVD safety.
- On primary orange buttons, use near-black text (#121212, 5.64:1) rather than white (3.32:1). Alternatively, darken the orange for white-text buttons. Note that dark-on-orange is the convention in several fitness apps (inference; not verified here).
- Keep the accent's use for UI chrome (icons, active states, progress rings) above 3:1 against every surface elevation. At #1e1e1e it is 5.02:1, so there is headroom.

### Gaps
- The current status of APCA or WCAG 3 contrast could not be verified (W3C pages blocked; search gave nothing authoritative).
- No CVD prevalence data specific to Poland was retrieved. The Northern-European figure is the closest proxy.
- No published "recommended CVD-safe status palette" from a standards body was retrieved. The blue/orange recommendation is general practice (inference), not a cited standard here.

## Dark-theme design guidance (Material, Apple, true black vs dark grey)

### Takeaway
Material recommends #121212 (not #000) as the base dark surface. It shows elevation with lighter overlays instead of shadows and uses desaturated accents. Apple's dark palette uses dimmer backgrounds with brighter foregrounds and is not an inversion of light mode. Pure #000 on OLED causes visible smearing when scrolling and saves almost no power compared with very dark grey. A dark-grey base (#0f–#12 range) with a slightly desaturated or lightened orange for text-sized uses is the best-supported setup.

### Cited Findings
- [B] Material Design 2 dark theme: recommends **#121212** as the dark surface, dark enough to support white text. Brand-tinted surfaces are made by overlaying the primary colour at low opacity (e.g., #121212 plus 8% primary gives #1F1B24). Elevation is expressed through lighter overlays, not shadows. — [Material Design: Dark theme (M2)](https://m2.material.io/design/color/dark-theme); [Google Design: Material dark theme](https://design.google/library/material-design-dark-theme)
- [B] Material: use dark grey rather than black to reduce eye strain and "pixel-bleed/smearing," and **desaturate** colours on dark surfaces. Saturated colours can "vibrate" visually against dark backgrounds, and desaturated tones also reach AA more easily. Primary colour at tone 200 passes 4.5:1 on all elevation surfaces. — [Material Design: Dark theme (M2)](https://m2.material.io/design/color/dark-theme); [Material dark theme codelab](https://codelabs.developers.google.com/codelabs/design-material-darktheme/)
- [B] Elevation overlay opacity follows a logarithmic function of elevation (Flutter/Android implementations cite Material spec). — [Flutter ElevationOverlay](https://api.flutter.dev/flutter/material/ElevationOverlay-class.html); [Android ElevationOverlay](https://developer.android.com/reference/kotlin/androidx/compose/material/ElevationOverlay)
- [B] Apple HIG: Dark Mode uses "dimmer background colors and brighter foreground colors," which are not simple inversions of light colours. Vibrancy helps foreground content stand out. Contrast should be at least 4.5:1, and aim for 7:1 for small text. Test Increase Contrast together with Dark Mode, because that combination can reduce contrast. — [Apple HIG Dark Mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode.md); [Apple HIG Color](https://developer.apple.com/design/human-interface-guidelines/color.md)
- [B] Apple App Store Connect publishes "Dark Interface" accessibility evaluation criteria. — [App Store Connect Help](https://developer.apple.com/help/app-store-connect/manage-app-accessibility/dark-interface-evaluation-criteria)
- [C] OLED smearing: OLED pixels switch off fast (~1 ms) but turn back on slowly (~10–20 ms), so dark content scrolling over true black smears. A grey level of about 5/255 (~#050505) looks black but avoids smear. Another guide suggests #0a0a0a. — [LookUp design, Medium](https://medium.com/lookup-design/designing-a-dark-theme-for-oled-iphones-e13cdfea7ffe); [MacRumors forum reports](https://forums.macrumors.com/threads/iphone-12-oled-black-smearing.2276007/); [OLED optimization guide (low-authority)](https://some-claude-skills-classic.pages.dev/docs/skills/dark_mode_design_expert/references/oled-optimization)
- [C] Users and designers find light text on pure black harsh. Off-white body text (not pure #fff) on dark grey is commonly recommended. — [LookUp design, Medium](https://medium.com/lookup-design/designing-a-dark-theme-for-oled-iphones-e13cdfea7ffe)

### Inferences
- **Base surface:** #121212 (Material) or a slightly darker #0d0d0f–#111 for TANQ. This avoids OLED smear and halation, costs virtually no battery compared with #000, and leaves room for 2–3 lighter elevation steps (cards, sheets, the active-set row).
- **Accent:** #e76624 is fairly saturated. On large fills (buttons, progress rings) it is fine. For small orange text on dark grey, consider a lighter, less saturated tint (a "200/300" tone) to reduce vibration and push contrast toward 7:1. Keep the full-saturation orange for the hero CTA and active states.
- **Text:** primary text off-white at about 87% white, secondary at about 60%. This is Material's high/medium-emphasis convention; the exact opacities were not re-verified here.
- **Status colours on dark:** desaturate green and red as well, and pair them with icons (see the CVD section).

### Gaps
- The exact Material elevation overlay percentages per dp were not retrieved (page not fetched).
- No controlled study was found quantifying OLED smearing perception at #000 vs #121212. The evidence is anecdotal or engineering-based.
- Material 3's newer dark surface tones (tonal surface containers instead of overlays) were not verified in this session.
