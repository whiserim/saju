import {dateStr,kstNow,parts} from '../calendar.js'
import {icon,lunarText,ageText} from '../chart.js'
import {board,reading,step,hourLabel,levels,floorDay,neighbours} from './engine.js'
import {plate,nameAt,comparison,detail} from './plate.js'
import {scoreChart} from './score.js'
import {analyzeDecades,intervalSeries,activePeriod} from './decades.js'
import {decadeView} from './decade-view.js'
import {birthSummary,copyText,facts,headline} from './profile.js'
import {timeline,controls,dayCalendar} from './timeline.js'
import {guide,learningPlate,toolbar,topicPlaces,scopeBar} from './learn.js'
import {dictionary,searchTerms} from './lexicon.js'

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
  const settings={trine:true,misc:false,han:true,score:true,lunarGrid:false,beginner:true}
  try{
    const previous=JSON.parse(localStorage.getItem('yunha.ziwei.display')||'{}')
    for(const k of Object.keys(settings))if(typeof previous[k]==='boolean')settings[k]=previous[k]
  }catch{}
  const ctx={settings,expanded:false,all:false,reason:false,field:'overall',layout:'trend'}
  function clearTrace(){
    ctx.topic=-1
    ctx.pattern=null
    ctx.light=-1
  }
  function choosePalace(i){
    ctx.light=-1
    ctx.pattern=null
    if(!topicPlaces(ctx).some(x=>x.i===i))ctx.topic=-1
    ctx.focus=i
  }
  const tabs={zSheet:'명반',zDetail:'궁위 상세',zTransforms:'사화',zDecades:'길흉 분석',zTimeline:'운 탐색',zFacts:'명식 상세'}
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
    clearTrace()
    root.classList.toggle('zlOn',settings.beginner)
    ctx.b=board(c,assumed)
    ctx.scores=ctx.b?scoreChart(ctx.b):null
    ctx.cycles=ctx.b?analyzeDecades(ctx.b,ctx.scores):[]
    ctx.series=null
    const today=floorDay(kstNow())
    ctx.outside=ctx.b&&(today<ctx.b.min||today>ctx.b.max)
    ctx.level=0
    hero.innerHTML=headline(ctx.b)
    const links=ctx.b?Object.entries(tabs).map(([id,text])=>{
      const compact={zDetail:'궁위',zDecades:'길흉',zTimeline:'운 탐색',zFacts:'명식'}[id]
      return `<button data-z="jump" data-to="${id}" aria-label="${text}" aria-controls="${id}">${compact?compact+'<span>'+text.slice(compact.length)+'</span>':text}</button>`
    }).join(''):'<b>자미두수 명반</b>'
    root.innerHTML=`<nav class="zDock" aria-label="자미두수 목차">${links}
      <button data-z="edit" aria-controls="birthForm">${icon('settings')}출생 정보<span>${example?' 입력':' 수정'}</span></button>
    </nav>
    <section class="sheet zSheet" id="zSheet" tabindex="-1">
      ${birthSummary(c,ctx.b,example)}
      ${c.a.unknown?assumption(assumed):''}
      <div id="zlTools">${toolbar(ctx)}</div>
      ${ctx.b?`<div class="zSpace">
        <div class="zLeft">
          <div class="zPanelHead"><h2>자미두수 명반</h2>
            <button data-z="copy" title="생년월일과 이름을 제외한 명반 텍스트 복사">${icon('copy')}복사</button>
            <button data-z="zoom" aria-pressed="false"></button></div>
          <div id="zControls"></div>
          <div id="zlWhen"></div>
          <div id="zBoard" tabindex="-1"></div>
          <div class="zOptions"><div>${options(settings)}</div><button data-z="current" class="outline" ${ctx.outside?'disabled':''}>${icon('today')}현재 운</button></div>
        </div>
        <div id="zComparison" tabindex="-1"></div>
      </div>
      <div class="zStatus" role="status"></div>`:''}
    </section>
    ${ctx.b?'<div id="zAnalysis"></div><section class="sheet zSheet" id="zDecades" tabindex="-1"></section><section class="sheet zSheet" id="zTimeline" tabindex="-1"></section><div id="zReport"></div>':''}${dictionary(!!ctx.b)}`
    saveLabel()
    if(ctx.b)select(today,0)
  }
  function paint(){
    root.classList.toggle('zlOn',settings.beginner)
    get('#zlTools').innerHTML=toolbar(ctx)
    if(!ctx.b)return
    root.classList.toggle('zNoHan',!settings.han)
    root.classList.toggle('zAllStars',settings.misc)
    root.classList.toggle('zFull',ctx.expanded)
    const zoom=get('[data-z=zoom]')
    zoom.setAttribute('aria-pressed',String(ctx.expanded))
    zoom.innerHTML=ctx.expanded?icon('shrink')+'기본 크기':icon('expand')+'명반 확대'
    const cycle=activePeriod(ctx.series,ctx.level,ctx.r.t)
    const view={...ctx,layer:ctx.r.layers[ctx.level],rel:neighbours(ctx.focus),
      cycle,scores:cycle?.scores??ctx.scores,scoring:(ctx.level===0||!!cycle)&&settings.score,
      audit:get('.zAuditBox')?.open}
    get('.zStatus').innerHTML=status(view)
    get('#zlWhen').innerHTML=scopeBar(view)
    get('#zBoard').innerHTML=settings.beginner?learningPlate(view):plate(view)
    get('#zComparison').innerHTML=settings.beginner?guide(view):comparison(view)
    get('#zAnalysis').innerHTML=detail(view)
  }
  function drawDecades(){
    const panel=get('#zDecades')
    const open=Array.from(panel.querySelectorAll('.zLife'),el=>el.open)
    const offsets=Array.from(panel.querySelectorAll('.zPlotScroll,.zDecTable'),el=>el.scrollLeft)
    const content=decadeView(ctx,kstNow())
    const expanded=panel.querySelector('.zlDecades')?.open
    panel.innerHTML=settings.beginner?`<details class="zlDecades" ${expanded?'open':''}><summary>대한·연도별·월별 길흉 그래프</summary>
      <p class="caption">10년, 1년, 한 달 단위로 같은 주제를 비교합니다. 점수는 윤하의 해석 기준이며 미래를 예측하는 수치가 아닙니다.</p>${content}</details>`:content
    panel.querySelectorAll('.zLife').forEach((el,i)=>{el.open=!!open[i]})
    panel.querySelectorAll('.zPlotScroll,.zDecTable').forEach((el,i)=>{if(offsets[i])el.scrollLeft=offsets[i]})
    revealPeriod()
  }
  function revealPeriod(){
    for(const scroller of root.querySelectorAll('.zPlotScroll')){
      const bar=scroller.querySelector('button[aria-pressed=true]')
      if(!bar||!scroller.clientWidth)continue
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
    const panel=button.closest('.zTrend')
    const current=panel.querySelector('.zTrendGrid [aria-pressed=true]')?.dataset.i??'0'
    const index=clear?current:button.dataset.i
    const readout=panel.querySelector('.zTrendReadout')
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
    const buttons=el.closest('.zTrendGrid').querySelectorAll('button')
    const next=buttons[Math.max(0,Math.min(buttons.length-1,+el.dataset.i-1+dir))]
    next.focus({preventScroll:true})
    next.scrollIntoView?.({block:'nearest',inline:'nearest'})
  })
  function railScores(){
    for(const level of [1,2,3]){
      const marks=new Map(ctx.series[level].map(d=>[d.period.start,d.overall]))
      get('#zRail'+level).querySelectorAll('button').forEach(el=>{
        el.querySelector('.zRailScore')?.remove()
        const score=marks.get(Number(el.dataset.date))
        if(score&&settings.score&&!settings.beginner)el.insertAdjacentHTML('beforeend',`<small class="zRailScore">종합 ${score.value} · ${score.grade[1]}</small>`)
      })
    }
  }
  function select(t,level,keepTimeline=false){
    const {b}=ctx,prev=ctx.r
    const railTop=keepTimeline?get('#zTimeline').getBoundingClientRect().top:null
    ctx.r=reading(b,t)
    ctx.series=intervalSeries(b,ctx.r,ctx.scores,ctx.cycles,ctx.series)
    ctx.level=level
    ctx.light=-1
    ctx.pattern=null
    ctx.focus=topicPlaces(ctx)[0]?.i??ctx.r.layers[level].index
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
    if(e.target.classList?.contains('zlDecades')&&e.target.open)revealPeriod()
    if(!e.target.classList?.contains('zBreak'))return
    const control=get('[data-z=unfold]')
    if(control)control.textContent=get('.zBreak:not([open])')?'모두 펼치기':'모두 접기'
  },true)
  root.addEventListener('change',e=>{
    const el=e.target,key=el.dataset.opt
    if(el.classList.contains('zSeriesField')){
      ctx.field=el.value
      drawDecades()
      get('#'+el.id).focus({preventScroll:true})
      return
    }
    if(el.id==='zScorePick'){
      choosePalace(Number(el.value))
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
  const dictionaryRules=()=>ctx.b?ctx.scores[ctx.b.soul].rules:[]
  root.addEventListener('input',e=>{
    if(e.target.closest('#zLexicon'))searchTerms(get('#zLexicon'),get('.zlFilters [aria-pressed=true]').textContent,dictionaryRules())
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
    const series=el.closest('.zSeries')
    const scale=Number(series?.dataset.level??1)
    const seriesId='zSeries'+scale
    if(z==='mode'){
      const beginner=i==='1'
      if(settings.beginner===beginner)return
      remember('beginner',beginner)
      clearTrace()
      const audit=get('.zAuditBox')
      if(audit)audit.open=false
      paint()
      if(b){drawDecades();railScores()}
      get('.zlSwitch [aria-pressed=true]').focus({preventScroll:true})
      return
    }
    if(z==='closeLex')return get('#zLexicon').close()
    if(z==='define'||z==='filter'){
      const dialog=get('#zLexicon'),input=dialog.querySelector('input')
      const group=z==='define'?'전체':el.textContent
      for(const option of dialog.querySelectorAll('.zlFilters button'))option.setAttribute('aria-pressed',String(group===option.textContent))
      input.value=''
      searchTerms(dialog,group,dictionaryRules(),el.dataset.term)
      if(z==='define'){
        dialog.showModal()
        input.select()
      }
      return
    }
    if(z==='explain')return jump('zComparison')
    if(z==='map')return jump('zBoard')
    if(z==='topic'||z==='clearTrace'){
      clearTrace()
      if(z==='topic'&&b){
        ctx.topic=+i
        ctx.focus=topicPlaces(ctx)[0]?.i??ctx.focus
      }
      paint()
      if(keyboard)get('.zlTopics [aria-pressed=true]')?.focus({preventScroll:true})
      return
    }
    if(z==='trace'){
      const cycle=activePeriod(ctx.series,level,r.t)
      const rule=(cycle?.scores??ctx.scores)[ctx.focus].rules[+i]
      const opening=ctx.pattern!==rule.name
      clearTrace()
      if(opening)ctx.pattern=rule.name
      paint()
      const item=get('.zlRuleRow [data-i="'+i+'"]')
      if(keyboard)item?.focus({preventScroll:true})
      if(opening)get('.zlProof')?.scrollIntoView?.({block:'nearest'})
      return
    }
    if(z==='transform'){
      const target=+el.dataset.layer
      const active=level===target&&ctx.light===+i
      clearTrace()
      if(target!==level)select(r.t,target)
      if(!active){
        ctx.light=+i
        ctx.focus=b.stars.find(x=>x.star.name===r.layers[target].mutagen[ctx.light]).index
      }
      paint()
      if(source?.classList.contains('zHuaGrid'))return jump('zBoard')
      if(keyboard)get('.zlHua [data-i="'+i+'"]').focus({preventScroll:true})
      return
    }
    if(z==='calendar'){
      if(settings.lunarGrid===(i==='1'))return
      remember('lunarGrid',i==='1')
      get('#zCalendar').innerHTML=dayCalendar(ctx)
      get('.zDateMode [aria-pressed=true]').focus({preventScroll:true})
      return
    }
    if(z==='edit'){
      form.classList.add('zEditing')
      form.scrollIntoView?.({block:'start',behavior:matchMediaSafe()?'auto':'smooth'})
      document.getElementById('year').focus({preventScroll:true})
      return
    }
    if(z==='jump'){
      if((el.dataset.to==='zDecades'||el.dataset.to.startsWith('zSeries'))&&get('.zlDecades'))get('.zlDecades').open=true
      return jump(el.dataset.to)
    }
    if(z==='periodPlate'){
      clearTrace()
      select(r.t,+i)
      return jump('zSheet')
    }
    if(z==='range'){
      clearTrace()
      select(+date,scale)
      return jump(seriesId)
    }
    if(z==='layout'||z==='domain'){
      const top=series.getBoundingClientRect().top
      const wasTable=ctx.layout==='table'
      if(z==='layout')ctx.layout=i
      else if(wasTable)ctx.layout='trend'
      if(z==='domain')ctx.field=el.dataset.field
      drawDecades()
      if(z==='domain'||wasTable)return jump(seriesId)
      const shift=get('#'+seriesId).getBoundingClientRect().top-top
      if(shift)window.scrollBy(0,shift)
      if(keyboard)get('#'+seriesId+' [data-z="'+z+'"][aria-pressed=true]')?.focus({preventScroll:true})
      return
    }
    if(z==='decade'){
      const currentPanel=()=>get('#'+seriesId+' .zTrend')??get('#'+seriesId)
      const panel=currentPanel()
      const top=panel.getBoundingClientRect().top
      const before=ctx.layout==='trend'?Math.max(top,get('.zDock').offsetHeight+12):top
      const holdPosition=()=>{
        const now=currentPanel()
        if(!now||root.hidden)return
        const diff=now.getBoundingClientRect().top-before
        if(Math.abs(diff)>0.9)window.scrollBy(0,diff)
      }
      if(el.dataset.field)ctx.field=el.dataset.field
      const row=ctx.series[scale][+i-1]
      clearTrace()
      select(date?+date:row.period.start,scale)
      holdPosition()
      const active=get('#'+seriesId+' [data-z=decade][aria-pressed=true]'+(el.dataset.field?'[data-field="'+el.dataset.field+'"]':''))
      if(keyboard)active?.focus({preventScroll:true})
      if(ctx.layout==='table'||(ctx.layout==='bars'&&get('#'+seriesId+' .zDecHero').getBoundingClientRect().top>window.innerHeight-120))jump(scale===1?'zDecSelected':'zSelected'+scale)
      return
    }
    if(z==='inspect'){
      clearTrace()
      select(r.t,scale)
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
      choosePalace(r.layers[level].index)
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
    if(z==='natal'){clearTrace();select(r.t,0);ctx.focus=+i;paint();return jump('zSheet')}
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
      choosePalace(+i);paint()
      if(settings.beginner&&source?.classList.contains('zPlate')&&(ctx.expanded||window.matchMedia?.('(max-width:930px)').matches))return jump('zComparison')
      if(source?.classList.contains('zHuaGrid')||source?.classList.contains('zAround'))return jump('zDetail')
    }
    if(z==='layer')select(r.t,+i)
    if(z==='current')select(kstNow(),4,source?.id==='zTimeline')
    if(z==='step')select(step(b,r,level,+dir),level)
    if(z==='go'){
      const calendar=el.closest('#zCalendar')
      select(+date,+i,true)
      if(calendar&&keyboard){
        const focus=dir?get('.zDayHead [data-dir="'+dir+'"]:enabled'):get((i==='4'?'.zDays':'.zMonthBands')+' [aria-pressed=true]')
        const target=focus??get('.zDays [aria-pressed=true]')
        target?.focus({preventScroll:true})
        return
      }
    }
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
