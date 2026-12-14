"""Build offline radical lessons from the pinned sources in datasets/sources.json.
Names and classifications adapted from EDRDG KANJIDIC2, vocabulary from
OpenJLPT (CC BY-SA 4.0). Stroke paths by Ulrich Apel and KanjiVG contributors
(CC BY-SA 3.0). See LICENSES for attribution and terms.
"""
import json
from pathlib import Path
import unicodedata
from xml.etree import ElementTree as ET
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "datasets/raw"
# Prefer standalone names over positional variants for the full forms.
NAMES = dict(pair.split(":") for pair in """
一:いち 丿:の 乙:おつ 二:に 人:ひと 入:いる 刀:かたな 力:ちから 十:じゅう 又:また 口:くち 土:つち
夕:ゆうべ 大:だい 女:おんな 子:こ 寸:すん 小:しょう 山:やま 己:おのれ 干:かん 弓:ゆみ 心:こころ
戶:と 手:て 文:ぶん 方:ほう 日:ひ 月:つき 木:き 止:とめる 比:くらべる 毛:け 氏:うじ 水:みず 火:ひ
爪:つめ 父:ちち 片:かた 牙:きば 牛:うし 犬:いぬ 玄:げん 玉:たま 瓜:うり 瓦:かわら 甘:あまい 生:うまれる
用:もちいる 田:た 疋:ひき 白:しろ 皿:さら 目:め 矛:ほこ 矢:や 石:いし 示:しめす 穴:あな 立:たつ
竹:たけ 米:こめ 糸:いと 羊:ひつじ 羽:はね 老:おい 而:しかして 耳:みみ 肉:にく 臣:しん 自:みずから
至:いたる 臼:うす 舌:した 舟:ふね 色:いろ 虫:むし 血:ち 行:ぎょうがまえ 衣:ころも 見:みる 角:つの
言:ことば 谷:たに 豆:まめ 貝:かい 赤:あか 走:はしる 足:あし 身:み 車:くるま 辛:からい 里:さと 金:かね
長:ながい 門:もん 雨:あめ 靑:あお 非:あらず 面:めん 革:かわ 音:おと 頁:おおがい 風:かぜ 飛:とぶ
食:しょく 首:くび 香:かおり 馬:うま 骨:ほね 高:たかい 鬯:ちょう 鬲:れきのかなえ 鬼:おに 魚:うお 鳥:とり
鹵:しお 鹿:しか 麥:むぎ 麻:あさ 黃:きいろ 黍:きび 黑:くろ 黽:べんあし 鼎:かなえ 鼓:つづみ 鼠:ねずみ
鼻:はな 齊:せい 齒:は 龍:りゅう 龜:かめ 龠:やくのふえ
""".split())
FORMS = dict(pair.split(":") for pair in """
人:亻 刀:刂 小:⺌ 巛:川 心:忄⺗ 戶:戸 手:扌 攴:攵 水:氵氺 火:灬 爪:爫 牛:牜 犬:犭 玉:王 示:礻
竹:⺮ 糸:糹 网:罒 肉:月 艸:艹 衣:衤 襾:西覀 言:訁 足:⻊ 辵:辶 邑:阝 金:釒 阜:阝 靑:青 食:飠
麥:麦 黃:黄 黑:黒 齊:斉 齒:歯 龍:竜 龜:亀
""".split())
GLOSSES = {"人":"person", "冂":"open-bottom frame", "凵":"open-top box", "匚":"open-right box",
           "尢":"bent leg", "巾":"cloth", "用":"use", "禾":"grain", "示":"altar", "行":"crossroads",
           "頁":"page", "隶":"capture", "隹":"short-tailed bird", "鼠":"mouse"}

# Additional examples checked against JMdict and KANJIDIC2. For rare standalone
# characters, distinguish the kanji reading from the radical name in the UI.
# https://dict.v01.jp/bushu/list/ and https://kotobank.jp/word/龠-1428948
EXAMPLES = {
    "匚": ("匠", "たくみ", "artisan"), "屮": ("屯", "たむろ", "gathering"),
    "爻": ("爽やか", "さわやか", "refreshing"), "爿": ("牆", "かき", "fence"),
    "瓜": ("西瓜", "すいか", "watermelon"), "禸": ("水禽", "すいきん", "water bird"),
    "聿": ("自粛", "じしゅく", "self-restraint"), "豸": ("全貌", "ぜんぼう", "complete picture"),
    "隶": ("隷", "れい", "clerical script"), "韋": ("韓国", "かんこく", "South Korea"),
    "韭": ("韮", "にら", "garlic chives"), "鬥": ("勝鬨", "かちどき", "victory cry"),
    "鬲": ("鬲", "れき", "three-legged kettle"), "黍": ("黍", "きび", "millet"),
    "黹": ("黹", "ち", "needlework"), "黽": ("水黽", "あめんぼ", "water strider"),
    "鼎": ("鼎", "かなえ", "three-legged vessel"), "齊": ("斉唱", "せいしょう", "singing in unison"),
    "龍": ("恐竜", "きょうりゅう", "dinosaur"), "龜": ("亀", "かめ", "turtle"),
    "龠": ("龠", "やく", "ancient bamboo flute"),
}


def build():
    with ZipFile(RAW / "kanjidic.zip") as z:
        entries = json.loads(z.read(z.namelist()[0]))["characters"]
    dictionary = {k["literal"]: k["misc"] for k in entries}
    classified = {i: [] for i in range(1, 215)}
    for entry in sorted(entries, key=lambda e: e["misc"]["frequency"] or 99999):
        for radical in entry["radicals"]:
            if radical["type"] == "classical":
                classified[radical["value"]].append(entry["literal"])
    words = {}
    for level in range(5, 0, -1):
        for word in json.loads((RAW / f"openjlpt-vocab-n{level}.json").read_bytes()):
            for glyph in word["word"]:
                if glyph in dictionary and word["meanings"] and word["reading"]:
                    words.setdefault(glyph, dict(term=word["word"], reading=word["reading"], meaning=word["meanings"][0]))
    rows = []
    with ZipFile(RAW / "kanjivg.zip") as z:
        files = {f.split("/")[-1]: f for f in z.namelist()}
        for number in range(1, 215):
            symbol = chr(0x2eff + number)
            glyph = unicodedata.normalize("NFKC", symbol)
            guide = "辶" if glyph == "辵" else glyph
            svg = ET.fromstring(z.read(files[f"{ord(guide):05x}.svg"]))
            paths = [p.attrib["d"] for p in svg.findall(".//{*}path")]
            reading = NAMES.get(glyph) or dictionary[glyph]["radicalNames"][0]
            meaning = GLOSSES.get(glyph, unicodedata.name(symbol).removeprefix("KANGXI RADICAL ").lower())
            linked = [k for k in classified[number] if k != glyph][:6]
            if glyph == "牙":
                linked = ["芽", "邪"]  # Contain the component, indexed under other radicals.
            word = next((words[k] for k in linked + [glyph] if k in words), None)
            if not word:
                term, kana, gloss = EXAMPLES[glyph]
                word = dict(term=term, reading=kana, meaning=gloss)
            rows.append(dict(number=number, term=glyph, reading=reading, meaning=meaning,
                             forms=FORMS.get(glyph, ""), linkedKanji=linked, exampleWord=word,
                             guide=guide, paths=paths))
    (ROOT / "src/radicals.json").write_text(json.dumps(rows, ensure_ascii=False, separators=(",", ":")), encoding="utf8")


if __name__ == "__main__":
    build()
