import {kstNow,MIN} from '../calendar.js'
import {charts,move,schemes,lower,upper,atYear,epochs} from './engine.js'
import {judge} from './score.js'
import {hero,roles,starPanel,boardTable,audit,animatePins,references,mark} from './plate.js'
import {method,quiz} from './learn.js'
import {intro,strategy,lesson} from './school.js'
import {timeline,bounds} from './timeline.js'

const now=()=>Math.floor(kstNow()/MIN)*MIN
const iso=t=>new Date(t).toISOString().slice(0,16)
const startCompare=`<h2>시대와 나의 흐름</h2><p>같은 해에 세상과 내가 똑같은 흐름을 보일까요? 현재 명식이나 보관함에서 하나를 골라 태을신수 연계, 사주 세운과 자미두수 대한을 겹쳐 보세요. 이 브라우저에서만 계산합니다.</p><button data-ty="compare">명식 불러와 비교하기</button>`
const shell=`<section class="sheet tyBox" id="tyStart">
  <h2>지킬 때일까, 움직일 때일까?</h2>
  <p>태을신수는 시간에 따라 두 편의 형세를 읽는 전통 점술입니다. 기반을 지키는 <b>주</b>와 변화를 꾀하는 <b>객</b> 중 어느 쪽이 더 유리할까요?</p>
  <div class="tyChips"><button data-ty="intro">처음이라면 · 1분 안내</button>
    ${[['tyRoles','내 역할 찾기'],['tyAudit','판정 근거'],['tyEra','시대와 역사'],['tySchool','군주 체험 · 퀴즈'],['tyCompare','명식 비교']].map(([id,label])=>`<button data-ty="jump" data-val="${id}">${label}</button>`).join('')}
  </div></section>${intro}
  <section class="sheet tyBox" id="tyTime">
    <div class="tyRow"><h2>언제의 판을 볼까요?</h2><form id="tyClock">
      <label>한국 시각 <input name="time" required type="datetime-local" min="${iso(lower)}" max="${iso(upper)}" aria-label="태을신수 기준 시각"></label>
      <button type="submit">적용</button><button data-ty="now" type="button">지금</button>
    </form></div><div id="tySchemes"></div>
  </section>
  <div id="tyBoard"></div>
  <section class="sheet tyBox" id="tySymbols"><h2>원판의 표시를 눌러 보세요</h2><div id="tyFocus"></div><div id="tyList"></div></section>
  <section class="sheet tyBox" id="tyRoles"></section>
  <details class="sheet tyBox" id="tyAudit"></details>
  <section class="sheet tyBox" id="tyEra"></section>
  <section class="sheet tyBox" id="tySchool"></section>
  <section class="sheet tyBox" id="tyQuiz"></section>
  <details class="sheet tyBox"><summary>고전 예제 · 같은 배치로 직접 풀어 보기</summary>
    <p>《태을금경식경》 6권의 예와 같은 국수가 나오는 가까운 해로 이동합니다. 원판 아래에 고전에서 이 배치를 어떻게 읽었는지 함께 표시해요.</p>
    <div class="tyChips"><button data-ty="example" data-val="13">13국 · 뇌공입수</button><button data-ty="example" data-val="22">22국 · 백룡득운</button><button data-ty="example" data-val="28">28국 · 회군무언</button></div>
  </details>
  <section class="sheet tyBox" id="tyCompare">${startCompare}</section>
  ${references}
  <button data-ty="jump" data-val="tyStart">태을신수 처음으로 ↑</button>`

function selection(list,s){
  const captions=['시대의 큰 흐름','절기로 나눈 한 달','오늘의 흐름','두 시간 안팎의 순간']
  const main=list[s]
  const same=list.filter(x=>x.lead===main.lead).length
  return `<div class="tyTabs">${list.map((x,i)=>`<button data-ty="scale" data-val="${i}" aria-pressed="${i===s}">
    <b>${schemes[i]} · ${['년','월','일','시'][i]}</b><span>${x.c.label}</span>${mark(x.metrics.overall)}<span>${x.lead}</span></button>`).join('')}</div>
    <p><b>${schemes[s]} · ${captions[s]}</b> &nbsp; ${main.c.range} 직전까지${main.c.split?' · 하지나 동지에 시진이 갈립니다.':''}</p>
    <small>${same===4?'네 판의 주객 우위가 같습니다.':'시간 단위에 따라 우세한 쪽이 달라져요. 큰 흐름과 눈앞의 상황을 따로 읽어 보세요.'} 점수는 전통 배치를 윤하에서 해석한 학습용 지수입니다.</small>`
}

