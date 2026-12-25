import {DAY,dateStr} from '../calendar.js'
import {koName,palaceName,levels,transforms,hourLabel} from './engine.js'
import {nameAt,pos,majors} from './plate.js'
import {sources} from './patterns.js'
import {meaning} from './score-view.js'
import {birthWeight,cycleWeight} from './decades.js'
import {palaces,major,minor,misc,hua,brightness,lookup} from './lexicon.js'

const interests=[
  ['나의 성향',['命宮','身宮','福德'],'타고난 태도, 행동으로 드러나는 관심, 쉴 때의 모습을 비교해 보세요.'],
  ['재물과 자산',['財帛','田宅','福德'],'돈이 오가는 방식과 오래 보유하는 자원, 만족을 느끼는 지점을 나눠 살펴요.'],
  ['직업과 사업',['官祿','財帛','遷移'],'어떤 역할을 맡고, 무엇을 대가로 얻고, 바깥에서 어떤 기회를 찾는지 함께 봐요.'],
  ['연애와 결혼',['夫妻','福德','命宮'],'관계에서 바라는 것과 내가 편안해지는 방식이 어떻게 다른지 살펴요.'],
  ['인간관계',['僕役','兄弟','遷移'],'협업 상대, 가까운 동료, 새로운 모임에서의 관계를 구분해서 읽어요.'],
  ['가정환경',['父母','田宅','福德'],'가족의 영향과 집이라는 공간, 마음의 안정이 어떻게 이어지는지 살펴요.'],
  ['학업과 역량',['命宮','官祿','父母'],'나에게 맞는 학습 방식과 그 능력을 쓰는 자리, 배움을 돕는 사람을 연결해 봐요.']
]
const period=(a,b)=>dateStr(a)+' ~ '+dateStr(b-DAY)
export function scopeText({b,r,level}){
  const {period:p,month:m,year,t}=r
  if(!level)return ['본명반','출생 때의 배치 · 기간 제한 없음']
  if(level===1)return [p.index<0?'동한 · 첫 대한 전':'대한반 · 만 '+p.ages.join('~')+'세',period(p.start,p.end)]
  if(level===2){
    const y=b.years.find(x=>x.year===year)
    return ['유년반 · 음력 '+year+'년',period(y.start,y.end)]
  }
  if(level===3)return ['유월반 · 음력 '+(m.isLeapMonth?'윤':'')+m.month+'월'+(m.half?' '+m.half+'반':''),period(Math.max(m.start,b.min),m.end)]
  return ['유일반 · 하루',dateStr(t)]
}
export function scopeBar(v){
  const [title,when]=scopeText(v)
  return `<div class="zlScope" data-level="${v.level}"><b>${title}</b><span>${when}</span>${v.b.c.a.unknown?'<small>'+hourLabel(v.b.hour)+' 가정</small>':''}</div>`
}
export function toolbar({settings,topic,b}){
  const on=settings.beginner
  return `<div class="zlToolbar">
    <div class="zlSwitch" role="group" aria-label="명반 보기 방식">
    <button data-z="mode" data-i="1" aria-pressed="${on}">입문</button>
    <button data-z="mode" data-i="0" aria-pressed="${!on}">전문가</button></div>
    ${on&&b?'<span>궁을 누르면 별의 뜻과 해설이 바뀝니다.</span>':''}
    <button class="zlBook" data-z="define" aria-haspopup="dialog"><svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.7" d="M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15"/></svg> 용어 사전</button>
    </div>${on&&b?`<div class="zlTopics" role="group" aria-label="관심사 선택">
      ${['궁별 보기',...interests.map(([name])=>name)].map((s,j)=>`<button data-z="topic" data-i="${j-1}" aria-pressed="${topic===j-1}">${s}</button>`).join('')}
    </div>`:''}`
}
export function topicPlaces({b,r,level,topic}){
  const keys=interests[topic]?.[1]??[]
  const groups=new Map()
  for(const key of keys){
    const i=key==='身宮'?b.body:r.layers[level].palaceNames.indexOf(key)
    if(!groups.has(i))groups.set(i,[])
    groups.get(i).push(key==='身宮'?'신궁':palaceName(key))
  }
  return [...groups].map(([i,names])=>({i,title:names.join(' · ')}))
}
const locate=(b,n)=>b.stars.find(x=>x.star.name===n)?.index
const ruleNames=(rule,layer)=>rule.name==='살파랑'?['七殺','破軍','貪狼']:rule.keys.map(n=>{
  const k='祿權科忌'.indexOf(n)
  return k<0?n:layer.mutagen[k]
})
const scored=v=>v.level===0||!!v.cycle
const rules=v=>scored(v)?v.scores[v.focus].rules:[]
const trace=v=>rules(v).find(rule=>rule.name===v.pattern)
function geometry(v){
  const {b,layer,focus,rel,light,topic,settings}=v
  const rule=trace(v)
  const names=rule?ruleNames(rule,layer):light>=0?[layer.mutagen[light]]:[]
  const places=names.length?names.map(n=>locate(b,n)):topicPlaces(v).map(x=>x.i)
  const origin=light>=0?layer.index:focus
  const selected=!!(rule||light>=0||topic>=0)
  const connected=selected?places:settings.trine?[...rel.trines,rel.opposite,...rel.flanks]:[]
  const label=rule?rule.name:light>=0?transforms[light]+' · '+koName(names[0]):interests[topic]?.[0]??(settings.trine?'삼방사정과 협궁':nameAt(layer,focus))
  return {names,selected,label,origin,points:[...new Set([origin,...connected])]}
}
// Positions follow the 4 x 4 chart clockwise. Connections stay in the middle
// so that no stroke crosses a star label or blocks a touch target.
function diagram(v,g){
  const {layer,focus,rel,light,settings}=v
  const coords=[[44,199],[36,139],[36,79],[44,19],[109,19],[174,19],[239,19],[247,79],[247,139],[239,199],[174,199],[109,199]]
  const dot=i=>coords[i].join(',')
  const line=(a,b,kind,arrow=false)=>{
    const [x,y]=coords[a],[u,w]=coords[b],dist=Math.hypot(u-x,w-y)
    if(!dist)return ''
    const trim=Math.min(.46,Math.min(34/Math.abs(u-x),20/Math.abs(w-y)))
    return `<line class="${kind}" x1="${x}" y1="${y}" x2="${u-(u-x)*trim}" y2="${w-(w-y)*trim}" ${arrow?'marker-end="url(#zlTip)"':''}/>`
  }
  let lines=''
  if(g.selected){
    lines=g.points.slice(1).map(i=>light>=0?line(g.origin,i,'zlHuaLine',true):line(i,g.origin,'zlTraceLine',true)).join('')
    if(light>=0&&g.origin===focus){
      const [x,y]=coords[focus]
      lines=`<rect class="zlHuaLine" x="${x-33}" y="${y-18}" width="66" height="36" rx="12"/>`
    }
  }else if(settings.trine){
    lines=`<polygon class="zlTriangle" points="${[focus,...rel.trines].map(dot).join(' ')}"/>`+
      line(focus,rel.opposite,'zlAcross')+rel.flanks.map(i=>line(i,focus,'zlSide',true)).join('')
  }
  const nodes=coords.map(([x,y],i)=>{
    const kind=i===focus?'origin':!g.points.includes(i)?'idle':g.selected?'marked':rel.trines.includes(i)?'tri':i===rel.opposite?'opposite':'side'
    return `<g class="${kind}" transform="translate(${x},${y})"><rect x="-29" y="-14" width="58" height="28" rx="9"/><text y="5">${nameAt(layer,i)}</text></g>`
  }).join('')
  return `<div class="zCenter zlCenter">
    <strong>${g.label}</strong>
    <svg viewBox="0 0 283 218" class="zlMap" aria-hidden="true">
      <defs><marker id="zlTip" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="var(--z-copper)"/></marker></defs>
      ${lines}${nodes}
    </svg>
    ${g.selected?'<button data-z="clearTrace">강조 해제 ×</button>':'<button data-z="explain">선택한 궁 해설 ↓</button>'}
  </div>`
}
const hue=(v,name)=>{
  const k=v.layer.mutagen.indexOf(name)
  return k<0?'':`<i class="zMark" data-hua="${k}">${transforms[k][1]}</i>`
}
export function learningPlate(v){
  const {b,layer,focus,r,rel,settings,level,light}=v,g=geometry(v)
  const tile=i=>{
    const p=b.palaces[i],title=nameAt(layer,i),label=palaces[layer.palaceNames[i]][0]
    const marked=g.points.includes(i)
    const role=i===focus?'본궁':g.selected||!settings.trine?'':i===rel.opposite?'대궁':rel.trines.includes(i)?'삼합':rel.flanks.includes(i)?'협궁':''
    const decade=b.periods.find(d=>d.index===i)
    const item=s=>`<span class="${g.names.includes(s.name)?'zlTarget':''}">${koName(s.name)}${hue(v,s.name)}</span>`
    const show=s=>v.expanded||g.names.includes(s.name)||layer.mutagen.includes(s.name)
    const minorStars=[...p.minorStars.filter(show),...(settings.misc?p.adjectiveStars:[])]
    return `<button data-z="palace" data-i="${i}" class="zHouse zlTile ${g.selected?(marked?'zlHit':'zlDim'):''}" data-relation="${role}" aria-pressed="${i===focus}" aria-label="${title} · ${label} · ${majors(p)} ${role}">
      <span class="zlName">${title}${p.isBodyPalace?'<i>신</i>':''}<small>${role}</small></span>
      <span class="zlSub">${label}</span>
      <span class="zlMain">${p.majorStars.map(item).join('')||'<span class="zEmpty">공궁</span>'}</span>
      ${minorStars.length?'<span class="zlMinor">'+minorStars.map(item).join('')+'</span>':''}
      ${v.expanded?'<span class="zlSub">'+p.heavenlyStem+p.earthlyBranch+' · '+koName(p.changsheng12)+'</span>':''}
      <small class="zlAge ${decade===r.period?'zlNow':''}">대한 <span>${decade.ages.join('~')}세</span></small></button>`
  }
  return `<div class="zFrame" ${v.expanded?'tabindex="0" aria-label="확대 명반"':''}><div class="zPlate">${pos.map(tile).join('')}${diagram(v,g)}</div></div>
    <div class="zlLegend">${!g.selected&&settings.trine?'<b>△ 삼합</b><b>― 대궁</b><b>→ 협궁</b>':''}<span>대한은 각 궁이 운의 중심이 되는 기간이며, 나이는 만 나이입니다.</span></div>
    <div class="zlHua" role="group" aria-label="사화 연결">
      ${transforms.map((title,j)=>`<button data-z="transform" data-i="${j}" data-layer="${level}" aria-pressed="${j===light}">
        <span class="zMark" data-hua="${j}">${title[1]}</span><b>${title}</b><small>${hua[j][0]}</small></button>`).join('')}
    </div>
    ${light>=0?`<p class="zlLight">${level===1&&r.period.index<0?'동한':levels[level]+'반'} 명궁 → ${nameAt(layer,focus)} · ${koName(layer.mutagen[light])} ${transforms[light]}　${hua[light][1]}</p>`:''}`
}

