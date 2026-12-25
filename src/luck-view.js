import {dateStr,timeStr,kstNow,age,season} from './calendar.js'
import {ko,stems,branches,bk} from './rules.js'
import {icon} from './chart.js'
import {topics,roles,roleMeaning,series,grade,tone,readStem} from './luck-score.js'
import {lenses,flowSeason} from './luck-context.js'

const units={d:'대운',y:'세운',m:'월운'}
const fmt=n=>String(Number(n.toFixed(2)))
const delta=n=>(n>0?'+':'')+fmt(n)
const stamp=t=>dateStr(t)+' '+timeStr(t)
const span=x=>stamp(x.start)+' ~ '+stamp(x.end)+' 직전'
const within=(x,t)=>t>=x.start&&t<x.end
const percent=(x,whole)=>100*(x.end-x.start)/(whole.end-whole.start)
const score=x=>`<b data-side="${tone(x.score)}">${x.score}점 · ${grade(x.score)}</b>`
const select=(on)=>`aria-pressed="${on}"`
const signed=n=>`<b data-sign="${Math.sign(n)}">${delta(n)}</b>`
const modes={d:'5년씩',y:'입춘 · 입추',m:'절입 기준'}
const clock={d:'대운이 시작된 날부터 5년씩 나눕니다.',y:'입춘부터 입추 전까지가 전반, 입추부터 다음 입춘 전까지가 후반입니다.',m:'한 달은 절입부터 다음 절입 직전까지입니다. 1월은 이듬해 소한부터입니다.'}

function graph({points,prev,next,title,ctx},unit,topic){
  const now=kstNow(),n=points.length
  const caption=topics[topic][0]+(ctx.lens?' · '+ctx.lens.title:'')
  const band=unit==='m'?'':`<div class="ltSeasons" style="--num:${n};min-width:${n*74}px" aria-hidden="true">
    ${points.map(p=>{
      const s=flowSeason(p.p)
      return `<span data-season="${s.index}">${s.name} · ${bk[p.p%12]}</span>`
    }).join('')}</div>`
  // Leave space for both extreme labels. No intermediate instant is scored.
  const y=v=>110-v
  const coords=points.map((p,i)=>[i+0.5,y(p.score)])
  let line='M0 '+coords[0][1]+' H0.5'
  for(let i=1;i<n;i++)line+=` C${i} ${coords[i-1][1]} ${i} ${coords[i][1]} ${coords[i].join(' ')}`
  line+=' H'+n
  const paging=(dir,t)=>`<button type="button" data-page="${dir}" aria-label="${dir<0?'이전':'다음'} ${unit==='y'?'10년':'1년'}" ${t==null?'disabled':''}>${icon(dir<0?'left':'right')}</button>`
  const pan=dir=>`<button type="button" data-pan="${dir}" aria-label="대운 그래프 ${dir<0?'이전':'다음'} 구간">${icon(dir<0?'left':'right')}</button>`
  const nav=unit==='d'?pan(-1)+pan(1):paging(-1,prev)+paging(1,next)
  return `<div class="ltRange"><strong>${title}</strong>
      <span class="ltKey"><i>길</i> · <i>평</i> · <i>흉</i></span>
      <div class="arrows">${nav}</div></div>
    <div class="ltBox">
      <div class="ltAxis" aria-hidden="true">${[100,75,60,40,25,0].map(v=>`<span style="top:${y(v)/1.2}%">${v}</span>`).join('')}<small>점수</small></div>
      <div class="ltRail" tabindex="0" role="group" aria-label="${caption} ${units[unit]} 추이">
        <div class="ltPlot" style="--num:${n};min-width:${n*74}px">
          <svg aria-hidden="true" viewBox="0 0 ${n} 120" preserveAspectRatio="none">
            <defs><linearGradient id="ltShade" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".22"/><stop offset="1" stop-color="currentColor" stop-opacity=".01"/></linearGradient></defs>
            <path d="${line} V120 H0 Z" fill="url(#ltShade)"/>
            <path d="${line}" stroke="currentColor" stroke-width="2.5" vector-effect="non-scaling-stroke" fill="none"/>
          </svg>
          ${points.map(p=>`<button type="button" data-ltime="${p.start}" ${select(p.active)} data-side="${tone(p.score)}"
            aria-label="${p.title} ${unit==='m'?'':flowSeason(p.p).name+' '}${p.score}점 ${grade(p.score)}" title="${p.title} · ${span(p)}${unit!=='m'&&ctx.adjust?' · 조후 전 '+p.baseline+'점':''}"
            style="--at:${y(p.score)/1.2}%">
            <i><b class="${p.score>88?'ltBelow':''}">${p.score}</b></i>
            <span>${p.label}<small>${p.sub}${within(p,now)?' · 현재':''}</small></span></button>`).join('')}
        </div>
        ${band}
      </div>
    </div>
    <p class="ltNote">${clock[unit]} 그래프를 좌우로 넘기고 점을 누르면 구간 시작으로 이동합니다. 연결선은 점수의 증감만 보여줍니다.</p>`
}

