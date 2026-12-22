# Venue: Tokyo Big Sight (as used by C109)

Geometry: [data/venue/tokyo-big-sight.venue.json](../data/venue/tokyo-big-sight.venue.json),
generated from OpenStreetMap (ODbL) by [tools/venue/build_venue.py](../tools/venue/build_venue.py).
Event facts: [data/events/c109/event.json](../data/events/c109/event.json).
Checked 2026-12-19. Tags: **[official]** = comiket.co.jp or bigsight.jp,
**[OSM]** = measured from OSM geometry, **[est.]** = our estimate.

## The short version
- **East is a separate building.** It is *not* in the same place as West and South.
  - West and South are joined directly (the West atrium side and a 連絡通路).
  - The East Halls are about 280 m north-east of the West atrium in a straight line [OSM]. You reach them along the galleria or the connecting bridge. Allow 5–10 min, and more at peak [est.].
- **East 4–6 are closed for renovation at C109** [official]. The East building's north row is shut, so East traffic squeezes through E1–E3 and the E7/E8 building.
- **Comiket splits the site into two zones,** 東地区 and 西南地区, each with its own entrance queue. Once inside you can move between them [official].

## Hall usage at C109 (all 3 days) [official]
| Hall | Floor | C109 use | Day 3 (12/31) content |
|---|---|---|---|
| E1 | 1F | Circles | 912 男性向. Wall block ア01–39 |
| E2 | 1F | Circles | 912 男性向, 611 鉄道・旅行・メカミリ |
| E3 | 1F | Circles | 611 鉄道・旅行・メカミリ |
| E4–E6 | 1F | **Closed** (renovation) | – |
| E7 | 1F | Circles | 912 男性向. Cosplay area outside (アンテナサイト) |
| E8 | 1F | **Cosplay area** (inside and outside), no circles | – |
| W1 | 1F | Circles | 112 創作(少女), 111 創作(少年) |
| W2 | 1F | Circles | 111 創作(少年), 115 学漫, **211 ギャルゲー (adult games)** |
| W3 | 4F | Corporate booths | e.g. Yostar 1111 |
| W4 | 4F | Corporate booths, info desk. Not a cosplay area | e.g. Aquaplus 1322, MIRESI 1461 |
| S1 | 1F | Circles. Not a cosplay area | 114 歴史・創作(文芸), 600 評論・情報 |
| S2 | 1F | Circles | 600 評論・情報 |
| S3 | 4F | Corporate booths, info desk | e.g. ラストオリジン 2423 |
| S4 | 4F | Corporate booths | HoYoverse 2621, NIKKE 2641 |

Floors:
- The South building has S1/S2 on 1F, a concourse on 2F, and S3/S4 on 4F; there is no 3F [ねとらぼ 2019, matches OSM levels].
- W3/W4 are on 4F, as tagged in OSM.

Hours: circles 10:30–16:00 every day. Corporate booths 10:30–17:00 on days 1–2 and **10:30–16:00 on day 3**. Cosplay areas close 16:00 on day 3 [official].

### Block → hall (C109) [official, genre page "ホール別ジャンル配置"]
| Hall | Blocks |
|---|---|
| E1 | ア01–39, イ〜シ (official range イ〜ス, but see ス below) |
| E2 | ア40–56, ス〜ハ (official range セ〜ハ) |
| E3 | ア57–95, ヒ〜ヨ |
| E7 | A〜W (uppercase) |
| W1 | つ〜め |
| W2 | あ〜ち |
| S1 | a33–54, k〜t (lowercase) |
| S2 | a01–32, b〜j |

Block ス sits under the E1/E2 partition. The genre page lists it in the E1 range (イ〜ス), but C109's placement notices print 「“ス”ブロック－NN (東２ホール)」 for ス01–ス42, so we list it in E2 (D26).

`ア` (East) and `a` (South) are wall blocks split across halls by number.
`A` (East 7) and `a` (South) are different blocks, so parsing must be case-sensitive.

### Cosplay and changing rooms [official]
- **Cosplay areas:** E8 (inside and outside), outside E7 (アンテナサイト), the West rooftop (屋上展示場, 4F), and the garden on the north side of the Conference Tower 1F.
- **Registration:** 500 yen per day, done by 15:30.
- **Changing rooms:**
  - Conference Tower: men 6F, women 1F.
  - TFT building 2F: early-entry ticket holders.
- **Cloak:** Conference Tower 7F.

## Distances (straight line between centroids) [OSM]
| From → to | Metres |
|---|---|
| Yurikamome 東京ビッグサイト駅 → West atrium | 336 |
| Rinkai 国際展示場駅 → E1 | 641 |
| West atrium → South building | 207 |
| West atrium → E1 | 283 |
| West atrium → E7 | 657 |
| E1 → E3 | 181 |
| E3 → E7 | 227 |
| W1 → W2 | 107 |

Walking distance is longer than these: maybe 1.3–1.6× for routing around buildings [est.]. Crowd speed on event day can drop to about 1–2 km/h in the galleria at peak [est.]. P3 will calibrate this. Official walk times: Rinkai station about 7 min, Yurikamome about 3 min.

## Can we show "my exact location"?
**Hall-level yes, booth-level no.** (Decision D7.)
- **GPS under the hall roofs is unreliable,** typically 20–50 m or worse with multipath. A hall is about 90–140 m across, while an aisle is about 5 m. There's no public indoor positioning, and a PWA can't use BLE beacons.
- **What we can do:**
  - The GPS dot plus its accuracy circle.
  - "You're probably in E2" from point-in-polygon against the real hall shapes.
  - A manual "I'm at コ-60" tap, which pins you exactly. Marking a target as done does the same.
- Outdoors (queues, the plaza, between buildings) GPS is good, about 5–10 m.

## Geometry status
| Feature | Status |
|---|---|
| E1–E7, W1–W4 polygons + hall frames | ✅ from OSM |
| East building, New East building, galleria, bridge, West building and atrium, rooftop, South building, Conference Tower, Entrance Plaza | ✅ from OSM |
| Stations (Yurikamome U11, Rinkai 国際展示場) | ✅ |
| **E8** polygon | ❌ not in OSM. It is the part of 東新展示棟 outside E7. Trace in P2 |
| **S1–S4** polygons | ❌ not in OSM. Trace in P2 inside `south-building` (S1/S2 on 1F, S3/S4 on 4F) |
| W3 polygon | ⚠️ looks small (3,734 m² against 6,644 m² for W4). It may be partial in OSM. Check while tracing |
| Block layout E1/E2/E3/E7 | ✅ extracted from the official map PDF (D11): 3,201 spaces |
| Block layout W1/W2/S1/S2, corporate booths | ❌ P2.0b/c |
| Walking graph (doors, corridors) | ❌ P3 |

## Map sources and licences
| Source | Format | Licence / use |
|---|---|---|
| OpenStreetMap | Vector | ODbL. OK to bundle with attribution |
| Comiket C109 catalogue maps: `C109Map_e123/e7/w12/s12/all_B4.pdf` ([page](https://www.comiket.co.jp/info-a/C109/C109CtlgMap.html)) | Vector PDF, outlined text | Private use. **Trace for ourselves; don't redistribute** (D4/D5) |
| Big Sight floor maps ([page](https://www.bigsight.jp/visitor/floormap/)), e.g. [bigsight_map_color_j.pdf](https://www.bigsight.jp/download/pdf/bigsight_map_color_j.pdf) | Vector PDF | [Site policy](https://www.bigsight.jp/visitor/sitepolicy/): no reuse beyond private use |
