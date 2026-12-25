import {SearchMoonPhase, SearchSunLongitude} from 'astronomy-engine'
import {DAY,MIN,parts,lunar,dayIndex,yearIndex,monthIndex,mod,stamp} from '../calendar.js'
import {han} from '../rules.js'
import {normalizeDateStr} from 'lunar-lite'
export {getSign,getZodiac,normalizeDateStr} from 'lunar-lite'

// Beyond the Korean conversion table, construct lunar months in Korean civil
// days. Month 11 contains the winter solstice. In a 13-month interval the
// first month without a principal term repeats the preceding month number.
const winters=new Map()
const koreanDay=event=>Math.floor((event.date.getTime()+540*MIN)/DAY)*DAY
export function winter(year){
  if(winters.has(year))return winters.get(year)
  const dec1=Date.UTC(year,11,1)
  const terms=Array.from({length:13},(_,i)=>koreanDay(SearchSunLongitude((270+30*i)%360,new Date(dec1+i*30*DAY),38)))
  const moons=[]
  let day=terms[0]-35*DAY
  while(day<=terms[12]){
    day=koreanDay(SearchMoonPhase(0,new Date(day-540*MIN),32))
    moons.push(day)
    day+=27*DAY
  }
  // Include the last few days before a potential new moon near the solstice.
  if(moons.at(-1)<=terms[12])moons.push(koreanDay(SearchMoonPhase(0,new Date(day-540*MIN),32)))
  const first=moons.findLastIndex(t=>t<=terms[0]),last=moons.findLastIndex(t=>t<=terms[12])
  if(![12,13].includes(last-first))throw Error('음력 월의 경계를 확인할 수 없습니다.')
  let pending=last-first===13,number=10
  const months=moons.slice(first,last).map((start,i)=>{
    const end=moons[first+i+1]
    const isLeapMonth=pending&&!terms.some(t=>t>=start&&t<end)
    if(isLeapMonth)pending=false
    else number++
    return {start,end,year:year+Number(number>12),month:(number-1)%12+1,isLeapMonth}
  })
  winters.set(year,months)
  return months
}
export function koreanLunar(t){
  const y=parts(t).year
  if(y<=2050)return lunar(t)
  const contains=m=>m.start<=t&&t<m.end
  const {start,year,month,isLeapMonth}=winter(y-1).find(contains)??winter(y).find(contains)
  return {year,month,day:1+Math.floor((t-start)/DAY),isLeapMonth}
}
const newYears=new Map()
export function newYear(y){
  if(!newYears.has(y)){
    // March 1 falls in either the first or second lunar month.
    let t=Date.UTC(y,2,1)
    for(let i=0;i<4;i++){
      const l=koreanLunar(t)
      t-=(l.day-1)*DAY
      if(l.year===y&&l.month===1&&!l.isLeapMonth){newYears.set(y,t);return t}
      t-=DAY
    }
    throw Error('음력 설날을 찾을 수 없습니다.')
  }
  return newYears.get(y)
}
export const ruleMonth=l=>l.month+Number(l.isLeapMonth&&l.day>15)
export function monthsOf(y){
  const end=newYear(y+1),list=[]
  for(let t=newYear(y);t<end;){
    const l=koreanLunar(t)
    const next=t+(koreanLunar(t+29*DAY).day===1?29:30)*DAY
    const mid=l.isLeapMonth?t+15*DAY:next
    list.push({...l,start:t,end:mid,half:l.isLeapMonth?'전':'',rule:l.month})
    if(mid<next)list.push({...l,start:mid,end:next,half:'후',rule:l.month+1})
    t=next
  }
  return list
}

// The iztro adapter is deliberately solar-input only. Birth, annual and
// daily charts must all see the very same Korean lunar day and year.
const dateValue=s=>{
  const [year,month,day]=normalizeDateStr(s)
  return stamp({year,month,day})
}
export function solar2lunar(s){
  const {year,month,day,isLeapMonth}=koreanLunar(dateValue(s))
  return {lunarYear:year,lunarMonth:month,lunarDay:day,isLeap:isLeapMonth,
    toString:()=>year+'-'+(isLeapMonth?'윤':'')+month+'-'+day}
}
export function getHeavenlyStemAndEarthlyBranchBySolarDate(s,hour){
  const t=dateValue(s),l=koreanLunar(t),d=dayIndex(t)
  const yearly=[...han(yearIndex(l.year))]
  // monthIndex uses the Gregorian month number (February = 寅).
  const monthly=[...han(monthIndex(l.year,ruleMonth(l)+1))]
  const daily=[...han(d)],hourly=[...han(mod(d%5*12+hour,60))]
  return {yearly,monthly,daily,hourly,toString:()=>[yearly,monthly,daily,hourly].map(a=>a.join('')).join(' ')}
}
