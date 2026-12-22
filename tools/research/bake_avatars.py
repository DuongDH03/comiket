"""Bake X profile-picture URLs for the seed's circles into the app (D25).

Run:  python -I tools/research/bake_avatars.py [event-id]      (default: c109)

Reads data/events/<id>/targets.seed-*.json, takes each item's X handle the same way
web/src/data/avatars.ts handleOf() does (the first x.com/twitter.com link that isn't
a reserved path), looks up its profile picture and writes
data/events/<id>/<id>.avatars.json: {handle (lower case): pbs.twimg.com URL}.

Phones then only download the pictures (several at a time) instead of asking a
profile proxy one handle per second; the proxies are flaky and vxtwitter refuses
browser requests, but both answer a script. Lookups go through api.vxtwitter.com,
then api.fxtwitter.com (v2, then v1). Only real profile pictures
(https://pbs.twimg.com/profile_images/<id>/<file>) are kept, as the 200x200 variant;
handles without one (default egg, suspended, every lookup failed) are left out and
show the monogram. Successful lookups are cached in the git-ignored data/raw/ so a
re-run only asks for new handles. All three proxies fail on and off (500s, false
"not found"), so each lookup tries the source that last answered first, with a short
timeout, and handles that fail every source get a second pass after a pause.
Stdlib only.
"""

import glob
import json
import re
import sys
import time
import urllib.request
from datetime import date
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
EVENT = sys.argv[1] if len(sys.argv) > 1 else "c109"
EV_DIR = REPO / "data" / "events" / EVENT
OUT = EV_DIR / f"{EVENT}.avatars.json"
CACHE = REPO / "data" / "raw" / f"{EVENT}-avatar-lookups.json"
UA = {"User-Agent": "Mozilla/5.0 (compatible; event-planner-research/1.0)"}
GAP_S = 0.8
TIMEOUT_S = 8
RETRY_PAUSE_S = 90

RESERVED = {"i", "intent", "share", "home", "search", "hashtag", "explore", "settings", "messages", "notifications"}
LINK = re.compile(r"^https?://(?:www\.|mobile\.)?(?:x|twitter)\.com/([A-Za-z0-9_]{1,15})(?:[/?#]|$)")
PROFILE_IMG = re.compile(r"^https://pbs\.twimg\.com/profile_images/\d+/[^/?#\s]+$")


def handle_of(item: dict) -> str | None:
    """Same rule as handleOf() in web/src/data/avatars.ts."""
    for link in item.get("links", []):
        m = LINK.match(link)
        if m and m.group(1).lower() not in RESERVED:
            return m.group(1)
    return None


def get_json(url: str) -> dict:
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=TIMEOUT_S) as r:
        return json.load(r)


def picture(raw: object) -> str | None:
    """The 200x200 variant of a real profile picture, or None."""
    if not isinstance(raw, str):
        return None
    url = re.sub(r"_(?:normal|bigger|mini|400x400)\.", "_200x200.", raw)
    return url if PROFILE_IMG.match(url) else None


SOURCES = {
    "fxtwitter": lambda h: get_json(f"https://api.fxtwitter.com/{h}")["user"].get("avatar_url"),
    "vxtwitter": lambda h: get_json(f"https://api.vxtwitter.com/{h}").get("profile_image_url"),
    "fxtwitter-v2": lambda h: get_json(f"https://api.fxtwitter.com/2/profile/{h}")["user"].get("avatar_url"),
}
order = list(SOURCES)  # the source that answered last goes first


def lookup(handle: str) -> tuple[str, str | None] | None:
    """(source, picture or None) on an answer; None if every source failed."""
    for name in list(order):
        try:
            got = picture(SOURCES[name](handle))
        except Exception:
            continue
        order.remove(name)
        order.insert(0, name)
        return name, got
    return None


def main() -> None:
    items = []
    for path in sorted(glob.glob(str(EV_DIR / "targets.seed-*.json"))):
        items += json.load(open(path, encoding="utf-8"))["items"]
    handles = sorted({h for h in (handle_of(i) for i in items) if h}, key=str.lower)
    cache = json.load(open(CACHE, encoding="utf-8")) if CACHE.exists() else {}
    todo = [h for h in handles if h.lower() not in cache]
    print(f"{len(handles)} handles, {len(todo)} to look up", flush=True)
    failed = todo
    for attempt in range(2):
        if attempt:
            print(f"second pass for {len(failed)} after {RETRY_PAUSE_S}s", flush=True)
            time.sleep(RETRY_PAUSE_S)
        todo, failed = failed, []
        for n, h in enumerate(todo, 1):
            res = lookup(h)
            if res is None:
                failed.append(h)
            else:
                cache[h.lower()] = {"src": res[0], "avatar": res[1]}
            if n % 25 == 0:
                CACHE.parent.mkdir(parents=True, exist_ok=True)
                json.dump(cache, open(CACHE, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
                print(n, len(failed), "failed so far, order", order, flush=True)
            time.sleep(GAP_S)
        if not failed:
            break
    CACHE.parent.mkdir(parents=True, exist_ok=True)
    json.dump(cache, open(CACHE, "w", encoding="utf-8"), ensure_ascii=False, indent=0)

    avatars = {h.lower(): cache[h.lower()]["avatar"] for h in handles if cache.get(h.lower(), {}).get("avatar")}
    out = {
        "schema": "avatars/1",
        "event": EVENT,
        "checkedOn": date.today().isoformat(),
        "source": "X profile pictures looked up through api.vxtwitter.com / api.fxtwitter.com at build time (tools/research/bake_avatars.py)",
        "avatars": dict(sorted(avatars.items())),
    }
    with open(OUT, "w", encoding="utf-8", newline="\n") as fh:
        json.dump(out, fh, ensure_ascii=False, indent=1)
        fh.write("\n")
    print(f"wrote {OUT.relative_to(REPO)}: {len(avatars)} pictures of {len(handles)} handles; "
          f"no picture {len(handles) - len(avatars) - len(failed)}; lookup failed {len(failed)} {failed[:10]}")


if __name__ == "__main__":
    main()
