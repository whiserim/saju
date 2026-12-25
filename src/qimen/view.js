import {DAY,MIN,addMonths,parts,kstNow,natal,pad} from '../calendar.js'
import {icon,escapeText} from '../chart.js'
import {direction,ring,floorDay,board,first,until} from './engine.js'
import {goals} from './guide.js'
import {ranked,choose} from './score.js'
import {planner} from './periods.js'
import {breakdown,boardDetails,basics,method} from './explain.js'
import {dateTools,iso,opts,overview,chart,activities,calendar,finder} from './panels.js'

const profiles=a=>escapeText([a.name,a.calendar==='solar'?'양력':a.calendar==='leap'?'음력 윤':'음력',
  a.year+'.'+pad(a.month)+'.'+pad(a.day),a.unknown?'시각 미상':pad(a.hour)+':'+pad(a.minute),a.sex==='M'?'남':'여'].filter(Boolean).join(' · '))
const now=()=>Math.floor(kstNow()/MIN)*MIN
const range=t=>({start:floorDay(t),end:Math.min(until-DAY,floorDay(t)+29*DAY),lo:540,hi:1080,week:'work',future:t>=floorDay(now())})
function readQuery(form){
  const input=name=>form.elements.namedItem(name)
  return {start:input('start').valueAsNumber,end:input('end').valueAsNumber,lo:+input('lo').value*60,hi:+input('hi').value*60,week:input('week').value,future:input('future').checked}
}
export function createQimen(root){
  const plan=planner(),get=sel=>root.querySelector(sel)
  const ctx={t:now(),page:'day',goal:0,dir:0,year:null,simple:true,query:null,results:null}
  let records=[],picked=null,personal=false,live=true,canUseCurrent=false
  const mark=el=>el?.focus({preventScroll:true})
  const scroll=el=>el?.scrollIntoView?.({block:'start',behavior:'instant'})
  function top(){
    const tabs=[['day','오늘의 기문'],['find','길일 찾기'],['month','월간 달력']]
    const k=records.findIndex(a=>a===picked)
    return `<div class="sheet qTools">
      <div class="qRow"><div class="qSwitch" role="group" aria-label="기문둔갑 보기">
      ${tabs.map(([id,n])=>`<button data-q="tab" data-page="${id}" aria-pressed="${ctx.page===id}">${n}</button>`).join('')}</div>
      ${ctx.page==='find'?'<span>한국 표준시 · UTC+9</span>':dateTools(ctx)}</div>
      <div class="qFields">
        <label>무엇을 할까요?<select id="qGoal">${opts(goals.map(([name],i)=>[i,name]),ctx.goal)}</select></label>
        <label>목적지 방향<select id="qDir">${opts([[0,'자동 · 최고점'],...ring.map(n=>[n,direction[n]+'쪽'])],ctx.dir)}</select></label>
        <div class="qSwitch" role="group" aria-label="기문 기준">${['일반 기문','개인 기문'].map((s,i)=>`<button data-q="personal" data-n="${i}" aria-pressed="${personal===!!i}">${s}</button>`).join('')}</div>
        <label class="glassSwitch">쉬운 풀이<input id="qSimple" type="checkbox" role="switch" ${ctx.simple?'checked':''}></label>
      </div>
      ${personal?`<div class="qProfile">
        ${records.length?`<label>명식 선택<select id="qRecord">${opts([[-1,'명식을 선택해 주세요'],...records.map((a,i)=>[i,(i===0&&canUseCurrent?'현재 · ':'')+profiles(a)])],k)}</select></label>
          <span>연주 기준 · 이 브라우저에서만 계산합니다.</span>`:'<span>개인 기문은 출생 연주의 천간을 사용합니다. 만세력에서 명식을 입력한 뒤 돌아오세요.</span>'}
        <a href="#manse">만세력에서 입력 ${icon('right')}</a></div>`:''}
      <div id="qError" role="alert"></div></div>`
  }
  function today(){
    const b=board(ctx.t),day=plan.day(ctx.t,ctx)
    const slot=day.slots.find(s=>ctx.t>=s.from&&ctx.t<s.to)
    const list=ranked(b,ctx.goal,ctx.year),x=choose(list,ctx.dir)
    const normal=ctx.year==null?list:ranked(b,ctx.goal)
    const other=goals.map((_,g)=>g===ctx.goal?x:choose(ranked(b,g,ctx.year),ctx.dir))
    return overview(ctx,b,list,x,normal,slot,day)+
      `<section class="sheet qMore">${breakdown(x)}${boardDetails(b,list,x,!ctx.simple)}</section>`+
      chart(ctx,day)+activities(ctx,other)
  }
  function draw({keep=false,focus='',jump='',open=''}={}){
    const before=keep?get(keep)?.getBoundingClientRect().top:null
    const left=get('.qScroll')?.scrollLeft
    const expanded=new Set([...root.querySelectorAll('details[open]')].map(d=>d.id))
    if(live)ctx.t=now()
    const waiting=personal&&!picked
    let content=''
    if(waiting)content='<section class="sheet"><h2>나의 연명으로 보기</h2><p>명식을 고르면 같은 시각의 일반 점수와 개인 점수를 비교할 수 있습니다. 출생 시각을 몰라도 됩니다. 입춘에 가까운 출생이라면 명식의 연주를 확인해 주세요.</p></section>'
    else if(ctx.page==='day')content=today()
    else if(ctx.page==='month')content=calendar(ctx,plan.month(ctx.t,ctx),now())
    else{
      ctx.query??=range(ctx.t)
      content=finder(ctx,ctx.results)
    }
    root.innerHTML=top()+content+`<section class="sheet qMore">${basics()}
      <details class="qDetail" id="qMethod"><summary>계산 기준과 자료 출처</summary>${method}</details></section>
      <p class="qBottom">한국 표준시 · ${parts(ctx.t).year>2050||ctx.page==='find'&&ctx.query?.end>=Date.UTC(2051,0,1)?'2051년 이후 절기는 천문 추정 · ':''}전통 해석을 비교하는 윤하 지수입니다. 실제 성공 확률을 뜻하지 않습니다.</p>`
    for(const block of root.querySelectorAll('details')){
      if(expanded.has(block.id)||open===block.id)block.open=true
    }
    const scroller=get('.qScroll'),active=get('.qBars [aria-pressed=true]')
    if(scroller&&active){
      if(left!=null)scroller.scrollLeft=left
      const edge=active.getBoundingClientRect().left-scroller.getBoundingClientRect().left
      if(edge<0||edge+active.offsetWidth>scroller.clientWidth)scroller.scrollLeft+=edge-(scroller.clientWidth-active.offsetWidth)/2
    }
    if(before!=null&&get(keep)){
      const diff=get(keep).getBoundingClientRect().top-before
      if(Math.abs(diff)>1)window.scrollBy(0,diff)
    }
    if(focus)mark(get(focus))
    if(jump)scroll(get(jump))
  }
  function changePerson(item){
    picked=item??null
    ctx.year=picked?natal(picked).cols[3]:null
    ctx.results=null
  }
  function alertUser(message){
    const error=get('#qError')
    if(error)error.textContent=message
  }
  function recalc(){
    ctx.results=null
    if(ctx.page==='find'&&ctx.query&&(!personal||picked)){
      try{ctx.results=plan.search({...ctx.query,after:ctx.query.future?now():first},ctx)}catch(e){draw();alertUser(e.message);return false}
    }
    return true
  }
  root.addEventListener('submit',e=>{
    if(e.target.id!=='qFind')return
    e.preventDefault()
    ctx.query=readQuery(e.target)
    if(recalc())draw({focus:'#qFind button'})
  })
  root.addEventListener('input',e=>{
    if(e.target.closest('#qFind')){
      ctx.results=null
      get('#qError').textContent=''
      get('#qResults').textContent='조건이 바뀌었습니다. 길시 찾기를 눌러 다시 비교하세요.'
    }
  })
  root.addEventListener('change',e=>{
    const el=e.target,id=el.id
    if(el.closest('#qFind'))return
    if(!el.validity.valid||!el.value)return alertUser('입력 범위를 확인해 주세요. 조회 연도는 1901~2100년입니다.')
    if(id==='qGoal')ctx.goal=+el.value
    else if(id==='qDir')ctx.dir=+el.value
    else if(id==='qRecord')changePerson(records[+el.value])
    else if(id==='qSimple'){
      ctx.simple=el.checked
      if(ctx.simple&&get('#qBoard'))get('#qBoard').open=false
    }else if(['qDate','qTime','qMonth'].includes(id)){
      const next=id==='qTime'?floorDay(ctx.t)+el.valueAsNumber:
        id==='qMonth'?Date.parse(el.value+'-01T00:00:00Z'):el.valueAsNumber+ctx.t%DAY
      if(!(next>=first&&next<until))return alertUser('조회 연도는 1901~2100년입니다.')
      ctx.t=next
      live=false
    }else return
    if(get('#qFind')){
      const next=readQuery(get('#qFind'))
      if(!Number.isFinite(next.start)||!Number.isFinite(next.end)){
        ctx.results=null
        draw()
        return alertUser('날짜를 모두 입력해 주세요. 마지막으로 입력한 기간을 다시 표시합니다.')
      }
      ctx.query=next
    }
    if(recalc())draw({focus:'#'+id})
  })
  root.addEventListener('click',e=>{
    const el=e.target.closest('[data-q]')
    if(!el)return
    const {q,n,id,page}=el.dataset,v=Number(n)
    if(q==='detail'){
      const block=get('#'+id)
      block.open=true
      mark(block.querySelector('summary'))
      scroll(block)
      return
    }
    if(q==='hours'){
      mark(get('.qBars [aria-pressed=true]'))
      return scroll(get('.qHours'))
    }
    if(get('#qFind')){
      const qv=readQuery(get('#qFind'))
      if(Number.isFinite(qv.start)&&Number.isFinite(qv.end))ctx.query=qv
    }
    if(q==='tab'){
      if(page==='find'&&ctx.page!=='find'&&!ctx.query)ctx.query=range(ctx.t)
      ctx.page=page
      if(page==='find'&&ctx.results)recalc()
      return draw({focus:'[data-page="'+page+'"]'})
    }
    if(q==='personal'){
      personal=!!v
      changePerson(personal?(picked??(records.length===1||canUseCurrent?records[0]:null)):null)
      if(recalc())draw({focus:'[data-q=personal][aria-pressed=true]'})
      return
    }
    if(q==='now'){
      live=true
      return draw({focus:'[data-q=now]'})
    }
    if(q==='step'){
      ctx.t=ctx.page==='month'?addMonths(ctx.t,v):ctx.t+v*DAY
      live=false
      return draw({focus:'[data-q=step][data-n="'+v+'"]'})
    }
    if(q==='dir'){
      ctx.dir=v
      if(el.closest('#qBoard'))return draw({keep:'#qBoard',focus:'#qBoard [data-n="'+n+'"]'})
      return draw({keep:el.closest('.qCompass')?'.qCompass':'.qOverview',focus:'.qCompass [data-n="'+n+'"]'})
    }
    if(q==='goal')ctx.goal=v
    else if(['day','slot','hit'].includes(q)){
      ctx.t=v
      live=false
      ctx.page='day'
    }else return
    draw({jump:'.qOverview',focus:'.qInspect button'})
  })
  return {
    method,
    show(chart,example,library){
      const key=a=>JSON.stringify(a)
      canUseCurrent=!example
      records=example?[...library]:[chart.a,...library.filter(a=>key(a)!==key(chart.a))]
      if(personal)changePerson(records.find(a=>key(a)===key(picked))??(canUseCurrent?records[0]:null))
      draw()
    }
  }
}
