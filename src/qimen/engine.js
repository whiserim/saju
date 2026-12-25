import {DAY,MIN,mod,dayIndex,yearIndex,monthIndex,season,parts,terms} from '../calendar.js'
import {han,stems,branches,be} from '../rules.js'

// Local civil clock on the calendar module's UTC+9 wall-clock axis.
export const first=Date.UTC(1901,0,1),until=Date.UTC(2101,0,1)
export const floorDay=t=>Math.floor(t/DAY)*DAY
export const ring=[1,8,3,4,9,2,7,6]
export const direction=['자동','북','남서','동','남동','중앙','북서','서','북동','남']
export const palace=['','감','곤','진','손','중','건','태','간','리']
export const element=[null,4,2,0,0,2,3,3,2,1]
export const gates=['','휴문','사문','상문','두문','','개문','경문(驚)','생문','경문(景)']
export const stars=['','천봉','천예','천충','천보','천금','천심','천주','천임','천영']
export const spirits=['직부','등사','태음','육합','백호','현무','구지','구천']
export const instruments='戊己庚辛壬癸丁丙乙'
const host=n=>n===5?2:n
const fly=(n,k)=>1+mod(n-1+k,9)
const spin=(n,k)=>ring[mod(ring.indexOf(n)+k,8)]
const branchPalace=[1,8,8,3,4,4,9,2,2,7,6,6]
const penalty={戊:3,己:2,庚:8,辛:9,壬:4,癸:4}
const grave={乙:2,丙:6,丁:8}
const code={동지:174,소한:285,대한:396,입춘:852,우수:963,경칩:174,춘분:396,청명:417,곡우:528,입하:417,소만:528,망종:639,
  하지:-936,소서:-825,대서:-714,입추:-258,처서:-147,백로:-936,추분:-714,한로:-693,상강:-582,입동:-693,소설:-582,대설:-471}
export function arrange(ju,hour){
  const sign=Math.sign(ju),earth=Array(10).fill('')
  for(let i=0;i<9;i++)earth[fly(Math.abs(ju),sign*i)]=instruments[i]
  const group=Math.floor(hour/10),hidden=instruments[group]
  const source=earth.indexOf(hidden),anchor=host(source)
  const leader=host(earth.indexOf(hour%10===0?hidden:stems[hour%10]))
  // Count from the original palace (even 5), then host the final position.
  const raw=fly(source,sign*(hour%10)),envoy=host(raw)
  const starShift=mod(ring.indexOf(leader)-ring.indexOf(anchor),8)
  const doorShift=mod(ring.indexOf(envoy)-ring.indexOf(anchor),8)
  const vacancies=[mod(10-2*group,12),mod(11-2*group,12)]
  const horse=[2,11,8,5][hour%4]
  const cells=ring.map(n=>{
    const star=spin(n,-starShift),door=spin(n,-doorShift)
    const sky=earth[star],guest=star===2?earth[5]:''
    const god=mod(sign*(ring.indexOf(n)-ring.indexOf(leader)),8)
    const flags=map=>[...(sky+guest)].filter(g=>map[g]===n).join('')
    return {n,star,door,sky,guest,god,ground:earth[n],empty:vacancies.some(k=>branchPalace[k]===n),
      horse:branchPalace[horse]===n,penalty:flags(penalty),grave:flags(grave)}
  })
  return {ju,hour,source,anchor,leader,envoy,raw,earth,cells,starShift,doorShift,hidden,
    voids:vacancies.map(k=>branches[k]).join(''),horse:branches[horse],head:han(group*10)}
}
export function board(t){
  if(!Number.isFinite(t)||t<first||t>=until)throw Error('1901~2100년 사이의 날짜와 시각을 입력해 주세요.')
  const y=parts(t).year,term=terms(y).findLast(x=>x.t<=t)??terms(y-1).at(-1)
  const day=dayIndex(t+60*MIN),hour=mod(day%5*12+Math.floor((mod(t,DAY)/MIN+60)/120)%12,60)
  const yuan=Math.floor(day/5)%3,k=code[term.name]
  const ju=Math.sign(k)*Number(String(Math.abs(k))[yuan])
  const s=season(t),year=yearIndex(s.year),month=monthIndex(s.calendarYear,s.month)
  return {...arrange(ju,hour),term,yuan,day,month,year,monthElement:be(month),fu:han(day-day%5),badHour:mod(hour-day,10)===6}
}

// A civil date has two partial Zi intervals. Split a period at the actual
// solar-term minute, including when a new term preserves the same ju number.
export function segments(t){
  const start=floorDay(t),end=start+DAY
  const edges=new Set([start,end])
  for(let m=60;m<1440;m+=120)edges.add(start+m*MIN)
  for(const x of terms(parts(start).year))if(x.t>start&&x.t<end)edges.add(x.t)
  const ordered=[...edges].sort((a,b)=>a-b)
  return ordered.slice(1).map((to,i)=>({from:ordered[i],to}))
}
export function personal(b,year){
  if(year==null)return null
  const key=year%10===0?instruments[Math.floor(year/10)]:stems[year%10]
  const cell=b.cells.find(c=>c.sky===key||c.guest===key)
  return {key,n:cell.n,year,guest:cell.guest===key}
}
