"""Map the pinned OpenJLPT N5 snapshot to authored course lessons."""

import argparse
import collections
import json
import re
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
COURSE = ROOT / "supabase/functions/api/services/course"
OUTPUT = COURSE / "n5-catalog.json"

GRAMMAR = {
    "identity-desu": "wa desu da to-iu-named ne yo",
    "identity-questions": "ka-question de-wa-arimasen-ja-nai nani-ka-dare-ka-doko-ka",
    "together": "to-and to-with ya ka-or mo ni-indirect-object",
    "possession": "no",
    "clock": "ni-time ni-frequency kara-from made kurai-gurai goro",
    "demonstratives": "kore-sore-are-dore kono-sono-ano-dono koko-soko-asoko-doko",
    "existence": "ga-subject ni-location ga-aru-ga-iru",
    "polite-present": "masu masen nai",
    "object-place": "o de-place",
    "food-orders": "o-kudasai dake",
    "preferences": "tai ga-hoshii ga-suki-ga-kirai ga-jouzu-ga-heta ni-suru",
    "i-adjectives": "ku-nai-katta-ku-nakatta amari-nai zenzen-nai",
    "na-adjectives": "na-na-adjective kute-de ku-naru-ni-naru",
    "comparison": "yori no-hou-ga-yori to-to-dochira-ga no-naka-de-ga-ichiban",
    "polite-past": "mashita masen-deshita ta",
    "past-description": "deshita",
    "past-reading": "tari-tari-suru ta-koto-ga-aru mou-ta",
    "te-forms": "te",
    "te-requests": "te-kudasai naide-kudasai te-mo-ii te-wa-ikenai nakereba-naranai-nakute-wa-ikenai nakute-mo-ii",
    "actions-in-progress": "te-iru te-kara mae-ni ato-de nagara mada-te-inai",
    "destinations": "ni-destination e de-means ni-iku",
    "make-plans": "mashou mashou-ka masen-ka ga-but",
    "notices": "kara-reason deshou nani-mo-nai-dare-mo-nai",
}

KANJI = {
    "numbers": "一二三四五六七八九十百千万分半",
    "calendar": "日月年火水木金土午",
    "clock": "時間今前後",
    "identity-desu": "人国名学先生語",
    "family": "子男女人母父誰",
    "possession": "本友",
    "location-reading": "上下中外長",
    "object-place": "書聞読話",
    "polite-present": "食",
    "routine-reading": "毎気",
    "prices": "円",
    "i-adjectives": "高大小白",
    "past-reading": "雨天見来",
    "directions": "右左東西北南川山",
    "travel-plan": "電車行入出校",
    "notices": "休無何丈貼",
}

