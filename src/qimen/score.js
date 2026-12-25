import {mod} from '../calendar.js'
import {han,stems,elements,se} from '../rules.js'
import {gates,stars,spirits,personal,ring,element,direction} from './engine.js'
import {goals,gateInfo,starInfo,godInfo,symbols} from './guide.js'

export const grades=[[90,'대길','아주 잘 맞아요'],[75,'길','잘 맞는 편이에요'],[60,'소길','도움이 조금 더 커요'],[40,'평','조건을 함께 살펴보세요'],[25,'소흉','한 번 더 점검하세요'],[10,'흉','부담이 큰 편이에요'],[0,'대흉','다른 후보와 비교해 보세요']]
export const grade=n=>grades.findIndex(([lo])=>n>=lo)
export const signed=v=>(v>0?'+':'')+v
const clamp=(v,m)=>Math.max(-m,Math.min(m,v))
const elem=s=>se(stems.indexOf(s))
const rel=(a,b)=>mod(a-b,5) // same, supported, constrained, controls, supports
const relations=['비화','도움을 받음','제약을 받음','상대를 제약함','도움을 줌']
const pairs={
 戊丙:[2,'청룡반수','준비한 자원과 공개적인 활동을 연결해 기회를 살리는 조합입니다.'],
 丙戊:[2,'비조질혈','추진한 일이 자리를 잡는 모양으로 봅니다. 마무리할 목표를 정해 보세요.'],
 乙辛:[-2,'청룡도주','정리되지 않은 조건 때문에 조율이 어긋날 수 있습니다. 합의한 내용을 적어 보세요.'],
 辛乙:[-2,'백호창광','요구 조건이 강해 서로 물러나기 어려운 모양입니다. 수정할 수 있는 범위를 먼저 정하세요.'],
 丁癸:[-2,'주작입강','전달한 내용이 빠지거나 달라지는 모습입니다. 문서와 주소를 다시 확인해 보세요.'],
 癸丁:[-2,'등사요교','모호한 정보가 전달되기 쉬운 조합입니다. 들은 내용을 되짚어 보세요.'],
 庚癸:[-2,'대격','장애물과 모호한 조건이 겹쳐 진행이 늦어지는 모습입니다.'],
 庚壬:[-1,'소격','계획에 작은 변경이 끼어들기 쉬워 여유 시간을 확보하는 편이 좋습니다.'],
 庚己:[-2,'형격','규칙이나 절차가 발목을 잡는 모양입니다. 빠진 단계를 먼저 살펴보세요.']
}
function stemPair(c){
  const pair=c.sky+c.ground
  if(pairs[pair])return pairs[pair]
  const r=rel(elem(c.sky),elem(c.ground))
  return [[0,1,-1,-1,1][r],'오행 '+relations[r],
    '위의 '+symbols[c.sky]+' · 아래의 '+symbols[c.ground]+'. '+[
    '두 조건의 성질이 비슷해 따로 더하거나 빼지 않습니다.','바탕이 움직임을 받쳐 주어 계획을 실행하기가 한결 수월하다고 봅니다.',
    '바탕이 움직임을 제한합니다. 먼저 해결할 제약이 있는지 확인하세요.','움직임이 기존 조건을 바꾸려 해 조율이 필요합니다.',
    '내가 움직여 기반을 만드는 관계입니다. 노력을 들이는 만큼 다음 단계에 도움이 된다고 봅니다.'][r]]
}
const fit=(info,g)=>info[4].includes(g)?Math.min(2,info[3]+(info[3]<0?2:1)):info[3]
const statuses=['왕','상','사','수','휴']
const starStatuses=['상','폐','수','휴','왕']
const pattern=(name,v,why)=>({name,v,why})
function special(b,c,g){
  const list=[]
  const add=(...args)=>list.push(pattern(...args))
  if([1,6,8].includes(c.door)&&'乙丙丁'.includes(c.sky))
    add('삼기와 길문',2,'일을 여는 문과 이를 도울 글자가 같은 방향에 놓입니다.')
  if(c.empty)add('공망',-2,'약속이나 자원이 아직 채워지지 않은 모습입니다. 실제로 확정된 부분을 확인하세요.')
  if(c.horse)add('역마',g===8?1:g===12?-1:0,'변화와 이동의 표시입니다. 이동에는 가점, 휴식에는 감점하고 그 외에는 표시만 합니다.')
  if(c.grave)add('삼기입묘 '+c.grave,-2,'도움이 될 글자가 제힘을 내기 어려운 자리여서 준비한 조건을 쓰기 힘들다고 봅니다.')
  if(c.penalty)add('육의격형 '+c.penalty,-2,'추진하는 과정에서 내부 마찰이 생기는 모양입니다. 역할과 책임을 구분해 보세요.')
  for(const [name,shift] of [['별',b.starShift],['문',b.doorShift]]){
    if(!shift)add(name+' 복음',g===12?0:-1,'제자리에서 움직이지 않아 새 일이 더딜 수 있습니다. 정비할 때는 감점하지 않습니다.')
    if(shift===4)add(name+' 반음',-1,'정반대 자리로 바뀌어 계획이 번복될 여지를 봅니다.')
  }
  if(b.badHour)add('오불우시',-2,'시간과 날의 기운이 서로 부딪히는 때로 봅니다. 모든 방위에 공통으로 적용합니다.')
  return list
}
function yearEffect(c,person){
  if(!person)return null
  const {key,n,year,guest}=person
  const r=rel(element[n],element[c.n])
  return pattern('개인 기문 · '+han(year)+'년', [3,6,-6,-3,-2][r],
    '태어난 해의 '+stems[year%10]+(year%10===0?'을 대신하는 '+key:'')+' 글자가 천반 '+direction[n]+'쪽'+(guest?'(기탁)':'')+'에 있습니다. 연명궁 '+elements[element[n]]+'과 선택한 궁 '+elements[element[c.n]]+'의 관계를 봅니다. '+
    ['두 궁이 같은 기운이라 익숙한 여건으로 봅니다.','선택한 방향이 나를 받쳐 주는 상생입니다.','선택한 방향이 나를 제한하는 상극입니다.','내가 환경을 바꾸기 위해 힘을 써야 합니다.','내가 환경을 돕는 쪽이라 에너지가 나간다고 봅니다.'][r])
}
export function evaluate(b,c,g,person=null){
  const goal=goals[g],gate=gateInfo[c.door],star=starInfo[c.star],god=godInfo[c.god]
  const doorFit=goal[2][ring.indexOf(c.door)],pair=stemPair(c)
  const de=element[c.door],pe=element[c.n],r=rel(de,pe)
  const ds=rel(de,b.monthElement),ss=rel(element[c.star],b.monthElement)
  const flow=['비화','궁생문','수제','문박','문생궁'][r]
  const starFit=fit(star,g),godFit=fit(god,g)
  const signals=special(b,c,g),personalRow=yearEffect(c,person)
  const season=([2,1,-2,-1,0][ds]+[1,-2,-1,0,2][ss])/2
  const factors=[]
  const add=(title,label,weight,rate,why)=>factors.push({title,label,weight,rate,v:weight*rate/4,why})
  add('팔문과 목적',gates[c.door]+' · '+gate[1],25,doorFit,gate[2]+' '+goal[1]+'과 '+['잘 맞지 않습니다.','조금 어긋납니다.','특별히 유리하거나 불리한 관계는 없습니다.','어울리는 편입니다.','특히 잘 맞습니다.'][doorFit+2])
  add('천반과 지반',c.sky+' 위 · '+c.ground+' 아래 · '+pair[1],20,pair[0],pair[2])
  add('구성',stars[c.star]+' · '+star[1],10,starFit,star[2]+(star[4].includes(g)?' 이 목적에서는 장점을 더 반영했습니다.':'')+(c.guest?' 천금이 동행하며 점수는 주된 별 한 개만 셉니다.':''))
  add('팔신',spirits[c.god]+' · '+god[1],10,godFit,god[2]+(god[4].includes(g)?' 이 목적에서는 활용할 면이 있어 가산했습니다.':''))
  add('문과 궁',flow+' · 문 '+elements[de]+' / 궁 '+elements[pe],15,[1,2,-1,-2,1][r],
    ['활동과 주변 여건이 같은 성질입니다. 무리 없이 이어가기 쉬운 자리입니다.','주변 여건이 하려는 일을 받쳐 줍니다. 필요한 도움을 받기 쉬운 관계입니다.',
    '주변 조건이 행동을 제약합니다. 시간과 장소의 제약을 먼저 확인하세요.','하려는 일이 주변 여건과 부딪힙니다. 좋은 문이라도 그대로 밀어붙이기 어려운 배치입니다.',
    '행동이 주변 여건을 돕습니다. 내가 먼저 움직여 분위기를 만들기 좋습니다.'][r])
  add('계절의 힘',han(b.month)+'월 · 문 '+statuses[ds]+' / 별 '+starStatuses[ss],10,season,
    '이번 절기 월의 '+elements[b.monthElement]+' 기운을 기준으로 문과 별의 힘을 봅니다. 문 '+signed([2,1,-2,-1,0][ds])+', 별 '+signed([1,-2,-1,0,2][ss])+'의 평균입니다. 윤하에서는 활동 여력으로 반영합니다.')
  const total=signals.reduce((s,p)=>s+p.v,0)
  add('겹친 조건',signals.map(s=>s.name).join(' · ')||'특수 조건 없음',10,clamp(total,2),
    signals.length?'조건별 강도의 합은 '+signed(total)+'입니다. 겹쳐도 강도는 ±2까지만 반영합니다.':'이 궁에 해당하는 추가 가감이 없습니다.')
  const caps=[]
  if(b.badHour)caps.push(['오불우시',39])
  if(c.penalty&&c.grave||c.penalty&&r===3)caps.push(['격형과 '+(r===3?'문박':'입묘')+' 중첩',39])
  if(c.empty||c.penalty||c.grave||r===3)caps.push([['공망','격형','입묘','문박'].filter((_,i)=>[c.empty,c.penalty,c.grave,r===3][i]).join('·'),59])
  const cap=Math.min(100,...caps.map(x=>x[1]))
  const base=50+factors.reduce((s,p)=>s+p.v,0),raw=base+(personalRow?.v??0)
  const limit=n=>Math.max(0,Math.min(cap,Math.round(n)))
  return {c,g,factors,signals,personalRow,caps,cap,base,raw,normal:limit(base),value:limit(raw),flow}
}
export function ranked(b,g,year=null){
  const person=personal(b,year)
  return b.cells.map(c=>evaluate(b,c,g,person)).sort((a,z)=>z.value-a.value||ring.indexOf(a.c.n)-ring.indexOf(z.c.n))
}
export const choose=(list,dir)=>dir?list.find(x=>x.c.n===dir):list[0]
