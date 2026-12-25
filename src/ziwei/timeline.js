import {DAY,dateStr,dayIndex,parts,addMonths} from '../calendar.js'
import {han,branches} from '../rules.js'
import {icon,lunarText,ageText} from '../chart.js'
import {levels,reading,step,koName,palaceName,transforms} from './engine.js'
import {koreanLunar} from './dates.js'

const span=(from,to)=>dateStr(from)+' ~ '+dateStr(to-DAY)
const md=t=>dateStr(t).slice(5)
const inputDate=t=>dateStr(t).replaceAll('.','-')
const monthText=m=>(m.isLeapMonth?'윤':'')+m.month+'월'+(m.half?' '+m.half+'반':'')
const periodText=p=>p.index<0?'첫 대한 전':p.first+'~'+p.last+'년'
const arrows=(dir,z,i,caption,disabled,t)=>`<button data-z="${z}" data-i="${i}" data-dir="${dir}" ${t!=null?'data-date="'+t+'"':''} aria-label="${dir<0?'이전':'다음'} ${caption}" ${disabled?'disabled':''}>${icon(dir<0?'left':'right')}</button>`
export function controls({b,r,level}){
  const prev=step(b,r,level,-1),next=step(b,r,level,1)
  const text=[null,periodText(r.period),r.year+'년',r.year+'년 '+monthText(r.month),dateStr(r.t)][level]
  return `<div class="zControls">
    <div class="zLevels">${levels.map((l,i)=>`<button data-z="layer" data-i="${i}" aria-pressed="${i===level}">${l}반</button>`).join('')}</div>
    ${level?`<div class="zArrows">${arrows(-1,'step',level,levels[level],prev<b.min||prev===r.t)}<b>${text}</b>${arrows(1,'step',level,levels[level],next>b.max||next===r.t)}</div>`:''}
  </div>`
}
function rail(i,description,buttons){
  return `<div class="zRailBlock"><div class="zHeading"><h3>${levels[i]}</h3><span>${description}</span>
    <div class="zArrows">${arrows(-1,'scroll',i,levels[i]+' 목록')}${arrows(1,'scroll',i,levels[i]+' 목록')}</div></div>
    <div class="zRail" id="zRail${i}">${buttons.join('')}</div></div>`
}
const choice=(i,t,pressed,a,b,c,range='')=>`<button data-z="go" data-i="${i}" data-date="${t}" aria-pressed="${pressed}" class="${range}"><span>${a}</span><b>${b}</b><small>${c}</small></button>`
export function timeline({b,r,outside,settings}){
  const {t,year,period,month}=r
  const summary=(j,caption)=>{
    const layer=r.layers[j]
    const chips=layer.mutagen.map((s,k)=>{
      const i=b.stars.find(x=>x.star.name===s).index
      return `<button data-z="natal" data-i="${i}"><span class="zMark" data-hua="${k}">${transforms[k][1]}</span> ${koName(s)} <span>${palaceName(b.palaces[i].name)}</span></button>`
    }).join('')
    return `<div><h3>${caption} · ${layer.heavenlyStem}${layer.earthlyBranch}<span>본명 ${palaceName(b.palaces[layer.index].name)}에 위치</span></h3><div>${chips}</div></div>`
  }
  return `<div class="zHeading"><h2>운 탐색</h2><button class="outline" data-z="current" ${outside?'disabled':''}>${icon('today')}현재 운</button>
    <input aria-label="운 기준일 (양력)" type="date" id="zDate" min="${inputDate(b.min)}" max="${inputDate(b.max)}" value="${inputDate(t)}"></div>
    <p class="zMoment">${dateStr(t)} · ${lunarText(r.date)} · ${ageText(b.c,t)} · 소한 ${b.palaces[r.small].earthlyBranch}궁
    <button data-z="plate">명반 보기 ${icon('up')}</button></p>
    <div class="zPeriods">${summary(1,period.index<0?'동한':'대한 '+period.first+'~'+period.last)}${summary(2,'유년 '+year)}</div>
    ${rail(1,span(period.start,period.end),b.periods.filter(p=>p.start<p.end).map((p,i)=>choice(1,p.start,p===period,p.index<0?'첫 대한 전':i+'대한 · '+p.stem,p.first+'~'+p.last,'만 '+p.ages.join('~')+'세')))}
    ${rail(2,'색 띠는 선택한 대한의 유년 범위입니다.',b.years.map(y=>{
      const p=y.year
      const range=p<period.first||p>period.last?'':'inRange'+(p===period.first?' rangeStart':'')+(p===period.last?' rangeEnd':'')
      return choice(2,y.start,p===year,y.ganji,p+'년','만 '+y.age+'세',range)
    }))}
    ${rail(3,span(Math.max(b.min,month.start),month.end),r.months.map(m=>choice(3,Math.max(b.min,m.start),m===month,m.ganji,monthText(m),md(Math.max(b.min,m.start))+'~'+md(m.end-DAY))))}
    <p class="caption">설날을 기준으로 한 해가 바뀝니다. 유년의 만 나이는 시작일 기준입니다. 윤달은 15일까지 전반, 16일부터 후반으로 나눕니다. 양력 2051년 이후는 천문 예측값입니다.</p>
    <div id="zCalendar" tabindex="-1">${dayCalendar({b,r,settings})}</div>`
}

