# Static Portfolio

This is a build-free portfolio site made with plain HTML and CSS for maximum speed, stability, and hosting simplicity.

## Files

- `index.html` contains the content and structure.
- `styles.css` contains the full visual design.

## Customize

1. Replace `Your Name`, `hello@example.com`, and social links in `index.html`.
2. Update the project cards with your real work.
3. Change the page title and meta description for your name and focus.

## Deploy

Upload the folder to any static host such as GitHub Pages, Netlify, Cloudflare Pages, Vercel static hosting, or a traditional web server.

## Study Cards

The build-free study app lives at `/study/`. Reviews are scheduled in the current browser for each deck and mode. Correct answers start at one day and double up to 180 days. Missed cards come due again after one minute.

The **Load a deck** control accepts JSON with a `name` and an `items` array of at least four entries. Each entry has a unique `name` and an `image` containing a same-origin image URL or an embedded PNG, JPEG, WebP, or GIF data URL. Imported decks are available for the current session. Reload the same file to resume its saved reviews.

To ship a permanent photo deck, host the assets in the repository and use `imageDeck(id, name, items)` from `study/decks.js`, with a stable `id` on each item. Register the deck in `study/study.js`.

Blackjack follows [Wizard of Odds multi-deck basic strategy](https://wizardofodds.com/games/blackjack/strategy/4-decks/), using hard and soft totals for the three available actions. Flag artwork and country codes come from [flag-icons](https://github.com/lipis/flag-icons/tree/4612960fd030e9e37648ec0f0cd19a663e27831e) under its [MIT license](study/flags/LICENSE).
