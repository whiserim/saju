import {natal,age} from '../calendar.js'
import {recordLabel} from '../chart.js'
import {series} from '../luck-score.js'
import {board,hourLabel} from '../ziwei/engine.js'
import {analyzeDecades,birthWeight,cycleWeight} from '../ziwei/decades.js'
import {atYear} from './engine.js'
import {yearly,graph,bounds} from './timeline.js'

export function compare(c,assumed){
  let decades=[],note=''
  try{
    const b=board(c,assumed)
    if(b)decades=analyzeDecades(b)
    else note='출생 시각이 없어 자미두수는 비워 두었습니다. 아래에서 가정할 시각을 고를 수 있어요.'
  }catch{note='이 명식은 자미두수의 음력 또는 대한 경계를 확인할 수 없어 비워 두었습니다.'}
  const cache=new Map()
  return {c,note,point(y){
    if(cache.has(y))return cache.get(y)
    const t=atYear(y),era=yearly(y).metrics.overall
    const phase=decades.find(d=>t>=d.period.start&&t<d.period.end)
    const valid=t>=c.instant&&t<c.decades.at(-1).end
    const saju=valid?series(c,t,'y',0).selected:null
    const v={era,year:y,age:age(c.birth,t),zi:phase?.overall.value,phase,saju,luck:saju?.score}
    cache.set(y,v)
    return v
  }}
}
function interpret({era,luck,zi}){
  if(luck==null)return '선택한 해의 7월 1일이 개인 운세의 범위를 벗어납니다. 출생 이후의 해를 골라 보세요.'
  const shared=era>=60?'양쪽이 움직일 여지가 비교적 큰 해예요.':era<40?'시대의 판에는 움직임을 제약하는 표시가 많아요.':'시대의 판은 한쪽으로 크게 기울지 않은 종합 구간입니다. 주객의 차이도 살펴보세요.'
  const person=luck>=60?'그해 나의 활동에는 도움이 되는 신호가 많아요.':luck<40?'나의 활동에 부담이 될 단서를 먼저 살펴보세요.':'개인의 세운은 중간 구간에 있어요.'
  const lesson=zi==null?'대한 값이 없는 구간은 선을 잇지 않았어요.':
    zi>=60&&luck<40?'긴 흐름이 좋아도 한 해쯤 숨을 고를 수 있다는 차이가 보여요.':
    zi<40&&luck>=60?'긴 흐름에 제약이 있어도 올해는 작은 시도를 떠올려 볼 만해요.':
    '자미두수의 선이 한동안 평평한 건 여러 해에 걸쳐 같은 대한을 읽기 때문이에요.'
  return shared+' '+person+' '+lesson
}
export function personal(state,current,example,library,year){
  const {record,assumed}=state
  const raw=record<0?current.a:library[record]
  if(state.identity!==raw||state.lastHour!==assumed){
    state.data=compare(record<0?current:natal(raw),assumed)
    state.lastHour=assumed
    state.identity=raw
  }
  const {c,note,point}=state.data,[first,last]=bounds(year,21)
  const points=Array.from({length:21},(_,i)=>point(first+i))
  const p=point(year),q=p.phase?.overall
  const fields=[['시대 · 태을 연계','var(--tyBlue)','era'],['나 · 사주 세운 전반','var(--tyAmber)','luck'],['나 · 자미두수 대한','var(--tyRose)','zi']]
  if(state.library!==library){
    state.library=library
    state.options=library.map(a=>recordLabel(natal(a)))
  }
  return `<div class="tyRow"><h2>시대와 나의 흐름</h2><button data-ty="closeCompare">명식 닫기</button></div>
    <select data-tfield="record" aria-label="비교할 명식"><option value="-1">${example?'예시':'현재'} · ${recordLabel(current)}</option>
    ${state.options.map((label,i)=>`<option value="${i}" ${record===i?'selected':''}>보관함 ${i+1} · ${label}</option>`).join('')}</select>
    ${note?'<p>'+note+'</p>':''}
    ${c.a.unknown?`<p>사주는 시주를 빼고 대운 시작을 정오로 추정합니다. 자미두수에만 적용할 가정입니다.</p>
    <label>태어난 시각 가정 <select data-tfield="assumed"><option value="-1">미상</option>${Array.from({length:12},(_,i)=>`<option value="${i}" ${assumed===i?'selected':''}>${hourLabel(i)}</option>`).join('')}</select></label>`:''}
    <div class="tyRow"><h3>${year}년 7월 1일 · ${atYear(year)<c.instant?'출생 전':'만 '+p.age+'세'}</h3>
    <div class="tyChips"><button data-ty="year" data-val="${c.solar.year+10}">어린 시절</button><button data-ty="now">현재</button></div></div>
    <div class="tyLegend">${fields.map(([name,color,key])=>`<b style="color:${color}">● ${name} ${p[key]==null?'자료 없음':p[key]+'점'}</b>`).join('')}</div>
    ${graph(first,last,year,fields.map(([name,color,key])=>[name,color,points.map(row=>row[key])]),[],'personal')}
    <p>${interpret(p)}</p><details><summary>세 선이 서로 다른 이유와 점수 근거</summary>
      <p>태을은 누구나 같은 연계를 사용합니다. ${year}년의 주·객을 평균한 ${p.era}점입니다. <button data-ty="yearBoard" data-val="${year}">이 해의 계산 보기</button></p>
      ${p.saju?`<p>사주는 7월 1일 정오가 속한 ${p.saju.title}의 종합운입니다. 대운이 시작되면 대운 30%, 세운 70%를 적용하고 그전에는 세운만 씁니다. 각 구간 점수 ${p.saju.pieces.map(v=>v.value.toFixed(2)).join(' · ')}를 구간 길이로 가중 평균하면 ${p.luck}점입니다.</p>`:''}
      ${q?`<p>자미두수 ${p.phase.number}대한(${p.phase.period.first}~${p.phase.period.last}년)의 명궁을 봅니다. 본명 ${q.basis.value} × ${birthWeight}% + 대한 ${q.phase.value} × ${cycleWeight}% → ${p.zi}점입니다.</p>`:'<p>자미두수는 첫 대한 이전이나 마지막 대한 이후에도 공란으로 남겨요.</p>'}
      <p>세 가지는 서로 다른 질문을 다루므로 평균이나 공통 등급을 매기지 않습니다. 각각의 전체 해설은 만세력과 자미두수 탭에서 볼 수 있습니다.</p>
    </details>`
}
