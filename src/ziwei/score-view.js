import {icon} from '../chart.js'
import {hourLabel,palaceName} from './engine.js'
import {palaceLabel,sources} from './patterns.js'
import {grades,signed} from './score.js'
import {birthWeight,cycleWeight,periodTitle} from './decades.js'
import {DAY,dateStr} from '../calendar.js'

const tint=x=>'data-grade="'+x.grade[3]+'"'
const grade=x=>x.grade[1]+'('+x.grade[2]+')'
const direction=n=>n>0?'plus':n<0?'minus':'zero'
const amount=n=>`<b class="zAmount ${direction(n)}">${signed(n)}</b>`
const reference=k=>`<a href="${sources[k][1]}" target="_blank" rel="noreferrer">${sources[k][0]} ↗</a>`
const mixed=x=>x.mixed?'<strong class="zMixed">길흉혼재</strong>':''
const assumed=b=>b.c.a.unknown?' · '+hourLabel(b.hour)+' 가정':''

export function scoreBadge(x,cycle){
  const scope=cycle?.scope??'본명'
  return `<span class="zScoreBadge" ${tint(x)} title="${scope} ${x.value}점 · ${grade(x)}${x.mixed?' · 길흉혼재':''}">${scope} ${x.value}</span>`
}
export function scoreGraph(ctx,shown){
  const {layer,focus,scores}=ctx,x=scores[focus]
  return `<div class="zGraph zScoreGraph">
    <div class="zWheel" ${tint(x)}>
      <svg viewBox="0 0 170 170" aria-hidden="true">
        <circle r="73" cx="85" cy="85" class="zTrack"/>
        ${x.value?`<circle r="73" cx="85" cy="85" pathLength="100" stroke-dasharray="${x.value} 100" class="zArc"/>`:''}
      </svg>
      <div><span>${palaceName(layer.palaceNames[focus])}</span><b>${x.value}</b><small>${grade(x)}</small></div>
    </div>
    <div class="zRanks">${shown.map(i=>{
      const s=scores[i],name=palaceName(layer.palaceNames[i])
      return `<button data-z="palace" data-i="${i}" aria-pressed="${i===focus}" ${tint(s)}
        aria-label="${name} ${s.value}점 ${s.grade[1]}${s.mixed?' 길흉혼재':''}" title="${name} · ${grade(s)}${s.mixed?' · 길흉혼재':''}">
        <span>${name}</span><span class="zBars"><span><i style="width:${s.value}%"></i></span></span><b>${s.value}</b>
      </button>`
    }).join('')}</div>
  </div>`
}
const power=x=>x.intensity==null?'미정':x.intensity+' / 7'
export function scoreSummary({b,focus,scores,cycle}){
  const x=scores[focus],found=x.rules.filter(r=>r.met)
  return `<div class="zScoreSummary">
    <div class="zBalance">${cycle?`<span>본명 ${x.basis.value} × ${birthWeight}%</span><span>${cycle.scope} ${x.phase.value} × ${cycleWeight}%</span>`:`<span>기본 <b>50</b></span><span>가점 ${amount(x.plus)}</span><span>감점 ${amount(-x.minus)}</span>`}${mixed(x)}</div>
    <div class="zSignals"><span>성요 강도 <b>${power(x)}</b></span><span>변동성 <b>${x.volatility.label}</b></span></div>
    ${found.length?`<div class="zFlags">${found.map(rule=>`<span class="${direction(rule.points)}">${rule.name} · ${rule.state}</span>`).join('')}</div>`:''}
    <button data-z="audit" aria-controls="zEvidence">상세 판정 근거 ${icon('down')}</button>
    <button data-z="jump" data-to="${cycle?'zSeries'+cycle.level:'zDecades'}" class="zCycleLink">${cycle?cycle.scope+' 길흉 그래프':'대한·유년·유월 길흉 그래프'} ${icon('right')}</button>
    <p>${cycle?periodTitle(cycle)+' · 만 '+cycle.period.ages.join('~')+'세':'본명반 · 기간과 무관한 궁별 점수'}${assumed(b)} · 윤하 지수</p>
  </div>`
}

