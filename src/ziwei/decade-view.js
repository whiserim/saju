import {dateStr,DAY,age} from '../calendar.js'
import {icon} from '../chart.js'
import {hourLabel,palaceName} from './engine.js'
import {palaceLabel} from './patterns.js'
import {topics,bands,birthWeight,cycleWeight} from './decades.js'
import {grades,gradeFor} from './score.js'

const span=p=>dateStr(p.start)+' ~ '+dateStr(p.end-DAY)
const ages=p=>'만 '+[...new Set(p.ages)].join('~')+'세'
const options=[['overall','종합운'],['living','생활환경'],...topics.map(([key,label])=>[key,label])]
const mark=(d,key)=>d[key]?.value??d.areas.find(a=>a.key===key).value
const tag=n=>'data-grade="'+gradeFor(n)[3]+'"'
const title=d=>d.number+'대한 · '+d.period.stem
const inspect=(i,text,cl='')=>`<button type="button" data-z="inspect" data-i="${i}" class="${cl}">${text} ${icon('right')}</button>`
const link=(d,key)=>`data-z="decade" data-i="${d.number}" aria-pressed="${d.number===key}"`
// Equal scores stay level. Horizontal tangents keep every span between its
// measured endpoints. The connecting strokes are never used to obtain a score.
function trend({b,cycles,field},active,current){
  const label=options.find(([k])=>k===field)[1]
  const start=cycles[0].period.start,end=cycles.at(-1).period.end
  const pos=t=>100*(t-start)/(end-start)
  const today=cycles.find(d=>present(d,current))
  const points=cycles.map(d=>{
    const p=d.period,left=pos(p.start),right=pos(p.end),v=mark(d,field)
    return {d,p,v,left,width:right-left,x:(left+right)/2,y:100-v}
  })
  let path=`M0 ${points[0].y} H${points[0].x}`
  for(let i=1;i<points.length;i++){
    const a=points[i-1],z=points[i]
    path+=` C${z.left} ${a.y} ${z.left} ${z.y} ${z.x} ${z.y}`
  }
  path+=' H100'
  const line=`<path d="${path}" fill="none" stroke="currentColor" stroke-width="2.75" vector-effect="non-scaling-stroke"/>`
  const box='viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"'
  const bounds=grades.map(([lo,name,,tone],i)=>{
    const hi=i?grades[i-1][0]:100
    return `<div data-grade="${tone}" style="top:${100-hi}%;height:${hi-lo}%"><b>${name}</b><span>${lo}</span></div>`
  }).join('')
  const readout=points.map(({d,p,v},i)=>{
    const diff=i?v-points[i-1].v:0
    const delta=!i?'첫 대한':diff===0?'직전과 같음':`직전보다 ${Math.abs(diff)}점 ${diff>0?'상승':'하락'}`
    return `<div data-i="${d.number}" ${tag(v)} ${d.number===active?'':'hidden'}>
      <strong>${label} ${v}점 · ${gradeFor(v)[1]}</strong><b>${delta}</b>
      <span>${title(d)} · ${ages(p)} · ${span(p)}</span></div>`
  }).join('')
  const jumpToday=today?`<button data-z="decade" data-i="${today.number}" data-date="${current}" title="${dateStr(current)} · ${title(today)}">${icon('today')}오늘 · 만 ${age(b.c.birth,current)}세</button>`:''
  return `<div class="zTrend" role="group" aria-label="대한별 ${label} 타임라인">
    <div class="zTrendTop">
      <div class="zTrendReadout">${readout}<div data-i="0" ${active?'hidden':''}>첫 대한을 선택해 흐름을 살펴보세요.</div></div>
      ${jumpToday}
    </div>
    <div class="zTrendBody">
      <div class="zTrendAxis" aria-hidden="true">${bounds}<small>만 나이<br>시작 연도</small></div>
      <div class="zPlotScroll">
        <div class="zTrendGrid">
          <div class="zTrendBands" aria-hidden="true">${bounds}</div>
          <svg class="zTrendLine" ${box}>
            <defs><linearGradient id="zFlowShade" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stop-color="currentColor" stop-opacity=".23"/>
              <stop offset="100%" stop-color="currentColor" stop-opacity="0"/>
            </linearGradient></defs>
            <path d="${path} V100 H0 Z" fill="url(#zFlowShade)"/>${line}
          </svg>
          ${today?`<div class="zTrendNow" style="left:${pos(current)}%" aria-hidden="true"></div>`:''}
          ${points.map(({d,p,v,left,width,y})=>`<button ${link(d,active)} ${tag(v)}
            aria-label="${title(d)} ${ages(p)} ${label} ${v}점 · ${gradeFor(v)[1]}${today===d?' · 현재':''}"
            style="left:${left}%;width:${width}%;--point:${y}%">
            <i class="${v>85?'zLowLabel':''}"><b>${v}</b></i>
            <span>${p.ages.join('~')}세<small>${p.first}</small></span>
          </button>`).join('')}
        </div>
      </div>
    </div>
    <div class="zTrendMini" role="group" aria-label="전체 흐름에서 대한 선택"><svg ${box}>${line}</svg>
      ${points.map(({d,left,width})=>`<button ${link(d,active)} aria-label="${d.number}대한으로 이동" tabindex="-1" style="left:${left}%;width:${width}%"></button>`).join('')}
    </div>
    <p>각 점은 한 대한의 점수입니다. 연결선은 대한 간 증감만 보여줍니다.${today?' 세로 점선은 오늘입니다.':''}</p>
  </div>`
}

