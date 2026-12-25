import {DAY,MIN,mod,parts,terms,dayIndex,yearIndex,monthIndex,dateStr,timeStr} from '../calendar.js'
import {SearchSunLongitude} from 'astronomy-engine'
import {han} from '../rules.js'

// 北 at zero, clockwise. Odd slots lie between the numbered palaces.
// Taiyi numbering deliberately differs from the Lo Shu used in Qimen.
export const ring='子丑艮寅卯辰巽巳午未坤申酉戌乾亥'
export const gods='地主 陽德 和德 呂申 高叢 太陽 大炅 大神 大威 天道 大武 武德 太蔟 陰主 陰德 大義'.split(' ')
export const godKo='지주 양덕 화덕 여신 고총 태양 대경 대신 대위 천도 대무 무덕 태주 음주 음덕 대의'.split(' ')
export const gua='·乾離艮震中兌坤坎巽',names='·건리간진중태곤감손'
export const dirs=['북','북동','동','남동','남','남서','서','북서']
export const houses=[8,3,4,9,2,7,6,1]
export const pos=n=>n===5?null:houses.indexOf(n)*2
export const palace=n=>names[n]+n+'궁'
export const spot=i=>ring[i]+' · '+godKo[i]+'('+gods[i]+')'
export const schemes=['연계','월계','일계','시계']
export const unit=['해','절기월','날','시진']
export const epochs=10153917
export const upper=Date.UTC(2500,0,1)-MIN
const turns=[1,2,3,4,6,7,8,9]
const eye=[11,12,13,14,14,15,0,1,2,3,4,5,6,7,8,9,10,10]
const branches=[0,1,3,4,5,7,8,9,11,12,13,15]
const reduce=n=>n%10||n/10
function count(from,destination){
  const path=[]
  if(from===destination)path.push(houses[from/2])
  for(let i=from;i!==destination;i=(i+1)%16){
    if(i%2===0)path.push(houses[i/2])
    else if(i===from)path.push(1)
  }
  const n=path.reduce((x,y)=>x+y,0),chief=reduce(n)
  return {from,path,n,chief,aide:reduce(3*chief)}
}
export function bureau(ju,yin=false){
  if(!Number.isInteger(ju)||ju<1||ju>72)throw RangeError('국수는 1~72 사이입니다.')
  const k=ju-1,turn=yin?8:0
  const center=turns[Math.floor(k/3)%8],house=yin?10-center:center
  const wen=(eye[k%18]+turn)%16
  const plan=branches[mod((yin?8:2)-k,12)]
  const strike=mod(wen+2-plan,16)
  const at=pos(house),host=count(wen,at),guest=count(strike,at)
  const places={tai:at,wen,strike,plan,hc:pos(host.chief),ha:pos(host.aide),gc:pos(guest.chief),ga:pos(guest.aide)}
  return {ju,yin,house,phase:k%3,host,guest,places}
}

const entry=['소한','입춘','경칩','청명','입하','망종','소서','입추','백로','한로','입동','대설']
const old=new Map()
// Proleptic Gregorian, fixed UTC+9 for comparison across centuries.
export function boundary(year,index){
  if(year>=1900&&year<=2050)return terms(year)[index].t
  const key=year*24+index
  if(!old.has(key)){
    const d=new Date(Date.UTC(year,Math.floor(index/2),index%2?13:1))
    const t=SearchSunLongitude((285+index*15)%360,d,16)
    if(!t)throw Error('절기를 계산할 수 없습니다.')
    old.set(key,(Math.round(t.date.getTime()/MIN)+540)*MIN)
  }
  return old.get(key)
}
// Start on the first available annual plate so the graph and the clock always agree.
export const lower=boundary(1400,2)
export function annual(year){
  const total=epochs+year
  return {...bureau(mod(total-1,72)+1),total,year}
}
// Liang Tianjian 3, 乙酉, corresponds to Julian July 7 / Gregorian July 9.
// Daily and double-hour cycles turn together at 23:00.
const anchor=Date.UTC(504,6,9)
export const dayTotal=t=>707501061+Math.floor((t+60*MIN-anchor)/DAY)
const fmt=t=>dateStr(t)+' '+timeStr(t)
export function charts(t){
  if(!Number.isFinite(t)||t<lower||t>upper)throw RangeError('1400~2499년의 날짜와 시각을 선택하세요.')
  const {year:y,month:m}=parts(t)
  const year=y-Number(t<boundary(y,2)),seq=epochs+year
  const month=m-Number(t<boundary(y,(m-1)*2)),calendarYear=y-Number(!month)
  const mi=month||12,order=mod(mi-2,12)+1
  const day=dayTotal(t),slot=Math.floor(mod(t+60*MIN,DAY)/(120*MIN))
  const d=dayIndex(t+60*MIN)
  const summer=boundary(y,11),winter=boundary(y,23)
  const yin=t>=summer&&t<winter
  const hourStart=Math.floor((t+60*MIN)/(120*MIN))*120*MIN-60*MIN
  const dayStart=Math.floor((t+60*MIN)/DAY)*DAY-60*MIN
  const solstice=[summer,winter].find(x=>x>hourStart&&x<hourStart+120*MIN)
  const open=solstice&&t>=solstice?solstice:hourStart
  const close=solstice&&t<solstice?solstice:hourStart+120*MIN
  const specs=[
    [seq,boundary(year,2),boundary(year+1,2),yearIndex(year),year+'년 · 입춘',epochs+' + '+year],
    [(seq-1)*12+order,boundary(calendarYear,2*(mi-1)),boundary(calendarYear+Number(mi===12),2*(mi%12)),monthIndex(calendarYear,mi),entry[mi-1]+' · '+order+'번째 달','('+seq+' − 1) × 12 + '+order],
    [day,dayStart,dayStart+DAY,d,dateStr(dayStart+60*MIN),'707501061 + '+(day-707501061)+'일'],
    [day*12+slot+1,open,close,mod((d%5)*12+slot,60),timeStr(open)+' ~ '+timeStr(close),day+' × 12 + '+slot+' + 1']
  ]
  return specs.map(([total,start,end,index,label,formula],s)=>({
    ...bureau(mod(total-1,72)+1,s===3&&yin),s,year,total,start,end,label,formula,pillar:han(index),
    range:fmt(start)+' ~ '+fmt(end),split:s===3&&!!solstice
  }))
}
export function move(t,s,dir){
  const c=charts(t)[s]
  return Math.max(lower,Math.min(upper,dir>0?c.end:c.start-MIN))
}
export const atYear=year=>Date.UTC(year,6,1,12)
export const title=c=>(c.yin?'음둔':'양둔')+' '+c.ju+'국'
