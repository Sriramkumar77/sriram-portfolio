# Sriramkumar M · Portfolio

Static landing page. No build step. Open `index.html`.

## Fill the empty cards

Each project card in `index.html` (search `EDIT:`) has these slots, all styled in muted italic with the class `slot`:

- Cover: add `<img src="assets/smartstay.jpg" alt="...">` or a looping `<video autoplay muted loop playsinline>` inside `.card__media`. Remove the `.card__drop` hint.
- One-line summary, Role, Year, Problem.
- Two metrics (big number plus label).
- Case study link: set `href` and remove `aria-disabled`.

Remove the `slot` class from text you have filled in.

## Files

- `index.html` content
- `styles.css` design tokens are at the top (`:root`)
- `script.js` hero lamp follows the pointer
- `assets/sriram.jpg` hero photo
