# South Express

A Malayalam news site built as plain files, with no packages to install (Node 22 or newer). Only the games use a database.

| Command | What it does |
|---|---|
| `npm run collect` | Reads the news sources and writes new stories (needs `GEMINI_API_KEY`) |
| `npm run daily` | Once a day, writes the explainer and the good news (needs `GEMINI_API_KEY`) |
| `npm run live` | Refreshes gold, currency, cricket and weather |
| `npm run build` | Builds the site into `dist/` |
| `npm run serve` | Shows it at http://localhost:8080 |
| `npm test` | Checks the code |

GitHub runs `.github/workflows/publish.yml` about every two hours: test, collect, build, save, put online. When the free 20,000 files are nearly used up, the oldest stories leave the site by themselves; hand-written ones always stay (`maxFiles` in `config.json`).

## Secrets
In the GitHub repository, open Settings, Secrets and variables, Actions, and add:
- `GEMINI_API_KEY`: from Google AI Studio, on a project with billing off
- `CLOUDFLARE_API_TOKEN`: a custom token with only Account, Cloudflare Pages, Edit
- `CLOUDFLARE_ACCOUNT_ID`

Then open Actions, Publish, Run workflow.

## Where things are
- `config.json`: name, links, sections, districts
- `sources.json`: news sources, blocked words, number of stories
- `/write/` on the site: your own stories (see "Your own stories"); `content/my-posts/` takes them as files
- `scripts/lib/pages.mjs`: About, Privacy and the other fixed pages

Photos come only from `content/checked-photos.json`: pictures somebody has looked at, each with the words a story must contain. A person's photo needs the name in the title. A story without one gets a general photo from `topics` in `content/stock-photos.json`: first by a word in the title, in the order of the list, then by the topic the AI named while writing (`topic` in the story; it chooses from the `about` texts), then by place; topics with `last` (countries, meetings) come at the end. A photo already on the page gives way to another one of a fitting topic. When nothing fits there is no photo. To add a topic: look at the picture first, no recognisable faces, no scenery beside hard news.

To correct a story, edit its file and add `"corrected": { "at": "<time>", "note": "<what changed>" }`; the note shows under the story. To remove a story, delete its file in `content/posts/` and add its slug to `removed` in `config.json`, because Cloudflare keeps deleted pages online for days. The next update takes it offline and it will not be collected again.

## Your own stories
`/write/` (editors only, like `/approve/`; `static/write.js`, `play/stories.mjs`) saves stories and drafts in the database. `npm run live` fetches the published ones into `content/own.json` and their photos into `static/photos/own-*.jpg` (`scripts/lib/own.mjs`), so they appear with the next site update, and changes too. They carry the mark "സ്വന്തം വാർത്ത" and are never dropped to make room.
- A story leaves the site only when it was taken off on `/write/`; an empty answer from the database changes nothing.
- Drafts are only in the database and not in the weekly backup. Published stories are also kept here in the repository.
- Photos are made smaller in the browser, which also removes the place where they were taken.

## Government releases
Press releases from PRD Live run in full and without AI (`scripts/lib/releases.mjs`; `"full": true` in `sources.json`), with the mark "സർക്കാർ അറിയിപ്പ്". `categorySections` gives each PRD category a section and an importance. For 24 hours those with importance 3 or more go before other news in the Kerala and Thiruvananthapuram places, the other front stories and each section; World, India and Gulf keep their places. Job and course notices (2) do not. The front page shows the beginning and the story page the full text. PRD's own photos are used with credit (Hashim, 2026-12-31), but not the agency stock pictures it sometimes adds.
A release that PRD changes within 7 days is changed here too, unless it has a `corrected` note.

## How AI stories are kept in check
Each one links to its sources and says AI helped. Before it goes online a second request (`scripts/lib/guard.mjs`) looks for every name, place and "who did what" in the sources and must quote them; what is not found, or could not be checked, is not published. Fixed rules also stop crimes involving children and named private people in crime stories. A story is thrown away if it has a number the source does not have, is not in Malayalam, or, for headline briefs, is not reported by two different sites. Mistakes can still get through.

