# Event Route Planner (working name)

A phone-first, offline web app for planning and walking a doujin event at Tokyo
Big Sight with a group of 5: a wishlist of circles, corporate booths and
cosplayers on a real venue map, with "where am I", and later a recommended
route and group tracking. The first target is C109 Day 3 (2026-12-31).

**Status:** live at https://duongdh03.github.io/comiket/ (open it on your phone and add it to the Home Screen). The map has exact spots for East 1/2/3/7, West 1/2 and the corporate booths; there's a visit-order route, plain-text spot sharing, a 2.5D tilt and a first-launch guide. See [docs/PLAN.md](docs/PLAN.md).

**Want to help with the research?** Read [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md): no code needed.

| Doc | |
|---|---|
| [CLAUDE.md](CLAUDE.md) | Working rules for this repo |
| [docs/PLAN.md](docs/PLAN.md) | Phases, checklist, status, log |
| [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md) | How to find, check and send research |
| [docs/DECISIONS.md](docs/DECISIONS.md) | Why: PWA, no Rust for now, hosting, privacy, location |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | How it fits together |
| [docs/DATA_FORMAT.md](docs/DATA_FORMAT.md) | File formats and space-code parsing (`木東A-01a`) |
| [docs/DEPLOY.md](docs/DEPLOY.md) | Free hosting and installing on phones |
| [docs/VENUE.md](docs/VENUE.md) | Big Sight halls, distances, what's open at C109 |
| [docs/research/C109.md](docs/research/C109.md) | Day 3 circles, booths and cosplayers, with sources |

Venue geometry © OpenStreetMap contributors (ODbL).

The app name deliberately avoids "Comiket/コミケ": that trademark is reserved by
the organiser's terms for third-party apps.
