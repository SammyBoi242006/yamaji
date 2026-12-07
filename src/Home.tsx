import React from 'react';
import {Image,View,StyleSheet,useWindowDimensions} from 'react-native';
import {ArrowUpRight,Layers,LibraryBig,NotebookPen,Mountain,ChevronRight,Flag} from 'lucide-react-native';
import Svg,{Path} from 'react-native-svg';
import {Button,Label,T,Tap,Link,Panel,Meter,row,between,useTheme} from './ui';
import {entries,levels,motifs,subjects,descriptions,Level,Subject,Entry} from './study';
const tones=[['#ECD9CE','#8E4034','#D9B3A0'],['#DCE4D6','#3E5B49','#B7C7B5'],['#DFE3EB','#465670','#BDC4D3']];
export function SubjectTile({subject,onPress}:{subject:Subject;onPress:()=>void}){
 const index=subjects.indexOf(subject),[bg,ink,dec]=tones[index],Icon=[Layers,LibraryBig,NotebookPen][index];
 return <Tap onPress={onPress} style={{backgroundColor:bg,borderRadius:13,padding:18,overflow:'hidden',flexGrow:1,flexBasis:0,minHeight:154,justifyContent:'space-between'}}>
 <View pointerEvents="none" style={{position:'absolute',right:0,top:0,width:110,height:105,alignItems:'center',justifyContent:'center'}}><Svg width="110" height="105" style={StyleSheet.absoluteFill}><Path d="M 0 52 L110 52 M55 0 L55 105 M0 0 L110 105 M110 0 L0 105" stroke={dec} strokeDasharray="3 4" /></Svg><T display size={72} color={dec}>{motifs[subject]}</T></View>
 <Icon color={ink} size={22}/><View style={{gap:4}}><T display size={26} color={ink}>{subject}</T><View style={between}><T size={12} color={ink}>{descriptions[subject]}</T><ArrowUpRight size={15} color={ink}/></View></View></Tap>
}
type Props={level:Level;learned:string[];study:()=>void;library:(s?:Subject,l?:Level)=>void;stats:()=>void;entry:(e:Entry)=>void;compact:boolean};
export function Home({level,learned,study,library,stats,entry,compact}:Props){
 const c=useTheme();const narrow=useWindowDimensions().width<570;
 const kanji=entries.filter(e=>e.subject==='Kanji');const today=new Date();const daily=kanji[Math.floor(Date.UTC(today.getFullYear(),today.getMonth(),today.getDate())/86400000)%kanji.length];
 return <View style={{gap:24}}>
 <View style={{minHeight:narrow?285:244,borderRadius:16,backgroundColor:'#F2DCB2',overflow:'hidden',justifyContent:'center'}}>
 <Image accessible={false} source={require('../assets/mountain-print.jpg')} resizeMode="stretch" style={narrow?{width:'135%',height:145,position:'absolute',right:0,bottom:0}:{width:'100%',height:'100%',position:'absolute'}}/>
 <View style={{padding:narrow?20:30,alignItems:'flex-start',gap:12,marginBottom:narrow?78:0}}><View style={row}><View style={{width:22,height:2,backgroundColor:'#93482F'}}/><Label color="#77412E">DAILY PRACTICE</Label></View>
 <T display size={narrow?36:43} color="#28382C">Mountain trail</T><T color="#405043" size={15}>A short {level} kanji session for today.</T><Button title="Start practice" onPress={study}/></View></View>
 <View style={{gap:10}}><View style={between}><T display size={27}>Study library</T><Link title="Browse all" onPress={()=>library()}/></View><View style={{flexDirection:narrow?'column':'row',gap:12}}>{subjects.map(s=><SubjectTile key={s} subject={s} onPress={()=>library(s)}/>)}</View></View>
 <View style={{flexDirection:compact?'column':'row',gap:16}}>
 <Panel style={{flex:1.25}}><View style={between}><View style={row}><Flag color={c.accent} size={19}/><T display size={23}>Level progress</T></View><Tap label="View statistics" onPress={stats} style={{padding:8}}><ArrowUpRight size={18} color={c.muted}/></Tap></View>
 {levels.map(l=>{const all=entries.filter(e=>e.level===l),done=all.filter(e=>learned.includes(e.id)).length;return <Tap key={l} label={l+' study library'} onPress={()=>library('Kanji',l)} style={{...row,minHeight:34}}><T bold size={13}>{l}</T><View style={{flex:1}}><Meter value={100*done/all.length}/></View><T color={c.muted} size={12}>{done} / {all.length}</T></Tap>})}</Panel>
 <Panel style={{flex:1,backgroundColor:'#284737',borderColor:'#284737',alignItems:'center',justifyContent:'center',gap:9}}>
 <View style={{...between,alignSelf:'stretch'}}><Label color="#D9DFCB">KANJI OF THE DAY</Label><Mountain size={18} color="#C0CBB5"/></View>
 <T display size={75} color="#F4EBD3">{daily.term}</T><T display size={22} color="#F6EBD4">{daily.reading} · {daily.meaning}</T>
 <Tap onPress={()=>entry(daily)} style={{...row,minHeight:44}}><T size={13} color="#F4EBD3" bold>Study character</T><ChevronRight size={15} color="#F4EBD3"/></Tap></Panel></View></View>
}
