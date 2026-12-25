import {pad,dateStr,age,kstNow,timeStr} from './calendar.js'
import {stems,branches,sk,bk,hidden,root,names,elements,be,se,ko,god,phase,sound,twelveStar,stars,relations,pattern,transitRelations} from './rules.js'
import {interpret} from './na-eum.js'
export const icons={
 copy:'M10 8h9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2ZM15 5V4a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h.5',
 expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
 shrink:'M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4',
 up:'M6 15l6-6 6 6',
 moon:'M20.9 13.2A9.1 9.1 0 0 1 10.8 3.1 9 9 0 1 0 20.9 13.2Z',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6M12 7v.5',
 compare:'M3 5h7v14H3zM14 5h7v14h-7z',
 folder:'M2 6q0-2 2-2h5l2 3h9q2 0 2 2v9q0 2-2 2H4q-2 0-2-2zM2 10h20',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
 settings:'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
 down:'M6 9l6 6 6-6',close:'M5 5l14 14M19 5L5 19',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',
 save:'M5 4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-7-5-7 5z',
 download:'M12 3v12M6 10l6 6 6-6M3 15v5h18v-5',upload:'M12 16V3M6 9l6-6 6 6M3 15v5h18v-5',
 today:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 1v5M12 18v5M1 12h5M18 12h5M12 12h.1',
 check:'M4 12l5 5L20 6'
}
export const icon=k=>`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[k]}"/></svg>`
export const label=c=>dateStr(c.birth)+' · '+(c.a.unknown?'시간 미상':timeStr(c.wall))+' · '+(c.a.sex==='M'?'남성':'여성')
export const escapeText=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
export const recordLabel=c=>(c.a.name?escapeText(c.a.name)+' · ':'')+label(c)
export const summary=c=>(c.a.clock==='legal'?'한국 법정시':c.a.clock==='fixed'?'UTC+9 고정':'진태양시 '+c.a.longitude+'°')+' · '+(c.a.roll?'23시':'자정')+' 일주 변경'+(c.a.fold?' · 중복 후순위':'')
export const ageText=(c,t)=>age(c.birth,t)<0?'출생 전':'만 '+age(c.birth,t)+'세'
export const lunarText=l=>l?'음력 '+l.year+'.'+(l.isLeapMonth?'윤':'')+pad(l.month)+'.'+pad(l.day):''
export const pair=i=>`<b class="han e${se(i)}">${stems[i%10]}</b><b class="han e${be(i)}">${branches[i%12]}</b>`
export const naeumVisible=()=>document.documentElement.dataset.naeum!=='off'
export const natSound=i=>`<span class="tone e${elements.indexOf(sound(i).at(-1))}">${sound(i)}</span>`
function tile(i,upper,marker=''){
  const j=upper?i%10:i%12, e=upper?se(i):be(i)
  return `<div class="tile e${e} ${marker}" ${marker?'title="'+(upper?'일간':'월지')+'"':''}><strong class="han">${(upper?stems:branches)[j]}</strong><div>${(upper?sk:bk)[j]}<small>${j%2?'음':'양'}${elements[e]}</small></div></div>`
}
function patterns(c){
  const {main,sub,branch,reason}=pattern(c)
  const entry=(a,title)=>`<div class="pat"><b>${title}</b><strong>${a.title}</strong><span>${a.qi} ${a.char}(${a.reading}) · ${a.relation}${a.places.length?' · '+a.places.join('·')+' 투간':' · 미투간'}</span></div>`
  return `<section class="patterns"><h3>월지 격국 <small>${branch}월 · ${reason}</small></h3>
  ${entry(main,'주')}${sub.length?sub.map(a=>entry(a,'부')).join(''):'<div class="pat"><b>부</b><span>그 외 투간된 지장간 없음</span></div>'}
  ${c.a.unknown?'<small>시각 미상으로 시간의 투간은 제외했습니다.</small>':''}</section>`
}
function stepper(p,compact=false){
  const step=dir=>{
    const label=(compact?'관계표 · ':'')+(dir>0?'다음 ':'이전 ')+p.name
    return `<button type="button" data-period="${p.key}" data-dir="${dir}" title="${label}" aria-label="${label}" ${(dir>0?p.next:p.prev)?'':'disabled'}>${icon(dir>0?'up':'down')}</button>`
  }
  return `<div class="stepper">${step(1)}${step(-1)}</div>`
}
function periodHeading(p){
  return `<th scope="col" data-slot="${p.key}" data-value="${p.value}" title="${p.range}">
    <div class="periodHeading"><div><b>${p.name} <small>${p.index===null?'':ko(p.index)}</small></b>
    <span>${p.label}</span><small>${p.sub}</small></div>
    ${stepper(p)}</div>
  </th>`
}
function pillars(c,periods){
  const cols=periods?periods.map(p=>p.index):c.cols
  const row=(name,render,cls='')=>`<tr class="${cls}"><th scope="row">${name}</th>${cols.map((i,k)=>i===null?'<td class="dim">—</td>':`<td>${render(i,k)}</td>`).join('')}</tr>`
  const heads=periods?periods.map(periodHeading):names.map((n,k)=>`<th scope="col" class="${c.cols[k]===null?'dim':''}">${n} <small>${c.cols[k]===null?'미상':ko(c.cols[k])}</small></th>`)
  return `<table aria-label="${periods?'선택한 월운 세운 대운':'사주 원국'}" class="chart ${periods?'periodChart':'natalChart'}"><thead><tr><th scope="col">${periods?'운':'원국'}</th>${heads.join('')}</tr></thead>
  <tbody>${row('십성',(i,k)=>!periods&&k===1?'<em>일간</em>':god(c.day,i))}
  ${row('천간',(i,k)=>tile(i,true,!periods&&k===1?'dayMaster':''),'tiles')}
  ${row('지지',(i,k)=>tile(i,false,!periods&&k===2?'monthBranch':''),'tiles')}
  ${row('십성',i=>god(c.day,root(i%12)))}
  ${row('지장간',i=>[...hidden[i%12]].map(s=>`<b title="${sk[stems.indexOf(s)]} · ${god(c.day,stems.indexOf(s))}" class="han e${se(stems.indexOf(s))}">${s}</b>`).join(' '),'hiddenStems')}
  ${row('십이운성',i=>phase(c.day,i))}
  ${row('납음오행',natSound,'naeum')}
  ${row('연지 신살',i=>twelveStar(c.cols[3],i))}
  ${row('일지 신살',i=>twelveStar(c.day,i))}
  ${row('기타 신살',i=>stars(c,i).join('<br>')||'—','extra')}</tbody></table>`
}
const legend='<div class="key"><span>일간</span><span>월지</span></div>'
export const table=c=>pillars(c)+legend+patterns(c)
export function links(rows){
  return rows.length?`<div class="links">${rows.map(([a,b,d])=>`<div><strong class="han">${a}</strong><b>${b}</b><small>${d}</small></div>`).join('')}</div>`:'<p class="muted">해당하는 관계가 없습니다.</p>'
}
const pairLabel=hits=>hits.map(([code,type])=>`<span><b class="han">${code}</b> ${type}</span>`).join('')||'<span class="muted">—</span>'
function matrix(c,periods,grid){
  function cell(i,k,p,j){
    if(i===null||p.index===null)return `<td class="dim">${i===null?'시주 미상':'첫 대운 전'}</td>`
    const r=interpret(i,p.index)
    const direction=r.relation==='비화'?r.a.at(-1)+' 비화':r.detail.split(' · ')[0]
    return `<td><button class="match" data-action="pairReading" data-pillar="${k}" data-slot="${j}" data-naeum-tip="${names[k]} · ${p.name} · ${r.detail} 상세 보기">
      <span class="aspects">${pairLabel(grid[k][j])}</span>
      <span class="judgment">${direction}<strong data-verdict="${r.kind}">${r.kind}</strong></span>
    </button></td>`
  }
  return `<section class="relationBox"><div class="matrixTitle"><h3>원국과 운의 관계</h3><span class="naeum">각 칸을 누르면 납음 해설과 원문을 볼 수 있습니다.</span></div>
    <table class="matrix" aria-label="원국과 운의 천간·지지 관계">
      <thead><tr><th scope="col">원국</th>${periods.map(p=>`<th scope="col" title="${p.range}"><div class="matrixPeriod"><div>${p.name} <span>${p.index===null?'':ko(p.index)}</span><small>${p.label}</small></div>${stepper(p,true)}</div></th>`).join('')}</tr></thead>
      <tbody>${c.cols.map((i,k)=>`<tr><th scope="row">${names[k]} <span>${i===null?'미상':ko(i)}</span>${i===null?'':natSound(i)}</th>${periods.map((p,j)=>cell(i,k,p,j)).join('')}</tr>`).join('')}</tbody>
    </table>
    <p class="caption">‘—’는 해당하는 천간·지지 관계가 없다는 뜻입니다.<span class="naeum"> 둘째 줄의 생극과 길흉은 납음에만 적용합니다.</span></p>
  </section>`
}
export function readingDetail(c,p,k,periods){
  const i=c.cols[k],r=interpret(i,p.index)
  const {grid}=transitRelations(c.cols,periods.map(x=>x.index))
  const j=periods.findIndex(x=>x.key===p.key)
  return `<article class="pairDetail">
    <div class="duo">${[[names[k],i],[p.name,p.index]].map(([title,v])=>`<div><b>${title} · ${ko(v)}</b><div>${pair(v)}</div>${natSound(v)}</div>`).join('')}</div>
    <p class="caption">${p.range}${c.a.unknown&&p.key==='d'?' · 추정':''}</p>
    <h3>천간과 지지</h3>
    <p class="aspects">${grid[k][j].length?pairLabel(grid[k][j]):'두 기둥 사이에 해당하는 합·충·형·파·해·원진·귀문이 없습니다.'}</p>
    <section class="naeum">
    <h3>납음오행 <strong data-verdict="${r.kind}">${r.kind}</strong></h3>
    <p>${r.detail}</p><p>${r.explanation}</p>
    <p class="caption">원국 납음을 기준으로 선택한 운과의 배합을 풀이했습니다. 다른 조건의 충족 여부와 명식 전체의 길흉은 판단하지 않습니다.</p>
    <p><a href="${r.href}" target="_blank" rel="noopener noreferrer">『삼명통회』 권1 · ${r.heading.slice(-3)} 원문 ↗</a></p>
    </section>
  </article>`
}
export function result(c,example,saved,periods){
  const tally=[0,0,0,0,0]
  c.cols.forEach(i=>{if(i!==null){tally[se(i)]++;tally[be(i)]++}})
  const {grid,shared}=transitRelations(c.cols,periods.map(p=>p.index))
  const d=periods[2]
  return `<section class="sheet natal">
    <div class="sectionHead"><div><h2>사주 원국 ${example?'<small class="tag">예시 명식</small>':''}</h2>
    <div class="bio"><strong>양력 ${label(c)}</strong><span>${ageText(c,kstNow())}</span><span>${lunarText(c.lunar)}</span></div></div>
    <div class="chartTools">
    <label class="glassSwitch" title="모든 명식과 운에서 납음오행 표시">
      납음오행<input type="checkbox" role="switch" id="showNaeum" aria-controls="result flows calendarPane" ${naeumVisible()?'checked':''}>
    </label>
    <button class="outline" data-action="current">${icon('today')}현재 운</button>
    <button class="outline" data-action="save">${icon(saved?'check':'save')}${saved?'저장됨':'명식 저장'}</button></div></div>
    ${c.notes.map(n=>`<p class="note">${n}</p>`).join('')}
    <div class="chartLayout">
      ${pillars(c)}${pillars(c,periods)}
    </div>
    <div class="chartFoot">${legend}<span role="status">${d.index===null?'첫 대운 전':d.label} · ${d.range}${c.a.unknown?' (추정)':''}</span></div>
    <div class="insights">
      <div class="profile">
        ${patterns(c)}
        <section><h3>오행 분포 <small>원국 ${c.a.unknown?6:8}자</small></h3>
          <div class="bar">${tally.map((n,i)=>n?`<span class="e${i}" style="flex:${n}"></span>`:'').join('')}</div>
          <div class="counts">${tally.map((n,i)=>`<b class="e${i}">${elements[i]} <strong>${n}</strong></b>`).join('')}</div>
        </section>
        <section><h3>절입과 대운 <small>${c.forward?'순행':'역행'}</small></h3>
          <p>${c.forward?'다음':'이전'} 절기 <b>${c.ref.name}</b> · ${c.ref.year}.${pad(c.ref.month)}.${pad(c.ref.day)} ${pad(c.ref.hour)}:${pad(c.ref.minute)} (UTC+9)</p>
          <p>첫 대운 ${c.a.unknown?'약 ':''}만 ${Math.floor(c.months/12)}세 ${c.months%12}개월 ${c.remDays}일</p>
        </section>
      </div>
      ${matrix(c,periods,grid)}
    </div>
    <div class="relLists">
      <section><h3>원국 내 관계</h3>${links(relations(c.cols))}</section>
      <section><h3>운끼리의 관계와 원국을 포함한 삼합·방합·삼형</h3>${links(shared)}</section>
    </div>
    <p class="caption">${summary(c)} · 만 나이 기준 · 십이운성 봉법</p>
  </section>`
}
