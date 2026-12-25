import {icon,ageText,lunarText} from '../chart.js'
import {scoreBadge,scoreGraph,scoreSummary,evidence} from './score-view.js'
import {bk,han} from '../rules.js'
import {dateStr,yearIndex,mod} from '../calendar.js'
import {hourLabel,koName,levels,palaceName,transforms} from './engine.js'

export const nameAt=(layer,i)=>palaceName(layer.palaceNames[i])
export const gz=p=>p.heavenlyStem+p.earthlyBranch
const topics={命宮:'기질과 삶의 방향',兄弟:'형제와 동료',夫妻:'배우자와 인연',子女:'자녀와 후대',財帛:'재물과 수입',疾厄:'건강과 체질',遷移:'이동과 외부 환경',僕役:'친구와 인간관계',官祿:'직업과 활동',田宅:'주거와 가산',福德:'내면과 여유',父母:'부모와 윗사람'}
const title=n=>n.endsWith('宮')?n:n+'宮'
const symbol=(name,label=koName(name))=>`${label}<span class="zHan">${name}</span>`
const mark=(n,moving=false)=>n<0?'':`<span class="zMark ${moving?'zMove':''}" data-hua="${n}">${transforms[n][1]}</span>`
export const majors=p=>p.majorStars.map(s=>koName(s.name)).join(' · ')||'공궁'
const shine=s=>s.brightness?`<span class="zGlow" title="밝기 ${koName(s.brightness)}">${koName(s.brightness)}<span class="zHan">${s.brightness}</span></span>`:''
function marks(s,b,layer){
  return mark(b.natal.mutagen.indexOf(s.name))+(layer===b.natal?'':mark(layer.mutagen.indexOf(s.name),true))
}
export const pos=[3,4,5,6,2,7,1,8,0,11,10,9]
function tile(ctx,i){
  const {b,r,layer,focus,rel,settings}=ctx
  const p=b.palaces[i],n=layer.palaceNames[i],o=b.palaces[(i+6)%12]
  const role=i===focus?'본궁':!settings.trine?'':rel.opposite===i?'대궁':rel.trines.includes(i)?'삼합':rel.flanks.includes(i)?'협궁':''
  const branch=gz(p),decade=b.periods.find(d=>d.index===i)
  const star=s=>`<span class="zPrimary">${symbol(s.name)}${shine(s)}${marks(s,b,layer)}</span>`
  const extra=s=>`<span data-type="${s.type}">${koName(s.name)}${marks(s,b,layer)}</span>`
  const inPeriod=decade===r.period
  const score=ctx.scoring?ctx.scores[i]:null
  const cycles=ctx.expanded?`<span class="zCycle">유년 ${b.years.filter(y=>mod(yearIndex(y.year)-2,12)===i).map(y=>y.year).join(' · ')}</span>
    <span class="zCycle">소한 ${smallYears(b,p).join(' · ')}</span>`:''
  return `<button type="button" data-z="palace" data-i="${i}" class="zHouse" data-relation="${role}" aria-pressed="${focus===i}" aria-label="${nameAt(layer,i)} ${branch} ${majors(p)} ${role}${score?' '+score.value+'점 '+score.grade[1]:''}" title="${nameAt(layer,i)} · ${topics[n]}">
    <span class="zHouseHead"><b>${symbol(title(n),nameAt(layer,i))}</b>${p.isBodyPalace?'<span class="zBody">신</span>':''}<span class="zBranch">${branch}</span></span>
    <span class="zStars">${p.majorStars.map(star).join('')||`<span class="zEmpty">공궁</span> <span class="zBorrow">대궁 ${majors(o)}</span>`}</span>
    <span class="zMinor">${p.minorStars.map(extra).join('')}</span>
    ${settings.misc?`<span class="zMisc">${p.adjectiveStars.map(s=>koName(s.name)).join(' ')}</span>`:''}
    ${layer!==b.natal?`<span class="zTransit">본명 ${palaceName(p.name)} ${layer.stars[i].map(s=>koName(s.name).split('(')[0]).join(' ')}</span>`:''}
    ${cycles}
    <span class="zHouseFoot"><span>${koName(p.changsheng12)}</span>${score?scoreBadge(score,ctx.cycle):`<span class="zAges ${inPeriod?'now':''}">대한 ${ctx.expanded?'만 ':''}${decade.ages.join('~')}세</span>`}<span class="zRole">${role}</span></span>
  </button>`
}
const smallYears=(b,p)=>b.years.filter(y=>(y.year-b.birth.year)%12===p.ages[0]-1).map(y=>y.year)
function compass(ctx){
  const {rel,settings,focus,b,layer}=ctx
  const at=(i,r)=>[100+r*Math.cos((i-7.5)*Math.PI/6),100+r*Math.sin((i-7.5)*Math.PI/6)]
  const dot=(i,r)=>at(i,r).map(n=>n.toFixed(2)).join(',')
  const selected=[focus,...rel.trines,rel.opposite]
  const nodes=b.palaces.map((p,i)=>{
    const [x,y]=at(i,88),[cx,cy]=at(i,69)
    return `<g class="${i===focus?'selected':settings.trine&&selected.includes(i)?'related':''}"><text x="${x}" y="${y+4}">${p.earthlyBranch}</text><circle cx="${cx}" cy="${cy}" r="${i===focus?4:2.5}"/></g>`
  }).join('')
  return `<div class="zCompass"><svg viewBox="0 0 200 200" aria-hidden="true">
    <circle cx="100" cy="100" r="98"/><circle cx="100" cy="100" r="76"/><circle cx="100" cy="100" r="69" stroke-dasharray="1 3"/>
    ${settings.trine?`<polygon points="${selected.slice(0,3).map(i=>dot(i,69)).join(' ')}"/><polyline points="${dot(focus,69)} ${dot(rel.opposite,69)}"/>`:''}${nodes}
    </svg><div><b>${nameAt(layer,focus)}</b><span>${gz(b.palaces[focus])}</span></div></div>`
}
function center(ctx){
  const {b,r,focus,layer,level}=ctx
  const {raw,palaces,c}=b,p=palaces[focus]
  if(!ctx.expanded){
    const current=(caption,i)=>jump(i,`<small>${caption}</small><b>${palaceName(palaces[i].name)}</b>`,focus===i?'isCurrent':'')
    return `<div class="zCenter zSummary">
      <div class="zEpoch"><strong>${r.year}</strong><span>${han(yearIndex(r.year))}</span></div>
      <p>${lunarText(r.date).replace(r.year+'.','')} · ${ageText(c,r.t)}</p>
      <div class="zInChart">${current(r.period.index<0?'동한':'대한',r.layers[1].index)}${current('유년',r.layers[2].index)}${current('소한',r.small)}</div>
      <button class="zMore" data-z="detail">${nameAt(layer,focus)} 상세 ${icon('down')}</button>
    </div>`
  }
  const limb=i=>bk[(i+2)%12]+'('+palaces[i].earthlyBranch+')'
  return `<div class="zCenter">
    <div class="zCenterHead">${levels[level]}반 <span>${level?dateStr(r.t):lunarText(b.birth)} · ${level?ageText(c,r.t):hourLabel(b.hour)}</span></div>
    <div class="zCore">${compass(ctx)}
      <dl><dt>오행국</dt><dd>${symbol(raw.fiveElementsClass)}</dd>
      <dt>명궁</dt><dd>${limb(layer.index)}<span class="zWide"> · ${majors(palaces[layer.index])}</span></dd>
      <dt>신궁</dt><dd>${limb(b.body)}<span class="zWide"> · 본명 ${palaceName(palaces[b.body].name)}</span></dd>
      <dt>명주</dt><dd>${koName(raw.soul)} <span>신주</span> ${koName(raw.body)}</dd>
      <dt>소한</dt><dd>${limb(r.small)}<span class="zWide"> · ${r.year}년</span></dd></dl>
    </div>
    <div class="zCoreFoot"><b>${symbol(title(layer.palaceNames[focus]),nameAt(layer,focus))}</b>${topics[layer.palaceNames[focus]]} <span>${majors(p)}</span></div>
    <button data-z="detail" class="zMore">선택한 궁 상세 보기 ${icon('down')}</button>
  </div>`
}
const jump=(i,html,cls='')=>`<button class="${cls}" data-z="palace" data-i="${i}">${html}</button>`
export function detail(ctx){
  const {b,layer,rel,focus,r,settings,level}=ctx
  const p=b.palaces[focus],o=b.palaces[rel.opposite]
  const stars=list=>list.map(s=>`<span class="zToken">${symbol(s.name)}${shine(s)}${marks(s,b,layer)}</span>`).join('')||'<span class="zDash">없음</span>'
  const group=(label,html)=>`<div><dt>${label}</dt><dd>${html}</dd></div>`
  const around=(label,i)=>jump(i,`<small>${label}</small> <b>${nameAt(layer,i)}</b> ${gz(b.palaces[i])}<span>${majors(b.palaces[i])}</span>`)
  const small=smallYears(b,p)
  return `<section class="sheet zSheet zDetail" id="zDetail" tabindex="-1">
    <div class="zHeading"><h3>${symbol(title(layer.palaceNames[focus]),nameAt(layer,focus))} · ${gz(p)}</h3><span>${topics[layer.palaceNames[focus]]}${level?' · 본명 '+palaceName(p.name):''}${p.isBodyPalace?' · 신궁':''}</span></div>
    <dl class="zStarData">
      ${group('주성',p.majorStars.length?stars(p.majorStars):'공궁 · 대궁에서 참고 '+stars(o.majorStars))}
      ${group('십이장생',symbol(p.changsheng12))}
      ${group('육길성',stars(p.minorStars.filter(s=>s.type==='soft')))}
      ${group('육살성',stars(p.minorStars.filter(s=>s.type==='tough')))}
      ${group('녹존·천마',stars(p.minorStars.filter(s=>['lucun','tianma'].includes(s.type))))}
      ${group('소한 연도',small.join(' · '))}
      ${settings.misc?group('잡성',stars(p.adjectiveStars))+group('박사·장전·세전',[p.boshi12,p.jiangqian12,p.suiqian12].map(x=>symbol(x)).join(' · ')):''}
      ${level?group(levels[level]+' 유동성',stars(layer.stars[focus])):''}
    </dl>
    ${settings.trine?`<div class="zAround">${around('대궁',rel.opposite)}${rel.trines.map(i=>around('삼합',i)).join('')}${rel.flanks.map(i=>around('협궁',i)).join('')}</div>`:''}
    ${ctx.scoring?`<details class="zAuditBox" ${ctx.audit?'open':''}><summary>${nameAt(layer,focus)} · ${settings.beginner?'윤하 지수와 계산 근거':ctx.scores[focus].value+'점　길흉 판정 근거'}</summary>${evidence(ctx)}</details>`:''}
  </section>
  <section class="sheet zSheet" id="zTransforms" tabindex="-1">
    <div class="zHeading"><h3>사화</h3><span>${levels[level]}반 기준 · 별을 선택하면 해당 궁을 강조합니다.</span></div>
    <div class="zHuaGrid">${r.layers.map((l,j)=>`<div class="${level===j?'zSelected':''}"><button data-z="layer" data-i="${j}">${j===1&&r.period.index<0?'동한':levels[j]} <b>${l.heavenlyStem}</b></button>${l.mutagen.map((s,m)=>{
      const i=b.stars.find(x=>x.star.name===s).index
      if(settings.beginner)return `<button data-z="transform" data-i="${m}" data-layer="${j}" class="${i===focus?'zHit':''}">${mark(m)} <b>${koName(s)}</b><small>${nameAt(l,i)}</small></button>`
      return jump(i,`${mark(m)} <b>${koName(s)}</b><small>${nameAt(layer,i)}</small>`,i===focus?'zHit':'')
    }).join('')}</div>`).join('')}</div>
  </section>`
}
export function plate(ctx){
  const {level,expanded}=ctx
  return `<div class="zFrame" ${expanded?'tabindex="0" aria-label="확대 명반"':''}><div class="zPlate">${pos.map(i=>tile(ctx,i)).join('')}${center(ctx)}</div></div>
    <div class="zKey"><span>${transforms.map((t,i)=>mark(i)+' '+t).join('　')}</span><span>${ctx.scoring?(level?levels[level]+' '+ctx.cycle.period.stem+' · 테두리는 '+levels[level]+'사화':'본명 궁별 지수 · 생년사화'):'생년사화'+(level?' · 테두리는 '+levels[level]+'사화':'')+'　대한은 만 나이'}</span></div>`
}
const coreNames=['命宮','財帛','官祿','夫妻','遷移','福德']
const rank=s=>s.brightness?'陷不平利得旺廟'.indexOf(s.brightness)+1:0
const grades=p=>p.majorStars.map(s=>koName(s.brightness)||'미정').join('·')||'공궁'
const fraction=s=>rank(s)/7*100
function wheel(p,n){
  const rings=(p.majorStars.length?p.majorStars:[null]).map((s,i)=>{
    const radius=i?62:73
    return `<circle r="${radius}" cx="85" cy="85" class="zTrack"/>
      ${s?`<circle r="${radius}" cx="85" cy="85" pathLength="100" stroke-dasharray="${fraction(s)} 100" class="zArc zArc${i}"/>`:''}`
  }).join('')
  return `<div class="zWheel">
    <svg viewBox="0 0 170 170" aria-hidden="true">${rings}</svg>
    <div><span>${n}</span><b>${grades(p)}</b><small>${majors(p)==='공궁'?'대궁 참조':majors(p)}</small></div>
  </div>`
}
export function comparison(ctx){
  const {b,layer,focus,rel,all,reason,level,scoring}=ctx
  const current=b.palaces[focus]
  const core=coreNames.map(n=>layer.palaceNames.indexOf(n))
  if(!core.includes(focus)&&!all)core[core.length-1]=focus
  const shown=all?layer.palaceNames.map((_,i)=>(layer.index+12-i)%12):core
  const rows=scoring?'':shown.map(i=>{
    const p=b.palaces[i]
    const bars=p.majorStars.map((s,k)=>`<span><i class="zArc${k}" style="width:${fraction(s)}%"></i></span>`).join('')||'<span></span>'
    return `<button data-z="palace" data-i="${i}" aria-pressed="${i===focus}" title="${majors(p)} · ${grades(p)}">
      <span>${nameAt(layer,i)}</span><span class="zBars">${bars}</span><b>${grades(p)}</b></button>`
  }).join('')
  const o=b.palaces[rel.opposite]
  const stars=current.majorStars
  const row=(label,list)=>`<div><dt>${label}</dt><dd>${list.length?list.map(s=>`<span>${symbol(s.name)} ${shine(s)}${marks(s,b,layer)}</span>`).join(''):'없음'}</dd></div>`
  const scope=levels[level]
  const metric=level&&!ctx.cycle?'<h3>궁별 주성 밝기</h3>':`<div class="zMetric" role="group" aria-label="${scope}반 비교 항목">
    <button data-z="metric" data-i="1" aria-pressed="${scoring}">${scope} 길흉</button>
    <button data-z="metric" data-i="0" aria-pressed="${!scoring}">주성 밝기</button></div>`
  const brightness=`
    <div class="zGraph">${wheel(current,nameAt(layer,focus))}<div class="zRanks">${rows}</div></div>
    <div class="zScale"><span>묘 · 왕 · 득 · 리 · 평 · 불 · 함</span><button data-z="reason" aria-expanded="${reason}">표시 기준 ${reason?'−':'+'}</button></div>
    ${reason?`<p class="zReadout">원의 길이와 막대는 주성의 밝기 7단계를 나타냅니다. 묘가 가장 길고 함이 가장 짧습니다. 두 주성은 바깥 원과 안쪽 원 순서로 각각 표시합니다. 공궁은 비워 두고 대궁을 참고합니다. 본명반·대한반·유년반·유월반에서 길흉과 변동성을 볼 수 있습니다.</p>`:''}`
  return `<aside class="zCompare" aria-label="${scoring?scope+' 궁별 길흉 지수':'궁별 주성 밝기'}">
    <div class="zPanelHead">${metric}<button data-z="all" aria-expanded="${all}">${all?'주요 궁만':'12궁 전체'} ${icon(all?'up':'down')}</button></div>
    ${scoring?scoreGraph(ctx,shown)+scoreSummary(ctx):brightness}
    <div class="zSelection"><div class="zPanelHead"><h3>${nameAt(layer,focus)} <span>${gz(current)}</span></h3><button data-z="detail">궁위 상세 ${icon('right')}</button></div>
    <p>${topics[layer.palaceNames[focus]]}${level?' · 본명 '+palaceName(current.name):''}${current.isBodyPalace?' · 신궁':''}</p>
    <dl>${row(stars.length?'주성':'대궁 참조',stars.length?stars:o.majorStars)}
      ${row('보조성',current.minorStars)}
      ${ctx.settings.misc?row('잡성',current.adjectiveStars):''}</dl>
    ${ctx.settings.trine?`<div class="zRelated">${[rel.opposite,...rel.trines].map((i,j)=>jump(i,`<small>${j?'삼합':'대궁'}</small>${nameAt(layer,i)}`)).join('')}</div>`:''}</div>
  </aside>`
}
