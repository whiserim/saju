import { solarToLunar, lunarToSolar, getGapjaAt, getSolarTermsByYear, getEquationOfTime, getJeolAround } from '@fullstackfamily/manseryeok'
import { SearchSunLongitude } from 'astronomy-engine'

export const DAY=86400000, MIN=60000
export const mod=(n,m)=>((n%m)+m)%m
export const pad=n=>String(n).padStart(2,'0')
export const kstNow=()=>Date.now()+540*MIN
// All calendar numbers use UTC getters on a wall-clock axis, independent of the device zone.
export const stamp=({year,month,day,hour=0,minute=0})=>Date.UTC(year,month-1,day,hour,minute)
export function parts(t){
  const d=new Date(t)
  return {year:d.getUTCFullYear(), month:d.getUTCMonth()+1, day:d.getUTCDate(),hour:d.getUTCHours(),minute:d.getUTCMinutes()}
}
export const dateStr=t=>new Date(t).toISOString().slice(0,10).replaceAll('-','.')
export const timeStr=t=>new Date(t).toISOString().slice(11,16)
export const lastDay=(y,m)=>new Date(Date.UTC(y,m,0)).getUTCDate()
export function age(birth,t){
  if(t<Math.floor(birth/DAY)*DAY)return -1
  const b=parts(birth), d=parts(t)
  return d.year-b.year-Number(d.month*100+d.day < b.month*100+b.day)
}
export function addMonths(t,n){
  const a=parts(t), month=a.month-1+n, year=a.year+Math.floor(month/12)
  return Date.UTC(year,mod(month,12), Math.min(a.day,lastDay(year,mod(month,12)+1)))+mod(t,DAY)
}
const termNames='소한 대한 입춘 우수 경칩 춘분 청명 곡우 입하 소만 망종 하지 소서 대서 입추 처서 백로 추분 한로 상강 입동 소설 대설 동지'.split(' ')
const termCache=new Map()
export function terms(year){
  if(!termCache.has(year)){
    let list
    if(year<=2050){
      list=getSolarTermsByYear(year).map(t=>{
        // KASI 달력자료 2024 (사전 공개표) 소설과 특일 정보 계열 자료는 1분 차이. 월주 경계인 절이 아님.
        const value=year===2024&&t.name==='소설'?{...t,minute:56}:t
        return {...value,t:stamp(value)}
      })
    }else{
      list=termNames.map((name,i)=>{
        const date=new Date(Date.UTC(year,Math.floor(i/2),i%2?13:1))
        const result=SearchSunLongitude((285+15*i)%360,date,15)
        if(!result)throw Error('절기 계산 범위를 벗어났습니다.')
        const t=Math.round(result.date.getTime()/MIN)*MIN+540*MIN
        return {...parts(t),name,t}
      })
    }
    termCache.set(year,list)
  }
  return termCache.get(year)
}
export const jeol=(y,m)=>terms(y)[2*(m-1)].t
export const dayIndex=t=>mod(Math.floor(t/DAY)-Math.floor(Date.UTC(2000,0,7)/DAY),60)
export const yearIndex=y=>mod(y-4,60)
export const monthIndex=(y,m)=>mod((y-1984)*12+m,60)
export function lunar(t){
  if(parts(t).year>2050)return null
  const {year,month,day}=parts(t)
  return solarToLunar(year,month,day).lunar
}
export function season(t){
  const {year,month}=parts(t)
  const m=month-(t<jeol(year,month)?1:0)
  return {year:year-(m<2?1:0), month:m||12, calendarYear:year-Number(!m)}
}