export function createTaiyi(root){
  root.innerHTML=shell
  const get=id=>root.querySelector('#'+id)
  const state={t:now(),s:0,scene:0,role:'h',focus:'tai',speed:1,playing:false,history:true,metric:'overall',
    span:null,choice:-1,index:0,answers:[],record:-1,assumed:-1}
  let list,x,year,clock,person,current,example,library,using=false
  function refresh(id,html){
    const el=get(id),opened=[...el.querySelectorAll('details')].map(n=>n.open)
    const active=document.activeElement
    const restore=el.contains(active)&&active.dataset
    el.innerHTML=html
    if(opened.some(Boolean))el.querySelectorAll('details').forEach((n,i)=>{n.open=!!opened[i]})
    if(restore){
      const {ty,val,tfield}=restore
      const node=[...el.querySelectorAll('[data-ty],[data-tfield]')].find(n=>ty?n.dataset.ty===ty&&n.dataset.val===val:tfield&&n.dataset.tfield===tfield)
      if(node&&!node.disabled)node.focus({preventScroll:true})
    }
  }
  function go(id){
    const el=get(id)
    if(el.tagName==='DETAILS')el.open=true
    el.tabIndex=-1
    el.focus({preventScroll:true})
    el.scrollIntoView?.({block:'start'})
  }
  const updateEra=()=>refresh('tyEra',timeline(state,year))
  const updateQuiz=()=>refresh('tyQuiz',lesson(state))
  const updateRoles=()=>refresh('tyRoles',roles(x,state))
  const updateChoice=()=>refresh('tySchool',strategy(x,state.choice))
  function updateCompare(){
    if(!using||!person)return
    try{refresh('tyCompare',person.personal(state,current,example,library,year))}
    catch{get('tyCompare').innerHTML='<p role="alert">이 명식의 비교 자료를 계산할 수 없습니다. 명식을 확인해 주세요.</p><button data-ty="closeCompare">명식 닫기</button>'}
  }
  function focus(key){
    state.focus=key
    refresh('tyBoard',hero(x,state))
    refresh('tyFocus',starPanel(x,key))
  }
  function draw(anim=false){
    const before=x?.c,last=year
    list=charts(state.t).map(judge)
    x=list[state.s]
    year=x.c.year
    const recenter=!state.span||year<state.span[0]||year>state.span[1]
    if(recenter)state.span=bounds(year,state.span?state.span[1]-state.span[0]+1:30)
    get('tyClock').elements.time.value=iso(state.t)
    refresh('tySchemes',selection(list,state.s))
    focus(state.focus)
    if(anim)animatePins(root,before,x.c,Math.min(600,1250/state.speed))
    refresh('tyList',boardTable(x.c))
    updateRoles()
    refresh('tyAudit',audit(x))
    const rules=root.querySelectorAll('.tyRule')
    if([...rules].every(n=>n.open))get('tyAudit').querySelector('[data-ty=unfold]').textContent='세부 항목 모두 접기'
    updateChoice()
    if(last!==year||recenter){updateEra();updateCompare()}
  }
  function stop(){
    clearTimeout(clock)
    state.playing=false
    const btn=root.querySelector('[data-ty=play]')
    if(btn&&x){
      btn.setAttribute('aria-pressed','false')
      btn.textContent='▷ '+['해','절기월','날','시진'][state.s]+'별 재생'
    }
  }
  function set(t,s=state.s){
    state.t=t;state.s=s
    draw(true)
  }
  function travel(y){
    if(y>=1400&&y<=2499)set(atYear(y),0)
  }
  function tick(){
    clearTimeout(clock)
    if(!state.playing)return
    clock=setTimeout(()=>{
      if(document.hidden||root.hidden||state.t===upper){stop();return}
      set(move(state.t,state.s,1))
      tick()
    },2000/state.speed)
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
  window.addEventListener('pagehide',stop)
  root.addEventListener('focusin',e=>{if(e.target.closest('form,details'))stop()})
  root.addEventListener('submit',e=>{
    e.preventDefault();stop()
    const f=e.target
    if(f.id==='tyClock'){
      const t=f.elements.time.valueAsNumber
      if(t>=lower&&t<=upper)set(t)
    }else if(f.id==='tyYears'){
      const a=+f.elements.first.value,b=+f.elements.last.value
      if(b<=a||b-a>=500){
        get('tySpanError').textContent='시작 연도보다 뒤에 있는 끝 연도를 골라 주세요. 한 번에 2~500년을 볼 수 있어요.'
        return
      }
      state.span=[a,b]
      if(year<a||year>b)travel(a)
      else updateEra()
    }
  })
  root.addEventListener('change',e=>{
    const el=e.target,key=el.dataset.tfield,n=+el.value
    if(!key)return
    if(key==='speed'){state.speed=n;tick();return}
    stop()
    if(key==='scene'){state.scene=n;updateRoles()}
    if(key==='metric'){state.metric=el.value;updateEra()}
    if(key==='history'){state.history=el.checked;updateEra()}
    if(key==='era'||key==='personal')travel(n)
    if(key==='record'){state.record=n;state.assumed=-1;updateCompare()}
    if(key==='assumed'){state.assumed=n;updateCompare()}
  })
  root.addEventListener('click',async e=>{
    const b=e.target.closest('[data-ty]')
    if(!b)return
    const {ty,val,first,last}=b.dataset,n=+val
    if(ty!=='play')stop()
    switch(ty){
      case 'jump':go(val);break
      case 'intro':go('tyIntro');break
      case 'star':
        focus(val)
        if(b.classList.contains('tyPin'))go('tySymbols')
        break
      case 'locate':focus(val);go('tyNight');break
      case 'why':go('tyAudit');break
      case 'metric':get('tyAudit').open=true;go('tyCalc-'+val);break
      case 'unfold':{
        const all=[...root.querySelectorAll('.tyRule')],expand=all.some(d=>!d.open)
        all.forEach(d=>d.open=expand)
        b.textContent=expand?'세부 항목 모두 접기':'세부 항목 모두 펼치기'
        break
      }
      case 'play':
        state.playing=!state.playing
        refresh('tyBoard',hero(x,state));tick()
        break
      case 'scale':set(state.t,n);break
      case 'role':state.role=val;updateRoles();break
      case 'now':set(now());break
      case 'step':set(move(state.t,state.s,n));break
      case 'span':state.span=bounds(year,n);updateEra();break
      case 'graph':{
        const box=b.getBoundingClientRect()
        if(box.width)travel(Math.round(+first+(last-first)*Math.max(0,Math.min(1,(e.clientX-box.left)/box.width))))
        break
      }
      case 'year':travel(n);break
      case 'yearBoard':travel(n);go('tyNight');break
      case 'choose':state.choice=n;updateChoice();break
      case 'answer':
        if(state.answers[state.index]==null){state.answers.push(n);updateQuiz()}
        break
      case 'example':{
        const base=year+((n-epochs-year)%72+108)%72-36
        travel(base<1400?base+72:base>2499?base-72:base)
        go('tyNight')
        break
      }
      case 'next':
        if(state.index<quiz.length-1){state.index++;updateQuiz()}
        break
      case 'reset':state.index=0;state.answers=[];updateQuiz();break
      case 'compare':
        using=true
        get('tyCompare').innerHTML='<p role="status">세 흐름을 계산하고 있습니다.</p>'
        try{person??=await import('./personal.js');updateCompare()}
        catch{using=false;get('tyCompare').innerHTML=startCompare+'<p role="alert">비교 도구를 불러올 수 없습니다. 다시 시도해 주세요.</p>'}
        break
      case 'closeCompare':
        using=false;state.data=null;state.identity=null;state.record=-1;state.assumed=-1
        state.options=null;state.library=null
        get('tyCompare').innerHTML=startCompare
        break
    }
  })
  return {method,stop,show(c,exampleFlag,records){
    if(current!==c||library!==records){state.record=-1;state.assumed=-1}
    current=c;example=exampleFlag;library=records
    if(!x){draw();updateQuiz()}
    else updateCompare()
  }}
}
