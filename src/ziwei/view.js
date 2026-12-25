import {dateStr,timeStr,kstNow,parts} from '../calendar.js'
import {label,icon,lunarText,ageText} from '../chart.js'
import {board,reading,step,hourLabel,levels,floorDay} from './engine.js'
import {plate,nameAt} from './plate.js'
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
  const settings={trine:true,misc:false,han:true}
  try{
    const previous=JSON.parse(localStorage.getItem('yunha.ziwei.display')||'{}')
    for(const k of Object.keys(settings))if(typeof previous[k]==='boolean')settings[k]=previous[k]
  }catch{}
  const ctx={settings}
  let c,example,saved,assumed
  const get=selector=>root.querySelector(selector)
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
    const today=floorDay(kstNow())
    ctx.outside=ctx.b&&(today<ctx.b.min||today>ctx.b.max)
    ctx.level=0
    root.innerHTML=`<section class="sheet zSheet" id="zSheet" tabindex="-1">
      <div class="zTop"><div><h2>자미두수 명반 ${example?'<span class="tag">예시 명식</span>':''}</h2>
        <p>양력 ${label(c)} · ${lunarText(c.lunar)}</p></div>
        <div><button class="outline" data-z="current" ${ctx.b&&!ctx.outside?'':'disabled'}>${icon('today')}현재 운</button>
        <button class="outline" data-action="save"></button></div></div>
      ${c.a.unknown?assumption(assumed):''}
      ${ctx.b?`<div class="zOptions"><span>${c.a.unknown?'시진 가정':(c.a.clock==='solarTime'?'진태양시':c.a.clock==='fixed'?'UTC+9':'한국 법정시')+' '+dateStr(c.corrected)+' '+timeStr(c.corrected)} · ${c.a.roll===23?'23시':'자정'} 변경 · 적용 ${lunarText(ctx.b.birth)}</span><div>${options(settings)}</div></div>
      <div id="zControls"></div><div class="zStatus" role="status"></div><div id="zBoard"></div>`:''}
    </section>${ctx.b?'<section class="sheet zSheet" id="zTimeline" tabindex="-1"></section>':''}`
    saveLabel()
    if(ctx.b)select(today,0)
  }
  function paint(){
    root.classList.toggle('zNoHan',!settings.han)
    root.classList.toggle('zAllStars',settings.misc)
    get('.zStatus').innerHTML=status(ctx)
    get('#zBoard').innerHTML=plate(ctx)
  }
  function select(t,level,keepTimeline=false){
    const {b}=ctx,prev=ctx.r
    const railTop=keepTimeline?get('#zTimeline').getBoundingClientRect().top:null
    ctx.r=reading(b,t)
    ctx.level=level
    ctx.focus=ctx.r.layers[level].index
    get('#zControls').innerHTML=controls(ctx)
    paint()
    const old=[...root.querySelectorAll('.zRail')].map(el=>el.scrollLeft)
    get('#zTimeline').innerHTML=timeline(ctx)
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
  root.addEventListener('change',e=>{
    const el=e.target,key=el.dataset.opt
    if(key){
      settings[key]=el.checked
      try{localStorage.setItem('yunha.ziwei.display',JSON.stringify(settings))}catch{}
      paint()
    }else if(el.id==='zDate'&&el.value&&el.validity.valid){
      select(el.valueAsNumber,4,true)
      get('#zDate').focus({preventScroll:true})
    }
  })
  root.addEventListener('click',e=>{
    const el=e.target.closest('button[data-z]')
    if(!el)return
    const {z,i,dir,date}=el.dataset
    const {b,r,level}=ctx
    const source=el.closest('.zHuaGrid,.zAround,.zPlate,.zLevels,#zTimeline,#zControls,.zTop')
    const ref=source?.id?'#'+source.id:source?.classList[0]?'.'+source.classList[0]:''
    const button=source?[...source.querySelectorAll('button')].indexOf(el):-1
    const keyboard=e.detail===0
    if(z==='hour'){assumed=+i;reset()}
    if(z==='palace'){ctx.focus=+i;paint()}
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
    if(c===chart&&example===isExample&&get('[data-action=save]')){saveLabel();return}
    c=chart;example=isExample;assumed=undefined
    reset()
  }}
}
