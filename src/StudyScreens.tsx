import React,{useEffect,useRef,useState} from 'react';
import {TextInput,View} from 'react-native';
import * as Speech from 'expo-speech';
import {Search,Check,Volume2,ChevronRight} from 'lucide-react-native';
import {T,Tap,Label,Panel,Button,Chips,Meter,Item,between,row,useTheme} from './ui';
import {Entry,Level,Mode,Session,Subject,entries,levels,modes,subjects,descriptions,questions,score} from './study';
export function Library({initial,level,learned,open}:{initial:Subject;level:Level|'All';learned:string[];open:(e:Entry)=>void}){
 const c=useTheme();const [subject,setSubject]=useState(initial),[filter,setFilter]=useState(level),[query,setQuery]=useState('');
 const found=entries.filter(e=>e.subject===subject&&(filter==='All'||e.level===filter)&&[e.term,e.meaning,e.reading].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
 return <View style={{gap:18}}><Chips items={subjects} value={subject} choose={setSubject}/><View style={{...row,paddingHorizontal:14,borderColor:c.line,borderWidth:1,borderRadius:10,backgroundColor:c.surface}}><Search size={18} color={c.muted}/><TextInput accessibilityLabel="Search library" placeholder="Search Japanese, reading or meaning" placeholderTextColor={c.muted} style={{flex:1,minHeight:48,color:c.ink}} value={query} onChangeText={setQuery}/></View><Chips items={['All',...levels]} value={filter} choose={setFilter}/>
 <Panel><Label>{found.length} STUDY {found.length===1?'ENTRY':'ENTRIES'}</Label>{found.map(e=><Tap key={e.id} onPress={()=>open(e)} style={{...between,minHeight:66,borderTopWidth:1,borderColor:c.line}}><T display size={25}>{e.term}</T><View style={{flex:1}}><T>{e.meaning}</T><T size={12} color={c.muted}>{e.reading} · {e.level}</T></View>{learned.includes(e.id)&&<Check size={18} color={c.accent}/>}<ChevronRight color={c.muted} size={15}/></Tap>)}{!found.length&&<T>No entries match this search.</T>}</Panel></View>
}
function AudioButton({text}:{text:string}){
 const c=useTheme();const [message,setMessage]=useState('');const alive=useRef(true);
 useEffect(()=>{alive.current=true;return ()=>{alive.current=false;void Speech.stop()}},[text]);
 async function play(){try{const voices=await Speech.getAvailableVoicesAsync();const voice=voices.find(v=>v.language.toLowerCase().startsWith('ja'));if(!alive.current)return;
 if(!voice){setMessage('A Japanese voice is unavailable on this device. Transcript · '+text);return}
 await Speech.stop();if(!alive.current)return;setMessage('');
 Speech.speak(text,{language:'ja-JP',voice:voice.identifier,rate:.85,onError:()=>{if(alive.current)setMessage('Playback unavailable. Transcript · '+text)}});
 }catch{if(alive.current)setMessage('Playback unavailable. Transcript · '+text)}}
 return <View style={{gap:6}}><Tap onPress={play} style={{...row,minHeight:44}}><Volume2 color={c.accent} size={20}/><T color={c.accent} bold>Play Japanese</T></Tap>{!!message&&<T size={13}>{message}</T>}</View>
}
export function EntryDetail({entry,learned,toggle,readings}:{entry:Entry;learned:boolean;toggle:()=>void;readings:boolean}){
 const c=useTheme();return <Panel><Label>{entry.level} · {entry.subject.toUpperCase()}</Label><T display size={54}>{entry.term}</T>{readings&&<T color={c.muted}>{entry.reading}</T>}<T display size={27}>{entry.meaning}</T><View style={{height:1,backgroundColor:c.line}}/><Label>IN A SENTENCE</Label><T size={21}>{entry.example}</T><T color={c.muted}>{entry.translation}</T><AudioButton text={entry.example}/><Button title={learned?'Mark as learning':'Mark as learned'} onPress={toggle}/></Panel>
}
export function Practice({level,start}:{level:Level;start:(m:Mode,l:Level)=>void}){
 const [selected,setSelected]=useState(level);return <View style={{gap:18}}><Label>STUDY LEVEL</Label><Chips items={levels} value={selected} choose={setSelected}/><Panel>{modes.map(m=><Item key={m} title={m} info={descriptions[m]} onPress={()=>start(m,selected)}/>)}</Panel></View>
}
export function Quiz({mode,level,complete}:{mode:Mode;level:Level;complete:(s:Session)=>void}){
 const c=useTheme();const [deck]=useState(()=>questions(mode,level)),[answers,setAnswers]=useState<Session['answers']>([]),[choice,setChoice]=useState('');const started=useRef(Date.now()),lock=useRef(false);
 const q=deck[answers.length];
 function next(){if(!choice||lock.current)return;lock.current=true;const all=[...answers,{question:q,choice}];if(all.length===deck.length){complete({id:String(started.current),time:Date.now(),mode,level,seconds:Math.max(1,Math.round((Date.now()-started.current)/1000)),answers:all});return}setAnswers(all);setChoice('');lock.current=false}
 return <Panel><Label>{level} · {mode.toUpperCase()} · {answers.length+1} OF {deck.length}</Label><Meter value={100*answers.length/deck.length}/><T display size={mode==='Kanji'?55:28}>{q.prompt}</T>{q.audio&&<AudioButton key={q.id} text={q.audio}/>}<T color={c.muted}>{mode==='Listening'||mode==='Reading'?'Choose the matching translation.':'Choose the matching meaning.'}</T>
 {q.options.map((o,i)=><Tap key={o} onPress={()=>{if(!choice)setChoice(o)}} style={{...row,padding:14,minHeight:52,borderWidth:1,borderRadius:9,borderColor:choice&&o===q.answer?'#528460':o===choice?c.accent:c.line,backgroundColor:o===choice?c.wash:c.bg}}><T size={13} color={c.muted}>{String.fromCharCode(65+i)}</T><T style={{flex:1}}>{o}</T></Tap>)}
 {!!choice&&<><T bold>{choice===q.answer?'Correct.':'Correct answer · '+q.answer}</T><Button title={answers.length+1===deck.length?'Finish session':'Next question'} onPress={next}/></>}</Panel>
}
export function Result({session}:{session:Session}){const c=useTheme();return <Panel><Label>{session.level} · {session.mode.toUpperCase()}</Label><T display size={38}>{score(session)} / {session.answers.length} correct</T><T color={c.muted}>{new Date(session.time).toLocaleDateString()} · {session.seconds}s of practice</T>{session.answers.map(a=><View key={a.question.id} style={{paddingTop:12,gap:5,borderTopWidth:1,borderColor:c.line}}><T bold>{a.question.audio||a.question.prompt}</T><T>Your answer · {a.choice}</T>{a.choice!==a.question.answer&&<T color={c.accent}>Correct answer · {a.question.answer}</T>}</View>)}</Panel>}

