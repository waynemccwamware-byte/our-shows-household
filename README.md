# Our Shows

Our household's list of shows to watch: what is out now, what is coming, what we are waiting for, and suggestions.
Live: https://our-shows-household.netlify.app (add `?tv` for the TV layout, `?demo` for sample data that saves nothing)

Netlify deploys this repo from `main`. **A push to `main` is the deploy.** Small changes go straight to `main`; bigger ones go to a
branch preview first, then public on Wayne's OK.

- `site/`: what is public. `index.html` is the page; `parse.js` reads a typed or spoken line into a show and formats dates.
- `netlify/functions/`: `enter` (household passcode), `shows` (the shared list), `might` (suggestions, from TVmaze), `dates` (Confirm dates, from TVmaze), `page` (a show's own page at its service), `taste` (what a service's own record says of the household), `voice` (what the shows are spoken in), `preview` (their trailers), `star` (what a title said on the TV may be).
- `netlify/house.mjs`, `pick.mjs`, `dates.mjs`, `first.mjs`: shared code for the functions. `first.mjs` is only the starting list, used once.
- `site/star.html`: the small window the TV's star button opens over any app (parents-tv, `StarAdd.java`), `?from=Netflix` the app's service, `?demo` saves nothing. It ends by going to `done:title|line`, which the TV shows. `netlify/star.mjs` has its rules, `tools/test-star.mjs` tries them.
- `site/help.html`: how to tailor the suggestions; anyone can read it, so no titles or names of ours in it.
- `tools/test-parse.mjs`: run `node tools/test-parse.mjs` before any push that touches `parse.js`.
- `tools/test-dates.mjs`, `tools/test-find.mjs`: the same for `netlify/dates.mjs` and `netlify/find.mjs`. `tools/test-taste.mjs`: for `netlify/pick.mjs` and `netlify/taste.mjs`. `tools/test-voice.mjs`: for `netlify/voice.mjs`. `tools/test-preview.mjs`: for `netlify/preview.mjs`.
- `package.json`: `@netlify/blobs`, which Netlify installs when it builds.

## Rules

- **Suggestions and the household's taste: read `TASTE.md` first.** It has the goal, Wayne's rules, the privacy limits and where the work stands.
- **Never clear or rewrite the saved data**: the Netlify Blobs store `our-shows` holds the list and the passcode (hashed). It is not in this repo.
- Always this one Netlify site (`our-shows-household`, 86cf6d5f-f106-491f-85c7-316be932563c). Never create another.
- Dates are shown as ddMMMyy (17Jan27) here, for compactness. The GeezerGeek apps use dd-mmm-yyyy.
- Entry takes any common date format, in any order with the show and service. With no year, it is the next time that date comes.
- No date means out now (Watch now). Any doubt about the date (TBA, `?`, a season, a month or year alone) means Waiting for news.
- Confirm data (Confirm dates until v1.12.1) never trusts a foreign air date: imports (most PBS dramas) come back as not confirmed and stay as they are.
- A show's `sure` is the date that was confirmed, green while it equals `when`; the server drops it when the date changes.
- A show's `link` is its own page at the service. It is looked up when a show is added (`netlify/find.mjs`), and by
  Confirm dates for those without; paste one into the line under Edit to set it yourself. Only a whole, single match counts: no link is better than the wrong show. Without
  one, the button searches the service, or opens its front door (HBO and Hulu take no link to a search). `netlify/links.mjs` says which sites are kept.
- What a show is spoken in (`netlify/voice.mjs`): the language is TMDB's, the audio the Streaming Availability API's (Netlify setting `DUB_KEY`, free, 1,000 questions a month, so answers are kept).
  "English" alone is not believed for a foreign show: PBS and Hulu say it of everything. Only English beside another language counts as dubbed. A show's `voice` (`en`, `dub`, `sub`) is what the household said, and comes first.
