import {DAY,mod,parts,terms,dayIndex,season,yearIndex,monthIndex} from '../calendar.js'
import {be,se,branches as B,stems as S,bk,sk,han} from '../rules.js'

export const BR=B,ST=S
export const br=i=>bk[i]+'('+B[i]+')'
export const st=i=>sk[i]+'('+S[i]+')'
export const seq=Array.from({length:12},(_,i)=>i)
export const at=n=>mod(n,12)
export const home=[2,4,5,7,5,7,8,10,11,1]
export const punishment=[3,10,5,0,4,8,6,1,2,9,7,11]
const partner=x=>at(1-x)
export const officer='신후 대길 공조 태충 천강 태을 승광 소길 전송 종괴 하괴 등명'.split(' ')
export const rel=(u,v)=>mod(v-u,5) // same, I nourish, I control, controls me, nourishes me
export const kin=['형제','자손','처재','관귀','부모']
export const relName=['같은 기운','내가 생함','내가 극함','나를 극함','나를 생함']
const controls=(a,b)=>rel(a,b)===2
const nobles=[[1,0,11,11,1,0,1,6,5,5],[7,8,9,9,7,8,7,2,3,3]]
export const links=(a,b)=>{
  const out=[]
  if(partner(a)===b)out.push('육합')
  if(at(a-b)===6)out.push('충')
  if(punishment[a]===b||punishment[b]===a)out.push(a===b?'자형':'형')
  if(at(a+b)===7)out.push('해')
  if([[0,9],[1,4],[2,11],[3,6],[5,8],[7,10]].some(pair=>a!==b&&pair.includes(a)&&pair.includes(b)))out.push('파')
  return out
}
const patternMeaning={
 '중심':'아래에서 위로 작용하는 힘이 먼저입니다. 내 쪽에서 제기한 문제를 다시 살펴봅니다.',
 '원수':'위에서 아래로 오는 영향이 뚜렷합니다. 결정을 내리는 쪽의 조건을 먼저 봅니다.',
 '지일':'여러 단서 중 일간과 음양이 같은 하나를 골랐습니다. 서로 다른 요구를 구분할 때입니다.',
 '섭해':'여러 단서의 마찰 깊이를 비교합니다. 일이 한 번에 풀리기보다 여러 조건을 거칠 수 있다는 상징입니다.',
 '호시':'멀리서 일간을 누르는 모습입니다. 직접 보지 못한 외부 변수를 살펴봅니다.',
 '탄사':'일간이 멀리 있는 대상을 겨냥합니다. 원하는 일까지 거리가 있는 모습입니다.',
 '묘성':'뚜렷한 충돌이 없어 닭을 나타내는 유(酉)를 단서로 삼습니다. 드러나지 않은 조건에 주목합니다.',
 '별책':'네 자리 중 하나가 겹쳐서 다른 연결을 빌립니다. 다른 방법이나 중간 연결자를 생각해 봅니다.',
 '팔전':'같은 자리가 거듭 나옵니다. 서로의 책임이나 경계가 겹치지 않는지 살펴봅니다.',
 '복음':'두 판이 제자리에서 포개집니다. 움직이지 않거나 그대로 남는다는 뜻이 있어 질문에 따라 유불리가 갈립니다.',
 '반음':'두 판이 정반대 위치에 놓입니다. 방향이 바뀌거나 되돌아가는 상황에 주목합니다.'
}
// 涉害: advance along the earth plate towards the candidate's own seat,
// counting interfering branches and lodged stems; the starting clash is shared.
function depth(l,down){
  let score=0
  const hit=e=>down?controls(e,be(l.up)):controls(be(l.up),e)
  for(let k=l.seat;k!==l.up;k=at(k+1)){
    if(hit(be(k)))score++
    home.forEach((h,s)=>{if(h===k&&hit(se(s)))score++})
  }
  // Exclude the initiating 克 (the actual lower stem in lesson one, or
  // the branch in lessons two to four), not the other occupants of its seat.
  return score-Number(l.r===(down?2:3))
}
function transmissions(d,shift,lessons,H){
  const s=d%10,b=d%12,yang=d%2===0,A=lessons[0].up,C=lessons[2].up
  const unique=rows=>rows.filter((l,i)=>rows.findIndex(a=>a.up===l.up)===i)
  const down=unique(lessons.filter(l=>l.r===2)),up=unique(lessons.filter(l=>l.r===3))
  const rows=down.length?down:up
  const why=[]
  const finish=(method,name,chain,explain)=>{
    why.push(explain)
    return {method,name,chain,why,meaning:patternMeaning[method]??patternMeaning[name]}
  }
  const flow=x=>[x,H(x),H(H(x))]
  function choose(matches,remote=false){
    const like=matches.filter(l=>l.up%2===s%2)
    const considered=like.length?like:matches
    if(matches.length>1)why.push(`후보 ${matches.map(l=>B[l.up]).join('·')} 중 일간과 음양이 같은 자리${like.length?'를 우선합니다. 해당 후보는 '+like.map(l=>br(l.up)).join('·')+'입니다.':'가 없어 모두 비교합니다.'}`)
    if(considered.length===1)return {x:considered[0].up,method:matches.length===1?'적극':'비용',name:matches.length===1?(down.length?'중심':'원수'):'지일'}
    const weighted=considered.map(l=>({...l,n:depth(l,remote?controls(se(s),be(l.up)):!!down.length)}))
    let pick=weighted.filter(l=>l.n===Math.max(...weighted.map(o=>o.n)))
    why.push('처음 충돌한 한 번은 빼고 본래 자리로 돌아가며 지지와 기궁 천간의 극을 센 값은 '+weighted.map(l=>B[l.up]+' '+l.n+'회').join(', ')+'입니다.')
    if(pick.length>1){
      const rank=l=>(l.seat+1)%3 // 孟, 仲, 季
      pick=pick.filter(l=>rank(l)===Math.min(...pick.map(rank)))
      why.push('동률은 지반의 맹·중·계 순으로, 그래도 같으면 양일은 일간 쪽, 음일은 일지 쪽을 우선합니다.')
    }
    const chosen=pick.find(l=>yang?l.index<2:l.index>=2)??pick[0]
    return {x:chosen.up,method:'섭해',name:'섭해'}
  }
  if(rows.length)why.push((down.length?'아래가 위를 극하는 과를 우선합니다.':'아래가 위를 극하는 과가 없어 위가 아래를 극하는 과를 봅니다.')+' 후보는 '+rows.map(l=>(l.index+1)+'과 '+br(l.up)).join(', ')+'입니다.')
  if(shift===0){
    const first=rows.length?rows[0].up:yang?A:C
    let mid=punishment[first]
    if(mid===first)mid=first===A?C:A
    let last=punishment[mid]
    if(last===mid||last===first)last=at(mid+6)
    return finish('복음',rows.length?'불우':yang?'자임':'자신',[first,mid,last],
      '지반과 천반이 일치합니다. 극이 없으면 양일은 간상신, 음일은 지상신으로 시작합니다. 다음은 형을 따르되 자형이면 반대쪽 상신을 보고, 마지막 자형이나 되풀이에는 충을 씁니다.')
  }
  if(rows.length){
    const {x,method,name}=choose(rows)
    return finish(shift===6?'반음':method,name,flow(x),`초전은 ${br(x)}입니다. 그 지지 위의 천반을 두 번 차례로 읽습니다.`)
  }
  why.push('네 과 안에는 위아래가 서로 극하는 자리가 없습니다.')
  if(shift===6)return finish('반음','정란사',[b===1?11:5,C,A],'두 판이 정반대입니다. 직접 극이 없어 일지의 역마로 시작하고 지상신과 간상신을 잇습니다.')
  if(home[s]===b)return finish('팔전','팔전',[yang?at(A+2):at(lessons[3].up-2),A,A],
    '일간의 집과 일지가 같습니다. 양일은 첫 과에서 순행, 음일은 넷째 과에서 역행하여 자신을 포함한 세 번째 지지를 고릅니다. 중전과 말전은 간상신입니다.')
  const rest=unique(lessons.slice(1)),against=rest.filter(l=>controls(be(l.up),se(s)))
  const remote=against.length?against:rest.filter(l=>controls(se(s),be(l.up)))
  if(remote.length){
    const {x}=choose(remote,true)
    return finish('요극',against.length?'호시':'탄사',flow(x),`일간과 다른 과의 윗글자를 비교합니다. ${against.length?'일간을 극하는':'일간이 극하는'} 지지는 ${br(x)}입니다. 그 위의 천반을 두 번 잇습니다.`)
  }
  if(unique(lessons).length<4)return finish('별책','별책',[yang?H(home[(s+5)%10]):at(b+4),A,A],
    '직접 극과 요극이 없고 세 자리만 다릅니다. 양일은 일간과 합하는 간의 기궁 위, 음일은 일지의 다음 삼합 지지를 취합니다. 중전과 말전은 간상신입니다.')
  return finish('묘성','묘성',yang?[H(9),C,A]:[at(9-shift),A,C],
    '네 자리가 다르고 극과 요극이 없습니다. 양일은 지반 酉 위에서, 음일은 천반 酉 아래에서 시작합니다. 양일은 지상신부터, 음일은 간상신부터 잇습니다.')
}
export function board(day,monthGeneral,hour,monthBranch=2){
  const s=day%10,b=day%12,shift=at(monthGeneral-hour),H=x=>at(x+shift)
  const lessons=[home[s],H(home[s]),b,H(b)].map((seat,index)=>{
    const up=H(seat),low=index?B[seat]:S[s]
    return {seat,low,up,index,r:rel(index?be(seat):se(s),be(up))}
  })
  const result=transmissions(day,shift,lessons,H)
  const night=hour<3||hour>=9, noble=nobles[+night][s], seat=at(noble-shift)
  const direction=seat>=5&&seat<=10?-1:1
  const head=at(b-s),empty=[at(head+10),at(head+11)]
  const earth=seq.map(k=>{
    const up=H(k),offset=at(up-head)
    return {seat:k,up,spirit:at((k-seat)*direction),void:offset>=10,stem:offset<10?offset:null,
      relation:rel(se(s),be(up)),strength:['왕','상','사','수','휴'][rel(be(monthBranch),be(up))]}
  })
  const above=x=>earth[at(x-shift)]
  const stages=result.chain.map(above)
  const aspects=[[0,1],[1,2],[0,2]].map(([a,b])=>({a,b,links:links(stages[a].up,stages[b].up)}))
  const trio=new Set(result.chain).size===3&&result.chain.every(v=>v%4===result.chain[0]%4)
  const steps=result.chain.map((x,i)=>i?at(x-result.chain[i-1]):null)
  const forms=[trio?'삼합':null,steps[1]===1&&steps[2]===1?'진여':null,steps[1]===11&&steps[2]===11?'퇴여':null,
    stages.every(l=>l.void)?'삼전 공망':null,stages.every(l=>l.up===stages[0].up)?'독족':null].filter(Boolean)
  return {day,monthGeneral,hour,monthBranch,shift,s,b,lessons,night,noble,seat,direction,earth,empty,head,stages,aspects,forms,...result}
}
export function cast(t){
  if(!Number.isFinite(t)||t<Date.UTC(1901,0,1)||t>=Date.UTC(2101,0,1))throw Error('점친 날은 1901년부터 2100년까지 선택해 주세요.')
  const {year,hour}=parts(t)
  const pivot=[...terms(year-1),...terms(year)].filter((a,i)=>i%2&&a.t<=t).at(-1)
  const monthGeneral=at(1-parts(pivot.t).month)
  const seasonAt=season(t),m=monthIndex(seasonAt.year,seasonAt.month),y=yearIndex(seasonAt.year)
  const d=dayIndex(t),h=Math.floor((hour+1)/2)%12
  return {...board(d,monthGeneral,h,m%12),t,pivot,pillars:[y,m,d,(d%5)*12+h].map(han)}
}
// One direction-independent, day-scale illustration of 值, 沖 and 填空.
export function timing(c){
  const zero=Math.floor(c.t/DAY)*DAY, dates=[]
  c.stages.forEach((l,i)=>{
    const match=l.void?l.up:c.method==='복음'?at(l.up+6):l.up
    const wait=at(match-c.b)||12
    dates.push({i,t:zero+wait*DAY,match,wait,rule:l.void?'전실':c.method==='복음'?'충':'같은 지지가 오는 날'})
  })
  return dates.sort((a,b)=>a.t-b.t)
}
