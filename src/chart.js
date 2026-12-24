import {pad,dateStr,age,kstNow,timeStr} from './calendar.js'
import {stems,branches,sk,bk,hidden,root,names,elements,be,se,ko,god,phase,sound,twelveStar,stars,relations,pattern} from './rules.js'
export const icons={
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
export function table(c){
  const row=(name,render,cls='')=>`<tr class="${cls}"><th scope="row">${name}</th>${c.cols.map((i,k)=>i===null?'<td class="dim">—</td>':`<td>${render(i,k)}</td>`).join('')}</tr>`
  return `<table class="chart"><thead><tr><th>구분</th>${names.map((n,k)=>`<th scope="col" class="${c.cols[k]===null?'dim':''}">${n} <small>${c.cols[k]===null?'미상':ko(c.cols[k])}</small></th>`).join('')}</tr></thead>
  <tbody>${row('십성',(i,k)=>k===1?'<em>일간</em>':god(c.day,i))}
  ${row('천간',(i,k)=>tile(i,true,k===1?'dayMaster':''),'tiles')}
  ${row('지지',(i,k)=>tile(i,false,k===2?'monthBranch':''),'tiles')}
  ${row('십성',i=>god(c.day,root(i%12)))}
  ${row('지장간',i=>[...hidden[i%12]].map(s=>`<b title="${sk[stems.indexOf(s)]} · ${god(c.day,stems.indexOf(s))}" class="han e${se(stems.indexOf(s))}">${s}</b>`).join(' '),'hiddenStems')}
  ${row('십이운성',i=>phase(c.day,i))}
  ${row('납음오행',natSound)}
  ${row('연지 신살',i=>twelveStar(c.cols[3],i))}
  ${row('일지 신살',i=>twelveStar(c.day,i))}
  ${row('기타 신살',i=>stars(c,i).join('<br>')||'—','extra')}</tbody></table><div class="key"><span>일간</span><span>월지</span></div>${patterns(c)}`
}
export function links(rows){
  return rows.length?`<div class="links">${rows.map(([a,b,d])=>`<div><strong class="han">${a}</strong><b>${b}</b><small>${d}</small></div>`).join('')}</div>`:'<p class="muted">해당하는 관계가 없습니다.</p>'
}
export function result(c,example,saved){
  const tally=[0,0,0,0,0]
  c.cols.forEach(i=>{if(i!==null){tally[se(i)]++;tally[be(i)]++}})
  return `<section class="sheet natal">
    <div class="sectionHead"><div><h2>사주 원국 ${example?'<small class="tag">예시 명식</small>':''}</h2>
    <div class="bio"><strong>양력 ${label(c)}</strong><span>${ageText(c,kstNow())}</span><span>${lunarText(c.lunar)}</span></div></div>
    <button class="outline" data-action="save">${icon(saved?'check':'save')}${saved?'저장됨':'명식 저장'}</button></div>
    ${c.notes.map(n=>`<p class="note">${n}</p>`).join('')}
    <div class="chartLayout">
    <div>${table(c)}<p class="caption">${summary(c)} · 만 나이 기준 · 십이운성 봉법</p></div>
    <aside>
      <h3>오행 분포 <small>천간·지지 ${c.a.unknown?6:8}자</small></h3>
      <div class="bar">${tally.map((n,i)=>n?`<span class="e${i}" style="flex:${n}"></span>`:'').join('')}</div>
      <div class="counts">${tally.map((n,i)=>`<b class="e${i}">${elements[i]} <strong>${n}</strong></b>`).join('')}</div>
      <hr><h3>합충형파해 <small>원국 내 관계</small></h3>
      ${links(relations(c.cols))}
      <hr><h3>절입과 대운</h3>
      <p>${c.forward?'순행 · 다음':'역행 · 이전'} 절기 <b>${c.ref.name}</b> 기준</p>
      <p class="muted">${c.ref.year}.${pad(c.ref.month)}.${pad(c.ref.day)} ${pad(c.ref.hour)}:${pad(c.ref.minute)} (UTC+9)</p>
      <p>첫 대운 ${c.a.unknown?'약 ':''}만 ${Math.floor(c.months/12)}세 ${c.months%12}개월 ${c.remDays}일</p>
    </aside></div>
  </section>`
}
