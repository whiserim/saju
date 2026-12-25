import {palace,pos,ring} from './engine.js'

export const grades=[[90,'대길'],[75,'길'],[60,'소길'],[40,'평'],[25,'소흉'],[10,'흉'],[0,'대흉']]
export const grade=x=>grades.find(([low])=>x>=low)[1]
export const clamp=x=>Math.min(100,Math.max(0,Math.round(x)))
export const signed=x=>x>0?'+'+x:String(x).replace('-','−')
export const labels={overall:'종합 길흉',stable:'안정',change:'변화',growth:'성장 여지',conflict:'갈등',host:'주측',guest:'객측',balance:'주객 우위'}
export const meanings={
  stable:'양쪽 모두 자기 역할을 유지할 여지가 있는지 봅니다. 자리 충돌이 적고 두 진영의 점수 차가 작으면 높아집니다.',
  change:'어느 쪽이든 판을 흔들 여지가 얼마나 큰지 봅니다. 점수가 높으면 변화 신호가 많습니다. 좋고 나쁨은 별도로 봅니다.',
  growth:'두 진영 중 더 여유가 있는 쪽과 전체 흐름을 함께 봅니다. 한쪽에만 기회가 열릴 수도 있습니다.',
  conflict:'같은 자리를 두고 맞물리거나 반대편에 놓인 표시가 많은지 봅니다. 실제 분쟁이 생길 확률을 나타내지 않습니다.',
  overall:'두 진영이 활동하기 얼마나 수월한지를 같은 비율로 봅니다. 각자의 이익이 달라질 수 있어 양쪽 점수도 함께 읽습니다.',
  balance:'가운데 50은 동점입니다. 위로 갈수록 주측, 아래로 갈수록 객측의 점수가 더 높습니다.',
  host:'먼저 지켜야 할 기반이 있는 쪽으로 읽은 값입니다.',guest:'새로 기회를 만들려는 쪽으로 읽은 값입니다.'
}
function distance(i,j){
  if(i==null||j==null)return null
  return Math.min(Math.abs(i-j),16-Math.abs(i-j))
}
// Conventional symbols are evaluated first. All points are local editorial choices.
function side(c,h){
  const a=h?c.host:c.guest,b=h?c.guest:c.host
  const prefix=h?'주':'객',eye=h?'문창':'시격',eyeKey=h?'wen':'strike'
  const chief=h?'hc':'gc',aide=h?'ha':'ga'
  const rows=[]
  const row=(key,name,points,fact,why)=>rows.push({key,name,points,fact,why})
  const supported=[8,3,4].includes(c.house)?1:[9,2,7,6].includes(c.house)?-1:0
  const backing=supported*(h?1:-1)
  row('tai','태을의 위치',backing*8,'태을이 '+palace(c.house)+'에 있습니다.',
    backing>0?'이쪽의 움직임을 뒷받침하는 자리로 봅니다. 같은 노력으로 협조를 얻기 쉬운 그림입니다.':
    backing<0?'판의 중심이 상대편을 돕는 자리에 있습니다. 뜻이 통해도 여건을 갖추는 데 수고가 더 들 수 있습니다.':'이 위치는 채택한 내외궁 보조 규칙에서 어느 쪽에도 점수를 주지 않습니다.')
  const odd=a.n%2!==0,between=a.from%2!==0,harmony=odd===between
  row(eyeKey,harmony?'음양이 어울림':'음양이 겹침',harmony?8:-6,
    eye+'이 놓인 '+ring[a.from]+' 자리는 '+(between?'사잇자리(음)':'정궁(양)')+'이고 '+prefix+'산 '+a.n+'은 '+(odd?'홀수(양)':'짝수(음)')+'입니다.',
    harmony?'서로 다른 성질이 보완됩니다. 계획을 도와줄 조건이 함께 있는 모습으로 풉니다.':'두 신호가 같은 성질입니다. 한 가지 방식에 치우치기 쉬워 다른 관점의 조언이 필요한 모습입니다.')
  row(eyeKey,'준비할 시간',a.n>10?5:a.n<10?-4:0,prefix+'산 '+a.n+' · '+(a.n>10?'장산':a.n<10?'단산':'경계값'),
    a.n>10?'긴 수는 길게 준비할 여유로 풉니다. 여러 차례 조율하는 일에 힘을 보탭니다.':a.n<10?'짧은 수는 빠르게 대응할 때를 가리킵니다. 긴 준비가 필요한 일에는 부담으로 반영했습니다.':'10은 장산과 단산 사이에 두고 가감하지 않습니다.')
  const gap=Math.sign(a.n-b.n)
  row(eyeKey,'양쪽의 수 비교',gap*6,prefix+'산 '+a.n+' · 상대 '+b.n,
    gap>0?'수의 크기로만 보면 이쪽이 앞섭니다. 지휘관이 막혀 있다면 이 이점이 줄어듭니다.':gap<0?'상대의 수가 더 큽니다. 전체 결론은 지휘관과 태을의 배치까지 살펴야 합니다.':'두 수가 같아 이 규칙만으로는 우열을 가릴 수 없습니다.')
  let pressure=0,opposed=0
  for(const [key,role,weight] of [[eyeKey,eye,9],[chief,prefix+'대장',14],[aide,prefix+'참장',7]]){
    const slot=c.places[key],dist=distance(slot,c.places.tai)
    const place=slot==null?'중5궁':slot%2?ring[slot]+' 사이':palace(key===chief?a.chief:key===aide?a.aide:c.house)
    const fact=role+' '+(key===eyeKey?ring[slot]+' 자리':place)+' · 태을 '+palace(c.house)
    if(dist===null){
      pressure++
      row(key,'중앙에 머묾',-Math.round(weight*.6),fact,'가운데는 여덟 방향 중 어느 곳에도 속하지 않습니다. 바깥으로 힘을 쓰기 어려운 자리라는 해석을 적용했습니다.')
    }else if(dist===0){
      pressure++
      const cover=key==='strike'
      row(key,cover?'엄(掩)':'수(囚)',-weight,fact,cover?'시격이 태을을 가리는 자리입니다. 새 변수가 중심까지 파고들어 처음 계획을 유지하기 어렵다고 봅니다.':'중심과 같은 자리에 겹쳤습니다. 지휘를 받을 곳과 직접 움직일 곳이 겹쳐 독자적으로 나서기 힘든 모습입니다.')
    }else if(dist===8){
      pressure++;opposed++
      row(key,key==='wen'?'대(對)':'격(格)',-Math.round(weight*.8),fact,'원의 양 끝에서 서로 마주 봅니다. 방향이 엇갈리기 쉬워 한 번 더 뜻을 맞춰야 하는 배치입니다.')
    }else if(dist<=2){
      pressure++
      row(key,key==='strike'?'격(擊)':'박(迫)',-Math.round(weight*.45),fact,'태을 바로 곁에 있어 움직일 공간이 좁습니다. 여유 시간을 남겨 두는 편으로 읽습니다.')
    }else row(key,role+'의 활동 여지',key===chief?6:3,fact,'같은 자리, 바로 옆, 정반대에 해당하지 않습니다. 이 기준에서 움직임을 막는 표시가 적습니다.')
  }
  const meet=[a.chief,a.aide].filter((x,i,all)=>all.indexOf(x)===i&&[b.chief,b.aide].includes(x))
  if(meet.length)row(meet.includes(a.chief)?chief:aide,'관(關) · 자리 겹침',-6,meet.map(palace).join('·')+'에서 양측 장수가 만납니다.','같은 자원에 두 팀이 동시에 손을 뻗은 모습입니다. 먼저 역할과 범위를 나눌 필요가 있습니다. 여러 번 겹쳐도 한 번만 뺍니다.')
  const plus=rows.reduce((n,r)=>n+Math.max(0,r.points),0),minus=rows.reduce((n,r)=>n-Math.min(0,r.points),0)
  const raw=55+plus-minus
  return {rows,plus,minus,raw,value:clamp(raw),pressure,opposed,meet,harmony}
}
export function judge(c){
  const h=side(c,true),g=side(c,false),host=h.value,guest=g.value
  const gap=host-guest,delta=Math.abs(gap),contacts=h.meet.length,collisions=h.opposed+g.opposed
  const blocks=h.pressure+g.pressure
  const overall=clamp((host+guest)/2)
  const raw={
    overall:[(host+guest)/2,'('+host+' + '+guest+') ÷ 2'],
    stable:[90-10*blocks-6*contacts-delta*.35,`90 − 제약 ${blocks} × 10 − 겹친 궁 ${contacts} × 6 − 점수 차 ${delta} × 0.35`],
    change:[20+blocks*9+delta*.75+contacts*5,`20 + 제약 ${blocks} × 9 + 점수 차 ${delta} × 0.75 + 겹친 궁 ${contacts} × 5`],
    growth:[.5*(Math.max(host,guest)+overall),`(높은 쪽 ${Math.max(host,guest)} + 종합 ${overall}) ÷ 2`],
    conflict:[10+blocks*6+contacts*16+collisions*14,`10 + 제약 ${blocks} × 6 + 겹친 궁 ${contacts} × 16 + 정반대 ${collisions} × 14`],
    balance:[50+gap/2,`50 + (${host} − ${guest}) ÷ 2`]
  }
  const metrics={host,guest,...Object.fromEntries(Object.entries(raw).map(([k,[v]])=>[k,clamp(v)]))}
  const lead=delta<6?'팽팽':gap>0?'주측 우세':'객측 우세'
  return {c,h,g,metrics,lead,delta,raw,blocks,contacts,collisions}
}
