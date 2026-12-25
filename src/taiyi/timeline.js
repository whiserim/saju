import {annual,title} from './engine.js'
import {judge,labels,meanings,signed} from './score.js'
import {heading,events,source} from './learn.js'
import {mark} from './plate.js'

const cache=new Map()
export function yearly(year){
  const c=annual(year)
  if(!cache.has(c.ju))cache.set(c.ju,judge(c))
  return {...cache.get(c.ju),c}
}
export function bounds(year,size){
  const start=Math.max(1400,Math.min(2500-size,year-Math.floor(size/2)))
  return [start,start+size-1]
}
export function graph(first,last,year,lines,markers=[],id='era'){
  const xp=y=>100*(y-first)/(last-first),px=xp(year)
  const paths=lines.map(([label,color,values])=>{
    let gap=true,d=''
    const points=[]
    values.forEach((v,i)=>{
      if(v==null){gap=true;return}
      const x=+(10*xp(i+first)).toFixed(3),y=200-v*2
      d+=(gap?'M':'L')+x+' '+y
      if(gap&&values[i+1]==null)points.push(`<circle cx="${x}" cy="${y}" r="3" fill="${color}"/>`)
      gap=false
    })
    return `<path d="${d}" stroke="${color}" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>${points.join('')}`
  }).join('')
  return `<div class="tyGraph"><div class="tyAxis"><span>100</span><span>50</span><span>0</span></div>
    <div class="tyPlot">
      <svg viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true" fill="none">${paths}</svg>
      ${markers.map(([y])=>`<i class="tyFlag" style="left:${xp(y)}%"></i>`).join('')}
      ${px<0||px>100?'':`<i class="tyCursor" style="left:${px}%"></i>
      ${lines.map(([,color,v])=>v[year-first]==null?'':`<i class="tyDot" style="left:${px}%;top:${100-v[year-first]}%;background:${color}"></i>`).join('')}
      <b class="tyYear" style="left:clamp(25px,${px}%,100% - 25px)">${year}</b>`}
      <button class="tyCover" tabindex="-1" data-ty="graph" data-first="${first}" data-last="${last}" aria-label="그래프 위치로 연도 선택"></button>
    </div><div class="tyEnds"><span>${first}년</span><span>${last}년</span></div>
    <input type="range" data-tfield="${id}" aria-label="${id==='era'?'시대 흐름':'명식 비교'} 연도" min="${first}" max="${last}" value="${year}">
   </div>`
}
const jump=(y,label)=>`<button data-ty="year" data-val="${y}">${label}</button>`
export function timeline({span:[first,last],metric:k,history},year){
  const x=yearly(year),m=x.metrics,series=Array.from({length:last-first+1},(_,i)=>yearly(first+i).metrics[k])
  const nearby=history?events.filter(([y])=>first<=y&&y<=last):[]
  const event=events.find(([y])=>y===year)
  const size=last-first+1,peak=Math.max(...series),low=Math.min(...series)
  const diff=m[k]-yearly(year-1).metrics[k]
  return `<div class="tyRow"><h2>시대의 흐름</h2><select data-tfield="metric" aria-label="그래프 지표">${Object.entries(labels).map(([v,l])=>`<option value="${v}" ${k===v?'selected':''}>${l}</option>`).join('')}</select></div>
    <p>연계로 본 ${labels[k]}입니다. ${meanings[k]}</p>
    <div class="tyRow">
      <div class="tyChips">${[10,30,100,500].map(n=>`<button data-ty="span" data-val="${n}" aria-pressed="${n===size}">${n}년</button>`).join('')}</div>
      <form id="tyYears"><input type="number" name="first" aria-label="시작 연도" min="1400" max="2498" required value="${first}"> ~
       <input type="number" name="last" aria-label="끝 연도" min="1401" max="2499" required value="${last}">
       <button type="submit">기간 적용</button></form>
    </div>
    <div id="tySpanError" role="alert"></div>
    <div class="tyRow"><h3>${year}년 · ${labels[k]} ${m[k]} <small>전년 대비 ${signed(diff)}</small></h3>
    <label><input type="checkbox" data-tfield="history" ${history?'checked':''}> 역사 기록</label></div>
    ${graph(first,last,year,[[labels[k],'var(--tyBlue)',series]],nearby)}
    <div class="tyRow"><small>그래프를 누르거나 슬라이더로 이동하세요.${nearby.length?' 주황선은 기록이 있는 해입니다.':''}</small>
      <div class="tyChips">${jump(first+series.indexOf(peak),'최고 '+peak)}${jump(first+series.indexOf(low),'최저 '+low)}</div></div>
    <div class="tyFocusYear">
      <div class="tyRow"><h3>${year}년 · ${heading(x)}</h3>${mark(m.overall)}</div>
      <p>${title(x.c)} · 주측 ${m.host}점 · 객측 ${m.guest}점 · ${x.lead}</p>
      ${history?event?`<h3>당시 기록 · ${event[1]}</h3><p>${event[2]} ${source(event[3],'기록 보기')}</p>
       <p>${year===2020?'당시 세계적인 위기가 있었지만 종합 지수는 '+m.overall+'점으로 나옵니다. 높은 지수가 현실의 위험을 배제하지 않는 사례입니다.':'한 해에는 성격이 다른 사건이 함께 생겨요. 이 사건 하나로 그해의 점수나 좋고 나쁨을 검증할 수는 없어요.'}</p>`:'<p>이 해에는 따로 고른 기록이 없어요. 아래에서 다른 해도 골라 보세요.</p>':''}
      <div class="tyChips">${[year-1,year,year+1].filter(y=>y>=1400&&y<=2499).map(y=>jump(y,y+'년 · '+yearly(y).metrics[k])).join('')}<button data-ty="yearBoard" data-val="${year}">이 해의 명반과 근거 ↑</button></div>
    </div>
    ${history?`<h3>기록이 있는 해로 이동</h3><div class="tyChips">${events.map(([y,n])=>jump(y,y+' '+n)).join('')}</div>`:''}
    <p class="tyNote">연계는 입춘 기준이며 같은 배치가 72년마다 반복됩니다. 기록은 계산에 쓰지 않습니다. 연도를 선택하면 위 명반도 해당 연도 7월 1일 정오로 이동합니다.</p>`
}
