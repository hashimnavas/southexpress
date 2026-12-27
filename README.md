# South Express

A Malayalam news site built as plain files. No server, no database, no packages to install (Node 22 or newer).

| Command | What it does |
|---|---|
| `npm run collect` | Reads the news sources and writes new stories (needs `GEMINI_API_KEY`) |
| `npm run build` | Builds the site into `dist/` |
| `npm run serve` | Shows it at http://localhost:8080 |
| `npm run import` | Copies posts from the old WordPress site |
| `npm test` | Checks the code |

GitHub runs `.github/workflows/publish.yml` every two hours: test, collect, build, save, put online.

## Secrets
In the GitHub repository, open Settings, Secrets and variables, Actions, and add:
- `GEMINI_API_KEY`: from Google AI Studio, on a project with billing off
- `CLOUDFLARE_API_TOKEN`: a custom token with only Account, Cloudflare Pages, Edit
- `CLOUDFLARE_ACCOUNT_ID`

Then open Actions, Publish, Run workflow.

## Where things are
- `config.json`: name, links, sections, districts
- `sources.json`: news sources, blocked words, number of stories
- `content/my-posts/`: your own stories (see the README there)
- `scripts/lib/pages.mjs`: About, Privacy and the other fixed pages

To remove a story, delete its file in `content/posts/`. The next update takes it offline and it will not be collected again.

## How AI stories are kept in check
Each one links to its sources and says AI helped. A story is thrown away if it has a number the source does not have, is not in Malayalam, or, for headline briefs, is not reported by two different sites. Mistakes can still get through.
