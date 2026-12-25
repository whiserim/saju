import {DAY,dateStr,timeStr,parts,pad} from '../calendar.js'
import {bk} from '../rules.js'
import {ring,direction,first,until,floorDay} from './engine.js'
import {goals} from './guide.js'
import {grade,grades,choose} from './score.js'
import {place,tag,label,plain,juName} from './explain.js'
import {icon} from '../chart.js'
export const iso=t=>dateStr(t).replaceAll('.','-')
export const hourText=s=>timeStr(s.from)+'~'+(s.to%DAY===0?'24:00':timeStr(s.to))
export const opts=(pairs,chosen)=>pairs.map(([id,title])=>`<option value="${id}" ${id===chosen?'selected':''}>${title}</option>`).join('')
const score=v=>`<strong class="qScore" ${tag(v)}>${v}점 · ${label(v)}</strong>`
const weekday='일월화수목금토'
const wd=t=>weekday[new Date(t).getUTCDay()]
const clock=t=>dateStr(t)+' ('+wd(t)+') '+timeStr(t)
const arrow=(n,disabled,title)=>`<button data-q="step" data-n="${n}" aria-label="${title}" ${disabled?'disabled':''}>${icon(n>0?'right':'left')}</button>`
export function dateTools({t,page}){
  const month=page==='month',min=iso(first),max=iso(until-DAY),v=iso(t)
  return `<div class="qDates">
    ${arrow(-1,month?v.slice(0,7)===min.slice(0,7):v===min,month?'이전 달':'전날')}
    ${month?`<input aria-label="조회 월" type="month" id="qMonth" value="${v.slice(0,7)}" min="${min.slice(0,7)}" max="${max.slice(0,7)}">`:
    `<input id="qDate" aria-label="조회 날짜" type="date" min="${min}" max="${max}" value="${v}">
     <input id="qTime" aria-label="조회 시각" type="time" value="${timeStr(t)}">`}
    ${arrow(1,month?v.slice(0,7)===max.slice(0,7):v===max,month?'다음 달':'다음 날')}
    <button data-q="now" class="qNow">${icon('today')}${month?'이번 달':'현재'}</button></div>`
}
function compass(list,x,dir){
  return `<div class="qCompass">
    <div class="qRow"><h3>방위별 점수</h3><button data-q="dir" data-n="0" aria-pressed="${!dir}">자동 추천</button></div>
    <div class="qDial" role="group" aria-label="북쪽이 위인 방위 선택 나침반">
      <div class="qRings"></div><div class="qNeedle" style="--angle:${ring.indexOf(x.c.n)*45}deg"></div>
      <div class="qHub"><b>${direction[x.c.n]}</b>${ring.indexOf(x.c.n)*45}°</div>
      ${ring.map((n,i)=>{
        const a=choose(list,n),r=i*Math.PI/4
        return `<button data-q="dir" data-n="${n}" aria-label="${place(n)} ${a.value}점 ${label(a.value)}" aria-pressed="${n===x.c.n}" ${tag(a.value)}
          style="left:${50+40*Math.sin(r)}%;top:${50-40*Math.cos(r)}%"><span>${direction[n]}</span><b>${a.value}</b></button>`
      }).join('')}
    </div>
    <p class="qNote">출발지에서 목적지를 향한 방향을 누르면 고정됩니다. 위쪽이 북쪽입니다.</p>
  </div>`
}
export function overview(ctx,b,list,x,normal,slot,day){
  const {t,dir,goal,year,simple}=ctx,v=x.value
  const lead=list[0]
  const later=day.slots.filter(s=>s.from>=slot.to&&s.value>v).sort((a,b)=>b.value-a.value||a.from-b.from)[0]
  const hint=dir?'지정한 방위':v<60?'8방위 중 상대적 최고':'추천 방위'
  const alt=dir&&v<lead.value?`<button class="qLink" data-q="dir" data-n="${lead.c.n}">더 높은 후보 · ${place(lead.c.n)} ${lead.value}점 ${icon('right')}</button>`:''
  return `<section class="sheet qOverview">
    <div class="qIntro">
      <div class="qStamp">${clock(t)} · ${bk[b.hour%12]}시 · ${juName(b)} · ${b.term.name}</div>
      <h2>${goals[goal][0]} <span>· ${hint} ${place(x.c.n)}</span></h2>
      <div class="qHeadline" ${tag(v)}><strong>${v}<small>점</small></strong>
        <div><b>${label(v)}</b><span>${grades[grade(v)][2]}</span></div></div>
      <div class="qLevel" aria-label="7단계 길흉 등급">${grades.map((g,i)=>`<span ${tag(i===6?0:g[0])} class="${grade(v)===i?'on':''}">${g[1]}</span>`).reverse().join('')}</div>
      <p class="qNote">${hourText(slot)} 적용 · ${dir?'같은 방위의 시간대를 비교합니다.':'8방위 중 최고점입니다. 구간마다 방향이 바뀔 수 있어요.'}</p>
      ${year==null?'':`<div class="qPersonal"><b>일반 ${place(normal[0].c.n)} ${normal[0].value}점 → 개인 ${place(lead.c.n)} ${lead.value}점</b> · 각 최고점
       <p>${x.personalRow.why} 같은 ${place(x.c.n)}에서 일반 ${x.normal}점, 개인 ${v}점입니다.</p></div>`}
      ${x.raw>x.cap&&Math.round(x.raw)>x.cap?`<p class="qWarning">${x.caps.find(k=>k[1]===x.cap)[0]} 때문에 ${Math.round(x.raw)}점에서 ${x.cap}점으로 제한했습니다.</p>`:''}
      ${simple?plain(x):''}
      ${later?`<button class="qLater" data-q="slot" data-n="${later.from}">같은 날 더 높은 구간 · ${hourText(later)} ${place(later.n)} ${score(later.value)} ${icon('right')}</button>`:''}
      <div class="qInspect"><button class="qMain" data-q="detail" data-id="qAudit">왜 ${x.value}점인가요? ${icon('down')}</button>
      <button class="qLink" data-q="hours">시간대 비교 ${icon('down')}</button>
      ${alt||`<button class="qLink" data-q="detail" data-id="qBoard">원본 기문국 ${icon('down')}</button>`}</div>
    </div>
    ${compass(list,x,dir)}
  </section>`
}
export function chart(ctx,day){
  const {slots,avg,best}=day
  const low=slots.reduce((a,x)=>a.value<=x.value?a:x)
  const item=(s,title)=>`<button data-q="slot" data-n="${s.from}">${title}　${hourText(s)} · ${direction[s.n]}　${score(s.value)}</button>`
  return `<section class="sheet qHours">
    <div class="qRow"><h2>시간대별 흐름</h2><span>${goals[ctx.goal][0]} · ${ctx.dir?place(ctx.dir)+' 고정':'방위 자동'} · 하루 평균 ${avg}점</span></div>
    <p class="qNote">시간을 누르면 그 구간의 풀이가 열립니다. 자시는 날짜 양 끝에 나눠 표시하고, 절기가 바뀌면 같은 시진도 나눕니다.</p>
    <div class="qScroll">
    <div class="qBars" style="--cols:${slots.length}">
      ${slots.map(s=>`<button data-q="slot" data-n="${s.from}" aria-pressed="${s.from<=ctx.t&&ctx.t<s.to}" ${tag(s.value)}
        aria-label="${hourText(s)} ${place(s.n)} ${s.value}점 ${label(s.value)}" title="${hourText(s)} · ${s.term} · ${bk[s.hour%12]}시">
        <span class="qBar"><i style="height:${s.value}%"><b>${s.value}</b></i></span>
        <strong>${timeStr(s.from)}</strong><small>${bk[s.hour%12]}시 · ${direction[s.n]}</small></button>`).join('')}
    </div></div>
    <div class="qExtremes">${item(best,'최고')+item(low,'최저')}</div>
  </section>`
}
export function activities(ctx,xs){
  const sort=xs.filter(item=>item.g!==0).sort((a,b)=>b.value-a.value)
  const top=sort.filter(item=>item.value>=60).slice(0,3),bottom=sort.filter(item=>item.value<40).reverse().slice(0,3)
  const names=arr=>arr.map(item=>goals[item.g][0]).join(' · ')||'해당 없음'
  return `<section class="sheet qActivities">
    <h2>이 시간에 어울리는 일</h2>
    <p class="qNote">${ctx.dir?place(ctx.dir)+'을 기준으로 비교합니다.':'각 목적에 가장 잘 맞는 방향을 함께 표시합니다.'} 항목을 선택하면 위에서 자세히 볼 수 있습니다.</p>
    <p class="qPicks"><b>추천</b> ${names(top)}　<b>주의</b> ${names(bottom)}</p>
    <div>${xs.map(x=>`<button data-q="goal" data-n="${x.g}" aria-pressed="${ctx.goal===x.g}">
      <b>${goals[x.g][0]}</b> <small>${direction[x.c.n]}</small>${score(x.value)}</button>`).join('')}</div>
  </section>`
}
export function calendar(ctx,days,today){
  const offset=new Date(days[0].start).getUTCDay()
  return `<section class="sheet qCalendar">
    <div class="qRow"><h2>${parts(ctx.t).month}월 · ${goals[ctx.goal][0]}</h2><span>${ctx.dir?place(ctx.dir)+' 고정':'각 구간의 최고 방위'} · 한국 표준시</span></div>
    <p class="qNote">큰 숫자는 하루 평균입니다. 구간의 실제 길이만큼 반영합니다. 아래는 최고점과 시작 시각·방위, 60점 이상인 구간 수입니다. 날짜를 누르면 최고 구간으로 이동합니다.</p>
    <div class="qMonth">${[...weekday].map(x=>`<b>${x}</b>`).join('')}
    ${days.map(({start,avg,best,good,slots},i)=>`<button data-q="day" data-n="${best.from}" ${i?'':'style="grid-column:'+(offset+1)+'"'}
      ${tag(avg)} ${floorDay(ctx.t)===start?'aria-pressed="true"':''} ${floorDay(today)===start?'aria-current="date"':''}
      aria-label="${dateStr(start)} 평균 ${avg}점 최고 ${best.value}점 ${hourText(best)} ${place(best.n)} 길한 구간 ${good}개">
      <span>${i+1}${floorDay(today)===start?' · 오늘':''}</span><strong>${avg}<small> ${label(avg)}</small></strong>
      <b>↑ ${best.value}</b><small>${timeStr(best.from)} ${direction[best.n]}</small><small>길 ${good}/${slots.length}</small>
    </button>`).join('')}</div>
    <p class="qNote">동점이면 긴 구간, 그다음 빠른 시각이 먼저입니다. 월별 색상은 평균 등급입니다.</p>
  </section>`
}
export function finder(ctx,rows){
  const s=ctx.query
  const timeOptions=last=>Array.from({length:24},(_,i)=>[i+last,pad(i+last)+':00'])
  const focus=ctx.dir?place(ctx.dir)+' 고정':'방위 자동'
  return `<section class="sheet qSearch">
    <div class="qRow"><h2>길일·길시 찾기</h2><span>${goals[ctx.goal][0]} · ${focus}</span></div>
    <p class="qNote">시작일과 종료일을 포함해 최대 90일을 비교합니다. 시간 조건은 매일 적용하며 공휴일은 요일로만 구분합니다.</p>
    <form id="qFind">
      <label>시작일<input name="start" type="date" min="${iso(first)}" max="${iso(until-DAY)}" value="${iso(s.start)}" required></label>
      <label>종료일<input name="end" type="date" min="${iso(first)}" max="${iso(until-DAY)}" value="${iso(s.end)}" required></label>
      <label>시작 시각<select name="lo">${opts(timeOptions(0),s.lo/60)}</select></label>
      <label>끝 시각<select name="hi">${opts(timeOptions(1),s.hi/60)}</select></label>
      <label>요일<select name="week">${opts([['all','전체'],['work','평일'],['rest','주말']],s.week)}</select></label>
      <button class="qMain" type="submit">${icon('search')}길시 찾기</button>
      <label class="glassSwitch qFuture">지금부터만 검색<input type="checkbox" name="future" role="switch" ${s.future?'checked':''}></label>
    </form>
    <div id="qResults" aria-live="polite">
    ${rows===null?'<p>원하는 조건을 정하고 길시 찾기를 누르세요.</p>':
    !rows.length?'<p>조건에 해당하는 구간이 없습니다. 요일이나 기간을 바꾸거나 ‘지금부터만 검색’을 꺼 보세요.</p>':
    `<h3>상위 ${Math.min(5,rows.length)}개 후보 · ${rows.length}개 구간 비교</h3>
    <p class="qNote">${rows[0].value<60?'선택한 조건에 소길 이상의 구간이 없습니다. 상대적인 순서만 참고하세요. ':''}점수가 같으면 시간이 긴 구간, 그다음 이른 구간을 먼저 표시합니다. 행을 누르면 시작 시각을 기준으로 풀이를 봅니다.</p>
    <div class="qHits">${rows.slice(0,5).map((s,i)=>`<button data-q="hit" data-n="${s.from}"><i>${i+1}</i><b>${dateStr(s.from)} (${wd(s.from)})</b><span>${hourText(s)}</span>
      <span>${place(s.n)}</span>${score(s.value)}${icon('right')}</button>`).join('')}</div>`}</div>
  </section>`
}
