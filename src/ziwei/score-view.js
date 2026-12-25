import {icon} from '../chart.js'
import {hourLabel,palaceName} from './engine.js'
import {palaceLabel,sources} from './patterns.js'
import {grades,signed} from './score.js'

const tint=x=>'data-grade="'+x.grade[3]+'"'
const grade=x=>x.grade[1]+'('+x.grade[2]+')'
const direction=n=>n>0?'plus':n<0?'minus':'zero'
const amount=n=>`<b class="zAmount ${direction(n)}">${signed(n)}</b>`
const reference=k=>`<a href="${sources[k][1]}" target="_blank" rel="noreferrer">${sources[k][0]} ↗</a>`
const mixed=x=>x.mixed?'<strong class="zMixed">길흉혼재</strong>':''
const assumed=b=>b.c.a.unknown?' · '+hourLabel(b.hour)+' 가정':''

export function scoreBadge(x){
  return `<span class="zScoreBadge" ${tint(x)} title="본명 ${x.value}점 · ${grade(x)}${x.mixed?' · 길흉혼재':''}">${x.value}</span>`
}
export function scoreGraph(ctx,shown){
  const {b,focus,scores}=ctx,x=scores[focus]
  return `<div class="zGraph zScoreGraph">
    <div class="zWheel" ${tint(x)}>
      <svg viewBox="0 0 170 170" aria-hidden="true">
        <circle r="73" cx="85" cy="85" class="zTrack"/>
        ${x.value?`<circle r="73" cx="85" cy="85" pathLength="100" stroke-dasharray="${x.value} 100" class="zArc"/>`:''}
      </svg>
      <div><span>${palaceName(b.palaces[focus].name)}</span><b>${x.value}</b><small>${grade(x)}</small></div>
    </div>
    <div class="zRanks">${shown.map(i=>{
      const s=scores[i],name=palaceName(b.palaces[i].name)
      return `<button data-z="palace" data-i="${i}" aria-pressed="${i===focus}" ${tint(s)}
        aria-label="${name} ${s.value}점 ${s.grade[1]}${s.mixed?' 길흉혼재':''}" title="${name} · ${grade(s)}${s.mixed?' · 길흉혼재':''}">
        <span>${name}</span><span class="zBars"><span><i style="width:${s.value}%"></i></span></span><b>${s.value}</b>
      </button>`
    }).join('')}</div>
  </div>`
}
export function scoreSummary({b,focus,scores}){
  const x=scores[focus],found=x.rules.filter(r=>r.met)
  return `<div class="zScoreSummary">
    <div class="zBalance"><span>기본 <b>50</b></span><span>가점 ${amount(x.plus)}</span><span>감점 ${amount(-x.minus)}</span>${mixed(x)}</div>
    ${found.length?`<div class="zFlags">${found.map(rule=>`<span class="${direction(rule.points)}">${rule.name} · ${rule.state}</span>`).join('')}</div>`:''}
    <button data-z="audit" aria-controls="zEvidence">상세 판정 근거 ${icon('down')}</button>
    <p>본명반 · 삼합파 기준${assumed(b)} · 윤하 자체 지수</p>
  </div>`
}

// Short interpretations describe why this combination has a weight in this model.
const meaning={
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
function breakdown(g){
  const cap=g.raw!==g.total
  const show=g.lines.some(line=>line.value||line.excluded)||(g.id==='patterns'&&g.lines.length>0)
  return `<details class="zBreak" ${show?'open':''}>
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
export function evidence(ctx){
  const {b,scores,focus}=ctx
  const x=scores[focus],p=b.palaces[focus],matched=x.rules.filter(r=>r.met),others=x.rules.filter(r=>!r.met)
  const where=i=>palaceLabel(b.palaces[i])
  const options=b.palaces.map((_,k)=>{
    const i=(b.soul+12-k)%12
    return `<option value="${i}" ${focus===i?'selected':''}>${where(i)} · ${scores[i].value}점</option>`
  }).join('')
  return `<section id="zEvidence" tabindex="-1" aria-label="본명 길흉 판정 근거">
    <div class="zAuditHead">
      <h3>길흉 판정 근거</h3><select id="zScorePick" aria-label="판정할 본명 궁 선택">${options}</select>
      <button data-z="plate">명반으로 ${icon('up')}</button>
    </div>
    <div class="zEquation" ${tint(x)}>
      <div><span>본명 ${where(focus)}${assumed(b)}</span>
        <strong>${x.value}점 · ${grade(x)}</strong>${mixed(x)}</div>
      <div><b>기본 50 ${amount(x.plus)} ${amount(-x.minus)} = ${x.raw}점</b>
        ${x.raw!==x.value?`<p>0~100점 범위로 조정해 ${x.value}점으로 표시합니다.</p>`:''}
        <p>대궁 ${where(x.rel.opposite)} · 삼합 ${x.rel.trines.map(where).join(' · ')}</p>
        <p>협궁 ${x.rel.flanks.map(where).join(' · ')}</p></div>
    </div>
    <p>${x.mixed?'가점과 감점이 각각 15점 이상이라 길흉혼재로 표시했습니다. ':''}윤하 삼합 지수 v1.0은 전통 해석의 참고값입니다. 배점과 파격 기준은 윤하에서 정했으며, 사건의 발생 확률을 뜻하지 않습니다.</p>
    <div class="zAuditColumns">
      <div>
        <div class="zAuditHead"><h4>항목별 계산</h4><button data-z="unfold">모두 펼치기</button></div>
        ${x.groups.map(breakdown).join('')}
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
          <p>기본 50점에 아홉 항목의 가감점을 더합니다. 별의 밝기는 궁별 평균을 낸 뒤 반영 비율을 곱합니다. 각각의 기여도는 소수 첫째 자리에서 반올림하며 음수도 절댓값을 기준으로 합니다.</p>
          <p>항목별로 합계가 한도를 넘으면 초과분을 큰 쪽에서만 덜어냅니다. 이후 가점과 감점이 모두 15점 이상이면 길흉혼재입니다. 전체 점수는 0~100으로 제한합니다.</p>
          <p>윤하의 길격은 본궁 화기 또는 본궁 육살성 2개 이상이면 파격으로 처리합니다. 화탐·영탐에서 짝이 된 살성은 이 개수에서 뺍니다. 자부동궁과 녹마교치는 개별 조건도 적용합니다. 파격은 추가 감점 없이 가점만 보류합니다.</p>
          <p>같은 구성별을 공유하는 격국은 절대 배점이 큰 쪽을 우선하며, 동점이면 규칙 등록 순서를 따릅니다. 격국이 대신 반영한 길성·살성·사화·협궁은 다시 더하지 않습니다. 밝기와 궁 적합성은 각각 따로 평가합니다.</p>
          <p>화탐은 묘·왕 동궁 조건을, 기월동량은 인·신 명궁 조건을, 녹마교치는 같은 궁에 있는 경우를 택했습니다. 별·삼방사정·협궁의 판단은 《자미두수전서》를 참고하고, 영탐과 삼기가회 등은 후대 해설을 참고했습니다.</p>
          <p class="zRefs">${Object.keys(sources).map(reference).join(' ')}</p>
        </details>
      </div>
    </div>
  </section>`
}