export const defaults={year:1990,month:5,day:17,hour:14,minute:30,unknown:false,sex:'M',calendar:'solar',clock:'legal',longitude:126.98,fold:0,roll:0}
function validate(a){
  const range=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max
  if(!range(a.year,1900,2050)||!range(a.month,1,12)||!range(a.day,1,31)) throw Error('1900~2050년 사이의 생년월일을 확인해 주세요.')
  if(!['M','F'].includes(a.sex)||!['solar','lunar','leap'].includes(a.calendar)||!['legal','solarTime','fixed'].includes(a.clock)||
     ![0,1].includes(a.fold)||![0,23].includes(a.roll)||typeof a.unknown!=='boolean')throw Error('입력 형식을 확인해 주세요.')
  if(!a.unknown&&(!range(a.hour,0,23)||!range(a.minute,0,59)))throw Error('태어난 시간을 00시 00분부터 23시 59분 사이로 입력해 주세요.')
  if(!Number.isFinite(a.longitude)||a.longitude<124||a.longitude>132)throw Error('한국 출생지 경도는 124~132°로 설정해 주세요.')
}
export function normalize(raw){
  const a=Object.fromEntries(Object.keys(defaults).map(k=>[k,raw[k]??defaults[k]]))
  // Optional display metadata. Old records and unnamed charts keep their original shape.
  if(raw.name!=null){
    if(typeof raw.name!=='string'||raw.name.length>30)throw Error('명식 이름은 30자 이내로 입력해 주세요.')
    const name=raw.name.trim().replace(/[\u0000-\u001f\u007f]/g,' ')
    if(name)a.name=name
  }
  if(a.unknown){a.hour=null;a.minute=null;a.fold=0}
  validate(a)
  return a
}
function offsetAt(t){
  const {year,month,day,hour,minute}=parts(t)
  return getGapjaAt(year,month,day,hour,minute,{clock:'kst-fixed'}).clockNotice??{legalOffsetMinutes:540,dst:false}
}
function civilOffset(wall,notice){
  if(notice){
    if(notice.message.includes('건너뛴'))throw Error('한국 법정시 변경으로 존재하지 않은 출생시각입니다. 시각을 다시 확인해 주세요.')
    return notice
  }
  // Invert the embedded Asia/Seoul transitions. Resolve ambiguous folds via the library.
  for(const minutes of [540,510,600,570,507+52/60]){
    const test=offsetAt(wall+Math.round((540-minutes)*MIN))
    if(test.legalOffsetMinutes===minutes)return test
  }
  throw Error('당시 한국 법정시로 환산할 수 없습니다.')
}
export function natal(raw){
  const a=normalize(raw), {year:y,month:m,day:d,unknown}=a
  let date
  try{
    if(a.calendar==='solar'&&d>lastDay(y,m))throw Error()
    date=a.calendar==='solar'?solarToLunar(y,m,d):lunarToSolar(y,m,d,a.calendar==='leap')
    if(!date||date.solar.year>2050||date.solar.year<1900)throw Error()
    if(a.calendar!=='solar'){
      const l=lunar(stamp(date.solar))
      if(l.year!==y||l.month!==m||l.day!==d||l.isLeapMonth!==(a.calendar==='leap'))throw Error()
    }
  }catch{throw Error('존재하지 않는 날짜이거나 지원 범위 밖입니다. 양력·음력과 윤달을 확인해 주세요.')}
  const s=date.solar, birth=stamp(s)
  const args=[s.year,s.month,s.day,unknown?12:a.hour,unknown?0:a.minute,{clock:a.clock==='fixed'?'kst-fixed':'korea-legal',fold:a.fold}]
  const wall=birth+(args[3]*60+args[4])*MIN
  const gap=getGapjaAt(...args)
  const offset=a.clock==='fixed'?{legalOffsetMinutes:540,dst:false}:civilOffset(wall,gap.clockNotice)
  const instant=wall+Math.round((540-offset.legalOffsetMinutes)*MIN)
  let corrected=wall-(offset.dst?60:0)*MIN
  if(!unknown&&a.clock==='solarTime'){
    const eot=getEquationOfTime(...args)
    corrected=instant+Math.round(((a.longitude-135)*240+eot)*1000)
  }
  const day=dayIndex(corrected+(!unknown&&a.roll===23?60*MIN:0))
  const hour=unknown?null:mod(day%5*12+Math.floor((mod(corrected,DAY)/MIN+60)/120)%12,60)
  const se=season(instant)
  const year=yearIndex(se.year),month=monthIndex(se.calendarYear,se.month)
  const forward=(year%2===0)===(a.sex==='M')
  const around=getJeolAround(...args)
  const ref=forward?around.next:around.prev
  // 3 days ↔ 1 year. Work in 30-day months before adding calendar months.
  const scale=Math.abs(stamp(ref)-instant)*120
  const months=Math.floor(scale/(30*DAY)), remainder=scale%(30*DAY)
  const first=addMonths(wall,months)+remainder
  const decades=Array.from({length:20},(_,i)=>({
    start:addMonths(first,i*120),end:addMonths(first,(i+1)*120),
    index:mod(month+(forward?1:-1)*(i+1),60)
  }))
  const notes=[]
  if(unknown)notes.push('시간 미상으로 시주를 제외했습니다. 대운 시작은 정오를 적용한 추정치입니다.')
  if(gap.sajuBoundary&&(unknown||gap.nearBoundary)){
    const b=gap.sajuBoundary
    notes.push(b.term.name+' '+timeStr(stamp(b.at))+'(UTC+9) 경계입니다. 절입 전 '+b.before.yearPillar+'년 '+b.before.monthPillar+'월, 이후 '+b.after.yearPillar+'년 '+b.after.monthPillar+'월입니다. '+(unknown?'정오 기준이라 연·월주와 대운이 달라질 수 있습니다.':'분 단위 자료라 경계에서 결과가 달라질 수 있습니다.'))
  }else if(gap.nearBoundary)notes.push('분 단위 절입 시각과 가까워 연·월주가 달라질 수 있습니다.')
  if(gap.clockNotice)notes.push(gap.clockNotice.message)
  if(!unknown&&(corrected!==wall||instant!==wall))notes.push('입력 시각을 환산했습니다. 일주·시주 적용 시각 '+dateStr(corrected)+' '+timeStr(corrected)+(offset.dst?' · 서머타임 반영':'')+' / 절입 대조 '+dateStr(instant)+' '+timeStr(instant)+' (UTC+9)')
  if(s.year<1920||s.year>2028)notes.push('이 연도의 절입은 천문 계산값입니다.')
  return {a,birth,wall,instant,corrected,solar:s,lunar:date.lunar,day,cols:[hour,day,month,year],forward,decades,notes,ref,months,remDays:Math.floor(remainder/DAY)}
}
