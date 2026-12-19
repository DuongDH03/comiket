import json, sys
sys.stdout.reconfigure(encoding="utf-8")
CHK = "2026-12-19"
LABO = "https://comicmarket-labo.com/c109/circle/"
items = []

def add(id, kind, name, where, *, nameAlt=None, author=None, hall=None, priority=2, tags=(), times=(), notes="", links=(), conf="likely", src=()):
    items.append({
        "id": id, "kind": kind, "name": name, "nameAlt": nameAlt, "author": author,
        "day": 3, "where": where, "hall": hall, "priority": priority,
        # D10: seed items are browse-only candidates; only explicit owner requests start picked
        "picked": id == "cos-enako", "tags": list(tags),
        "times": list(times), "notes": notes, "links": list(links), "budgetYen": None,
        "status": "todo", "assignee": None,
        "source": {"confidence": conf, "checkedOn": CHK, "urls": list(src) or list(links)[:1]},
    })

# ---- 男性向 (912) circles, Day 3, from comicmarket-labo.com (unofficial aggregator) ----
# (id, name, nameAlt, author, where, labo_id, extra_links, extra_tags, notes)
adult = [
 ("kedama-gyuunyuu","毛玉牛乳","Kedama Gyuunyuu","玉之けだま","東ア01ab","24007878",["https://x.com/kedamaa"],["wall"],""),
 ("anmitsu-yomogitei","あんみつよもぎ亭","Anmitsu Yomogitei","みちきんぐ","東ア02ab","24005695",[],["wall"],"Aggregator has no R18 flag for this circle; adult inferred from the artist"),
 ("calm-white","カームホワイト","Calm White","真白しらこ","東ア03ab","24010082",["https://x.com/calmwhite_r18"],["wall"],""),
 ("danimaru-studio","だにまるstudio",None,None,"東ア04ab","24002701",[],["wall"],""),
 ("mignon-works","MIGNON WORKS",None,"mignon","東ア05ab","24010203",["https://x.com/mignon"],["wall"],""),
 ("moco-chouchou","moco chouchou",None,"ひさまくまこ","東ア07ab","24011646",["https://x.com/hisama_kumako"],["wall"],""),
 ("pink-chuchu","PINK CHUCHU",None,"みけおう","東ア09ab","24002796",[],["wall"],""),
 ("kinokonomi","きのこのみ","Kinokonomi","kinokonomi","東ア19ab","24003160",["https://x.com/konominoco"],["wall"],"Day 3 sales rank #35 (aggregator)"),
 ("twinbox","TwinBox",None,"TwinBox","東ア21ab","24012010",["https://x.com/twinbox_tb"],["wall"],""),
 ("imomuya","いもむや - Singleton","Imomuya","あずまゆき","東ア25ab","24002039",["https://x.com/yuki_azuma"],["wall"],""),
 ("cresta","クレスタ","Cresta","呉マサヒロ","東ア26ab","24007280",[],["wall"],"Day 3 sales rank #93 (aggregator)"),
 ("234do","23.4ド","23.4do","イチリ","東ア27ab","24008065",[],["wall"],"Day 3 sales rank #63 (aggregator)"),
 ("50on","50on!",None,"愛上陸","東ア30b","24031235",[],["wall"],""),
 ("ringoya","リンゴヤ","Ringoya","あるぷ","東ア31ab","24032527",["https://x.com/alp315"],["wall"],"Day 3 sales rank #30 (aggregator)"),
 ("fatalpulse","Fatalpulse",None,"朝凪","東ア32ab","24026392",["https://x.com/Victim_Girls"],["wall"],"VictimGirls series"),
 ("digital-lover","Digital Lover",None,"なかじまゆか","東ア34ab","24007845",["https://x.com/yuka_nakajima"],["wall"],"Day 3 sales rank #18 (aggregator)"),
 ("aquadrop","アクアドロップ","Aquadrop","三上ミカ","東ア35ab","24005937",["https://x.com/mika_mikami"],["wall"],"Day 3 sales rank #11 (aggregator)"),
 ("drop-dead","DROP DEAD!!",None,"水瀬 修","東ア37ab","24001196",["https://x.com/sslake"],["wall"],""),
 ("amagami-honpo","甘噛本舗","Amagami Honpo","まんの","東ア40ab","24003494",["https://x.com/manno555555"],["wall"],"Day 3 sales rank #24. Not the same circle as 甘噛み (@amagami_ya)"),
 ("kamishiki","かみしき","Kamishiki","守月史貴","東ア46ab","24022770",[],["wall"],"Day 3 sales rank #8 (aggregator)"),
 ("mosquito-on","もすきーと音。","Mosquito-on.","ぐれもす","東ア51ab","24006933",["https://x.com/mosu_g"],["wall"],"Day 3 sales rank #31 (aggregator)"),
 ("da-hootch","Da Hootch",None,"新堂エル (ShindoL)","東ア52a","24021261",["https://x.com/Shindo_L"],["wall"],""),
 ("laminaria","LAMINARIA",None,"しおこんぶ","東ア53ab","24013279",["https://x.com/siokonbu_lam"],["wall"],""),
 ("riku-no-kotoutei","陸の孤島亭","Riku no Kotoutei","しゃよー","東ア57ab","24008551",["https://x.com/shayo510"],["wall"],"Day 3 sales rank #39 (aggregator)"),
 ("oving","OVing",None,None,"東ア59ab","24011638",[],["wall"],""),
 ("aruha-to-yukai","有葉と愉快な仲間たち.","Aruha to Yukai na Nakamatachi","有葉","東A11ab","24019505",["https://x.com/alpha64cat"],["wall"],"East 7"),
 ("ohoshisamadou","おほしさま堂","Ohoshisamadou","GEKO","東A15ab","24018053",["https://x.com/geko_ohoshisama"],["wall"],"East 7. Day 3 sales rank #59 (aggregator)"),
 ("frenchletter","Frenchletter",None,"藤崎ひかり","東A21ab","24012320",["https://x.com/pedori3"],["wall"],"East 7. Day 3 sales rank #21 (aggregator)"),
 ("horizontal-world","Horizontal World",None,"またのんき▼","東A22ab","24002197",[],["wall"],"East 7"),
 ("zip","ZiP",None,"萌木原ふみたけ","東A41ab","24025880",["https://x.com/moetake"],["wall"],"East 7"),
 ("nise-midi-doronokai","偽MIDI泥の会","Nise MIDI Doronokai","石恵","東A42ab","24014758",["https://x.com/ishi_kei"],["wall"],"East 7"),
 ("second-color","セカンドカラー","Second Color","たいぷはてな","東A45ab","24011549",[],["wall"],"East 7"),
 ("tenkirin","天気輪","Tenkirin","甘露アメ","東A48ab","24008724",["https://x.com/xxtenkirinxx"],["wall"],"East 7. Day 3 sales rank #54 (aggregator)"),
 ("seika-kairaku-shoten","聖華快楽書店","Seika Kairaku Shoten","エルトリア","東ツ53b","24016416",["https://x.com/glanblue_0079"],["top-seller"],"#1 Day 3 sales rank (aggregator); not a wall circle"),
 ("nyuu-koubou","にゅう工房","Nyuu Koubou","にゅう","東テ01ab","24010086",["https://x.com/nyu7nyu"],["top-seller"],"#2 Day 3 sales rank (aggregator). Own post agrees with the space"),
 ("yamanashi-musume","やまなし娘。","Yamanashi Musume.","シツジ","東ナ02ab","24016471",[],["top-seller"],"#3 Day 3 sales rank (aggregator)"),
 ("aomizuan","青水庵","Aomizuan","青水庵 / 蜜姫モカ","東オ03a","24012461",["https://x.com/ti_jiyuugyou"],["top-seller"],"#4 Day 3 sales rank (aggregator)"),
 ("kaminendo-corp","KAMINENDO.CORP",None,"あかざわRED","東ス23ab","24008190",["https://x.com/akazawared"],["top-seller"],"#6 Day 3 sales rank (aggregator)"),
 ("cior","Cior",None,"ken-1, 夜桜","東ウ46ab","24004114",["https://x.com/Cior2014"],["top-seller"],"#7 Day 3 sales rank (aggregator)"),
 ("shakestyle","shakestyle",None,"ShAKe","東ヌ02a","24030939",["https://x.com/shake_st"],["top-seller"],"#10 Day 3 sales rank (aggregator)"),
 ("usotsukiya","嘘つき屋","Usotsukiya","大嘘","東ウ07ab","24007177",["https://x.com/U_S_O"],["top-seller"],"#14 Day 3 sales rank (aggregator)"),
 ("j9-kagekidan","J9歌劇団","J9 Kagekidan","じぇいく","東ウ49ab","24011523",["https://x.com/JAKE_jsck"],["top-seller"],"#16 Day 3 sales rank (aggregator)"),
 ("ssb","SSB",None,"まりりん","東ス32b","24016603",["https://x.com/maririso"],["top-seller"],"#17 Day 3 sales rank (aggregator)"),
 ("nosebleed","NOSEBLEED",None,"宮元一佐","東ウ09ab","24022921",["https://x.com/Miyamoto_Issa"],[],"Day 3 sales rank #45 (aggregator)"),
]
for (sid, name, alt, author, where, lid, xl, xt, notes) in adult:
    add(f"circle-{sid}", "circle", name, where, nameAlt=alt, author=author,
        tags=["adult", *xt], notes=notes, links=[LABO + lid + "/", *xl], conf="likely")

