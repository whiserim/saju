import {kstNow} from '../calendar.js'
import {generals,topics,chapters,positions,outcomes,quiz} from './content.js'
import {read,snapshot} from './reading.js'
import {art,esc,button,glossary,method,report,scoreBadge,stamp,references} from './panels.js'
import {records,decode,merge,update,download} from './journal.js'

const example={topic:2,question:2,position:0,note:'',t:Date.UTC(2026,1,18,9)}
const format=t=>new Date(t).toISOString().slice(0,16)
const privacy='질문과 결과는 이 브라우저에만 저장됩니다. 사이트 데이터나 쿠키를 지우면 사라질 수 있으니 중요한 기록은 파일로 백업하세요.'
const tb=(p,n,active)=>button('tab:'+p,n,'',`aria-pressed="${p===active}"`)
const intro=()=>`<section class="sheet lrIntro">
  <div><div class="lrEyebrow">육임신과 첫걸음</div><h2>지금, 마음에 걸리는 일이 있나요?</h2>
  <p>한 가지 질문을 떠올려 보세요. 육임신과는 질문하는 순간의 날짜와 시간으로 일이 어떻게 시작되고, 변하고, 마무리될지 읽어 보는 전통 점술이에요.</p>
  <div class="lrActions">${button('demo','예시로 체험하기  →','lrFill')}${button('ask','내 고민 물어보기','lrGlass')}${button('tab:learn','육임신과란?','lrLink')}</div>
  <small>생년월일 없이 시작할 수 있어요.</small></div>
  <div class="lrFan" aria-hidden="true">${[2,5,10].map(i=>art(i)).join('')}</div></section>`
const choices=()=>`<section class="sheet" id="lrQuestions" tabindex="-1"><div class="lrRow"><h2>무엇이 궁금한가요?</h2><small>관심 있는 주제를 하나 선택하세요</small></div>
  <div class="lrTopics">${topics.map((t,i)=>button('topic:'+i,art(t.art)+`<span><b>${t.name}</b><small>${t.lead}</small></span>`)).join('')}</div>
  <p class="lrHint">그림은 주제의 예시입니다. 풀이에 등장하는 상징은 점친 시각에 따라 결정됩니다.</p></section>`
