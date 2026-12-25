import {cast,timing,br,st,kin,BR,rel,links} from './engine.js'
import {be,se,elements} from '../rules.js'
import {topics,generals,chapters,names,positions} from './content.js'
export const version='윤하 육임 1.0'
export const grades=[[90,'대길'],[75,'길'],[60,'소길'],[40,'평'],[25,'소흉'],[10,'흉'],[0,'대흉']]
export const grade=n=>grades.find(([min])=>n>=min)[1]
export const signs={
 육합:[7,'두 자리가 맞물려 타협하거나 힘을 합칠 여지가 있어요. 여기서 육합은 두 지지의 관계예요. 이름이 같은 천장 육합과는 따로 봐요.'],
 형:[-5,'반복해서 신경 쓸 조건이나 의무가 남을 수 있어요.'],
 자형:[-4,'같은 자리의 부담이 반복돼요. 이전 방식을 그대로 되풀이하고 있지 않은지 살펴보세요.'],
 충:[-8,'서로 맞은편에 서서 방향이 달라질 여지가 있어요. 처음 계획을 다시 확인하세요.'],
 파:[-3,'작은 어긋남이 쌓이지 않게 세부 조건부터 확인하세요.'],
 해:[-4,'겉으로 보이지 않는 불편이 있을 수 있어요. 생략된 전제를 확인하세요.']
}
const kinText=[
 '나와 같은 기운이에요. 함께할 동료가 될 수도, 같은 것을 원하는 경쟁자가 될 수도 있어요.',
 '내가 힘을 내어 바깥으로 보내는 기운이에요. 내 표현이나 작업물이 단서가 되지만 품이 들어요.',
 '내가 다루고 관리하는 대상이에요. 원하는 것을 손에 넣으려면 조건을 직접 살펴야 해요.',
 '나를 제한하는 기준이에요. 심사와 규칙을 뜻하기도 해서 시험·취업에서는 그 기준을 아는 게 오히려 도움이 돼요.',
 '나를 받쳐 주는 기운이에요. 도움이나 문서, 이미 갖춘 준비를 살펴보세요.'
]
const elementText=['같은 기운이 나란히 서요. 서로의 역할을 나누면 수월해요.','앞 단계가 다음 단계에 힘을 보태요. 앞서 얻은 것을 이어갈 여지가 있어요.','앞 단계의 조건이 다음 단계의 선택을 제한할 수 있어요.','뒤에서 나온 요구가 앞서 정한 일을 바꿀 수 있어요.','뒤에서 보태지는 도움이 앞선 부족함을 채울 수 있어요.']
const mood=['걸림돌이 두드러져요','도움과 부담이 섞여 있어요','도움이 더 뚜렷해요']
const state=v=>v<40?0:v<60?1:2
const strength={왕:5,상:3,휴:0,수:-3,사:-5}
const guideAction=[
 '직접 제안한 입장이니 무엇을 요청했는지 한 문장으로 정리해 보세요.',
 '먼저 받은 제안에서 상대가 원하는 것과 내가 할 수 있는 일을 구분해 보세요.',
 '지금 당장 결론을 내리기보다 어떤 정보를 더 알면 좋을지 적어 보세요.'
]
export function relationship(c){
  const a=se(c.s),b=be(c.b),r=rel(a,b)
  const titles=['비슷한 입장','내가 힘을 보태는 쪽','내가 조건을 정하는 쪽','바깥의 제약을 받는 쪽','외부에서 힘을 받는 쪽']
  const notes=['같은 오행이라 협력과 경쟁이 함께 가능해요. 역할을 먼저 정해 보세요.',
    '내가 노력이나 자원을 제공하는 방향이에요. 혼자 떠안는 일은 없는지 살펴보세요.',
    '내가 조율할 여지가 있지만 지나치게 앞서면 부담이 커질 수 있어요.',
    '상대의 일정이나 외부 규칙에 따라 내 선택이 제한될 수 있어요. 바꿀 수 있는 부분을 구분해 보세요.',
    '밖에서 지원이 들어오는 모양이에요. 이미 받은 도움이나 활용할 자료를 찾아보세요.']
  return {one:st(c.s)+' · '+elements[a],two:br(c.b)+' · '+elements[b],arrow:['비화','생 →','극 →','← 극','← 생'][r],
    title:titles[r],text:notes[r],upper:links(c.lessons[0].up,c.lessons[2].up)}
}
function evaluate(c,item,i,t,focus){
  const [name,,keyword,description,good,bad]=generals[item.spirit]
  const lines=[]
  const add=(label,points,text)=>lines.push({label,points,text})
  const base=t.weights[item.spirit]
  const fit=focus===item.spirit
  const direction=base>0?'도움이 되는 쪽으로 읽어요.':base<0?'주의할 점으로 읽어요.':'그 자체로 유리하거나 불리하다고 보지 않아요.'
  add(name+' · '+keyword,base,description+' '+t.name+' 질문에서는 ‘'+(base>0?good:base<0?bad:keyword)+'’라는 단서를 '+direction)
  if(fit)add('세부 질문과 같은 상징',4,'선택한 질문이 특히 주목하는 단서가 '+name+'이에요. 그 주제를 직접 살피기 좋다는 뜻으로 4점을 보태요. 장애 신호는 그대로 남아요.')
  const role=t.roles[item.relation]
  const roleReason=[
    role<0?'같은 자리를 원하는 경쟁을 고려해요.':'협력해 줄 사람이나 비슷한 경험을 활용할 수 있어요.',
    '내가 준비한 결과물을 보여 주거나 먼저 표현할 기회에 주목해요.',
    '금액이나 물건, 조건처럼 직접 확인하고 관리할 부분에 주목해요.',
    role<0?'외부의 요구가 내 선택을 좁힐 수 있어요.':'공개된 평가 기준에 맞춰 준비할 수 있어요.',
    '기록이나 문서, 다른 사람의 안내가 힘이 될 수 있어요.'
  ][item.relation]
  add(kin[item.relation]+' · 나와의 관계',role,br(item.up)+'의 '+elements[be(item.up)]+' 기운과 나를 나타내는 '+elements[se(c.s)]+' 기운의 관계예요. '+kinText[item.relation]+' 이번에는 '+(role?roleReason:'뚜렷한 유불리가 없어 점수를 바꾸지 않아요.'))
  const v=strength[item.strength]
  add(item.strength+' · 계절의 뒷받침',v,'현재 월지 '+br(c.monthBranch)+'의 '+elements[be(c.monthBranch)]+' 기운과 비교했어요. '+(v>0?'계절의 힘을 받는 자리라 실행에 여유가 있다고 봐요.':v<0?'계절의 힘을 받기 어려워 속도를 내기보다 준비를 더 살펴요.':'계절에 따른 가감은 없어요.'))
  if(item.void)add('공망 · 아직 빈자리',-12,'현재 열흘 묶음에서 '+BR[item.up]+'에 붙는 천간이 없어요. 좋은 상징이라도 실제 조건까지 갖춰졌는지 한 번 더 확인할 필요가 있어요.')
  if(i){
    const prev=c.stages[i-1],pair=BR[prev.up]+BR[item.up]
    const r=rel(be(prev.up),be(item.up))
    add(pair+' · 앞 단계와의 관계',[1,5,-4,-5,3][r],elementText[r])
    for(const k of links(prev.up,item.up))add(pair+' · 지지 '+k,...signs[k])
  }else{
    const still=focus===4||t===topics[5]
    if(c.method==='복음')add('복음 · 제자리',still?9:-10,still?'제자리라는 단서는 가까운 곳을 찾거나 지금 상태를 유지하는 질문에 도움이 돼요.':'앞으로 나아가기를 바란다면 제자리에 머무르는 모습은 지체를 뜻해요.')
    if(c.method==='반음')add('반음 · 되돌림',-6,'정반대에 자리한 두 판은 일정이나 방향이 다시 바뀔 수 있음을 나타내요. 여유를 두고 보세요.')
    if(c.method==='섭해')add('섭해 · 여러 갈래의 마찰',-5,c.meaning)
  }
  if(i===2&&c.forms.includes('삼합'))add('삼합 · 힘이 모이는 관계',7,'서로 다른 세 지지가 한 무리를 이뤄 여러 조건이 한곳으로 모이는 것으로 봐요.')
  const raw=lines.reduce((n,l)=>n+l.points,50),value=Math.min(100,Math.max(0,raw))
  const top=lines.slice().sort((a,b)=>Math.abs(b.points)-Math.abs(a.points))
  const support=top.find(l=>l.points>0),risk=top.find(l=>l.points<0)
  const title=base>0?good:base<0?bad:keyword+'에 주목해요'
  const opposing=base>=0?risk:support
  const contrast=item.void?'공망, 즉 아직 채워지지 않은 자리가 있어요. 말과 실행 사이에 차이가 날 수 있어요.':
    opposing?(base>=0?'함께 살필 부담':'함께 볼 도움')+' · '+opposing.label+' ('+(opposing.points>0?'+':'')+opposing.points+'점) '+opposing.text.split('. ')[0].replace(/\.?$/,'.'):mood[state(value)]+'.'
  return {item,value,raw,lines,title,contrast,support,risk}
}
export function read(input){
  const {topic,question,position,t}=input
  const c=cast(t),type=topics[topic], [ask,focus]=type.questions[question]
  const stages=c.stages.map((l,i)=>evaluate(c,l,i,type,focus))
  const weighted=stages.reduce((a,v,i)=>a+v.value*[25,30,45][i],0)/100
  const score=Math.round(weighted)
  const a=stages.map(x=>state(x.value))
  const outlook=a[2]===2?(a[1]===0?'중간 고비를 지나 풀릴 여지가 있어요':a[0]<2?'출발보다 끝에 힘이 실려요':'마지막까지 우호적인 단서가 남아요'):
    a[2]===0?(a[0]===2?'출발은 좋지만 마무리에 주의하세요':'마지막에 남은 장애부터 살펴보세요'):
    a[1]===0?'고비 뒤에 여지가 남아요':a[0]===2?'시작은 좋지만 마무리는 열려 있어요':'서로 다른 단서가 섞여 있어요'
  const prompts=[
    ['첫 연락의 부담','대화의 온도 차이','서로 기대하는 관계'],
    ['처음 약속한 금액','정산 절차','실제 입금 확인'],
    ['제안의 전달','조건 조율','최종 합의'],
    ['메시지의 전달','답을 검토하는 과정','공식적인 답변'],
    ['준비와 접수','평가 과정','최종 결과 확인'],
    ['마지막으로 본 장소','이동 경로 추적','보관처 확인'],
    ['대화의 시작','서로의 역할 조율','관계를 이어갈 약속'],
    ['갈등의 원인 확인','서로 다른 요구의 조정','합의 내용 확인'],
    ['출발 준비','경로와 일정','도착 후 약속'],
    ['집을 고르는 기준','일정과 조건의 조율','생활에 적응하는 과정'],
    ['첫 시도','진행 중 피드백','지속할 수 있는 여건'],
    ['처음의 조건','도중에 생기는 변수','마지막 결정']
  ][topic]
  const checks=[
    ['답을 재촉하지 않는 짧은 안부가 어때요?','내가 원하는 연락 빈도와 상대가 편한 간격을 나눠 생각해 보세요.','두 사람 모두 원하는 다음 약속이 있는지 살펴보세요.'],
    ['합의한 금액과 내역이 서로 같은지 확인해 보세요.','누가 언제 어떤 방식으로 정산할지 적어 보세요.','입금 약속과 실제 입금 내역을 구분하세요.'],
    ['제안에서 상대에게 부탁하는 한 가지를 분명하게 전달해 보세요.','금액과 일정 중 양보하기 어려운 조건부터 나눠 보세요.','최종 결정을 누가 내리는지, 합의가 문서에 남았는지 살펴보세요.'],
    ['연락처와 발송 기록을 먼저 확인해 보세요.','안내받은 검토 기간이 남았는지 살펴보세요.','직접 온 답변과 다른 사람에게 들은 이야기를 구분하세요.'],
    ['응시 요건과 접수 내역을 대조해 보세요.','평가 항목마다 보여 줄 수 있는 사례를 하나씩 준비해 보세요.','공식 발표 경로와 다음 절차를 확인해 두세요.'],
    ['마지막으로 손에 들고 있던 순간부터 떠올려 보세요.','그 뒤 가방을 열거나 옷을 갈아입은 곳을 짚어 보세요.','방문한 곳에 분실물 접수 여부를 문의해 보세요.'],
    ['말하고 싶은 내용과 부탁할 내용을 나눠 보세요.','서로 기대하는 도움이 같은지 대화로 확인해 보세요.','다음에 반복하지 않을 행동을 한 가지씩 정해 보세요.'],
    ['다툼이 시작된 구체적인 장면을 적어 보세요.','이미 동의한 점과 더 이야기할 점을 분리해 보세요.','합의한 내용과 남은 쟁점을 함께 확인하세요.'],
    ['예약 날짜와 출발 장소를 다시 확인하세요.','환승 시간과 대체 경로를 확인해 두세요.','도착 후 만날 곳과 연락 방법을 맞춰 두세요.'],
    ['바꾸고 싶은 생활 조건을 순서대로 적어 보세요.','짐을 빼고 들이는 시간과 열쇠 인수 일정을 맞춰 보세요.','출퇴근, 소음, 동선처럼 매일 반복되는 요소를 살펴보세요.'],
    ['부담 없이 해 볼 첫 실험을 정해 보세요.','어떤 반응을 보면 계획을 바꿀지 정해 보세요.','꾸준히 쓸 수 있는 시간과 비용을 적어 보세요.'],
    ['이미 정해진 것과 아직 기대만 하는 것을 구분하세요.','처음 생각과 달라진 조건을 적어 보세요.','결정하기 전에 꼭 확인할 사실을 하나 정해 보세요.']
  ][topic]
  const summary=stages.map(({item},i)=>{
    const key=generals[item.spirit][2]
    const lead=prompts[i]+' 단계에서 ‘'+key+'’에 주목해요. '
    return lead+checks[i]
  })
  const story=stages.map((x,i)=>chapters[i]+'에는 ‘'+generals[x.item.spirit][2]+'’에 주목해요.').join(' ')
  const weakest=stages.reduce((a,x,i)=>x.value<stages[a].value?i:a,0)
  const strongest=stages.reduce((a,x,i)=>x.value>=stages[a].value?i:a,0)
  const overview=stages[weakest].value<40?
    prompts[weakest]+' 단계가 가장 까다로워요. '+checks[weakest]+(stages[strongest].value>=60?' 반면 '+prompts[strongest]+' 단계에서는 도움이 더 뚜렷해요.':''):
    stages[strongest].value>=60?prompts[strongest]+' 단계에서 힘을 얻을 여지가 가장 커요. '+checks[strongest]:story
  const conditions=stages.flatMap((x,i)=>x.lines.map(l=>({...l,stage:i})))
  const sorted=conditions.sort((a,b)=>b.points-a.points)
  const plus=sorted.find(l=>l.points>0),minus=sorted.slice().reverse().find(l=>l.points<0)
  const relation=relationship(c)
  const action=guideAction[position]+' '+type.action
  const dates=timing(c)
  return {input,type,ask,focus,c,score,weighted,stages,relation,outlook,story:overview,summary,plus,minus,action,dates}
}
// Store text and numbers only. A replay must never execute imported markup or
// silently run a newer scoring model in place of the saved reading.
export function snapshot(r){
  const {c,score,stages,relation,outlook,action,type,ask,input,weighted,dates}=r
  return {version,t:input.t,question:ask,note:input.note,topic:type.name,position:positions[input.position],
    score,outlook,details:[
      c.pillars.join(' · ')+' / '+c.method+' · '+c.name+' / '+c.chain.map(i=>BR[i]).join(' → '),
      r.story,...c.why,relation.title+' · '+relation.text,
      ...stages.flatMap((x,i)=>[chapters[i]+' · '+names[i]+' · '+generals[x.item.spirit][0]+' '+x.value+'점 · '+x.title+'. '+x.contrast,
        r.summary[i],'기본 50점',...x.lines.map(l=>l.label+' '+(l.points>0?'+':'')+l.points+'점 · '+l.text)]),
      stages.map((x,i)=>x.value+' × '+[25,30,45][i]+'%').join(' + ')+' = '+weighted+'점',
      ...dates.map(d=>names[d.i]+' 후보일 · '+new Date(d.t).toISOString().slice(0,10)+' · '+d.rule),
      action,type.caution
    ],spirits:stages.map(x=>x.item.spirit),scores:stages.map(x=>x.value)}
}
