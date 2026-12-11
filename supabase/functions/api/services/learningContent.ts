import type { LearningLevel } from "../../_shared/learning.ts";

// Original exercises. The first option is correct; the engine shuffles options for display.
export const cloze: [id: string, level: LearningLevel, sentence: string, options: string[], explanation: string][] = [
  ["school", "N5", "私は毎日学校（　）行きます。", ["に", "を", "が", "と"], "に marks the destination of 行きます (to go)."],
  ["library", "N5", "図書館（　）本を読みました。", ["で", "へ", "を", "が"], "で marks the place where the action of reading happened."],
  ["kyoto", "N4", "京都に行ったこと（　）ありますか。", ["が", "を", "で", "へ"], "Past-tense verb + ことがある asks whether someone has had an experience."],
  ["window", "N4", "寒いので、窓を閉めて（　）。", ["ください", "ません", "たい", "なければ"], "Verb in the て form + ください makes a polite request."],
  ["umbrella", "N3", "雨が降る（　）しれないので、傘を持っていきます。", ["かも", "だけ", "ほど", "まで"], "かもしれない expresses uncertainty. It might rain."],
  ["booking", "N3", "席がなくなる前に、予約して（　）ことにした。", ["おく", "みえる", "いるべきだ", "おいた"], "予約しておく means making a reservation in advance. The dictionary form precedes ことにした in this decision."],
  ["hearing", "N2", "本人に話を聞かない（　）、何が起きたかは分からない。", ["ことには", "ものなら", "あまり", "ばかりに"], "〜ないことには sets a required condition. Unless we hear from them, we cannot know what happened."],
  ["aquarium", "N2", "子供（　）大人も、この水族館を楽しめる。", ["ばかりか", "に際して", "を問わずに", "のわりに"], "A ばかりか B も means not only A but also B."],
  ["freelance", "N1", "自由に働けるのは魅力だが、収入が安定しないこともある。独立すればいい（　）わけではない。", ["という", "にしては", "といえば", "ならではの"], "〜というわけではない rejects the stated conclusion as a blanket claim."],
  ["service", "N1", "サービスを続ける（　）、安全を最優先にしなければならない。", ["以上", "まで", "とたん", "ばかり"], "〜以上 expresses an obligation that follows from the decision to continue the service."],
];

export const sentenceOrder: [id: string, level: LearningLevel, translation: string, chunks: string[], explanation: string][] = [
  ["meal", "N5", "I ate breakfast.", ["朝ごはん", "を", "食べました"], "を follows 朝ごはん, the direct object. 食べました is the polite past form."],
  ["station", "N5", "I go to the station.", ["駅", "に", "行きます"], "に follows the destination, and 行きます completes the sentence."],
  ["baking", "N4", "I have baked bread before.", ["パンを", "焼いた", "ことが", "あります"], "Use the past verb 焼いた before ことがあります to describe past experience."],
  ["morning", "N4", "I must get up early.", ["早く", "起き", "なければ", "なりません"], "起きなければなりません expresses an obligation. 早く modifies 起きる."],
  ["children", "N3", "I have become able to talk with the children.", ["子供たちと", "話せる", "ように", "なりました"], "The potential form 話せる comes before ようになる to describe a change in ability."],
  ["preparation", "N3", "I decided to set aside the documents in advance.", ["書類を", "取って", "おく", "ことにした"], "取っておく means setting something aside for later. ことにした expresses a decision."],
  ["effort", "N2", "Despite putting in the work, I did not get the expected result.", ["努力した", "にもかかわらず、", "期待した結果は", "得られなかった"], "にもかかわらず follows a fact and introduces an outcome that runs counter to it."],
  ["park", "N2", "Regardless of age, anyone can use the park.", ["年齢を", "問わず、", "誰でも", "公園を利用できる"], "を問わず follows the factor that does not matter here, 年齢 (age)."],
  ["rain", "N1", "We cannot help but cancel because of the heavy rain.", ["大雨の", "ため、", "中止せ", "ざるを得ない"], "せざるを得ない is the form used with する. It means there is no alternative to doing it."],
  ["rescue", "N1", "We had no sooner arrived than we were sent to the scene.", ["到着する", "や否や、", "現場に", "向かわされた"], "The dictionary form before や否や marks an action immediately followed by another."],
];