add("circle-nikukyu", "circle", "nikukyu", "東オ17ab", author="佐々木篠, しにま", tags=["adult", "game"],
    notes="Adult game circle. Also named as a Day 3 partner of the 072 Project corporate booth",
    links=[LABO + "24018069/", "https://akihabara-bc.jp/comiket-stage-guide/", "https://x.com/nikukyu_game"], conf="confirmed",
    src=[LABO + "24018069/", "https://akihabara-bc.jp/comiket-stage-guide/"])
add("circle-climbcrown", "circle", "CLIMBCROWN", "木東コ-60b", nameAlt="クライムクラウン", tags=["adult"],
    notes="X profile: 「🔞C109 木曜日 東1ホール コ-60b」",
    links=["https://www.sotwe.com/climbcrown", "https://comicmarket-labo.com/c109/day3/east123-ko/"], conf="confirmed",
    src=["https://www.sotwe.com/climbcrown", "https://comicmarket-labo.com/c109/day3/east123-ko/"])
add("circle-chocolate-ichiha-moka", "circle", "ショコラテ", "東ス09ab", author="一葉モカ", tags=["adult"],
    notes="Also on Day 1 at 東ア16ab (ブルーアーカイブ). This entry is the Day 3 男性向 space",
    links=["https://comicmarket-labo.com/c109/ranking/day3/"], conf="likely")
