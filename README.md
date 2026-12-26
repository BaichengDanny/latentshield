# LatentShield project homepage

Accepted at ICLR 2027.

[Website](https://baichengdanny.github.io/latentshield/) · [Preprint](https://arxiv.org/abs/2612.12681) · [Models and datasets](https://huggingface.co/collections/furonghuang-lab/latentshield)

## Preview

Open `index.html` directly, or run the following from the repository root and visit [the local preview](http://127.0.0.1:4173/).

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

The static page has no build step or runtime dependencies. All fonts, diagrams, and media load locally. GitHub Pages serves the repository root on `main`.

## Maintaining the page

- `index.html` contains the main explanation, inline workflow diagram, static comparisons, author list, resource links, and citation. Keep the BibTeX block in sync with `assets/latentshield.bib`.
- `data.js` stores fractions from [Appendix E](https://arxiv.org/html/2612.12681v1#A5). Table 5 supplies mean failure rates, Table 7 covers unseen topologies, and Tables 8–12 give accuracy. Keep the five models in the same order throughout.
- `app.js` renders percentages and standard deviations in percentage points. Changing models selects that model’s setting from [Table 6](https://arxiv.org/html/2612.12681v1#A5.T6). Changing the setting updates both failure rate and accuracy. The four-test example stays fixed at Qwen3-4B p10.
- `styles.css` handles reflow, focus, forced colors, reduced motion, and printing. The three silent videos each have a text equivalent. The encoded-output example in Results follows Figure 9 and Appendix E.3. The walkthrough is illustrative and starts only on request.
- `assets/favicon.svg` is the project icon used in the header, hero, walkthrough, footer, and browser tab. `assets/social-icon.png` is the same icon on white for link previews. Charts use the paper’s reported values. The self-hosted DM Sans font is distributed with its [OFL license](assets/fonts/dm-sans-OFL.txt). The hero title uses Besley, also self-hosted under its [OFL license](assets/fonts/besley-OFL.txt).

## Quick checks

1. Tab to the skip link. Test navigation, the high and low risk settings, the walkthrough slider, and the expandable sections with the keyboard.
2. On Qwen3-4B at p10, confirm a mean failure rate of 11.1% versus 17.4%. At p50, the comparison should change to 19.1% versus 17.4%, with a higher failure rate.
3. Select the nine-agent topology. The rates should be 18.5% and 9.0%. Copy the citation and compare it with `assets/latentshield.bib`.
4. Check mobile reflow, increased text spacing, visible focus, reduced motion, and keyboard access to wide tables. With JavaScript disabled, check the main findings, paper links, videos, author list, and citation text.
