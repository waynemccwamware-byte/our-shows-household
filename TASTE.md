# The household's taste, for "Shows you might like"

Read this before any work on suggestions, or when a Netflix, Prime or Apple TV file arrives.

**The goal (Wayne, 26 Dec 2026):** learn what this household likes from what it has really watched, and let that drive "Shows you might like".
Three things feed it: the streaming services' own records (Netflix first; Prime and Apple TV as they arrive), the shows on the list, and the thumbs
up or down given on suggestions, now and in future.

## What Wayne decided

- **A "show" is a movie or a series**, everywhere: the list, the records and the suggestions.
- **One household.** The two of them nearly always watch together, so every profile counts as both, with no names kept.
- **What makes the list:** a thumbs up, or more than 90% of a movie, or more than 4 episodes of a series, or all of a series that has 4 or fewer (Wayne, 27 Dec 2026).
  - Different episodes add up across profiles; the same episode twice counts once. A movie finished in several sittings counts as one viewing.
  - One thumbs up from either is enough. Trailers and previews don't count. Guests' shows are struck out when Wayne says so.
- **Sean is a separate household** (Wayne, 27 Dec 2026): his viewing never goes into this list. He gets a copy of his own: a second site from this same repo, with its own list, passcode, services, taste and TMDB key. Not made yet; it comes after this one is live. No need to ask him: he has been following the app. He finds the help page (`site/help.html`) from the foot of the app, even with an empty list.
- **Loading a record:** each household's own Claude does it from the files, as here. No upload button.
- **Two results:** a readable list for them to keep, and a data file for this app.
- **Only shows released in the last 12 months** (6 until 27 Dec 2026, when Wayne widened it). No older ones, however good the match.
  **But YouTube's own free movies may be up to 10 years old** (Wayne, 2 Jan 2027; he has Premium, so no ads): free ones only, nothing to rent or buy, rated 6.8 or more.
- **Up to 15 suggestions.** The list gets shorter as they act on it, and fills up again the next time they come into the app.
- **Outline first:** Wayne wants a clear outline of how it will work, and says yes to it, before anything is built.
- New suggestions are shown to Wayne beside the old ones before they go live.

## How it is weighed (proposed on the Mac Mini, Wayne agreed to the idea; the numbers are ours to tune)

- For: a thumbs up most (two thumbs more), then a series that passes the rule, then a movie. Recent years count more.
- Against: a thumbs down, and a series dropped after an episode or two. A thumbs down on a series they watched at length counts neither way.
- Thumbs down given in this app can take away at most half of their liking for a kind of show, however many there are (29 Dec 2026). Without that, some twenty on dramas left no suggestions.
- Already seen, liked or not: not suggested again.
- **The list and the thumbs given in this app count for more than any service's record.** Future thumbs keep doing so.

## Privacy

This repo is public. **Never commit a service's file, a title from it, or the data made from it.** The files stay on the Mac; open only the viewing, ratings
and My List parts, not billing, devices or addresses. The app gets titles, kinds and weights only, in Netlify Blobs behind the passcode. Nothing of it goes in parents-tv either.

## The records

- **Netflix:** `ViewingActivity.csv` (each viewing, time watched, position reached) and `Ratings.csv` (thumbs: 1 down, 2 up, 3 two up). Movie lengths aren't in it: we take
  them from Wikidata; about 80 movies had none found and are listed apart as "probably finished".
- **Prime Video:** Amazon's "Request your data", Prime Video. **Apple TV:** privacy.apple.com, "Request a copy of your data", Apple Media Services; the file is removed 14 days after it is ready.
  Whether thumbs are in either is not confirmed. Look at the columns first, then apply the same rules, and store as `taste/prime` or `taste/apple`.
- **PBS:** no download, but the Viewing History page (pbs.org, My List, signed in) gets its list from `/api/profile/viewing-history/`: every video with seconds watched and length, newest first, no dates (worked out from the order and the premieres). Leave out previews and clips. Stored as `taste/pbs`.
- **HBO Max:** unknown.

## Where it stands (27 Dec 2026)

- Netflix read, the rules applied, the readable list made on the MacBook (Documents, Our Shows).
- Live since v1.8, with movies. The scripts that read the file are in `tools/taste/`; the Netflix taste is stored as `taste/netflix`.
- Movies come from TMDB (`netlify/movies.mjs`). Wayne has the key, set at Netlify as `TMDB_KEY` (Production and Deploy Previews); it works. `/api/might?why` lists the movies that came. TMDB wants its logo and notice shown, no use in an AI app, and nothing kept past 6 months.
- A new season of a series they liked is suggested, if it is past the last season they saw.
- Prime read and live (27 Dec 2026). Its `Viewing History.csv` misses some viewings that `Watch Events.csv` has: compare the two. Thumbs are in `Customer Feedback.csv`.
- Next: the Apple record when it comes (Wayne drops it in the chat), then a copy of the app for Sean.
- Not done: a movie given up on after some 20 minutes doesn't count against its kind yet. Season 4 and up of a series never watched is left out, and only close matches are shown, up to 15, however few: he saw the list filled up with looser ones and chose the short one (Wayne, 27 Dec 2026).

**Language (Wayne, 29 Dec 2026):** good dubbing is fine, but they rarely watch a show that isn't in English without it. So a foreign show is suggested only when its service is known to have English audio (`netlify/voice.mjs`), which leaves out foreign shows on PBS and Hulu, whose audio nobody lists reliably.
