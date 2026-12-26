# Our Shows

Read README.md first: it has the layout, the rules and the version list.

- A push to `main` publishes to the live site. Small changes go straight there; bigger ones go to a branch preview for Wayne's OK first.
- Never touch the saved data (Netlify Blobs store `our-shows`), and never create another Netlify site.
- Run `node tools/test-parse.mjs` before pushing any change to `site/parse.js`.
- Bump the version in the page footer and the README's version list with each change to the app.