type Passage = {
  id: string;
  level: LearningLevel;
  title: string;
  text: string;
  questions: [prompt: string, options: string[], explanation: string][];
};

export const passages: Passage[] = [
  { id: "lunch", level: "N5", title: "Lunch plans", text: "土曜日、ゆきさんは公園で友達とお昼ごはんを食べます。ゆきさんはおにぎりを持っていきます。友達はお茶を持ってきます。", questions: [
    ["Where will Yuki eat lunch?", ["At the park", "At school", "At home", "At the station"], "公園で tells you where lunch will take place."],
    ["What is Yuki’s friend bringing?", ["Tea", "Rice balls", "Water", "Bread"], "The last sentence says the friend is bringing tea. Yuki is bringing the rice balls."],
  ] },
  { id: "lost", level: "N5", title: "A missing umbrella", text: "けさ、田中さんは電車にかさをわすれました。会社から駅に電話をしました。駅の人は『青いかさがあります』と言いました。田中さんのかさは赤いです。", questions: [
    ["Where did Tanaka leave the umbrella?", ["On the train", "At work", "At home", "On the bus"], "電車にかさをわすれました means that Tanaka left the umbrella on the train."],
    ["Why is the umbrella at the station probably someone else’s?", ["It is a different color", "It is broken", "It was found yesterday", "It was left at work"], "The station has a blue umbrella, while Tanaka’s umbrella is red."],
  ] },
  { id: "change", level: "N4", title: "A change of plans", text: "村上さんは日曜日に山へ行くつもりでした。でも、雨が強くなるそうなので、代わりに美術館へ行くことにしました。美術館は午後五時に閉まるので、昼ごはんの前に家を出ます。", questions: [
    ["Why did Murakami change plans?", ["Heavy rain was expected", "The museum would close all day", "A friend missed the train", "There were no museum tickets"], "雨が強くなるそうです reports that the rain is expected to get heavier."],
    ["When will Murakami leave home?", ["Before lunch", "Immediately after lunch", "At five in the evening", "On Monday morning"], "昼ごはんの前に directly places the departure before lunch."],
  ] },
  { id: "delivery", level: "N4", title: "A delivery notice", text: "注文した本は金曜日に届く予定でしたが、店からメールが来ました。本は土曜日の午後に届きます。土曜日に家にいない人は、店のウェブサイトで受け取る日を変えられます。", questions: [
    ["When is delivery now scheduled?", ["Saturday afternoon", "Friday evening", "Saturday morning", "Sunday afternoon"], "The second sentence gives the updated delivery time as Saturday afternoon."],
    ["What can customers do on the website?", ["Change the delivery date", "Borrow another book", "Find the driver’s phone number", "Pay for faster delivery"], "受け取る日を変えられます means they can change the day of receipt."],
  ] },
  { id: "notice", level: "N3", title: "A neighborhood notice", text: "来月から、資源ごみを集める曜日が火曜日から木曜日に変わります。ただし、来月の最初の木曜日は祝日のため、翌日の金曜日に回収します。回収日の朝八時までに指定の場所へ出してください。", questions: [
    ["What is the ordinary collection day starting next month?", ["Thursday", "Tuesday", "Wednesday", "Friday"], "The normal schedule moves from Tuesday to Thursday. Friday applies only to the holiday exception."],
    ["What should residents do in the first week?", ["Put out recyclables by 8 a.m. Friday", "Put them out Thursday evening", "Take them out Tuesday morning", "Wait until the next week"], "The first collection is on Friday because Thursday is a holiday. The same 8 a.m. deadline applies."],
  ] },
  { id: "reservation", level: "N3", title: "Reserving a room", text: "会議室は無料で利用できますが、利用日の三日前までに予約が必要です。予約した時間から十五分たってもだれも来ない場合は、予約を取り消すことがあります。遅れそうなときは受付に連絡してください。", questions: [
    ["How early must visitors reserve?", ["At least three days in advance", "The day before", "Fifteen minutes in advance", "A week in advance"], "利用日の三日前まで gives the booking cutoff."],
    ["What should a visitor do if they expect to be late?", ["Contact reception", "Book a different room online", "Wait fifteen minutes outside", "Pay a late fee"], "The last sentence asks late visitors to contact reception."],
  ] },
  { id: "remote", level: "N2", title: "The missing commute", text: "在宅勤務で通勤時間がなくなった。当初は、その分だけ自由な時間が増えると考えていた。ところが、終業後も机の前にいることが多くなり、かえって仕事を切り上げにくい。最近は終業時刻に散歩に出て、仕事と生活の境目を作るようにしている。", questions: [
    ["What surprised the writer about working at home?", ["It became harder to stop working", "The walk to work became longer", "There was less work to do", "Working hours were formally reduced"], "かえって introduces the unexpected effect. The writer found it harder to finish work for the day."],
    ["What is the purpose of the walk?", ["To mark the end of work", "To reach the office", "To replace a meeting", "To run errands during work"], "The walk creates a boundary between work and personal life."],
  ] },
  { id: "repair", level: "N2", title: "A bridge closure", text: "橋の補修工事に伴い、来週から自転車は迂回が必要となる。歩行者は橋の東側に設けた仮通路を使える。ただし、資材を運ぶ午前十時から正午までは、天候にかかわらず仮通路も通行できない。", questions: [
    ["Who may normally use the temporary passage?", ["People on foot", "People riding bicycles", "Taxi drivers", "All vehicles"], "歩行者 refers to pedestrians. The first sentence says bicycles need to detour."],
    ["Can pedestrians cross at 11 a.m. if it is sunny?", ["No, the passage closes regardless of the weather", "Yes, the closure applies only in rain", "Yes, until noon", "No, the passage closes for the full day"], "11 a.m. falls within 10 a.m. to noon, and 天候にかかわらず means regardless of weather."],
  ] },
  { id: "evaluation", level: "N1", title: "What the survey measures", text: "利用者アンケートで満足度が上がったからといって、サービスが改善されたとは限らない。苦情を抱えた人ほど、調査が届く前に利用をやめているかもしれないからだ。評価を行う際は、回答した人の声に加え、誰の声が記録から抜け落ちたかにも目を向けたい。", questions: [
    ["What can make the higher satisfaction score misleading?", ["Dissatisfied customers may have already left", "Happy users are barred from responding", "The service was evaluated before it opened", "The scoring scale was reversed"], "The author’s concern is that former users with complaints are missing from the survey."],
    ["What does the writer want evaluators to consider?", ["Whose views the data leaves out", "How many forms were printed", "How to reward the most satisfied users", "How to simplify the questions"], "The final sentence urges attention to the voices missing from the record."],
  ] },
  { id: "river", level: "N1", title: "Restoring a riverbank", text: "川辺を昔の姿に戻すという提案には、分かりやすい魅力がある。だが、その『昔』がいつを指すのかを決めた途端、ある時代の景観を他より重く見ることになる。この計画で問うべきなのは、どの時点を忠実に再現できるかではなく、いま必要な役割を川辺にどう取り戻すかだろう。", questions: [
    ["Why is choosing a historical reference point difficult?", ["It gives one era priority over the others", "The river had the same landscape in every era", "Modern maps are unavailable", "The river had no previous inhabitants"], "Choosing what counts as 昔 implicitly treats one era’s landscape as more important."],
    ["What does the writer emphasize instead?", ["Restoring the functions the riverbank needs today", "Reproducing the oldest available map", "Leaving the riverbank entirely untouched", "Repeating the most recent design"], "The author shifts the question from faithful reproduction to the role the riverbank needs now."],
  ] },
];
