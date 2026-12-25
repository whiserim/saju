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
const strength={廟:7,旺:6,得:5,利:4,平:3,不:2,陷:1}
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
  ['glow','묘왕과 길살의 조합',3,'본궁 주성이 모두 묘·왕이고 길성 또는 길화가 있으며 살성·화기가 없을 때 +3점입니다. 모두 불·함이고 살성 또는 화기가 있으며 길성·길화가 없으면 -3점입니다. 공궁은 대궁의 별을 강도에만 참조합니다.'],
  ['good','육길성',10,'좌보·우필·문창·문곡·천괴·천월은 한 별마다 +5점입니다.'],
  ['bad','육살성',10,'경양·타라·화성·영성·지공·지겁은 한 별마다 -5점입니다.'],
  ['hua','생년사화',15,'출생 연간으로 정해진 화록 +10, 화권 +6, 화과 +6, 화기 -12를 본궁에서 적용합니다.'],
  ['four','삼방사정',15,'본궁 이외의 삼합 두 궁과 대궁은 길성·살성·사화의 40%를 반영합니다. 대궁 화기는 충으로 보고 60%만 한 번 반영합니다. 다른 궁 주성의 밝기는 가산하지 않습니다.'],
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
  const scope=b.scope??'대한'
  const groupsDef=b.flow?[...definitions,
    ['moving',scope+' 유동성',12,scope+'의 천괴·천월·문창·문곡·녹존은 각 +3점, 경양·타라는 각 -4점입니다. 삼합과 대궁은 40%를 반영합니다. 천마는 변동성에만 반영합니다.'],
    ['overlap','생년·'+scope+' 사화 중첩',10,'같은 궁에서 같은 길화가 겹치면 +3점, 화기가 겹치면 -6점입니다. 삼합·대궁은 40%, 대궁의 중첩 화기는 충으로 60%입니다. 서로 다른 사화는 중첩 가감 없이 병기합니다.']
  ]:definitions
  const sections=Object.fromEntries(groupsDef.map(([id,title,limit,guide])=>[id,{
    id,title:b.flow?title.replace('생년사화',scope+'사화'):title,limit,guide:b.flow?guide.replace('출생 연간',scope+'의 천간'):guide,lines:[]}]))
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
  const luster=(empty?other:p).majorStars
  const intensity=luster.length?sum(luster.map(s=>strength[s.brightness]??0))/luster.length:null
  const glowLabel=luster.map(s=>koName(s.name)+' '+(koName(s.brightness)||'미상')).join(' · ')||'등급 없음'
  const support=[],pressure=[]
  for(const s of [...p.minorStars,...(b.flow?.stars[i]??[])]){
    if(s.type==='soft')support.push(koName(s.name))
    if(s.type==='tough')pressure.push(koName(s.name))
  }
  for(const s of [...p.majorStars,...p.minorStars]){
    const k=natal.mutagen.indexOf(s.name)
    if(k>=0)(k===3?pressure:support).push(koName(s.name)+' '+transforms[k])
  }
  const harmony=empty?0:luster.every(s=>strength[s.brightness]>=6)&&support.length&&!pressure.length?3:
    luster.every(s=>strength[s.brightness]<=2)&&pressure.length&&!support.length?-3:0
  add('glow',(empty?'공궁 · 대궁 참조 ':'본궁 · ')+glowLabel,harmony,empty?'공궁이므로 밝기 가감 없음':
    '길성·길화 '+(support.join(', ')||'없음')+' / 살성·화기 '+(pressure.join(', ')||'없음')+(harmony?'':' · 단독 밝기 가감 없음'))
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
      const clash=far&&q===other&&k===3,weight=clash ? 0.6 : factor
      add(far?'four':'hua',place+koName(s.name)+' '+transforms[k]+(clash?' 충':''),round(hua[k]*weight),
        (b.flow?scope+' 천간 ':'생년간 ')+natal.heavenlyStem+' · '+huaReason[k]+(far?' · '+signed(hua[k])+' × '+weight*100+'%':''),'hua:'+k)
    }
  }
  influences(p,'',false)
  for(const j of [rel.opposite,...rel.trines]){
    const q=palaces[j],place=(j===rel.opposite?'대궁 ':'삼합 ')+palaceLabel(q)
    influences(q,place+' · ',true)
  }
  if(b.flow)flowEffects(b,i,rel,add)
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
  return {index:i,value,raw,plus,minus,mixed:Math.min(plus,minus)>=15,grade:gradeFor(value),groups,rules,rel,
    intensity,glowLabel,borrowed:empty,volatility:variation(b,i,rel)}
}
export const scoreChart=b=>b.palaces.map((_,i)=>scorePalace(b,i))

export function transformsAt(b,layer){
  return layer.mutagen.map((name,k)=>({
    name,k,index:b.stars.find(x=>x.star.name===name).index,label:koName(name)+' '+transforms[k]
  }))
}
function flowEffects(b,i,rel,add){
  for(const j of [i,...rel.trines,rel.opposite]){
    const scope=b.scope??'대한'
    const near=j===i,far=j===rel.opposite
    const location=(near?'본궁 ':far?'대궁 ':'삼합 ')+palaceLabel(b.palaces[j])
    for(const s of b.flow.stars[j]){
      const v={soft:3,tough:-4,lucun:3,tianma:0}[s.type]
      if(v==null)continue
      add('moving',location+' · '+koName(s.name),round(v*(near?1:0.4)),
        !v?'이동 신호만 표시':scope+(v>0?'의 조력':'의 부담')+' · '+signed(v)+(near?'':' × 40%'))
    }
    for(const a of b.birthHua.filter(s=>s.index===j)){
      for(const d of b.periodHua.filter(s=>s.index===j)){
        const same=a.k===d.k,double=same&&d.k===3
        const points=!same?0:double?-6:3
        const weight=near?1:far&&double?0.6:0.4
        const name=double?(far?'중첩 화기 충':'화기 중첩'):same?transforms[d.k]+' 중첩':'다른 사화 동궁'
        add('overlap',location+' · '+name,round(points*weight),'생년 '+a.label+' / '+scope+' '+d.label+
          (same?' · '+signed(points)+(near?'':' × '+weight*100+'%'):' · 별도 가감 없음'))
      }
    }
  }
}

// Count distinct sources of change, independently of favorable/unfavorable points.
function variation(b,i,rel){
  const signals=[],tri=[i,...rel.trines],positions=[...tri,rel.opposite]
  const stars=positions.flatMap(j=>{
    const q=b.palaces[j]
    return [...q.majorStars,...q.minorStars,...(b.flow?.stars[j]??[])].map(s=>({j,s,where:palaceLabel(q)+' '+koName(s.name)}))
  })
  function signal(label,found){
    if(found.length)signals.push({label,why:found.join(' · ')})
  }
  const changes=stars.filter(({j,s})=>tri.includes(j)&&['七殺','破軍','貪狼'].includes(s.name))
  if(changes.length===3)signal('살파랑 삼합',changes.map(x=>x.where))
  for(const [label,names] of [['화성·영성',['火星','鈴星']],['지공·지겁',['地空','地劫']],['천마',['天馬','運馬']]]){
    signal(label,stars.filter(x=>names.includes(x.s.name)).map(x=>x.where))
  }
  const axis=stars.filter(x=>[i,rel.opposite].includes(x.j)&&[b.natal.mutagen[3],b.origin?.mutagen[3]].includes(x.s.name))
  signal('본궁·대궁 화기',axis.map(x=>x.where))
  const count=signals.length
  return {signals,count,label:count>=4?'높음':count>=2?'보통':'낮음'}
}
