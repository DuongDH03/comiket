import json, sys
sys.stdout.reconfigure(encoding="utf-8")
CHK = "2026-12-19"
LABO = "https://comicmarket-labo.com/c109/circle/"
items = []

def add(id, kind, name, where, *, nameAlt=None, author=None, hall=None, priority=2, tags=(), times=(), notes="", links=(), conf="likely", src=()):
    items.append({
        "id": id, "kind": kind, "name": name, "nameAlt": nameAlt, "author": author,
        "day": 3, "where": where, "hall": hall, "priority": priority,
        # D10: seed items are browse-only candidates; users pick their own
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
    notes='Series: ブルーアーカイブ, 艦これ. Post says 東2ホール, but block ス is in E1 per event.json; hall set to E1, check Own X: 「「しぐにゃん」は \U0001fa75木曜日 東地区 東2ホール  ス48ab\U0001fa75 に配置されました。」',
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
    notes='X display name (own profile), as indexed by web search on 2026-12-20. Seen via sotwe.com mirror; a search summary says its notice reads Thursday East ス-14b (East Hall 2). The circle writes 東2, but ス is an East 1 block in our block index (イ〜ス = E1) and in third-party guides; hall set as the circle states (E2). メメ屋 (@meme50) also writes 東ス17ab (東２). Two circles agree that ス is in 東2, so our blockIndex (ス = E1) may be wrong; check against the map PDF Own X: 「ミコジン@C109(木)東2-ス14b」 (Own X text as seen in a search index on 2026-12-20, not re-read live.)',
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
    notes='X display name/bio via api.fxtwitter.com on 2026-12-20. Bio: 「未成年はフォローしないでね🔞」. HALL CONFLICT: the circle writes (東２) for ス, while our blockIndex puts ス in E1. Hall set as the circle states; see the ミコジン/みじ屋 entry, which also says ス = 東2 Own X: 「メメ50●C109木曜東ス－17ab (東２)」',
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
 'circle-kamishiki': ('confirmed', 'https://x.com/Kamizuki_S1', 'https://x.com/Kamizuki_S1/status/2118617711479816413', '◎貴方のサークル「かみしき」は、木曜日 東地区 東２ホール ア46ab に配置されました。 冬コミ3日目、スペースいただきました🎉🎉', ['https://x.com/Kamizuki_S1']),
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
 'circle-j9-kagekidan': ('not-found', 'https://x.com/JAKE_jsck', None, '', ['https://x.com/JAKE_jsck']),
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

# Items re-checked after their section was written (date of the newest source read).
CHECKED = {"cos-enako": "2026-12-22"}
for it in items:
    if it["id"] in CHECKED:
        it["source"]["checkedOn"] = CHECKED[it["id"]]

ids = [i["id"] for i in items]
assert len(ids) == len(set(ids)), "duplicate ids"
out = {"schema": "targets/1", "event": "c109", "exportedAt": None,
       "note": "SEED from research on 2026-12-19, extended from circles' own X posts on 2026-12-20. Public candidates, bundled behind Load candidates (D4). Check 'likely'/'unverified' entries against the Webカタログ before the event.",
       "items": items}
with open(sys.argv[1], "w", encoding="utf-8", newline="\n") as fh:
    json.dump(out, fh, ensure_ascii=False, indent=1)
    fh.write("\n")
from collections import Counter
print(len(items), Counter(i["kind"] for i in items), Counter(i["source"]["confidence"] for i in items))