add("circle-high-risk-revolution", "circle", "HIGH RISK REVOLUTION", "木東A-05ab", author="あいざわひろし", tags=["adult", "wall", "game"],
    notes="East 7. Circle blog title says 12/31 東7 A-05ab (shared with ときパ準備会). Could not open the page (SSL error), so new books are unknown",
    links=["http://www.highriskrevolution.com/wp/blog/2026/11/16/fantia-4327415/", LABO + "24018258/"], conf="reported")
add("circle-aliceflag", "circle", "AliceFlag", "木東H-12ab", tags=["adult", "game"],
    notes="East 7. ブルーアーカイブ R-18 anthology (e.g. マジでHなMomoTalk). The same circle is also on Day 1 at 東1 ア-03ab (all-ages)",
    links=["https://teamaliceflag.wixsite.com/project"], conf="reported")

# ---- corporate booths (games), Day 3 ----
K = "https://www.comiket.co.jp/info-a/C109/C109kigyou/C109_Kigyou_Booth_Pamphlet.pdf"
add("corp-hoyoverse-stage", "corporate", "崩壊：スターレイル & ゼンレスゾーンゼロ 展示・ステージ (HoYoverse)", "企業2621", hall="S4",
    tags=["corporate", "game", "cosplay"], notes="Stage with MC and cosplayer shows, plus novelties. ZZZ's first Comiket. No Genshin booth at C109. Bangboo bag / postcard novelty reports are unverified",
    links=[K, "https://x.com/ZZZ_JP/status/2127745893222981853", "https://x.com/houkaistarrail/status/2131380983270093196"], conf="confirmed")