// Short interpretations describe why this combination has a weight in this model.
export const meaning={
  자부동궁격:'자미의 통솔과 천부의 관리가 한자리에 모여 방향 설정과 자원 운용을 함께 돕는다고 봅니다.',
  기월동량격:'천기의 기획, 태음의 축적, 천동의 조화, 천량의 보호가 연결되어 안정적으로 일을 이어가는 힘에 가점을 둡니다.',
  일월병명격:'밝은 태양의 대외 활동과 태음의 내적 기반이 서로 보완하는 조합으로 봅니다.',
  화탐격:'화성의 추진력과 탐랑의 기회 포착이 맞물리는 데 가점을 둡니다. 급한 전개와 기복도 함께 해석합니다.',
  영탐격:'영성의 집중력과 탐랑의 확장성이 함께 작용한다고 봅니다. 집중적인 성취와 기복이 함께 나타날 수 있는 조합입니다.',
  삼기가회격:'기회를 넓히는 화록, 추진력을 더하는 화권, 신뢰를 돕는 화과가 한 구조에 모인 점을 평가합니다.',
  살파랑:'칠살의 결단, 파군의 전환, 탐랑의 탐색을 변화의 신호로 읽습니다. 변화의 방향은 다른 조건에 따라 달라집니다.',
  군신경회격:'자미의 통솔에 좌보와 우필의 협력이 동시에 붙어 주도권을 뒷받침한다고 봅니다.',
  월랑천문격:'해궁 태음의 밝기를 바탕으로 계획과 축적에 유리한 배치로 봅니다.',
  일출부상격:'묘궁의 태양을 떠오르는 해에 비유해 활동과 성장에 가점을 둡니다.',
  공겁협명:'지공과 지겁이 양옆에서 만나는 구조를 기반이 흔들리거나 자원이 분산되는 부담으로 봅니다.',
  화령협명:'양옆의 화성과 영성이 각각 재촉과 긴장을 더해 여유가 줄어드는 구조로 봅니다.',
  녹마교치격:'녹존의 축적과 천마의 이동이 만나 자원을 유통하고 활용하는 힘을 더한다고 봅니다.',
  양타협기:'화기의 막힘에 경양의 충돌과 타라의 지체가 양쪽에서 더해지는 부담을 반영합니다.'
}
function ruleCard(rule){
  const {state,points,source}=rule
  return `<div class="zRuleCard">
    <div><b>${rule.name} <span>${rule.han}</span></b><strong class="${direction(points)}">${state}　${signed(points)}점</strong></div>
    <p>${rule.rule}</p>
    <ul>${rule.checks.map(c=>`<li class="${c.ok?'ok':'miss'}"><span>${c.ok?'충족':'미충족'}</span> ${c.text}</li>`).join('')}</ul>
    ${rule.met?`<p>${meaning[rule.name]}</p>`:''}
    ${rule.reason?`<p class="zReason">${rule.reason}</p>`:''}
    ${rule.note?`<p>${rule.note}</p>`:''}
    <small>성립 배점 ${signed(rule.base)}점 · ${source==='later'?'후대 해석 · ':''}${reference(source)}</small>
  </div>`
}
function breakdown(g,compact=false){
  const cap=g.raw!==g.total
  const show=g.lines.some(line=>line.value||line.excluded)||(g.id==='patterns'&&g.lines.length>0)
  return `<details class="zBreak" ${show&&!compact?'open':''}>
    <summary><span>${g.title}</span>${cap?'<small>한도 적용</small>':''}${amount(g.total)}</summary>
    <div class="zLines">
      ${g.lines.map(line=>`<div><span>${line.label}<small>${line.why}</small></span>${amount(line.value)}</div>`).join('')||'<p>이 궁에서 적용된 조건이 없습니다.</p>'}
      ${cap?`<p class="zReason">합계 ${signed(g.raw)}점에 항목 한도 ${g.limit}점을 적용해 ${signed(g.total)}점만 반영했습니다.</p>`:''}
      ${g.plus&&g.minus?`<p class="zPartial">가점 ${amount(g.plus)}　감점 ${amount(-g.minus)}　합계 ${amount(g.total)}</p>`:''}
      <p class="zGuideLine">한도 ${g.limit}점 · ${g.guide}</p>
    </div>
  </details>`
}
const gradeTable=grades.map(([v,ko,han,color],j)=>`<span data-grade="${color}">${ko} ${v}~${j?grades[j-1][0]-1:100}</span>`).join('')
const totalFormula=x=>`<b>기본 50 ${amount(x.plus)} ${amount(-x.minus)} = ${x.raw}점</b>${x.raw!==x.value?`<p>0~100점 범위로 조정해 ${x.value}점으로 표시합니다.</p>`:''}`
function signalDetails(x){
  const v=x.volatility
  return `<details class="zReadingNotes"><summary>성요 강도 ${power(x)} · 변동성 ${v.label} (${v.count}/5) 산출 근거</summary>
    <p>${x.borrowed?'공궁이므로 대궁 참조 · ':''}${x.glowLabel}　묘 7, 왕 6, 득 5, 리 4, 평 3, 불 2, 함 1을 적용하고 주성이 둘이면 평균을 냅니다. 강도 자체를 길흉에 더하지 않습니다.</p>
    <p>살파랑 삼합, 삼방사정의 화성·영성, 지공·지겁, 천마, 본궁·대궁의 화기까지 다섯 가지 중 각 항목을 한 번만 셉니다. 0~1개는 낮음, 2~3개는 보통, 4~5개는 높음입니다. 변동성은 길흉과 따로 봅니다.</p>
    ${v.signals.map(s=>`<p><b>${s.label}</b>　${s.why}</p>`).join('')}
  </details>`
}
function flowDetails(b,cycle,focus){
  const {frame,scores}=cycle,x=scores[focus],where=j=>palaceLabel(frame.palaces[j])
  const row=s=>{
    const j=s.index
    const rel=j===focus?'본궁':x.rel.trines.includes(j)?'삼합':j===x.rel.opposite?'대궁':'범위 밖'
    return `<div><strong>${s.label}</strong> ${where(j)} <small>${rel}${s.k===3?' · '+where((j+6)%12)+' 충':''}</small></div>`
  }
  return `<div class="zFlowNote">
    <p>같은 이름의 본명 궁은 바탕으로, ${cycle.scope}의 새 궁위와 사화는 이 시기의 작용으로 읽습니다. ${cycle.scope} 명궁은 본명 ${palaceLabel(b.palaces[frame.soul])}에 놓였습니다. ${cycle.scope}에서의 격국 재검사와 가중치는 윤하의 해석 규칙입니다.</p>
    <div class="zHuaPair"><div><b>생년간 ${b.natal.heavenlyStem} · ${cycle.scope} 궁위에 대조</b>${frame.birthHua.map(row).join('')}</div>
      <div><b>${cycle.level===1?'대한 명궁':cycle.scope} 천간 ${frame.flow.heavenlyStem} · ${cycle.scope}사화</b>${frame.periodHua.map(row).join('')}</div></div>
    <p><b>사화 중첩</b>　${x.groups.find(g=>g.id==='overlap').lines.map(l=>l.label).join(' / ')||'선택한 궁의 삼방사정에서 같은 자리에 겹치는 사화가 없습니다.'}</p>
    <p><b>격국 변화</b>　${x.changed.map(r=>r.name+' '+r.before+' → '+r.after).join(' / ')||'같은 이름의 본명 궁과 판정이 같습니다.'}</p>
    ${x.basis.rules.some(r=>r.met)?`<details><summary>본명에서 성립하거나 깨진 격국</summary>${x.basis.rules.filter(r=>r.met).map(ruleCard).join('')}</details>`:''}
    <p>삼방사정의 별과 사화는 한 번씩 계산합니다. 생년사화는 본명 산식에, ${cycle.scope}사화는 ${cycle.scope} 산식에 들어갑니다. 두 층이 겹칠 때는 중첩 항목에서 차이만 가감합니다.</p>
  </div>`
}
export function evidence(ctx){
  const {b,scores,focus,cycle}=ctx,frame=cycle?.frame??b
  const x=scores[focus],p=frame.palaces[focus],matched=x.rules.filter(r=>r.met),others=x.rules.filter(r=>!r.met)
  const where=i=>palaceLabel(frame.palaces[i])
  const scope=cycle?.scope??'본명'
  const options=b.palaces.map((_,k)=>{
    const i=(frame.soul+12-k)%12
    return `<option value="${i}" ${focus===i?'selected':''}>${where(i)} · ${scores[i].value}점</option>`
  }).join('')
  return `<section id="zEvidence" tabindex="-1" aria-label="${scope} 길흉 판정 근거">
    <div class="zAuditHead">
      <h3>${scope} 길흉 판정 근거</h3><select id="zScorePick" aria-label="판정할 ${scope} 궁 선택">${options}</select>
      ${cycle?`<button data-z="jump" data-to="zSeries${cycle.level}">${scope} 비교로</button>`:''}
      <button data-z="plate">명반으로 ${icon('up')}</button>
    </div>
    <div class="zEquation" ${tint(x)}>
      <div><span>${cycle?periodTitle(cycle):'본명'} ${where(focus)}${assumed(b)}</span>
        <strong>${x.value}점 · ${grade(x)}</strong>${mixed(x)}</div>
      <div>${cycle?`<b>본명 ${x.basis.value} × ${birthWeight}% + ${cycle.scope} ${x.phase.value} × ${cycleWeight}% = ${x.combined}점${x.combined===x.value?'':' → '+x.value+'점'}</b>
        <p>${dateStr(cycle.period.start)} ~ ${dateStr(cycle.period.end-DAY)} · 만 ${cycle.period.ages.join('~')}세</p>
        <p>${cycle.scope} ${where(focus)}의 자리는 본명 ${palaceLabel(b.palaces[focus])}입니다.</p>`:totalFormula(x)}
        <p>대궁 ${where(x.rel.opposite)} · 삼합 ${x.rel.trines.map(where).join(' · ')}</p>
        <p>협궁 ${x.rel.flanks.map(where).join(' · ')}</p></div>
    </div>
    <p>${x.mixed?'가점과 감점이 각각 15점 이상이라 길흉혼재로 표시했습니다. ':''}윤하 삼합 지수 v2.0은 전통 해석의 참고값입니다. 배점과 파격 기준은 윤하에서 정했으며, 사건의 발생 확률을 뜻하지 않습니다.</p>
    ${signalDetails(x)}
    ${cycle?flowDetails(b,cycle,focus):''}
    <div class="zAuditColumns">
      <div>
        <div class="zAuditHead"><h4>${scope} ${where(focus)} 계산</h4><button data-z="unfold">모두 펼치기</button></div>
        ${cycle?`<div class="zSubTotal">${totalFormula(x.phase)}</div>`:''}
        ${x.groups.map(g=>breakdown(g)).join('')}
        ${cycle?`<div class="zAuditHead"><h4>본명 ${palaceLabel(b.palaces[x.basis.index])} 계산</h4></div>
          <div class="zSubTotal">${totalFormula(x.basis)}</div>${x.basis.groups.map(g=>breakdown(g,true)).join('')}`:''}
      </div>
      <div>
        <div class="zAuditHead"><h4>격국 판정</h4><small>${x.rules.length}개 규칙 검토</small></div>
        <p>${p.name==='命宮'?'명궁 전용 격국과 공통 조합을 함께 확인합니다.':'선택한 궁에 적용할 수 있는 조합만 확인합니다. 명궁 전용 격국은 명궁에서 볼 수 있습니다.'} 파격은 조합의 가점만 보류하고 별의 기본 점수를 유지합니다.</p>
        ${matched.map(ruleCard).join('')||'<p class="zNoMatch">기본 조건을 모두 충족한 격국이 없습니다.</p>'}
        ${p.name!=='命宮'?`<button class="zSeeLife" data-z="lifeRules">명궁의 전체 격국 보기 ${icon('right')}</button>`:''}
        ${others.length?`<details class="zMissed"><summary>미성립 사유 ${others.length}개 보기</summary>${others.map(ruleCard).join('')}</details>`:''}
        <details class="zPolicy">
          <summary>배점 원칙과 출전</summary>
          <div class="zGradeScale">${gradeTable}</div>
          <p>본명과 각 운은 기본 50점에서 시작합니다. 각 운은 같은 이름의 본명 궁 ${birthWeight}%와 해당 기간의 궁 ${cycleWeight}%를 섞어 반올림합니다. 나이별 생활환경 가중치는 이 점수에 섞지 않습니다. 가감점의 소수는 절댓값 기준으로 반올림합니다.</p>
          <p>항목별로 합계가 한도를 넘으면 초과분을 큰 쪽에서만 덜어냅니다. 이후 가점과 감점이 모두 15점 이상이면 길흉혼재입니다. 전체 점수는 0~100으로 제한합니다.</p>
          <p>윤하의 길격은 본궁 화기 또는 본궁 살성 2개 이상이면 파격으로 처리합니다. 대한·유년·유월에서는 생년과 해당 기간의 화기, 해당 기간의 경양·타라도 함께 확인합니다. 화탐·영탐에서 짝이 된 살성은 이 개수에서 뺍니다. 자부동궁과 녹마교치는 개별 조건도 적용합니다. 파격은 추가 감점 없이 가점만 보류합니다.</p>
          <p>같은 구성별을 공유하는 격국은 절대 배점이 큰 쪽을 우선하며, 동점이면 규칙 등록 순서를 따릅니다. 격국이 대신 반영한 길성·살성·사화·협궁은 다시 더하지 않습니다. 밝기와 궁 적합성은 각각 따로 평가합니다.</p>
          <p>화탐은 묘·왕 동궁 조건을, 기월동량은 인·신 명궁 조건을, 녹마교치는 같은 궁에 있는 경우를 택했습니다. 별·삼방사정·협궁의 판단은 《자미두수전서》를 참고하고, 영탐과 삼기가회 등은 후대 해설을 참고했습니다.</p>
          <p class="zRefs">${Object.keys(sources).map(reference).join(' ')}</p>
        </details>
      </div>
    </div>
  </section>`
}