function graph(cycles,key,active){
  const label=options.find(([k])=>k===key)[1]
  return `<div class="zPlotScroll" tabindex="0" aria-label="대한별 ${label} 그래프">
    <div class="zPlot">
      <div class="zAxis"><span>100</span><span>50</span><span>0</span></div>
      ${cycles.map(d=>{
        const v=mark(d,key),p=d.period
        return `<button ${link(d,active)} ${tag(v)} title="${title(d)} · ${span(p)}" aria-label="${title(d)} ${ages(p)} ${label} ${v}점">
          <span class="zBarSpace"><i style="height:${v}%"><b>${v}</b></i></span>
          <strong>${d.number}대한</strong><small>${p.ages.join('~')}세</small>
        </button>`
      }).join('')}
    </div>
  </div>`
}
function table(cycles,active){
  return `<div class="zTableWrap zDecTable" tabindex="0"><table aria-label="대한별 지수 비교">
    <thead><tr><th>대한 · 만 나이</th>${options.map(([,name])=>`<th>${name}</th>`).join('')}<th>변동성</th></tr></thead>
    <tbody>${cycles.map(d=>`<tr class="${active===d.number?'zNow':''}">
      <td><button ${link(d,active)}>${d.number}대한 · ${d.period.ages.join('~')}세</button></td>
      ${options.map(([key,label])=>{
        const v=mark(d,key)
        return `<td ${tag(v)}><button ${link(d,active)} data-field="${key}" aria-label="${d.number}대한 ${label} ${v}점">${v}</button></td>`
      }).join('')}<td>${d.overall.volatility.label}</td>
    </tr>`).join('')}</tbody>
  </table></div>`
}
function environment(b,d){
  const {living,areas,scores}=d
  const lines=living.segments.map(s=>{
    const terms=s.weights.map((weight,i)=>weight?areas[i].title+' '+areas[i].value+' × '+weight+'%':'').filter(Boolean)
    return `<div><strong>${ages(s)} · ${s.days}일</strong> <small>${span(s)}</small>
      <p>${terms.join(' + ')} = <b>${s.mark}점</b></p></div>`
  })
  return `<details class="zLife">
    <summary>생활환경 ${living.value}점 · 연령별 가중치와 영역별 산식</summary>
    <p>생활환경은 윤하가 제안한 연령별 관심 영역의 가중평균입니다. 실제 가정 형편·소득·취업 이력은 입력받지 않습니다. 종합운에 다시 더하지 않습니다.</p>
    <div class="zLifeTerms">${lines.join('')}
      <div><b>(${living.segments.map(s=>s.mark+' × '+s.days+'일').join(' + ')}) ÷ ${living.days}일 ≈ ${living.value}점</b></div>
    </div>
    <h4>영역별 구성</h4>
    <p>대한 궁별 최종 점수를 같은 비율로 평균해 반올림합니다. 신궁은 본명 위치를 따라가고 같은 자리와 겹치면 한 번만 셉니다. 궁을 누르면 해당 점수의 산식을 볼 수 있습니다.</p>
    <div class="zLifeFields">${areas.map(a=>`<div><strong>${a.title} ${a.value}</strong><div>
      ${a.unique.map(i=>{
        const name=palaceName(d.frame.palaces[i].name)
        const body=i===b.body&&a.names.includes('身宮')
        return inspect(i,(body?'신궁 · ':'')+name+' '+scores[i].value)
      }).join('')}</div><small>(${a.unique.map(i=>scores[i].value).join(' + ')}) ÷ ${a.unique.length} ≈ ${a.value}</small></div>`).join('')}</div>
    <h4>만 나이별 기본 가중치</h4>
    ${bands.map((band,j)=>`<p><b>${j===bands.length-1?band.from+'세 이상':band.from+'~'+(bands[j+1].from-1)+'세'}</b>　${band.weights.map((w,k)=>w?areas[k].title+' '+w+'%':'').filter(Boolean).join(' · ')}</p>`).join('')}
    <p>같은 대한에 두 연령대가 있으면 양력 생일을 경계로 날짜 수만큼 반영합니다. 직업·학업 등은 해당 궁의 상징을 비교하는 용도입니다.</p>
  </details>`
}
function selected(b,d,current,key){
  const {overall:x,period:p,frame}=d
  const name=palaceLabel(b.palaces[p.index])
  return `<div class="zDecHero" id="zDecSelected" tabindex="-1" ${tag(x.value)}>
    <div><p>${title(d)} · ${ages(p)}${current?' · 현재':''}${b.c.a.unknown?' · '+hourLabel(b.hour)+' 가정':''}</p>
      <h3>종합운 <strong>${x.value}점 · ${x.grade[1]}</strong>${x.mixed?'<span class="zMixed">길흉혼재</span>':''}</h3>
      <p>${span(p)}${p.last>2050?' · 천문 예측':''}</p>
      <p>대한 명궁은 본명 ${name}에 위치</p>
    </div>
    <div><p>본명 명궁 ${x.basis.value} × ${birthWeight}% + 대한 명궁 ${x.phase.value} × ${cycleWeight}%</p>
      <p>${x.combined}점 → <b>${x.value}점</b> · 변동성 ${x.volatility.label} (${x.volatility.count}/5)</p>
      ${inspect(frame.soul,'대한 상세 판정 근거','zDecExplain')}
    </div></div>
    <div class="zDomainGrid">${options.slice(1).map(([id,name])=>`<button data-z="domain" data-field="${id}" aria-pressed="${key===id}" ${tag(mark(d,id))}>
      <span>${name}</span><b>${mark(d,id)}</b></button>`).join('')}</div>
    ${environment(b,d)}`
}
export function decadeView(ctx,current){
  const {b,r,cycles,settings,layout,field}=ctx
  const decTable=layout==='table'
  const d=cycles.find(x=>x.period===r.period),n=d?.number??0
  const header=`<div class="zDecHeader"><h2>대한별 흐름</h2>`
  if(!settings.score)return header+`<button class="outline" data-z="enableScores">길흉 지수 보기</button></div><p class="caption">주성 밝기 모드에서는 길흉 점수가 숨겨집니다.</p>`
  return `${header}
    <div class="zDecControls">
      <select id="zField" aria-label="그래프의 비교 지표" ${decTable?'hidden':''}>${options.map(([id,name])=>`<option value="${id}" ${field===id?'selected':''}>${name}</option>`).join('')}</select>
      <div class="zMetric" role="group" aria-label="대한 비교 방식">
        <button data-z="layout" data-i="trend" aria-pressed="${layout==='trend'}">타임라인</button>
        <button data-z="layout" data-i="bars" aria-pressed="${layout==='bars'}">막대</button>
        <button data-z="layout" data-i="table" aria-pressed="${decTable}">비교표</button>
      </div>
    </div>
  </div>
  <p class="caption">대한을 선택하면 명반과 운 탐색이 함께 바뀝니다. 만 나이는 구간 양 끝 기준이며, 같은 나이에도 설날에 대한이 바뀔 수 있습니다. 2051년 이후는 천문 예측입니다.${b.c.a.unknown?' '+hourLabel(b.hour)+' 가정.':''}</p>
  ${decTable?table(cycles,n):layout==='bars'?graph(cycles,field,n):trend(ctx,n,current)}
  ${d?selected(b,d,present(d,current),field):'<div class="zEarly">선택한 날짜는 첫 대한 전인 동한입니다. 위에서 살펴볼 대한을 선택하세요.</div>'}
  <details class="zLife zMethod"><summary>삼합파 해석 기준과 윤하의 배점</summary>
    <p>종합운은 대한 명궁과 재백·관록·천이의 삼방사정을 중심으로 봅니다. 같은 이름의 본명 궁 ${birthWeight}%와 대한 궁 ${cycleWeight}%를 반영합니다. 대한의 사화는 대한 명궁 천간을 쓰고, 그 궁을 기준으로 열두 궁을 다시 배치합니다. 대한 중 하루를 옮겨도 점수는 같습니다.</p>
    <p>생년·대한 화기의 중첩과 대궁 충, 대한의 유동성, 격국의 성립·파격을 상세 근거에서 확인할 수 있습니다. 소한과 유년 이하의 작용은 대한 점수에서 제외했습니다. 2051년 이후 음력 경계는 천문 예측값입니다.</p>
    <p>윤하 지수 v2.0의 배점·한도·등급·연령 가중치는 자체 설계입니다. 전통 해석을 비교하기 위한 수치이며 실제 사건의 확률이나 경제 지표를 뜻하지 않습니다.</p>
    <p class="zRefs"><a href="https://zh.wikisource.org/zh-hant/紫微斗數全書/卷三" target="_blank" rel="noreferrer">자미두수전서 권3 ↗</a><a href="https://docs.iztro.com/zh_TW/learn/horoscope" target="_blank" rel="noreferrer">대한과 유년 해설 ↗</a><a href="https://docs.iztro.com/zh_TW/learn/mutagen" target="_blank" rel="noreferrer">사화 해설 ↗</a></p>
  </details>`
}
const present=(d,t)=>d.period.start<=t&&t<d.period.end