When three or more sites report an event, the brief may have a longer part (`more`): each sentence names its headlines, is checked against those alone, and falls out by itself. It is shown only on the story page.

## Kerala first, no repeats, few AI requests
- Repeats (`scripts/lib/events.mjs`): the AI sees the last 60 stories with numbers and says which one an event continues; `matcher` compares the words of both as well, without AI. An update goes into the first story (`joinStory`): same address, new title and text on top, the older text below under "നേരത്തെ വന്നത്" (`earlier`), `first` keeps the first date. Only for 36 hours, and never into a corrected story, an own one or a release. The front page also never shows two stories about one event.
- Balance (`balance` in `scripts/lib/headlines.mjs`): from India and the world together never more new stories than from Kerala, and at most two each (one each when there is little from Kerala). Importance 5 always goes in. The front page shows up to 10 stories of Kerala, 9 of the districts, 4 of the Gulf and 3 of each other section; the three stories below the five fixed places are from Kerala.
- AI requests: one request writes all briefs of an update and one checks them. `askNow` leaves at least 75 minutes between two (200 at night in India), and the next one reads the headlines of the whole gap. Single headlines of world and India that no other site has are not sent. The daily explainer stops after five requests in one update. The log line "Done." counts the requests.
- Names (`scripts/lib/spelling.mjs`): well-known names with a wrong vowel, such as ശബരിമല, are mended in every AI story. Add a name to `NAMES`, up to where its endings begin.
- Photos of people should not show an old office, campaign or event. When none fits, leave the person out: the story then gets a general photo.
- Phones: a section shows three stories and `.show` opens the rest; the round buttons (`.tools`) hide while reading downwards. The film of the table loads after the news, or at the first touch.

## The newspaper on the table
The front page is a 3D scene: scrolling moves a hand that takes the tea away and a hand that opens the paper. `static/table/wide` (computers) and `static/table/tall` (phones) hold the 100 rendered pictures of the movement, ten to a file (`cam.json` has each length), each with a mask that shows where bare paper is visible. `static/paper.js` prints today's stories onto the moving pages, so the pictures never need rendering again. Steam and leaf shadows are drawn live. People who ask their device for less motion get the newspaper directly.

`tools/3d` holds the scene: 7 tables and 6 drinks, one random pair on each visit (`static/pick.js`; `/?scene=rock-lemon` shows a chosen pair), and an empty glass after 15 minutes. To render it again, run the workflow "Render the table scene", fetch its `scene/*` branches into one folder, run `python tools/3d/pack.py <folder>` and delete the branches. `tools/3d/light.py` makes a finished table's phone pictures lighter without rendering. `tools/3d/swatch.py` makes the table around the page.

Festival tables (`tools/3d/festivals.py`): Onam, Vishu, Eid, Christmas (15 to 31 December) and New Year (1 to 3 January). `scripts/lib/festivals.mjs` says how many days before and after the feast each one is shown; the moving feast days come from `static/days.js`. The New Year table shows the year, so every year needs its own pictures: run the workflow with `["newyear2032"]` and pack them. A year without pictures simply has the ordinary tables. They come and go by themselves, India time. `/?scene=vishu-chai` shows one on any day.

