import type { Kana, Script } from "./kana";

// Each entry pairs a natural use of the character with its reading and meaning.
const examples: Record<Script, string> = {
  Hiragana: `
あさ asa morning
いぬ inu dog
うみ umi sea
えき eki station
おと oto sound
かさ kasa umbrella
きく kiku listen
くも kumo cloud
けむり kemuri smoke
こえ koe voice
さかな sakana fish
しお shio salt
すし sushi sushi
せみ semi cicada
そら sora sky
たこ tako octopus
ちず chizu map
つき tsuki moon
て te hand
とり tori bird
なつ natsu summer
にわ niwa garden
ぬの nuno cloth
ねこ neko cat
のり nori seaweed
はな hana flower
ひる hiru noon
ふね fune boat
へや heya room
ほし hoshi star
まど mado window
みみ mimi ear
むし mushi insect
め me eye
もも momo peach
やま yama mountain
ゆき yuki snow
よる yoru night
らくだ rakuda camel
りす risu squirrel
るす rusu absence
れきし rekishi history
ろく roku six
わに wani crocodile
みずをのむ mizu-o-nomu drink water
ほん hon book
がっこう gakkō school
ぎん gin silver
ぐみ gumi gummy candy
げんき genki energetic
ごはん gohan rice
ざる zaru strainer
じかん jikan time
ずぼん zubon trousers
ぜろ zero zero
ぞう zō elephant
だるま daruma daruma doll
はなぢ hanaji nosebleed
つづく tsuzuku continue
でんわ denwa telephone
どこ doko where
ばしょ basho place
びん bin bottle
ぶた buta pig
べんり benri convenient
ぼうし bōshi hat
ぱん pan bread
ぴかぴか pikapika sparkling
ぷにぷに punipuni squishy
ぺらぺら perapera fluent
ぽかぽか pokapoka warm`,
  Katakana: `
アイス aisu ice cream
インク inku ink
ウール ūru wool
エアコン eakon air conditioner
オレンジ orenji orange
カメラ kamera camera
キウイ kiui kiwi
クラス kurasu class
ケーキ kēki cake
コーヒー kōhī coffee
サラダ sarada salad
シャツ shatsu shirt
スープ sūpu soup
セーター sētā sweater
ソファ sofa sofa
タクシー takushī taxi
チーズ chīzu cheese
ツアー tsuā tour
テレビ terebi television
トマト tomato tomato
ナイフ naifu knife
ニュース nyūsu news
ヌードル nūdoru noodles
ネクタイ nekutai necktie
ノート nōto notebook
ハム hamu ham
ヒント hinto hint
フルーツ furūtsu fruit
ヘルメット herumetto helmet
ホテル hoteru hotel
マスク masuku mask
ミルク miruku milk
ムース mūsu mousse
メモ memo note
モデル moderu model
ヤクルト yakuruto Yakult
ユニフォーム yunifōmu uniform
ヨーグルト yōguruto yogurt
ラジオ rajio radio
リボン ribon ribbon
ルール rūru rule
レモン remon lemon
ロボット robotto robot
ワイン wain wine
ヲタク otaku enthusiast
パン pan bread
ガラス garasu glass
ギター gitā guitar
グラス gurasu drinking glass
ゲーム gēmu game
ゴール gōru goal
ザクロ zakuro pomegranate
ジャム jamu jam
ズボン zubon trousers
ゼリー zerī jelly
ゾウ zō elephant
ダンス dansu dance
ハナヂ hanaji nosebleed
ツヅミ tsuzumi hand drum
デスク desuku desk
ドア doa door
バス basu bus
ビル biru building
ブラシ burashi brush
ベッド beddo bed
ボール bōru ball
パンダ panda panda
ピアノ piano piano
プール pūru pool
ペン pen pen
ポスト posuto mailbox
ヴァイオリン vaiorin violin`,
};

export function wordFor(item: Kana) {
  const script = item.glyph >= "ァ" ? "Katakana" : "Hiragana";
  const entries = examples[script].trim().split("\n");
  const entry = entries.find(row => row.startsWith(item.glyph)) ??
    entries.find(row => row.split(" ")[0].includes(item.glyph));
  if (!entry) return;
  const [word, reading, ...meaning] = entry.split(" ");
  return { word, reading, meaning: meaning.join(" ") };
}
