import {icon,ageText,lunarText} from '../chart.js'
import {bk} from '../rules.js'
import {dateStr} from '../calendar.js'
import {hourLabel,koName,levels,neighbours,palaceName,transforms} from './engine.js'

export const nameAt=(layer,i)=>palaceName(layer.palaceNames[i])
const gz=p=>p.heavenlyStem+p.earthlyBranch
const topics={命宮:'기질과 삶의 방향',兄弟:'형제와 동료',夫妻:'배우자와 인연',子女:'자녀와 후대',財帛:'재물과 수입',疾厄:'건강과 체질',遷移:'이동과 외부 환경',僕役:'친구와 인간관계',官祿:'직업과 활동',田宅:'주거와 가산',福德:'내면과 여유',父母:'부모와 윗사람'}
const title=n=>n.endsWith('宮')?n:n+'宮'
const symbol=(name,label=koName(name))=>`${label}<span class="zHan">${name}</span>`
const mark=(n,moving=false)=>n<0?'':`<span class="zMark ${moving?'zMove':''}" data-hua="${n}">${transforms[n][1]}</span>`
const majors=p=>p.majorStars.map(s=>koName(s.name)).join(' · ')||'공궁'
const shine=s=>s.brightness?`<span class="zGlow" title="밝기 ${koName(s.brightness)}">${koName(s.brightness)}<span class="zHan">${s.brightness}</span></span>`:''
function marks(s,b,layer){
  return mark(b.natal.mutagen.indexOf(s.name))+(layer===b.natal?'':mark(layer.mutagen.indexOf(s.name),true))
}
const pos=[3,4,5,6,2,7,1,8,0,11,10,9]
function tile(ctx,i){
  const {b,r,layer,focus,rel,settings}=ctx
  const p=b.palaces[i],n=layer.palaceNames[i],o=b.palaces[(i+6)%12]
  const role=i===focus?'본궁':!settings.trine?'':rel.opposite===i?'대궁':rel.trines.includes(i)?'삼합':rel.flanks.includes(i)?'협궁':''
  const branch=gz(p),decade=b.periods.find(d=>d.index===i)
  const star=s=>`<span class="zPrimary">${symbol(s.name)}${shine(s)}${marks(s,b,layer)}</span>`
  const extra=s=>`<span data-type="${s.type}">${koName(s.name)}${marks(s,b,layer)}</span>`
  return `<button type="button" data-z="palace" data-i="${i}" class="zHouse" data-relation="${role}" aria-pressed="${focus===i}" aria-label="${nameAt(layer,i)} ${branch} ${majors(p)} ${role}" title="${nameAt(layer,i)} · ${topics[n]}">
    <span class="zHouseHead"><b>${symbol(title(n),nameAt(layer,i))}</b>${p.isBodyPalace?'<span class="zBody">신</span>':''}<span class="zBranch">${branch}</span></span>
    <span class="zStars">${p.majorStars.map(star).join('')||`<span class="zEmpty">공궁</span> <span class="zBorrow">대궁 ${majors(o)}</span>`}</span>
    <span class="zMinor">${p.minorStars.map(extra).join('')}</span>
    ${settings.misc?`<span class="zMisc">${p.adjectiveStars.map(s=>koName(s.name)).join(' ')}</span>`:''}
    ${layer!==b.natal?`<span class="zTransit">본명 ${palaceName(p.name)} ${layer.stars[i].map(s=>koName(s.name).split('(')[0]).join(' ')}</span>`:''}
    <span class="zHouseFoot"><span>${koName(p.changsheng12)}</span><span class="zAges ${decade===r.period?'now':''}">만 ${decade.ages.join('~')}세</span><span class="zRole">${role}</span></span>
  </button>`
}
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
function detail(ctx){
  const {b,layer,rel,focus,r,settings,level}=ctx
  const p=b.palaces[focus],o=b.palaces[rel.opposite]
  const stars=list=>list.map(s=>`<span class="zToken">${symbol(s.name)}${shine(s)}${marks(s,b,layer)}</span>`).join('')||'<span class="zDash">없음</span>'
  const group=(label,html)=>`<div><dt>${label}</dt><dd>${html}</dd></div>`
  const around=(label,i)=>jump(i,`<small>${label}</small> <b>${nameAt(layer,i)}</b> ${gz(b.palaces[i])}<span>${majors(b.palaces[i])}</span>`)
  const small=b.years.filter(y=>(y.year-b.birth.year)%12===p.ages[0]-1).map(y=>y.year)
  return `<section class="zDetail" id="zDetail" tabindex="-1">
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
    <div class="zHeading"><h3>사화</h3><span>별을 선택하면 해당 궁을 강조합니다.</span></div>
    <div class="zHuaGrid">${r.layers.map((l,j)=>`<div class="${level===j?'zSelected':''}"><button data-z="layer" data-i="${j}">${j===1&&r.period.index<0?'동한':levels[j]} <b>${l.heavenlyStem}</b></button>${l.mutagen.map((s,m)=>{
      const i=b.stars.find(x=>x.star.name===s).index
      return jump(i,`${mark(m)} <b>${koName(s)}</b><small>${nameAt(layer,i)}</small>`,i===focus?'zHit':'')
    }).join('')}</div>`).join('')}</div>
  </section>`
}
export function plate(ctx){
  const {level,r,focus}=ctx
  const layer=r.layers[level]
  const info={...ctx,layer,rel:neighbours(focus)}
  return `<div class="zPlate">${pos.map(i=>tile(info,i)).join('')}${center(info)}</div>
    <div class="zKey"><span>${transforms.map((t,i)=>mark(i)+' '+t).join('　')}</span><span>채움 · 생년사화　${level?'테두리 · '+levels[level]+'사화　':''}금빛 신 · 신궁</span><span>만 나이 · 대한 시작~종료 시점</span></div>
    ${detail(info)}`
}