// A step, not a smoothed interpolation: on a change date both stems can apply.
function monthDetail(p,t){
  const grid=p.parts.map(x=>'minmax(112px,'+percent(x,p)+'fr)').join(' ')
  const track=p.pieces.map(x=>{
    const at=100*(x.start-p.start)/(p.end-p.start)
    const label=`${x.qi.kind} ${readStem(x.qi.stem)} · ${Math.round(x.value)}점 · ${span(x)}`
    return `<button type="button" data-ltime="${x.start}" ${select(within(x,t))} aria-label="${label}" title="${label}"
       data-side="${tone(Math.round(x.value))}" style="left:${at}%;width:${percent(x,p)}%;--score:${x.value}%">
       <i></i>${percent(x,p)>8?`<span>${x.qi.kind}</span>`:''}</button>`
  }).join('')
  return `<div class="ltPhases">
    <div class="ltRange"><strong>${bk[p.p%12]}월(${branches[p.p%12]}) 안의 흐름</strong><span>지장간이 힘을 쓰는 순서</span></div>
    <div class="ltSteps" role="group" aria-label="지장간 구간별 점수">${track}</div>
    <div class="ltParts" style="grid-template-columns:${grid}">
      ${p.parts.map(x=>`<button type="button" data-ltime="${x.start}" ${select(within(x,t))} title="${span(x)}">
        <strong>${x.qi.kind} · ${readStem(x.qi.stem)} ${stems[x.qi.stem]}</strong>${score(x)}
        <small>${dateStr(x.start).slice(5)} ${timeStr(x.start)}부터</small></button>`).join('')}
    </div>
    <p class="ltNote">선의 길이는 실제 기간, 높이는 그때의 점수입니다. 선을 누르면 해당 시점의 풀이와 달력이 바뀝니다. 대운 전환이 겹치면 한 단계 안에서도 점수가 바뀔 수 있습니다.</p>
  </div>`
}
const plusMinus=v=>v>0?'도움':v<0?'부담':'중립'
function reading(ctx,segment){
  const a=segment.layers.at(-1),{stem,share,force,branch,below,qi}=a
  const s=a.p%10,subject=ctx.lens?.subject??topics[ctx.topic][1]
  const detail=qi?qi.kind+' '+readStem(below):'지지의 본기 '+readStem(below)
  const major=Math.abs(a.top)>=Math.abs(a.lower)?stem:branch
  const about=roleMeaning[roles.indexOf(major.name)]
  const effect=stem.value===0?'이 분야에서 천간의 직접 기여는 0점입니다.':`천간이 강해질수록 ${stem.value<0?'감점':'가점'} 폭이 커집니다.`
  const factors=force.rows.filter((row,i)=>i===0||row.name.includes(' 본기 ')||row.name.startsWith('현재 ')||row.name.startsWith('세운 천간'))
  const how=major.value>0?'이 분야에 도움이 되는 쪽으로 봅니다.':major.value<0?'이 분야에 부담을 주는 쪽으로 봅니다.':'이 분야의 점수를 직접 바꾸지는 않습니다.'
  return `<div class="ltReading">
    <p>${subject}에서 눈여겨볼 십성은 <strong>${major.name}</strong>입니다. ${about}을 뜻하며, ${how}</p>
    ${ctx.lens?`<p>${ctx.lens.meaning}</p><p class="ltNote">${ctx.lens.limit}</p>`:''}
    ${segment.layers.map(l=>l.link?.rows.map(row=>`<p><b>${l.label} · ${row.name} ${signed(row.points)}점</b>　${row.why}</p>`).join('')??'').join('')}
    <p>${a.label}의 천간 <strong>${readStem(s)}(${stems[s]})</strong>에서 ${stem.name}(${plusMinus(stem.value)}), ${detail}에서 ${branch.name}(${plusMinus(branch.value)})의 작용을 봅니다. 이번 구간은 천간 ${share}%, 지지 ${100-share}%를 반영해요.</p>
    <p><b>천간의 힘 ${force.value}%</b> · 천간 배점에 ${fmt(force.value/100)}배를 적용했어요. ${effect}</p>
    <ul>${factors.map(row=>`<li><strong>${row.name} ${signed(row.points)}</strong> · ${row.why}</li>`).join('')}</ul>
  </div>`
}
function formula(layer){
  const {stem,branch,p,force,top,lower,share,weight,contribution,below,qi}=layer
  const name=layer.label+' '+ko(p)+' · '+(qi?qi.kind:layer.back?'후반':'전반')
  const line=(s,x)=>`<p>${readStem(s)} · ${x.name}　분야 ${signed(x.domain)}　격국 ${signed(x.frame)}　균형 ${signed(x.balance)} = ${signed(x.value)}</p>`
  return `<div class="ltLayer">
    <strong>${name}　${signed(contribution)}점</strong>
    ${line(p,stem)}${line(below,branch)}
    <div class="ltPower"><b>${stems[p%10]}의 힘 · 기본 80</b>${force.rows.map(row=>`<div><span>${row.name} ${signed(row.points)}</span>${row.why}</div>`).join('')}
      <b>합계 ${force.raw} → ${force.value}% 반영</b></div>
    <p>천간 ${stem.value} × ${force.value}% × ${share}% = ${fmt(top)}　지지 ${branch.value} × ${100-share}% = ${fmt(lower)}</p>
    ${layer.link?.rows.map(x=>`<p>${x.name} ${signed(x.points)}점 · ${x.why}</p>`).join('')??''}
    <p>(${fmt(top)} ${delta(lower)}${layer.link?' '+delta(layer.link.points):''}) × ${weight}% = ${signed(contribution)}점</p>
  </div>`
}
function air(v,i){
  return Math.abs(v)<=0.25?'중간':(i===0?(v<0?'차가움':'따뜻함'):(v<0?'습함':'건조함'))
}
function climateReading(ctx,current,p){
  const {rows,axes,points}=current.climate
  const direction=points>0?'원국의 치우침이 줄어요.':points<0?'원국의 치우침이 커져요.':'합산한 점수 변화는 없어요.'
  const phrase=a=>a.change>0.000001?'완화':a.change<-.000001?'심화':'유지'
  return `<section class="ltClimate">
    <div>${rows.map(r=>`<span data-season="${r.index}">${r.label} ${r.pillar} · ${r.name} (${r.group})</span>`).join('')}
    <strong>${ctx.adjust?'조후 반영':'조후 미반영'} ${ctx.adjust?signed(points)+'점':''}</strong></div>
    <p>${rows.map(r=>r.label+'은 '+r.meaning).join(', ')}입니다. 계절은 활동 성향을 나타내며, 길흉은 원국과의 조화를 따로 봅니다.</p>
    <div class="ltAir">${axes.map((a,i)=>`<div><b>${i?'조습':'한난'}</b> · ${phrase(a)}
      <small>${air(a.before,i)} ${fmt(a.before)} → ${air(a.after,i)} ${fmt(a.after)}</small></div>`).join('')}</div>
    <p>${direction} ${ctx.adjust?`이 구간은 조후 전 ${fmt(Math.max(0,Math.min(100,current.base)))}점에서 ${fmt(current.value)}점이 됩니다.`:`조후를 켜면 이 구간에 ${signed(points)}점을 적용합니다.`}
    ${p.pieces.length>1?`그래프는 전체 기간의 평균입니다. 조후 전 ${p.baseline}점 · 현재 ${p.score}점.`:''}</p>
  </section>`
}
function climateMath(ctx,x){
  const pair=a=>a.map(fmt).join(' / ')
  return `<div class="ltLayer"><strong>계절과 조후 · 한난 / 조습 순서</strong>
    <p>왼쪽은 차가움(−)과 따뜻함(+), 오른쪽은 습함(−)과 건조함(+)입니다. 각각 −0.25~+0.25를 중간 범위로 봅니다.</p>
    <p>원국 가중평균 ${pair(ctx.climate.vector)} · 월지는 3배, 나머지는 1배입니다. 시각 미상은 시주를 빼고 계산합니다.</p>
    <p>${ctx.climate.rows.map(r=>r.name+' ('+pair(r.vector)+') ×'+r.weight).join(' · ')}</p>
    ${x.rows.map(r=>`<p>${r.label} ${r.pillar} · 천간 (${pair(r.stem)}) × 30% + 지지 (${pair(r.branch)}) × 70% = (${pair(r.vector)}) · 운 비중 ${r.weight}%</p>`).join('')}
    <p>합산한 운 (${pair(x.flow)})의 절반을 원국에 더합니다. 각 축에서 중간 범위를 벗어난 거리의 감소량을 봅니다.</p>
    ${x.axes.map((a,i)=>`<p>${i?'조습':'한난'}　${fmt(a.before)} → ${fmt(a.after)} · 감소량 ${signed(a.change)}</p>`).join('')}
    <p>(${fmt(x.axes[0].change)} ${delta(x.axes[1].change)}) × 5 ≈ ${fmt(x.raw)} → 반올림 후 ±8점 한도 · ${ctx.adjust?signed(x.points)+'점 반영':'조후 꺼짐 · 0점 반영'}</p>
  </div>`
}
function breakdown(ctx,selected,current,unit){
  const {ratio,natal}=ctx
  const weights=selected.pieces.map(x=>`<button type="button" data-ltime="${x.start}" ${select(x===current)}>
      <span>${stamp(x.start)}${x.qi?' · '+x.qi.kind:''}</span><span>${fmt(x.value)}점 × ${fmt(percent(x,selected))}%</span></button>`).join('')
  return `<details data-luck-info="why"><summary>점수는 어떻게 나왔나요? ${icon('down')}</summary>
    <p>${selected.title} · ${span(selected)}</p>
    ${selected.pieces.length>1?`<p>각 구간의 점수에 실제 시간 비율을 곱해 더하면 ${fmt(selected.value)}점입니다. 행을 누르면 그 시점의 산식을 볼 수 있습니다.</p><div class="ltMix">${weights}</div>`:''}
    <h4>선택 구간 · ${span(current)}</h4>
    <p>일간을 돕는 기운의 비율은 ${ratio}%로, ${ratio<35?'비겁·인성에 가점':ratio>55?'식상·재성·관성에 가점':'균형 보정 없음'}입니다. 월지의 주된 격은 ${natal.title}입니다.</p>
    ${current.layers.slice().reverse().map(formula).join('')}
    ${current.climate?climateMath(ctx,current.climate):''}
    <h4>기본 50 ${current.layers.map(l=>delta(l.contribution)).join(' ')}${ctx.adjust?' '+delta(current.climate.points)+'(조후)':''} ≈ ${fmt(current.raw)} → ${Math.round(current.value)}점</h4>
    <p>계산은 소수점을 유지하며 표시할 때만 반올림합니다. ${unit==='m'?'단계별 대표 점수는 그 단계의 시간 가중평균입니다.':''}</p>
  </details>`
}
function policy(ctx,chukDays){
  return `<details data-luck-info="policy"><summary>고전의 원칙과 윤하의 배점 ${icon('down')}</summary>
    <p><a href="https://zh.wikisource.org/zh-hant/三命通會/卷二#論大運" target="_blank" rel="noreferrer">《삼명통회》 권2 ↗</a>에서 대운의 지지를 중시하는 관점과 <a href="https://www.kaucim.ai/bazi/ziping-zhenquan/lun-xing-yun" target="_blank" rel="noreferrer">《자평진전》 논행운 ↗</a>에서 원국과 운을 함께 보는 원칙을 참고했습니다.</p>
    <p>아래의 세분법과 수치는 비교를 위해 윤하에서 정했습니다. 실제 사건의 확률을 나타내지 않으며, 특수격·합화·정밀 용신 판정은 다루지 않습니다.</p>
    <p>대운은 전반과 후반에 천간 대 지지를 각각 60:40, 30:70으로 봅니다. 세운은 65:35, 35:65입니다. 월운은 월간 70%와 현재 지장간 30%입니다. 축월의 계수는 달력과 같은 ${chukDays}일입니다.</p>
    <p>대운 단독은 100%, 세운에서는 대운 30%와 세운 70%, 월운에서는 대운 10%와 세운 25%와 월운 65%입니다. 첫 대운 진입 전에는 대운 몫을 해당 세운 또는 월운에 더합니다.</p>
    <p>천간의 힘은 80에서 출발해 통근·설기·생극과 상위 운을 반영하고 20~160%로 제한합니다. 합과 충은 일반 극보다 먼저 한 번만 셉니다. 월간에는 세운 천간의 작용을 전부, 대운 천간의 작용을 절반 반영합니다.</p>
    <p>일간을 뺀 천간과 각 지지를 한 자리씩 세고 월지는 두 자리로 셉니다. 지장간은 여기부터 30·70 또는 20·20·60%로 나눕니다. 비겁과 인성이 35% 미만이면 이들에 +9, 나머지에 −9, 55% 초과면 반대로 적용합니다. 격국 보정은 월지 주격의 십성에 따라 돕거나 방해하는 역할에 ±7점입니다.</p>
    ${ctx.climate?`<p><a href="https://zh.wikisource.org/zh-hant/滴天髓/16" target="_blank" rel="noreferrer">《적천수》 한난론 ↗</a>과 <a href="https://caipu.donglishuzhai.net/chapter/3727.html" target="_blank" rel="noreferrer">《자평진전》 논용신배기후득실 ↗</a>의 관점을 참고했습니다. 대운·세운에서 계절은 운의 지지로 정하며 실제 날씨나 반년의 계절과 구별합니다. 전후반 모두 같은 계절입니다. 조후는 격국·강약과 별개로 한 번만 가감합니다. 계절의 수치, 중간 범위, 보정 한도는 윤하의 설정입니다.</p>`:''}
    ${ctx.lens?`<p>${ctx.lens.title} · ${ctx.lens.id==='family'?'<a href="https://zh.wikisource.org/zh-hant/滴天髓/38" target="_blank" rel="noreferrer">《적천수》 육친론 ↗</a>에서 연주와 월주를 살피는 관점을 참고했습니다. 운의 지지가 연지·월지와 충하면 각각 −8점, 육합이면 각각 +4점입니다.': '운의 천간·본기와 원국의 천간(일간 제외)·본기에서 '+({learn:'인성과 식상',exam:'식상과 관성',income:'식상과 재성'})[ctx.lens.id]+'이 서로 연결되면 해당 운에서 한 번만 +5점입니다.'} 이 배점은 윤하에서 정한 값으로, 각 운의 비중을 곱하기 전에 더합니다. 실제 기록은 계산에 사용하지 않습니다.</p>`:''}
    <h4>${topics[ctx.topic][0]}${ctx.lens?' · '+ctx.lens.title:''} · 일간 기준 십성별 적용값</h4>
    <div class="ltWeights">${ctx.values.map(x=>`<div><b>${x.name} ${signed(x.value)}</b>분야 ${delta(x.domain)} · 격국 ${delta(x.frame)} · 균형 ${delta(x.balance)}</div>`).join('')}</div>
    <p>기본 50점에 기여도를 더해 0~100으로 제한합니다. 등급은 0 대흉, 10 흉, 25 소흉, 40 평, 60 소길, 75 길, 90 대길부터입니다.</p>
  </details>`
}

