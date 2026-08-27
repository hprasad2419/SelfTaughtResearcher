# hprasad2419.github.io

Personal website of **Hemant Prasad** — PhD researcher in particle physics at the
University of Wrocław, working on lepton–nucleus interaction modelling in the NuWro
Monte Carlo event generator.

Live at **<https://hprasad2419.github.io/>**

## What's here

```
index.html            single-page site
404.html              fallback page
assets/
  css/style.css       styles (light + dark, system-aware with a manual toggle)
  js/main.js          theme toggle, scrollspy, reveal-on-scroll, hero event display
  img/hemant.jpg      portrait
  img/og.jpg          social preview card
  HemantCV.pdf        downloadable CV
.nojekyll             serve files as-is, no Jekyll build
```

No frameworks, no build step, no trackers. Fonts come from Google Fonts; everything
else is local.

## Editing

Content lives directly in `index.html` — sections are marked with comment banners
(`HERO`, `ABOUT`, `RESEARCH`, `PUBLICATIONS`, `TALKS`, `TOOLKIT`, `CONTACT`).

To add a publication, copy an existing `<li class="pub">` block and swap the title,
venue, year, DOI and arXiv links.

To change the colour scheme, edit the custom properties at the top of
`assets/css/style.css`. The palette is defined three times: light on `:root`, and dark
in both a `prefers-color-scheme` block and a `[data-theme="dark"]` block so the manual
toggle wins in either direction.

## Local preview

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.
