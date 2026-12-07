import React,{useEffect,useState} from 'react';
import {View} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {Award,BookOpen,Flag} from 'lucide-react-native';
import {Button,Chips,Item,Label,Link,Meter,Panel,T,Tap,between,row,useTheme} from './ui';
import {entries,levels,modes,score,streak,Mode,Level,Session} from './study';
type Appearance='Light'|'Dark'|'System';
type Journal={theme:Appearance;level:Level;readings:boolean;learned:string[];history:Session[]};
const empty:Journal={theme:'Light',level:'N5',readings:true,learned:[],history:[]};
const key='yamaji.journal.v1';
export function useJournal(){
 const [data,set]=useState(empty),[ready,loaded]=useState(false),[error,problem]=useState('');
 const queue=React.useRef(Promise.resolve());
 useEffect(()=>{let alive=true;AsyncStorage.getItem(key).then(value=>{if(value&&alive)set({...empty,...JSON.parse(value)})}).catch(()=>{if(alive)problem('The saved journal could not be opened.')}).finally(()=>{if(alive)loaded(true)});return ()=>{alive=false}},[]);
 useEffect(()=>{if(!ready||error)return;queue.current=queue.current.then(()=>AsyncStorage.setItem(key,JSON.stringify(data))).catch(()=>problem('Local storage is unavailable. Changes will last for this session.'))},[ready,data,error]);
 function patch(value:Partial<Journal>){set(previous=>({...previous,...value}))}
 function finish(s:Session){set(previous=>previous.history.some(v=>v.id===s.id)?previous:{...previous,history:[s,...previous.history]})}
 function toggle(id:string){set(p=>({...p,learned:p.learned.includes(id)?p.learned.filter(v=>v!==id):[...p.learned,id]}))}
 return {data,ready,error,patch,finish,toggle,reset:()=>set({...empty})}
}
export type Store=ReturnType<typeof useJournal>;
export function Statistics({data,open}:{data:Journal;open:(s:Session)=>void}){
 const [filter,setFilter]=useState<Mode|'All'>('All'),[expanded,expand]=useState(true);const c=useTheme();
 const list=data.history.filter(s=>filter==='All'||s.mode===filter),correct=list.reduce((n,s)=>n+score(s),0),total=list.reduce((n,s)=>n+s.answers.length,0);
 return <View style={{gap:16}}><Chips items={['All',...modes]} value={filter} choose={setFilter}/><Panel><Label>ACCURACY</Label><T display size={52}>{total?Math.round(100*correct/total)+'%':'—'}</T><Meter value={total?100*correct/total:0}/><T>{correct} correct · {total-correct} incorrect · {list.length} sessions</T><T color={c.muted}>{list.reduce((n,s)=>n+s.seconds,0)} seconds of practice</T></Panel><Panel><View style={between}><T display size={25}>Practice history</T><Link title={expanded?'Collapse':'Expand'} onPress={()=>expand(!expanded)}/></View>{expanded&&(list.length?list.map((s,i)=>{const month=new Date(s.time).toLocaleDateString(undefined,{month:'long',year:'numeric'});return <View key={s.id}>{(!i||month!==new Date(list[i-1].time).toLocaleDateString(undefined,{month:'long',year:'numeric'}))&&<Label>{month.toUpperCase()}</Label>}<Item title={s.level+' · '+s.mode} info={new Date(s.time).toLocaleDateString()+'   ·   '+score(s)+' / '+s.answers.length+' correct'} onPress={()=>open(s)}/></View>}):<T color={c.muted}>Complete a practice session to see your results here.</T>)}</Panel></View>
}
export function Profile({data,achievements,settings}:{data:Journal;achievements:()=>void;settings:()=>void}){
 const xp=data.history.reduce((n,s)=>n+10*score(s),0);return <View style={{gap:16}}><Panel><Label>STUDY RANK · LEVEL {1+Math.floor(xp/100)}</Label><T display size={34}>{xp>=300?'Trail guide':xp>=100?'Explorer':'Trailhead'}</T><Meter value={xp%100}/><T>{xp} XP earned · {100-xp%100} XP to the next level</T><T>{data.history.length} sessions · {streak(data.history)} day streak</T></Panel><Panel><Item title="Achievements" info="Your study milestones" onPress={achievements}/><Item title="Settings" info="Appearance and learning preferences" onPress={settings}/></Panel></View>
}
export function Achievements({data}:{data:Journal}){const c=useTheme();return <Panel>{[
 {title:'First steps',detail:'Complete your first practice session.',done:data.history.length>0,Icon:Flag},
 {title:'Field notebook',detail:'Mark five study entries as learned.',done:data.learned.length>=5,Icon:BookOpen},
 {title:'Perfect round',detail:'Answer every question in a session correctly.',done:data.history.some(s=>score(s)===s.answers.length),Icon:Award}
 ].map(({title,detail,done,Icon})=><View key={title} style={{...row,paddingVertical:8}}><Icon color={done?c.accent:c.muted}/><View style={{flex:1,gap:4}}><T bold>{title}</T><T size={13}>{detail}</T></View><T size={12}>{done?'Earned':'Locked'}</T></View>)}</Panel>}
export function Settings({store,profile}:{store:Store;profile:()=>void}){
 const {data,patch}=store;const [confirm,setConfirm]=useState(false),[privacy,show]=useState(false);const c=useTheme();
 return <View style={{gap:16}}><Panel><Label>APPEARANCE</Label><Chips items={['Light','Dark','System']} value={data.theme} choose={theme=>patch({theme})}/></Panel><Panel><Label>LEARNING</Label><T bold>Daily practice level</T><Chips items={levels} value={data.level} choose={level=>patch({level})}/><T bold>Show kana readings on study cards</T><Chips items={['Show','Hide']} value={data.readings?'Show':'Hide'} choose={value=>patch({readings:value==='Show'})}/></Panel><Panel><Item title="Study profile" info="Rank and achievements" onPress={profile}/><Item title="Privacy & local storage" onPress={()=>show(!privacy)}/>{privacy&&<T>Yamaji stores study history, learned entries and preferences on this device. There are no accounts, ads or analytics. Playback sends the displayed Japanese sentence to your device’s speech service. Its handling depends on the voice provider. Clear your journal below to erase your saved activity and preferences.</T>}<Item title="Clear local journal" info="Remove saved activity and preferences" onPress={()=>setConfirm(true)}/>{confirm&&<><T>Erase this device’s journal? This cannot be undone.</T><View style={row}><Button title="Erase journal" onPress={()=>{store.reset();setConfirm(false)}}/><Link title="Cancel" onPress={()=>setConfirm(false)}/></View></>}</Panel><T size={12} color={c.muted}>Yamaji · Independent JLPT study companion · {entries.length} sample entries. Level groupings are study guides.</T></View>
}