add("corp-hoyoverse-shop", "corporate", "崩壊：スターレイル & ゼンレスゾーンゼロ 物販 (HoYoverse)", "企業2511",
    tags=["corporate", "game", "merch"], notes="Goods sales. Hall probably S4 (inferred from the booth number). HSR venue-limited bonuses",
    links=[K], conf="confirmed")
add("corp-nikke", "corporate", "勝利の女神：NIKKE", "企業2641", hall="S4", tags=["corporate", "game", "merch"],
    notes="Theme 「勝利の福袋」. Limited goods and a special display; some items get post-event mail order",
    links=["https://x.com/NIKKE_japan/status/2132339805568544902", "https://dengekionline.com/article/202612/97345"], conf="confirmed")
add("corp-yostar", "corporate", "Yostar", "企業1111", hall="W3", tags=["corporate", "game", "merch", "cosplay"],
    notes="ブルアカ / ステラソラ / アズレン / アズールプロミリア / 雀魂 goods. Free アズールプロミリア shopper. Arknights goods are at GRYPHLINE instead",
    links=["https://plus.yostar.co.jp/goods_c109/", "https://dengekionline.com/article/202611/94617"], conf="confirmed")
add("corp-gryphline", "corporate", "GRYPHLINE (アークナイツ：エンドフィールド)", "企業1151", tags=["corporate", "game", "merch"],
    notes="Hall W3 or W4 (unconfirmed). Per-item limits, and stock is split across the 3 days. Hologram ticket at ¥5,500+, shopper at ¥11,000+",
    links=[K, "https://x.com/GLStore_JP/status/2124125682078990446"], conf="confirmed")
add("corp-typemoon", "corporate", "TYPE-MOON", "企業1171", tags=["corporate", "game", "merch"],
    notes="Days and lineup not announced as of 12/19. Hall W3 or W4 (unconfirmed)", links=[K, "https://typemoon.com/"], conf="reported")
add("corp-aquaplus", "corporate", "アクアプラス", "企業1322", hall="W4", tags=["corporate", "game", "merch", "timed"],
    notes="12/31: WHITE ALBUM2 talk event with 米澤円 and 生天目仁美 (time TBA). The ガラポン lottery runs on Days 1-2 only. Cash only",
    links=["https://www.famitsu.com/article/202612/96268"], conf="confirmed")
add("corp-falcom", "corporate", "日本ファルコム創立45周年展 supported by BBSHOP", "企業122", hall="S3", tags=["corporate", "game", "merch"],
    notes="Girls Area (南3). Sales only; early-release 45th-anniversary goods",
    links=["https://www.geestore.com/event/gallery/falcom45th/", K], conf="reported")
add("corp-koeitecmo", "corporate", "ガストショップ & KT SPOT 出張所 (コーエーテクモ)", "企業2313", tags=["corporate", "game", "merch"],
    notes="Atelier goods (カリアのアトリエ, ライザ, ソフィー). South hall, exact hall unknown", links=[K, "https://www.gamecity.ne.jp/news/30576.html"], conf="reported")
add("corp-hololive", "corporate", "ホロライブプロダクション (ホロじゃん)", "企業2411", tags=["corporate", "game"],
    notes="First event booth for hololive mahjong. Probably S3", links=[K], conf="reported")
add("corp-gfl2", "corporate", "ドールズフロントライン2 / ガールズフロントライン:ブルーコブナント", "企業1241", tags=["corporate", "game", "merch", "cosplay"],
    notes="Booths 1241/1242. Novelties have daily caps. 6 cosplayers. Hall W3 or W4 (unconfirmed)",
    links=["https://koubo.jp/press-release/prtimes/c50327_r334"], conf="confirmed")
