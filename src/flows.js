import {kstNow,season,dayIndex,yearIndex,monthIndex,terms,parts,timeStr,dateStr,lunar,jeol,DAY,addMonths,pad} from './calendar.js'
import {ko,phase,god,root,names,periodNames,stems,sk,se,elements} from './rules.js'
import {monthQi,qiOnDay} from './month-qi.js'
import {showTrends,revealTrend} from './luck-view.js'
import {interpret} from './na-eum.js'
import {icon,pair,ageText,natSound,naeumVisible,lunarText} from './chart.js'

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
let cursor,minMonth,maxMonth,redrawChart
let calendarQi,chukDays=9
const chukKey='dalgyul.chukDays'
try{if(localStorage.getItem(chukKey)==='8')chukDays=8}catch{}
const decFor=t=>c.decades.findIndex(x=>t>=x.start&&t<x.end)
const rowIds={d:'decades',y:'years',m:'months'}
const opened=new Set()
const atMonth=t=>{const s=season(t);return absolute(s.calendarYear,s.month)}
const civilMonth=t=>{const d=parts(t);return absolute(d.year,d.month)}
const clamp=(t,a,b)=>Math.max(a,Math.min(b-1,t))
export function selectedPeriods(){
  const dec=c.decades[decade]
  const item=(n,key,index,value,min,max,label,sub,start,end)=>({
    name:periodNames[n],key,index,value,label,sub,range:span(start,end),
    prev:value>min,next:value<max
  })
  return [
    item(0,'m',monthIndex(yearOf(month),monthOf(month)),month,minMonth,maxMonth,
      yearOf(month)+'.'+pad(monthOf(month)),terms(yearOf(month))[2*(monthOf(month)-1)].name,edge(month),edge(month+1)),
    item(1,'y',yearIndex(year),year,lo,hi,year+'년',ageText(c,Math.max(c.birth,jeol(year,2))),jeol(year,2),jeol(year+1,2)),
    item(2,'d',dec?.index??null,decade,c.decades[0].start>c.instant?-1:0,c.decades.length-1,
      dec?(decade+1)+'대운':'첫 대운 전',dec?ageText(c,dec.start):'미진입',dec?.start??c.instant,dec?.end??c.decades[0].start)
  ]
}
function soundPanel(id){
  const key=id==='day'?'day':Object.keys(rowIds).find(k=>rowIds[k]===id)
  const dec=c.decades[decade]
  if(key==='d'&&!dec)return ''
  const [kind,visitor,period]={
    d:['대운',dec?.index,dec?dateStr(dec.start)+' 시작':''],
    y:['세운',yearIndex(year),year+'년'],
    m:['월운',monthIndex(yearOf(month),monthOf(month)),yearOf(month)+'년 '+monthOf(month)+'월'],
    day:['일운',dayIndex(day),dateStr(day)]
  }[key]
  const cards=c.cols.map((i,k)=>{
    if(i===null)return `<div class="reading noHour"><b>시주 미상</b><p>시간을 모르면 시주 납음은 비교에서 제외합니다.</p></div>`
    const r=interpret(i,visitor)
    return `<div class="reading">
      <div><b>${names[k]} · ${ko(i)}</b> ${natSound(i)}<strong data-verdict="${r.kind}">${r.kind}</strong></div>
      <p class="direction">${r.detail}</p>
      <p>${r.explanation}</p>
      <a href="${r.href}" target="_blank" rel="noopener noreferrer" title="삼명통회 권1 ${r.heading}">${r.heading.slice(-3)} 원문 ↗</a>
    </div>`
  }).join('')
  return `<details class="soundPanel" data-panel="${key}" ${opened.has(key)?'open':''}>
    <summary><b>${kind} 납음 비교</b><span>${period} · ${ko(visitor)} ${natSound(visitor)}</span>${icon('down')}</summary>
    <div class="readings">${cards}</div>
    <p class="caption">『삼명통회』 권1의 원국 납음별 설명을 선택한 운에 적용한 참고 해석입니다. 조건부는 추가 조건을 확인해야 합니다. 판단 보류는 길흉을 가를 근거가 부족해 두 납음의 의미와 원국에서 살필 점을 표시합니다.</p>
  </details>`
}
function wirePanels(){
  document.querySelectorAll('.soundPanel').forEach(panel=>{
    panel.ontoggle=()=>{
      if(!panel.isConnected)return
      if(panel.open)opened.add(panel.dataset.panel)
      else opened.delete(panel.dataset.panel)
    }
  })
}
export function reset(chart,onSelection){
  opened.clear()
  c=chart;redrawChart=onSelection
  minMonth=atMonth(c.instant)
  maxMonth=atMonth(c.decades.at(-1).end-1)
  lo=season(c.instant).year
  hi=season(c.decades.at(-1).end-1).year
  years=Array.from({length:hi-lo+1},(_,i)=>{
    const y=i+lo
    return {start:jeol(y,2),end:jeol(y+1,2),y}
  })
  current()
}
function selectAt(t,reason){
  cursor=clamp(t,c.instant,c.decades.at(-1).end)
  month=atMonth(cursor);year=seasonYear(month);decade=decFor(cursor)
  day=Math.floor(cursor/DAY)*DAY
  draw(reason)
}
function current(){selectAt(kstNow(),'current')}
function stepPeriod(key,dir,scope){
  const p=selectedPeriods().find(x=>x.key===key)
  if(!p||!(dir>0?p.next:p.prev))return
  // Keep the same position in time when possible. Solar terms and decade
  // boundaries can move relative to the civil date, especially near February.
  if(key==='d'){
    const d=c.decades[decade+dir]
    const t=d?(decade<0?d.start:clamp(addMonths(cursor,dir*120),d.start,d.end)):c.decades[0].start-1
    selectAt(t,'stepD')
  }else{
    const delta=dir*(key==='m'?1:12), target=month+delta
    selectAt(clamp(addMonths(cursor,delta),edge(target),edge(target+1)),'step')
  }
  const selector=`${scope} [data-period="${key}"]`
  const next=document.querySelector(selector+`[data-dir="${dir}"]:enabled`)??document.querySelector(selector+':enabled')
  next?.focus({preventScroll:true})
}
function tile(row,value,i,label,sub,note,active,cls='',title=''){
  return `<button class="luck ${cls}" data-row="${row}" data-v="${value}" aria-pressed="${active}" title="${title}" ${row==='m'&&(value<minMonth||value>maxMonth)?'disabled':''}>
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
  <div id="${id}" aria-label="${title} 목록" class="rail">${html}<div class="space"></div></div>${soundPanel(id)}</section>`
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
  redrawChart()
  const old=['decades','years','months'].map(k=>$(k)?.scrollLeft||0)
  const oldPosition=$('months')?.querySelector('[data-v="'+month+'"]')?.offsetLeft-old[2]
  const dec=c.decades[decade],from=dec?.start??c.instant,to=dec?.end??c.decades[0].start
  const startY=Math.max(lo,season(from).year),endY=Math.min(hi,season(to-1).year)
  const ds=c.decades.map(({start,end,index},j)=>
    tile('d',j,index,ageText(c,start),dateStr(start),j===decFor(kstNow())?'현재 대운':(j+1)+' 대운',j===decade,'',span(start,end))).join('')
  const ys=years.map(({start,end,y})=>{
    const inside=y>=startY&&y<=endY
    const note=y===startY?'시작 ━':y===endY?'━ 끝':inside?'━':''
    return tile('y',y,yearIndex(y),y+'년',ageText(c,Math.max(start,c.birth)),note,y===year,inside?'range':'',span(start,end))
  }).join('')
  const ms=monthsHTML(firstMonth(Math.max(lo,year-1)),firstMonth(Math.min(hi,year+1)+1))
  $('flows').innerHTML=`<div class="sectionHead"><div><h2>운의 흐름</h2><p><span class="naeum">운을 누르면 원국과 납음을 비교합니다. · </span>만 나이 기준 · 일간 ${ko(c.day)[0]}의 봉법</p></div>
  <button class="outline" data-action="current">${icon('today')}오늘</button></div>
  <section id="luckTrends" aria-label="분야별 길흉 그래프"></section>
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
  if(reason!=='d')ensureVisible('decades',Math.max(0,decade))
  if(['current','d','stepD'].includes(reason))align('years',startY)
  if(!['d','y'].includes(reason))ensureVisible('years',year)
  if(['m','step','day'].includes(reason)&&Number.isFinite(oldPosition)&&year===lastYear)$('months').scrollLeft=$('months').querySelector('[aria-pressed=true]').offsetLeft-oldPosition
  else align('months',firstMonth(year))
  $('months').onscroll=extendMonths
  ensureVisible('months',month)
  lastYear=year
  drawCalendar()
  const key={d:['decades',decade],y:['years',year],m:['months',month]}[reason]
  if(key)$(key[0]).querySelector('[data-v="'+key[1]+'"]')?.focus({preventScroll:true})
}
let lastYear
export function revealPeriods(){
  revealTrend()
  ensureVisible('decades',Math.max(0,decade))
  ensureVisible('years',year)
  ensureVisible('months',month)
}
function ensureVisible(id,v){
  const rail=$(id),item=rail.querySelector('[data-v="'+v+'"]')
  if(item&&(item.offsetLeft<rail.scrollLeft-1||item.offsetLeft+item.offsetWidth>rail.scrollLeft+rail.clientWidth+1))
    rail.scrollLeft=Math.max(0,item.offsetLeft-Math.floor(rail.clientWidth/2)+item.offsetWidth/2)
}
function choose(row,v){
  if(naeumVisible()&&rowIds[row])opened.add(row)
  if(row==='d')return selectAt(c.decades[v].start,row)
  const v0=row==='y'?firstMonth(v):v
  const start=edge(v0),end=edge(v0+(row==='y'?12:1))
  const dec=c.decades[decade]
  const overlap=dec&&dec.start<end&&dec.end>start
  selectAt(overlap?Math.max(dec.start,start):start,row)
}
const stemName=p=>sk[p.stem]+elements[se(p.stem)]
const qiName=p=>ko(p.pillar)+'월 '+p.kind+' '+stemName(p)
const qiDate=t=>parts(t).month+'/'+parts(t).day+' '+timeStr(t)
function qiTimeline(periods,nextTerm){
  return `<div class="qiTimeline" aria-label="월지 지장간 시작 시각">
    ${periods.map(p=>`<div class="qiPhase" data-qi="${p.kind}" data-from="${p.start}" data-until="${p.end}" title="${qiName(p)} · ${span(p.start,p.end)}">
      <b class="han e${se(p.stem)}">${stems[p.stem]}</b>
      <div><strong>${p.kind} · ${stemName(p)}</strong>
        <small>${p.kind==='본기'?nextTerm+' 전까지':(p.end-p.start)/DAY+'일'}</small>
        <time>${qiDate(p.start)}<span> 시작</span></time></div>
    </div>`).join('')}
  </div>`
}
function qiMark(periods,t){
  const change=periods.find(p=>p.start>=t)
  const badge=change?`<span class="qiChange" data-qi="${change.kind}">${change.kind} ${stems[change.stem]}<time>${timeStr(change.start)}</time></span>`:''
  const line=periods.map(p=>{
    const length=Math.min(t+DAY,p.end)-Math.max(t,p.start)
    return `<i data-qi="${p.kind}" style="flex:${length/DAY}"></i>`
  }).join('')
  return badge+`<span class="qiLine" aria-hidden="true">${line}</span>`
}
function qiDetail(periods){
  return periods.map((p,i)=>`${i?' → '+timeStr(p.start)+'부터 ':''}${qiName(p)} (${stems[p.stem]})`).join('')
}
function drawCalendar(){
  // A solar month crosses the Gregorian month boundary. Keep the selected day visible.
  const {year:y,month:m}=parts(day)
  calendarValue=absolute(y,m)
  const start=Date.UTC(y,m-1,1),end=Date.UTC(y,m,1)
  const list=terms(y).filter(v=>v.month===m)
  const previous=monthQi(yearOf(calendarValue-1),monthOf(calendarValue-1),chukDays).at(-1)
  const periods=monthQi(y,m,chukDays)
  calendarQi=[previous,...periods]
  const nextTerm=terms(yearOf(calendarValue+1))[2*(monthOf(calendarValue+1)-1)].name
  const chukChoice=m===1?`<label class="qiChoice">축월 여기
    <select id="chukDays"><option value="9" ${chukDays===9?'selected':''}>계수 9일</option><option value="8" ${chukDays===8?'selected':''}>계수 8일</option></select>
  </label>`:''
  const days=[]
  for(let i=0;i<new Date(start).getUTCDay();i++)days.push('<div></div>')
  for(let t=start;t<end;t+=DAY){
    const d=parts(t).day,i=dayIndex(t),term=list.find(a=>a.day===d),l=lunar(t)
    const outside=t+DAY<=c.instant||t>=c.decades.at(-1).end
    const qi=qiOnDay(calendarQi,t)
    const hint=qi.map(p=>qiName(p)+' · '+span(p.start,p.end)).join(' / ')
    days.push(`<button data-day="${t}" class="cell ${t===today()?'today':''} ${t+DAY<=edge(calendarValue)?'outside':''}" aria-pressed="${t===day}" ${outside?'disabled':''} title="${outside?'출생부터 마지막 대운까지 선택할 수 있습니다. ':''}${hint}">
    <span class="num">${d}${term?'<b>'+term.name+'</b>':l?'<small>'+(l.isLeapMonth?'윤':'')+l.month+'.'+l.day+'</small>':''}</span>
    <div>${pair(i)} <span>${ko(i)}</span></div>
    <span>${phase(c.day,i)} ${natSound(i)}</span>${qiMark(qi,t)}</button>`)
  }
  $('calendarPane').innerHTML=`<div class="sectionHead"><div><h2>${y}년 ${m}월 <small>일운 달력</small></h2><p>${list.map(a=>a.name+' '+a.day+'일 '+timeStr(a.t)).join(' · ')} (UTC+9)${y>2028||y<1920?' · 예측값':''}</p></div>
  <div class="arrows"><button data-move="-1" aria-label="이전 달" ${calendarValue<=civilMonth(c.instant)?'disabled':''}>${icon('left')}</button><button data-move="1" aria-label="다음 달" ${calendarValue>=civilMonth(c.decades.at(-1).end-1)?'disabled':''}>${icon('right')}</button></div></div>
  <section class="monthBar">
    <div class="monthSpan"><div>${ko(previous.pillar)}월 → ${list[0].name}부터 <b>${ko(periods[0].pillar)}월 지장간</b> · ${span(edge(calendarValue),edge(calendarValue+1))}</div>${chukChoice}</div>
    ${qiTimeline(periods,nextTerm)}
  </section>
  <div class="week">${[...'일월화수목금토'].map(x=>'<b>'+x+'</b>').join('')}</div>
  <div class="days">${days.join('')}</div><div id="dayDetail"></div><div id="dailyReading"></div>
  <p class="caption">회색은 절입 전, 작은 숫자는 음력입니다. 음력은 2050년까지 표시합니다. 다른 날을 선택하면 정오 기준으로 운을 맞춥니다.</p>`
  if($('chukDays'))$('chukDays').onchange=e=>{
    chukDays=Number(e.target.value)
    try{localStorage.setItem(chukKey,String(chukDays))}catch{}
    drawCalendar()
    $('chukDays').focus({preventScroll:true})
  }
  detail()
}
function detail(){
  const i=dayIndex(day)
  for(const el of document.querySelectorAll('.qiPhase')){
    el.classList.toggle('isActive',cursor>=+el.dataset.from&&cursor<+el.dataset.until)
  }
  $('dayDetail').innerHTML=`<b>${dateStr(day)}</b> ${lunarText(lunar(day))} <strong>${pair(i)} ${ko(i)}일</strong> ${god(c.day,i)} · ${god(c.day,root(i%12))} <span>${phase(c.day,i)}<span class="naeum"> · ${natSound(i)}</span></span>`
  const active=qiOnDay(calendarQi,day)
  $('dayDetail').insertAdjacentHTML('beforeend',`<span class="qiDetail"><b>월지 지장간</b> ${qiDetail(active)}</span>`)
  $('dailyReading').innerHTML=soundPanel('day')
  wirePanels()
  showTrends(c,cursor,chukDays,t=>selectAt(t,'trend'))
}
export function flowClick(el){
  const v=el.dataset
  if(v.period)return stepPeriod(v.period,+v.dir,el.closest('.matrix')?'.matrix':'.periodChart')
  if(v.action==='current')current()
  if(v.row)choose(v.row,+v.v)
  if(v.scroll){
    const rail=$(v.scroll),step=rail.children[1].offsetLeft
    rail.scrollBy({left:(+v.dir)*step*Math.max(1,Math.floor(rail.clientWidth/step)-1),behavior:'smooth'})
  }
  if(v.move){
    const target=calendarValue+(+v.move)
    selectAt(edge(target),'move')
  }
  if(v.day){
    if(naeumVisible())opened.add('day')
    const t=+v.day===day?cursor:clamp(+v.day+DAY/2,c.instant,c.decades.at(-1).end)
    if(atMonth(t)!==month||decFor(t)!==decade){
      selectAt(t,'day')
      document.querySelector('.cell[aria-pressed=true]')?.focus({preventScroll:true})
    }else{
      cursor=t;day=+v.day
      document.querySelector('.cell[aria-pressed=true]')?.setAttribute('aria-pressed','false')
      el.setAttribute('aria-pressed','true');detail()
    }
    const target=$('dayDetail')
    if(target.getBoundingClientRect().bottom>window.innerHeight-(naeumVisible()?160:0))target.scrollIntoView({block:'start',behavior:'smooth'})
  }
}
