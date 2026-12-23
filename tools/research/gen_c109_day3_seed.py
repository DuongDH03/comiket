import json, sys
sys.stdout.reconfigure(encoding="utf-8")
CHK = "2026-12-19"
LABO = "https://comicmarket-labo.com/c109/circle/"
items = []

def add(id, kind, name, where, *, nameAlt=None, author=None, hall=None, priority=2, tags=(), times=(), notes="", links=(), conf="likely", src=()):
    items.append({
        "id": id, "kind": kind, "name": name, "nameAlt": nameAlt, "author": author,
        "day": 3, "where": where, "hall": hall, "priority": priority,
        # D10: seed items are browse-only candidates; users pick their own (except GROUP_MUST, D27, and GROUP_ADDED, D29)
        "picked": False, "tags": list(tags),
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
add("cos-enako", "cosplayer", "えなこ", "企業1361", nameAlt="Enako", hall="W4", tags=["cosplay", "corporate", "timed"],
    notes="12/31 at the 白銀の城 (Silver Palace) booth, No.1361, West 4. Cosplay: フェイス.\nTickets (整理券): needed for the priority viewing area and the hand-out. Handed out from 10:30 in front of the stage area, until gone.\nHand-out: random limited signed coasters.\nThe booth says times may change.\nAlso a guest at the MIRESI booth (No.1461, next door). That day and time are not announced yet (as of 12/22).\nHer circle えなこみゅ is on Day 2 (12/30, 西1 め21ab), not our day.",
    times=[{"start": "10:30", "end": None, "label": "整理券 handed out at the stage area, until gone"}, {"start": "13:00", "end": "13:15", "label": "stage"}, {"start": "13:15", "end": "13:20", "label": "photo session"}, {"start": "13:20", "end": "13:35", "label": "hand-out (needs 整理券)"}],
    links=["https://x.com/enako_cos/status/2135221546356711751", "https://x.com/SilverPalace_JA/status/2135193606852165681", "https://x.com/enako_cos/status/2133935249776333283", "https://x.com/enako_cos/status/2129178433381077410"],
    conf="confirmed", src=["https://x.com/enako_cos/status/2135221546356711751", "https://x.com/SilverPalace_JA/status/2135193606852165681"])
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

# ---- New circles from their own X posts / display names (X-only research, 2026-12-20) ----
add('circle-tanamasa0119', 'circle', '撞球館', '西あ44b', nameAlt=None, author='田中将賀', tags=[],
    notes='X display name (read via fxtwitter, 105k followers). Anime character designer (Your Name, Weathering With You, あの花). Own X: 「田中将賀＠冬コミ3日目（木）西2あ44b」',
    links=['https://x.com/tanamasa0119'], conf='confirmed', src=['https://x.com/tanamasa0119'])
add('circle-ysk-takashima', 'circle', '刑務記録', '西あ43ab', nameAlt=None, author='髙嶋宏之 (with 野田猛, 須川康太, 中小路佳毅)', tags=[],
    notes='Series: 勇者刑に処す. Animation staff book: 絵コンテ+演出修正集+制作日誌の中編 (#勇者刑に処す). Wall row. Own X: 「木曜日 西地区 “あ”ブロック－43ab (西２ホール)」',
    links=['https://x.com/ysk_takashima', 'https://x.com/ysk_takashima/status/2121531185260019723'], conf='confirmed', src=['https://x.com/ysk_takashima/status/2121531185260019723'])
add('circle-poco', 'circle', 'あさひあげ', '西あ45ab', nameAlt=None, author='室埴ポコ', tags=[],
    notes='メカ娘本 Own X: 「「あさひあげ」は、木曜日 西地区 西２ホール あ45ab に配置されました。」',
    links=['https://x.com/poco__', 'https://x.com/poco__/status/2118615647429206313'], conf='confirmed', src=['https://x.com/poco__/status/2118615647429206313'])
add('circle-arrg15ayn', 'circle', 'Over:Δ', '西あ51ab', nameAlt=None, author='あららぎあゆね', tags=[],
    notes='Series: 一式さん (original; TV anime Jan 2027). Manga author of 一式さん. Set includes a calendar + signed shikishi; お品書き https://x.com/arrg15ayn/status/2134121544523940245 (C109/DAY3（31日）西2あ51ab) Own X: 「「Over:Δ」は、木曜日 西地区 西２ホール あ51ab に配置されました。」',
    links=['https://x.com/arrg15ayn', 'https://x.com/arrg15ayn/status/2118621729631453247'], conf='confirmed', src=['https://x.com/arrg15ayn/status/2118621729631453247'])
add('circle-oshioshio-info', 'circle', 'OSHIOSHIO', '西あ52ab', nameAlt=None, author='おしおしお', tags=[],
    notes='お品書き post (1.3k likes). Display name おしおしお@3日目西2あ52ab Own X: 「3日目 西2 あ−52ab［OSHIOSHIO］」',
    links=['https://x.com/oshioshio_info', 'https://x.com/oshioshio_info/status/2134259161705951329'], conf='confirmed', src=['https://x.com/oshioshio_info/status/2134259161705951329'])
add('circle-roro046', 'circle', 'flourish', '西あ53ab', nameAlt=None, author='アシマ', tags=[],
    notes='創作本とセット Own X: 「「flourish」は、木曜日 西地区 西２ホール あ53ab に配置されました。」',
    links=['https://x.com/roro046', 'https://x.com/roro046/status/2118617842245632339'], conf='confirmed', src=['https://x.com/roro046/status/2118617842245632339'])
add('circle-ponkan-8', 'circle', 'vividcolor', '西あ54ab', nameAlt=None, author='ぽんかん⑧', tags=[],
    notes='Illustrator of 俺ガイル (My Teen Romantic Comedy SNAFU). Popular wall circle Own X: 「「vividcolor」は、木曜日 西地区 西２ホール あ54ab に配置されました。」',
    links=['https://x.com/ponkan_8', 'https://x.com/ponkan_8/status/2118647722362454023'], conf='confirmed', src=['https://x.com/ponkan_8/status/2118647722362454023'])
add('circle-nimono', 'circle', 'Molamola', '西あ55ab', nameAlt=None, author='にもし', tags=[],
    notes='分厚いまとめ本とグッズセット Own X: 「「Molamola」は、木曜日 西地区 西２ホール あ55ab に配置されました。」',
    links=['https://x.com/nimono_', 'https://x.com/nimono_/status/2118623161935864131'], conf='confirmed', src=['https://x.com/nimono_/status/2118623161935864131'])
add('circle-rag-ragko', 'circle', '三食納豆飯', '西あ56ab', nameAlt=None, author='美和野らぐ', tags=[],
    notes='Post is the C109 お品書き (美浜北高等学校 映画研究同好会 活動報告誌). She also has a signing at the トリニティ corporate booth on 12/31, by PRE-EVENT LOTTERY: https://x.com/rag_ragko/status/2126937814101274752 Own X: 「美和野らぐ🦋3日目 西あ56ab」',
    links=['https://x.com/rag_ragko', 'https://x.com/rag_ragko/status/2134231225489670345'], conf='confirmed', src=['https://x.com/rag_ragko/status/2134231225489670345'])
add('circle-tiv', 'circle', 'atelier Tiv artworks', '西あ57ab', nameAlt=None, author='Tiv', tags=[],
    notes='Own X: 「「atelier Tiv artworks」は、木曜日 西地区 西２ホール あ57ab に配置されました。」',
    links=['https://x.com/tiv_', 'https://x.com/tiv_/status/2118616201807229371'], conf='confirmed', src=['https://x.com/tiv_/status/2118616201807229371'])
add('circle-masaki-sakura', 'circle', 'さくら研究室', '西あ58ab', nameAlt=None, author='桜真咲', tags=[],
    notes='Also on Day 2 at 東ア20b (display name) Own X: 「スペース：西2ホール あ・内横58ab」',
    links=['https://x.com/masaki_sakura', 'https://x.com/masaki_sakura/status/2119699403711930842'], conf='confirmed', src=['https://x.com/masaki_sakura/status/2119699403711930842'])
add('circle-wakuisouta', 'circle', 'オウカソフト & LIMIT', '西あ59ab', nameAlt=None, author='湧井想太 / 結うき。', tags=[],
    notes='Collab goods Own X: 「オウカソフト&LIMIT 木曜日 西地区 西2ホール あ59ab」',
    links=['https://x.com/wakuisouta_', 'https://x.com/wakuisouta_/status/2129625324682150127'], conf='confirmed', src=['https://x.com/wakuisouta_/status/2129625324682150127'])
add('circle-nistick023', 'circle', '地下魚!', '西た06ab', nameAlt=None, author='日向悠二', tags=[],
    notes='Game illustrator; collection of recent game work Own X: 「12/31 木曜日 西地区 西2ホール た06ab 『地下魚！』」',
    links=['https://x.com/nistick023', 'https://x.com/nistick023/status/2118638211400679904'], conf='confirmed', src=['https://x.com/nistick023/status/2118638211400679904'])
add('circle-johnny-director', 'circle', 'Endlose Reise', '西あ01ab', nameAlt=None, author='ジョニー監督', tags=[],
    notes='Series: BanG Dream!. Cosplay photo books (4 new: バンドリ / ゆめみた 千石ユノ). Also Day 2 as 監督會 西1-と22b Own X: 「🔵3日目：Endlose Reise 西２-あ01ab」',
    links=['https://x.com/Johnny_Director', 'https://x.com/Johnny_Director/status/2132793567198535777'], conf='confirmed', src=['https://x.com/Johnny_Director/status/2132793567198535777'])
add('circle-ikejun-now', 'circle', 'AQUAQUA', '西あ38ab', nameAlt=None, author='池田淳', tags=[],
    notes='Series: ONE. (Key-era galge). Classic galge fan art (daily analog illustration series) Own X: 「「AQUAQUA」は、コミックマーケット109で「木曜日 西地区 “あ”ブロック－38ab (西２ホール)」に配置されました！」',
    links=['https://x.com/ikejun_now', 'https://x.com/ikejun_now/status/2118639402847236473'], conf='confirmed', src=['https://x.com/ikejun_now/status/2118639402847236473'])
add('circle-chibinon0123', 'circle', '黒猫亭', '西あ40ab', nameAlt=None, author='チビのん☆', tags=[],
    notes='Series: anemoi. Own X: 「「黒猫亭」は、木曜日 西地区 西２ホール あ40ab に配置されました。」',
    links=['https://x.com/chibinon0123', 'https://x.com/chibinon0123/status/2118620618681905573'], conf='confirmed', src=['https://x.com/chibinon0123/status/2118620618681905573'])
add('circle-kissshotmagia', 'circle', 'innocent', '西あ66ab', nameAlt=None, author='magia', tags=[],
    notes='Own X: 「「innocent」は、コミックマーケット109で「木曜日 西地区 “あ”ブロック－66ab (西２ホール)」に配置されました！」',
    links=['https://x.com/kissshotmagia', 'https://x.com/kissshotmagia/status/2118651888455561270'], conf='confirmed', src=['https://x.com/kissshotmagia/status/2118651888455561270'])
add('circle-minakatasunao', 'circle', 'PURE', '西あ70ab', nameAlt=None, author='南方純', tags=[],
    notes='Series: BanG Dream! Ave Mujica. Own X: 「「PURE」は、木曜日 西地区 西２ホール あ70ab に配置されました。」',
    links=['https://x.com/minakatasunao', 'https://x.com/minakatasunao/status/2118661680989372723'], conf='confirmed', src=['https://x.com/minakatasunao/status/2118661680989372723'])
add('circle-hehe-008', 'circle', 'えへへへ', '西あ10ab', nameAlt=None, author='ロ黒へへ', tags=[],
    notes='新刊は美少女ゲームのイラスト本 Own X: 「「えへへへ」は、木曜日 西地区 西2ホール あ10ab に配置されました。」',
    links=['https://x.com/hehe_008_', 'https://x.com/hehe_008_/status/2125887943516774472'], conf='confirmed', src=['https://x.com/hehe_008_/status/2125887943516774472'])
add('circle-b-tsuki', 'circle', 'X.mM', '西お50ab', nameAlt=None, author='びーつき', tags=[],
    notes='Also Day 2 as moonMalus 東オ25b Own X: 「「X․mM」は、木曜日 西２ホール お50ab」',
    links=['https://x.com/b_tsuki_', 'https://x.com/b_tsuki_/status/2118618841513337180'], conf='confirmed', src=['https://x.com/b_tsuki_/status/2118618841513337180'])
add('circle-shirase-rin', 'circle', '白瀬稟', '西お06ab', nameAlt=None, author='白瀬稟', tags=[],
    notes='Own X: 「白瀬稟🎨C109木曜西2お06ab」',
    links=['https://x.com/Shirase_Rin'], conf='confirmed', src=['https://x.com/Shirase_Rin'])
add('circle-kagimo4', 'circle', 'Kagi X Li.E cosplay', '西え21ab', nameAlt=None, author='Kagimo', tags=['game'],
    notes='Series: 対魔忍. Cosplay ROM/ASMR circle (秋山凜子). Adult-leaning content but no explicit R18 statement Own X: 「C109 3日目(木曜)西2"え"21ab」',
    links=['https://x.com/Kagimo4', 'https://x.com/Kagimo4/status/2133968967152926988'], conf='confirmed', src=['https://x.com/Kagimo4/status/2133968967152926988'])
add('circle-amemiyaluna', 'circle', '対魔忍 雨宮留菜', '西え20ab', nameAlt=None, author='雨宮留菜', tags=['game'],
    notes='Series: 対魔忍. Cosplayer. Also Day 2 at 西1 め-07ab (雨宮留菜) Own X: 「\U0001fa7512/31(木)3日目：対魔忍 雨宮留菜 西2ホール え-20ab」',
    links=['https://x.com/amemiyaluna', 'https://x.com/amemiyaluna/status/2124711536723739045'], conf='confirmed', src=['https://x.com/amemiyaluna/status/2124711536723739045'])
add('circle-t-memec', 'circle', 'ごまざらし', '西い38ab', nameAlt=None, author='猫田みん', tags=[],
    notes='アイドルみゃーこ… Own X: 「◾︎12月31日(木)コミックマーケット109 ◾︎ごまざらし【西2ホール\u3000い-38ab】」',
    links=['https://x.com/t_memec', 'https://x.com/t_memec/status/2134266845628678320'], conf='confirmed', src=['https://x.com/t_memec/status/2134266845628678320'])
add('circle-sakura-aki', 'circle', 'さくらのまち', '西き42ab', nameAlt=None, author='明', tags=[],
    notes='4コマ合同誌 + アオハル goods. 888 likes Own X: 「木曜日 西地区 “き”ブロック－42ab (西２ホール)」',
    links=['https://x.com/sakura__aki', 'https://x.com/sakura__aki/status/2120870779625836846'], conf='confirmed', src=['https://x.com/sakura__aki/status/2120870779625836846'])
add('circle-imoesuki', 'circle', '狐狐呼呼', '西い16a', nameAlt=None, author='Imoe_SUKI', tags=[],
    notes='The artist will NOT be at the venue; 七海の新刊 sold by others Own X: 「木曜日西地区”い”ブロックー16a（西2ホール）」',
    links=['https://x.com/ImoeSuki', 'https://x.com/ImoeSuki/status/2122970569545277802'], conf='confirmed', src=['https://x.com/ImoeSuki/status/2122970569545277802'])
add('circle-bishojo-tkg', 'circle', '多摩科技美少女ゲーム同好会（非公認）', '西く47a', nameAlt=None, author=None, tags=[],
    notes='Original 美少女ゲーム + club zine Own X: 「冬コミC109 ３日目（木）西2く47aで当選しました！」',
    links=['https://x.com/bishojo_tkg', 'https://x.com/bishojo_tkg/status/2118665726034948102'], conf='confirmed', src=['https://x.com/bishojo_tkg/status/2118665726034948102'])
add('circle-luvluvvox', 'circle', 'luvluvvox', '西す20b', nameAlt=None, author='Luv (with 汐張神奈)', tags=[],
    notes='Own X: 「「luvluvvox」は、木曜日 西地区 西２ホール す20b に配置されました。」',
    links=['https://x.com/luvluvvox', 'https://x.com/luvluvvox/status/2120460022719361437'], conf='confirmed', src=['https://x.com/luvluvvox/status/2120460022719361437'])
add('circle-mikapikazo', 'circle', 'MikaPikaZo', '西め52ab', nameAlt=None, author='Mika Pikazo', tags=[],
    notes='Post: ベーちゃんのアクリルスタンド + 会場限定メイキングミニ本. Very popular illustrator (3.4k likes) Own X: 「Mika Pikazo |コミケ3日西め52ab」',
    links=['https://x.com/MikaPikaZo', 'https://x.com/MikaPikaZo/status/2134257052147159503'], conf='confirmed', src=['https://x.com/MikaPikaZo/status/2134257052147159503'])
add('circle-hitenkei', 'circle', 'HitenKei', '西め44ab', nameAlt=None, author='Hiten', tags=[],
    notes='新刊セット、グッズ Own X: 「「HitenKei」は、木曜日 西地区 西１ホール め44ab に配置されました。」',
    links=['https://x.com/HitenKei', 'https://x.com/HitenKei/status/2118675957938852307'], conf='confirmed', src=['https://x.com/HitenKei/status/2118675957938852307'])
add('circle-nemuriris', 'circle', 'RE:moon', '西め71ab', nameAlt=None, author='ねむりねむ', tags=[],
    notes='隣の席の女の子 vol.12 新刊セット Own X: 「「RE:moon」は、木曜日 西地区 西１ホール め71ab に配置されました。」',
    links=['https://x.com/Nemuriris', 'https://x.com/Nemuriris/status/2118622947032412301'], conf='confirmed', src=['https://x.com/Nemuriris/status/2118622947032412301'])
add('circle-mishima-kurone', 'circle', 'しろぷろ。', '西め45ab', nameAlt=None, author='三嶋くろね', tags=[],
    notes='創作漫画総集編 + アクスタ Own X: 「「しろぷろ」は、木曜日 西地区1ホール め45ab に配置されました。」',
    links=['https://x.com/mishima_kurone', 'https://x.com/mishima_kurone/status/2118641856137556443'], conf='confirmed', src=['https://x.com/mishima_kurone/status/2118641856137556443'])
add('circle-johnhathway', 'circle', 'JH科学', '西め61a', nameAlt=None, author='John Hathway', tags=[],
    notes='Own X: 「「JH科学」は、木曜日 西地区 “め”ブロック－61a (西１ホール)に配置されました。」',
    links=['https://x.com/JohnHathway', 'https://x.com/JohnHathway/status/2122257971556364534'], conf='confirmed', src=['https://x.com/JohnHathway/status/2122257971556364534'])
add('circle-shikidoji', 'circle', 'スタジオdraft', '西ね01a', nameAlt=None, author='四季童子', tags=[],
    notes='Mecha/character designer. 新刊セット + グッズセット (Bセット limited) Own X: 「１２月３１日（木曜日） 西地区 “ね”ブロック－01a (西１ホール)」',
    links=['https://x.com/shikidoji', 'https://x.com/shikidoji/status/2133865798968184840'], conf='confirmed', src=['https://x.com/shikidoji/status/2133865798968184840'])
add('circle-keiichisennsei', 'circle', 'はぁとふる売国奴', '西つ09ab', nameAlt=None, author='田中圭一', tags=[],
    notes='Space is from the X display name; the linked post (大晦日にビッグサイト) is the 新刊『藤子ゴッコAとF』 promo. Parody-manga anthology of 藤子不二雄 homages Own X: 「はぁとふる倍国土@3日目（木）西つ-09ab」',
    links=['https://x.com/keiichisennsei', 'https://x.com/keiichisennsei/status/2134240408570106053'], conf='confirmed', src=['https://x.com/keiichisennsei/status/2134240408570106053'])
add('circle-atikix', 'circle', 'hanasaku', '西つ07ab', nameAlt=None, author='Aちき', tags=[],
    notes='うるはのアクリル色紙 + original goods set Own X: 「「hanasaku」は、コミックマーケット109で「木曜日 西地区 “つ”ブロック－07ab (西１ホール)」に配置されました！」',
    links=['https://x.com/atikix', 'https://x.com/atikix/status/2124457239230697887'], conf='confirmed', src=['https://x.com/atikix/status/2124457239230697887'])
add('circle-itou8', 'circle', 'はちしろ', '西め17b', nameAlt=None, author='伊藤ハチ', tags=[],
    notes='Own X: 「「はちしろ」は、コミックマーケット109で「木曜日 西地区 “め”ブロック－17b (西１ホール)」に配置されました！」',
    links=['https://x.com/itou8', 'https://x.com/itou8/status/2121139049104814088'], conf='confirmed', src=['https://x.com/itou8/status/2121139049104814088'])
add('circle-sokusekimaou', 'circle', '即席魔王', '西め38ab', nameAlt=None, author='梵辛', tags=[],
    notes='くちべた食堂 spin-off; 7 back issues Own X: 「「即席魔王」は、木曜日 西地区 西１ホール め38ab に配置されました。」',
    links=['https://x.com/sokusekimaou', 'https://x.com/sokusekimaou/status/2133162422848622882'], conf='confirmed', src=['https://x.com/sokusekimaou/status/2133162422848622882'])
add('circle-negimapurinn', 'circle', 'びんぼー旅レシピ', '西め43ab', nameAlt=None, author='ねぎまぷりん', tags=[],
    notes='Set sold out online; rest venue-only. No signing this time Own X: 「C109お品書き 【3日目西め43ab】」',
    links=['https://x.com/negimapurinn', 'https://x.com/negimapurinn/status/2131678758935642448'], conf='confirmed', src=['https://x.com/negimapurinn/status/2131678758935642448'])
add('circle-butternuts303', 'circle', '視覚音痴', '西め60a', nameAlt=None, author='バターナッツ', tags=[],
    notes='Calendar-illustration collection vol.2 Own X: 「冬コミは3日目「西め60a視覚音痴」で参戦！」',
    links=['https://x.com/butternuts303', 'https://x.com/butternuts303/status/2133852321218179191'], conf='confirmed', src=['https://x.com/butternuts303/status/2133852321218179191'])
add('circle-1021g', 'circle', '1021G', '西な23b', nameAlt=None, author='1021G', tags=[],
    notes='Full-colour 40p illustration book Own X: 「木曜日（3日目） 西地区 “な”ブロック－23b (西１ホール)」',
    links=['https://x.com/1021G', 'https://x.com/1021G/status/2131357174874210639'], conf='confirmed', src=['https://x.com/1021G/status/2131357174874210639'])
add('circle-kamen-no-kishi', 'circle', '仮面の騎士', '南a50ab', nameAlt=None, author='松田悟志', tags=[],
    notes='Series: 仮面ライダー龍騎. Actor Satoshi Matsuda (秋山蓮 / Kamen Rider Knight) runs it himself. Handwritten-manuscript new books x2; more items in お品書き②③ Own X: 「📍南1ホール aブロック 50ab 📚仮面の騎士 松田悟志」',
    links=['https://x.com/kamen_no_kishi_', 'https://x.com/kamen_no_kishi_/status/2129442297192550823'], conf='confirmed', src=['https://x.com/kamen_no_kishi_/status/2129442297192550823'])
add('circle-furumiyakuji', 'circle', 'memoriae', '南s22ab', nameAlt=None, author='古宮九時', tags=[],
    notes='Series: Unnamed Memory. Novelist of Unnamed Memory. New: 『Unnamed Memoryあとがき本』 ¥500. Own X: 「冬コミ3日目\u3000南1/S22ab」',
    links=['https://x.com/furumiyakuji', 'https://x.com/furumiyakuji/status/2131410329288761478'], conf='confirmed', src=['https://x.com/furumiyakuji/status/2131410329288761478'])
add('circle-renopann', 'circle', 'れさてん', '南c41b', nameAlt=None, author='れさてん', tags=[],
    notes='Viral (12k likes) しゃぶ葉 guide book. Circle name not given in the post; name is the author handle name. Also Day 1 at 東ソ04a Own X: 「スペースは南2ホールc41bで、フルカラー24P 1000円にて頒布予定。」',
    links=['https://x.com/renopann', 'https://x.com/renopann/status/2134219769482297790'], conf='confirmed', src=['https://x.com/renopann/status/2134219769482297790'])
add('circle-punyaritan', 'circle', '青海とぷんやりたん', '南a26ab', nameAlt=None, author='ぷんやりたん', tags=[],
    notes='ぷんやりたん 4-koma manga by ぱふぇちゃん (@cream_parfait_) Own X: 「「木曜日 南地区 南2ホール a26ab 」で販売す」',
    links=['https://x.com/punyaritan', 'https://x.com/punyaritan/status/2130939936430051541'], conf='confirmed', src=['https://x.com/punyaritan/status/2130939936430051541'])
add('circle-circletabemoono', 'circle', 'さぁくるたべも～の', '南a21ab', nameAlt=None, author='よし', tags=[],
    notes='Food/dining reviews; 5th-anniversary new project book Own X: 「「さぁくるたべも～の」は、木曜日 南地区 南２ホール ａ21ab に配置されました。」',
    links=['https://x.com/circletabemoono', 'https://x.com/circletabemoono/status/2118617863879860516'], conf='confirmed', src=['https://x.com/circletabemoono/status/2118617863879860516'])
add('circle-dssoc-official', 'circle', '大サトー学会', '南q09ab', nameAlt=None, author=None, tags=[],
    notes='Joint with Babylon C@fe幻想出版. Display name says q09a Own X: 「「評論・情報」です。南1 q09ab」',
    links=['https://x.com/DSSoc_official', 'https://x.com/DSSoc_official/status/2133547774910333380'], conf='confirmed', src=['https://x.com/DSSoc_official/status/2133547774910333380'])
add('circle-t-yabuhara', 'circle', '天竺鼠団', '南p28b', nameAlt=None, author='やぶはら太郎', tags=[],
    notes='Author is a Musashino city councillor. 国旗損壊罪 books, ¥500 each Own X: 「#C109 3日目(木)南1ｐ28b」',
    links=['https://x.com/t_yabuhara', 'https://x.com/t_yabuhara/status/2128562182879359398'], conf='confirmed', src=['https://x.com/t_yabuhara/status/2128562182879359398'])
add('circle-jena444', 'circle', 'フォーマルハウト', '南e27a', nameAlt=None, author='jena444', tags=[],
    notes='『スペース設営を支える技術3』: how to set up a doujin table Own X: 「2026/12/31(木) 3日目 南2 e-27a」',
    links=['https://x.com/jena444', 'https://x.com/jena444/status/2133554292539986085'], conf='confirmed', src=['https://x.com/jena444/status/2133554292539986085'])
add('circle-iris-aoi', 'circle', 'Iris Lily', '南k08b', nameAlt=None, author='悠月あおい', tags=['game'],
    notes='Series: 崩壊：スターレイル, 崩壊3rd. Day 1 at 東7 C48ab too. Post lists 崩壊スターレイル, 崩壊3rd 心理検査擬人化 without saying which day Own X: 「「Iris Lily」は、木曜日 南地区 南１ホール ｋ08b に配置されました。」',
    links=['https://x.com/iris_aoi', 'https://x.com/iris_aoi/status/2128496746938667298'], conf='confirmed', src=['https://x.com/iris_aoi/status/2128496746938667298'])
add('circle-shirorokitsune', 'circle', '白い狐の住む社', '東A02ab', nameAlt=None, author='しろきつね', tags=['game'],
    notes='Series: 崩壊：スターレイル, ゼンレスゾーンゼロ, 原神. Bunny-girl theme; new-book set + 抱き枕カバー + acrylic stands. 8.3k likes Own X: 「「白い狐の住む社」は、3日目・東7 “ Ａ－02ab ” に配置されました！」',
    links=['https://x.com/shirorokitsune', 'https://x.com/shirorokitsune/status/2119758440868495678'], conf='confirmed', src=['https://x.com/shirorokitsune/status/2119758440868495678'])
add('circle-6u-s', 'circle', 'ETERNAL LAND', '東A24a', nameAlt=None, author='6U☆', tags=['game'],
    notes='Series: 原神, ゼンレスゾーンゼロ. Also Day 1 at 東7 A23ab Own X: 「・木曜日 東７ホール Ａ24a」',
    links=['https://x.com/6U_s', 'https://x.com/6U_s/status/2118648175586410665'], conf='confirmed', src=['https://x.com/6U_s/status/2118648175586410665'])
add('circle-eretto', 'circle', 'うつらうららか', '東A24b', nameAlt=None, author='えれっと', tags=['game'],
    notes='Series: ゼンレスゾーンゼロ. Own X: 「木曜日 東地区 東７ホール Ａ24b に配置されました。」',
    links=['https://x.com/eretto_', 'https://x.com/eretto_/status/2118617524665450504'], conf='confirmed', src=['https://x.com/eretto_/status/2118617524665450504'])
add('circle-alemateorema', 'circle', 'アレマテオレマ', '東A10ab', nameAlt=None, author='小林由高', tags=['game'],
    notes='Series: ブルーアーカイブ, キュアアルカナ. Day 2 at 東7 B12b is Touhou Own X: 「■木曜日 東地区 東７ホール Ａ10ab」',
    links=['https://x.com/alemateorema', 'https://x.com/alemateorema/status/2118635751940222995'], conf='confirmed', src=['https://x.com/alemateorema/status/2118635751940222995'])
add('circle-ca-noske', 'circle', 'あるるも', '東I05a', nameAlt=None, author='あるるも', tags=['game'],
    notes='Series: ブルーアーカイブ. Explicit-content anthology (114p, ¥2000); also Day 1 東テ46ab. Circle name not in post Own X: 「【3日目東Ｉ05a】」',
    links=['https://x.com/ca_noske', 'https://x.com/ca_noske/status/2133879959726739805'], conf='confirmed', src=['https://x.com/ca_noske/status/2133879959726739805'])
add('circle-midoupenginf', 'circle', 'みどうぺんぎん', '東G06b', nameAlt=None, author='みどうぺんぎん', tags=['game'],
    notes='Series: 勝利の女神：NIKKE. Day 1 西1-め22ab is TYPE-MOON Own X: 「▶︎3日目(木) 東7-G06b NIKKE(漫画予定)」',
    links=['https://x.com/MidoupenginF', 'https://x.com/MidoupenginF/status/2118686450254479844'], conf='confirmed', src=['https://x.com/MidoupenginF/status/2118686450254479844'])
add('circle-gonstool', 'circle', 'セレンゲティ', '東G02a', nameAlt=None, author='gonster', tags=['game'],
    notes='Series: 勝利の女神：NIKKE. エレグ CG集 Own X: 「3日目（木曜日）：NIKKE 東7ホール “Ｇ”02a」',
    links=['https://x.com/gonstool', 'https://x.com/gonstool/status/2118640425133383750'], conf='confirmed', src=['https://x.com/gonstool/status/2118640425133383750'])
add('circle-shiguneko', 'circle', 'しぐにゃん', '東ス48ab', nameAlt=None, author='しぐにゃん', tags=['game'],
    notes='Series: ブルーアーカイブ, 艦これ. Own X: 「「しぐにゃん」は \U0001fa75木曜日 東地区 東2ホール  ス48ab\U0001fa75 に配置されました。」',
    links=['https://x.com/shiguneko', 'https://x.com/shiguneko/status/2118619164642586739'], conf='confirmed', src=['https://x.com/shiguneko/status/2118619164642586739'])
add('circle-katubusikisimen', 'circle', 'あげたま神社', '東H41a', nameAlt=None, author='きしめん', tags=['game'],
    notes='Series: ブルーアーカイブ, アズールレーン. Own X: 「「あげたま神社」は、 \u3000木曜日 東地区 東７ホール Ｈ41a に配置されました。」',
    links=['https://x.com/katubusikisimen', 'https://x.com/katubusikisimen/status/2118615769248645300'], conf='confirmed', src=['https://x.com/katubusikisimen/status/2118615769248645300'])
add('circle-hiroto-redstar', 'circle', 'HRT7', '東ソ40b', nameAlt=None, author='ヒロト', tags=['game'],
    notes='Series: ウマ娘. Also Day 1 南1 k30b; 2 large Uma Musume books Own X: 「「HRT7」は、木曜日 東地区 東2ホール  東2ソ40bに配置されました。」',
    links=['https://x.com/hiroto_redstar', 'https://x.com/hiroto_redstar/status/2118673959705260514'], conf='confirmed', src=['https://x.com/hiroto_redstar/status/2118673959705260514'])
add('circle-abs17r18', 'circle', 'ABSB', '東F16b', nameAlt=None, author=None, tags=['game'],
    notes='Series: Fate/Grand Order. FGO マルタ本 Own X: 「「ABSB」は、木曜日 東地区 東７ホール Ｆ16b に配置されました。」',
    links=['https://x.com/ABS17R18', 'https://x.com/ABS17R18/status/2118628483509489753'], conf='confirmed', src=['https://x.com/ABS17R18/status/2118628483509489753'])
add('circle-fikaiya-ku', 'circle', 'かいこうフィット', '東F36a', nameAlt=None, author='KaiFiya', tags=['game'],
    notes='Series: Fate/Grand Order. オルガマリー所長 manga Own X: 「「かいこうフィット」は、木曜日 東地区 東７ホール Ｆ36a に配置されました。」',
    links=['https://x.com/Fikaiya_ku', 'https://x.com/Fikaiya_ku/status/2118619792844390770'], conf='confirmed', src=['https://x.com/Fikaiya_ku/status/2118619792844390770'])
add('circle-aoimanabu', 'circle', 'BlueMage', '東B18ab', nameAlt=None, author='あおいまなぶ', tags=['game'],
    notes='Series: ブルーアーカイブ. Own X: 「「BlueMage」は、木曜日 東地区 東７ホール Ｂ18ab に配置されました。」',
    links=['https://x.com/aoimanabu', 'https://x.com/aoimanabu/status/2121624834182648085'], conf='confirmed', src=['https://x.com/aoimanabu/status/2121624834182648085'])
add('circle-elhearts', 'circle', "ELHEART'S", '東C37b', nameAlt=None, author='息吹ポン', tags=['game'],
    notes="Series: ブルーアーカイブ. Own X: 「「ELHEART'S」は、木曜日 東地区 東７ホール Ｃ37b に配置されました。」",
    links=['https://x.com/ELHEARTS', 'https://x.com/ELHEARTS/status/2118652109415706931'], conf='confirmed', src=['https://x.com/ELHEARTS/status/2118652109415706931'])
add('circle-fuuna27', 'circle', 'SESONALWIND', '東G23b', nameAlt=None, author='風那', tags=['game'],
    notes='Series: ゼンレスゾーンゼロ. Own X: 「2026/12/31(木)3日目 東7ホールG23b SESONALWIND」',
    links=['https://x.com/fuuna27', 'https://x.com/fuuna27/status/2133490281047875983'], conf='confirmed', src=['https://x.com/fuuna27/status/2133490281047875983'])
add('circle-yukihimeharuka', 'circle', 'あざらしワルツ', '東I21ab', nameAlt=None, author='雪姫はるか', tags=['adult', 'game'],
    notes='Series: ブルーアーカイブ, 東方Project. 🔞 in display name. Day 2 at 東B02b Own X: 「3日目 東「Ｉ」21ab\u3000あざらしワルツ」',
    links=['https://x.com/yukihimeharuka', 'https://x.com/yukihimeharuka/status/2133017374525907182'], conf='confirmed', src=['https://x.com/yukihimeharuka/status/2133017374525907182'])
add('circle-minabetetumi', 'circle', 'GHOST EMPIRE', '東H19a', nameAlt=None, author='でっどぴーぷる', tags=['adult', 'game'],
    notes='Series: ブルーアーカイブ. 音瀬コタマ えっち漫画; 🔞 in display name Own X: 「3日目 東7ホール Ｈ19a 「GHOST EMPIRE」」',
    links=['https://x.com/minabetetumi', 'https://x.com/minabetetumi/status/2132810782987767818'], conf='confirmed', src=['https://x.com/minabetetumi/status/2132810782987767818'])
add('circle-mushiboyhann', 'circle', 'paperboy', '東G07b', nameAlt=None, author='mushiboy', tags=['adult', 'game'],
    notes='Series: 勝利の女神：NIKKE. ファントム本; 🔞 in display name Own X: 「サークル 『paperboy』   3日目東7 G07b」',
    links=['https://x.com/mushiboyhann', 'https://x.com/mushiboyhann/status/2129444743805571435'], conf='confirmed', src=['https://x.com/mushiboyhann/status/2129444743805571435'])
add('circle-sato-shoutamago', 'circle', '卵かけご飯', '東G12a', nameAlt=None, author='砂糖醤油', tags=['adult', 'game'],
    notes='Series: 勝利の女神：NIKKE. Adult (成人向け) NTR novel about Rapi Own X: 「12月31日（3日目）東7ホール 東G12aにて」',
    links=['https://x.com/sato_shoutamago', 'https://x.com/sato_shoutamago/status/2133207552003596295'], conf='confirmed', src=['https://x.com/sato_shoutamago/status/2133207552003596295'])
add('circle-ororiya', 'circle', 'むうりあん', '東L34a', nameAlt=None, author='むうりあん', tags=['game'],
    notes='Series: ブルーアーカイブ. Original fantasy book + ブルアカ ウイ book Own X: 「スペースは木曜（3日目）の東7ホール：L34aです。」',
    links=['https://x.com/ororiya', 'https://x.com/ororiya/status/2134212461280854310'], conf='confirmed', src=['https://x.com/ororiya/status/2134212461280854310'])
add('circle-ltamaranl', 'circle', 'たまらん亭', '東ナ47a', nameAlt=None, author='多舞らん', tags=['adult', 'game'],
    notes="Series: Fate/Grand Order. Post lists Tue 西は41b and Thu 東ナ47a, then 'アスフォルト（FGO）男の娘のR18本'. Which day carries the FGO R18 book is not explicit Own X: 「木曜日 東地区 “ナ”ブロック－47a (東２ホール)」",
    links=['https://x.com/ltamaranl', 'https://x.com/ltamaranl/status/2134126081552920668'], conf='confirmed', src=['https://x.com/ltamaranl/status/2134126081552920668'])
add('circle-doushoku', 'circle', 'どうしょく', '東シ54a', nameAlt=None, author=None, tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-20. Bio: 「🔞どうしょく＆ぷちしょく告知アカウント。オリジナル作品の企画･編集」. Own X: 「どうしょく🔞12/13新作配信！C109 3日目東1シ54a」',
    links=['https://x.com/doushoku', 'https://x.com/doushoku'], conf='confirmed', src=['https://x.com/doushoku'])
add('circle-bangsom', 'circle', 'BANGSOM', '東ケ09b', nameAlt=None, author=None, tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Illustrator / illustration teacher per bio snippet Own X: 「BANGSOM | C109 木-東1 ケ－09b」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/_bangsom', 'https://x.com/_bangsom'], conf='likely', src=['https://x.com/_bangsom'])
add('circle-yatanukikey', 'circle', 'やたぬき圭', '東キ23ab', nameAlt=None, author='やたぬき圭', tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Seen via sotwe.com mirror (www.sotwe.com/yatanukikey) in search index; placement notice quoted: 「木曜日 東地区 “キ”ブロック－23ab (東１ホール)」. Well-known adult manga artist (r18 not stated by the circle in the evidence) Own X: 「やたぬき圭@木曜日東1キ－23ab」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/yatanukikey', 'https://x.com/yatanukikey'], conf='likely', src=['https://x.com/yatanukikey'])
add('circle-pc-yukie', 'circle', 'PeachCandy', '東ア10b', nameAlt=None, author='ゆき恵', tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Own X: 「ゆき恵🌼C109_3日目東1【ア10b】」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/pc_yukie', 'https://x.com/pc_yukie'], conf='likely', src=['https://x.com/pc_yukie'])
add('circle-yukimarun-t', 'circle', '多摩川', '東サ22a', nameAlt=None, author=None, tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Circle name not given in the evidence; display name used Own X: 「多摩川❄️ C109 3日目 東１ サ22a」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/yukimarun_t', 'https://x.com/yukimarun_t'], conf='likely', src=['https://x.com/yukimarun_t'])
add('circle-shihiki', 'circle', 'しひき', '東ケ42a', nameAlt=None, author=None, tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Display name shown on an older status page title; circle name unknown Own X: 「しひき // C109 3日目 東1-ケ42a」',
    links=['https://x.com/SHiHiKi__', 'https://x.com/SHiHiKi__/status/1811125186550452586'], conf='confirmed', src=['https://x.com/SHiHiKi__/status/1811125186550452586'])
add('circle-ponke02', 'circle', 'ポンケ', '東キ51b', nameAlt=None, author=None, tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Circle name unknown Own X: 「ポンケ@C109_3日目_東1_キ51b」',
    links=['https://x.com/ponke02', 'https://x.com/ponke02/status/2118292780896408038'], conf='confirmed', src=['https://x.com/ponke02/status/2118292780896408038'])
add('circle-crocus-jin', 'circle', 'じん', '東カ20b', nameAlt=None, author=None, tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Circle name unknown Own X: 「じん◆C109 3日目 東1 カ-20b」',
    links=['https://x.com/crocus_jin', 'https://x.com/crocus_jin/status/2121821926033342655'], conf='confirmed', src=['https://x.com/crocus_jin/status/2121821926033342655'])
add('circle-huhuhu13422', 'circle', 'みじ屋', '東ス14b', nameAlt=None, author='ミコジン', tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Seen via sotwe.com mirror; a search summary says its notice reads Thursday East ス-14b (East Hall 2). Own X: 「ミコジン@C109(木)東2-ス14b」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/huhuhu13422', 'https://x.com/huhuhu13422'], conf='likely', src=['https://x.com/huhuhu13422'])
add('circle-kesokeso-keso', 'circle', 'けそシロウ', '東ウ13a', nameAlt=None, author=None, tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Seen via sotwe.com mirror Own X: 「けそシロウ@C109木曜日東ウ13a」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/kesokeso_keso', 'https://x.com/kesokeso_keso'], conf='likely', src=['https://x.com/kesokeso_keso'])
add('circle-tentsudan', 'circle', '天通団', '東ノ48ab', nameAlt=None, author=None, tags=[],
    notes='Series: プラレール. X display name (own profile), as indexed by web search on 2026-12-20. Plarail (toy train) circle, not 男性向 Own X: 「天通団（プラレールサークル）@C109 3日目(木)東2-"ノ"48ab」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/tentsudan', 'https://x.com/tentsudan'], conf='likely', src=['https://x.com/tentsudan'])
add('circle-kaiz-jp', 'circle', '坐', '東ヌ42b', nameAlt=None, author=None, tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Circle name unknown Own X: 「坐@C109 3日目（木）東2 ヌ-42b」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/Kaiz_JP', 'https://x.com/Kaiz_JP'], conf='likely', src=['https://x.com/Kaiz_JP'])
add('circle-nankyu-info', 'circle', '南速急行電鉄', '東ネ03a', nameAlt=None, author=None, tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Railway/anime themed circle. A note post by the circle also says Day 3 (12/31) East 2 ネ03a Own X: 「南速急行電鉄@C109 3日目 東2 ネ03a」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/nankyu_info', 'https://x.com/nankyu_info'], conf='likely', src=['https://x.com/nankyu_info'])
add('circle-date-sen', 'circle', 'DATE', '東テ09b', nameAlt=None, author=None, tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Seen via sotwe.com mirror Own X: 「DATE ＠C109 3日目 東2 テ-09b」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/date_sen', 'https://x.com/date_sen'], conf='likely', src=['https://x.com/date_sen'])
add('circle-yozora1902', 'circle', 'よぞら', '東ナ03a', nameAlt=None, author=None, tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Pinned post reportedly gives 東２ホール ナ03a Own X: 「よぞら@C109 3日目 東 ナ-03a」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/Yozora1902', 'https://x.com/Yozora1902'], conf='likely', src=['https://x.com/Yozora1902'])
add('circle-trrc-editorship', 'circle', '交通法規研究会', '東ノ24ab', nameAlt=None, author=None, tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. 評論・情報 type circle (traffic law) Own X: 「交通法規研究会@C109大晦日 東ノ24ab(東2)」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/trrc_editorship', 'https://x.com/trrc_editorship'], conf='likely', src=['https://x.com/trrc_editorship'])
add('circle-jnruchiura', 'circle', '国鉄内浦鉄道管理局', '東ノ25ab', nameAlt=None, author=None, tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Railway circle Own X: 「国鉄内浦鉄道管理局@C109木曜東ノ25ab」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/JNRuchiura', 'https://x.com/JNRuchiura'], conf='likely', src=['https://x.com/JNRuchiura'])
add('circle-l-bucephalus', 'circle', 'Peθ', '東タ01a', nameAlt=None, author='もず', tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Seen via sotwe.com mirror Own X: 「もず🐤12/31C109東2タ01a【Peθ】」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/l_bucephalus', 'https://x.com/l_bucephalus'], conf='likely', src=['https://x.com/l_bucephalus'])
add('circle-10sakuramochi', 'circle', '十月桜餅', '東フ40a', nameAlt=None, author=None, tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Fireworks photo books / calendars Own X: 「十月桜餅🎆C109 3日目 東3 フ40a」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/10sakuramochi', 'https://x.com/10sakuramochi'], conf='likely', src=['https://x.com/10sakuramochi'])
add('circle-big-5g', 'circle', '基地局沼', '東メ14b', nameAlt=None, author='Big', tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Mobile base-station (評論・情報) circle Own X: 「Big＠C109(3日目)東3メ-14b」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/Big_5G', 'https://x.com/Big_5G'], conf='likely', src=['https://x.com/Big_5G'])
add('circle-yukino-h37', 'circle', 'ゆきのした', '東フ21b', nameAlt=None, author=None, tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Own X: 「ゆきのした＠C109 3日目東フ-21b」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/Yukino_H37', 'https://x.com/Yukino_H37'], conf='likely', src=['https://x.com/Yukino_H37'])
add('circle-gunziotaku', 'circle', 'ぐんはっく', '東ア79ab', nameAlt=None, author='軍手', tags=[],
    notes='Series: リコリス・リコイル. X display name (own profile), as indexed by web search on 2026-12-20. Also on Day 2 at 東カ07ab Own X: 「軍手@C109 2日目 東1カ-07ab/3日目 東3ア-79ab/新刊リコリコ本第3弾！」',
    links=['https://x.com/gunziotaku', 'https://x.com/gunziotaku/status/2127541073304326653'], conf='confirmed', src=['https://x.com/gunziotaku/status/2127541073304326653'])
add('circle-taiki-uryu', 'circle', '雨竜大樹', '東モ44ab', nameAlt=None, author=None, tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Camera (East German cameras) interest; circle name unknown Own X: 「雨竜大樹@C109 3日目(木)東3モ44ab」',
    links=['https://x.com/taiki_uryu', 'https://x.com/taiki_uryu/status/2133312228350628323'], conf='confirmed', src=['https://x.com/taiki_uryu/status/2133312228350628323'])
add('circle-alice-herb', 'circle', 'TAKA', '東ヤ10a', nameAlt=None, author=None, tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Aviation/Blue Impulse photos; circle name unknown Own X: 「TAKA@C109 3日目 東3ホール ヤ10a」',
    links=['https://x.com/alice_herb', 'https://x.com/alice_herb/status/2134242802615849321'], conf='confirmed', src=['https://x.com/alice_herb/status/2134242802615849321'])
add('circle-atmtrain', 'circle', 'あときち', '東ヤ06a', nameAlt=None, author=None, tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Circle name unknown Own X: 「あときち C109 木曜(31日) 東地区 東３ホール ヤ06a」',
    links=['https://x.com/atmtrain', 'https://x.com/atmtrain/status/2126521399082992080'], conf='confirmed', src=['https://x.com/atmtrain/status/2126521399082992080'])
add('circle-raysato', 'circle', 'Digital Cloud', '東ヘ02a', nameAlt='Digital Cloud', author='佐藤玲 (R SATO)', tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Own X: 「R SATO / 佐藤 玲＠C109 12/31(木) 東3 ヘ02a Digital Cloud」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/raysato', 'https://x.com/raysato'], conf='likely', src=['https://x.com/raysato'])
add('circle-naze1940-erica', 'circle', 'Erica 1940', '東ア82b', nameAlt=None, author='Erica', tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Own X: 「Erica- C109「木曜日 “ア” ブロック－82b ( 東３ホール)」」',
    links=['https://x.com/Naze1940_Erica', 'https://x.com/Naze1940_Erica/status/1775213379197833515'], conf='confirmed', src=['https://x.com/Naze1940_Erica/status/1775213379197833515'])
add('circle-shiratamacaron', 'circle', 'しらたまこ', '東ア65ab', nameAlt=None, author='しらたま', tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Own X: 「しらたま❄️C109 3日目東3【ア65ab】🍰🍫🤍」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/shiratamacaron', 'https://x.com/shiratamacaron'], conf='likely', src=['https://x.com/shiratamacaron'])
add('circle-moehime-union', 'circle', '萌姫連合', '東A25ab', nameAlt=None, author='Xin', tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Wall (A block). Also Day 1 at 東A33ab Own X: 「Xin@萌姫連合C109木曜日東A25ab」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/moehime_union', 'https://x.com/moehime_union'], conf='likely', src=['https://x.com/moehime_union'])
add('circle-asleisureto', 'circle', 'ASLE', '東B40a', nameAlt=None, author=None, tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Full-colour illustration books Own X: 「ASLE@C109木曜 東Ｂ40a」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/asleisureto', 'https://x.com/asleisureto'], conf='likely', src=['https://x.com/asleisureto'])
add('circle-xoxomelon', 'circle', 'ぺけ', '東H25ab', nameAlt=None, author='ぺけ', tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Commercial manga author (イマリさんは旅上戸) Own X: 「ぺけ🍎C109(3日目)東7【Ｈ25ab】イマリさんは旅上戸1巻発売中！」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/xoxomelon', 'https://x.com/xoxomelon'], conf='likely', src=['https://x.com/xoxomelon'])
add('circle-komugirakko', 'circle', '小麦らっこ', '東G25ab', nameAlt=None, author=None, tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Also Day 1 at 東B13ab. Post: 「１日目、３日目冬コミ（コミックマーケット109）スペース無事当選しました」 Own X: 「小麦らっこ@C109 1日目 東7 B13-ab / 3日目 東7 G25-ab」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/komugirakko', 'https://x.com/komugirakko'], conf='likely', src=['https://x.com/komugirakko'])
add('circle-elfk-live', 'circle', 'elf.k', '東F47a', nameAlt=None, author='elf.k', tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Own X: 「elf.k(えるふけい) C109 3日目 東7 F47a」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/elfk_live', 'https://x.com/elfk_live'], conf='likely', src=['https://x.com/elfk_live'])
add('circle-7xnqm', 'circle', 'ぐるぐるわたあめ', '東U19b', nameAlt=None, author='松田奈々', tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Post: 「受かってました！箔押しの新刊に、豪華な新刊セット予定」. Circle name from the quoted web-catalog notice Own X: 「松田奈々@c109（木）東7 U19b」',
    links=['https://x.com/7XNQM', 'https://x.com/7XNQM/status/2118651462985367880'], conf='confirmed', src=['https://x.com/7XNQM/status/2118651462985367880'])
add('circle-kur-3dcg', 'circle', 'kur', '東I09a', nameAlt=None, author=None, tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. 3DCG artist; circle name unknown Own X: 「kur@C109 木曜日 東7 I09a」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/kur_3dcg', 'https://x.com/kur_3dcg'], conf='likely', src=['https://x.com/kur_3dcg'])
add('circle-wolf250', 'circle', 'wolf', '東W16b', nameAlt=None, author=None, tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Own X: 「wolf（うるふ） C109 木曜日 東地区 “Ｗ”－16b (東７ホール)」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/wolf250', 'https://x.com/wolf250'], conf='likely', src=['https://x.com/wolf250'])
add('circle-9tyon', 'circle', 'てょんてょん', '東K29b', nameAlt=None, author=None, tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Writes K29b without 東; K is an East 7 block Own X: 「てょんてょん▶︎C109木曜K29b」',
    links=['https://x.com/9tyon', 'https://x.com/9tyon/status/2133313722882122158'], conf='confirmed', src=['https://x.com/9tyon/status/2133313722882122158'])
add('circle-tangkeke2356', 'circle', 'Waage', '東I02a', nameAlt=None, author='shift', tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Own X: 「shift@C109 三日目 東7 I-02a」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/tangkeke2356', 'https://x.com/tangkeke2356'], conf='likely', src=['https://x.com/tangkeke2356'])
add('circle-kobaji', 'circle', 'こばじ', '東T36ab', nameAlt=None, author=None, tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Also Day 1 at 西け12a Own X: 「こばじ c109 3日目東Ｔ36ab (東７)/ 1日目西け12a (西２)」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/_kobaji', 'https://x.com/_kobaji'], conf='likely', src=['https://x.com/_kobaji'])
add('circle-donkubota1', 'circle', 'くぼけん', '東H32a', nameAlt=None, author=None, tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Also Day 1 at 東ス08b Own X: 「くぼけんC109 1日目 東「ス」08b 3日目 東「Ｈ」32a」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/donkubota1', 'https://x.com/donkubota1'], conf='likely', src=['https://x.com/donkubota1'])
add('circle-seigo-kakima', 'circle', '垣間人間', '東I24a', nameAlt=None, author=None, tags=['game'],
    notes='Series: ブルーアーカイブ. X display name (own profile), as indexed by web search on 2026-12-20. Display name seen on an older #ブルアカ post page; Blue Archive is inferred from their posts, not from a C109 book announcement Own X: 「垣間人間◆C109 3日目東7Ｉ-24a」',
    links=['https://x.com/Seigo_kakima', 'https://twitter.com/Seigo_kakima/status/1707319248207675447'], conf='confirmed', src=['https://twitter.com/Seigo_kakima/status/1707319248207675447'])
add('circle-comonun', 'circle', 'こも', '東P09b', nameAlt=None, author=None, tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Seen via sotwe.com mirror. Also Day 2 at 西の46ab Own X: 「こも🍓 C109 2日目西1の46ab☃️3日目 東７P09b ☃️」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/comonun', 'https://x.com/comonun'], conf='likely', src=['https://x.com/comonun'])
add('circle-yamabukiiro-r6', 'circle', 'アヴラ身', '東ム25a', nameAlt=None, author=None, tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Circle name unknown Own X: 「アヴラ身@C109 3日目 東3 ム 25a」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/yamabukiiro_r6', 'https://x.com/yamabukiiro_r6'], conf='likely', src=['https://x.com/yamabukiiro_r6'])
add('circle-dio-nand', 'circle', 'だいおん', '東オ01b', nameAlt=None, author=None, tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Also Day 1 at 東ア08ab Own X: 「だいおん☁️①東ア08ab③東オ01b」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/dio_nand', 'https://x.com/dio_nand'], conf='likely', src=['https://x.com/dio_nand'])
add('circle-samaru-asgl', 'circle', 'ガルガンデポ', '東ア93b', nameAlt=None, author='Samaru', tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Own X: 「Samaru_ASGL@C109_3日目_東3_ア-93b」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/Samaru_ASGL', 'https://x.com/Samaru_ASGL'], conf='likely', src=['https://x.com/Samaru_ASGL'])
add('circle-t-nozomi', 'circle', '希望つばめ', '東ウ13b', nameAlt=None, author=None, tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Circle name unknown Own X: 「希望つばめ🦊C109冬コミ3日目/東ウ13b」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/t_nozomi', 'https://x.com/t_nozomi'], conf='likely', src=['https://x.com/t_nozomi'])
add('circle-tomoe-kamiya', 'circle', '神谷ともえ', '東セ32b', nameAlt=None, author='神谷ともえ', tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Circle name unknown Own X: 「神谷ともえ@C109→3日目(木)東2セ32b 東2ホール」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/tomoe_kamiya', 'https://x.com/tomoe_kamiya'], conf='likely', src=['https://x.com/tomoe_kamiya'])
add('circle-jk1fnl', 'circle', 'Nao (JK1FNL)', '東メ10a', nameAlt=None, author=None, tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Amateur radio; circle name unknown Own X: 「Nao, JK1FNL NA8O C109 3日目(木)東3メ10a」',
    links=['https://x.com/JK1FNL', 'https://x.com/JK1FNL/status/2030589978275938430'], conf='confirmed', src=['https://x.com/JK1FNL/status/2030589978275938430'])
add('circle-whity-lie', 'circle', 'しらじらしぃ', '東F19a', nameAlt=None, author=None, tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Also Day 1 at 西は17a Own X: 「しらじらしぃ@C109【1日目西1 は-17a】【3日目東7 F-19a】」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/whity_lie', 'https://x.com/whity_lie'], conf='likely', src=['https://x.com/whity_lie'])
add('circle-manda-tetra', 'circle', '万田てとら', '東E31b', nameAlt=None, author=None, tags=['adult'],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Post: 「成⚪︎向け🔞です！がっつり本番あります。…頑張り次第でもう一冊新刊が出ます」 Own X: 「万田てとら@C109 三日目東7_E31b」',
    links=['https://x.com/manda_tetra', 'https://x.com/manda_tetra/status/2125547771516326044'], conf='confirmed', src=['https://x.com/manda_tetra/status/2125547771516326044'])
add('circle-glico-happy', 'circle', 'ぐりこ', '東P13a', nameAlt=None, author=None, tags=[],
    notes="X display name (own profile), as indexed by web search on 2026-12-20. Weaker: display name says only 'C109全日程参加'; the Day 3 space comes from a post snippet without a URL Own X: 「3日目(木)東7Ｐ13a 東7ホール (post text per search snippet); display name 「🍬✨ぐりこ✨🍬C109全日程参加」」",
    links=['https://x.com/Glico_happy', 'https://x.com/Glico_happy'], conf='reported', src=['https://x.com/Glico_happy'])
add('circle-aputo3900', 'circle', '美大生', '東ヘ23a', nameAlt=None, author=None, tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Display name seen on an older reply page; circle name unknown Own X: 「美大生@C109 木曜日 東3 へ-23a」',
    links=['https://x.com/aputo3900', 'https://x.com/aputo3900/status/1628709934417481729'], conf='confirmed', src=['https://x.com/aputo3900/status/1628709934417481729'])
add('circle-y-dslra900', 'circle', '稔ル田探査機関', '東ヘ12b', nameAlt=None, author='雪波', tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Own X: 「雪波 C109 木曜日 東地区 “ヘ”ブロック－12b (東３ホール)『稔ル田探査機関』」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/y_dslra900', 'https://x.com/y_dslra900'], conf='likely', src=['https://x.com/y_dslra900'])
add('circle-ssin-n', 'circle', 'SsinN', '東ヘ15b', nameAlt=None, author='色雲シン', tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Own X: 「色雲シン ☁️ SsinN-C109 木曜日 東ヘ15b (東３ホール)」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/ssin_n', 'https://x.com/ssin_n'], conf='likely', src=['https://x.com/ssin_n'])
add('circle-pace2587', 'circle', 'GrafPace', '東ユ40a', nameAlt=None, author=None, tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Own X: 「GrafPace｜@C109 木曜日 東3 ユ40a」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/pace2587', 'https://x.com/pace2587'], conf='likely', src=['https://x.com/pace2587'])
add('circle-gaitoou', 'circle', 'gaitoou', '東G11ab', nameAlt=None, author=None, tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Also Day 1 at 東A39ab (wall) Own X: 「gaitoou💙C109(火)東7Ａ39ab💙(木)東7Ｇ11ab」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/gaitoou', 'https://x.com/gaitoou'], conf='likely', src=['https://x.com/gaitoou'])
add('circle-honshironikori', 'circle', '本白にこり', '東オ34a', nameAlt=None, author=None, tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Post: 「木曜日 東地区 東１ホール オ34a に配置されました」 Own X: 「本白にこり@C109木曜東1オ34a」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/honshironikori', 'https://x.com/honshironikori'], conf='likely', src=['https://x.com/honshironikori'])
add('circle-shimeneko2', 'circle', 'しめったねこ', '東M28a', nameAlt=None, author=None, tags=[],
    notes="X display name (own profile), as indexed by web search on 2026-12-20. No 'C109' in the display name; day is 木曜日 and C109 is the only Thursday event in play Own X: 「しめったねこ🎨🐈️🐈️＠木曜日 東7 M28a」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)",
    links=['https://x.com/shimeneko2', 'https://x.com/shimeneko2'], conf='likely', src=['https://x.com/shimeneko2'])
add('circle-gothicfrill', 'circle', 'Gothic Frill', '東コ30b', nameAlt=None, author='ねーろ', tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Own X: 「ねーろ＠C109,3日目,東コ30ｂ」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/gothicfrill', 'https://x.com/gothicfrill'], conf='likely', src=['https://x.com/gothicfrill'])
add('circle-wato-oriue', 'circle', '織上ワト', '東ク20b', nameAlt=None, author='織上ワト', tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Circle name unknown Own X: 「織上ワト＠C１０９【木曜日 東ク20b】」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/wato_oriue', 'https://x.com/wato_oriue'], conf='likely', src=['https://x.com/wato_oriue'])
add('circle-mikaze-oto', 'circle', '緑風マルト', '東ク43ab', nameAlt=None, author='緑風マルト', tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Pinned post: mail-order pre-orders for the winter illustration book 「Irodori Nekomidori」. Circle name unknown Own X: 「緑風マルト🌿C109 3日目 東ク43ab」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/mikaze_oto', 'https://x.com/mikaze_oto'], conf='likely', src=['https://x.com/mikaze_oto'])
add('circle-lnhb5ptubujxvyp', 'circle', 'そふぁー♡神', '東サ11a', nameAlt=None, author=None, tags=[],
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Circle name unknown Own X: 「そふぁー♡神@木曜日C109東1-サ11a」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
    links=['https://x.com/LNHB5pTUBujXVYp', 'https://x.com/LNHB5pTUBujXVYp'], conf='likely', src=['https://x.com/LNHB5pTUBujXVYp'])
add('circle-kisaragi-mic', 'circle', 'PASTEL WING', '東キ01ab', nameAlt=None, author='如月みっく', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-20. Bio: 「サークル PASTEL WING で活動中 / いちゃラブH絵」. Followers ~57k Own X: 「如月みっく🔞冬コミ3日目東1ホール キ-01ab」',
    links=['https://x.com/kisaragi_mic', 'https://x.com/kisaragi_mic'], conf='confirmed', src=['https://x.com/kisaragi_mic'])
add('circle-ke-ta-gekidoku', 'circle', '劇毒少女', '東ア06ab', nameAlt=None, author='ke-ta', tags=[],
    notes='Series: 東方Project. X display name/bio via api.fxtwitter.com on 2026-12-20. Wall. Bio: 「C109は東方総集編４冊目と新刊とグッズ予定。」 Own X: 「ke-ta＠C109木曜日ア06ab」',
    links=['https://x.com/ke_ta_gekidoku', 'https://x.com/ke_ta_gekidoku'], conf='confirmed', src=['https://x.com/ke_ta_gekidoku'])
add('circle-sakula-yuki', 'circle', 'Clochette', '東ア54ab', nameAlt=None, author='咲良ゆき', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-20. Wall. Illustrator/manga artist, ~388k followers. FANBOX marked 🔞 in bio, book rating not stated Own X: 「咲良ゆき✦3日目東ア54ab✦사쿠라 유키」',
    links=['https://x.com/sakula_yuki', 'https://x.com/sakula_yuki'], conf='confirmed', src=['https://x.com/sakula_yuki'])
add('circle-maidoll', 'circle', 'MAIDOLL', '東ア60ab', nameAlt=None, author='飛燕', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-20. Wall. Maid-themed; ~258k followers Own X: 「飛燕@MAIDOLL / C109三日目 東ア60ab」',
    links=['https://x.com/maidoll', 'https://x.com/maidoll'], conf='confirmed', src=['https://x.com/maidoll'])
add('circle-syunichill', 'circle', 'しゅにち関数', '東ア41ab', nameAlt=None, author='しゅにち', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-20. Wall. Manga artist (コミックガルド serial; アークナイツ anthology); ~248k followers Own X: 「しゅにち@3日目東ア-41ab」',
    links=['https://x.com/syunichill_', 'https://x.com/syunichill_'], conf='confirmed', src=['https://x.com/syunichill_'])
add('circle-nanaca-box', 'circle', 'NANACAN', '東ア61ab', nameAlt=None, author='ななかまい', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-20. Wall Own X: 「ななかまい🌸冬コミ31日東３-ア61ab」',
    links=['https://x.com/nanaca_box', 'https://x.com/nanaca_box'], conf='confirmed', src=['https://x.com/nanaca_box'])
add('circle-sakerukito', 'circle', 'カムリズム', '東A12ab', nameAlt=None, author='鬼頭サケル', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-20. Wall (A block). Manga artist, ~176k followers Own X: 「鬼頭サケル@C109三日目 A-12ab」',
    links=['https://x.com/SakeruKito', 'https://x.com/SakeruKito'], conf='confirmed', src=['https://x.com/SakeruKito'])
add('circle-kaguyuzu', 'circle', '純情ハリネズミ', '東A13ab', nameAlt=None, author='カグユヅ', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-20. Wall (A block). Bio: 「成人向内容あり」 (account-level). ~176k followers Own X: 「カグユヅ🦔C109 3日目東7【A13ab】/ ｺﾐﾃｨｱ158【欠席】」',
    links=['https://x.com/kaguyuzu', 'https://x.com/kaguyuzu'], conf='confirmed', src=['https://x.com/kaguyuzu'])
add('circle-w-takahiro', 'circle', 'PrivateGarden', '東A14a', nameAlt=None, author='鶴崎貴大', tags=[],
    notes="X display name/bio via api.fxtwitter.com on 2026-12-20. Wall (A block). Illustrator (異世界魔王と召喚少女の奴隷魔術); ~121k followers. Day given as 31日, no 'C109' in the name Own X: 「鶴崎貴大：31日東7Ａ14a」",
    links=['https://x.com/w_takahiro', 'https://x.com/w_takahiro'], conf='confirmed', src=['https://x.com/w_takahiro'])
add('circle-organ70', 'circle', '70年式悠久機関', '東A04ab', nameAlt=None, author='袁藤沖人 (おはぎさん)', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-20. Wall (A block). ~122k followers Own X: 「袁藤沖人@冬コミ31日 東7Ａ-04ab」',
    links=['https://x.com/organ70', 'https://x.com/organ70'], conf='confirmed', src=['https://x.com/organ70'])
add('circle-shian-shining', 'circle', 'SHINING', '東A37b', nameAlt=None, author='しゃいあん', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-20. Separate R18 account @SHIAN_R18 Own X: 「しゃいあん☀Ｃ109,3日目東7 A-37b☀アルカナ・シャドウ新刊販売中❢」',
    links=['https://x.com/SHIAN_SHINING', 'https://x.com/SHIAN_SHINING'], conf='confirmed', src=['https://x.com/SHIAN_SHINING'])
add('circle-momoge911', 'circle', '藤屋本店', '東ウ37a', nameAlt=None, author='藤ます', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-20. Bio: 「イラストレーター、成人向漫画家の藤ます」. Own X: 「藤ます🐡Vtuberうさます12/31ウ37a藤屋本店\u3000コミケC109」',
    links=['https://x.com/momoge911', 'https://x.com/momoge911'], conf='confirmed', src=['https://x.com/momoge911'])
add('circle-08kenji01', 'circle', '焼酎MAC', '東オ16b', nameAlt=None, author='ほずみけんじ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-20. Own X: 「ほずみけんじ＠コミケ3日目東1オ16ｂ」',
    links=['https://x.com/08kenji01', 'https://x.com/08kenji01'], conf='confirmed', src=['https://x.com/08kenji01'])
add('circle-fuetakishi', 'circle', 'シュート・ザ・ムーン', '東オ53a', nameAlt=None, author='フエタキシ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-20. Own X: 「フエタキシ3日目(木)東1オ53a」',
    links=['https://x.com/fuetakishi', 'https://x.com/fuetakishi'], conf='confirmed', src=['https://x.com/fuetakishi'])
add('circle-matatabi0291010', 'circle', 'CHARAN PORAN', '東L24a', nameAlt=None, author='猫乃またたび', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-20. Own X: 「🧊猫乃またたび🧊3日目 東７ホール Ｌ24a」',
    links=['https://x.com/matatabi0291010', 'https://x.com/matatabi0291010'], conf='confirmed', src=['https://x.com/matatabi0291010'])
add('circle-meme50', 'circle', 'メメ屋', '東ス17ab', nameAlt=None, author='メメ50', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-20. Bio: 「未成年はフォローしないでね🔞」. Own X: 「メメ50●C109木曜東ス－17ab (東２)」',
    links=['https://x.com/meme50', 'https://x.com/meme50'], conf='confirmed', src=['https://x.com/meme50'])
add('circle-benzou-r18', 'circle', 'クラムボン', '東I39b', nameAlt=None, author='べんぞう', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-20. Handle ends in _R18 but the profile text does not label the book Own X: 「クラムボン\u3000三日目\u3000東7 Ｉ39b」',
    links=['https://x.com/benzou_R18', 'https://x.com/benzou_R18'], conf='confirmed', src=['https://x.com/benzou_R18'])
add('circle-jackallllllllll', 'circle', '三万三千こいきんぐ', '東カ46a', nameAlt=None, author='ティラヌー', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-20. Bio: 「成人向け漫画家です」. Own X: 「ティラヌー＠C109木曜【東カ-46a】」',
    links=['https://x.com/jackallllllllll', 'https://x.com/jackallllllllll'], conf='confirmed', src=['https://x.com/jackallllllllll'])
add('circle-kawaisaw', 'circle', 'ぷっぷくぷー', '東シ46b', nameAlt=None, author='可哀想', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-20. Bio: 「🔞商業&同人でエロ漫画家」. Own X: 「可哀想@3日目シ46b」',
    links=['https://x.com/kawaisaw', 'https://x.com/kawaisaw'], conf='confirmed', src=['https://x.com/kawaisaw'])
add('circle-circlename-ao', 'circle', 'サークル名ao', '東V35b', nameAlt=None, author=None, tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-20. Bio: new work, back catalogue and goods; limited signed shikishi by 神代そら as a purchase bonus. Own X: 「サークル名ao✂️C109 / 3日目(東7-V-35b)」',
    links=['https://x.com/Circlename_ao_', 'https://x.com/Circlename_ao_'], conf='confirmed', src=['https://x.com/Circlename_ao_'])
add('circle-simaji02', 'circle', 'しまじや', '東セ25a', nameAlt=None, author='しまじ', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-20. Bio: 「🔞サークルしまじや」. Own X: 「しまじ🐰C109 3日目セ25a「しまじや」」',
    links=['https://x.com/simaji02', 'https://x.com/simaji02'], conf='confirmed', src=['https://x.com/simaji02'])

# ---- More circles from their own X display names, 2026-12-22 ----
# Each circle puts its Day 3 space in its own X display name (read on 2026-12-22);
# bios via api.fxtwitter.com (v2) or api.vxtwitter.com. Circle names only where the
# bio states one; otherwise the pen name is used and the notes say so.
CHK = "2026-12-22"
add('circle-sakida', 'circle', '咲田書店', '東ウ39a', nameAlt=None, author='さきだ咲紀', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Bio: 「Sakida Saki\u3000同人サークル「咲田書店」  FANBOX http://sakida.fanbox.cc」. Own X: 「さきだ咲紀🦩3日目東ウ39a」',
    links=['https://x.com/_sakida_'], conf='confirmed', src=['https://x.com/_sakida_'])
add('circle-404-miyu', 'circle', 'みゆみゆ。', '東オ33b', nameAlt=None, author='みゆみゆ。', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「みゆみゆ。🔞 木曜日 東１地区 “オ”ブロック－33b」',
    links=['https://x.com/404_miyu'], conf='confirmed', src=['https://x.com/404_miyu'])
add('circle-jovejun', 'circle', 'じょぶじゅん。JoveJun', '東ス05ab', nameAlt=None, author='じょぶじゅん。JoveJun', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「じょぶじゅん。𝕁𝕠𝕧𝕖𝕁𝕦𝕟＠コミケ3日目”東ス05ab”」',
    links=['https://x.com/JoveJun'], conf='confirmed', src=['https://x.com/JoveJun'])
add('circle-nicoby0609', 'circle', 'にこびぃ', '東D37a', nameAlt=None, author='にこびぃ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Also on Day 1: 南a41ab. Own X: 「にこびぃ＿火曜_南1ホールａ-41ab ＆ 木曜_東7ホール Ｄ-37a&単行本4th」',
    links=['https://x.com/nicoby0609'], conf='confirmed', src=['https://x.com/nicoby0609'])
add('circle-katzeonl', 'circle', 'かっつぇ', '東ナ19a', nameAlt=None, author='かっつぇ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「かっつぇ👹C109⋮31日東2⋮ナ19a」',
    links=['https://x.com/_katzeONl'], conf='confirmed', src=['https://x.com/_katzeONl'])
add('circle-sukebe-aosuke', 'circle', '日向あお助', '東キ21a', nameAlt=None, author='日向あお助', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「日向あお助🔞3日目東1 キ21a」',
    links=['https://x.com/sukebe_aosuke'], conf='confirmed', src=['https://x.com/sukebe_aosuke'])
add('circle-nr-doujin', 'circle', 'NRノワール', '東G07a', nameAlt=None, author='NRノワール', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「𝗡𝗥ノワール C109木曜日 東Ｇ07a」',
    links=['https://x.com/NR_doujin'], conf='confirmed', src=['https://x.com/NR_doujin'])
add('circle-flieger39207963', 'circle', 'ぬすぼいげる', '東カ32', nameAlt=None, author='ぬすぼいげる', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Space letter (a/b) not given. Own X: 「🐶ぬすぼいげる(C109/3日目/カ32(東1)」',
    links=['https://x.com/Flieger39207963'], conf='confirmed', src=['https://x.com/Flieger39207963'])
add('circle-koza900', 'circle', 'コザ', '東ウ34a', nameAlt=None, author='コザ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Also on Day 1: 東タ16a. Own X: 「コザ@１日目東タ16a＋3日目東ウ34a」',
    links=['https://x.com/koza900'], conf='confirmed', src=['https://x.com/koza900'])
add('circle-yojiroujp', 'circle', 'おぽこむ', '東ナ27b', nameAlt=None, author='おぽこむ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「おぽこむ🐯Ｃ109(木)東2“ナ”27b」',
    links=['https://x.com/yojiroujp'], conf='confirmed', src=['https://x.com/yojiroujp'])
add('circle-toku-dosukebe', 'circle', 'とく', '東シ60a', nameAlt=None, author='とく', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「とく@３日目-東1シ60a」',
    links=['https://x.com/toku_dosukebe'], conf='confirmed', src=['https://x.com/toku_dosukebe'])
add('circle-sq-kyomu', 'circle', 'しるばれ', '東H01b', nameAlt=None, author='しるばれ', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Also on Day 1: 東タ45b. Own X: 「しるばれ🎨🔞C109東2タ45b(火)/東7H01b(木)」',
    links=['https://x.com/sq_kyomu'], conf='confirmed', src=['https://x.com/sq_kyomu'])
add('circle-dangan8083', 'circle', 'バレット', '東G26b', nameAlt=None, author='バレット', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「バレット@3日目東 G-26b」',
    links=['https://x.com/dangan8083'], conf='confirmed', src=['https://x.com/dangan8083'])
add('circle-wakutachisaki', 'circle', '枠田ちさき', '東エ60a', nameAlt=None, author='枠田ちさき', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「枠田ちさき🔞12/25初単行本出ます！【3日目東1エ-60a】」',
    links=['https://x.com/WakutaChisaki'], conf='confirmed', src=['https://x.com/WakutaChisaki'])
add('circle-218kalavinka', 'circle', 'にーや', '東E48ab', nameAlt=None, author='にーや', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「にーや（218）｜31日東7E-48ab」',
    links=['https://x.com/218kalavinka'], conf='confirmed', src=['https://x.com/218kalavinka'])
add('circle-ichinoseland2', 'circle', '一ノ瀬ランド', '東ス46ab', nameAlt=None, author='一ノ瀬ランド', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「一ノ瀬ランド🔞3日目 東ス46ab」',
    links=['https://x.com/ichinoseland2'], conf='confirmed', src=['https://x.com/ichinoseland2'])
add('circle-mine-gessyu', 'circle', 'mine', '東H48a', nameAlt=None, author='mine', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「mine@3日目H48a」',
    links=['https://x.com/mine_gessyu'], conf='confirmed', src=['https://x.com/mine_gessyu'])
add('circle-mega-muska', 'circle', 'メツブシ', '東サ37a', nameAlt=None, author='メツブシ', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「メツブシ🐏3日目東1サ37a」',
    links=['https://x.com/mega_muska'], conf='confirmed', src=['https://x.com/mega_muska'])
add('circle-hirariconb', 'circle', 'ひらひら', '東ウ36b', nameAlt=None, author='ひらり', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Own X: 「ひらり@C109三日目東ウ36b」',
    links=['https://x.com/hirariconb'], conf='confirmed', src=['https://x.com/hirariconb'])
add('circle-osunudesu', 'circle', 'おすぬ', '東ナ10b', nameAlt=None, author='おすぬ', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「おすぬ🔞C109_３日目東２_ナ10b」',
    links=['https://x.com/Osunudesu'], conf='confirmed', src=['https://x.com/Osunudesu'])
add('circle-hgchagawa', 'circle', 'HG茶川', '東カ53a', nameAlt=None, author='HG茶川', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「HG茶川：3日目 東1 カ-53a HGH」',
    links=['https://x.com/hgchagawa'], conf='confirmed', src=['https://x.com/hgchagawa'])
add('circle-patrietta', 'circle', '左藤空気', '東ア50ab', nameAlt=None, author='左藤空気', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Wall (ア block). Circle name unknown; pen name used. Own X: 「左藤空気＠三日目東ア50ab」',
    links=['https://x.com/patrietta'], conf='confirmed', src=['https://x.com/patrietta'])
add('circle-mitarashikousei', 'circle', 'みたらし侯成', '西あ37ab', nameAlt=None, author='みたらし侯成', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「みたらし侯成＠3日目(木)西あ-37ab」',
    links=['https://x.com/mitarashikousei'], conf='confirmed', src=['https://x.com/mitarashikousei'])
add('circle-creamiyabi-0303', 'circle', '成瀬みやび', '西て06ab', nameAlt=None, author='成瀬みやび', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「成瀬みやび💜 C109 12/31 西1【て06ab】」',
    links=['https://x.com/creamiyabi_0303'], conf='confirmed', src=['https://x.com/creamiyabi_0303'])
add('circle-sirokuma-shake', 'circle', '白クマシェイク', '西め70ab', nameAlt=None, author='白クマシェイク', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Also on Day 1: 西の27ab. Own X: 「白クマシェイク🐻\u200d❄️C109 1日目西1の27ab / 3日目西1め70ab」',
    links=['https://x.com/sirokuma_shake'], conf='confirmed', src=['https://x.com/sirokuma_shake'])
add('circle-ijnw', 'circle', 'ももみゃ', '東サ12a', nameAlt=None, author='ももみゃ', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「ももみゃ🍑🔞@木曜日東1サ12a」',
    links=['https://x.com/_ijnw'], conf='confirmed', src=['https://x.com/_ijnw'])
add('circle-tamagonoumami', 'circle', 'にえたまご', '東テ53a', nameAlt=None, author='にえたまご', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Bio: 「🔞主に長身女性優位漫画を描いています。18以下フォロー❌️ 【連絡✉️・実績・電子書籍リンク】https://lit.link/nietamago  【FANBOX】https://nietamago.fanbox.cc/」. Own X: 「にえたまご🥚3日目 東2 テ-53a」',
    links=['https://x.com/tamagonoumami'], conf='confirmed', src=['https://x.com/tamagonoumami'])
add('circle-norino-512', 'circle', '&norino', '東サ26ab', nameAlt=None, author='norino', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Own X: 「norino@㊗️C109 3日目 東1“サ”26ab」',
    links=['https://x.com/norino_512'], conf='confirmed', src=['https://x.com/norino_512'])
add('circle-hokuwasu', 'circle', 'siu', '東カ55b', nameAlt=None, author='siu', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「siu@冬コミ3日目 東1カ55b」',
    links=['https://x.com/hokuwasu'], conf='confirmed', src=['https://x.com/hokuwasu'])
add('circle-sakemilin', 'circle', 'さかいワカ', '東カ20a', nameAlt=None, author='さかいワカ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「さかいワカ＠C109木曜東カ20a」',
    links=['https://x.com/sakemilin'], conf='confirmed', src=['https://x.com/sakemilin'])
add('circle-kisa-kishowto', 'circle', 'KI紗', '東U17b', nameAlt=None, author='KI紗', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「KI紗🕊️C109三日目東7U-17b」',
    links=['https://x.com/KIsa_kishowto'], conf='confirmed', src=['https://x.com/KIsa_kishowto'])
add('circle-jahmakoto', 'circle', 'Jekyll', '東ト33b', nameAlt=None, author='MAKOTO', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Own X: 「MAKOTO／C109 3日目東ト33b」',
    links=['https://x.com/JahMakoto'], conf='confirmed', src=['https://x.com/JahMakoto'])
add('circle-pasdar-mt02', 'circle', 'pasdar', '東ア13b', nameAlt=None, author='pasdar', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Wall (ア block). Circle name unknown; pen name used. Own X: 「pasdar【ぱすだー】C109_3日目_東ア13b」',
    links=['https://x.com/pasdar_mt02'], conf='confirmed', src=['https://x.com/pasdar_mt02'])
add('circle-chochomi00', 'circle', 'クラゲナムル', '東エ06b', nameAlt=None, author='チョチョミ', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Bio: 「💌 ballpa.cohi@gmail.com サークル「クラゲナムル」 ◆FANZA:https://x.gd/Im9Pe ◆MELON:https://x.gd/fxqs4」. Own X: 「ﾁｮﾁｮﾐ🔞C1093日目東１エ06b」',
    links=['https://x.com/chochomi00'], conf='confirmed', src=['https://x.com/chochomi00'])
add('circle-tamadaheijun', 'circle', 'HEIJUN', '東エ44b', nameAlt=None, author='HEIJUN', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「HEIJUN@C109木曜日 東１-エ44b」',
    links=['https://x.com/tamadaheijun'], conf='confirmed', src=['https://x.com/tamadaheijun'])
add('circle-7thslv', 'circle', '浅妃', '東ヌ01b', nameAlt=None, author='浅妃', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「浅妃🌸冬ｺﾐ3日目【ヌ01b】」',
    links=['https://x.com/7thslv'], conf='confirmed', src=['https://x.com/7thslv'])
add('circle-coupe50ch', 'circle', '割れ目', '東C47a', nameAlt=None, author='こっぺ', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Bio: 「🔞漫画家  サークル割れ目  5th単行本 「交錯症候群」  komiflo（https://x.gd/AjTev）  マシュマロ（https://x.gd/ha3xi）  V7stone 7144 こっぺは帰ってくる」. Own X: 「こっぺ🦆3日目東7Ｃ47a」',
    links=['https://x.com/coupe50ch'], conf='confirmed', src=['https://x.com/coupe50ch'])
add('circle-yusaberry', 'circle', 'abgrund', '東ス07b', nameAlt=None, author='さいかわゆさ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Own X: 「さいかわゆさ3日目ス07b」',
    links=['https://x.com/yusaberry'], conf='confirmed', src=['https://x.com/yusaberry'])
add('circle-amidosansyoku', 'circle', '三色網戸。', '東ウ01ab', nameAlt=None, author='三色網戸。', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「三色網戸。3日目東ウ01ab」',
    links=['https://x.com/amidosansyoku'], conf='confirmed', src=['https://x.com/amidosansyoku'])
add('circle-gomieros', 'circle', 'えっちな肉棒大回転祭', '東テ08b', nameAlt=None, author='えっちな肉棒大回転祭', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「えっちな肉棒大回転祭＠3日目東２ テ08b」',
    links=['https://x.com/gomieros'], conf='confirmed', src=['https://x.com/gomieros'])
add('circle-ep-yoshiki', 'circle', '拡張パーツ', '東シ32a', nameAlt=None, author='遠藤良危', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Own X: 「遠藤良危@3日目\u3000東1シ32a」',
    links=['https://x.com/EP_YOSHIKI'], conf='confirmed', src=['https://x.com/EP_YOSHIKI'])
add('circle-huzeu1', 'circle', '不嬢女子', '東E36b', nameAlt=None, author='不嬢女子', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「不嬢女子🔞3日目(木)東E36b」',
    links=['https://x.com/huzeu1'], conf='confirmed', src=['https://x.com/huzeu1'])
add('circle-ks-ks-k', 'circle', '汁まみれ定食', '東ツ40b', nameAlt=None, author='汁助', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Bio: 「成人向け注意⚠ オリジナル漫画2作目販売中 (各種告知ポストはハイライトからご確認ください) サークル：汁まみれ定食 各種リンク先： https://lit.link/ks_ks_ 避難 兼 趣味垢→@kkss_ksks」. Own X: 「汁助@C109 3日目 東2ツ40b」',
    links=['https://x.com/ks_ks_k_'], conf='confirmed', src=['https://x.com/ks_ks_k_'])
add('circle-namakomoon', 'circle', '黒なまこ', '西な07ab', nameAlt=None, author='黒なまこ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「黒なまこ🔸C109(木)西1な07ab」',
    links=['https://x.com/NamakoMoon'], conf='confirmed', src=['https://x.com/NamakoMoon'])
add('circle-hamachi-sakai', 'circle', '堺はまち', '東シ37b', nameAlt=None, author='堺はまち', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「🍣堺はまち🍣31日・東ホール1・シ-3７b・琥珀亭」',
    links=['https://x.com/hamachi_sakai'], conf='confirmed', src=['https://x.com/hamachi_sakai'])
add('circle-akipeko', 'circle', 'あきぺこ', '西め68ab', nameAlt=None, author='あきぺこ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「あきぺこ🐢C109 3日目西1め68ab」',
    links=['https://x.com/akipeko'], conf='confirmed', src=['https://x.com/akipeko'])
add('circle-sumiya103', 'circle', 'スミヤ', '東エ01b', nameAlt=None, author='スミヤ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「スミヤ✒︎3日目東1【エ01b】」',
    links=['https://x.com/sumiya103'], conf='confirmed', src=['https://x.com/sumiya103'])
add('circle-yahiropoti', 'circle', 'ぽぽちち', '東V01ab', nameAlt=None, author='八尋ぽち', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Bio: 「🔞 快楽天などで漫画描いてます サークル【ぽぽちち】で同人活動中 ベスト版『まん♡ぱい〜特濃スケベスト〜』発売中 最新刊『すすすすんどめ』発売中」. Own X: 「八尋ぽち★3日目東7 V01ab」',
    links=['https://x.com/yahiropoti'], conf='confirmed', src=['https://x.com/yahiropoti'])
add('circle-eight110', 'circle', '伊藤エイト', '東カ30b', nameAlt=None, author='伊藤エイト', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「伊藤エイト@C109 3日目(木)東カ-30b」',
    links=['https://x.com/eight110'], conf='confirmed', src=['https://x.com/eight110'])
add('circle-taketatetakeya', 'circle', '竹掛竹や', '西ち01a', nameAlt=None, author='竹掛竹や', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「竹掛竹や＠3日目(木) 西２ち01a」',
    links=['https://x.com/taketatetakeya'], conf='confirmed', src=['https://x.com/taketatetakeya'])
add('circle-nectar-2', 'circle', 'ふじ家', '東ト07a', nameAlt=None, author='ねくたー', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Own X: 「ねくたー@C109 3日目 東2 ト-07a」',
    links=['https://x.com/nectar_2'], conf='confirmed', src=['https://x.com/nectar_2'])
add('circle-sasizume-s', 'circle', '差詰そうたろう', '東ツ07a', nameAlt=None, author='差詰そうたろう', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「差詰そうたろうR-18_3日目(木)東2ツ07a」',
    links=['https://x.com/sasizume_S'], conf='confirmed', src=['https://x.com/sasizume_S'])
add('circle-nyankokaitou', 'circle', '解凍にゃんこ', '東ナ22b', nameAlt=None, author='解凍にゃんこ', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「解凍にゃんこ🔞c109 3日目 東2「ナ22b」」',
    links=['https://x.com/nyankokaitou'], conf='confirmed', src=['https://x.com/nyankokaitou'])
add('circle-neonurara', 'circle', '星憑ネオン。', '東S38b', nameAlt=None, author='星憑ネオン。', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「星憑ネオン。31日(木)東7S38b」',
    links=['https://x.com/neonurara'], conf='confirmed', src=['https://x.com/neonurara'])
add('circle-toin-oekaki', 'circle', 'といん', '東キ52ab', nameAlt=None, author='といん', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「といん🔞c109三日目東キ52ab」',
    links=['https://x.com/toin_oekaki'], conf='confirmed', src=['https://x.com/toin_oekaki'])
add('circle-muronagachashu', 'circle', '室永叉焼', '東キ13a', nameAlt=None, author='室永叉焼', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「室永叉焼＠冬コミ 3日目 東１ キ13a」',
    links=['https://x.com/muronagachashu'], conf='confirmed', src=['https://x.com/muronagachashu'])
add('circle-akitahika44', 'circle', '晃田ヒカ', '東A20ab', nameAlt=None, author='晃田ヒカ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Wall (A block). Circle name unknown; pen name used. Own X: 「晃田ヒカ@3日目 東A-20ab」',
    links=['https://x.com/akitahika44'], conf='confirmed', src=['https://x.com/akitahika44'])
add('circle-nn7amu', 'circle', '七瀬あむ', '西む04b', nameAlt=None, author='七瀬あむ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「七瀬あむ🍤おしつく連載中💙C109 12/31 【西1む-04b】」',
    links=['https://x.com/nn7amu'], conf='confirmed', src=['https://x.com/nn7amu'])
add('circle-mro-ol', 'circle', 'MURO', '東エ37b', nameAlt=None, author='MURO', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「MURO🤍12/31 東エ37b」',
    links=['https://x.com/mro_ol'], conf='confirmed', src=['https://x.com/mro_ol'])
add('circle-nanokah2', 'circle', 'なのかH', '東エ46b', nameAlt=None, author='なのかH', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「なのかH@3日目(木)東1エ46b\u3000のんでりなのか君」',
    links=['https://x.com/nanokah2'], conf='confirmed', src=['https://x.com/nanokah2'])
add('circle-oosawarasadao', 'circle', 'さだお', '東ア56ab', nameAlt=None, author='さだお', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Wall (ア block). Circle name unknown; pen name used. Own X: 「さだお\u3000三日目 東地区 “ア”56ab (東２ホール)」',
    links=['https://x.com/oosawarasadao'], conf='confirmed', src=['https://x.com/oosawarasadao'])
add('circle-miyamotomuga', 'circle', '宮本ムガ', '東シ55a', nameAlt=None, author='宮本ムガ', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「宮本ムガ🔞 @C109 3日目東1シ55a」',
    links=['https://x.com/MiyamotoMuga'], conf='confirmed', src=['https://x.com/MiyamotoMuga'])
add('circle-bouzu220', 'circle', 'しっとりボウズ', '東テ22b', nameAlt=None, author='しっとりボウズ', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「しっとりボウズ🔞C109 3日目東テ22b」',
    links=['https://x.com/bouzu220'], conf='confirmed', src=['https://x.com/bouzu220'])
add('circle-typentypen', 'circle', '天音るり', '東ウ55b', nameAlt=None, author='天音るり', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「天音るり✦C109木曜【東ウ55b】」',
    links=['https://x.com/typentypen'], conf='confirmed', src=['https://x.com/typentypen'])
add('circle-antyobi0720', 'circle', 'けーしむ', '東ク18b', nameAlt=None, author='けーしむ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「けーしむ /C109 3日目 東1 “ク” -18b / FANZA新作配信中」',
    links=['https://x.com/antyobi0720'], conf='confirmed', src=['https://x.com/antyobi0720'])
add('circle-agachixxxxx', 'circle', '無限からあげ', '東チ16a', nameAlt=None, author='あがち', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Also on Day 1: 東ク50b. Own X: 「あがち C109(火) 東-ク50b\u3000（木）東2チ-16a」',
    links=['https://x.com/agachixxxxx'], conf='confirmed', src=['https://x.com/agachixxxxx'])
add('circle-himuron', 'circle', '氷室しゅんすけ', '東ウ39b', nameAlt=None, author='氷室しゅんすけ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「氷室しゅんすけ❄️3日目東ウ-39b」',
    links=['https://x.com/himuron'], conf='confirmed', src=['https://x.com/himuron'])
add('circle-flanvia', 'circle', 'flanvia', '東ア42b', nameAlt=None, author='flanvia', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Wall (ア block). Circle name unknown; pen name used. Own X: 「flanviaC109木曜東ア42b」',
    links=['https://x.com/flanvia'], conf='confirmed', src=['https://x.com/flanvia'])
add('circle-inushins', 'circle', '犬江しんすけ', '東ス18a', nameAlt=None, author='犬江しんすけ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「犬江しんすけ＠三日目\u3000東“ス”18a」',
    links=['https://x.com/inushins'], conf='confirmed', src=['https://x.com/inushins'])
add('circle-chinetsu15', 'circle', 'ちねつ', '東カ38ab', nameAlt=None, author='ちねつ', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「ちねつ🔞C109-3日目(木) 東カ38ab」',
    links=['https://x.com/chinetsu15'], conf='confirmed', src=['https://x.com/chinetsu15'])
add('circle-norinko', 'circle', 'のりんこ', '東テ30ab', nameAlt=None, author='のりんこ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「のりんこ🍑C109 ３日目東２テ30ab」',
    links=['https://x.com/_norinko'], conf='confirmed', src=['https://x.com/_norinko'])
add('circle-huwahuwa-raidou', 'circle', 'ふわふわらいどう', '東J13a', nameAlt=None, author='ふわふわらいどう', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Bio: 「漫画、音声作品などを作っています。🔞です pixiv\u3000http://pixiv.net/users/44701148 ご依頼などは下記かDMでお願いします e-mail:grandkick0050☆http://gmail.com」. Own X: 「ふわふわらいどう＠C109三日目東７"J"13a」',
    links=['https://x.com/huwahuwa_raidou'], conf='confirmed', src=['https://x.com/huwahuwa_raidou'])
add('circle-natuiori', 'circle', '夏庵', '東カ52a', nameAlt=None, author='夏庵', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「夏庵＠C109木曜日東１『カ』ー52ａ」',
    links=['https://x.com/natuiori'], conf='confirmed', src=['https://x.com/natuiori'])
add('circle-susu-nagi', 'circle', '煤雲なぎ', '東ク13b', nameAlt=None, author='煤雲なぎ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「煤雲なぎ＠C109木曜東1ク13b」',
    links=['https://x.com/susu_nagi'], conf='confirmed', src=['https://x.com/susu_nagi'])
add('circle-kurogane9689', 'circle', '黒金さつき', '東シ48a', nameAlt=None, author='黒金さつき', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「黒金さつきC109三日目 東１ シ48a」',
    links=['https://x.com/kurogane9689'], conf='confirmed', src=['https://x.com/kurogane9689'])
add('circle-neko1234567', 'circle', '黒白音子', '東D07b', nameAlt=None, author='黒白音子', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「黒白音子🐈️冬コミ三日目東7D07b」',
    links=['https://x.com/neko1234567'], conf='confirmed', src=['https://x.com/neko1234567'])
add('circle-eruuman', 'circle', 'えるう', '東オ06a', nameAlt=None, author='えるう', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「えるう🔞3日目 東オ-06a」',
    links=['https://x.com/eruuman'], conf='confirmed', src=['https://x.com/eruuman'])
add('circle-suzu-kiri-n', 'circle', '鈴木倫', '東ト38a', nameAlt=None, author='鈴木倫', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「鈴木倫C109委託三日目東2ト38a」',
    links=['https://x.com/suzu_kiri_n'], conf='confirmed', src=['https://x.com/suzu_kiri_n'])
add('circle-tmzr-ovo', 'circle', 'トモゼロ', '東ス19ab', nameAlt=None, author='トモゼロ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「トモゼロ🌱C109木3日東2ス19ab」',
    links=['https://x.com/tmzr_ovo_'], conf='confirmed', src=['https://x.com/tmzr_ovo_'])
add('circle-enjigen', 'circle', '源', '東サ25ab', nameAlt=None, author='源', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Bio: 「ゲーム＆プロ野球＆アイドルが好き💪🔞漫画描いてます✨g.kyao.wan3369@gmail.com AI学習、無断転載厳禁 ※個人様からの✉️は返信を控えています」. Own X: 「源🦎3日目東1【サ25ab 】」',
    links=['https://x.com/enjiGEN'], conf='confirmed', src=['https://x.com/enjiGEN'])
add('circle-chirong559', 'circle', 'MCR', '東テ14b', nameAlt=None, author='MCR', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「MCR💗3日目東2テ14b」',
    links=['https://x.com/chirong559'], conf='confirmed', src=['https://x.com/chirong559'])
add('circle-noripachidead', 'circle', 'のりパチ', '東ウ05b', nameAlt=None, author='のりパチ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「のりパチ＠コミケ３１日東１ ウ05b」',
    links=['https://x.com/noripachidead'], conf='confirmed', src=['https://x.com/noripachidead'])
add('circle-eightman', 'circle', 'ハチミン', '東ア43a', nameAlt=None, author='えいとまん', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Wall (ア block). Bio: 「成人向け漫画家 同人サークルハチミン\u3000AI学習禁止\u3000現在イラストのお仕事のみお受けできます ■FANTIA→https://fantia.jp/fanclubs/7042 ■BOOTH→https://eightman.booth.pm/」. Own X: 「えいとまん@3日目東 ア－43a」',
    links=['https://x.com/eightman_'], conf='confirmed', src=['https://x.com/eightman_'])
add('circle-kuutamo19', 'circle', 'クウタモ', '東シ59b', nameAlt=None, author='クウタモ', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「クウタモ/KUUTAMO🌙🔞@C109(木)東シ－59b」',
    links=['https://x.com/KUUTAMO19'], conf='confirmed', src=['https://x.com/KUUTAMO19'])
add('circle-studiokwsk', 'circle', 'Kawasaki', '東ス26ab', nameAlt=None, author='Kawasaki', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「Kawasaki🔞3日目東2ス26ab」',
    links=['https://x.com/Studiokwsk'], conf='confirmed', src=['https://x.com/Studiokwsk'])
add('circle-salt-coffee-art', 'circle', 'しおカフェ', '東ナ16ab', nameAlt=None, author='しおこひー', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Own X: 「🔞しおこひー【コミケ109 3日目東2ナ－16ab 】」',
    links=['https://x.com/salt_coffee_art'], conf='confirmed', src=['https://x.com/salt_coffee_art'])
add('circle-kei8987', 'circle', '黒羽けい', '東オ37a', nameAlt=None, author='黒羽けい', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「黒羽けい@C109 3日目 東1 オ－37a」',
    links=['https://x.com/kei8987'], conf='confirmed', src=['https://x.com/kei8987'])
add('circle-kon-morishima', 'circle', '森島コン', '東ト31ab', nameAlt=None, author='森島コン', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「森島コン@3日目東ト-31ab」',
    links=['https://x.com/kon_morishima'], conf='confirmed', src=['https://x.com/kon_morishima'])
add('circle-yumemi-teer2', 'circle', '夢見てぇる', '東ナ23a', nameAlt=None, author='夢見てぇる', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「🔞夢見てぇる/c109木曜東2-ナ23a」',
    links=['https://x.com/yumemi_teer2'], conf='confirmed', src=['https://x.com/yumemi_teer2'])
add('circle-kuroabam', 'circle', '黒葉だむ', '西ち02a', nameAlt=None, author='黒葉だむ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「黒葉だむ12/31（木）コミケC109西ちー02a」',
    links=['https://x.com/kuroabam'], conf='confirmed', src=['https://x.com/kuroabam'])
add('circle-kosuke-haruhito', 'circle', '虎助遥人', '東ウ03ab', nameAlt=None, author='虎助遥人', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「虎助遥人@３日目東1ウ03ab」',
    links=['https://x.com/kosuke_haruhito'], conf='confirmed', src=['https://x.com/kosuke_haruhito'])
add('circle-napo-dojin-9233', 'circle', '激辛ナポリタン党', '東シ32b', nameAlt=None, author='ナポリタン', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Own X: 「ナポリタン🔞C109 3日目\u3000東1シ32b」',
    links=['https://x.com/napo_dojin_9233'], conf='confirmed', src=['https://x.com/napo_dojin_9233'])
add('circle-hagi-waka', 'circle', 'やはりバカ彦', '東I42a', nameAlt=None, author='やはりバカ彦', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Also on Day 1: 東ソ37a. Own X: 「やはりバカ彦🔞C109 (火) 東ソ-37a / (木) 東I-42a」',
    links=['https://x.com/hagi_waka'], conf='confirmed', src=['https://x.com/hagi_waka'])
add('circle-wantan-meo', 'circle', '雲呑めお', '東ス30ab', nameAlt=None, author='雲呑めお', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「雲呑めお🍥3日目東2【ス30ab】」',
    links=['https://x.com/wantan_meo'], conf='confirmed', src=['https://x.com/wantan_meo'])
add('circle-ruzi0005', 'circle', 'あ~る氏', '東サ27a', nameAlt=None, author='あ~る氏', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「あ～る氏 @C109 3日目(木)東1 サ27a」',
    links=['https://x.com/Ruzi0005'], conf='confirmed', src=['https://x.com/Ruzi0005'])
add('circle-piratescat01', 'circle', 'パイレーツキャット', '東ス28ab', nameAlt=None, author='パイレーツキャット', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「パイレーツキャット●C109木曜-東ス28ab(東2)」',
    links=['https://x.com/piratescat01'], conf='confirmed', src=['https://x.com/piratescat01'])
add('circle-otaso', 'circle', 'おさとう', '東ニ28a', nameAlt=None, author='おさとう', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「おさとう👩\u200d❤️\u200d💋\u200d👨C109三日目東2ニ28a」',
    links=['https://x.com/otaso_'], conf='confirmed', src=['https://x.com/otaso_'])
add('circle-takashima-0721', 'circle', '田貸魔', '東ト56a', nameAlt=None, author='田貸魔', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「田貸魔@新作発売＆予告中\u3000冬コミ3日目東2ト56a」',
    links=['https://x.com/takashima_0721'], conf='confirmed', src=['https://x.com/takashima_0721'])
add('circle-onedoo', 'circle', 'Onedoo', '東ス45b', nameAlt=None, author='Onedoo', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「Onedoo🔞C109 (3日目(木))東2ス45b」',
    links=['https://x.com/_ONEDOO'], conf='confirmed', src=['https://x.com/_ONEDOO'])
add('circle-namakura-noelle', 'circle', '生倉のゑる', '西の39b', nameAlt=None, author='生倉のゑる', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「生倉のゑる💧C109 3日目 西1"の39b"」',
    links=['https://x.com/Namakura_noelle'], conf='confirmed', src=['https://x.com/Namakura_noelle'])
add('circle-migi-haji', 'circle', '右端', '東ウ51ab', nameAlt=None, author='右端', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「右端🔞3日目東ウ51ab」',
    links=['https://x.com/migi_haji'], conf='confirmed', src=['https://x.com/migi_haji'])
add('circle-jonsunk', 'circle', 'jonsun', '西め73b', nameAlt=None, author='jonsun', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「jonsun@三日目西め73b」',
    links=['https://x.com/jonsunk'], conf='confirmed', src=['https://x.com/jonsunk'])
add('circle-memememenome', 'circle', 'ガー', '東キ49a', nameAlt=None, author='ガー', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「ガー_冬コミ3日目キ49a」',
    links=['https://x.com/memememenome'], conf='confirmed', src=['https://x.com/memememenome'])
add('circle-yzh-mogumogu', 'circle', 'ユズハ', '東ス08b', nameAlt=None, author='ユズハ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「ユズハ@3日目東ス08b」',
    links=['https://x.com/yzh_mogumogu'], conf='confirmed', src=['https://x.com/yzh_mogumogu'])
add('circle-gagarinblue', 'circle', 'ガガーリン吉', '東シ45ab', nameAlt=None, author='ガガーリン吉', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「ガガーリン吉＠C109 3日目東シ45ab」',
    links=['https://x.com/gagarinblue'], conf='confirmed', src=['https://x.com/gagarinblue'])
add('circle-haruhisky1', 'circle', 'はるきち haruhisky', '東B24ab', nameAlt=None, author='はるきち haruhisky', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「はるきち haruhisky 三日目東7Ｂ24ab」',
    links=['https://x.com/haruhisky1'], conf='confirmed', src=['https://x.com/haruhisky1'])
add('circle-magchomp8', 'circle', 'magako', '西あ50ab', nameAlt=None, author='magako', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「magako✴︎ 3日目西2あ50ab」',
    links=['https://x.com/magchomp8'], conf='confirmed', src=['https://x.com/magchomp8'])
add('circle-akisuke06080608', 'circle', 'あきすこ', '東キ60a', nameAlt=None, author='あきすこ', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「あきすこ🔞３日目東1キ60a」',
    links=['https://x.com/akisuke06080608'], conf='confirmed', src=['https://x.com/akisuke06080608'])
add('circle-circle-nananana', 'circle', 'なんなる', '東キ12b', nameAlt=None, author='なんなる', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「なんなる@3日目東キ-12b」',
    links=['https://x.com/circle_nananana'], conf='confirmed', src=['https://x.com/circle_nananana'])
add('circle-yukikagerou', 'circle', '雪陽炎', '東ニ60b', nameAlt=None, author='KANZUME', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Own X: 「KANZUME＠冬コミ木曜 東ニ-60b」',
    links=['https://x.com/yukikagerou'], conf='confirmed', src=['https://x.com/yukikagerou'])
add('circle-bonnie-3404', 'circle', 'ぼに', '東ウ08ab', nameAlt=None, author='ぼに', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「ぼに～@3日目(木)東 ウ-08ab」',
    links=['https://x.com/bonnie_3404'], conf='confirmed', src=['https://x.com/bonnie_3404'])
add('circle-themidnight', 'circle', '真夜中 足穂', '東ク15ab', nameAlt=None, author='真夜中 足穂', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「真夜中 足穂＠C109木曜東1ク15ab」',
    links=['https://x.com/TheMidnight'], conf='confirmed', src=['https://x.com/TheMidnight'])
add('circle-uniunipiano', 'circle', '雲丹ピアノ', '東M02b', nameAlt=None, author='雲丹ピアノ', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「雲丹ピアノ🔞3日目 東7M02b」',
    links=['https://x.com/uniunipiano'], conf='confirmed', src=['https://x.com/uniunipiano'])
add('circle-satoumogumogu', 'circle', 'SG', '東ク55ab', nameAlt=None, author='SG', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「SG@3日目 東1ク-55ab」',
    links=['https://x.com/satoumogumogu'], conf='confirmed', src=['https://x.com/satoumogumogu'])
add('circle-fdghubuotsu', 'circle', 'うぶお', '東カ28b', nameAlt=None, author='うぶお', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Bio: 「🔞絵描き 生まれたてほやほやのうぶおです👶  作品はこちら➡️https://lit.link/ubuo お仕事のご連絡は以下のメールかDMにお願いします。ubuotsu@gmail.com」. Own X: 「うぶお🔞C109 三日目東カ28b」',
    links=['https://x.com/FdghUbuotsu'], conf='confirmed', src=['https://x.com/FdghUbuotsu'])
add('circle-ayameshoubu', 'circle', '菖蒲', '東エ54ab', nameAlt=None, author='菖蒲', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「菖蒲（しょうぶ）🔞3日目東エ-54ab」',
    links=['https://x.com/ayameshoubu'], conf='confirmed', src=['https://x.com/ayameshoubu'])
add('circle-daiji-1031', 'circle', '大慈', '東A35ab', nameAlt=None, author='大慈', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Wall (A block). Circle name unknown; pen name used. Own X: 「大慈\u30003日目 東Ａ35ab」',
    links=['https://x.com/daiji_1031'], conf='confirmed', src=['https://x.com/daiji_1031'])
add('circle-downfallwinter', 'circle', 'うぃんたぁ', '東ニ60a', nameAlt=None, author='うぃんたぁ', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「うぃんたぁ🔞c109三日目東2ニ60-a」',
    links=['https://x.com/downfallwinter'], conf='confirmed', src=['https://x.com/downfallwinter'])
add('circle-purin-eromanga', 'circle', 'バケツプリン', '東カ54a', nameAlt=None, author='バケツプリン', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「バケツプリン🔞@三日目東1カ-54a」',
    links=['https://x.com/purin_eromanga'], conf='confirmed', src=['https://x.com/purin_eromanga'])
add('circle-nante-cotta2', 'circle', 'ミツき', '東サ01a', nameAlt=None, author='ミツき', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「ミツき🔞3日目東サ01a」',
    links=['https://x.com/nante_cotta2'], conf='confirmed', src=['https://x.com/nante_cotta2'])
add('circle-anzu0130', 'circle', 'マルコ', '東ク36b', nameAlt=None, author='マルコ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Also on Day 1: 東A06ab. Own X: 「マルコ＠1日目【Ａ06ab】3日目【ク36b】」',
    links=['https://x.com/anzu0130'], conf='confirmed', src=['https://x.com/anzu0130'])
add('circle-kappa-kptr', 'circle', 'かぱたろー', '西ふ31b', nameAlt=None, author='かぱたろー', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「かぱたろー＠c109 木曜日西１ホール ふ31b」',
    links=['https://x.com/kappa_kptr'], conf='confirmed', src=['https://x.com/kappa_kptr'])
add('circle-ikuchan-kaoru', 'circle', '郁', '東ス03ab', nameAlt=None, author='郁', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「郁(IKU)◯3日目東2ス03ab」',
    links=['https://x.com/ikuchan_kaoru'], conf='confirmed', src=['https://x.com/ikuchan_kaoru'])
add('circle-aramachin', 'circle', 'あられ色', '西さ21a', nameAlt=None, author='あらまち', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Bio: 「同人サークル「あられ色」の人。オリジナルやデレマス絵メインの八神マキノ・一ノ瀬志希P。デニムが好き。」. Own X: 「あらまち@3日目(木)西2-さ21a」',
    links=['https://x.com/Aramachin'], conf='confirmed', src=['https://x.com/Aramachin'])
add('circle-pkenshiq', 'circle', 'はらけんし', '西そ23ab', nameAlt=None, author='はらけんし', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「はらけんし@C109三日目西そ23ab」',
    links=['https://x.com/pkenshiq'], conf='confirmed', src=['https://x.com/pkenshiq'])
add('circle-a-in-k', 'circle', '印カ', '東ウ05a', nameAlt=None, author='印カ', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「🍛印カ🔞木曜日東ウ05a」',
    links=['https://x.com/a_in_k'], conf='confirmed', src=['https://x.com/a_in_k'])
add('circle-ku-re-ha', 'circle', 'クレハ', '西さ27a', nameAlt=None, author='クレハ', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「クレハ_12/31西2さ27a」',
    links=['https://x.com/KU_RE_HA'], conf='confirmed', src=['https://x.com/KU_RE_HA'])
add('circle-daitensi-mikari', 'circle', 'ミカリン', '東カ43b', nameAlt=None, author='ミカリン', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「ミカリン＠3日目東カ43ｂ」',
    links=['https://x.com/daitensi_mikari'], conf='confirmed', src=['https://x.com/daitensi_mikari'])
add('circle-aranobu', 'circle', '武田あらのぶ', '東エ58ab', nameAlt=None, author='武田あらのぶ', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「武田あらのぶ🔞三日目 東地区 “エ”ブロック－58ab」',
    links=['https://x.com/aranobu'], conf='confirmed', src=['https://x.com/aranobu'])
add('circle-power-pengin', 'circle', '発電ペンギン', '東ナ03b', nameAlt=None, author='発電ペンギン', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「🔞発電ペンギン@C109 3日目東2ナ03b」',
    links=['https://x.com/power_pengin'], conf='confirmed', src=['https://x.com/power_pengin'])
add('circle-enji-works', 'circle', 'Enji', '西し13ab', nameAlt=None, author='Enji', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「Enji＠C109/3日目 西2し13ab」',
    links=['https://x.com/enji_works'], conf='confirmed', src=['https://x.com/enji_works'])
add('circle-kinata7', 'circle', 'えりあ7', '東ク20a', nameAlt=None, author='葵奈太', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Bio: 「-きなた-です   サークル【えりあ7】でR18な漫画描いてます！映画と料理が大好きです☆  配信作品や支援サイト、おすすめ作品ブログなどのまとめ⬇⬇ https://lit.link/kinata7」. Own X: 「葵奈太＠C109木曜日東ク-20a」',
    links=['https://x.com/kinata7'], conf='confirmed', src=['https://x.com/kinata7'])
add('circle-wakuradosukebe', 'circle', 'わくらスケベ絵', '東A32a', nameAlt=None, author='わくらスケベ絵', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Wall (A block). Circle name unknown; pen name used. Own X: 「わくらスケベ絵@三日目 東7 A-32a」',
    links=['https://x.com/wakuradosukebe'], conf='confirmed', src=['https://x.com/wakuradosukebe'])
add('circle-kai-tomohiro', 'circle', '智弘カイ', '東ス22ab', nameAlt=None, author='智弘カイ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「智弘カイ＠3日目東ス-22ab」',
    links=['https://x.com/kai_tomohiro'], conf='confirmed', src=['https://x.com/kai_tomohiro'])
add('circle-kvpia1bn5yxs3iw', 'circle', 'とっくうき1号', '東エ52b', nameAlt=None, author='とっくうき1号', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「とっくうき1号🔞 3日目東1 エ-52b」',
    links=['https://x.com/kvpIa1BN5yxs3IW'], conf='confirmed', src=['https://x.com/kvpIa1BN5yxs3IW'])
add('circle-mashumaro-00', 'circle', 'げしゅまろ', '東ウ35b', nameAlt=None, author='げしゅまろ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「げしゅまろ@3日目(木)東1ウ35b」',
    links=['https://x.com/mashumaro_00'], conf='confirmed', src=['https://x.com/mashumaro_00'])
add('circle-2jimusubi', 'circle', '大野かなえ', '東カ39a', nameAlt=None, author='大野かなえ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「大野かなえ◆C109三日目東1”カ”39-a」',
    links=['https://x.com/2jimusubi'], conf='confirmed', src=['https://x.com/2jimusubi'])
add('circle-yumanonnon', 'circle', '倉田むと', '東ソ60ab', nameAlt=None, author='倉田むと', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「倉田むと/武藤久良@木曜日 東2ホール0ソ60ab」',
    links=['https://x.com/yumanonnon'], conf='confirmed', src=['https://x.com/yumanonnon'])
add('circle-railgunky', 'circle', 'ぺんたごん', '西ふ10ab', nameAlt=None, author='ぺんたごん', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「ぺんたごん🍃🌸@C109 3日目ふ-10ab」',
    links=['https://x.com/RailgunKy'], conf='confirmed', src=['https://x.com/RailgunKy'])
add('circle-imomonono', 'circle', '昼寝', '東コ44b', nameAlt=None, author='昼寝', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「昼寝🔞3日目 東1 コ44b」',
    links=['https://x.com/imomonono'], conf='confirmed', src=['https://x.com/imomonono'])
add('circle-iamtaddd', 'circle', 'TADD', '東ナ44b', nameAlt=None, author='TADD', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「TADD@冬コミ3日目東2ナ-44b」',
    links=['https://x.com/iamtaddd'], conf='confirmed', src=['https://x.com/iamtaddd'])
add('circle-udonalium', 'circle', 'うどん。', '西そ27b', nameAlt=None, author='うどん。', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「うどん。🍑 3日目西２そ27b」',
    links=['https://x.com/udonalium'], conf='confirmed', src=['https://x.com/udonalium'])
add('circle-piyopoyo8', 'circle', 'piyopoyo', '東ウ27ab', nameAlt=None, author='piyopoyo', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「piyopoyo@3日目東ウ27ab 東1」',
    links=['https://x.com/piyopoyo8'], conf='confirmed', src=['https://x.com/piyopoyo8'])
add('circle-keisei-yuan', 'circle', '傾世遊庵', '東コ52b', nameAlt=None, author='傾世遊庵', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「傾世遊庵＠C109木曜東1ホール“コ” 52b」',
    links=['https://x.com/keisei_yuan'], conf='confirmed', src=['https://x.com/keisei_yuan'])
add('circle-mishiro-szk', 'circle', 'ミシロドロップス', '東コ58a', nameAlt=None, author='水白しずく', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Own X: 「水白しずく🔞単行本\u3000木曜日東地区 東１ホール コ58a」',
    links=['https://x.com/Mishiro_szk'], conf='confirmed', src=['https://x.com/Mishiro_szk'])
add('circle-i-kitsugi', 'circle', 'きつぎ', '東チ06a', nameAlt=None, author='きつぎ', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「きつぎ🔞3日目-東チ06a」',
    links=['https://x.com/i_kitsugi'], conf='confirmed', src=['https://x.com/i_kitsugi'])
add('circle-gggrande', 'circle', 'ぐらんで', '東ケ25b', nameAlt=None, author='ぐらんで', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「ぐらんで🎨３日目(木)東ケ25b」',
    links=['https://x.com/gggrande'], conf='confirmed', src=['https://x.com/gggrande'])
add('circle-tarobaumu0413', 'circle', 'ラムネ屋', '東シ53b', nameAlt=None, author='たろバウム', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Bio: 「同人作家。音声サークル「ラムネ屋」代表。⇩FANZA http://is.gd/uVbCn9 ⇩DLsite http://is.gd/MMetYx ↓たろバウムYoutube」. Own X: 「たろバウム＠C109 3日目東地区 “シ”ブロック－53b」',
    links=['https://x.com/tarobaumu0413'], conf='confirmed', src=['https://x.com/tarobaumu0413'])
add('circle-2t-pixiv', 'circle', 'ヌルネバーランド', '東ウ36a', nameAlt=None, author='ナビエ遥か2T', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Own X: 「ナビエ遥か2T💦C109 3日目東ウ36a」',
    links=['https://x.com/2T_pixiv'], conf='confirmed', src=['https://x.com/2T_pixiv'])
add('circle-eraraema', 'circle', '雨あられ', '東カ60ab', nameAlt=None, author='雨あられ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「雨あられ☔️C109３日目東カ60ab」',
    links=['https://x.com/eraraema'], conf='confirmed', src=['https://x.com/eraraema'])
add('circle-14kkk3', 'circle', 'やまこんぶ', '東コ45ab', nameAlt=None, author='やまこんぶ', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「やまこんぶ🔞３日目東1コ45ab」',
    links=['https://x.com/14kkk3'], conf='confirmed', src=['https://x.com/14kkk3'])
add('circle-chewinggom', 'circle', 'ゴム', '東キ42a', nameAlt=None, author='ゴム', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「ゴムc109三日目(木曜)東1キ-42a」',
    links=['https://x.com/chewinggom'], conf='confirmed', src=['https://x.com/chewinggom'])
add('circle-usaginagomu', 'circle', 'うさぎなごむ', '東コ48ab', nameAlt=None, author='うさぎなごむ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「うさぎなごむ@C109木曜 東1 コ48ab(三日目)」',
    links=['https://x.com/usaginagomu'], conf='confirmed', src=['https://x.com/usaginagomu'])
add('circle-tlandolt69', 'circle', 'Tランドルト', '東シ30a', nameAlt=None, author='Tランドルト', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「Tランドルト@新作12月22日🍑 東１- シ30a 3日目」',
    links=['https://x.com/Tlandolt69'], conf='confirmed', src=['https://x.com/Tlandolt69'])
add('circle-pochin-taro', 'circle', 'ぽちたろ', '東オ60b', nameAlt=None, author='ぽちたろ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「ぽちたろ/オ60b_12/31」',
    links=['https://x.com/Pochin_taro'], conf='confirmed', src=['https://x.com/Pochin_taro'])
add('circle-bukky-kancolle', 'circle', '季結ふゆき', '西た14ab', nameAlt=None, author='季結ふゆき', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「季結ふゆき☕️C109木曜西た-14ab」',
    links=['https://x.com/bukky_kancolle'], conf='confirmed', src=['https://x.com/bukky_kancolle'])
add('circle-beat-pop', 'circle', '尾崎未来', '東Q22ab', nameAlt=None, author='尾崎未来', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Also on Day 1: 西あ58ab. Own X: 「尾崎未来🔞C109/29日･西2あ-58ab/31日･東7Q-22ab」',
    links=['https://x.com/beat_pop'], conf='confirmed', src=['https://x.com/beat_pop'])
add('circle-kaiman-800', 'circle', '800', '東エ06a', nameAlt=None, author='800', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「🔞800🔞12/31東エ06a」',
    links=['https://x.com/Kaiman_800'], conf='confirmed', src=['https://x.com/Kaiman_800'])
add('circle-dokuro-san', 'circle', '闇に蠢く', '東A32b', nameAlt=None, author='どくろさん', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Wall (A block). Own X: 「どくろさん｜東7_A32b【3日目C109】」',
    links=['https://x.com/dokuro_san'], conf='confirmed', src=['https://x.com/dokuro_san'])
add('circle-a-mezashi', 'circle', '糖質過多ぱると', '東ス15ab', nameAlt=None, author='只野めざし', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Own X: 「只野めざし🔞木曜東２ス15ab」',
    links=['https://x.com/a_mezashi'], conf='confirmed', src=['https://x.com/a_mezashi'])
add('circle-thank-you-pain', 'circle', '京のごはん', '東サ46a', nameAlt=None, author='京のごはん', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「京のごはん🔞3日目サ46a」',
    links=['https://x.com/thank_you_pain_'], conf='confirmed', src=['https://x.com/thank_you_pain_'])
add('circle-miku7zu7', 'circle', '7zu7', '東ス01a', nameAlt=None, author='7zu7', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「7zu7@C109木曜日💀東ス-01a」',
    links=['https://x.com/miku7zu7'], conf='confirmed', src=['https://x.com/miku7zu7'])
add('circle-sensiya-sensya', 'circle', '千氏夜', '西つ11ab', nameAlt=None, author='千氏夜', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「千氏夜☃C109木曜つ11ab」',
    links=['https://x.com/sensiya_sensya'], conf='confirmed', src=['https://x.com/sensiya_sensya'])
add('circle-dishwasher1910', 'circle', 'DISH', '東A01ab', nameAlt=None, author='DISH', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Wall (A block). Circle name unknown; pen name used. Own X: 「DISH🫧 C109 三日目(木)東7-A01ab」',
    links=['https://x.com/Dishwasher1910'], conf='confirmed', src=['https://x.com/Dishwasher1910'])
add('circle-rinaka-moruchi', 'circle', 'モルチ', '東ス38a', nameAlt=None, author='モルチ', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「モルチ🔞新作発売開始‼️3日目ス38a」',
    links=['https://x.com/rinaka_moruchi'], conf='confirmed', src=['https://x.com/rinaka_moruchi'])
add('circle-yuusakura4242', 'circle', '桜湯ハル', '東ス21ab', nameAlt=None, author='桜湯ハル', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「桜湯ハル◇C109木曜ス21ab」',
    links=['https://x.com/yuusakura4242'], conf='confirmed', src=['https://x.com/yuusakura4242'])
add('circle-kuro293939', 'circle', 'クロ', '西し05ab', nameAlt=None, author='クロ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「クロ@木曜日西2ホール し5ab」',
    links=['https://x.com/kuro293939'], conf='confirmed', src=['https://x.com/kuro293939'])
add('circle-nrnoir0419-18', 'circle', 'NRNOIR', '東G07a', nameAlt=None, author='NRNOIR', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「𝗡𝗥NOIR🔞C109木曜日 東Ｇ07a」',
    links=['https://x.com/nrnoir0419_18'], conf='confirmed', src=['https://x.com/nrnoir0419_18'])
add('circle-idure', 'circle', 'いづれ', '東ナ05ab', nameAlt=None, author='いづれ', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「いづれ🔞 【C１０９ 木曜日 東２ ナ-０５ab】」',
    links=['https://x.com/idure_'], conf='confirmed', src=['https://x.com/idure_'])
add('circle-onmo37', 'circle', 'しの', '東ク51ab', nameAlt=None, author='しの', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「しの♡C109♡3日目東1ク51ab」',
    links=['https://x.com/ONMO37'], conf='confirmed', src=['https://x.com/ONMO37'])
add('circle-momokumo', 'circle', '桃雲', '東ス14a', nameAlt=None, author='桃雲', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「桃雲🔞3日目東2【ス14a】」',
    links=['https://x.com/momokumo_'], conf='confirmed', src=['https://x.com/momokumo_'])
add('circle-rikosyegosub', 'circle', 'リコシェット', '東ウ32a', nameAlt=None, author='リコシェット', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「リコシェット３日目「東ウ32a」」',
    links=['https://x.com/RIKOSYEGOSUB'], conf='confirmed', src=['https://x.com/RIKOSYEGOSUB'])
add('circle-turi-sasu', 'circle', 'おでんオーガン', '東ナ28b', nameAlt=None, author='ツリサス', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Bio: 「サークル「おでんオーガン」 http://pixiv.me/turisasu」. Own X: 「ツリサス@三日目東ナ-28b」',
    links=['https://x.com/Turi_sasu'], conf='confirmed', src=['https://x.com/Turi_sasu'])
add('circle-curl-q', 'circle', '最中かーる', '東ウ16ab', nameAlt=None, author='最中かーる', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「最中かーる@3日目(木)東ウ16ab」',
    links=['https://x.com/curl_Q_'], conf='confirmed', src=['https://x.com/curl_Q_'])
add('circle-prsy3', 'circle', 'シニストラ', '東ク08a', nameAlt=None, author='えだ', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Own X: 「えだ＠冬コミ3日目_東１ク08a」',
    links=['https://x.com/prsy3'], conf='confirmed', src=['https://x.com/prsy3'])
add('circle-yue-niconico', 'circle', 'ユエ', '東キ08a', nameAlt=None, author='ユエ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「ユエ🌙＠C109三日目【東1キ08a】」',
    links=['https://x.com/yue_niconico'], conf='confirmed', src=['https://x.com/yue_niconico'])
add('circle-sola-syu', 'circle', 'sola', '西め03ab', nameAlt=None, author='sola', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「sola 3日目 西め-03ab」',
    links=['https://x.com/sola_syu'], conf='confirmed', src=['https://x.com/sola_syu'])
add('circle-tukinowagamo', 'circle', '月ノ輪ガモ', '東ス31b', nameAlt=None, author='月ノ輪ガモ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「月ノ輪ガモ3日目(木)東2ス31b 東2ホール」',
    links=['https://x.com/tukinowagamo'], conf='confirmed', src=['https://x.com/tukinowagamo'])
add('circle-hakudak', 'circle', 'しろみね', '東エ31a', nameAlt=None, author='しろみね', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「しろみね@3日目東1エ31a」',
    links=['https://x.com/HakudaK'], conf='confirmed', src=['https://x.com/HakudaK'])
add('circle-po-ro-ro-ka18', 'circle', 'ポロリッカ', '東シ31a', nameAlt=None, author='ポロリッカ', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「ポロリッカ🔞@C109 3日目(木)東シ31a」',
    links=['https://x.com/po_ro_ro_ka18'], conf='confirmed', src=['https://x.com/po_ro_ro_ka18'])
add('circle-ekakibit', 'circle', 'フィオレ', '東B01ab', nameAlt=None, author='えかきびと', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Own X: 「えかきびと@木曜東B01ab」',
    links=['https://x.com/ekakibit'], conf='confirmed', src=['https://x.com/ekakibit'])
add('circle-ekakiningen', 'circle', '後藤MASAKIの野望', '東コ52a', nameAlt=None, author='後藤MASAKIの野望', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「後藤MASAKIの野望@C109三日目コ52a」',
    links=['https://x.com/ekakiningen'], conf='confirmed', src=['https://x.com/ekakiningen'])
add('circle-pontazth3291', 'circle', '午後の恐竜', '西そ02b', nameAlt=None, author='ぽん汰', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Own X: 「ぽん汰＠C109 12/31 西2そ02b」',
    links=['https://x.com/pontazth3291'], conf='confirmed', src=['https://x.com/pontazth3291'])
add('circle-knhouuuuu', 'circle', 'カノン砲', '東E09b', nameAlt=None, author='カノン砲', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「カノン砲@C109木曜東7 E09b」',
    links=['https://x.com/KNHouuuuu'], conf='confirmed', src=['https://x.com/KNHouuuuu'])
add('circle-nk-s-m383838', 'circle', '絞結ぽち', '東キ51a', nameAlt=None, author='絞結ぽち', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「絞結ぽち🔞 3日目東１キ51a」',
    links=['https://x.com/nk_s_m383838'], conf='confirmed', src=['https://x.com/nk_s_m383838'])
add('circle-tsumetoro', 'circle', 'つめとろ', '東テ23a', nameAlt=None, author='つめとろ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「つめとろ（コミケ三日目東2テ23a）」',
    links=['https://x.com/tsumetoro'], conf='confirmed', src=['https://x.com/tsumetoro'])
add('circle-butachang-zatu', 'circle', 'ぶたちゃんぐ', '東チ07b', nameAlt=None, author='ぶたちゃんぐ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「ぶたちゃんぐ@3日目東2-チ07b」',
    links=['https://x.com/butachang_zatu'], conf='confirmed', src=['https://x.com/butachang_zatu'])
add('circle-nikitan', 'circle', 'niki’scope', '東ウ31ab', nameAlt=None, author='Niki.', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Bio: 「漫画を描いたりしてます。 漫画を描く前は営業職を7年してました。 連載中：『絶対イかせる除霊屋さん』 サークル名 『niki’scope』 お仕事のご依頼はDMまたはmailにて nikitan.tenshi@gmail.com」. Own X: 「Niki．💉3日目(木)東1ウ31ab」',
    links=['https://x.com/__Nikitan'], conf='confirmed', src=['https://x.com/__Nikitan'])
add('circle-onoros-2', 'circle', 'そろのさん家', '東シ13a', nameAlt=None, author='sorono', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Own X: 「sorono＠C109・3日目(木)東シ13a 初単行本発売中」',
    links=['https://x.com/onoros_2'], conf='confirmed', src=['https://x.com/onoros_2'])
add('circle-rage774', 'circle', 'らげ774', '東キ55a', nameAlt=None, author='らげ774', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「らげ774@3日目\u3000東キ55a」',
    links=['https://x.com/rage774'], conf='confirmed', src=['https://x.com/rage774'])
add('circle-kinntarou0917', 'circle', 'kinntarou', '東エ38a', nameAlt=None, author='kinntarou', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「kinntarou＠ｺﾐｹ木曜東1エ‐38a」',
    links=['https://x.com/kinntarou0917'], conf='confirmed', src=['https://x.com/kinntarou0917'])
add('circle-toilccc', 'circle', 'しお水', '東ト54b', nameAlt=None, author='しお水', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「しお水🔞C109_31日【東2_ト54b】」',
    links=['https://x.com/Toilccc'], conf='confirmed', src=['https://x.com/Toilccc'])
add('circle-poron53', 'circle', 'ぽろん', '東ニ37a', nameAlt=None, author='ぽろん', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「ぽろん@3日目東２二37a」',
    links=['https://x.com/poron53'], conf='confirmed', src=['https://x.com/poron53'])
add('circle-kikurage42mq', 'circle', 'でんきくらげ', '東カ51b', nameAlt=None, author='でんきくらげ', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Bio: 「雑多 絵描くよ!! 🔞 サブ:https://x.com/Axolotl_gaki 最近はZZZ多めかも ご連絡はx DMもしくはupa.gaki9@gmail.com宛にお願いします」. Own X: 「でんきくらげ🔞 C109 31日 カ－51b」',
    links=['https://x.com/kikurage42mq'], conf='confirmed', src=['https://x.com/kikurage42mq'])
add('circle-kuroo669', 'circle', '山下クロヲ', '東シ60b', nameAlt=None, author='山下クロヲ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「山下クロヲ:三日目COMIKETシ60b」',
    links=['https://x.com/kuroo669'], conf='confirmed', src=['https://x.com/kuroo669'])
add('circle-gyozababy-0214', 'circle', '笑笑餃子', '東P02b', nameAlt=None, author='笑笑餃子', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「🔞笑笑餃子🥟木曜東P02b」',
    links=['https://x.com/GyozaBaby_0214'], conf='confirmed', src=['https://x.com/GyozaBaby_0214'])
add('circle-katsuragi710ka', 'circle', 'なンとか', '東ト06b', nameAlt=None, author='なンとか', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Also on Day 1: 東O19b. Own X: 「なンとか@C109(火)東Ｏ19b/(木)東ト06b」',
    links=['https://x.com/katsuragi710ka'], conf='confirmed', src=['https://x.com/katsuragi710ka'])
add('circle-haishima-lov', 'circle', '灰島XV', '東ニ58a', nameAlt=None, author='灰島XV', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「灰島XV＠三日目東ニ-58a」',
    links=['https://x.com/haishima_LoV'], conf='confirmed', src=['https://x.com/haishima_LoV'])
add('circle-basyo0320', 'circle', 'ばしょたろう', '東サ01b', nameAlt=None, author='ばしょたろう', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「ばしょたろう@冬コミ木曜日東1ホールサ01b」',
    links=['https://x.com/basyo0320'], conf='confirmed', src=['https://x.com/basyo0320'])
add('circle-tokuda101', 'circle', '徳田しんのすけ', '東R27a', nameAlt=None, author='徳田しんのすけ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「徳田しんのすけ🍉冬コミ3日目東7Ｒ27a」',
    links=['https://x.com/tokuda101'], conf='confirmed', src=['https://x.com/tokuda101'])
add('circle-olive9248', 'circle', '六丁の目', '東ヌ04b', nameAlt=None, author='おりーぶ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Own X: 「おりーぶ🍗c109三日目_東２ヌ04b」',
    links=['https://x.com/Olive9248'], conf='confirmed', src=['https://x.com/Olive9248'])
add('circle-purumetal', 'circle', 'ぷるめたる', '東エ07a', nameAlt=None, author='ぷるめたる', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「ぷるめたる@3日目東エ07a」',
    links=['https://x.com/purumetal'], conf='confirmed', src=['https://x.com/purumetal'])
add('circle-krohudeanna', 'circle', '黒筆ANnA', '東ケ37ab', nameAlt=None, author='黒筆ANnA', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「黒筆ANｎA\u3000＠C109\u3000木曜日 東1 ケ37ab」',
    links=['https://x.com/KrohudeANnA'], conf='confirmed', src=['https://x.com/KrohudeANnA'])
add('circle-lesser-82', 'circle', 'LESSER PANTS', '東オ22b', nameAlt=None, author='LESSER PANTS', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Bio: 「レッサーパンツ→🔞 @1RetsU8 \u3000絵と漫画↓リンクまとめ」. Own X: 「LESSER PANTS@C109/3日目【オ22b】」',
    links=['https://x.com/Lesser_82'], conf='confirmed', src=['https://x.com/Lesser_82'])
add('circle-marrontorisu', 'circle', 'とりにく', '東オ39a', nameAlt=None, author='とりにく', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「とりにく@3日目東1オ39a」',
    links=['https://x.com/marrontorisu'], conf='confirmed', src=['https://x.com/marrontorisu'])
add('circle-onomiren00', 'circle', '小野未練', '東ヌ02b', nameAlt=None, author='小野未練', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「小野未練🔞冬コミ3日目東2ヌ02b」',
    links=['https://x.com/onomiren00'], conf='confirmed', src=['https://x.com/onomiren00'])
add('circle-nehanyori', 'circle', 'こにむ', '東エ19a', nameAlt=None, author='こにむ', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Also on Day 2: 南r26a. Own X: 「こにむ🔞2日目南r26a￤3日目東エ19a」',
    links=['https://x.com/nehanyori'], conf='confirmed', src=['https://x.com/nehanyori'])
add('circle-kitiroku', 'circle', 'キチロク', '東ウ38b', nameAlt=None, author='キチロク', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「キチロク@C109 3日目 ウ-38b」',
    links=['https://x.com/kitiroku'], conf='confirmed', src=['https://x.com/kitiroku'])
add('circle-kaede-momiji-sj', 'circle', 'かえでもみじ', '東コ38b', nameAlt=None, author='しじょっこ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Own X: 「しじょっこ@C109 3日目東1【コ38b】」',
    links=['https://x.com/kaede_momiji_sj'], conf='confirmed', src=['https://x.com/kaede_momiji_sj'])
add('circle-azegami392', 'circle', 'azegami', '東ヌ15a', nameAlt=None, author='azegami', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「azegami🔞C109木曜東2ヌ15a」',
    links=['https://x.com/azegami392'], conf='confirmed', src=['https://x.com/azegami392'])
add('circle-inchore', 'circle', '陰毛チョレギサラダ', '東ク16ab', nameAlt=None, author='陰毛チョレギサラダ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Own X: 「陰毛チョレギサラダ🥗東1ク16ab(木)」',
    links=['https://x.com/inchore__'], conf='confirmed', src=['https://x.com/inchore__'])
add('circle-zekkyon', 'circle', 'ぜっきょ', '東ア58b', nameAlt=None, author='ぜっきょ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Wall (ア block). Circle name unknown; pen name used. Own X: 「ぜっきょ@C109 ３日目（木）東3ア-58b」',
    links=['https://x.com/zekkyon'], conf='confirmed', src=['https://x.com/zekkyon'])
add('circle-tsuyoi-ketsuana', 'circle', '千石ザビ', '東H40a', nameAlt=None, author='千石ザビ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Also on Day 1: 東チ36a. Own X: 「千石ザビ@C109 1日目東2チ36a 3日目東7H40a」',
    links=['https://x.com/Tsuyoi_ketsuana'], conf='confirmed', src=['https://x.com/Tsuyoi_ketsuana'])
add('circle-torifune24', 'circle', 'トリフネ', '東テ28b', nameAlt=None, author='トリフネ', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「トリフネ/Torifune🔞C109木曜-東テ28b」',
    links=['https://x.com/torifune24'], conf='confirmed', src=['https://x.com/torifune24'])
add('circle-haiba-818', 'circle', '灰葉', '東エ15ab', nameAlt=None, author='灰葉', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「灰葉 12/31 C109 東1エ15ab\u3000お品書きは本垢で！」',
    links=['https://x.com/haiba_818'], conf='confirmed', src=['https://x.com/haiba_818'])
add('circle-lealorg', 'circle', 'アレグロ', '東カ31a', nameAlt=None, author='アレグロ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「アレグロ【C109三日目_東1ﾎｰﾙカ31a】」',
    links=['https://x.com/lealorg'], conf='confirmed', src=['https://x.com/lealorg'])
add('circle-afong-cp', 'circle', 'COMEX', '東ウ58a', nameAlt=None, author='AFONG', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Bio: 「同人サークル「COMEX」代表。 メガネ娘好き台湾人、同人誌、ボドゲ、Vtuber、翻訳、イベント企画などの仕事をやっています。 🔞18歳未満の方がフォローを抑えてください。  通販、電子版：https://lit.link/comex」. Own X: 「AFONG C109木曜東ウ58a」',
    links=['https://x.com/AFONG_CP'], conf='confirmed', src=['https://x.com/AFONG_CP'])
add('circle-noize-ip', 'circle', '支倉ノイズ', '東I22b', nameAlt=None, author='支倉ノイズ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「支倉ノイズ@c109三日目_Ｉ22b」',
    links=['https://x.com/noize_ip'], conf='confirmed', src=['https://x.com/noize_ip'])
add('circle-shiroyukimajima', 'circle', 'エソラnote', '東ウ47a', nameAlt=None, author='間島白幸', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Own X: 「間島白幸@3日目東ウ47a/既刊委託🍈fanza」',
    links=['https://x.com/shiroyukimajima'], conf='confirmed', src=['https://x.com/shiroyukimajima'])
add('circle-nanagouki07', 'circle', 'ベルゼまん', '東ス16b', nameAlt=None, author='ベルゼまん', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「ベルゼまん@3日目東ス16b」',
    links=['https://x.com/nanagouki07'], conf='confirmed', src=['https://x.com/nanagouki07'])
add('circle-yumobi18', 'circle', 'ゆもび', '東サ24b', nameAlt=None, author='ゆもび', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「ゆもび🔞@C109 3日目(木) 東1サ-24b」',
    links=['https://x.com/yumobi18'], conf='confirmed', src=['https://x.com/yumobi18'])
add('circle-rei-9146', 'circle', '水瀬レイ', '西し06b', nameAlt=None, author='水瀬レイ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「水瀬レイ｜3日目(木)西2し06b」',
    links=['https://x.com/Rei_9146'], conf='confirmed', src=['https://x.com/Rei_9146'])
add('circle-aisumo-chi', 'circle', 'あいすもち', '東カ34a', nameAlt=None, author='あいすもち', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「あいすもち🔞C109木曜東1カ34a」',
    links=['https://x.com/aisumo_chi'], conf='confirmed', src=['https://x.com/aisumo_chi'])
add('circle-gabugaburigabu', 'circle', 'GABUGABU', '東エ12a', nameAlt=None, author='ガブリ', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Own X: 「ガブリ🔞三日目東１エ－12a」',
    links=['https://x.com/gabugaburigabu'], conf='confirmed', src=['https://x.com/gabugaburigabu'])
add('circle-41yonjuichi', 'circle', '41', '東ク08b', nameAlt=None, author='41', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「41🐣C109 3日目東１ク08b」',
    links=['https://x.com/41yonjuichi'], conf='confirmed', src=['https://x.com/41yonjuichi'])
add('circle-men-teru00', 'circle', '輝輝製麺所', '東チ39a', nameAlt=None, author='めんテル', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Own X: 「めんテル🔞C109DAY3東チ39a」',
    links=['https://x.com/men_teru00'], conf='confirmed', src=['https://x.com/men_teru00'])
add('circle-shugabito', 'circle', 'sugarBt', '東S23b', nameAlt=None, author='sugarBt', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「sugarBt◆3日目 東7 S-23b」',
    links=['https://x.com/shugabito'], conf='confirmed', src=['https://x.com/shugabito'])
add('circle-wu-wu-l', 'circle', 'にいつき', '東ト37b', nameAlt=None, author='にいつき', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「にいつき🔞C109 3日目東2ト37b」',
    links=['https://x.com/wu_wu_l'], conf='confirmed', src=['https://x.com/wu_wu_l'])
add('circle-flydish1154r994', 'circle', 'じゃっこ', '東ス10b', nameAlt=None, author='じゃっこ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「じゃっこ /C109三日目ス10b」',
    links=['https://x.com/flydish1154r994'], conf='confirmed', src=['https://x.com/flydish1154r994'])
add('circle-trinity-kyoudan', 'circle', '雪咲みあれ', '東オ32a', nameAlt=None, author='雪咲みあれ', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「雪咲みあれ🔞3日目オ32a」',
    links=['https://x.com/trinity_kyoudan'], conf='confirmed', src=['https://x.com/trinity_kyoudan'])
add('circle-ririri-draw', 'circle', 'RiRiRi', '東B46a', nameAlt=None, author='RiRiRi', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「RiRiRi /C109▶︎3日目東7-B46a」',
    links=['https://x.com/RiRiRi_draw'], conf='confirmed', src=['https://x.com/RiRiRi_draw'])
add('circle-nether-melody', 'circle', '水面ルリ', '東カ43a', nameAlt=None, author='水面ルリ', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「水面ルリ@C109 3日目 カ43a」',
    links=['https://x.com/Nether_Melody'], conf='confirmed', src=['https://x.com/Nether_Melody'])
add('circle-19llddkk', 'circle', 'みなとく', '東テ29b', nameAlt=None, author='みなとく', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Bio: 「🔞comicアンスリウムにて成人向け漫画を描かせていただいております。美人女性にめちゃくちゃにされるやつが好きです。よろしくお願いします🐄⸒⸒ リンクまとめ🔗https://lit.link/19LLDDKK」. Own X: 「みなとく🌃3日目テ29b(東2)」',
    links=['https://x.com/19LLDDKK'], conf='confirmed', src=['https://x.com/19LLDDKK'])
add('circle-instovdr', 'circle', 'stein', '東B14b', nameAlt=None, author='stein', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Also on Day 1: 西あ25ab. Own X: 「stein＠1日目あ25ab/3日目B14b」',
    links=['https://x.com/instovdr'], conf='confirmed', src=['https://x.com/instovdr'])
add('circle-masochist-high', 'circle', '円之怜', '東テ41ab', nameAlt=None, author='円之怜', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「円之怜/Enno Rei |ω•,,)ﾉｼ C109 三日目 東2 テ41ab」',
    links=['https://x.com/masochist_high'], conf='confirmed', src=['https://x.com/masochist_high'])
add('circle-tree-man10', 'circle', '木人きと', '東ナ14b', nameAlt=None, author='木人きと', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「木人きと🔞C109 3日目(木) 東2ナ-14b」',
    links=['https://x.com/Tree_Man10'], conf='confirmed', src=['https://x.com/Tree_Man10'])
add('circle-posama-dayo', 'circle', 'ゼロ地点ポメラニアン', '東ト52a', nameAlt=None, author='ぽめらっぷ', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Bio: 「ぽめらっぷです（元ぽっ） ゼロ地点ポメラニアンというサークルで絵を描いています エチ絵描きます！のでお気をつけて！ 【FANBOX】https://possama.fanbox.cc/」. Own X: 「ぽめらっぷ🔞12/7新刊配信C109三日目ト52a」',
    links=['https://x.com/posama_dayo'], conf='confirmed', src=['https://x.com/posama_dayo'])
add('circle-buchio-b', 'circle', 'ぶちやまぶちお', '東テ31a', nameAlt=None, author='ぶちやまぶちお', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「ぶちやまぶちお🔞3日目 東テ－31a」',
    links=['https://x.com/buchio_b'], conf='confirmed', src=['https://x.com/buchio_b'])
add('circle-echigooriman', 'circle', 'えちごおりまん', '東オ28b', nameAlt=None, author='えちごおりまん', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「えちごおりまん🔞3日目オ28b」',
    links=['https://x.com/echigooriman'], conf='confirmed', src=['https://x.com/echigooriman'])
add('circle-littlepencil11', 'circle', 'えむみやにゃむ', '東ト58a', nameAlt=None, author='えむみやにゃむ', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「えむみやにゃむ🔞C109木曜日東ト58a」',
    links=['https://x.com/littlepencil11'], conf='confirmed', src=['https://x.com/littlepencil11'])
add('circle-tsukunendo', 'circle', 'つくねんど', '東ナ10a', nameAlt=None, author='つくねんど', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「つくねんど@三日目 東ナ10a」',
    links=['https://x.com/tsukunendo'], conf='confirmed', src=['https://x.com/tsukunendo'])
add('circle-gya-tei-r18', 'circle', 'ぎゃーてい', '東ク13a', nameAlt=None, author='ぎゃーてい', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Bio: 「DL同人を描いています🔞。総DL数10000突破!! 蛇舌・軟乳・痴女が好きです。FANZA様にて11/9（月）より新作発売予定！！」. Own X: 「ぎゃーてい@C109 3日目東1ク13a」',
    links=['https://x.com/gya_tei_r18'], conf='confirmed', src=['https://x.com/gya_tei_r18'])
add('circle-yuta-3510', 'circle', 'YU-TA', '東オ12a', nameAlt=None, author='YU-TA', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「𝙔𝙐-𝙏𝘼🔞C109 木曜 東オ12a」',
    links=['https://x.com/yuta_3510'], conf='confirmed', src=['https://x.com/yuta_3510'])
add('circle-takezumi-ero', 'circle', 'ケケ炭', '東シ39a', nameAlt=None, author='ケケ炭', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「ケケ炭 @C109 三日目（木）東シ-39a」',
    links=['https://x.com/takezumi_ero'], conf='confirmed', src=['https://x.com/takezumi_ero'])
add('circle-araidokagiri', 'circle', 'あらいどかぎり', '西め66ab', nameAlt=None, author='あらいどかぎり', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「あらいどかぎり3日目（木）西1め66ab」',
    links=['https://x.com/araidokagiri'], conf='confirmed', src=['https://x.com/araidokagiri'])
add('circle-motochan01', 'circle', 'にゅん太郎', '東ト15a', nameAlt=None, author='にゅん太郎', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Bio: 「毎週えち漫画をアップしています🔞 2025/9～活動開始 【FANZA新作】https://x.gd/wG4OS 【FANBOX】 https://x.gd/lVSLZ 進捗など→@nyuntaro1」. Own X: 「にゅん太郎🔞C109 3日目(木)東2ト-15a」',
    links=['https://x.com/motochan01'], conf='confirmed', src=['https://x.com/motochan01'])
add('circle-tatsuwaipu-sub1', 'circle', 'たつわの里', '東ウ50ab', nameAlt=None, author='タツワイプ', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Own X: 「タツワイプ@3日目東1ホールウ50ab」',
    links=['https://x.com/tatsuwaipu_sub1'], conf='confirmed', src=['https://x.com/tatsuwaipu_sub1'])
add('circle-doyoufeellucky', 'circle', 'ゆかいまんが社', '東V09b', nameAlt=None, author='punk', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Bio: 「同人サークル ゆかいまんが社とか🔞商業とか。イラストは基本pixivに投稿します。成人向け→@doifeellucky_」. Own X: 「punk C109 水曜東3へ37b 木曜東7V09b」',
    links=['https://x.com/_doyoufeellucky'], conf='confirmed', src=['https://x.com/_doyoufeellucky'])
add('circle-nekojima4040', 'circle', 'ねこじまさき', '東チ08a', nameAlt=None, author='ねこじまさき', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「ねこじまさき@C109三日目_チ-08a」',
    links=['https://x.com/nekojima4040'], conf='confirmed', src=['https://x.com/nekojima4040'])
add('circle-mokuyamahito23', 'circle', '木山ヒト', '東ウ43b', nameAlt=None, author='木山ヒト', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Bio: 「🔞同人メインで活動してます●pixiv: https://www.pixiv.net/users/39700336 ●ご依頼：mokuyamahito1132@gmail.com🔞FANZA：http://x.gd/LhGxU」. Own X: 「木山ヒト🎨(*´꒳`*)🖌（東1ウ－43b）冬コミ3日目」',
    links=['https://x.com/Mokuyamahito23'], conf='confirmed', src=['https://x.com/Mokuyamahito23'])
add('circle-miyabi0907', 'circle', '落合雅', '西ぬ26ab', nameAlt=None, author='落合雅', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「落合雅@3日目西1ぬ26ab」',
    links=['https://x.com/_miyabi0907'], conf='confirmed', src=['https://x.com/_miyabi0907'])
add('circle-earosoligt', 'circle', 'ぞるそる', '東キ41b', nameAlt=None, author='ぞるそる', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Bio: 「FANBOX🔞https://earosoligt.fanbox.cc/  自我・ご飯・配信→＠subsolchan 電子・委託販売他各種支援サイトのリンクはこちら↓！ コミケWebカタログもこちらに↓↓↓」. Own X: 「ぞるそる🔞コミケ12月31日_東1_キ41b」',
    links=['https://x.com/earosoligt'], conf='confirmed', src=['https://x.com/earosoligt'])
add('circle-akiha55555', 'circle', 'あきは帝国', '東エ20a', nameAlt=None, author='あきは帝国', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「あきは帝国＠冬コミ3日目(木)東1エ20a」',
    links=['https://x.com/akiha55555'], conf='confirmed', src=['https://x.com/akiha55555'])
add('circle-erectman', 'circle', 'エレクトさわる', '東ス16a', nameAlt=None, author='エレクトさわる', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「エレクトさわる@木曜日 東2 ス-16a」',
    links=['https://x.com/erectman'], conf='confirmed', src=['https://x.com/erectman'])
add('circle-wakura081', 'circle', 'わくら', '東A32a', nameAlt=None, author='わくら', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Wall (A block). Circle name unknown; pen name used. Own X: 「わくら@三日目 東7 A-32a」',
    links=['https://x.com/wakura081'], conf='confirmed', src=['https://x.com/wakura081'])
add('circle-diisukehan', 'circle', 'Circle Eden', '東エ57ab', nameAlt=None, author='ヂイスケ', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Own X: 「ヂイスケ@三日目東1エ-57ab」',
    links=['https://x.com/DiisukeHan'], conf='confirmed', src=['https://x.com/DiisukeHan'])
add('circle-kafeore1059', 'circle', 'WES', '東カ01b', nameAlt=None, author='WES', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「🅦🅔🅢🦈 3日目”東1”カ01b」',
    links=['https://x.com/kafeore1059'], conf='confirmed', src=['https://x.com/kafeore1059'])
add('circle-yotakanoyona', 'circle', '制服モノクローム', '東テ22a', nameAlt=None, author='夜鷹野ヨナ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Bio: 「同人サークル「制服モノクローム」で創作成人マンガを書いてます。」. Own X: 「夜鷹野ヨナ@冬コミ-31日(木) 東2 テ-22a」',
    links=['https://x.com/yotakanoyona'], conf='confirmed', src=['https://x.com/yotakanoyona'])
add('circle-cvatoshi', 'circle', 'チバトシロウ', '東U04b', nameAlt=None, author='チバトシロウ', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「チバトシロウ C109 3日目 東7 U04b」',
    links=['https://x.com/cvatoshi'], conf='confirmed', src=['https://x.com/cvatoshi'])
add('circle-ykttjam', 'circle', 'いわゆる焼きジャマの周一色', '東ト46ab', nameAlt=None, author='いわゆる焼きジャマの周一色', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Also on Day 1: 西け13ab. Own X: 「いわゆる焼きｼﾞｬﾏの周一色\u3000C109 1日目西2け13ab/3日目東2ト46ab」',
    links=['https://x.com/ykttJAM'], conf='confirmed', src=['https://x.com/ykttJAM'])
add('circle-iyashigorira12', 'circle', 'イヤシ ゴリラ', '西ふ02ab', nameAlt=None, author='イヤシ ゴリラ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「イヤシ ゴリラ\u3000c1093日目西1ふ02abお仕事募集中」',
    links=['https://x.com/iyashigorira12'], conf='confirmed', src=['https://x.com/iyashigorira12'])
add('circle-rucarachi', 'circle', 'ruca', '東P01ab', nameAlt=None, author='ruca', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「ruca @ C109 三日目(木)東7-P01ab」',
    links=['https://x.com/rucarachi'], conf='confirmed', src=['https://x.com/rucarachi'])
add('circle-saltyacurry', 'circle', '塩屋こるり', '東E24ab', nameAlt=None, author='塩屋こるり', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Also on Day 2: 東ア83ab. Own X: 「塩屋こるり◉C109水東ア83ab/木東E24ab」',
    links=['https://x.com/saltyacurry'], conf='confirmed', src=['https://x.com/saltyacurry'])
add('circle-amagi-shino', 'circle', '天城しの', '西そ28ab', nameAlt=None, author='天城しの', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「天城しの🍯31日西2そ28ab」',
    links=['https://x.com/amagi_shino'], conf='confirmed', src=['https://x.com/amagi_shino'])
add('circle-uminoryooo', 'circle', '海野りょう', '東チ16b', nameAlt=None, author='海野りょう', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「海野りょう🐟3日目東2チ16b」',
    links=['https://x.com/uminoryooo'], conf='confirmed', src=['https://x.com/uminoryooo'])
add('circle-shirasulatte', 'circle', 'しらす', '東エ30a', nameAlt=None, author='しらす', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「しらす🔞C109木東エ-30a」',
    links=['https://x.com/shirasulatte'], conf='confirmed', src=['https://x.com/shirasulatte'])
add('circle-doshimash0', 'circle', 'どうしま', '西ふ49a', nameAlt=None, author='どうしま', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「どうしま＠C109(木曜日)西1ふ-49a」',
    links=['https://x.com/doshimash0'], conf='confirmed', src=['https://x.com/doshimash0'])
add('circle-tgnanao', 'circle', 'ななお', '東H14b', nameAlt=None, author='ななお', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Also on Day 1: 東ス04a. Own X: 「ななお@C109_1日目ス04a _3日目H14b」',
    links=['https://x.com/TGnanao'], conf='confirmed', src=['https://x.com/TGnanao'])
add('circle-hiyoko-beam', 'circle', 'ひよこびーむ', '東オ10b', nameAlt=None, author='ひよこびーむ', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Also on Day 1: 西き52ab. Own X: 「ひよこびーむ🐥こシあな連載開始/c109火曜西き52ab&木曜東オ10b」',
    links=['https://x.com/hiyoko_beam'], conf='confirmed', src=['https://x.com/hiyoko_beam'])
add('circle-23kisaragi-real', 'circle', 'リアル', '東ト09b', nameAlt=None, author='リアル', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「リアル＠コミケ3日目東2ト09b」',
    links=['https://x.com/23kisaragi_real'], conf='confirmed', src=['https://x.com/23kisaragi_real'])
add('circle-carpsukidayo', 'circle', '吉本', '東ク24ab', nameAlt=None, author='吉本', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「吉本@木曜 東1 ク24ab」',
    links=['https://x.com/carpsukidayo'], conf='confirmed', src=['https://x.com/carpsukidayo'])
add('circle-virustink', 'circle', 'なんだそのパンツは...', '東カ44a', nameAlt=None, author='なんだそのパンツは...', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「なんだそのパンツは…🔞C109木曜【東1カ44a】」',
    links=['https://x.com/virustink'], conf='confirmed', src=['https://x.com/virustink'])
add('circle-yukitochronicle', 'circle', '福永ゆきと', '東キ54b', nameAlt=None, author='福永ゆきと', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「福永ゆきと@C109三日目東キ-54ｂ」',
    links=['https://x.com/YUKITOchronicle'], conf='confirmed', src=['https://x.com/YUKITOchronicle'])
add('circle-kanbaratouyo', 'circle', 'enari', '東オ35b', nameAlt=None, author='enari', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「enari🐾C109木曜東1 オ35b」',
    links=['https://x.com/kanbaratouyo'], conf='confirmed', src=['https://x.com/kanbaratouyo'])
add('circle-eight-tohyama', 'circle', '東山エイト', '東ウ44ab', nameAlt=None, author='東山エイト', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「東山エイト 3日目 東1 ウ-44ab」',
    links=['https://x.com/eight_tohyama'], conf='confirmed', src=['https://x.com/eight_tohyama'])
add('circle-178tye', 'circle', '稲葉白', '西ふ28a', nameAlt=None, author='稲葉白', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「稲葉白 コミケ3日目ふ28a」',
    links=['https://x.com/178tye'], conf='confirmed', src=['https://x.com/178tye'])
add('circle-turmixane', 'circle', 'つるみかざね', '東キ37a', nameAlt=None, author='つるみかざね', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「つるみかざね📛東キ37a(木)」',
    links=['https://x.com/turmixane'], conf='confirmed', src=['https://x.com/turmixane'])
add('circle-yohsyu', 'circle', '陽州', '東エ11b', nameAlt=None, author='陽州', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「陽州C109木曜エ11b」',
    links=['https://x.com/yohsyu'], conf='confirmed', src=['https://x.com/yohsyu'])
add('circle-ikaikamushi', 'circle', 'イカ虫', '東サ05a', nameAlt=None, author='イカ虫', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「イカ虫🔞 3日目 東１ホール サ05a」',
    links=['https://x.com/ikaikamushi'], conf='confirmed', src=['https://x.com/ikaikamushi'])
add('circle-higayukari2nd', 'circle', 'Apple Lip', '東ク32b', nameAlt=None, author='緋賀ゆかり', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Own X: 「🔞緋賀ゆかり🍎AppleLip３日目（木）東１ホール「ク32b」」',
    links=['https://x.com/higayukari2nd'], conf='confirmed', src=['https://x.com/higayukari2nd'])
add('circle-rerotas4545', 'circle', '星乃ろーたす', '東シ44a', nameAlt=None, author='星乃ろーたす', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「星乃ろーたす@3日目東1シ44a【冬コミ】」',
    links=['https://x.com/rerotas4545'], conf='confirmed', src=['https://x.com/rerotas4545'])
add('circle-neropaso', 'circle', 'neropaso', '東A28ab', nameAlt=None, author='neropaso', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Wall (A block). Circle name unknown; pen name used. Own X: 「neropaso＠抱き枕予約~12/29_木曜A28ab_BOOTH＆FANBOX」',
    links=['https://x.com/neropaso'], conf='confirmed', src=['https://x.com/neropaso'])
add('circle-mmzm0904', 'circle', 'ももずみ*', '東エ28a', nameAlt=None, author='ももずみ*', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「ももずみ*C109(木)東1 エ28a」',
    links=['https://x.com/mmzm0904'], conf='confirmed', src=['https://x.com/mmzm0904'])
add('circle-washizutan2', 'circle', 'wa', '東B11ab', nameAlt=None, author='wa', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「wa@C109 31日東7ホールB11ab」',
    links=['https://x.com/washizutan2'], conf='confirmed', src=['https://x.com/washizutan2'])
add('circle-uba-left', 'circle', '宇場義行', '東キ30a', nameAlt=None, author='宇場義行', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「宇場義行＠3日目東キ30a」',
    links=['https://x.com/uba_left'], conf='confirmed', src=['https://x.com/uba_left'])
add('circle-onikenteitoku', 'circle', 'おにけん', '東ト07b', nameAlt=None, author='おにけん', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「おにけん🔞C109三日目東２トー07b」',
    links=['https://x.com/onikenteitoku'], conf='confirmed', src=['https://x.com/onikenteitoku'])
add('circle-garagara-manga3', 'circle', 'ガラガラ太郎', '東セ38', nameAlt=None, author='ガラガラ太郎', tags=['adult'],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Space letter (a/b) not given. Own X: 「ガラガラ太郎🔞冬コミ3日目セ38」',
    links=['https://x.com/garagara_manga3'], conf='confirmed', src=['https://x.com/garagara_manga3'])
add('circle-irutamikazako22', 'circle', 'ワカメさん', '東ナ27a', nameAlt=None, author='ワカメさん', tags=[],
    notes='X display name/bio via api.fxtwitter.com on 2026-12-22. Circle name unknown; pen name used. Own X: 「ワカメさん@冬コミ３日目東２「ナ27a」」',
    links=['https://x.com/irutamikazako22'], conf='confirmed', src=['https://x.com/irutamikazako22'])

add('circle-unmspg', 'circle', 'せの', '東ウ33b', nameAlt=None, author='せの', tags=['adult'],
    notes='Locked X account; its display name and bio are public. X display name/bio via api.fxtwitter.com on 2026-12-22. ~174k followers. Circle name unknown; pen name used. Bio: 「えっちなことが好きな人妻」 Own X: 「せの🐈3日目東1ウ33b」',
    links=['https://x.com/UnmsPg'], conf='confirmed', src=['https://x.com/UnmsPg'])

# ---- Circles that give their Day 3 space only in an X post, 2026-12-23 ----
# Found with Yahoo!リアルタイム検索 (batched ID: queries over about 2,500 artist accounts);
# each post read in full via api.fxtwitter.com / api.vxtwitter.com.
CHK = "2026-12-23"
add('circle-322yui3', 'circle', '紳士の教養', '東V34a', nameAlt=None, author='乙倉ゆい', tags=[],
    notes="Voice actress 乙倉ゆい appears in this circle's works and points fans to its space; the circle is 紳士の教養 (her post 2132032242361004141: 「今回も紳士の教養様の作品に出演」). Own X post: 「仲良くしてくれてありがとうございます🙌✨冬コミは是非【木曜日 東地区 東７ホール Ｖ34a 】へ〜！」",
    links=['https://x.com/322yui3', 'https://x.com/322yui3/status/2132032242361004141', 'https://x.com/322yui3/status/2126694956664545680'], conf='confirmed', src=['https://x.com/322yui3/status/2126694956664545680'])
add('circle-puyocha', 'circle', 'Brio', '東F09b', nameAlt=None, author='ぷよちゃ', tags=[],
    notes='Own X post: 「3日目(木)東7Ｆ09b「Brio」」',
    links=['https://x.com/_puyocha_', 'https://x.com/_puyocha_/status/2118676645334921718'], conf='confirmed', src=['https://x.com/_puyocha_/status/2118676645334921718'])
add('circle-dekadekapokochi', 'circle', '坂井', '東ア45b', nameAlt=None, author='坂井', tags=['adult'],
    notes='Circle name unknown; pen name used. Neighbour of 榎屋 (ア45a). Own X post: 「3日目(木)東2ア45b東2ホール」',
    links=['https://x.com/dekadekapokochi', 'https://x.com/dekadekapokochi/status/2119696913020907946'], conf='confirmed', src=['https://x.com/dekadekapokochi/status/2119696913020907946'])
add('circle-ffkkdddd', 'circle', 'ケンソウオガワ', '東ス42a', nameAlt=None, author='フクダーダ', tags=[],
    notes='Space and circle name appear only in the FANBOX link card of the post, not in the post text; ケンソウオガワ may be the host circle. The card says 東2ホール. Own X post: 「C109メンバー限定ミニ色紙頒布企画｜フクダーダ｜pixivFANBOX  https://t.co/XpCv4UKokC  FANBOXダーダファンクラブの皆様へ日頃の感謝還元として  会場：Comic Market 109\u300012/31(木)\u3000東京ビッグサイト サークルスペース：東2ホール ス-42a \u3000ケンソウオガワ https://t.co/55QGB9CzrL」',
    links=['https://x.com/ffkkdddd', 'https://x.com/ffkkdddd/status/2122536588089671726'], conf='likely', src=['https://x.com/ffkkdddd/status/2122536588089671726'])
add('circle-freelovetown01', 'circle', 'ジャイロウ屋', '東ナ29a', nameAlt=None, author='ジャイロウ', tags=[],
    notes='Also on Day 2 as 淫乱少年 (東ハ24ab). Own X post: 「3日目\u3000ジャイロウ屋\u3000東２ホール ナ29a」',
    links=['https://x.com/Freelovetown01', 'https://x.com/Freelovetown01/status/2118661809939087856'], conf='confirmed', src=['https://x.com/Freelovetown01/status/2118661809939087856'])
add('circle-gothicrifuru', 'circle', 'Rifuroom', '東ト01b', nameAlt=None, author='りふる', tags=[],
    notes='Own X post: 「『Rifuroom』 【\U0001fa76COMICMARKET109/3日目㈭\U0001fa76】 東2：ト01b」',
    links=['https://x.com/gothicrifuru', 'https://x.com/gothicrifuru/status/2119382065640812734'], conf='confirmed', src=['https://x.com/gothicrifuru/status/2119382065640812734'])
add('circle-knknjktn', 'circle', '全角14字', '東ス20ab', nameAlt=None, author='此方, きただりょうま', tags=[],
    notes='Two members post the same notice: 此方 (@knknjktn) and きただりょうま (@R_Kitada). Own X post: 「あなたのサークル「全角14字」は、コミックマーケット109で「木曜日 東地区 “ス”ブロック－20ab (東２ホール)」に配置されました！」',
    links=['https://x.com/knknjktn', 'https://x.com/knknjktn/status/2118991866095902806', 'https://x.com/R_Kitada', 'https://x.com/R_Kitada/status/2118995371288342609'], conf='confirmed', src=['https://x.com/knknjktn/status/2118991866095902806'])
add('circle-megumi-yakiniku', 'circle', '焼肉帝国', '東オ05b', nameAlt=None, author='MGMEE', tags=[],
    notes='Own X post: 「◎貴方のサークル「焼肉帝国」は、木曜日 東地区 東１ホール オ05b に配置されました。」',
    links=['https://x.com/megumi_yakiniku', 'https://x.com/megumi_yakiniku/status/2118636108825440454'], conf='confirmed', src=['https://x.com/megumi_yakiniku/status/2118636108825440454'])
add('circle-minori-chigusa', 'circle', 'ちぐさ園', '西め28b', nameAlt=None, author='千種みのり', tags=[],
    notes='Own X post: 「3日目  2026.12.31(木) ちぐさ園  西1ホール  め-28b」',
    links=['https://x.com/minori_chigusa', 'https://x.com/minori_chigusa/status/2134199797993369702'], conf='confirmed', src=['https://x.com/minori_chigusa/status/2134199797993369702'])
add('circle-ningengokko24', 'circle', '人間ごっこ', '東H12ab', nameAlt=None, author='人間ごっこ', tags=[],
    notes='Not her own circle: she contributes to the anthology 『Girls Archive Vol.5』, sold at this space. Her own circle is on Day 1 (東ア03ab). Own X post: 「【C109@1日目 東1ア03ab／3日目 東7H12ab】 『Girls Archive Vol.5』にてアビドスを描かせていただきました！」',
    links=['https://x.com/NingenGokko24', 'https://x.com/NingenGokko24/status/2129908839617360115'], conf='confirmed', src=['https://x.com/NingenGokko24/status/2129908839617360115'])
add('circle-sa-ra-na-mi', 'circle', '今さらですが、幼なじみを好きになってしまいました', '東ア23ab', nameAlt=None, author='丸戸史明 (story), よむ (manga)', tags=[],
    notes="The manga's own X account; the notice gives no circle name. Own X post: 「あなたのサークルは 木曜日 東地区 “ア”ブロック－23ab (東１ホール) に配置されています。」",
    links=['https://x.com/sa_ra_na_mi', 'https://x.com/sa_ra_na_mi/status/2118864264714952758'], conf='confirmed', src=['https://x.com/sa_ra_na_mi/status/2118864264714952758'])
add('circle-saiaku-devil', 'circle', 'saiaku_devil', '東カ49a', nameAlt=None, author=None, tags=[],
    notes='Circle name and pen name unknown (the X display name is a quote from the constitution); the X handle is used. Own X post: 「🗓 12/31\u3000コミケ3日目(木) 📍東地区 東１ホール カ49a」',
    links=['https://x.com/saiaku_devil', 'https://x.com/saiaku_devil/status/2125603489812455929'], conf='confirmed', src=['https://x.com/saiaku_devil/status/2125603489812455929'])
add('circle-yamamoto-zen2', 'circle', '山本善々', '東シ07a', nameAlt=None, author='山本善々', tags=['adult'],
    notes='Circle name unknown; pen name used. The post gives ”シ”-07a without the area; シ is only in the East halls. Own X post: 「12月31日(3日目)”シ”-07aです！500円で頒布します！」',
    links=['https://x.com/yamamoto_zen2', 'https://x.com/yamamoto_zen2/status/2134257832895864863'], conf='confirmed', src=['https://x.com/yamamoto_zen2/status/2134257832895864863'])
add('circle-zyugoya', 'circle', 'cLover', '西た04b', nameAlt=None, author='十五夜', tags=[],
    notes='Own X post: 「【3日目 西２ホール た04ｂ（サークル：cLover）】」',
    links=['https://x.com/zyugoya', 'https://x.com/zyugoya/status/2134174341516722342'], conf='confirmed', src=['https://x.com/zyugoya/status/2134174341516722342'])
add('circle-akaakaasahito', 'circle', '140km/h', '東エ38b', nameAlt=None, author='赤城あさひと', tags=[],
    notes='Own X post: 「あなたのサークル「140km/h」は、コミックマーケット109で「木曜日 東地区 “エ”ブロック－38b (東１ホール)」に配置されました！コミケWebカタログにてサークル情報ページ公開中です！ https://webcatalog.circle.ms/Circle/Map/24016227/1 #C109WebCatalog」',
    links=['https://x.com/akaakaasahito', 'https://x.com/akaakaasahito/status/2118650208473215248'], conf='confirmed', src=['https://x.com/akaakaasahito/status/2118650208473215248'])
add('circle-babylonmen', 'circle', 'OHKAMI', '東D04b', nameAlt=None, author='狼亮輔', tags=[],
    notes='Own X post: 「12/31木曜日 東地区 “D”ブロック-04b (東7ホール)OHKAMI」',
    links=['https://x.com/babylonmen', 'https://x.com/babylonmen/status/2133187198149403042'], conf='confirmed', src=['https://x.com/babylonmen/status/2133187198149403042'])
add('circle-biya1024', 'circle', 'biyagura', '東P04ab', nameAlt=None, author='Biya', tags=[],
    notes='Own X post: 「◎貴方のサークル「biyagura」は、木曜日 東地区 東７ホール Ｐ04ab に配置されました。」',
    links=['https://x.com/biya1024', 'https://x.com/biya1024/status/2133057836598927728'], conf='confirmed', src=['https://x.com/biya1024/status/2133057836598927728'])
add('circle-docyacico', 'circle', 'どちゃしこ', '東サ30ab', nameAlt=None, author='どちゃしこ', tags=['adult'],
    notes='Circle name unknown; pen name used. The post writes サー30ab. Own X post: 「3日目\u3000サー30ab です！」',
    links=['https://x.com/docyacico', 'https://x.com/docyacico/status/2132108089436541122'], conf='confirmed', src=['https://x.com/docyacico/status/2132108089436541122'])
add('circle-enokiyasan-q', 'circle', '榎屋', '東ア45a', nameAlt=None, author='eno', tags=['adult'],
    notes='Own X post: 「◎貴方のサークル「榎屋」は、木曜日 東地区 東２ホール ア45a に配置されました。」',
    links=['https://x.com/enokiyasan_Q', 'https://x.com/enokiyasan_Q/status/2118674136457494947'], conf='confirmed', src=['https://x.com/enokiyasan_Q/status/2118674136457494947'])
add('circle-himukai-k', 'circle', 'スタジオ☆ひまわり', '東ス37ab', nameAlt=None, author='日向恭介', tags=[],
    notes='Own X post: 「あなたのサークル「スタジオ☆ひまわり」は、コミックマーケット109で「木曜日 東地区 “ス”ブロック－37ab (東２ホール)」に配置されました！コミケWebカタログにてサークル情報ページ公開中です！ https://webcatalog-auth.circle.ms/Perma/Circle/10128000/ #C109WebCatalog」',
    links=['https://x.com/himukai_k', 'https://x.com/himukai_k/status/2118643397137424666'], conf='confirmed', src=['https://x.com/himukai_k/status/2118643397137424666'])
add('circle-kanikoro8', 'circle', 'KANIKORO', '東ト59a', nameAlt=None, author='KANIKORO', tags=[],
    notes='Own X post: 「◎貴方のサークル「KANIKORO」は、木曜日 東地区 東２ホール ト59aに配置されました。」',
    links=['https://x.com/KANIKORO8', 'https://x.com/KANIKORO8/status/2118631396998852902'], conf='confirmed', src=['https://x.com/KANIKORO8/status/2118631396998852902'])
add('circle-karkun369', 'circle', 'カークン＠ヒマンボーイ', '東エ24a', nameAlt=None, author='カークン', tags=['adult'],
    notes='Own X post: 「あなたのサークル「カークン＠ヒマンボーイ」は、コミックマーケット109で「木曜日 東地区 “エ”ブロック－24a (東１ホール)」に配置されました！#C109WebCatalog #C109」',
    links=['https://x.com/karkun369', 'https://x.com/karkun369/status/2129082829183361028'], conf='confirmed', src=['https://x.com/karkun369/status/2129082829183361028'])
add('circle-kuse0201', 'circle', 'くせらぶ', '東P06ab', nameAlt=None, author='くせ', tags=[],
    notes='Own X post: 「◎貴方のサークル「くせらぶ」は、木曜日 東地区 東７ホール Ｐ06ab に配置されました。」',
    links=['https://x.com/Kuse0201', 'https://x.com/Kuse0201/status/2118651347914686683'], conf='confirmed', src=['https://x.com/Kuse0201/status/2118651347914686683'])
add('circle-manymanyrain', 'circle', 'manymanyrain', '東ス11a', nameAlt=None, author='雨暈郁太', tags=[],
    notes='Also on Day 1 (東ソ54ab); a 12/17 post says both days have only 折本. Own X post: 「◎貴方のサークル「manymanyrain」は、木曜日 東地区 東２ホール ス11a に配置されました。」',
    links=['https://x.com/manymanyrain', 'https://x.com/manymanyrain/status/2118623077143863749'], conf='confirmed', src=['https://x.com/manymanyrain/status/2118623077143863749'])
add('circle-mappaninatta', 'circle', 'トランポリンプリン', '東ス33b', nameAlt=None, author='マッパニナッタ', tags=[],
    notes='Own X post: 「◎貴方のサークル「トランポリンプリン」は、木曜日 東地区 東２ホール ス33b に配置されました。」',
    links=['https://x.com/mappaninatta', 'https://x.com/mappaninatta/status/2118643015787089939'], conf='confirmed', src=['https://x.com/mappaninatta/status/2118643015787089939'])
add('circle-mmarimo-v', 'circle', 'まりも屋', '東オ46a', nameAlt=None, author='もりまりも', tags=[],
    notes='Own X post: 「あなたのサークル「まりも屋」は、コミックマーケット109で「木曜日 東地区 “オ”ブロック－46a (東１ホール)」に配置されました！コミケWebカタログにてサークル情報ページ公開中です！」',
    links=['https://x.com/mmarimo_v', 'https://x.com/mmarimo_v/status/2118638047109795959'], conf='confirmed', src=['https://x.com/mmarimo_v/status/2118638047109795959'])
add('circle-pocky-factory', 'circle', 'PockyFactory', '東ア55a', nameAlt=None, author='小林ちさと', tags=[],
    notes='Own X post: 「◎貴方のサークル「PockyFactory」は、木曜日 東地区 東２ホール ア55a に配置されました。」',
    links=['https://x.com/pocky_factory', 'https://x.com/pocky_factory/status/2118666186821173682'], conf='confirmed', src=['https://x.com/pocky_factory/status/2118666186821173682'])
add('circle-poriuretan-dayo', 'circle', 'ぽりうれたん', '東ス25ab', nameAlt=None, author='ぽりうれたん', tags=[],
    notes='Own X post: 「あなたのサークル「ぽりうれたん」は、コミックマーケット109で「木曜日 東地区 “ス”ブロック－25ab (東２ホール)」に配置されました！」',
    links=['https://x.com/poriuretan_dayo', 'https://x.com/poriuretan_dayo/status/2119312879128281225'], conf='confirmed', src=['https://x.com/poriuretan_dayo/status/2119312879128281225'])
add('circle-ribyuhki-nsfw', 'circle', 'L.G.C.', '東ス12ab', nameAlt=None, author='リブユウキ', tags=['adult'],
    notes='Own X post: 「あなたのサークル「L.G.C.」は、コミックマーケット109で「木曜日 東地区 “ス”ブロック－12ab (東２ホール)」に配置されました！コミケWebカタログにてサークル情報ページ公開中です！ https://webcatalog-auth.circle.ms/Perma/Circle/10019383/ #C109WebCatalog」',
    links=['https://x.com/ribyuhki_NSFW', 'https://x.com/ribyuhki_NSFW/status/2118729154363556290'], conf='confirmed', src=['https://x.com/ribyuhki_NSFW/status/2118729154363556290'])
add('circle-unkoteru', 'circle', 'DKsha', '東ケ24ab', nameAlt=None, author='加瀬大輝', tags=[],
    notes='Own X post: 「◎貴方のサークル「DKsha」は、木曜日 東地区 東１ホール ケ24ab に配置されました。」',
    links=['https://x.com/unkoteru', 'https://x.com/unkoteru/status/2118684581960577260'], conf='confirmed', src=['https://x.com/unkoteru/status/2118684581960577260'])
add('circle-xiao-woo', 'circle', '小武総本家', '東ケ25a', nameAlt=None, author='小武', tags=[],
    notes='Own X post: 「◎貴方のサークル「小武総本家」は、木曜日 東地区 東１ホール ケ25a に配置されました。」',
    links=['https://x.com/xiao_woo', 'https://x.com/xiao_woo/status/2118622897623486719'], conf='confirmed', src=['https://x.com/xiao_woo/status/2118622897623486719'])
add('circle-yapon0', 'circle', 'マンガスーパー', '東オ07a', nameAlt=None, author='ねこいみぃ', tags=[],
    notes='Own X post: 「◎貴方のサークル「マンガスーパー」は、木曜日 東地区 東１ホール オ07a に配置されました。」',
    links=['https://x.com/yapon0', 'https://x.com/yapon0/status/2118650715149402215'], conf='confirmed', src=['https://x.com/yapon0/status/2118650715149402215'])
add('circle-yugudora460', 'circle', 'しるお組', '東カ15b', nameAlt=None, author='ユグドラしるお', tags=['adult'],
    notes='Own X post: 「◎貴方のサークル「しるお組」は、木曜日 東地区 東１ホール カ15b に配置されました。」',
    links=['https://x.com/yugudora460', 'https://x.com/yugudora460/status/2118615577245983139'], conf='confirmed', src=['https://x.com/yugudora460/status/2118615577245983139'])

# ---- X check 2026-12-20: each circle's own X post or bio (display name) ----
# id: (status, profile, post or None, quote, extra handles). confirmed -> conf "confirmed",
# source = the post (or profile), quote kept in notes. not-found: new handles only.
X_CHECK = {
 'circle-kedama-gyuunyuu': ('confirmed', 'https://x.com/kedamaa', None, '玉之けだま😈木曜日東ア01ab', ['https://x.com/kedamaa']),
 'circle-anmitsu-yomogitei': ('confirmed', 'https://x.com/mitibmg20', None, 'みちきんぐ@木曜東１ア02ab', ['https://x.com/mitibmg20']),
 'circle-calm-white': ('confirmed', 'https://x.com/calmwhite_r18', None, 'しらこ🔞C109木曜東ア03ab', ['https://x.com/calmwhite_r18']),
 'circle-danimaru-studio': ('confirmed', 'https://x.com/danidanihatikyu', 'https://x.com/danidanihatikyu/status/2118619324563034178', '貴方のサークル「だにまるstudio」は、木曜日 東地区 東１ホール ア04ab に配置されました。 冬コミ受かってた～～～～！！！！良かった～～～～！！！！！', ['https://x.com/danidanihatikyu']),
 'circle-mignon-works': ('confirmed', 'https://x.com/mignon', None, 'mignon@3日目東ア05ab', ['https://x.com/mignon']),
 'circle-moco-chouchou': ('confirmed', 'https://x.com/hisama_kumako', 'https://x.com/hisama_kumako/status/2129211714906505336', 'ComicMarket109 3日目\u300012/31\u3000ア07ab moco chouchouにてスペースいただきました！ 久々にアヤカの抱き枕も出します！！ 色々準備中ですのでなにとぞ～！', ['https://x.com/hisama_kumako']),
 'circle-pink-chuchu': ('confirmed', 'https://x.com/mikeou_', 'https://x.com/mikeou_/status/2118617060335063367', '◎貴方のサークル「PINK CHUCHU」は、木曜日 東地区 東１ホール ア09ab に配置されました。 #C109\u3000㊗️無事当選しました！創作メイド衣装＆ケモミミちゃんいっぱい描きます。頑張るぞー✏️', ['https://x.com/mikeou_']),
 'circle-kinokonomi': ('confirmed', 'https://x.com/konominoco', None, 'konomi(きのこのみ🍄) 冬ｺﾐ3日目東1ｱ19 ちょろぴゅあﾗｲｱｰ･ﾗｲｱｰｱﾆﾒ', ['https://x.com/konominoco']),
 'circle-twinbox': ('confirmed', 'https://x.com/twinbox_tb', None, 'TwinBox🎀三日目-東1ア21ab', ['https://x.com/twinbox_tb']),
 'circle-imomuya': ('confirmed', 'https://x.com/yuki_azuma', 'https://x.com/yuki_azuma/status/2118714270636781970', '◎貴方のサークル「いもむや - Singleton」は、木曜日 東地区 東１ホール ア25ab に配置されました。 C109スペースいただけました！ 創作男性向＋αで新刊新作いろいろ頑張りたいです✨ ぜひ遊びに来てくださいねー！', ['https://x.com/yuki_azuma']),
 'circle-cresta': ('not-found', 'https://x.com/cle_masahiro', None, '', ['https://x.com/cle_masahiro']),
 'circle-234do': ('confirmed', 'https://x.com/234itiri', None, 'イチリ（健全）★三日目東１ア27ab', ['https://x.com/234itiri']),
 'circle-50on': ('not-found', 'https://x.com/AiueOkaWaon', None, '', ['https://x.com/AiueOkaWaon', 'https://x.com/aiue_etizenn']),
 'circle-ringoya': ('confirmed', 'https://x.com/alp315', 'https://x.com/alp315/status/2119010642757882344', 'あなたのサークル「リンゴヤ」は、コミックマーケット109で「木曜日 東地区 “ア”ブロック－31ab (東１ホール)」に配置されました！', ['https://x.com/alp315']),
 'circle-fatalpulse': ('confirmed', 'https://x.com/Victim_Girls', None, '朝凪@冬コミ3日目東ア-32ab', ['https://x.com/Victim_Girls']),
 'circle-digital-lover': ('confirmed', 'https://x.com/yuka_nakajima', 'https://x.com/yuka_nakajima/status/2118616371022217287', '◎貴方のサークル「Digital Lover」は、木曜日 東地区 東１ホール ア34ab に配置されました。 当選してました！発行予定は孕ませ屋5とカレンダーです。頑張る～～～～💪💪💪💪', ['https://x.com/yuka_nakajima']),
 'circle-aquadrop': ('confirmed', 'https://x.com/mika_mikami', None, '三上ミカ🐰3日目ア35ab', ['https://x.com/mika_mikami']),
 'circle-drop-dead': ('confirmed', 'https://x.com/sslake', None, 'みなせ☻3日目東1ア-37ab', ['https://x.com/sslake']),
 'circle-amagami-honpo': ('confirmed', 'https://x.com/manno555555', None, 'まんの(甘噛本舗) @3日目(木)東2ア40ab', ['https://x.com/manno555555']),
 'circle-kamishiki': ('confirmed', 'https://x.com/Kamizuki_S1', 'https://x.com/Kamizuki_S1/status/2118617711479816413', '◎貴方のサークル「かみしき」は、木曜日 東地区 東２ホール ア46ab に配置されました。 冬コミ3日目、スペースいただきました🎉🎉', ['https://x.com/Kamizuki_S1', 'https://x.com/Kamishiki_d1']),
 'circle-mosquito-on': ('confirmed', 'https://x.com/mosu_g', 'https://x.com/mosu_g/status/2121918621970784735', '遅ればせながら、もすきーと音。コミケ受かってました‼配置は3日目(木)東ア51ab(東2ホール)です。 間に合えばこういう本出す予定です😋', ['https://x.com/mosu_g']),
 'circle-da-hootch': ('confirmed', 'https://x.com/Shindo_L', None, '新堂エル\u3000C109 3日目(木) 東 ア52a Da Hootch', ['https://x.com/Shindo_L']),
 'circle-laminaria': ('confirmed', 'https://x.com/siokonbu_lam', None, 'しおこんぶ/3日目 ア53ab', ['https://x.com/siokonbu_lam']),
 'circle-riku-no-kotoutei': ('confirmed', 'https://x.com/shayo510', 'https://x.com/shayo510/status/2118616036299981100', '貴方のサークル「陸の孤島亭」は、木曜日 東地区 東３ホール ア57ab に配置されました。 無事受かりましたー！あとは頑張るだけです！', ['https://x.com/shayo510']),
 'circle-oving': ('confirmed', 'https://x.com/ovvv', None, 'おぶい❤冬コミ3日目 ア59ab', ['https://x.com/ovvv']),
 'circle-aruha-to-yukai': ('confirmed', 'https://x.com/alpha64cat', None, '有葉🌱冬ｺﾐ3日目東７A-11ab', ['https://x.com/alpha64cat']),
 'circle-ohoshisamadou': ('confirmed', 'https://x.com/geko_ohoshisama', None, 'GEKO🌟C109 3日目東7 A-15ab / ◆ 12/31 C109 3日目 東 Ａ15ab ◆', ['https://x.com/geko_ohoshisama']),
 'circle-frenchletter': ('confirmed', 'https://x.com/pedori3', None, '藤崎ひかり⋆˙⟡ 3日目 東７ Ａ21ab', ['https://x.com/pedori3']),
 'circle-horizontal-world': ('confirmed', 'https://x.com/kinnotamadx', 'https://x.com/kinnotamadx/status/2118617949649199259', '◎貴方のサークル「Horizontal World」は、木曜日 東地区 東７ホール Ａ22ab に配置されました。 冬コミ受かりました。', ['https://x.com/kinnotamadx']),
 'circle-zip': ('confirmed', 'https://x.com/moetake', None, '萌木原ふみたけ＠C109 3日目 東７Ａ41ab', ['https://x.com/moetake']),
 'circle-nise-midi-doronokai': ('not-found', 'https://x.com/ishi_kei', None, '', []),  # suspended
 'circle-second-color': ('not-found', 'https://x.com/typhtn', None, '', []),  # suspended
 'circle-tenkirin': ('confirmed', 'https://x.com/xxtenkirinxx', None, '天気輪/甘露アメ🔞3日目東7 Ａ48ab', ['https://x.com/xxtenkirinxx']),
 'circle-seika-kairaku-shoten': ('confirmed', 'https://x.com/glanblue_0079', 'https://x.com/glanblue_0079/status/2118655462874943668', 'コミケ当選しました！ 黒ラバー触手服レズセ悪堕ち本持って行きます（なんだそれ！？） ◎貴方のサークル「聖華快楽書店」は、木曜日 東地区 東２ホール ツ53b に配置されました。', ['https://x.com/glanblue_0079']),
 'circle-nyuu-koubou': ('confirmed', 'https://x.com/nyu7nyu', 'https://x.com/nyu7nyu/status/2118687322292232220', 'コミケ受かりました！\u3000 ３日目\u3000東２ホール\u3000テ01abです！ よろしくお願いいたします！！', ['https://x.com/nyu7nyu']),
 'circle-yamanashi-musume': ('confirmed', 'https://x.com/shituzhi', None, 'シツジ🦖木曜日 東地区 東２ホール ナ02ab', ['https://x.com/shituzhi']),
 'circle-aomizuan': ('confirmed', 'https://x.com/ti_jiyuugyou', None, '青水庵@31日東1オ03a', ['https://x.com/ti_jiyuugyou']),
 'circle-kaminendo-corp': ('confirmed', 'https://x.com/akazawared', 'https://x.com/akazawared/status/2118620592748576899', '「KAMINENDO.CORP」は、木曜日 東地区 東２ホール ス23ab に配置されました。 8年ぶりの冬コミ参加になります！', ['https://x.com/akazawared']),
 'circle-cior': ('confirmed', 'https://x.com/Cior2014', 'https://x.com/Cior2014/status/2118618586239680933', '◎貴方のサークル「Cior」は 木曜日 東地区 東１ホール ウ46ab に配置されました。 スペース頂きました、ありがとうございます！', ['https://x.com/Cior2014']),
 'circle-shakestyle': ('confirmed', 'https://x.com/shake_st', None, 'ShAKe🐤C109 3日目 ヌ-02a', ['https://x.com/shake_st']),
 'circle-usotsukiya': ('confirmed', 'https://x.com/U_S_O', 'https://x.com/U_S_O/status/2118617359854535031', '◎貴方のサークル「嘘つき屋」は、木曜日 東地区 東１ホール ウ07ab に配置されました。 冬コミ受かりました～！✌️', ['https://x.com/U_S_O']),
 'circle-j9-kagekidan': ('confirmed', 'https://x.com/JAKE_jsck', 'https://x.com/JAKE_jsck/status/2118664352354197925', 'J9歌劇団、冬コミ 3日目(木)東1ホール ウ49abです。', ['https://x.com/JAKE_jsck']),
 'circle-ssb': ('confirmed', 'https://x.com/maririso', None, 'まりりん🍆3日目(木)・東2・ス-32b', ['https://x.com/maririso']),
 'circle-nosebleed': ('not-found', 'https://x.com/Miyamoto_Issa', None, '', ['https://x.com/Miyamoto_Issa']),
 'circle-chocolate-ichiha-moka': ('confirmed', 'https://x.com/ichimoka', None, '一葉モカ🔞1日目ア16】3日目ス09】冬コミ', ['https://x.com/ichimoka']),
}
for it in items:
    chk = X_CHECK.get(it["id"])
    if not chk:
        continue
    status, prof, post, quote, extra = chk
    for u in extra:
        if u not in it["links"]:
            it["links"].append(u)
    if status != "confirmed":
        continue
    it["source"] = {"confidence": "confirmed", "checkedOn": "2026-12-20",
                    "urls": [post or prof] + [u for u in it["source"]["urls"] if u != (post or prof)]}
    own = f"Own X: 「{quote}」" if quote else "Own X confirms the space"
    it["notes"] = f"{it['notes']}. {own}" if it["notes"] else own

# Circle names found in the circles' own X posts on 2026-12-23 for entries that only had a
# pen name: id -> (circle name, post, quote). The pen name moves to author.
CIRCLE_NAMES = {
 'circle-jovejun': ('じゃじゅじょ', 'https://x.com/JoveJun/status/2118615445599305922', '◎貴方のサークル「じゃじゅじょ」は、木曜日 東地区 東２ホール ス05ab に配置されました。'),
 'circle-toku-dosukebe': ('でんきねこ', 'https://x.com/toku_dosukebe/status/2118665225067208910', '◎貴方のサークル「でんきねこ」は、木曜日 東地区 東１ホール シ60a に配置されました。'),
 'circle-sq-kyomu': ('冷凍カフェテラス', 'https://x.com/sq_kyomu/status/2118675514290508070', '◎貴方のサークル「冷凍カフェテラス」は、火曜日 東地区 東２ホール タ45b に配置されました。 ◎貴方のサークル「冷凍カフェテラス」は、木曜日 東地区 東７ホール Ｈ01b に配置されました。'),
 'circle-mega-muska': ('metu', 'https://x.com/mega_muska/status/2119717637085429965', 'あなたのサークル「metu」は、コミックマーケット109で「木曜日 東地区 “サ”ブロック－37a (東１ホール)」に配置されました！コミケWebカタログにてサークル情報ページ公開中です！ https://webcatalog-auth.circle.ms/Perma/Circle/10506008/ #C109Web…'),
 'circle-osunudesu': ('おすぬ屋', 'https://x.com/Osunudesu/status/2118616470687305898', '◎貴方のサークル「おすぬ屋」は、木曜日 東地区 東２ホール ナ10b に配置されました。'),
 'circle-mitarashikousei': ('みたらし倶楽部', 'https://x.com/mitarashikousei/status/2118647196971405487', 'あなたのサークル「みたらし倶楽部」は、コミックマーケット109で「木曜日 西地区 “あ”ブロック－37ab (西２ホール)」に配置されました！'),
 'circle-creamiyabi-0303': ('砂肝ショートケーキ', 'https://x.com/creamiyabi_0303/status/2118645084149424416', 'あなたのサークル「砂肝ショートケーキ」は、コミックマーケット109で「木曜日 西地区 “て”ブロック－06ab (西１ホール)」に配置されました！コミケWebカタログにてサークル情報ページ公開中です！ https://webcatalog-auth.circle.ms/Perma/Circle/10479114/ #C…'),
 'circle-sirokuma-shake': ('北極大陸', 'https://x.com/sirokuma_shake/status/2118619169860317592', '◎貴方のサークル「北極大陸」は、木曜日 西地区 西１ホール め70ab に配置されました。'),
 'circle-ijnw': ('ももみゃー部', 'https://x.com/_ijnw/status/2118615848529351066', '◎貴方のサークル「ももみゃー部」は、木曜日 東地区 東１ホール サ12a に配置されました。'),
 'circle-tamagonoumami': ('煮卵御膳', 'https://x.com/tamagonoumami/status/2118622611693601238', '◎貴方のサークル「煮卵御膳」は、木曜日 東地区 東２ホール テ53a に配置されました。'),
 'circle-hokuwasu': ('ホクロを忘れるな.', 'https://x.com/hokuwasu/status/2118623670298169690', '◎貴方のサークル「ホクロを忘れるな.」は、木曜日 東地区 東１ホール カ55b に配置されました。'),
 'circle-kisa-kishowto': ('稀少灯', 'https://x.com/KIsa_kishowto/status/2118647932618711105', 'あなたのサークル「稀少灯」は、コミックマーケット109で「木曜日 東地区 “Ｕ”ブロック－17b (東７ホール)」に配置されました！'),
 'circle-7thslv': ('純銀星', 'https://x.com/7thslv/status/2118626036648915087', '◎貴方のサークル「純銀星」は、木曜日 東地区 東２ホール ヌ01b に配置されました。'),
 'circle-amidosansyoku': ('乙女気分', 'https://x.com/amidosansyoku/status/2118615520740270197', '◎貴方のサークル「乙女気分」は、木曜日 東地区 東１ホール ウ01ab に配置されました。'),
 'circle-gomieros': ('流刑地', 'https://x.com/gomieros/status/2118672847275192424', '◎貴方のサークル「流刑地」は、木曜日 東地区 東２ホール テ08b に配置されました。'),
 'circle-namakomoon': ('海のあとりえ', 'https://x.com/NamakoMoon/status/2118644585576780215', '◎貴方のサークル「海のあとりえ」は、木曜日 西地区 西１ホール な07ab に配置されました。'),
 'circle-sumiya103': ('furuike', 'https://x.com/sumiya103/status/2118618213454066033', '◎貴方のサークル「furuike」は、木曜日 東地区 東１ホール エ01b に配置されました。'),
 'circle-eight110': ('エイトビート', 'https://x.com/eight110/status/2118625305590137015', '貴方のサークル「エイトビート」は、木曜日 東地区 東１ホール カ30b に配置されました。'),
 'circle-taketatetakeya': ('竹立掛屋', 'https://x.com/taketatetakeya/status/2118624511952400769', '◎貴方のサークル「竹立掛屋」は、木曜日 西地区 西２ホール ち01a に配置されました。'),
 'circle-toin-oekaki': ('いーといん', 'https://x.com/toin_oekaki/status/2118651536398315686', '◎あなたのサークル「いーといん」は、コミックマーケット109で「木曜日 東地区 “キ” ブロック 52ab(東1ホール)」に配置されました！'),
 'circle-muronagachashu': ('ハイブリッド事務室', 'https://x.com/muronagachashu/status/2118684202216644840', '◎貴方のサークル「ハイブリッド事務室」は、木曜日 東地区 東１ホール キ13a に配置されました。'),
 'circle-oosawarasadao': ('んほぉおおおぉおおおおおおお', 'https://x.com/oosawarasadao/status/2118678343717707893', 'あなたのサークル「んほぉおおおぉおおおおおおお」は、コミックマーケット109で「木曜日 東地区 “ア”ブロック－56ab (東２ホール)」に配置されました！'),
 'circle-bouzu220': ('しっとりボウズ', 'https://x.com/bouzu220/status/2118626427914625370', '◎貴方のサークル「しっとりボウズ」は、木曜日 東地区 東２ホール テ22b に配置されました。'),
 'circle-antyobi0720': ('砂丘将軍', 'https://x.com/antyobi0720/status/2119812160503402627', '◎貴方のサークル「砂丘将軍」は、木曜日 東地区 東１ホール ク18b に配置されました。'),
 'circle-chinetsu15': ('全自動下ネタ製造マシーン', 'https://x.com/chinetsu15/status/2118678642201149756', '◎貴方のサークル「全自動下ネタ製造マシーン」は、木曜日 東地区１東１ホールカ38abに配置されました。'),
 'circle-huwahuwa-raidou': ('ふわふわらいどう', 'https://x.com/huwahuwa_raidou/status/2118619295253143946', 'あなたのサークル「ふわふわらいどう」は、コミックマーケット109で「木曜日 東地区 “Ｊ”ブロック－13a (東７ホール)」に配置されました！コミケWebカタログにてサークル情報ページ公開中です！ https://webcatalog-auth.circle.ms/Perma/Circle/10455746/ #C10…'),
 'circle-eruuman': ('えるうなぎ', 'https://x.com/eruuman/status/2118631321169985799', '◎貴方のサークル「えるうなぎ」は、木曜日 東地区 東１ホール オ06a に配置されました。'),
 'circle-enjigen': ('ENJI', 'https://x.com/enjiGEN/status/2118618567436574836', '◎貴方のサークル「ENJI」は、木曜日 東地区 東１ホール サ25ab に配置されました。'),
 'circle-chirong559': ('MCR', 'https://x.com/chirong559/status/2118666345877504204', 'あなたのサークル「MCR」は、コミックマーケット109で「木曜日 東地区 “テ”ブロック－14b (東２ホール)」に配置されました！'),
 'circle-noripachidead': ('ジャックとニコルソン', 'https://x.com/noripachidead/status/2118630190993777022', 'あなたのサークル「ジャックとニコルソン」は、コミックマーケット109で「木曜日 東地区 “ウ”ブロック－05b (東１ホール)」に配置されました！コミケWebカタログ： https://webcatalog-auth.circle.ms/Perma/Circle/10127408/ #C109WebCatalog'),
 'circle-kuutamo19': ('MOONPIE FACTORY', 'https://x.com/KUUTAMO19/status/2118640674396676519', '◎貴方のサークル「MOONPIE FACTORY」は、木曜日 東地区 東１ホール シ59b に配置されました。'),
 'circle-kon-morishima': ('紺色ドロップス', 'https://x.com/kon_morishima/status/2118683507228836133', '◎貴方のサークル「紺色ドロップス」は、木曜日 東地区 東２ホール ト31ab に配置されました。'),
 'circle-yumemi-teer2': ('ゆめのつづき', 'https://x.com/yumemi_teer2/status/2118616473925263609', '◎貴方のサークル「ゆめのつづき」は、木曜日 東地区 東２ホール ナ23a に配置されました。'),
 'circle-wantan-meo': ('雲呑めお', 'https://x.com/wantan_meo/status/2118635358267293822', '◎貴方のサークル「雲呑めお」は、木曜日 東地区 東２ホール ス30ab に配置されました。'),
 'circle-piratescat01': ('パイレーツキャット', 'https://x.com/piratescat01/status/2119026265235595290', '◎貴方のサークル「パイレーツキャット」は、コミックマーケット109で「木曜日 東地区 ス ブロック-28ab(東1ホール)」に配置されました！'),
 'circle-yzh-mogumogu': ('ゆずや', 'https://x.com/yzh_mogumogu/status/2118625705475047769', '◎貴方のサークル「ゆずや」は、木曜日 東地区 東２ホール ス08b に配置されました。'),
 'circle-circle-nananana': ('なななな', 'https://x.com/circle_nananana/status/2118825868667818303', 'あなたのサークル「なななな」は、コミックマーケット109で「木曜日 東地区 “キ”ブロック－12b (東１ホール)」に配置されました！コミケWebカタログにてサークル情報ページ公開中です！ https://webcatalog.circle.ms/Circle/Map/24015997/1 #C109WebCatalo…'),
 'circle-bonnie-3404': ('仔馬牧場', 'https://x.com/bonnie_3404/status/2118622029893239174', '◎貴方のサークル「仔馬牧場」は、木曜日 東地区 東１ホール ウ08ab に配置されました。'),
 'circle-themidnight': ('夜のバンド', 'https://x.com/TheMidnight/status/2125475899403587940', 'あなたのサークル「夜のバンド」は、コミックマーケット109で「木曜日 東地区 “ク”ブロック－15ab (東１ホール)」に配置されました！コミケWebカタログにてサークル情報ページ公開中です！ https://webcatalog-auth.circle.ms/Perma/Circle/10374295/ #C109W…'),
 'circle-satoumogumogu': ('Sugar Eats', 'https://x.com/satoumogumogu/status/2118639264527270283', '◎貴方のサークル「Sugar Eats」は、木曜日 東地区 東１ホール ク55ab に配置されました。'),
 'circle-ayameshoubu': ('シンセカイセット', 'https://x.com/ayameshoubu/status/2118709802306306190', 'あなたのサークル「シンセカイセット」は、コミックマーケット109で「木曜日 東地区 “エ”ブロック－54ab (東１ホール)」に配置されました！コミケWebカタログにてサークル情報ページ公開中です！'),
 'circle-purin-eromanga': ('バケツプリン', 'https://x.com/purin_eromanga/status/2118634926824452097', 'あなたのサークル「バケツプリン」は、コミックマーケット109で「木曜日 東地区 “カ”ブロック－54a (東１ホール)」に配置されました！コミケWebカタログにてサークル情報ページ公開中です！'),
 'circle-kappa-kptr': ('シーサイド協会', 'https://x.com/kappa_kptr/status/2118621522453762464', '◎貴方のサークル「シーサイド協会」は、木曜日 西地区 西１ホール ふ31b に配置されました。'),
 'circle-pkenshiq': ('はらけん誌', 'https://x.com/pkenshiq/status/2118624500162211934', '貴方のサークル「はらけん誌」は、木曜日 西地区 西２ホール そ23ab に配置されました。'),
 'circle-ku-re-ha': ('@ KU_RE_HA', 'https://x.com/KU_RE_HA/status/2118679286173557150', '◎貴方のサークル「@ KU_RE_HA」は、木曜日 西地区 西２ホール さ27a に配置されました。'),
 'circle-power-pengin': ('すけべ発電所', 'https://x.com/power_pengin/status/2118661176309735725', '◎貴方のサークル「すけべ発電所」は、木曜日 東地区 東２ホール ナ03b に配置されました。'),
 'circle-enji-works': ('タイムトリップ', 'https://x.com/enji_works/status/2118616073390153881', '◎貴方のサークル「タイムトリップ」は、木曜日 西地区 西２ホール し13ab に配置されました。'),
 'circle-railgunky': ('ぺったごった', 'https://x.com/RailgunKy/status/2118664856928944376', '◎貴方のサークル「ぺったごった」は、木曜日 西地区 西１ホール ふ10ab に配置されました。'),
 'circle-iamtaddd': ('頑張れ田手川君２号', 'https://x.com/iamtaddd/status/2123718212688966063', 'あなたのサークル「頑張れ田手川君２号」は、コミックマーケット109で「木曜日 東地区 “ナ”ブロック－44b (東２ホール)」に配置されました！コミケWebカタログにてサークル情報ページ公開中です！ https://webcatalog.circle.ms/Circle/Map/24001069/1 #C109WebC…'),
 'circle-udonalium': ('おうどん屋さん', 'https://x.com/udonalium/status/2118653104774406396', '◎貴方のサークル「おうどん屋さん」は、木曜日 西地区 西２ホール そ27b に配置されました。'),
 'circle-piyopoyo8': ('piyopoyo', 'https://x.com/piyopoyo8/status/2118641299419172896', 'あなたのサークル「piyopoyo」は、コミックマーケット109で「木曜日 東地区 “ウ”ブロック－27ab (東１ホール)」に配置されました！'),
 'circle-i-kitsugi': ('きつぎの星', 'https://x.com/i_kitsugi/status/2119355864209588573', '🙌あなたのサークル「きつぎの星」は、C109で「木曜日 東地区 “チ”ブロック－06a (東２ホール)」に配置されました！🙌'),
 'circle-gggrande': ('ぐらんでサイズ', 'https://x.com/gggrande/status/2118614638871072814', '◎貴方のサークル「ぐらんでサイズ」は、木曜日 東地区 東１ホール ケ25bに配置されました。'),
 'circle-eraraema': ('AMAM', 'https://x.com/eraraema/status/2118636626792595701', 'あなたのサークル「AMAM」は、コミックマーケット109で「木曜日 東地区 “カ”ブロック－60ab (東１ホール)」に配置されました！'),
 'circle-14kkk3': ('山紺屋', 'https://x.com/14kkk3/status/2118615075628212610', '◎貴方のサークル「山紺屋」は、木曜日 東地区 東１ホール コ45ab に配置されました。'),
 'circle-chewinggom': ('ごむはち', 'https://x.com/chewinggom/status/2118616561225453884', '◎貴方のサークル「ごむはち」は、木曜日 東地区 東１ホール キ42a に配置されました。'),
 'circle-tlandolt69': ('Tランドルト', 'https://x.com/Tlandolt69/status/2118616785901723876', '◎貴方のサークル「Tランドルト」は、木曜日 東地区 東１ホール シ30a に配置されました。'),
 'circle-bukky-kancolle': ('2D→ays', 'https://x.com/bukky_kancolle/status/2118618719299793232', '◎貴方のサークル「2D→ays」は、木曜日 西地区 西２ホール た14ab に配置されました。'),
 'circle-kaiman-800': ('カイマンSB', 'https://x.com/Kaiman_800/status/2118635109436006537', 'あなたのサークル「カイマンSB」は、コミックマーケット109で「木曜日 東地区 “エ”ブロック－06a (東１ホール)」に配置されました！コミケWebカタログにてサークル情報ページ公開中です！ https://webcatalog-auth.circle.ms/Perma/Circle/10457632/ #C109W…'),
 'circle-miku7zu7': ('薺屋本舗', 'https://x.com/miku7zu7/status/2118679046724997183', '◎貴方のサークル「薺屋本舗」は、木曜日 東地区 東２ホール ス01a に配置されました。https://webcatalog.circle.ms/Circle/Map/24003578/1 #C109WebCatalog'),
 'circle-sensiya-sensya': ('恋紙屋', 'https://x.com/sensiya_sensya/status/2118615913243271528', '◎貴方のサークル「恋紙屋」は、木曜日 西地区 西１ホール つ11ab に配置されました。'),
 'circle-dishwasher1910': ('DISHWASHER1910', 'https://x.com/Dishwasher1910/status/2118657063446511981', 'あなたのサークル「DISHWASHER1910」は、木曜日 東地区 東７ホール Ａ01ab に配置されました。'),
 'circle-rinaka-moruchi': ('モルんち', 'https://x.com/rinaka_moruchi/status/2118662792681320666', '◎貴方のサークル「モルんち」は、木曜日 東地区 東２ホール ス38a に配置されました🥳🥳'),
 'circle-onmo37': ('しのクマ商店街', 'https://x.com/ONMO37/status/2118620056271888431', '◎貴方のサークル「しのクマ商店街」は、木曜日 東地区 東１ホール ク51ab に配置されました。'),
 'circle-yue-niconico': ('タナバタミルキーウェイ', 'https://x.com/yue_niconico/status/2118633792915255544', '◎貴方のサークル「タナバタミルキーウェイ」は、木曜日 東地区 東１ホール キ08a に配置されました。'),
 'circle-knhouuuuu': ("Kanon'sNovember", 'https://x.com/KNHouuuuu/status/2118618184328847806', "あなたのサークル「Kanon'sNovember」は、コミックマーケット109で「木曜日 東地区 “Ｅ”ブロック－09b (東７ホール)」に配置されました！"),
 'circle-nk-s-m383838': ('えっぐぷらんと', 'https://x.com/nk_s_m383838/status/2118618462562271329', '◎貴方のサークル「えっぐぷらんと」は、木曜日 東地区 東１ホール キ51a に配置されました。'),
 'circle-butachang-zatu': ('キレイナブタ', 'https://x.com/butachang_zatu/status/2118678698794901954', '◎貴方のサークル「キレイナブタ」は、木曜日 東地区 東２ホール チ07b に配置されました。'),
 'circle-poron53': ('こねこ組', 'https://x.com/poron53/status/2118631096267255928', 'あなたのサークル「こねこ組」は、コミックマーケット109で「木曜日 東地区 “ニ”ブロック－37a (東2ホール)」に配置されました！'),
 'circle-gyozababy-0214': ('餃子部支店', 'https://x.com/GyozaBaby_0214/status/2118636110624784538', 'あなたのサークル「餃子部支店」は、コミックマーケット109で「木曜日 東地区 “Ｐ”ブロック－02b (東７ホール)」に配置されました！'),
 'circle-haishima-lov': ('零式ハンマー', 'https://x.com/haishima_LoV/status/2119370848104837355', 'あなたのサークル「零式ハンマー」は、コミックマーケット109で「木曜日 東地区 “ニ”ブロック－58a (東２ホール)」に配置されました！'),
 'circle-kitiroku': ('第６基地', 'https://x.com/kitiroku/status/2135291831244165526', 'あなたのサークル「第６基地」は、コミックマーケット109で「木曜日 東地区 “ウ”ブロック－38b (東１ホール)」に配置されました！コミケWebカタログにてサークル情報ページ公開中です！ https://webcatalog-auth.circle.ms/Perma/Circle/10128934/ #C109Web…'),
 'circle-zekkyon': ('TKSpower', 'https://x.com/zekkyon/status/2118617244192415812', '◎貴方のサークル「TKSpower」は、木曜日 東地区 東３ホール ア58b に配置されました。'),
 'circle-lealorg': ('アイソカーブ', 'https://x.com/lealorg/status/2118660641842245801', '◎貴方のサークル「アイソカーブ」は、木曜日 東地区 東１ホール カ31a に配置されました。'),
 'circle-noize-ip': ('禍葬現実', 'https://x.com/noize_ip/status/2118669870493782147', '◎貴方のサークル「禍葬現実」は 木曜日 東地区 東７ホール Ｉ22b に 配置されました。'),
 'circle-yumobi18': ('ゆもび', 'https://x.com/yumobi18/status/2118650639865790867', 'あなたのサークル「ゆもび」は、コミックマーケット109で「木曜日 東地区 “サ”ブロック－24b (東１ホール)」に配置されました！'),
 'circle-rei-9146': ('Second Bloom', 'https://x.com/Rei_9146/status/2118632602647306437', '◎貴方のサークル「Second Bloom」は、木曜日 西地区 西２ホール“し”ブロック－06b に配置されました！'),
 'circle-aisumo-chi': ('あいすもちもち', 'https://x.com/aisumo_chi/status/2118661811633631423', '◎貴方のサークル「あいすもちもち」は、「木曜日 東地区 “カ”ブロック－34a (東１ホール)」に配置されました。'),
 'circle-41yonjuichi': ('Lv.41', 'https://x.com/41yonjuichi/status/2118617362169741549', '◎貴方のサークル「Lv.41」は、木曜日 東地区 東１ホール ク08b に配置されました。'),
 'circle-shugabito': ('熟成角砂糖', 'https://x.com/shugabito/status/2118615021857255818', '◎貴方のサークル「熟成角砂糖」は、木曜日 東地区 東７ホール Ｓ23b に配置されました。'),
 'circle-wu-wu-l': ('はなまる屋', 'https://x.com/wu_wu_l/status/2118652874251239859', 'あなたのサークル「はなまる屋」は、コミックマーケット109で「木曜日 東地区 “ト”ブロック－37b (東２ホール)」に配置されました！当選しました✨️完成まで頑張ります！'),
 'circle-flydish1154r994': ('ふらいでぃっしゅ', 'https://x.com/flydish1154r994/status/2118938897426366769', '貴方のサークル「ふらいでぃっしゅ」は、木曜日 東地区 東２ホール ス10b に配置されました。'),
 'circle-ririri-draw': ('サークルRiRiRi', 'https://x.com/RiRiRi_draw/status/2118645797223051448', 'あなたのサークル「サークルRiRiRi」は、コミックマーケット109で「木曜日 東地区 “Ｂ”ブロック－46a (東７ホール)」に配置されました！コミケWebカタログにてサークル情報ページ公開中です！'),
 'circle-masochist-high': ('マゾヒスト・ハイ', 'https://x.com/masochist_high/status/2118640350847967295', '◎貴方のサークル「マゾヒスト・ハイ」は、木曜日 東地区 東２ホール テ41ab に配置されました。'),
 'circle-echigooriman': ('おにぎりとおかず', 'https://x.com/echigooriman/status/2118616293029109884', '◎貴方のサークル「おにぎりとおかず」は、木曜日 東地区 東１ホール オ28b に配置されました。'),
 'circle-tsukunendo': ('ウソノキ', 'https://x.com/tsukunendo/status/2118621876503351593', '◎貴方のサークル「ウソノキ」は、木曜日 東地区 東２ホール ナ10a に配置されました。'),
 'circle-araidokagiri': ('BAKAYARO', 'https://x.com/araidokagiri/status/2118853114568884433', '◎貴方のサークル「BAKAYARO」は、木曜日 西地区 西１ホール め66ab に配置されました。'),
 'circle-motochan01': ('にゅんたろ商店', 'https://x.com/motochan01/status/2118652880748229044', 'あなたのサークル「にゅんたろ商店」は、「木曜日 東地区 “ト”ブロック－15a (東２ホール)」に配置されました！'),
 'circle-nekojima4040': ('ねこらぶらん堂', 'https://x.com/nekojima4040/status/2118654711712850188', 'あなたのサークル「ねこらぶらん堂」は、コミックマーケット109で「木曜日 東地区 “チ”ブロック－08a (東２ホール)」に配置されました！'),
 'circle-earosoligt': ('ぞるそるサポート', 'https://x.com/earosoligt/status/2119019951889813922', 'あなたのサークル「ぞるそるサポート」は、コミックマーケット109で「木曜日 東地区 “キ”ブロック－41b (東１ホール)」に配置されました！'),
 'circle-wakura081': ('GC団', 'https://x.com/wakura081/status/2118626052939628612', '◎貴方のサークル「GC団」は、木曜日 東地区 東７ホール Ａ32a に配置されました。'),
 'circle-amagi-shino': ('Beeぷらねっと', 'https://x.com/amagi_shino/status/2118647351204282814', 'あなたのサークル「Beeぷらねっと」は、コミックマーケット109で「木曜日 西地区 “そ”ブロック－28ab (西２ホール)」に配置されました！'),
 'circle-tgnanao': ('七尾重工2', 'https://x.com/TGnanao/status/2118640003958128855', '◎あなたのサークル「七尾重工」は、コミックマーケット109で「火曜日 東地区 “ス”ブロック－04a (東２ホール)」に配置されました！ ◎あなたのサークル「七尾重工2」は、コミックマーケット109で「木曜日 東地区 “Ｈ”ブロック－14b'),
 'circle-carpsukidayo': ('吉本arena', 'https://x.com/carpsukidayo/status/2118628454304555204', '◎貴方のサークル「吉本arena」は、木曜日 東地区 東１ホール ク24ab に配置されました。'),
 'circle-virustink': ('なんだそのパンツは…', 'https://x.com/virustink/status/2118859329587872014', 'あなたのサークル「なんだそのパンツは…」は、コミックマーケット109で「木曜日 東地区 “カ”ブロック－44a (東１ホール)」に配置されました！'),
 'circle-kanbaratouyo': ('ワイドな飲み口', 'https://x.com/kanbaratouyo/status/2118623074170118236', '◎貴方のサークル「ワイドな飲み口」は、木曜日 東地区 東１ホール オ35b に配置されました。'),
 'circle-eight-tohyama': ('08BASE', 'https://x.com/eight_tohyama/status/2118659367050653981', '◎貴方のサークル「08BASE」は、木曜日 東地区 東１ホール ウ44ab に配置されました。'),
 'circle-yohsyu': ('陽州庵', 'https://x.com/yohsyu/status/2118645603404304520', '◎貴方のサークル「陽州庵」は、木曜日 東地区 東１ホール エ11b に配置されました。'),
 'circle-ikaikamushi': ('ゲソワーム', 'https://x.com/ikaikamushi/status/2119492586100727819', '◎貴方のサークル「ゲソワーム」は、木曜日 東地区 東１ホール サ05a に配置されました。よろ。'),
 'circle-rerotas4545': ('Lotus Premium', 'https://x.com/rerotas4545/status/2118615730367443142', '◎貴方のサークル「Lotus Premium」は、木曜日 東地区 東１ホール シ44a に配置されました。'),
 'circle-uba-left': ('音速うばぐるま', 'https://x.com/uba_left/status/2118626117653307598', '◎貴方のサークル「音速うばぐるま」は、木曜日 東地区 東１ホール キ30a に配置されました。'),
 'circle-onikenteitoku': ('ルーボスイラ', 'https://x.com/onikenteitoku/status/2118617005997838746', '◎貴方のサークル「ルーボスイラ」は、木曜日 東地区 東２ホール ト07b に配置されました。'),
}

for it in items:
    if it["id"] not in CIRCLE_NAMES:
        continue
    circle, post, quote = CIRCLE_NAMES[it["id"]]
    it["author"] = it["author"] or it["name"]
    it["name"] = circle
    it["notes"] = it["notes"].replace(" Circle name unknown; pen name used.", "").replace("Circle name unknown; pen name used. ", "")
    it["notes"] += f" Circle name from own X post: 「{quote}」"
    prof = post.split("/status/")[0]
    it["links"] += [u for u in (prof, post) if u not in it["links"]]
    it["source"] = {"confidence": "confirmed", "checkedOn": "2026-12-23",
                    "urls": [post] + [u for u in it["source"]["urls"] if u != post]}

# A second X account posting the same space (no circle name in the post we could read).
for it in items:
    if it["id"] == "circle-uniunipiano":
        it["links"] += ["https://x.com/ohokoreyabe1919", "https://x.com/ohokoreyabe1919/status/2118862499395338390"]
        it["notes"] += " A second account, ウニピアノ君 (@ohokoreyabe1919), posts: 「木曜日 東地区 東7ホール M02b に配置」"

# Two X accounts of one circle at one space (e.g. a main and an R18 account): keep one
# entry, carry the other account's links over, and drop the duplicate.
SAME_CIRCLE = {"circle-nrnoir0419-18": "circle-nr-doujin", "circle-wakuradosukebe": "circle-wakura081"}
by_id = {it["id"]: it for it in items}
for drop, keep in SAME_CIRCLE.items():
    d, k = by_id[drop], by_id[keep]
    assert d["where"] == k["where"], (drop, keep)
    k["links"] += [u for u in d["links"] if u not in k["links"]]
    k["tags"] += [t for t in d["tags"] if t not in k["tags"]]
    k["notes"] += f" Same circle as the X account {d['links'][0].rsplit('/', 1)[-1]} (also 「{d['name']}」 at {d['where']}), merged."
items[:] = [it for it in items if it["id"] not in SAME_CIRCLE]

# Items re-checked after their section was written (date of the newest source read).
CHECKED = {"cos-enako": "2026-12-22", "circle-j9-kagekidan": "2026-12-23", "circle-uniunipiano": "2026-12-23"}
for it in items:
    if it["id"] in CHECKED:
        it["source"]["checkedOn"] = CHECKED[it["id"]]

# ---- Circles the group added by hand (its full list, 2026-12-23, D29) ----
# (id, name, where, handle, own X text giving the space, extra tags)
# No own text = the space is only in the group's list so far, so it is unverified.
GROUP_ADDED = [
 ("iyapan40", "40原", "西ひ18ab", "iyapan40", "40原@３日目西１ 【ひ18ab】", ()),
 ("higashigate", "ひがしもん", "東カ13a", "higashigate", "🔞ひがしもん C109三日目東1カ‐13a", ("adult",)),
 ("morimiva", "森宮缶", "東ス34b", "morimiva", "森宮缶🔞3日目東ス34b", ("adult",)),
 ("onkyu99", "オンキュウ", "東ト50ab", "onkyu99", None, ("adult",)),
 ("ed-su31a", "ED", "東ス31a", None, None, ("adult",)),
 ("tsuzuri-su32a", "綴り", "東ス32a", None, None, ()),
 ("maejima-te20a", "前島 龍", "東テ20a", None, None, ("adult",)),
 ("akadashi-m01b", "赤だし", "東M01b", None, None, ()),
]
for sid, name, where, handle, own, tags in GROUP_ADDED:
    links = [f"https://x.com/{handle}"] if handle else []
    if own:
        notes = f"X display name via api.fxtwitter.com on 2026-12-23. Circle name unknown; pen name used. Own X: 「{own}」"
    elif handle:
        notes = "Space from the group's own list (2026-12-23); the X profile doesn't show it. Check before going."
    else:
        notes = "Space from the group's own list (2026-12-23); no public source found yet. Check before going."
    add("circle-" + sid, "circle", name, where, author=name, tags=tags, notes=notes, links=links,
        conf="confirmed" if own else "unverified")
    items[-1]["source"]["checkedOn"] = "2026-12-23"

# The group's own C109 Day 3 must list (owner's call, D27): these start in My list as Must
# for everyone who loads the candidates. Everything else stays a browse-only candidate (D10).
GROUP_MUST = [
 'circle-anmitsu-yomogitei',
 'circle-calm-white',
 'circle-mignon-works',
 'circle-pasdar-mt02',
 'circle-kinokonomi',
 'circle-fatalpulse',
 'circle-amidosansyoku',
 'circle-kosuke-haruhito',
 'circle-a-in-k',
 'circle-noripachidead',
 'circle-bonnie-3404',
 'circle-kesokeso-keso',
 'circle-curl-q',
 'circle-piyopoyo8',
 'circle-nikitan',
 'circle-rikosyegosub',
 'circle-unmspg',
 'circle-koza900',
 'circle-mashumaro-00',
 'circle-2t-pixiv',
 'circle-hirariconb',
 'circle-kitiroku',
 'circle-sakida',
 'circle-himuron',
 'circle-mokuyamahito23',
 'circle-eight-tohyama',
 'circle-cior',
 'circle-shiroyukimajima',
 'circle-tatsuwaipu-sub1',
 'circle-migi-haji',
 'circle-typentypen',
 'circle-afong-cp',
 'circle-sumiya103',
 'circle-kaiman-800',
 'circle-chochomi00',
 'circle-purumetal',
 'circle-yohsyu',
 'circle-gabugaburigabu',
 'circle-haiba-818',
 'circle-nehanyori',
 'circle-akiha55555',
 'circle-mmzm0904',
 'circle-shirasulatte',
 'circle-hakudak',
 'circle-mro-ol',
 'circle-kinntarou0917',
 'circle-tamadaheijun',
 'circle-nanokah2',
 'circle-kvpia1bn5yxs3iw',
 'circle-ayameshoubu',
 'circle-diisukehan',
 'circle-aranobu',
 'circle-wakutachisaki',
 'circle-aomizuan',
 'circle-eruuman',
 'circle-hiyoko-beam',
 'circle-yuta-3510',
 'circle-lesser-82',
 'circle-echigooriman',
 'circle-trinity-kyoudan',
 'circle-404-miyu',
 'circle-honshironikori',
 'circle-kanbaratouyo',
 'circle-kei8987',
 'circle-marrontorisu',
 'circle-pochin-taro',
 'circle-kafeore1059',
 'circle-sakemilin',
 'circle-fdghubuotsu',
 'circle-eight110',
 'circle-lealorg',
 'circle-flieger39207963',
 'circle-aisumo-chi',
 'circle-chinetsu15',
 'circle-2jimusubi',
 'circle-nether-melody',
 'circle-daitensi-mikari',
 'circle-virustink',
 'circle-kikurage42mq',
 'circle-natuiori',
 'circle-hgchagawa',
 'circle-purin-eromanga',
 'circle-hokuwasu',
 'circle-eraraema',
 'circle-yue-niconico',
 'circle-circle-nananana',
 'circle-muronagachashu',
 'circle-sukebe-aosuke',
 'circle-uba-left',
 'circle-turmixane',
 'circle-earosoligt',
 'circle-chewinggom',
 'circle-memememenome',
 'circle-nk-s-m383838',
 'circle-toin-oekaki',
 'circle-yukitochronicle',
 'circle-rage774',
 'circle-akisuke06080608',
 'circle-prsy3',
 'circle-41yonjuichi',
 'circle-gya-tei-r18',
 'circle-susu-nagi',
 'circle-themidnight',
 'circle-inchore',
 'circle-antyobi0720',
 'circle-kinata7',
 'circle-wato-oriue',
 'circle-carpsukidayo',
 'circle-higayukari2nd',
 'circle-anzu0130',
 'circle-onmo37',
 'circle-satoumogumogu',
 'circle-bangsom',
 'circle-gggrande',
 'circle-krohudeanna',
 'circle-kaede-momiji-sj',
 'circle-imomonono',
 'circle-14kkk3',
 'circle-usaginagomu',
 'circle-ekakiningen',
 'circle-keisei-yuan',
 'circle-mishiro-szk',
 'circle-nante-cotta2',
 'circle-basyo0320',
 'circle-ikaikamushi',
 'circle-ijnw',
 'circle-yumobi18',
 'circle-enjigen',
 'circle-norino-512',
 'circle-ruzi0005',
 'circle-mega-muska',
 'circle-thank-you-pain',
 'circle-onoros-2',
 'circle-tlandolt69',
 'circle-po-ro-ro-ka18',
 'circle-ep-yoshiki',
 'circle-napo-dojin-9233',
 'circle-hamachi-sakai',
 'circle-takezumi-ero',
 'circle-rerotas4545',
 'circle-gagarinblue',
 'circle-kawaisaw',
 'circle-kurogane9689',
 'circle-tarobaumu0413',
 'circle-doushoku',
 'circle-miyamotomuga',
 'circle-kuutamo19',
 'circle-toku-dosukebe',
 'circle-kuroo669',
 'circle-miku7zu7',
 'circle-ikuchan-kaoru',
 'circle-jovejun',
 'circle-yusaberry',
 'circle-yzh-mogumogu',
 'circle-flydish1154r994',
 'circle-momokumo',
 'circle-a-mezashi',
 'circle-erectman',
 'circle-nanagouki07',
 'circle-meme50',
 'circle-inushins',
 'circle-tmzr-ovo',
 'circle-yuusakura4242',
 'circle-kai-tomohiro',
 'circle-studiokwsk',
 'circle-piratescat01',
 'circle-wantan-meo',
 'circle-tukinowagamo',
 'circle-rinaka-moruchi',
 'circle-onedoo',
 'circle-ichinoseland2',
 'circle-syunichill',
 'circle-flanvia',
 'circle-eightman',
 'circle-kamishiki',
 'circle-patrietta',
 'circle-da-hootch',
 'circle-laminaria',
 'circle-sakula-yuki',
 'circle-oosawarasadao',
 'circle-garagara-manga3',
 'circle-yumanonnon',
 'circle-l-bucephalus',
 'circle-i-kitsugi',
 'circle-butachang-zatu',
 'circle-nekojima4040',
 'circle-agachixxxxx',
 'circle-uminoryooo',
 'circle-men-teru00',
 'circle-sasizume-s',
 'circle-ks-ks-k',
 'circle-nyuu-koubou',
 'circle-gomieros',
 'circle-chirong559',
 'circle-yotakanoyona',
 'circle-bouzu220',
 'circle-tsumetoro',
 'circle-torifune24',
 'circle-19llddkk',
 'circle-norinko',
 'circle-buchio-b',
 'circle-masochist-high',
 'circle-tamagonoumami',
 'circle-katsuragi710ka',
 'circle-nectar-2',
 'circle-onikenteitoku',
 'circle-23kisaragi-real',
 'circle-motochan01',
 'circle-kon-morishima',
 'circle-jahmakoto',
 'circle-wu-wu-l',
 'circle-suzu-kiri-n',
 'circle-ykttjam',
 'circle-posama-dayo',
 'circle-toilccc',
 'circle-takashima-0721',
 'circle-littlepencil11',
 'circle-yamanashi-musume',
 'circle-power-pengin',
 'circle-idure',
 'circle-tsukunendo',
 'circle-osunudesu',
 'circle-tree-man10',
 'circle-salt-coffee-art',
 'circle-katzeonl',
 'circle-nyankokaitou',
 'circle-yumemi-teer2',
 'circle-irutamikazako22',
 'circle-yojiroujp',
 'circle-turi-sasu',
 'circle-iamtaddd',
 'circle-otaso',
 'circle-poron53',
 'circle-haishima-lov',
 'circle-downfallwinter',
 'circle-yukikagerou',
 'circle-7thslv',
 'circle-shakestyle',
 'circle-onomiren00',
 'circle-olive9248',
 'circle-azegami392',
 'circle-zekkyon',
 'circle-oving',
 'circle-maidoll',
 'circle-dishwasher1910',
 'circle-organ70',
 'circle-akitahika44',
 'circle-neropaso',
 'circle-wakura081',
 'circle-dokuro-san',
 'circle-daiji-1031',
 'circle-ekakibit',
 'circle-washizutan2',
 'circle-instovdr',
 'circle-haruhisky1',
 'circle-ririri-draw',
 'circle-coupe50ch',
 'circle-neko1234567',
 'circle-nicoby0609',
 'circle-knhouuuuu',
 'circle-saltyacurry',
 'circle-huzeu1',
 'circle-218kalavinka',
 'circle-nr-doujin',
 'circle-dangan8083',
 'circle-sq-kyomu',
 'circle-tgnanao',
 'circle-tsuyoi-ketsuana',
 'circle-mine-gessyu',
 'circle-tangkeke2356',
 'circle-noize-ip',
 'circle-benzou-r18',
 'circle-hagi-waka',
 'circle-huwahuwa-raidou',
 'circle-uniunipiano',
 'circle-rucarachi',
 'circle-gyozababy-0214',
 'circle-beat-pop',
 'circle-tokuda101',
 'circle-shugabito',
 'circle-neonurara',
 'circle-cvatoshi',
 'circle-kisa-kishowto',
 'circle-yahiropoti',
 'circle-doyoufeellucky',
 'circle-sensiya-sensya',
 'circle-creamiyabi-0303',
 'circle-namakomoon',
 'circle-miyabi0907',
 'circle-namakura-noelle',
 'circle-iyashigorira12',
 'circle-railgunky',
 'circle-178tye',
 'circle-kappa-kptr',
 'circle-doshimash0',
 'circle-nn7amu',
 'circle-sola-syu',
 'circle-hitenkei',
 'circle-araidokagiri',
 'circle-akipeko',
 'circle-sirokuma-shake',
 'circle-jonsunk',
 'circle-mitarashikousei',
 'circle-magchomp8',
 'circle-aramachin',
 'circle-ku-re-ha',
 'circle-kuro293939',
 'circle-rei-9146',
 'circle-enji-works',
 'circle-pontazth3291',
 'circle-pkenshiq',
 'circle-udonalium',
 'circle-amagi-shino',
 'circle-bukky-kancolle',
 'circle-taketatetakeya',
 'circle-kuroabam',
 'circle-322yui3',
 'circle-puyocha',
 'circle-dekadekapokochi',
 'circle-ffkkdddd',
 'circle-freelovetown01',
 'circle-gothicrifuru',
 'circle-knknjktn',
 'circle-megumi-yakiniku',
 'circle-minori-chigusa',
 'circle-ningengokko24',
 'circle-sa-ra-na-mi',
 'circle-saiaku-devil',
 'circle-yamamoto-zen2',
 'circle-zyugoya',
 'circle-akaakaasahito',
 'circle-babylonmen',
 'circle-biya1024',
 'circle-docyacico',
 'circle-enokiyasan-q',
 'circle-himukai-k',
 'circle-kanikoro8',
 'circle-karkun369',
 'circle-kuse0201',
 'circle-manymanyrain',
 'circle-mappaninatta',
 'circle-mmarimo-v',
 'circle-pocky-factory',
 'circle-poriuretan-dayo',
 'circle-ribyuhki-nsfw',
 'circle-unkoteru',
 'circle-xiao-woo',
 'circle-yapon0',
 'circle-yugudora460',
 'corp-nikke',
 'corp-hoyoverse-stage',
 'corp-hoyoverse-shop',
]
missing = [i for i in GROUP_MUST if i not in {it["id"] for it in items}]
assert not missing, missing
for it in items:
    if it["id"] in GROUP_MUST:
        it["picked"] = True
        it["priority"] = 1
# The circles the group added by hand start in My list as Want (D29).
for it in items:
    if it["id"] in {"circle-" + g[0] for g in GROUP_ADDED}:
        it["picked"] = True
        it["priority"] = 2

ids = [i["id"] for i in items]
assert len(ids) == len(set(ids)), "duplicate ids"
out = {"schema": "targets/1", "event": "c109", "exportedAt": None,
       "note": "SEED from research on 2026-12-19, extended from circles' own X posts (2026-12-20, 2026-12-23) and their X display names (2026-12-22). Public candidates, bundled behind Load candidates (D4). Check 'likely'/'unverified' entries against the Webカタログ before the event.",
       "items": items}
with open(sys.argv[1], "w", encoding="utf-8", newline="\n") as fh:
    json.dump(out, fh, ensure_ascii=False, indent=1)
    fh.write("\n")
from collections import Counter
print(len(items), Counter(i["kind"] for i in items), Counter(i["source"]["confidence"] for i in items))