export function dayCalendar({b,r,settings}){
  const {t}=r, lunar=settings?.lunarGrid===true
  const {year,month}=parts(t)
  const start=lunar?r.days[0].t:Date.UTC(year,month-1,1)
  const end=lunar?r.days.at(-1).t+DAY:Date.UTC(year,month,1)
  const title=lunar?r.year+'년 '+monthText(r.month).split(' ')[0]:year+'년 '+month+'월'
  const unit=lunar?'음력':'양력', other=lunar?'양력':'음력'
  const prev=Math.max(b.min,lunar?start-DAY:addMonths(t,-1))
  const next=Math.min(b.max,lunar?end:addMonths(t,1))
  const before=new Date(start).getUTCDay()

  // Slice the visible page at actual 유월 boundaries, including New Year and leap day 16.
  // Each slice uses its own chart so even the unselected dates show the right daily palace.
  const ranges=[]
  for(let from=Math.max(b.min,start);from<end&&from<=b.max;){
    const active=r.month.start<=from&&from<r.month.end
    const {month,days}=active?r:reading(b,from)
    const to=Math.min(month.end,end,b.max+DAY)
    ranges.push({from,to,month,days,active})
    from=to
  }
  const bands=ranges.map(({from,to,month,active})=>{
    const first=(from-start)/DAY+1,last=(to-start)/DAY
    const label=lunar?md(from)+' ~ '+md(to-DAY):first+(first===last?'':'~'+last)+'일'
    return `<button data-z="go" data-i="3" data-date="${from}" aria-pressed="${active}">
      <b>${label}</b> ${lunar?'':'음력 '}${monthText(month)} · ${month.ganji}</button>`
  }).join('')
  const cells=Array.from({length:(end-start)/DAY},(_,j)=>{
    const time=start+j*DAY, date=koreanLunar(time)
    const range=ranges.find(x=>x.from<=time&&time<x.to)
    const d=range?.days[date.day-1]
    const boundary=time===range?.month.start
    const ganji=d?.ganji??han(dayIndex(time))
    const palace=d?'명궁 '+branches[(d.index+2)%12]:'범위 밖'
    const secondary=lunar?md(time):(date.isLeapMonth?'윤':'')+date.month+'.'+String(date.day).padStart(2,'0')
    const label=`양력 ${dateStr(time)} 음력 ${monthText(date)} ${date.day}일 ${ganji} ${palace}`
    const marker=boundary?' · '+monthText(range.month)+' 유월 시작':''
    return `<button data-z="go" data-i="4" data-date="${time}" aria-pressed="${time===t}" ${d?'':'disabled'}
      class="${range?.active?'zInMonth':''}${boundary?' zMonthStart':''}"
      ${j===0?'style="grid-column:'+(before+1)+'"':''} aria-label="${label+marker}" title="${label+marker}">
      <span>${j+1}<small>${secondary}</small></span><b>${ganji}</b><small>${palace}</small></button>`
  }).join('')
  return `<div class="zHeading zDayHead"><h3>유일 달력</h3>
    <div class="zDateMode" role="group" aria-label="유일 달력 기준">
      <button data-z="calendar" data-i="0" aria-pressed="${!lunar}">양력</button>
      <button data-z="calendar" data-i="1" aria-pressed="${lunar}">음력</button>
    </div>
    <span>작은 날짜는 ${other}입니다.</span>
    <div class="zArrows">${arrows(-1,'go',lunar?3:4,unit+' 월',start<=b.min,prev)}
      <b aria-live="polite">${title}</b>${arrows(1,'go',lunar?3:4,unit+' 월',end>b.max,next)}</div></div>
    <div class="zMonthBands" role="group" aria-label="유월 구간"><b>유월</b>${bands}<span>유월 시작</span></div>
    <div class="zWeek">${[...'일월화수목금토'].map(x=>'<b>'+x+'</b>').join('')}</div>
    <div class="zDays">${cells}</div>
    <div class="zMoment"><span>양력 ${dateStr(t)} · ${lunarText(r.date)} · ${han(dayIndex(t))}일 · 유일 명궁 ${b.palaces[r.layers[4].index].earthlyBranch}</span>
      <button data-z="dayPlate">유일반 보기 ${icon('up')}</button></div>`
}
