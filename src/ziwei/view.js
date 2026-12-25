import {dateStr,kstNow,parts} from '../calendar.js'
import {icon,lunarText,ageText} from '../chart.js'
import {board,reading,step,hourLabel,levels,floorDay,neighbours} from './engine.js'
import {plate,nameAt,comparison,detail} from './plate.js'
import {scoreChart} from './score.js'
import {analyzeDecades} from './decades.js'
import {decadeView} from './decade-view.js'
import {birthSummary,copyText,facts,headline} from './profile.js'
import {timeline,controls} from './timeline.js'

function options(settings){
  return Object.entries({trine:'삼방사정',misc:'잡성',han:'한자'}).map(([key,text])=>
    `<label class="glassSwitch">${text}<input role="switch" type="checkbox" data-opt="${key}" ${settings[key]?'checked':''}></label>`).join('')
}
const assumption=i=>`<div class="zAssume"><b>태어난 시간 미상</b>
  <p>명궁과 별의 위치는 시진에 따라 달라집니다. 보정 후의 시진을 가정해 명반을 살펴보세요. 가정한 값은 저장하지 않습니다.</p>
  <div>${Array.from({length:12},(_,j)=>`<button data-z="hour" data-i="${j}" aria-pressed="${j===i}">${hourLabel(j)}</button>`).join('')}</div></div>`