add("corp-browndust2", "corporate", "ブラウンダスト２ (NEOWIZ)", "企業2541", hall="S4", tags=["corporate", "game", "cosplay", "timed"],
    times=[{"start": "14:00", "end": "15:00", "label": "ブラジョー！SP 第2部 (stage)"}],
    notes="10 cosplayers", links=["https://prtimes.jp/main/html/rd/p/000001896.000010988.html", "https://akihabara-bc.jp/c109-corporate-booth-list/"], conf="reported")
add("corp-nte", "corporate", "NTE (Perfect World)", "企業2531", tags=["corporate", "game", "merch"], notes="Probably S4", links=[K], conf="reported")
add("corp-trickcal", "corporate", "トリッカル・もちもちほっぺ大作戦", "企業2522", tags=["corporate", "game", "merch"],
    notes="Goods sales use a PRE-EVENT LOTTERY (事前抽選制). Probably S4", links=[K, "https://x.com/trickcal_jp/status/2133398557042585622"], conf="reported")
add("corp-miresi", "corporate", "MIRESI：視えない未来 (Smilegate)", "企業1461", hall="W4", tags=["corporate", "game", "cosplay"],
    notes="14-cosplayer lineup including えなこ and 篠崎こころ. Each performer's days are still TBA",
    links=["https://prtimes.com/main/html/rd/p/000000248.000137745.html", "https://miresi.onstove.com/ja/comiket109"], conf="confirmed")

# ---- cosplayers ----
add("cos-enako", "cosplayer", "えなこ", "企業1461", nameAlt="Enako", hall="W4", priority=1, tags=["cosplay", "corporate"],
    notes="CONFIRMED guest at MIRESI (Smilegate) booth No.1461, but her DAY and TIMES are NOT announced (as of 12/19), and her character is still '???'. No C109 circle space found for えなこみゅ; if one appears it would likely be Day 2 (コスプレ genre). Recheck @enako_cos and @Miresi_jp before 12/29",
    links=["https://prtimes.com/main/html/rd/p/000000248.000137745.html", "https://www.chunichi.co.jp/article/1351553", "https://miresi.onstove.com/ja/comiket109", "https://x.com/enako_cos/status/2130577732543389941"],
    conf="unverified")
add("cos-iori-moe", "cosplayer", "伊織もえ", "企業1111", nameAlt="Iori Moe", hall="W3", tags=["cosplay", "corporate", "timed"],
    notes="Official: special guest at Yostar on 12/31 for part of the day. Time not announced",
    links=["https://plus.yostar.co.jp/goods_c109/", "https://x.com/iorimoe_five/status/2130975243179274315"], conf="confirmed")
add("cos-kashou-roshieru", "cosplayer", "火将ロシエル", "企業2541", nameAlt="Kashou Roshieru", hall="S4", tags=["cosplay", "corporate", "timed"],
    times=[{"start": "14:00", "end": "15:00", "label": "ブラジョー！SP 第2部 (booth stage)"}],
    notes="As ピュア・サンタ 神聖ユースティア. Her own post gives 12/29 and 12/31",
    links=["https://prtimes.com/main/html/rd/p/000001896.000010988.html", "https://x.com/Kasyou3roshieru"], conf="reported")
add("cos-shinozaki-kokoro", "cosplayer", "篠崎こころ", "企業1461", nameAlt="Shinozaki Kokoro", hall="W4", tags=["cosplay", "corporate"],
    notes="In the MIRESI lineup; days not announced", links=["https://prtimes.com/main/html/rd/p/000000248.000137745.html"], conf="unverified")
add("cos-usadango", "cosplayer", "兎団子", "企業1111", nameAlt="Usadango", hall="W3", tags=["cosplay", "corporate"],
    notes="Yostar official cosplayer (源千代, アズールプロミリア). Her own post says all 3 days; a photo session is planned (time TBA)",
    links=["https://plus.yostar.co.jp/goods_c109/", "https://x.com/usadango27/status/2130868031840784826"], conf="reported")