let unit='m',topic=0,collapsed=false,climate=true
const chosen={4:'family',5:'learn'}
const open=new Set()
export function showTrends(chart,t,chukDays,move){
  const host=document.getElementById('luckTrends')
  const left=host.querySelector('.ltRail')?.scrollLeft??0
  const options=unit==='m'?null:lenses[topic]
  const compute=lens=>series(chart,t,unit,topic,chukDays,{climate,lens})
  const state=collapsed?null:compute(chosen[topic])
  const name=topics[topic][0]+(options?' · '+(state?.ctx.lens?.title??'기존 배점'):'')
  const pick=(v,i)=>`<button type="button" data-ltopic="${i}" ${select(i===topic)}>${v[0]}</button>`
  function body(){
    const {ctx,selected:p,current}=state
    const active=p?.parts.find(x=>within(x,t))
    const year=season(t).year
    const choices=options?[...options,{id:'original',title:'기존 배점'}]:[]
    const switcher=options?`<div class="ltLenses" role="group" aria-label="${topics[topic][0]} 세부 항목">
      ${choices.map(x=>{
        const on=x.id===chosen[topic]
        const selected=on?p:p?compute(x.id).selected:null
        return `<button type="button" data-lens="${x.id}" ${select(on)}>${x.title}${selected?`<b data-side="${tone(selected.score)}">${selected.score}점</b>`:''}</button>`
      }).join('')}</div><p class="ltNote">${p?'선택한 기간의 점수입니다. ':''}각 항목을 누르면 그래프가 바뀝니다. 기존 배점에서 조후를 끄면 이전 점수와 비교할 수 있어요.</p>`:''
    return `<div class="ltTopics" role="group" aria-label="운의 분야">${topics.map(pick).join('')}</div>
      <div class="ltToolbar"><div class="ltUnits" role="group" aria-label="그래프 시간 단위">${Object.entries(units).map(([k,v])=>`<button type="button" data-lunit="${k}" ${select(unit===k)}>${v}<small>${modes[k]}</small></button>`).join('')}</div>
        ${unit==='m'?'':`<label class="glassSwitch">조후 반영<input type="checkbox" role="switch" data-climate ${climate?'checked':''}></label>`}</div>
      ${switcher}
      ${graph(state,unit,topic)}
      ${p?`<div class="ltHeadline"><div><span>${p.title} · ${name}${p.pieces.length>1?' 평균':''}</span>${score(p)}</div>
        <small>${span(p)} · 시작 시 만 ${age(chart.birth,p.start)}세</small>
        ${unit!=='m'?`<button type="button" class="outline" data-deeper>${unit==='d'?'세운':'월운'}으로 자세히 ${icon('right')}</button>`:''}
      </div>
      ${unit==='m'?monthDetail(p,t):''}
      <div class="ltFocus">
        ${p.pieces.length>1?`<strong>${active?active.qi.kind+' · '+readStem(active.qi.stem)+' 구간':'선택한 구간'}　${name} ${score({score:Math.round(current.value)})}</strong>`:''}
        ${p.pieces.length>1?`<small>${span(current)}</small>`:''}
        ${current.climate?climateReading(ctx,current,p):''}
        ${reading(ctx,current)}
      </div>
      ${breakdown(ctx,p,current,unit)}`:`<p class="ltNote">선택일은 첫 대운 전입니다. 위에서 대운을 선택하거나 세운·월운을 확인하세요.</p>`}
      ${policy(ctx,chukDays)}
      <p class="ltNote">윤하의 전통 해석 참고 지수 · 실제 성사 확률과 무관 · 한국 표준시${chart.a.unknown?' · 시주 제외, 대운 시작 추정':''}${year<1920||year>2028||unit==='d'?' · 1920~2028년 밖의 절기는 예측값':''}</p>`
  }
  host.innerHTML=`<div class="ltHeader"><h3>분야별 길흉 그래프</h3><button type="button" data-fold aria-expanded="${!collapsed}">${collapsed?'펼치기':'접기'} ${icon(collapsed?'down':'up')}</button></div>${collapsed?'':body()}`
  for(const el of host.querySelectorAll('details')){
    const key=el.dataset.luckInfo
    el.open=open.has(key)
    el.ontoggle=()=>{if(el.isConnected)el.open?open.add(key):open.delete(key)}
  }
  const rail=host.querySelector('.ltRail')
  if(rail){
    rail.scrollLeft=left
    revealTrend()
  }
  host.onchange=e=>{
    if(!e.target.matches('[data-climate]'))return
    climate=e.target.checked
    showTrends(chart,t,chukDays,move)
    host.querySelector('[data-climate]')?.focus({preventScroll:true})
  }
  host.onclick=e=>{
    const el=e.target.closest('button')
    if(!el)return
    const a=el.dataset
    let focus
    if('pan' in a){
      rail.scrollLeft+=Number(a.pan)*Math.max(74,Math.floor(rail.clientWidth/74-1)*74)
      return
    }
    if('fold' in a){collapsed=!collapsed;focus='[data-fold]'}
    else if('ltopic' in a){topic=+a.ltopic;focus='[data-ltopic][aria-pressed=true]'}
    else if('lens' in a){chosen[topic]=a.lens;focus='[data-lens][aria-pressed=true]'}
    else if('lunit' in a||'deeper' in a){
      unit=a.lunit??(unit==='d'?'y':'m')
      focus='[data-lunit][aria-pressed=true]'
    }else if('ltime' in a||'page' in a){
      const target=a.ltime!==undefined?+a.ltime:+a.page<0?state.prev:state.next
      const where=el.closest('.ltMix')?'.ltMix':el.closest('.ltParts')?'.ltParts':el.closest('.ltSteps')?'.ltSteps':'.ltRail'
      const position=rail.scrollLeft
      const old=host.getBoundingClientRect().top
      move(target)
      const panel=document.getElementById('luckTrends')
      if(a.ltime!==undefined){
        panel.querySelector('.ltRail').scrollLeft=position
        revealTrend()
      }
      const shift=panel.getBoundingClientRect().top-old
      if(Math.abs(shift)>1)window.scrollBy(0,shift)
      const page=a.page&&panel.querySelector('[data-page="'+a.page+'"]:enabled')
      if(!e.detail)(page||panel.querySelector(where+' [aria-pressed=true]'))?.focus({preventScroll:true})
      return
    }else return
    showTrends(chart,t,chukDays,move)
    if(!e.detail)host.querySelector(focus)?.focus({preventScroll:true})
    if('deeper' in a)host.scrollIntoView?.({block:'start'})
  }
}

export function revealTrend(){
  const rail=document.querySelector('#luckTrends .ltRail')
  const el=rail?.querySelector('[aria-pressed=true]')
  if(!el||!rail.clientWidth)return
  if(el.offsetLeft<rail.scrollLeft||el.offsetLeft+el.offsetWidth>rail.scrollLeft+rail.clientWidth)
    rail.scrollLeft=el.offsetLeft-(rail.clientWidth-el.offsetWidth)/2
}