## Light and rain on the table
`static/mood.js` makes the table follow Kerala: sunrise and sunset are worked out from the date, the weather comes from `weather.json` (the reader's own district if it is in Kerala, otherwise Ernakulam). It is drawn over the finished pictures, so nothing is rendered or downloaded for it. `/?sky=dawn`, `day`, `evening`, `night`, `cloud`, `rain`, `evening-rain` and `night-rain` show one of them; add `&scene=vada-black` for a chosen table. The drops vanish by themselves on a phone that draws fewer than about 22 pictures a second.

## Live boxes
`npm run live` saves `market.json`, `cricket.json` and `weather.json` in `content/`; a source that fails keeps its last good values. `scripts/lib/boxes.mjs` prints the boxes into the gaps on the front page and `static/live.js` moves them.
- Gold, silver, currency: xaus.com (free, commercial use allowed), and the daily CC0 currency-api as fallback and for the month's line. `functions/api/market.js` gives open pages a fresh price every five minutes. These are world prices, before Indian duty and GST.
- Cricket: India's tour articles on Wikipedia, so results come after the match, not ball by ball. The player of the match appears with the free photo from their own Wikipedia article (`scripts/lib/player.mjs`); without one, the player's Wikidata entry and Commons are tried, then a team shirt with the name is drawn (`scripts/lib/shirt.mjs`).
- Weather: MET Norway (CC BY 4.0), 14 districts and 8 Gulf cities.
- Calendar: `static/days.js` holds the holidays. The list for 2027 is official; 2028 to 2031 are worked out beforehand and marked as expected († and *), because Kerala publishes its list only a year ahead. To correct a day, change it in `MOVING`. After 2031 only fixed days and Easter go on by themselves.
- The gold film is rendered with `tools/3d/gold.py`, `goldmask.py` and `film.py`; the stumps picture with `ball.py`.

## My district and daily streak
Both stand above the front stories (`mineBox` in `scripts/lib/boxes.mjs`) and need no sign-in. The choice and the count stay in the reader's browser; clearing it, or another phone, starts again.
- My district: `static/mine.js` reads `/districts/<id>/news.json`: our stories of the last two weeks, then links to other sites whose headline names the district. `scripts/lib/local.mjs` finds the names; `local` in `content/headlines.json` keeps those headlines for a week. The weather box and the light on the table follow the choice, unless the reader picked a Gulf city.
- Streak: `static/streak.js`. A story, `/daily/`, an old paper or the opened front page in view for 5 seconds counts the day, and so does a finished game. Days follow the reader's own clock. Gold badge from 7 days; a missed day breaks it.

## Helpful boxes
Six boxes on `/daily/`, three of them on the front page in turn (`scripts/lib/daily.mjs`, `static/daily.css`).
- Health, money, scams and Pravasi help: `content/tips.json`, one tip a day from each list, then again from the start. Each tip names its source in `sources`. Keep the number of tips in each list odd, or half of them never reach the front page. **Rules and amounts change: check them against the sources every few months.**
- Big story explained: Gemini picks a story from the last two days and explains it from our own story and one Wikipedia article.
- Good news: a good story from our own news, or else a true story from the Wikipedia articles in `STORIES`.
- Both are saved in `content/daily.json` and go through the same number, language and leader checks as the news. If Gemini is busy, the next update tries again, and the last ones stay for up to two days.

## Daily cartoon and serial story
Both are made beforehand, so they cost nothing and need no AI on the day (`scripts/lib/serial.mjs`, `static/fun.css`).
- Cartoons: a new one at midnight in India, 30 in all, the last on 29 January 2027. `tools/cartoon/cartoons.mjs` holds the list, `kit.mjs` draws people and things, and `node tools/cartoon/render.mjs 31` makes the pictures with the words inside, so letters look the same on every phone. Add new ones at the end. No real people, parties, religions or communities.
- Story: `content/serial/1.md`, 30 parts, the first on 31 December 2026 and then one every evening at 7 in India until 29 January 2027. No further story is planned; one would be a new file `2.md` with its own `start`.
- On 31 January 2027 both leave the front page by themselves, for good (Hashim, 2026-12-31). `/story/` and `/cartoon/` stay readable.
- The next cartoon and part are in the page up to four hours early, hidden, and `static/turns.js` shows them at their hour, so a late site update does not matter.

## Games, sign-in and leaderboards
`/play/` has cricket and an auto rickshaw run; the guesses are on the front page. Each game gives up to 50 points a day, and the best game of the day counts. Days change at midnight in India, weeks on Monday.
- `functions/api/play/` receives the requests and `play/server.mjs` does the work: every answer is checked and scored there. `play/day.mjs` holds the days and weeks, `play/names.mjs` the rules for nicknames.
- `static/arcade/`: `rules.js` holds the rules of cricket and the auto run, `cricket.js` and `auto.js` draw them, `stage.js` runs them, `kit.js` has the sounds. The server gives each game a seed, gets the player's moves back and plays the game again with the same `rules.js`, so a made-up score is refused. Cricket is five overs or one wicket: `BOWLERS` lists five bowlers with six deliveries each. On the road the rows come closer and the gears go up after one minute (`gapAt`, `gearOf`), so every run ends. The two `.webp` pictures are for the front page.
- The database is Cloudflare D1, free plan (`southexpress-games`, named in `wrangler.toml`). It makes its own tables. When the free daily limit is used up the games pause until the next day, and nothing is billed.
- Google sign-in lives in the Google project that also holds the Gemini key (Google Auth Platform, "Web client 1"). `googleClientId` in `config.json` is public; there is no secret. A new site address must be added there as `https://address/play/`. An empty `googleClientId` switches games and leaderboards off.
- Stored: a fingerprint of the Google account number, nickname, points, date joined, games of the last two weeks, guesses and reports of the last two months. No email, no real name.
- To remove a bad nickname, in Cloudflare open the database, Console: `UPDATE players SET nick = NULL, nick_key = NULL WHERE nick = 'the name';`
- "Me too" and guesses work without signing in, so a determined reader can cheat. Don't give prizes on this basis.
- Challenges: after a game the player can send `/c/<id>` to a friend (`play/card.mjs`, `functions/c/`; it carries the WhatsApp preview and leads to `/play/?c=<id>`). The friend gets the same seed. These games can be practised, so they give no points. Challenges leave after 14 days.
- District against district: signed-in players pick a district; the table adds up this week's points of each district's ten best players.
- A new column goes into `SCHEMA` (last), `LATER` and `play/backup.mjs`.

## Grade 1 game
`/grade1/` (also `/GRADE1`) is a private learning game for one child: Malayalam and Arabic, 20 levels so far of a planned 100. It is not linked from the site and kept out of search. Never write the child's name or school in this repository, in commits or on the page.
- The lock: `functions/grade1/` lets every file through `gate` in `play/grade1.mjs`, which shows only the lock until a 6-digit code was typed on that tablet. A signed-in editor makes the code on the lock page under "For parents"; a new code closes the game on all tablets. Wrong codes a day are limited (`WRONG`). The code in this repository is public all the same; the progress is not.
- Progress is kept on the tablet and in the table `grade1`; `merge` in `static/grade1/rules.js` joins two tablets. The name stays on the tablet. `sw.js` keeps the whole game for use without internet; the build fills in its list of files.
- `items.js` has the words, `rules.js` the levels, questions and passing (8 of 10, bosses 12 of 15), `games.js` the five games, `ink.js` the check of the handwriting, `app.js` the screens. A test can't be left: that counts as not passed.
- Sounds: add the words to `items.js`, push, run `.github/workflows/grade1-sounds.yml` by hand. It records what is missing with the free Gemini voices on the branch `grade1-raw`. Then `python3 tools/grade1/cut.py <that branch's files> static/grade1/s`. The radio shares the daily limit. Somebody has to listen to new sounds: the parents' page plays them all.
- Pictures: `tools/grade1/pics.mjs`, from Microsoft's Fluent Emoji (MIT) and some of our own.

## Dialect, place and hidden object
Three small games a day, new at midnight in India (`huntBox`, `todayBox` in `scripts/lib/boxes.mjs`, `static/today.css`). They need no sign-in to play; points go to the same table as the other games, and the server checks them.
- Dialect (`static/dialect.js`, words in `static/dialect-words.js`): three local words a day, the reader touches a district on the map. 10 points for a right district, 5 for its neighbour. 75 words last 25 days, then they return. **A new word needs a source in `FROM`**, and all the districts that the source names; add words in groups of three, at the end.
- Name the place (`play/places.mjs`, `static/place.js`, list in `content/places.json`): a small part of a photo at midnight (30 points), a wider part from 2 pm (15 points), the answer at 8 in the evening. The page never carries the answer earlier. Free photos only (CC0, CC BY, CC BY-SA), with the photographer's name. `python tools/place.py photo.jpg id x y` cuts the pictures. They are shown in the order of the list, from 31 December 2026; **add new ones at the end**, before the list starts again.
- Hidden object (`static/hunt.js`, drawings in `static/hunt-things.js`): 20 points, 10 with the hint. It stands only in the boxes in `SPOTS`: never in a news story, in an ad or over anything. The place is known to the browser, so a determined reader can cheat.

## Your name in the paper
`/mypaper/` makes a birthday, wedding or anniversary front page to share. The picture is drawn in the reader's browser (`static/mypaper-draw.js`), so names and photos never reach a server and it costs nothing.
- Readers type only names; headlines and jokes come from `static/mypaper-words.js`, so nobody can print made-up news under our name. "Fun page, not news" stands under the logo, on the photo and in the link line. Keep all of these.
- `static/mypaper.webp` (front page) and `static/mypaper-share.jpg` (link picture) are samples made with the page itself.

## Old papers
`/papers/` is the pile of past days (box on the front page: the last seven), `/papers/2026-12-29/` the paper of one day (`scripts/lib/papers.mjs`, `static/papers.css`).
- Nothing is stored: each build puts every past day (Indian time, five stories or more) together again from `content/`. A corrected story is corrected there too, a removed one disappears, and so do days whose stories left the site for lack of space. Each day costs one file.
- The day pages repeat stories that have their own pages, so they carry `noindex` and stay out of the sitemap.

## Guesses and local problems
- Guesses (`play/predict.mjs`, `static/guess.js`): the winner of India's next match (25 points; closes at the start, or at midnight before the match day when the hour is unknown) and the price of a pavan on the next market day (50, 30 or 15 points within ₹100, ₹300 or ₹700). The questions and answers come from `content/cricket.json` (`next`, `results`) and `content/market.json` (`noon`: the first price after 12:00 in India each day). Points arrive with the first visit after the update that brings the answer. A match without a winner, or a day without a noon price, gives no points.
- Local problems (`play/report.mjs`, `static/report.js`): signed-in readers send up to three a day; nothing shows before an editor allows it at `/approve/` (`static/approve.js`). The sender's nickname is never shown. Reports leave after 60 days.
- To make somebody an editor, after they have signed in and chosen a nickname, in the database Console: `INSERT INTO editors (player) SELECT id FROM players WHERE nick = 'the name';`

## Reader's photo of the day
Signed-in readers send a photo on `/photo/` (`static/photo.js`, `play/snaps.mjs`); an editor allows it at `/approve/`, and `static/snap.js` shows it on the front page. One a day: each allowed photo takes the next free day. Without one for today, the last one of the past week stays, then the invitation.
- Photos are only in the database, never in this public repository, so that a photo taken back is really gone. They are not in the weekly backup.
- The browser makes the photo smaller and draws it again, and the server cuts out all hidden details (`cleanJpeg`).
- The sender must say that the photo is their own and that people in it agree, and can take it back on `/photo/`. A refused photo is deleted at once, the others after 60 days. Up to three a day from one reader, at most 60 waiting.

## Sponsors and "Advertise with us"
- One sponsor at a time in each of six places: `tea` (a band on the glass and a card beside it), `cricket` (the boundary boards and a line under the game), `gold` (a line in the gold box), `auto` (painted on the back of the auto rickshaw, and a line under the game), `radio` (cut into the top of the radio like a brand; the radio says it before the news, and its panel shows it), `table` (cut into the wood of the front page table; while it is free the table says "ഇവിടെ പരസ്യം നൽകാം"; `static/carve.js`). Each one is labelled "പരസ്യം" and comes and goes by itself on its days (India time).
- To add one, edit `content/sponsors.json`: `{ "tea": { "name": "Shop", "url": "https://shop.example/", "from": "2027-01-01", "to": "2027-01-31" }, "cricket": null, "gold": null, "auto": null, "radio": null, "table": null }`. The name has up to 24 letters. A faulty entry is left out and named in the build log.
- Shops can book by themselves on `/advertise/` (`static/book.js`, `play/bookings.mjs`): they choose place, weeks and first day, pay by UPI to `adsPay` (or by QR code to `adsUpi`; `scripts/lib/qr.mjs` draws it with the sum inside) and type the 12-digit payment number (UTR). Prices per week are `adPrices` in `config.json`; with a 0 there the form disappears. **The site can't see the money**: compare amount and UTR in Google Pay, then allow or refuse at `/approve/`. Refunds are made by hand in Google Pay.
- An allowed ad is fetched by `npm run live` into `content/booked.json` and starts and stops with the site updates, so a change can take a few hours. `sponsors.json` wins over a booking. An unchecked booking keeps its days for three days. A late yes moves the ad so that the shop gets all its days. `watch.yml` emails the owner while bookings wait. Phone and payment numbers stay in the database and leave six months after the ad.
- `/advertise/` is written in `scripts/lib/ads.mjs`. `adsWhatsapp` in `config.json` (number with country code) adds a WhatsApp button; empty means email only. `static/band.js` prints and bends the name on the glass, there and on the front page. The six pictures in `static/ads/` are taken from the real places without a name.
- `/rates/` is the tariff, a short link to send to advertisers: main banners by the month (private: the repository secret `AD_TARIFF`, seven numbers with commas, in the order of the banner places; never write them in a file, a test or a commit message here) with the contact person (`adsEditor`), then the six small places by the week (`adPrices`). It prints on three A4 sheets (`static/tariff.css`); every publish prints it with Chrome into a PDF for the download button (`npm run ratespdf`, only into `dist/`, never into the repository). The page is not in the menu, the sitemap or search engines: the main rates are only for people who get the link. `/advertise/` shows the same banner places with "Enquiry for rates". The pictures, `static/ads/*-sample.webp`, are the six places on `/advertise/` with the sample name.
- Main banners: seven places, sold by hand and put up by the editor on `/sell/` (editors only, like `/approve/`; `static/sell.js`, `play/posters.mjs`): place, picture, link, first and last day. A taken place shows until when. Two ads can never share a day in one place. The ads are in the database, and those still to come show nowhere else. `npm run live` fetches the ones of today into `content/posters.json` and `static/posters/own-*.jpg` (`scripts/lib/posters.mjs`), so an ad begins and ends with a site update; the timer in `publish.yml` starts one when `stamp` has changed. An ended ad can be put up again for 60 days. One can still be put in by hand in `content/banners.json`: `"top": { "name": "Shop", "image": "shop.jpg", "url": "https://shop.example/", "from": "2027-01-01", "to": "2027-01-31" }` or a list of these, with the picture in `static/posters`; `/sell/` counts its days as taken. Sizes and places are in `BANNERS`; story and side (`tall`) take a picture of any shape, portrait posters too, and show it without white. There is no banner inside a story, because most stories are one paragraph, and no floating one, because the breaking news line and the table are there. The numbered pictures in `static/tariff` show the places.
- Visitors: `static/site.js` counts each browser once a day, and `play/server.mjs` ("visitors") adds it up in the table `visits`. Robots are left out, one address counts at most 20 times a day, and counting stops at 20,000 a day to keep the free database for the games. The numbers are private: `/visitors/` shows them to editors only (`static/visitors.js`), and a browser that has opened that page as editor is no longer counted.

## Family notices and classifieds
`/family/` (birthday, wedding, death, remembrance) and `/classifieds/` (rent, jobs, land and houses, vehicles): paid, sent by readers and allowed by an editor at `/approve/`. Both also have a place on the front page.
- `static/notice-kinds.js` lists the kinds and their fields for the server, the form and the pages; `play/notices.mjs` checks what comes in; `static/notice-card.js` draws a card, `static/notices.js` runs the pages and the form, `scripts/lib/notices.mjs` writes them.
- Prices are `noticePrices` in `config.json` (`small`: a classified, per week). With one missing or 0 both pages disappear. Payment is by UPI and UTR, like the shop ads: **the site can't see the money**. One UTR works once, for an ad, a notice or a chai. An editor who is signed in can leave the UTR empty, for people who pay in cash.
- `housePoster` in `config.json` is the paper's own job poster on `/classifieds/` (pictures in `static/house/`, 720 and 1440 pixels wide). Take the line out when the job is filled.
- Everything is only in the database, never in this public repository, and shows at once when it is allowed, without a site update. It leaves within about ten minutes when an editor removes it; the words and photo are then deleted.
- A family notice is in the paper for 7 days, and at its own address `/n/<id>` for 90 days (birthday, wedding) or a year. The sender gets the address at once; until the yes it only says that the notice waits. It carries the WhatsApp preview (`play/notice-link.mjs`). An allowance that comes late moves the days, so nobody loses any.
- Against pranks: a payment, the sender's private name and phone number, and for a death a phone call before allowing it. Phone numbers and links are refused in the text. Jobs abroad are not taken (Hashim, 2026-12-31), because they need a government licence. Flat and plot projects are refused, because those ads need a K-RERA number and QR code.
- Readers can leave one good wish or tribute each (table `wishes`); there are no written comments.

## Buy us a chai
`/chai/` (box on the front page, a line under each story): readers support the paper with 1, 2 or 5 cups by UPI, to the same number and UPI ID as the ads. `chaiPrice` in `config.json` is the price of a cup; 0 takes everything away.
- Paying is enough. Only somebody who wants to be on the thank-you list sends the form; name and UTR are both optional, a nameless one shows as "ഒരു സുഹൃത്ത്". The UTR is optional here only (Hashim, 2026-12-31). An editor compares it, or without one the sum and time, in Google Pay and allows the name at `/approve/` (`play/chai.mjs`, `static/chai.js`, `scripts/lib/chai.mjs`, table `chais`). One UTR works once, for an ad, a notice or a chai.
- The list shows name and cups at once after the yes, for a year. A refused or removed name is deleted.
- It is support for the paper, not charity: keep the line that says there is no tax benefit, and don't call it a donation.

## Instagram
Up to three posts a day at @southexpressnews, sent by GitHub with Instagram's own publishing tool (never with the password). `instagramPosts` in `config.json` switches it on (`true`) and off (`false`). Before the day `instagramFullFrom` only the evening post goes out, because Instagram locked the account for a short time on 31 December 2026.
- When (`SLOTS` in `scripts/lib/insta.mjs`, India time; the first news update inside the hours sends it): 7 to 11 the five most reported stories, 12 to 17 a quiz (one day the place, the next day a dialect word), 18 to 22 the explainer of the day or else the most reported Kerala story. Without an update in those hours that post is left out.
- `NOT` in the same file keeps suicide, sexual crime, killings, drugs and bodies out. Only free photos with a licence go on a card, with photographer and licence on the card and under the post; government and readers' photos stay on the site.
- `npm run insta` chooses and draws the cards before the build (`static/insta-card.css`, Chrome); they are not kept in the repository. `npm run insta post` sends them (`scripts/lib/instapost.mjs`). `content/insta.json` remembers what was sent, so nothing goes out twice.
- The key: Meta app "South Express Posts" (developers.facebook.com, business South Express News), use case Instagram API, "API setup with Unified login", 2. Generate access tokens, saved as the GitHub secret `INSTAGRAM_TOKEN`. The app stays unpublished; it serves only our own account. The key should not expire; if Meta gives it an end, or posting fails, an issue emails the owner. The workflow "Instagram check" tries the connection without publishing. The app "South Express Auto" is for WhatsApp.
- `/insta/` is the page for the link in the profile: the last posts with their links, a banner place and the main news. `/visitors/` shows how many of the day's visitors came from Instagram (table `insta_visits`).

## Protection
- Daily limits (`LIMITS` in `play/server.mjs`): new guests, all guests together, and each signed-in reader. When the guests' limit is used up, guests see "resting" until midnight in India; signed-in readers go on. The table `limits` counts.
- Cloudflare, the domain's Security rules: a speed limit for `/api/play/` per visitor address. The games don't answer at the pages.dev address, which that rule can't guard.
- `.github/workflows/watch.yml` opens an issue, which GitHub emails to the owner, when the newest story on the live site is six hours old. Run it by hand with "test" ticked to send a trial email.
- Domain: SPF and DMARC records say that nobody sends mail from @southexpressnews.com. Change them first if the domain ever gets its own email.

## Backup
Once a week the first visitor's request copies the tables into a second D1 database, `southexpress-backup` (`play/backup.mjs`); five weeks stay. Sign-in sessions are left out. Cloudflare itself can also turn the main database back to any minute of the last 7 days (Time Travel). To see the copies, in the backup database's Console: `SELECT week, name, part, length(rows) FROM copies;` To put a table back, run in the main database, for each piece, with the columns in the order given in `TABLES`: `INSERT OR REPLACE INTO voices (report, voter) SELECT json_extract(value, '$[0]'), json_extract(value, '$[1]') FROM json_each('the text in rows');`

## Credits
- iPhone photos (HEIC) in browsers that can't open them: libheif 1.23.7 with libde265 (LGPL 3, `static/heic/`, unchanged file from npm `heic-to` 1.6.7). All photo forms use `openPhoto` in `static/shrink.js`; new ones should too.
- Flags: flag-icons (MIT).
- Hands: MakeHuman data (CC0), from `ara3d-data`. Sky light: `@pmndrs/assets` (CC0).
- Birdsong: kvgarlic, freesound.org/s/156826 (CC0), from the Blanket app.
- News photos: Wikimedia Commons, free licences only. Each one keeps its photographer and licence beside it and is labelled as a file photo. Real events are never pictured with generated images.
- District map in the dialect game: DataMeet, Maps of India (CC BY 2.5 IN), simplified. Its credit stands under the map.
- Fonts: Anek and Noto Serif Malayalam; in the Grade 1 game Baloo Chettan 2, Noto Sans Malayalam and Noto Naskh Arabic (all OFL).

## Broken Malayalam letters
A vowel sign with no letter to sit on ("50-" and a sign) shows as a dotted circle on iPhones. `static/letters.js` mends this, and doubled or swapped signs, in every page the build saves, in AI stories, in what readers and the editor type, and in what the browser draws. In code, write "first", "second" with `nth()`; a test stops lone signs.

## Styles and scripts
Browsers keep these files for hours, so the build adds `?v=` and a code to their addresses; the code changes when any of them changes.

## Addresses
The site lives at southexpressnews.com; www and new.southexpressnews.com forward to it (Cloudflare, the domain's Rules, Redirect Rules), and every page names the main address as its own. A second rule there sends old WordPress links written with small letters (`%e0`) to the front page; `scripts/lib/redirects.mjs` handles the others. `"testing": true` in `config.json` keeps a copy of the site out of search engines.

## The radio

The old radio on the table reads the five top front page stories. `npm run radio` runs after the build in every publish and costs nothing: it uses the free limits of three Gemini voices (`scripts/lib/radio.mjs`), about ten recordings a day each.
- It asks for a new recording only when the five stories changed. Otherwise it takes the sound from the live site again. Nothing is kept in the repository.
- The sponsor's line is a sound of its own (`/radio/ad-….mp3`), recorded once for a booking and played before the news. If it cannot be made, the news plays without it and the next update tries again.
- When every voice is used up or down, the last bulletin stays for up to 12 hours, but only if all its stories are still online. After that, readers with a Malayalam voice on their own device hear that one; for others the radio is not shown.
- `tools/3d/radio.py` and `tools/3d/radiocut.py` draw the radio's pictures (`static/radio`).