add("cos-yukine", "cosplayer", "ゆきね", "企業1161", nameAlt="Yukine", hall="W4", tags=["cosplay", "corporate", "timed"],
    times=[{"start": "10:30", "end": "12:00", "label": "appearance"}, {"start": "12:45", "end": "14:00", "label": "appearance"}, {"start": "14:45", "end": "16:00", "label": "appearance"}],
    notes="As 雪音クリス at the シンフォギア booth, all 3 days",
    links=["https://x.com/SYMPHOGEAR/status/2130950666814194017", "https://x.com/yukinedaihuku/status/2130951232324038853"], conf="reported")
add("cos-ayuno", "cosplayer", "あゆの", "企業1422", nameAlt="Ayuno", hall="W4", tags=["cosplay", "corporate", "timed"],
    times=[{"start": "12:00", "end": "12:30", "label": "撮影会"}, {"start": "14:00", "end": "14:30", "label": "撮影会"}],
    notes="アイマリンプロジェクト++ (三洋) booth", links=["https://x.com/sanyobussan/status/2132763037614346519", "https://x.com/ayunochan_/status/2130965847439299009"], conf="reported")
add("cos-himawari-alice-nya", "cosplayer", "ひまわりありす / にゃあ＊", "企業1333", nameAlt="Himawari Alice / Nya", hall="W4", tags=["cosplay", "corporate", "timed"],
    times=[{"start": t, "label": "ありす demo"} for t in ("11:00", "12:00", "13:00", "14:30")] + [{"start": t, "label": "にゃあ＊ demo"} for t in ("11:30", "12:30", "14:00", "15:00")],
    notes="ki-labs LOCOL game-demo sessions. No 15:30 session on 12/31", links=["https://x.com/future_ki_labs/status/2133521638289469446"], conf="reported")
add("cos-chiri-sakura", "cosplayer", "千凛さくら", "企業2423", nameAlt="Chiri Sakura", hall="S3", tags=["cosplay", "corporate", "timed"],
    times=[{"start": "14:30", "label": "年末特番 live stream"}],
    notes="ラストオリジン booth (as ワーグ), 12/29 and 12/31. Myo ゆき and 藤原澪 also appear on 12/31", links=["https://prtimes.com/main/html/rd/p/000000233.000155525.html"], conf="reported")
add("cos-tsukimi-tsukune", "cosplayer", "月海つくね ほか (HoYoverse stage)", "企業2621", nameAlt="Tsukimi Tsukune et al.", hall="S4", tags=["cosplay", "corporate"],
    notes="月海つくね as Ellen (ZZZ) on 12/29 and 12/31. 11 cosplayers on the booth stage; per-person times not announced",
    links=["https://x.com/ZZZ_JP/status/2127745893222981853", "https://x.com/XaiabP/status/2129910487903338810"], conf="reported")

# ---- areas ----
add("area-cosplay-east8", "area", "コスプレエリア 東8ホール (内+外)", None, nameAlt="Cosplay area, East 8", hall="E8", priority=3, tags=["cosplay"],
    notes="Closes 16:00 on Day 3. Also outside E7 (アンテナサイト), the West rooftop (屋上展示場), and the garden north of the Conference Tower 1F",
    links=["https://www.comiket.co.jp/info-p/"], conf="confirmed")

ids = [i["id"] for i in items]
assert len(ids) == len(set(ids)), "duplicate ids"
out = {"schema": "targets/1", "event": "c109", "exportedAt": None,
       "note": "SEED from research on 2026-12-19. Public candidates, bundled behind Load candidates (D4). Check 'likely'/'unverified' entries against the Webカタログ before the event.",
       "items": items}
with open(sys.argv[1], "w", encoding="utf-8", newline="\n") as fh:
    json.dump(out, fh, ensure_ascii=False, indent=1)
    fh.write("\n")
from collections import Counter
print(len(items), Counter(i["kind"] for i in items), Counter(i["source"]["confidence"] for i in items))
