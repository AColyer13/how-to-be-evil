# How to Be Evil

An honest account of how people have manipulated others throughout history and today, written so readers can recognize it.

The title is blunt on purpose. The site shows what evil people have done and are doing. It is written from the victim’s and the public’s point of view. It is not a tool for manipulating, scamming, or harming anyone.

Intended URL: https://acolyer13.github.io/how-to-be-evil/

## What the site covers

- Documented historical cases: frauds, propaganda, cults, con artists, abusive regimes and institutions, and corporate deception
- Theories that try to explain those cases, labeled as theories
- Present-day trickery: scams, disinformation, dark patterns, algorithmic amplification, deepfakes, romance and investment fraud
- Dangerous philosophy: ideas used to justify domination, with critiques
- Defense: how to spot, check, and resist, including the overview “How not to be manipulated?”
- Half-truths: how a mostly true claim can still mislead
- Being evil for a good cause: ambition is neutral; means and who pays the cost are not

Proven cases are kept apart from theories and allegations. Contested claims are labeled. Sources are named.

A related library, [Architecture of Influence](https://acolyer13.github.io/power-dynamics/), treats influence as something to decode and defend against. Concept readings there use The Principle, The Mechanism, The Historical / Real-World Case, and The Defense. This site uses the same four parts, with a strong defense section.

## Build

The site has no package dependencies. Node.js is enough.

```bash
node scripts/build.js
node scripts/check.js
```

The compiler reads `research/wiki/` and writes `_site/`. Navigation uses hash routes (`#/history`, `#/cases/madoff-ponzi`) so the library works under a GitHub Pages project path.

Open `_site/index.html` through a local static server:

```bash
python3 -m http.server --directory _site 4173
```

Then visit `http://127.0.0.1:4173/`.

## GitHub Pages

GitHub Pages is not enabled on this repository. Pull-request workflow runs build and check only.

`.github/workflows/publish-gh-pages.yml` publishes the built site to a `gh-pages` branch on pushes to `main`. After Pages is enabled by a repository admin, set the Pages source to that branch if the default GitHub Actions Pages deploy is not available.

## Privacy

No analytics, cookies, tracking, or third-party scripts or fonts.
