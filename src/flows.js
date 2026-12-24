import {kstNow,season,dayIndex,yearIndex,monthIndex,terms,parts,timeStr,dateStr,lunar,jeol,DAY} from './calendar.js'
import {ko,phase,god,root} from './rules.js'
import {icon,pair,ageText,natSound,lunarText} from './chart.js'

const $=id=>document.getElementById(id)
const today=()=>Math.floor(kstNow()/DAY)*DAY
const dt=t=>dateStr(t)+' '+timeStr(t)
const span=(a,b)=>dt(a)+' ~ '+dt(b)+' 직전'
const absolute=(y,m)=>y*12+(m-1)
const yearOf=v=>Math.floor(v/12)
const firstMonth=y=>absolute(y,2)
const seasonYear=v=>yearOf(v-1)
const monthOf=v=>v%12+1
const edge=v=>jeol(yearOf(v),monthOf(v))
let c,decade,year,month,day,years,lo,hi,calendarValue
const decFor=t=>c.decades.findIndex(x=>t>=x.start&&t<x.end)
export function reset(chart){
  c=chart
  lo=season(c.instant).year
  hi=season(c.decades.at(-1).end-1).year
  years=Array.from({length:hi-lo+1},(_,i)=>{
    const y=i+lo
    return {start:jeol(y,2),end:jeol(y+1,2),y}
  })
  current()
}
function current(){
  const t=Math.max(c.instant,Math.min(kstNow(),c.decades.at(-1).end-1)),s=season(t)
  year=s.year;month=absolute(s.calendarYear,s.month);decade=decFor(t)
  day=Math.floor(t/DAY)*DAY
  draw('current')
}
function tile(row,value,i,label,sub,note,active,cls='',title=''){
  return `<button class="luck ${cls}" data-row="${row}" data-v="${value}" aria-pressed="${active}" title="${title}">
    <span class="ruler">${note}</span>
    <strong>${label}</strong><small>${sub}</small><div class="pair">${pair(i)}</div><b>${ko(i)}</b>
    <span>${god(c.day,i)} · ${god(c.day,root(i%12))}</span>
    <span>${phase(c.day,i)}</span>${natSound(i)}
  </button>`
}
function row(id,title,hint,html){
  return `<section class="strip"><div class="rowTitle"><h3>${title}</h3><span>${hint}</span><div class="arrows">
  <button aria-label="${title} 이전 구간" data-scroll="${id}" data-dir="-1">${icon('left')}</button>
  <button aria-label="${title} 다음 구간" data-scroll="${id}" data-dir="1">${icon('right')}</button></div></div>
  <div id="${id}" aria-label="${title} 목록" class="rail">${html}<div class="space"></div></div></section>`
}
function monthTile(v){
  const y=yearOf(v), m=monthOf(v), active=seasonYear(v)===year
  const t=terms(y)[2*(m-1)]
  return tile('m',v,monthIndex(y,m),m+'월',t.name+' '+t.day+'일',m===2?'시작 · '+y:m===1?'끝 · '+y:String(y),month===v,active?'range':'',span(edge(v),edge(v+1)))
}
function monthsHTML(start,end){
  return Array.from({length:end-start},(_,i)=>monthTile(start+i)).join('')
}
// Extend either side on demand without rendering 2,500 cards on every selection.
function extendMonths(){
  const rail=$('months')
  const first=rail.querySelector('button'),last=rail.querySelector('button:nth-last-child(2)')
  const a=Number(first.dataset.v),b=Number(last.dataset.v)+1
  if(rail.scrollLeft<rail.clientWidth/3&&a>firstMonth(lo)){
    const before=first.offsetLeft
    rail.insertAdjacentHTML('afterbegin',monthsHTML(Math.max(firstMonth(lo),a-24),a))
    rail.scrollLeft+=first.offsetLeft-before
  }
  if(rail.scrollWidth-rail.scrollLeft-rail.clientWidth<rail.clientWidth/3&&b<firstMonth(hi+1)){
    last.insertAdjacentHTML('afterend',monthsHTML(b,Math.min(b+24,firstMonth(hi+1))))
  }
}
function draw(reason){
  const old=['decades','years','months'].map(k=>$(k)?.scrollLeft||0)
  const oldPosition=$('months')?.querySelector('[data-v="'+month+'"]')?.offsetLeft-old[2]
  const dec=c.decades[decade],from=dec?.start??c.wall,to=dec?.end??c.decades[0].start
  const startY=Math.max(lo,season(from).year),endY=Math.min(hi,season(to-1).year)
  const ds=c.decades.map(({start,end,index},j)=>
    tile('d',j,index,ageText(c,start),dateStr(start),j===decFor(kstNow())?'현재 대운':(j+1)+' 대운',j===decade,'',span(start,end))).join('')
  const ys=years.map(({start,end,y})=>{
    const inside=y>=startY&&y<=endY
    const note=y===startY?'시작 ━':y===endY?'━ 끝':inside?'━':''
    return tile('y',y,yearIndex(y),y+'년',ageText(c,Math.max(start,c.birth)),note,y===year,inside?'range':'',span(start,end))
  }).join('')
  const ms=monthsHTML(firstMonth(Math.max(lo,year-1)),firstMonth(Math.min(hi,year+1)+1))
  $('flows').innerHTML=`<div class="sectionHead"><div><h2>운의 흐름</h2><p>만 나이 기준 · 일간 ${ko(c.day)[0]}의 십이운성(봉법) · 납음오행</p></div>
  <button class="outline" data-action="current">${icon('today')}오늘</button></div>
  ${row('decades','대운', (c.forward?'순행':'역행')+' · 20개 대운, 200년'+(c.a.unknown?' · 시작일 추정':'')+(dec?'':' · 첫 대운 전'),ds)}
  ${row('years','세운',`<b>${dec?ko(dec.index)+' 대운':'첫 대운 전'}</b> · ${span(from,to)}${c.a.unknown?' (추정)':''}`,ys)}
  ${row('months','월운',`<b>${year}년 ${ko(yearIndex(year))} 세운</b> · ${span(jeol(year,2),jeol(year+1,2))}`,ms)}
  <p class="caption">진한 칸은 선택한 운, 색 띠는 상위 운과 겹치는 구간입니다. 세운은 입춘부터 이듬해 입춘 전까지입니다. 2029년 이후 절기는 천문 예측값입니다.</p>`
  const align=(id,val)=>{
    const rail=$(id),el=rail.querySelector('[data-v="'+val+'"]')
    if(el)rail.scrollLeft=el.offsetLeft
  }
  $('decades').scrollLeft=old[0]
  $('years').scrollLeft=old[1]
  if(reason==='current'||reason==='y'||reason==='move'||reason==='m')ensureVisible('decades',decade)
  if(reason==='current'||reason==='d')align('years',startY)
  if(reason==='current'||reason==='move'||reason==='m')ensureVisible('years',year)
  if(reason==='m'&&Number.isFinite(oldPosition)&&year===lastYear)$('months').scrollLeft=$('months').querySelector('[aria-pressed=true]').offsetLeft-oldPosition
  else align('months',firstMonth(year))
  $('months').onscroll=extendMonths
  if(reason==='current'||reason==='m'||reason==='move')ensureVisible('months',month)
  lastYear=year
  drawCalendar()
  const key={d:['decades',decade],y:['years',year],m:['months',month]}[reason]
  if(key)$(key[0]).querySelector('[data-v="'+key[1]+'"]')?.focus({preventScroll:true})
}
let lastYear
function ensureVisible(id,v){
  const rail=$(id),item=rail.querySelector('[data-v="'+v+'"]')
  if(item&&(item.offsetLeft<rail.scrollLeft-1||item.offsetLeft+item.offsetWidth>rail.scrollLeft+rail.clientWidth+1))
    rail.scrollLeft=Math.max(0,item.offsetLeft-Math.floor(rail.clientWidth/2)+item.offsetWidth/2)
}
function choose(row,v){
  if(row==='d'){
    decade=v
    const t=c.decades[v].start,s=season(t)
    year=s.year;month=absolute(s.calendarYear,s.month);day=Math.floor(t/DAY)*DAY
  }else if(row==='y'){
    year=v
    const t=jeol(year,2)
    if(!c.decades[decade]||c.decades[decade].end<=t||c.decades[decade].start>=jeol(year+1,2))decade=decFor(Math.max(t,c.instant))
    month=firstMonth(v);day=Math.floor(t/DAY)*DAY
  }else{
    month=v;year=seasonYear(v)
    const t=edge(month)
    if(!c.decades[decade]||c.decades[decade].end<=t||c.decades[decade].start>=edge(month+1))decade=decFor(Math.max(t,c.instant))
    day=Math.floor(t/DAY)*DAY
  }
  draw(row)
}
function drawCalendar(){
  // A solar month crosses the Gregorian month boundary. Keep the selected day visible.
  const {year:y,month:m}=parts(day)
  calendarValue=absolute(y,m)
  const start=Date.UTC(y,m-1,1),end=Date.UTC(y,m,1)
  const list=terms(y).filter(v=>v.month===m)
  const days=[]
  for(let i=0;i<new Date(start).getUTCDay();i++)days.push('<div></div>')
  for(let t=start;t<end;t+=DAY){
    const d=parts(t).day,i=dayIndex(t),term=list.find(a=>a.day===d),l=lunar(t)
    days.push(`<button data-day="${t}" class="cell ${t===today()?'today':''} ${t+DAY<=edge(calendarValue)?'outside':''}" aria-pressed="${t===day}">
    <span class="num">${d}${term?'<b>'+term.name+'</b>':l?'<small>'+(l.isLeapMonth?'윤':'')+l.month+'.'+l.day+'</small>':''}</span>
    <div>${pair(i)} <span>${ko(i)}</span></div>
    <span>${phase(c.day,i)}</span> ${natSound(i)}</button>`)
  }
  $('calendarPane').innerHTML=`<div class="sectionHead"><div><h2>${y}년 ${m}월 <small>일운 달력</small></h2><p>${list.map(a=>a.name+' '+a.day+'일 '+timeStr(a.t)).join(' · ')} (UTC+9)${y>2028||y<1920?' · 예측값':''}</p></div>
  <div class="arrows"><button data-move="-1" aria-label="이전 달" ${calendarValue<=firstMonth(lo)?'disabled':''}>${icon('left')}</button><button data-move="1" aria-label="다음 달" ${calendarValue>=firstMonth(hi)+11?'disabled':''}>${icon('right')}</button></div></div>
  <div class="monthBar">${ko(monthIndex(y,m-1))}월 <span>→</span> ${list[0].name}부터 <b>${ko(monthIndex(y,m))}월</b> · ${span(edge(calendarValue),edge(calendarValue+1))}</div>
  <div class="week">${[...'일월화수목금토'].map(x=>'<b>'+x+'</b>').join('')}</div>
  <div class="days">${days.join('')}</div><div id="dayDetail"></div>
  <p class="caption">양력 날짜별 일진입니다. 회색 부분은 절입 전, 작은 숫자는 음력입니다. 음력은 2050년까지 표시합니다.</p>`
  detail()
}
function detail(){
  const i=dayIndex(day)
  $('dayDetail').innerHTML=`<b>${dateStr(day)}</b> ${lunarText(lunar(day))} <strong>${pair(i)} ${ko(i)}일</strong> ${god(c.day,i)} · ${god(c.day,root(i%12))} <span>${phase(c.day,i)} · ${natSound(i)}</span>`
}
export function flowClick(el){
  const v=el.dataset
  if(v.action==='current')current()
  if(v.row)choose(v.row,+v.v)
  if(v.scroll){
    const rail=$(v.scroll),step=rail.children[1].offsetLeft
    rail.scrollBy({left:(+v.dir)*step*Math.max(1,Math.floor(rail.clientWidth/step)-1),behavior:'smooth'})
  }
  if(v.move)choose('move',calendarValue+(+v.move))
  if(v.day){
    day=+v.day
    document.querySelector('.cell[aria-pressed=true]')?.setAttribute('aria-pressed','false')
    el.setAttribute('aria-pressed','true');detail()
  }
}