WORDS = {
    "hiragana": "ねこ いぬ さかな かぎ 猫 犬 魚 本",
    "katakana": "ホテル カメラ テレビ アパート エレベーター シャツ シャワー テーブル カップ コップ ノート ペン ボールペン ラジオ",
    "voicing": "パン かばん かぎ バス ベッド ドア ギター ボタン",
    "small-kana": "学校 今日 切手 ちょっと 切符 雑誌 喫茶店",
    "long-vowels": "コーヒー ケーキ タクシー おばあさん お祖父さん おばさん ギター スカート セーター ストーブ テープ プール フォーク",
    "greetings": "はじめまして こんにちは こんばんは おはよう ありがとう どうも ごめんなさい すみません どうぞよろしく さようなら お願いします どうぞ",
    "identity-desu": "学生 生徒 留学生 先生 医者 おまわりさん 警官 外国人 外国 国 日本語 英語 クラス 名前 方 どなた",
    "identity-questions": "私 あなた はい いいえ ええ 誰 何 いつ どう どなた どこ どちら 意味 質問 答える いかが",
    "family": "家族 お母さん お父さん お兄さん お姉さん 兄 姉 妹 弟 両親 伯母さん 奥さん 家庭 兄弟 自分 子供 女の子 男の子 女 男 大人 人 生まれる 結婚",
    "possession": "友達 本 万年筆 かさ 傘 財布 紙 鉛筆 眼鏡 ハンカチ 帽子",
    "together": "一緒 皆さん みんな 大勢 人 二人 一人 遊ぶ 会う",
    "numbers": "一 二 三 四 五 六 七 八 九 十 百 千 万 零 ゼロ いくつ 一つ 二つ 三つ 四つ 五つ 六つ 七つ 八つ 九つ キロ グラム メートル 半分",
    "calendar": "月曜日 火曜日 水曜日 木曜日 金曜日 土曜日 日曜日 一日 二日 三日 四日 五日 六日 七日 八日 九日 十日 二十日 一月 誕生日 カレンダー 年 去年 来年 一昨年 再来年",
    "clock": "時間 午前 午後 時間 半 時計 今年 今月 先月 来月 今週 先週 来週 昨日 今日 明日 一昨日 あさって 昨夜 今朝 今晩 正午 朝 昼 晩 夜 夕方",
    "demonstratives": "これ それ あれ どれ この その あの どの ここ そこ あそこ どこ ここ こっち そっち あっち こちら そちら あちら 向こう どっち",
    "existence": "ある いる 家 部屋 玄関 台所 居間 庭 机 いす 戸 窓 冷蔵庫 廊下 階段 エレベーター トイレ お手洗い 入口 出口 門 本棚 箱 花瓶 電気",
    "location-reading": "上 下 中 外 隣 そば 辺 横 前 後ろ 所 近く 村 町 建物 公園 交番 病院 銀行 図書館 大使館 学校 教室 大学",
    "polite-present": "起きる 寝る 浴びる あびる 食べる 飲む 読む 聞く 書く 来る する 行く 帰る 休む 終る 終わる 始まる 走る 歩く",
    "object-place": "手紙 新聞 雑誌 作文 宿題 授業 勉強 練習 問題 テスト 教える 習う 覚える 辞書 字引 漢字 字 言葉 話 話す",
    "routine-reading": "毎朝 毎日 毎晩 毎月 毎年 毎週 いつも 時々 朝ごはん 晩御飯 夕飯 昼御飯 会社 仕事 働く 勤める 洗濯 掃除 散歩",
    "food-orders": "御飯 お茶 水 コーヒー 紅茶 牛乳 牛肉 豚肉 鶏肉 肉 魚 果物 野菜 飲み物 食べ物 レストラン 食堂 カレー 卵 砂糖 塩 醤油 しょうゆ お皿 お弁当 スプーン ナイフ はし ちゃわん 酒 お酒 いただきます ごちそうさま",
    "prices": "いくら お金 買い物 買う 売る 安い 高い 店 デパート 八百屋 お菓子 飴 全部 貸す 借りる 返す 払う",
    "preferences": "好き 嫌い 大好き 欲しい 料理 スポーツ 映画 映画館 楽しい おいしい まずい 音楽 ギター レコード",
    "i-adjectives": "青 青い 赤 赤い 白 白い 黒 黒い 黄色 黄色い 茶色 緑 色 明るい 暗い 大きい 大きな 小さい 小さな 長い 短い 高い 低い 厚い 薄い 甘い 辛い 重い 軽い 太い 細い 丸い 古い 新しい 若い 広い 狭い 暖かい 暑い 熱い 寒い 涼しい 冷たい 遅い 早い 速い 痛い 危ない 易しい 難しい 強い 弱い",
    "na-adjectives": "元気 静か 便利 賑やか 有名 きれい 丈夫 りっぱ 大切 大変 たいへん かわいい おもしろい つまらない いろいろ いい 悪い 大丈夫 結構 汚い 煩い",
    "comparison": "いちばん より もっと とても たくさん 少ない 少し 多い 同じ 違う 近い 遠い だんだん あまり よく すぐ すぐに ゆっくりと",
    "past-description": "楽しい 暇 忙しい 病気 風邪 疲れる 天気 雨 雪 風 晴れ 晴れる 曇り 曇る 春 夏 秋 冬 夏休み",
    "past-reading": "昨日 一昨日 昨夜 映画 写真 撮る 旅行 休み また もう とうとう",
    "te-forms": "開ける 閉める 飲む 書く 読む 話す 使う 消す つける 撮る 作る 切る 行く 帰る",
    "te-requests": "座る 立つ 待つ 見せる 頼む ください 入る 止まる 押す 引く 吸う たばこ 渡す",
    "actions-in-progress": "今 待つ 住む 歌う 読む 書く 泳ぐ 歩く 走る 洗う 磨く 洗濯 掃除 音楽 ニュース",
    "destinations": "電車 地下鉄 自転車 自動車 車 バス 飛行機 タクシー 乗る 降りる 渡る",
    "directions": "交差点 角 道 右 左 東 西 南 北 地図 曲る まっすぐ 道 入口 出口 橋",
    "travel-plan": "駅 切符 荷物 旅行 着く 出かける 出る 来る 山 川 海 登る 飛ぶ 船 郵便局 泊まる",
    "make-plans": "次 さあ また そうして それから それでは では じゃ たぶん ほんとう ちょうど いかが パーティー",
    "notices": "休み まだ もう もう一度 問題 開く 開ける 閉まる 締める 閉める 紙 封筒 ポスト ページ 番号",
    "integrated-production": "電話 手紙 葉書 呼ぶ 話す 渡す 貼る 忘れる 見せる 伝える 頼む 言う",
}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    data = json.loads((ROOT / "datasets/processed/n5/content.json").read_text(encoding="utf-8"))
    source = "\n".join((COURSE / name).read_text(encoding="utf-8") for name in ("n5-writing.ts", "n5-syllabus.ts"))
    lessons = set(re.findall(r'\bid: "([a-z][a-z-]+)", title:', source))
    targets = set(GRAMMAR) | set(KANJI) | set(WORDS)
    assert targets <= lessons, sorted(targets - lessons)
    vocab_by_word = collections.defaultdict(list)
    for row in data["vocabulary"]:
        vocab_by_word[row["word"]].append(row)
    grammars = {row["id"]: row for row in data["grammar"]}
    kanji = {row["character"]: row for row in data["kanji"]}
    for kind, name in re.findall(r'"(word|kanji|grammar):([^"\n]+)"', source):
        assert name in {"word": vocab_by_word, "kanji": kanji, "grammar": grammars}[kind], (kind, name)

    mappings = collections.defaultdict(list)
    seen = set()

    def add(lesson, kind, ref, label, reading=None):
        key = (kind, ref)
        if key in seen:
            return
        seen.add(key)
        entry = {"kind": kind, "ref": ref, "label": label}
        if reading:
            entry["reading"] = reading
        mappings[lesson].append(entry)

    for lesson, items in GRAMMAR.items():
        for item in items.split():
            add(lesson, "grammar", item, grammars[item]["pattern"])
    assert len(seen) == len(grammars), [item for item in grammars if ("grammar", item) not in seen]

    for lesson, items in KANJI.items():
        for item in items:
            if item in kanji:
                add(lesson, "kanji", item, item)
    for character in kanji:
        add("location-reading", "kanji", character, character)

    for lesson, items in WORDS.items():
        for item in items.split():
            for row in vocab_by_word[item]:
                add(lesson, "vocabulary", row["id"], row["word"], row["reading"])

    meanings = collections.defaultdict(list)
    for meaning in data["vocabularyMeanings"]:
        meanings[meaning["vocabularyId"]].append(meaning["meaning"].lower())
    gloss_topics = {
        "family": r"\b(body|tooth|teeth|eyes?|ears?|head|mouth|legs?|feet|brother|sister|family|child|person|people|name)\b",
        "existence": r"\b(room|wall|floor|house|desk|door|building|garden|bed|bath|kitchen|cupboard|apartment)\b",
        "possession": r"\b(clothes|shirt|wear|jacket|coat|trousers|shoes?|socks?|pocket|skirt|clothing|belonging|personal)\b",
        "food-orders": r"\b(dishes?|bowl|plate|sweet|meat|fish|beef|pork|bread|food|meal|breakfast|fruit|vegetable)\b",
        "past-description": r"\b(weather|sunny|rain|wind|snow|sky|sea|summer|winter|autumn|spring|season|health|medicine)\b",
        "directions": r"\b(direction|corner|street|road|bridge|intersection|map|path)\b",
        "travel-plan": r"\b(train|bus|transport|station|ticket|airport|river|mountain|trip|route)\b",
        "object-place": r"\b(book|study|lesson|class|dictionary|school|paper|newspaper|magazine|sentence|question|language)\b",
        "notices": r"\b(time|schedule|rule|notice|announc|public|number|code)\b",
    }
    for row in data["vocabulary"]:
        pos = set(row["partOfSpeech"])
        gloss = " ".join(meanings[row["id"]])
        topic = next((lesson for lesson, pattern in gloss_topics.items() if re.search(pattern, gloss)), "integrated-production")
        target = ("te-forms" if any(item.startswith("v") for item in pos) else "i-adjectives" if "adj-i" in pos else
                  "na-adjectives" if "adj-na" in pos else "comparison" if "adv" in pos else "numbers" if {"ctr", "num"} & pos else topic)
        add(target, "vocabulary", row["id"], row["word"], row["reading"])

    counts = collections.Counter(kind for kind, _ in seen)
    assert counts == {"grammar": len(grammars), "kanji": len(kanji), "vocabulary": len(data["vocabulary"])}
    content = {"source": "OpenJLPT N5 pinned snapshot", "license": "CC BY-SA 4.0", "counts": dict(sorted(counts.items())), "lessons": dict(sorted(mappings.items()))}
    encoded = json.dumps(content, ensure_ascii=False, separators=(",", ":")) + "\n"
    if args.check:
        assert OUTPUT.read_text(encoding="utf-8") == encoded, "N5 course catalog is out of date"
    else:
        OUTPUT.write_text(encoded, encoding="utf-8")
    print(f"Mapped {counts['vocabulary']} vocabulary entries, {counts['kanji']} kanji and {counts['grammar']} grammar points.")


if __name__ == "__main__":
    main()
