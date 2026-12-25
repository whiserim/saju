import {koName,neighbours,palaceName,transforms} from './engine.js'
import {betweenFlanks,pairs,palaceLabel,patternsFor,starLabel} from './patterns.js'

export const grades=[
  [90,'대길','大吉','gold'],[75,'길','吉','jade'],[60,'소길','小吉','aqua'],
  [40,'평','平','slate'],[25,'소흉','小凶','amber'],[10,'흉','凶','rose'],[0,'대흉','大凶','plum']
]
export const gradeFor=value=>grades.find(([min])=>value>=min)
export const signed=n=>n>0?'+'+n:String(n)
const sum=list=>list.reduce((a,b)=>a+b,0)
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
const round=n=>Math.sign(n)*Math.round(Math.abs(n))||0
const glow={廟:10,旺:7,得:4,利:2,平:0,不:-5,陷:-10}
const hua=[10,6,6,-12]
const huaReason=['자원과 기회를 더하는 작용','결정권과 추진력을 더하는 작용','평판과 조력을 더하는 작용','막힘과 집중 부담을 키우는 작용']
const influence={
  左輔:'협력과 실무 지원',右弼:'주변의 보완과 조율',文昌:'분석과 문서화',文曲:'표현과 소통',天魁:'기회를 열어 주는 조력',天鉞:'문제 해결을 돕는 조력',
  擎羊:'직접적인 마찰',陀羅:'지체와 반복',火星:'돌발적인 충돌',鈴星:'쌓이는 긴장',地空:'기반의 불안정',地劫:'자원의 소모'
}
// Only explicit affinities are weighted. No blanket penalty for an unlisted pairing.
const roles={
  兄弟:{天機:[6,'형제와 협력']},官祿:{紫微:[6,'조직 통솔'],太陽:[6,'사회 활동과 직책']},
  財帛:{武曲:[6,'재물 관리'],天府:[6,'재물 보전']},田宅:{太陰:[6,'주거와 자산'],天府:[4,'자산 보전']},
  福德:{天同:[6,'휴식과 향유']},父母:{天梁:[6,'윗사람의 보호']}
}
const extra={祿存:[4,'자원 보전'],天馬:[0,'이동성만 표시'],天德:[2,'완충'],月德:[2,'완충'],天哭:[-2,'심리적 부담'],天虛:[-2,'소모'],破碎:[-2,'분산']}
const roleList=Object.entries(roles).map(([p,stars])=>palaceName(p)+' '+Object.entries(stars).map(([s,[v]])=>koName(s)+signed(v)).join('·')).join(', ')
const extraList=Object.entries(extra).filter(([,v])=>v).map(([n,[v]])=>koName(n)+' '+signed(v)).join(', ')
const definitions=[
  ['fit','주성과 궁의 적합성',10,roleList+'. 이외에는 0점입니다. 재백궁 무곡·파군 동궁은 무곡 가점 대신 변동 부담으로 4점을 뺍니다.'],
  ['glow','주성 밝기',10,'묘 +10, 왕 +7, 득 +4, 리 +2, 평 0, 불 -5, 함 -10. 두 주성은 평균을 씁니다. 공궁은 대궁 주성 평균의 절반만 빌립니다.'],
  ['good','육길성',10,'좌보·우필·문창·문곡·천괴·천월은 한 별마다 +5점입니다.'],
  ['bad','육살성',10,'경양·타라·화성·영성·지공·지겁은 한 별마다 -5점입니다.'],
  ['hua','생년사화',15,'출생 연간으로 정해진 화록 +10, 화권 +6, 화과 +6, 화기 -12를 본궁에서 적용합니다.'],
  ['four','삼방사정',15,'본궁은 위 항목에서 계산합니다. 대궁과 삼합 두 궁에서 각각 주성 밝기 평균, 육길·육살성, 생년사화의 기본 배점을 40%씩 반영합니다. 공궁의 대궁 밝기는 두 번 더하지 않습니다.'],
  ['side','협궁',5,'양쪽에 좌보·우필, 문창·문곡, 천괴·천월, 태양·태음, 자미·천부가 짝을 이루면 각 +4점, 경양·타라, 화성·영성, 지공·지겁은 각 -4점입니다.'],
  ['patterns','격국과 파격',20,'성립한 조합의 배점입니다. 파격과 중복은 0점이며, 대체한 개별 점수는 원래 항목에 0점으로 남깁니다.'],
  ['extra','기타 성요',5,extraList+'. 목록에 없는 별은 가감하지 않습니다.']
]
function finish(group){
  const values=group.lines.map(row=>row.value)
  const raw=sum(values),total=clamp(raw,-group.limit,group.limit)
  // Cap only the excess on the stronger side. Keep opposing evidence visible.
  const plus=sum(values.filter(x=>x>0))-Math.max(0,raw-total)
  return {...group,raw,total,plus,minus:plus-total}
}
export function scorePalace(b,i){
  const {palaces,natal}=b,p=palaces[i]
  const rel=neighbours(i),other=palaces[rel.opposite]
  const {rules,replaced}=patternsFor(b,i)
  const sections=Object.fromEntries(definitions.map(([id,title,limit,guide])=>[id,{id,title,limit,guide,lines:[]}]))
  function add(group,label,value,why,key){
    const blocked=replaced.get(key)
    sections[group].lines.push({label,excluded:blocked,value:blocked?0:value,why:blocked?
      why+' · 기본 '+signed(value)+'점은 '+blocked+'에서 대신 반영합니다.':why})
  }
  const empty=!p.majorStars.length
  if(empty)add('fit','공궁',0,'본궁 주성이 없어 적합성은 중립으로 둡니다.')
  const shift=p.name==='財帛'&&['武曲','破軍'].every(n=>p.majorStars.some(s=>s.name===n))
  if(shift)add('fit','무곡·파군 동궁',-4,'재물 보전과 변동이 겹쳐 무곡의 기본 적합성 가점을 대체합니다.')
  else for(const s of p.majorStars){
    const match=roles[p.name]?.[s.name]
    add('fit',starLabel(s),match?.[0]??0,match?match[1]+'의 성격이 '+palaceName(p.name)+'의 주제와 맞습니다.':'이 궁에서는 별도의 적합성 가감이 없습니다.')
  }
  function brightness(q,place,ratio,skip=false){
    const values=q.majorStars.map(s=>glow[s.brightness]??0)
    const terms=q.majorStars.map((s,j)=>koName(s.name)+' '+(koName(s.brightness)||'등급 미상')+' '+signed(values[j]))
    const avg=values.length?sum(values)/values.length:0
    const name=terms.length?terms.join(' · '):'공궁'
    const desc=skip?'공궁의 주성 밝기에 이미 반영했습니다.':!values.length?'이웃한 공궁에서는 주성을 빌리지 않습니다.':
      (values.length>1?'평균 ':'밝기 ')+signed(avg)+(ratio===1?'':' × '+ratio*100+'%')+(ratio===.5?' · 공궁 차용':'')
    add(ratio===.4?'four':'glow',place+' · '+name,skip?0:round(avg*ratio),desc)
  }
  brightness(empty?other:p,empty?'대궁 '+palaceLabel(other):'본궁',empty ? 0.5 : 1)
  function influences(q,place,far){
    const factor=far ? 0.4 : 1
    for(const s of q.minorStars){
      if(s.type!=='soft'&&s.type!=='tough')continue
      const good=s.type==='soft',v=good?5:-5
      const why=(good?'육길성 · ':'육살성 · ')+influence[s.name]
      add(far?'four':good?'good':'bad',place+starLabel(s),v*factor,why+(far?' · '+signed(v)+' × 40%':''),'star:'+s.name)
    }
    for(const s of [...q.majorStars,...q.minorStars]){
      const k=natal.mutagen.indexOf(s.name)
      if(k<0)continue
      add(far?'four':'hua',place+koName(s.name)+' '+transforms[k],round(hua[k]*factor),
        natal.heavenlyStem+'년 · '+huaReason[k]+(far?' · '+signed(hua[k])+' × 40%':''),'hua:'+k)
    }
  }
  influences(p,'',false)
  for(const j of [rel.opposite,...rel.trines]){
    const q=palaces[j],place=(j===rel.opposite?'대궁 ':'삼합 ')+palaceLabel(q)
    brightness(q,place,.4,empty&&j===rel.opposite)
    influences(q,place+' · ',true)
  }
  for(const [l,r,v] of pairs){
    if(!betweenFlanks(palaces,rel.flanks,l,r))continue
    const pos=rel.flanks.map(j=>palaceLabel(palaces[j])+' '+koName(b.stars.find(x=>x.index===j&&[l,r].includes(x.star.name)).star.name))
    add('side',koName(l)+'·'+koName(r)+' 협궁',v,pos.join(' / '),'side:'+l)
  }
  for(const rule of rules.filter(r=>r.met)){
    add('patterns',rule.name+' · '+rule.state,rule.points,rule.reason||rule.note||rule.rule)
  }
  for(const s of [...p.minorStars,...p.adjectiveStars]){
    const info=extra[s.name]
    if(info)add('extra',starLabel(s),info[0],info[1],'star:'+s.name)
  }
  const groups=Object.values(sections).map(finish)
  const plus=sum(groups.map(g=>g.plus)),minus=sum(groups.map(g=>g.minus))
  const raw=50+plus-minus,value=clamp(raw,0,100)
  return {index:i,value,raw,plus,minus,mixed:Math.min(plus,minus)>=15,grade:gradeFor(value),groups,rules,rel}
}
export const scoreChart=b=>b.palaces.map((_,i)=>scorePalace(b,i))