function central(b,i){
  const p=b.palaces[i],opposite=(i+6)%12
  return p.majorStars.length?{list:p.majorStars,index:i}:{list:b.palaces[opposite].majorStars,index:opposite}
}
function theme(v,i){
  const {list,index}=central(v.b,i)
  const main=list.map(s=>koName(s.name)+'의 '+major[s.name][0]).join(' · ')
  return (index===i?'':'공궁 · '+nameAt(v.layer,index)+'에서 참고 ')+(main||'보조성을 함께 살펴요.')
}
function topicSummary(v){
  if(v.topic<0)return ''
  const [name,,caption]=interests[v.topic],places=topicPlaces(v)
  const extra=[]
  const list=places.map(({i,title})=>{
    const p=v.b.palaces[i]
    for(const s of [...p.majorStars,...p.minorStars]){
      const key=v.layer.mutagen.indexOf(s.name)
      if(key>=0)extra.push(nameAt(v.layer,i)+' '+koName(s.name)+' '+transforms[key]+' · '+hua[key][0])
    }
    return `<button data-z="palace" data-i="${i}" aria-pressed="${v.focus===i}"><b>${title}</b><span>${theme(v,i)}</span></button>`
  }).join('')
  return `<section class="zlTopicRead"><h3>${name} 함께 읽기</h3>
    <p>${caption}</p>${list}
    ${extra.length?'<p>이 주제와 연결된 사화<br>'+extra.join('<br>')+'</p>':''}
    ${places.some(x=>x.title.includes('신궁'))?'<small>신궁은 본명에서 정해진 자리로, 다른 궁과 겹치면 한 번만 표시합니다.</small>':''}</section>`
}
function highlights(v){
  const {b,layer,focus}=v
  const p=b.palaces[focus]
  const {list,index}=central(b,focus)
  const plus=[],minus=[]
  for(const rule of rules(v).filter(x=>x.points)){
    const dest=rule.points>0?plus:minus
    dest.push([rule.name,meaning[rule.name]])
  }
  for(const s of [...p.majorStars,...p.minorStars]){
    const k=layer.mutagen.indexOf(s.name)
    if(k>=0)(k<3?plus:minus).push([koName(s.name)+' '+transforms[k],hua[k][1]])
  }
  for(const s of [...p.minorStars,...(v.level?layer.stars[focus]:[])]){
    const text=minor[s.name]??minor['運流月日'.includes(s.name[0])?{魁:'天魁',鉞:'天鉞',昌:'文昌',曲:'文曲',祿:'祿存',羊:'擎羊',陀:'陀羅',馬:'天馬'}[s.name[1]]:'']
    if(!text)continue
    if(s.type==='soft'||s.type==='lucun')plus.push([koName(s.name),text])
    else if(s.type==='tough')minus.push([koName(s.name),text])
  }
  for(const s of list){
    const label=(index===focus?'':'대궁 ')+koName(s.name)
    plus.push([label,major[s.name][1]])
    minus.push([label,major[s.name][2]])
  }
  const column=(title,cls,rows)=>`<div class="${cls}"><h4>${title}</h4>${rows.slice(0,2).map(([name,why])=>`<p><b>${name}</b> ${why}</p>`).join('')||'<p>이 배치만으로는 판단을 보류해요.</p>'}</div>`
  return `<div class="zlNotes">${column('강점으로 읽는 부분','zlPlus',plus)}${column('함께 살필 부분','zlMinus',minus)}</div>`
}
function patterns(v){
  const available=rules(v),rule=trace(v)
  if(!scored(v))return `<p class="zlFine">${scopeText(v)[0]}에서는 별과 사화를 살펴요. 격국 판정은 본명반·대한반·유년반·유월반에서 볼 수 있어요.</p>`
  const name=nameAt(v.layer,v.focus)
  const matched=available.filter(x=>x.met),others=available.filter(x=>!x.met)
  const button=x=>`<button data-z="trace" data-i="${available.indexOf(x)}" aria-pressed="${rule===x}">${x.name} · ${x.state}</button>`
  const chosen=rule&&`<section class="zlProof">
    <div><h4>${rule.name} <span class="zHan">${rule.han}</span></h4><button data-z="clearTrace">닫기 ×</button></div>
    ${scopeBar(v)}
    <p>${rule.rule}</p>
    <ul>${rule.checks.map(c=>`<li class="${c.ok?'ok':'miss'}"><b>${c.ok?'충족':'미충족'}</b> ${c.text}</li>`).join('')}</ul>
    <p>${rule.met?'':'성립할 때의 해석 · '}${meaning[rule.name]}</p>
    ${rule.reason?'<p>'+rule.reason+'</p>':''}${rule.note?'<p>'+rule.note+'</p>':''}
    <p>${rule.name==='공겁협명'?'이 조합으로 평생의 재산이나 저축 능력은 알 수 없어요. ':''}성립은 별의 위치가 조건과 일치한다는 뜻이에요.</p>
    <div><a href="${sources[rule.source][1]}" target="_blank" rel="noreferrer">${sources[rule.source][0]} ↗</a>
    ${v.scoring?'<button data-z="audit">점수 반영 내역 ↓</button>':''}<button data-z="map">배치 보기 ↑</button></div>
  </section>`
  return `<section class="zlPattern">
    <h4>${name}의 격국 ${lookup('격국','뜻 보기')}</h4>
    ${matched.length?'<div class="zlRuleRow">'+matched.map(button).join('')+'</div>':'<p>이 궁에서 조건을 모두 갖춘 조합은 없어요.</p>'}
    ${others.length?`<details ${rule&&!rule.met?'open':''}><summary>미성립 조건 ${others.length}개</summary><div class="zlRuleRow">${others.map(button).join('')}</div></details>`:''}
    ${chosen||''}</section>`
}
function meter(v){
  if(!v.scoring)return ''
  const x=v.scores[v.focus],score=x.phase??x
  const width=Math.max(score.plus,score.minus,50)
  return `<details class="zlMeter"><summary>윤하 지수와 계산 근거</summary>
    <p>${levels[v.level]} ${nameAt(v.layer,v.focus)} · <b>${x.value}점</b>　윤하가 정한 배치 비교용 점수입니다. 실제 사건의 확률이나 삶의 가치를 나타내지 않습니다.</p>
    ${v.cycle?'본명 '+x.basis.value+' × '+birthWeight+'% + '+v.cycle.scope+' '+score.value+' × '+cycleWeight+'%':''}
    ${['가점','감점'].map((name,i)=>`<div>${v.cycle?v.cycle.scope+' ':''}${name}<i><span style="width:${100*(i?score.minus:score.plus)/width}%"></span></i><b>${i?'−':'+'}${i?score.minus:score.plus}</b></div>`).join('')}
    <button data-z="audit">계산 근거 보기 ↓</button>
    <button data-z="jump" data-to="${v.cycle?'zSeries'+v.level:'zDecades'}">길흉 그래프 ↓</button></details>`
}
export function guide(v){
  const {b,focus,layer,level,settings,rel}=v
  const key=layer.palaceNames[focus],p=b.palaces[focus]
  const [label,text]=palaces[key]
  const {list,index}=central(b,focus)
  const stars=list.map(s=>`<div>${lookup(s.name,koName(s.name)+' · '+major[s.name][0])}
    ${brightness[s.brightness]?lookup(s.brightness,koName(s.brightness)+' · '+brightness[s.brightness]):''}</div>`).join('')
  const helpers=[...p.minorStars,...(settings.misc?p.adjectiveStars:[])].map(s=>minor[s.name]||misc[s.name]?lookup(s.name,koName(s.name)+(layer.mutagen.includes(s.name)?' '+transforms[layer.mutagen.indexOf(s.name)] :'')):'').join('')
  const around=(title,i)=>`<button data-z="palace" data-i="${i}"><small>${title}</small> ${nameAt(layer,i)}</button>`
  return `<aside class="zlGuide" aria-label="선택한 궁 해설">
    ${topicSummary(v)}
    <div class="zlTitle"><h3>${nameAt(layer,focus)} <span>${label}</span></h3>${lookup(key,'궁의 뜻')}</div>
    ${scopeBar(v)}<p>${text}</p>
    ${p.isBodyPalace?'<p>신궁도 이 자리에 있어 행동으로 옮기는 방식까지 함께 살펴요.</p>':''}
    ${index!==focus?`<p class="zlVacancy">${lookup('공궁')} · 주성이 없어 맞은편 ${nameAt(layer,index)}의 주성을 참고해요.</p>`:''}
    <div class="zlStars">${stars}</div>
    ${helpers?'<div class="zlHelpers"><span>함께 있는 별</span>'+helpers+'</div>':''}
    ${highlights(v)}${patterns(v)}
    ${settings.trine?`<div class="zlLinks">${around('대궁',rel.opposite)}${rel.trines.map(i=>around('삼합',i)).join('')}${rel.flanks.map(i=>around('협궁',i)).join('')}</div>`:''}
    ${meter(v)}
    <div class="zlFooter"><button data-z="map">명반으로 ↑</button><button data-z="detail">궁위 상세 ↓</button></div>
    <p class="zlFine">${level?'이 기간에 해당하는 배치와 ':''}전통 상징을 읽는 참고 해설입니다. 별 이름을 누르면 뜻을 볼 수 있어요.</p>
  </aside>`
}