function form(input){
  const type=topics[input.topic]
  const radios=(set,key)=>set.map((opt,i)=>`<label><input required type="radio" name="${key}" value="${i}" ${input[key]===i?'checked':''}>${opt}</label>`).join('')
  return `<form class="sheet lrForm" id="lrQuery">
    <div class="lrRow"><h2>${type.name}</h2>${button('reset','주제 다시 고르기','lrLink')}</div>
    <fieldset><legend>어떤 일이 궁금한가요?</legend><div class="lrSelection">${radios(type.questions.map(q=>q[0]),'question')}</div></fieldset>
    <fieldset><legend>지금은 어떤 상황인가요?</legend><div class="lrSelection">${radios(positions,'position')}</div></fieldset>
    <label>내 질문 메모 <small>선택 · 판정에는 사용하지 않아요</small>
      <textarea rows="2" name="note" placeholder="나중에 기억하고 싶은 내용을 남겨 보세요." maxlength="240">${esc(input.note)}</textarea></label>
    <label for="lrTime">질문을 떠올린 시각 <small>한국 시간 · UTC+9</small></label>
    <div class="lrActions"><input id="lrTime" type="datetime-local" name="time" min="1901-01-01T00:00" max="2100-12-31T23:59" required value="${format(input.t)}">${button('now','현재 시각','lrGlass')}</div>
    <p class="lrHint">주제와 세부 질문은 배점에, 상황은 행동 조언에 반영돼요. 메모는 저장을 누르기 전까지 기록하지 않아요.</p>
    <button class="lrFill lrSubmit" type="submit">사건의 흐름 살펴보기　→</button>
  </form>`
}
function compareQuestions(){
  const sameTime={...example,question:0,position:2,t:Date.UTC(2026,1,18,0)}
  const examples=[5,3].map(topic=>read({...sameTime,topic}))
  return `<details class="lrFold"><summary>같은 시각에 두 질문을 하면 점수가 왜 달라질까요?</summary>
    <div><p>2026년 2월 18일 0시, 한국 시간으로 두 번 계산해 봤어요. 둘 다 똑같이 천반과 지반이 포개지는 ‘복음’이에요. 두 질문에서 바라는 움직임을 비교해 보세요.</p>
    <div class="lrPair">${examples.map(r=>{
      const first=r.stages[0],part=first.lines.find(l=>l.label.startsWith('복음'))
      return `<article><small>${r.type.name} · 시작</small><h3>${r.ask}</h3>
        <b data-tone="${part.points>0?'up':'low'}" class="lrBadge">복음 ${part.points>0?'+':''}${part.points}점</b><p>${part.text}</p>
        <small>${first.lines.map(x=>x.label.split(' · ')[0]+' '+(x.points>=0?'+':'')+x.points).join('　')}</small>
        <p>기본 50점에 모두 반영한 시작 점수는 <b>${first.value}점</b>이에요.</p></article>`
    }).join('')}</div><p>복음은 시작 점수에 한 번만 반영해요. 주제에 따라 천장과 육친의 배점도 달라져요. 나머지 두 장면은 여기서 생략했어요.</p></div></details>`
}
function learn(){
  return `<section class="sheet"><h2>같은 단서도 질문에 따라 달라요</h2>
    <p>잃어버린 이어폰과 기다리는 답장에 똑같이 ‘제자리에 머문다’는 단서가 나왔다면 어떨까요? 아래 짧은 퀴즈로 만나 보세요.</p>
    <div class="lrQuizzes">${quiz.map(([title,q,options,correct,why],i)=>`<article>
      <small>${i+1} / 3 · ${i===0?'고전 풀이를 쉽게':'현대 응용 예시'}</small><h3>${title}</h3><p>${q}</p>
      <div>${options.map((opt,k)=>button('answer:'+k,opt,'lrGlass','aria-pressed="false"')).join('')}</div>
      <p class="lrFeedback" role="status" data-answer="${correct}" hidden><b></b> ${why}</p></article>`).join('')}</div>
    ${compareQuestions()}
    <h2>열두 천장 만나기</h2><p>천장은 상황에 등장하는 열두 가지 상징이에요. 그림을 눌러 어떤 의미인지 살펴보세요.</p>
    <div class="lrGallery">${generals.map(([n,h,k],i)=>button('general:'+i,art(i)+`<b>${n}</b><small>${k}</small>`)).join('')}</div>
    <h2>쉬운 말로 배우는 육임</h2>${glossary()}${references}
    ${button('demo','계약 사례로 삼전 읽어 보기','lrFill')}</section>`
}
function journal(list){
  return `<section class="sheet">
   <div class="lrRow"><h2>내 육임 기록 <small>${list.length}개</small></h2>
    <div class="lrActions">${button('backup','전체 내보내기','lrGlass',list.length?'':'disabled')}${button('import','파일 불러오기','lrGlass')}</div></div>
    <p>${privacy} 같은 질문·시각·상황·메모·버전의 기록은 기존 내용을 유지합니다.</p>
    <div class="lrStats">${outcomes.map((v,i)=>`<span>${v} <b>${list.filter(r=>r.outcome===i).length}</b></span>`).join('')}</div>
    ${!list.length?`<p>아직 저장된 이야기가 없어요. 결과에서 ‘점괘 저장’을 누르면 실제로 어떻게 됐는지 나중에 적을 수 있어요.</p>${button('tab:ask','질문하러 가기','lrFill')}`:''}
    ${list.map((r,i)=>`<details class="lrFold"><summary><span><small>${stamp(r.t)} · ${esc(r.topic)} · ${outcomes[r.outcome]}</small><br>${esc(r.note||r.question)}</span>${scoreBadge(r.score)}</summary>
      <div><small>저장 당시 풀이 · ${esc(r.version)} · ${esc(r.position)}</small><h3>${esc(r.question)}</h3><p>${esc(r.outlook)}</p>
      <div class="lrPast">${r.spirits.map((g,k)=>`<div>${art(g)}<span>${chapters[k]} · ${generals[g][0]}<br>${r.scores[k]}점</span></div>`).join('')}</div>
      <details class="lrFold"><summary>당시의 풀이와 계산 근거</summary><div>${r.details.map(line=>`<p>${esc(line)}</p>`).join('')}</div></details>
      <form class="lrForm" data-entry="${i}"><label>실제 결과와 비교
        <select name="outcome">${outcomes.map((v,j)=>`<option value="${j}" ${r.outcome===j?'selected':''}>${v}</option>`).join('')}</select></label>
        <label>실제로 어떻게 되었나요?<textarea rows="2" maxlength="500" name="result">${esc(r.result)}</textarea></label>
        <div class="lrActions"><button class="lrFill" type="submit">결과 저장</button>${button('export:'+i,'파일로 저장','lrGlass')}${button('remove:'+i,'삭제','lrLink')}</div></form>
      </div></details>`).join('')}</section>`
}
export function createLiuren(root){
  let active='ask',input=null,r=null,sample=false,list=[],hideMessage
  const get=s=>root.querySelector(s)
  const notify=(message,error=false)=>{
    const node=get('.lrMessage')
    clearTimeout(hideMessage)
    node.textContent=message;node.hidden=false;node.setAttribute('role',error?'alert':'status')
    hideMessage=setTimeout(()=>node.hidden=true,error?9000:3400)
  }
  const fail=e=>notify(e.name==='QuotaExceededError'?'브라우저 저장 공간이 부족해요. 파일로 내보내 주세요.':e.name==='SecurityError'?'브라우저가 로컬 저장을 제한했어요. 파일 저장을 이용해 주세요.':e.message,true)
  function move(selector){
    const el=get(selector)
    el?.focus({preventScroll:true})
    el?.scrollIntoView?.({block:'start',behavior:'instant'})
  }
  function pending(){
    const form=get('#lrQuery')
    if(!form)return
    const f=new FormData(form)
    input={...input,note:f.get('note'),position:+f.get('position'),question:+f.get('question'),
      t:f.get('time')?Date.parse(f.get('time')+'Z'):input.t}
  }
  const record=()=>({...snapshot(r),outcome:0,result:''})
  function render(jump=true){
    let body='',error
    if(active==='learn')body=learn()
    else if(active==='records'){
      try{list=records();body=journal(list)}
      catch(e){error=e;body='<section class="sheet"><h2>내 기록을 열지 못했어요</h2><p>브라우저 저장 설정과 백업 파일을 확인해 주세요. 기존 기록은 변경하지 않았어요.</p></section>'}
    }else if(r){
      body=`<section class="sheet"><div class="lrRow"><h2>${sample?'예시 체험 · 계약 협의':'나의 풀이'}</h2><div class="lrActions">${button('edit','질문 수정','lrGlass')}${button('reset','새 질문','lrGlass')}</div></div>
        ${sample?'<p>2026년 2월 18일 오전 9시를 넣어 계산한 예시입니다. 실제 계약 사례가 아니에요.</p>':''}
        ${report(r)}
        <div class="lrActions lrEnd">${button('save','점괘 저장','lrFill')}${button('file','파일로 저장','lrGlass')}${button('tab:records','내 기록 보기','lrLink')}</div><small>${privacy}</small></section>`
    }else body=input?form(input):intro()+choices()
    root.innerHTML=`<div class="lrBar" tabindex="-1"><nav aria-label="육임 메뉴">
        ${tb('ask','점치기',active)}${tb('records','내 기록',active)}${tb('learn','육임 배우기',active)}</nav>
        ${button('method','계산 기준','lrLink')}</div>
        ${body}<div class="lrMessage" role="status" hidden></div>
        <input id="lrBackup" hidden type="file" accept="application/json,.json">
        <dialog class="lrDialog" aria-labelledby="lrDialogTitle"></dialog>`
    if(jump)move('.lrBar')
    if(error)fail(error)
  }
  function popup(title,body){
    const dialog=get('.lrDialog')
    dialog.innerHTML=`<div class="lrRow"><h2 id="lrDialogTitle">${title}</h2>${button('close','닫기','lrGlass','autofocus')}</div>${body}`
    dialog.showModal()
  }
  function operate(el){
    const [cmd,arg]=el.dataset.lr.split(':'),i=Number(arg)
    if(cmd==='close')return get('.lrDialog').close()
    if(cmd==='tab'){pending();active=arg;return render()}
    if(cmd==='ask')return move('#lrQuestions')
    if(cmd==='method')return popup('계산 기준과 자료 출처',method)
    if(cmd==='topic'){
      input={topic:i,question:0,position:2,t:kstNow(),note:''};r=null;sample=false;return render()
    }
    if(cmd==='reset'){active='ask';r=input=null;sample=false;return render()}
    if(cmd==='edit'){input={...r.input};r=null;sample=false;return render()}
    if(cmd==='now'){get('#lrTime').value=format(kstNow());return}
    if(cmd==='demo'){active='ask';sample=true;input={...example};r=read(input);return render()}
    if(cmd==='general'){
      const [name,han,keyword,description,plus,minus]=generals[i]
      const focus=active==='ask'&&r?r.stages.map((s,k)=>s.item.spirit===i?chapters[k]+' · '+r.summary[k]:'').filter(Boolean):[]
      return popup(name+' '+han,`<div class="lrExplain">${art(i)}<div><h3>${keyword}</h3><p>${description}</p>
        <p><b>도움이 될 때</b>　${plus}.</p><p><b>주의할 때</b>　${minus}.</p></div></div>
        ${focus.map(t=>`<p>${t}</p>`).join('')}`)
    }
    if(cmd==='answer'){
      const article=el.closest('article'),explanation=article.querySelector('.lrFeedback')
      const correct=Number(explanation.dataset.answer)
      article.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===el)))
      explanation.hidden=false
      explanation.querySelector('b').textContent=i===correct?'맞았어요!':'이 풀이에서는 ‘'+article.querySelectorAll('button')[correct].textContent+'’을 골라요.'
      return
    }
    if(cmd==='save')return notify(merge([record()])?'내 기록에 저장했어요.':'이미 저장한 풀이예요.')
    if(cmd==='file')return download([record()])
    if(cmd==='backup')return download(list)
    if(cmd==='export')return download([list[i]])
    if(cmd==='import')return get('#lrBackup').click()
    if(cmd==='remove')return popup('이 기록을 삭제할까요?',`<p>${esc(list[i].note||list[i].question)}</p><p>이 브라우저에서 풀이와 결과가 함께 지워집니다.</p>${button('confirm:'+i,'기록 삭제','lrFill')}`)
    if(cmd==='confirm'){get('.lrDialog').close();update(list[i],null);render(false);notify('기록을 삭제했어요.')}
  }
  root.addEventListener('click',e=>{
    const el=e.target.closest('[data-lr]')
    if(!el)return
    e.stopPropagation()
    try{operate(el)}catch(error){fail(error)}
  })
  root.addEventListener('submit',e=>{
    e.preventDefault()
    const form=e.target
    try{
      if(form.id==='lrQuery'){
        pending();sample=false;r=read(input);return render()
      }
      const row=list[Number(form.dataset.entry)],f=new FormData(form)
      const changes={outcome:+f.get('outcome'),result:f.get('result')}
      update(row,changes)
      Object.assign(row,changes)
      render(false)
      const tab=get('form[data-entry="'+form.dataset.entry+'"]').closest('details')
      tab.open=true;notify('당시 풀이를 유지하고 실제 결과만 저장했어요.')
    }catch(error){fail(error)}
  })
  root.addEventListener('change',async e=>{
    if(e.target.id!=='lrBackup')return
    const file=e.target.files[0]
    if(!file)return
    e.target.value=''
    try{
      if(file.size>4000000)throw Error('4MB 이하의 육임 JSON 파일을 선택해 주세요.')
      const rows=decode(await file.text())
      if(active!=='records'||root.hidden)return
      const count=merge(rows)
      render(false);notify(count+'개 추가 · 중복 '+(rows.length-count)+'개 건너뜀')
    }catch(e){fail(e instanceof SyntaxError?Error('올바른 JSON 파일을 선택해 주세요.'):e)}
  })
  render(false)
  return {method}
}
