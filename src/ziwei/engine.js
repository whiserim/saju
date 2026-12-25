import {astro} from 'iztro'
import tw from 'iztro/lib/i18n/locales/zh-TW/index.js'
import kr from 'iztro/lib/i18n/locales/ko-KR/index.js'
import {DAY,MIN,dateStr,mod,age,yearIndex,monthIndex,dayIndex} from '../calendar.js'
import {bk,branches,han} from '../rules.js'
import {koreanLunar,monthsOf,newYear} from './dates.js'

const translations=new Map(Object.entries(tw.default??tw).map(([key,v])=>[v,(kr.default??kr)[key]]))
const brilliance={廟:'묘',旺:'왕',得:'득',利:'리',平:'평',不:'불',陷:'함'}
export const koName=name=>brilliance[name]??translations.get(name)??name
export const palaceName=name=>name==='命宮'?'명궁':koName(name)+'궁'
export const levels=['본명','대한','유년','유월','유일']
export const transforms=['화록','화권','화과','화기']
export const hourLabel=i=>bk[i]+'시('+branches[i]+')'
export const floorDay=t=>Math.floor(t/DAY)*DAY
const iso=t=>dateStr(t).replaceAll('.','-')
const inYear=(p,y)=>p.first<=y&&y<=p.last
// iztro indexes palaces from 寅, while hour numbers start at 子.
export function neighbours(i){
  return {self:i,opposite:(i+6)%12,trines:[(i+4)%12,(i+8)%12],flanks:[(i+11)%12,(i+1)%12]}
}
export function board(c,assumed){
  if(c.a.unknown&&!(Number.isInteger(assumed)&&assumed>=0&&assumed<12))return null
  const day=c.a.unknown?c.birth:floorDay(c.corrected+(c.a.roll===23?60*MIN:0))
  const hour=c.a.unknown?assumed:c.cols[0]%12
  const birth=koreanLunar(day)
  const raw=astro.withOptions({type:'solar',dateStr:iso(day),timeIndex:hour,gender:c.a.sex==='M'?'男':'女',
    language:'zh-TW',fixLeap:true,config:{algorithm:'default',dayDivide:'current',ageDivide:'normal',yearDivide:'normal',horoscopeDivide:'normal'}})
  const rd=raw.rawDates.lunarDate
  if(rd.lunarYear!==birth.year||rd.lunarMonth!==birth.month||rd.lunarDay!==birth.day||rd.isLeap!==birth.isLeapMonth)
    throw Error('명반의 음력과 한국 음력이 일치하지 않습니다.')
  const palaces=raw.palaces
  const soul=palaces.findIndex(p=>p.name==='命宮'),body=palaces.findIndex(p=>p.isBodyPalace)
  const stars=palaces.flatMap(p=>[...p.majorStars,...p.minorStars].map(s=>({index:p.index,star:s})))
  const changes=[...'祿權科忌'].map(m=>stars.find(s=>s.star.mutagen===m).star.name)
  const periods=palaces.map(p=>{
    const [a,b]=p.decadal.range
    return {index:p.index,first:birth.year+a-1,last:birth.year+b-1,stem:p.heavenlyStem+p.earthlyBranch}
  }).sort((a,b)=>a.first-b.first)
  const min=Math.max(c.birth,newYear(birth.year))
  const max=newYear(periods.at(-1).last+1)-DAY
  periods.unshift({index:-1,first:birth.year,last:periods[0].first-1,stem:'동한'})
  const years=Array.from({length:periods.at(-1).last-birth.year+1},(_,i)=>{
    const year=birth.year+i,start=Math.max(min,newYear(year))
    return {year,start,end:newYear(year+1),ganji:han(yearIndex(year)),age:age(c.birth,start)}
  }).filter(p=>p.start<p.end)
  for(const period of periods){
    period.start=Math.max(newYear(period.first),min)
    period.end=newYear(period.last+1)
    period.ages=[age(c.birth,period.start),age(c.birth,period.end-DAY)]
  }
  const natal={index:soul,palaceNames:palaces.map(p=>p.name),mutagen:changes,heavenlyStem:han(yearIndex(birth.year))[0]}
  return {c,day,hour,birth,raw,palaces,soul,body,stars,periods,years,min,max,natal}
}
export function reading(b,value){
  const t=Math.max(b.min,Math.min(b.max,floorDay(value)))
  const date=koreanLunar(t),year=date.year
  const period=b.periods.find(p=>inYear(p,year))
  const months=monthsOf(year).filter(m=>m.end>b.min).map(m=>({...m,ganji:han(monthIndex(year,m.rule+1))}))
  const month=months.find(m=>m.start<=t&&t<m.end)
  const f=b.raw.horoscope(iso(t),0)
  const layers=[b.natal,f.decadal,f.yearly,f.monthly,f.daily]
  const nominal=year-b.birth.year+1
  // The library lists ten 12-year cycles of 小限. Continue the same cycle
  // for the final few years of the last 大限.
  const small=b.palaces.findIndex(p=>p.ages.includes(mod(nominal-1,12)+1))
  const monthStart=t-(date.day-1)*DAY
  const days=Array.from({length:koreanLunar(monthStart+29*DAY).day===1?29:30},(_,i)=>{
    const d=monthStart+i*DAY,offset=date.isLeapMonth?Number(i>=15)-Number(date.day>15):0
    return {t:d,ganji:han(dayIndex(d)),index:mod(f.monthly.index+offset+i,12)}
  })
  return {t,date,year,period,months,month,layers,small,nominal,days}
}
export function step(b,r,level,dir){
  if(level===4)return r.t+dir*DAY
  if(level===3){
    if(dir>0)return r.month.end
    if(r.month.start<=b.min)return r.t
    const prev=r.months[r.months.indexOf(r.month)-1]??monthsOf(r.year-1).at(-1)
    return Math.max(b.min,prev.start)
  }
  if(level===2)return b.years[b.years.findIndex(y=>y.year===r.year)+dir]?.start??r.t
  if(level===1){
    const period=b.periods[b.periods.indexOf(r.period)+dir]
    return period&&period.start<period.end?period.start:r.t
  }
  return r.t
}