function status({b,r,level,focus,outside}){
  const l=r.layers[level]
  return `<b>${levels[level]}반 · ${nameAt(l,focus)} ${b.palaces[focus].earthlyBranch}</b>
    <span>${dateStr(r.t)} · ${lunarText(r.date)} · ${ageText(b.c,r.t)}</span>
    ${r.period.index<0?'<span>첫 대한 전 · 동한</span>':''}
    ${outside?'<span class="tag">오늘은 명반 범위 밖입니다. '+dateStr(b.min)+' ~ '+dateStr(b.max)+'</span>':''}
    ${parts(r.t).year>2050||parts(b.day).year>2050?'<span class="tag">천문 예측</span>':''}
    ${b.c.a.unknown?`<span class="tag">${hourLabel(b.hour)} 가정</span>`:''}`
}
export function createView(root){
  const settings={trine:true,misc:false,han:true,score:true}
  try{
    const previous=JSON.parse(localStorage.getItem('yunha.ziwei.display')||'{}')
    for(const k of Object.keys(settings))if(typeof previous[k]==='boolean')settings[k]=previous[k]
  }catch{}
  const ctx={settings,expanded:false,all:false,reason:false,field:'overall',layout:'trend'}
  const tabs={zSheet:'명반',zDetail:'궁위 상세',zTransforms:'사화',zDecades:'대한 분석',zTimeline:'운 탐색',zFacts:'명식 상세'}
  let c,example,saved,assumed
  const get=selector=>root.querySelector(selector)
  const form=document.getElementById('birthForm')
  const hero=document.getElementById('zHero')
  function activeTab(){
    if(root.hidden||!ctx.b)return
    let active='zSheet'
    if(window.scrollY>0){
      for(const id of Object.keys(tabs)){
        const section=get('#'+id)
        if(section&&section.getBoundingClientRect().top<100)active=id
      }
      if(window.scrollY+window.innerHeight>=document.documentElement.scrollHeight-3)active='zFacts'
    }
    if(get('.zDock [aria-current=location]')?.dataset.to===active)return
    for(const link of root.querySelectorAll('.zDock [data-to]')){
      if(link.dataset.to===active)link.setAttribute('aria-current','location')
      else link.removeAttribute('aria-current')
    }
  }
  window.addEventListener('scroll',activeTab,{passive:true})
  const jump=id=>{
    const el=get('#'+id)
    el.focus({preventScroll:true})
    el.scrollIntoView?.({block:'start',behavior:matchMediaSafe()?'auto':'smooth'})
  }
  function matchMediaSafe(){return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches}
  function saveLabel(){
    get('[data-action=save]').innerHTML=icon('save')+(saved?'저장됨':'명식 저장')
  }
  function reset(){
    ctx.b=board(c,assumed)
    ctx.scores=ctx.b?scoreChart(ctx.b):null
    ctx.cycles=ctx.b?analyzeDecades(ctx.b,ctx.scores):[]
    const today=floorDay(kstNow())
    ctx.outside=ctx.b&&(today<ctx.b.min||today>ctx.b.max)
    ctx.level=0
    hero.innerHTML=headline(ctx.b)
    const links=ctx.b?Object.entries(tabs).map(([id,text])=>{
      const compact={zDetail:'궁위',zDecades:'대한',zTimeline:'운 탐색',zFacts:'명식'}[id]
      return `<button data-z="jump" data-to="${id}" aria-label="${text}" aria-controls="${id}">${compact?compact+'<span>'+text.slice(compact.length)+'</span>':text}</button>`
    }).join(''):'<b>자미두수 명반</b>'
    root.innerHTML=`<nav class="zDock" aria-label="자미두수 목차">${links}
      <button data-z="edit" aria-controls="birthForm">${icon('settings')}출생 정보<span>${example?' 입력':' 수정'}</span></button>
    </nav>
    <section class="sheet zSheet" id="zSheet" tabindex="-1">
      ${birthSummary(c,ctx.b,example)}
      ${c.a.unknown?assumption(assumed):''}
      ${ctx.b?`<div class="zSpace">
        <div class="zLeft">
          <div class="zPanelHead"><h2>자미두수 명반</h2>
            <button data-z="copy" title="생년월일과 이름을 제외한 명반 텍스트 복사">${icon('copy')}복사</button>
            <button data-z="zoom" aria-pressed="false"></button></div>
          <div id="zControls"></div>
          <div id="zBoard"></div>
          <div class="zOptions"><div>${options(settings)}</div><button data-z="current" class="outline" ${ctx.outside?'disabled':''}>${icon('today')}현재 운</button></div>
        </div>
        <div id="zComparison"></div>
      </div>
      <div class="zStatus" role="status"></div>`:''}
    </section>
    ${ctx.b?'<div id="zAnalysis"></div><section class="sheet zSheet" id="zDecades" tabindex="-1"></section><section class="sheet zSheet" id="zTimeline" tabindex="-1"></section><div id="zReport"></div>':''}`
    saveLabel()
    if(ctx.b)select(today,0)
  }
  function paint(){
    root.classList.toggle('zNoHan',!settings.han)
    root.classList.toggle('zAllStars',settings.misc)
    root.classList.toggle('zFull',ctx.expanded)
    const zoom=get('[data-z=zoom]')
    zoom.setAttribute('aria-pressed',String(ctx.expanded))
    zoom.innerHTML=ctx.expanded?icon('shrink')+'기본 크기':icon('expand')+'명반 확대'
    const cycle=ctx.level===1?ctx.cycles.find(d=>d.period===ctx.r.period):null
    const view={...ctx,layer:ctx.r.layers[ctx.level],rel:neighbours(ctx.focus),
      cycle,scores:cycle?.scores??ctx.scores,scoring:(ctx.level===0||!!cycle)&&settings.score,
      audit:get('.zAuditBox')?.open}
    get('.zStatus').innerHTML=status(view)
    get('#zBoard').innerHTML=plate(view)
    get('#zComparison').innerHTML=comparison(view)
    get('#zAnalysis').innerHTML=detail(view)
  }
  function drawDecades(){
    const panel=get('#zDecades')
    const open=Array.from(panel.querySelectorAll('.zLife'),el=>el.open)
    const left=panel.querySelector('.zPlotScroll,.zDecTable')?.scrollLeft
    panel.innerHTML=decadeView(ctx,kstNow())
    panel.querySelectorAll('.zLife').forEach((el,i)=>{el.open=!!open[i]})
    const scroller=panel.querySelector('.zPlotScroll,.zDecTable')
    if(scroller&&left)scroller.scrollLeft=left
    revealPeriod()
  }
  function revealPeriod(){
    const scroller=get('.zPlotScroll')
    const bar=get('.zPlotScroll button[aria-pressed=true]')
    if(bar&&scroller){
      const start=bar.getBoundingClientRect().left-scroller.getBoundingClientRect().left
      if(start<0||start+bar.offsetWidth>scroller.clientWidth)
        scroller.scrollLeft+=start-(scroller.clientWidth-bar.offsetWidth)/2
    }
  }
  window.addEventListener('resize',revealPeriod,{passive:true})
  function previewPoint(e){
    const button=e.target.closest('.zTrendGrid button')
    if(!button||button.contains(e.relatedTarget))return
    const clear=e.type==='pointerout'||e.type==='focusout'
    const current=get('.zTrendGrid [aria-pressed=true]')?.dataset.i??'0'
    const index=clear?current:button.dataset.i
    const readout=get('.zTrendReadout')
    if(readout.querySelector('[data-i="'+index+'"]')?.hidden===false)return
    for(const row of readout.children)row.hidden=row.dataset.i!==index
    readout.classList.toggle('zPreview',index!==current)
  }
  for(const type of ['focusin','focusout','pointermove','pointerout'])root.addEventListener(type,previewPoint)
  root.addEventListener('keydown',e=>{
    const el=e.target.closest('.zTrendGrid button')
    if(!el||e.altKey||e.metaKey||e.ctrlKey)return
    const dir={ArrowLeft:-1,ArrowRight:1,Home:-Infinity,End:Infinity}[e.key]
    if(dir==null)return
    e.preventDefault()
    const index=Math.max(1,Math.min(ctx.cycles.length,+el.dataset.i+dir))
    const next=get('.zTrendGrid [data-i="'+index+'"]')
    next.focus({preventScroll:true})
    next.scrollIntoView?.({block:'nearest',inline:'nearest'})
  })
  function railScores(){
    get('#zRail1').querySelectorAll('button').forEach(el=>{
      el.querySelector('.zRailScore')?.remove()
      const d=ctx.cycles.find(c=>c.period.start===Number(el.dataset.date))
      if(d&&settings.score)el.insertAdjacentHTML('beforeend',`<small class="zRailScore">종합 ${d.overall.value} · ${d.overall.grade[1]}</small>`)
    })
  }
  function select(t,level,keepTimeline=false){
    const {b}=ctx,prev=ctx.r
    const railTop=keepTimeline?get('#zTimeline').getBoundingClientRect().top:null
    ctx.r=reading(b,t)
    ctx.level=level
    ctx.focus=ctx.r.layers[level].index
    get('#zControls').innerHTML=controls(ctx)
    paint()
    get('#zReport').innerHTML=facts(ctx)
    drawDecades()
    const old=[...root.querySelectorAll('.zRail')].map(el=>el.scrollLeft)
    get('#zTimeline').innerHTML=timeline(ctx)
    railScores()
    activeTab()
    if(keepTimeline){
      const shift=get('#zTimeline').getBoundingClientRect().top-railTop
      if(shift)window.scrollBy(0,shift)
    }
    root.querySelectorAll('.zRail').forEach((el,k)=>{
      const active=el.querySelector('[aria-pressed=true]')
      const first=el.querySelector('.rangeStart')
      if(old[k]!=null)el.scrollLeft=old[k]
      const align=k===1&&first&&(prev?.period!==ctx.r.period||level===1)
      if(align)el.scrollLeft=first.offsetLeft
      if(active&&(active.offsetLeft<el.scrollLeft||active.offsetLeft+active.offsetWidth>el.scrollLeft+el.clientWidth)){
        el.scrollLeft=Math.max(0,active.offsetLeft-(el.clientWidth-active.offsetWidth)/2)
      }
    })
  }
  function remember(key,value){
    settings[key]=value
    try{localStorage.setItem('yunha.ziwei.display',JSON.stringify(settings))}catch{}
  }
  root.addEventListener('toggle',e=>{
    if(!e.target.classList?.contains('zBreak'))return
    const control=get('[data-z=unfold]')
    if(control)control.textContent=get('.zBreak:not([open])')?'모두 펼치기':'모두 접기'
  },true)
  root.addEventListener('change',e=>{
    const el=e.target,key=el.dataset.opt
    if(el.id==='zField'){
      ctx.field=el.value
      drawDecades()
      get('#zField').focus({preventScroll:true})
      return
    }
    if(el.id==='zScorePick'){
      ctx.focus=Number(el.value)
      paint()
      get('#zScorePick').focus({preventScroll:true})
      return
    }
    if(key){
      remember(key,el.checked)
      paint()
    }else if(el.id==='zDate'&&el.value&&el.validity.valid){
      select(el.valueAsNumber,4,true)
      get('#zDate').focus({preventScroll:true})
    }
  })
  root.addEventListener('click',async e=>{
    const el=e.target.closest('button[data-z]')
    if(!el)return
    const {z,i,dir,date}=el.dataset
    const {b,r,level}=ctx
    const source=el.closest('.zHuaGrid,.zAround,.zPlate,.zLevels,#zTimeline,#zControls,.zTop,#zComparison')
    const ref=source?.id?'#'+source.id:source?.classList[0]?'.'+source.classList[0]:''
    const button=source?[...source.querySelectorAll('button')].indexOf(el):-1
    const keyboard=e.detail===0
    if(z==='edit'){
      form.classList.add('zEditing')
      form.scrollIntoView?.({block:'start',behavior:matchMediaSafe()?'auto':'smooth'})
      document.getElementById('year').focus({preventScroll:true})
      return
    }
    if(z==='jump')return jump(el.dataset.to)
    if(z==='layout'||z==='domain'){
      const wasTable=ctx.layout==='table'
      if(z==='layout')ctx.layout=i
      else if(wasTable)ctx.layout='trend'
      if(z==='domain')ctx.field=el.dataset.field
      drawDecades()
      if(z==='domain'&&wasTable)return jump('zDecades')
      if(keyboard)get('#zDecades [data-z="'+z+'"][aria-pressed=true]')?.focus({preventScroll:true})
      return
    }
    if(z==='decade'){
      const panel=get('.zTrend')??get('#zDecades')
      const top=panel.getBoundingClientRect().top
      const before=ctx.layout==='trend'?Math.max(top,get('.zDock').offsetHeight+12):top
      const holdPosition=()=>{
        const now=get('.zTrend')??get('#zDecades')
        if(!now||root.hidden)return
        const diff=now.getBoundingClientRect().top-before
        if(Math.abs(diff)>0.9)window.scrollBy(0,diff)
      }
      if(el.dataset.field)ctx.field=el.dataset.field
      select(date?+date:ctx.cycles[+i-1].period.start,1)
      holdPosition()
      const active=get('#zDecades [data-z=decade][aria-pressed=true]'+(el.dataset.field?'[data-field="'+el.dataset.field+'"]':''))
      if(keyboard)active?.focus({preventScroll:true})
      if(ctx.layout==='table'||(ctx.layout==='bars'&&get('.zDecHero').getBoundingClientRect().top>window.innerHeight-120))jump('zDecSelected')
      return
    }
    if(z==='inspect'){
      select(r.t,1)
      ctx.focus=+i
      paint()
      get('.zAuditBox').open=true
      return jump('zEvidence')
    }
    if(z==='metric'||z==='enableScores'){
      remember('score',z==='enableScores'||i==='1')
      paint()
      drawDecades()
      railScores()
      if(z==='enableScores')return jump('zDecades')
      if(keyboard)get('.zMetric [aria-pressed=true]')?.focus({preventScroll:true})
      return
    }
    if(z==='audit'){
      get('.zAuditBox').open=true
      return jump('zEvidence')
    }
    if(z==='lifeRules'){
      ctx.focus=r.layers[level].index
      paint()
      return jump('zEvidence')
    }
    if(z==='unfold'){
      const items=[...root.querySelectorAll('.zBreak')]
      const open=items.some(row=>!row.open)
      items.forEach(row=>{row.open=open})
      el.textContent=open?'모두 접기':'모두 펼치기'
      return
    }
    if(z==='zoom'){ctx.expanded=!ctx.expanded;paint()}
    if(z==='all'){ctx.all=!ctx.all;paint()}
    if(z==='reason'){ctx.reason=!ctx.reason;paint()}
    if(z==='natal'){select(r.t,0);ctx.focus=+i;paint();return jump('zSheet')}
    if(z==='copy'){
      try{
        await navigator.clipboard.writeText(copyText(ctx))
        el.textContent='복사 완료'
      }catch{
        el.textContent='복사 권한 확인'
      }
      clearTimeout(ctx.copyTimer)
      ctx.copyTimer=setTimeout(()=>el.innerHTML=icon('copy')+'복사',2000)
      return
    }
    if(z==='hour'){assumed=+i;reset()}
    if(z==='palace'){
      ctx.focus=+i;paint()
      if(source?.classList.contains('zHuaGrid')||source?.classList.contains('zAround'))return jump('zDetail')
    }
    if(z==='layer')select(r.t,+i)
    if(z==='current')select(kstNow(),4,source?.id==='zTimeline')
    if(z==='step')select(step(b,r,level,+dir),level)
    if(z==='go')select(+date,+i,true)
    if(z==='scroll'){
      const rail=get('#zRail'+i)
      rail.scrollBy?.({left:+dir*rail.clientWidth*.88,behavior:matchMediaSafe()?'auto':'smooth'})
    }
    if(z==='dayPlate')select(r.t,4)
    if(z==='plate'||z==='dayPlate')return jump('zSheet')
    if(z==='detail')return jump('zDetail')
    if(z==='timeline')return jump('zTimeline')
    if(keyboard&&!el.isConnected){
      const replacement=z==='hour'?get('[data-z=hour][aria-pressed=true]'):ref&&get(ref)?.querySelectorAll('button')[button]
      replacement?.focus({preventScroll:true})
    }
  })
  return {show(chart,isExample,isSaved){
    saved=isSaved
    if(c===chart&&example===isExample&&get('[data-action=save]')){saveLabel();activeTab();return}
    c=chart;example=isExample;assumed=undefined
    reset()
  }}
}