- Watch preview (`netlify/preview.mjs`): a trailer or teaser that TMDB lists for the show, in YouTube's player under the buttons of the show's own window, which grows for it; one that plays only at YouTube opens there, and so does one that doesn't start on the TV. A new season's own before the series'. Only when it is surely that show: no button is better than another show's trailer. `/api/preview?why` says what each is of.
- The TV's home screen (spiffyspaceman/parents-tv, `OurShows.java`) lets no other site open, so `?tv` hides the Watch button unless it also has `?opens`.
- This repo is the only source. The copy in parents-tv (`web/our-shows`) is older: never publish from it.
- Bump the version in the page footer with each change.
- A household app: it follows the GeezerGeek apps' way of working (repo, deploys, previews, version), but it is not on
  the Control Panel, Open Counts, the shared footer or the app-to-app navigation.

- `taste/netflix` in the store is made on the Mac from the file Netflix sends: titles, kinds and a weight, no dates or times. **Never put it, or the file, in this repo.**
  Shows on the list and thumbs given here count for more (`TASTE` in `pick.mjs`). `prime` and `apple` can be added the same way (`netlify/taste.mjs`).

## Versions

- v1.17 (02-Jan-2027): a small page for the TV's star button: a title said or typed over any app is looked up, chosen and added
- v1.16 (02-Jan-2027): Shows you might like has YouTube's free movies too, up to ten years old, with their year; Watch searches YouTube for them
- v1.15 (29-Dec-2026): Watch preview on a show, in every section: its trailer or teaser plays under the buttons, in the show's own window, where there is one
- v1.14 (29-Dec-2026): thumbs down given here take away at most half of the liking for a kind of show
- v1.13.2 (29-Dec-2026): the four cards keep their places when there are no suggestions left
- v1.13.1 (29-Dec-2026): with four cards, when the suggestions were updated and the version share one line that fits on the screen; TMDB's notice is below it
- v1.13 (29-Dec-2026): on the TV, computers and iPads the four cards are two by two on one screen, in equal rows, each scrolling by itself; each title has its count
- v1.12.1 (29-Dec-2026): Confirm dates is now Confirm data: it checks the languages too, for every show on the list
- v1.12 (29-Dec-2026): a show not in English says its language in every section, Ger, or Ger+ where it is dubbed into English (ISO 639-2/B codes; the show itself says it in full); Language on a show puts it right; Shows you might like has foreign shows too, but only those dubbed into English
- v1.11 (27-Dec-2026): Shows you might like looks back twelve months, not six
- v1.10.5 (27-Dec-2026): PBS viewing history counts toward the suggestions
- v1.10.4 (27-Dec-2026): entries closer together on the TV
- v1.10.3 (27-Dec-2026): on the TV everything is a fifth smaller, so more fits
- v1.10.2 (27-Dec-2026): section titles in amber
- v1.10.1 (27-Dec-2026): Shows you might like leaves out season 4 and up of a series they never watched
- v1.10 (27-Dec-2026): a name that isn't a show's gets "Did you mean…?", up to three to pick from, or Keep mine; apostrophes and capitals are put right by themselves; Confirm dates offers names too, each with its own tick
- v1.9 (27-Dec-2026): a show added without a service finds its own (TMDB's where-to-watch, then TVmaze); on several, PBS, Netflix, Apple, HBO, Hulu, then the rest; Confirm dates shows a missing or wrong service too, and Update puts it right
- v1.8 (27-Dec-2026): Shows you might like has movies too (from TMDB), up to 15, from the last six months; goes by what the household watched and liked on Netflix; fills up again on coming back in; a Help page on tailoring them
- v1.7 (26-Dec-2026): a show added without a link finds its own page at its service, so Watch goes to it; Confirm dates does the same for the rest
- v1.6 (26-Dec-2026): a Watch button on shows in Watch now and Waiting for news, to the show's own page at its service
- v1.5.1 (26-Dec-2026): Back and Escape close Confirm dates too
- v1.5 (26-Dec-2026): a confirmed date is green, by Confirm dates or by "Date is confirmed" on the show
- v1.4 (26-Dec-2026): Confirm dates button, checked against TVmaze; moved dates are saved only by Update
- v1.3 (26-Dec-2026): a show entered with no date goes to Watch now; TBA, `?`, "Spring?" and the like go to Waiting for news
- v1.2 (26-Dec-2026): moved to GitHub; version shown in the footer
- v1.1 (26-Dec-2026): any common date format; dates shown as ddMMMyy
- v1.0 (26-Dec-2026): show, service and date in any order
