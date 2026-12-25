import {dateStr,timeStr,DAY,dayIndex} from '../calendar.js'
import {han,elements,be} from '../rules.js'
import {br,st,officer,BR,ST,kin,relName,links,home} from './engine.js'
import {generals,chapters,names,vocab} from './content.js'
import {signs,version,grades,grade} from './reading.js'
export const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export const art=i=>`<span class="lrArt" aria-hidden="true" style="--lr-x:${(i%4)*100/3}%;--lr-y:${Math.floor(i/4)*50}%"></span>`
export const button=(cmd,label,cls='',attr='')=>`<button type="button" data-lr="${cmd}" class="${cls}" ${attr}>${label}</button>`
export const stamp=t=>dateStr(t)+' '+timeStr(t)
const sign=v=>v>0?'+'+v:String(v)
const tone=v=>v>=60?'up':v<40?'low':'mid'
export const scoreBadge=n=>`<b class="lrBadge" data-tone="${tone(n)}">${grade(n)} · ${n}점</b>`
const folding=(title,body,open=false)=>`<details class="lrFold" ${open?'open':''}><summary>${title}</summary><div>${body}</div></details>`
export const glossary=()=>`<dl class="lrDict">${vocab.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`
export const references=`<p><a href="https://zh.wikisource.org/zh-hant/六壬指南/1" target="_blank" rel="noreferrer">육임지남 권1 ↗</a> · <a href="https://zh.wikisource.org/zh-hant/六壬大全/1" target="_blank" rel="noreferrer">육임대전 권1 ↗</a> · <a href="https://zh.wikisource.org/zh-hant/六壬大全/2" target="_blank" rel="noreferrer">십이천장 ↗</a> · <a href="https://zh.wikisource.org/zh-hant/六壬大全/7" target="_blank" rel="noreferrer">과체와 사례 ↗</a></p>`
export const method=`<h3>대육임 · ${version}</h3>
<p>입력한 날짜와 시각을 UTC+9로 고정해 자정에 일진을 바꿉니다. 자시는 23시부터 01시 전까지이며 23시대는 해당 날짜의 일간으로 시간의 천간을 구합니다. 진태양시, 과거 서머타임은 적용하지 않아요.</p>
<p>1901~2100년을 지원합니다. 윤하 만세력의 절기 시각을 쓰며 2051년 이후에는 천문 계산 예측값을 씁니다. 입춘에 해를, 절입에 월지를, 중기에 월장을 바꿉니다. 월장을 점시 위에 올리고 일간 기궁과 일지에서 사과를 구합니다.</p>
<p>삼전은 적극·비용·섭해·요극·묘성·별책·팔전·복음·반음으로 나눕니다. 섭해는 본가에 이르기 전 지지와 기궁의 극을 세고 동수일 때 지반 맹·중·계와 강일 간쪽, 유일 지쪽을 우선합니다. 기궁은 甲寅 乙辰 丙戊巳 丁己未 庚申 辛戌 壬亥 癸丑입니다.</p>
<p>귀인은 묘시부터 신시까지 낮, 유시부터 인시까지 밤으로 봅니다. 낮·밤 순으로 甲戊庚 丑未, 乙己 子申, 丙丁 亥酉, 辛 午寅, 壬癸 巳卯를 씁니다. 귀인이 지반 亥~辰에 놓이면 순행, 巳~戌이면 역행합니다. 유파에 따라 섭해, 귀인, 날짜 경계가 달라질 수 있어요.</p>
<h3>점수를 읽는 방법</h3>
<p>각 단계는 50점에서 출발합니다. 주제별 천장, 세부 질문의 중심 상징, 육친, 절월 월지와의 오행 강약, 순공, 앞 단계와의 생극 및 형충합파해를 가감합니다. 복음·반음·섭해는 시작, 삼합은 결말에만 별도로 반영합니다. 값을 0~100으로 제한한 뒤 시작 25%, 전개 30%, 결말 45%로 합산해 반올림합니다.</p>
<p>${grades.map(([min,label])=>label+' '+min+'점부터').join(' · ')}</p>
<p>수치와 질문별 배점, 가중치, 날짜 후보는 윤하에서 정한 참고 방식입니다. 전통 해석의 근거와 별개로 적중률이나 사건의 발생 확률을 의미하지 않습니다. 자유 메모는 해석하지 않으며 상황 선택은 행동 조언만 바꿉니다. 실제 판단은 확인한 사실을 우선해 주세요.</p>${references}`
function audit(r){
  const focused=r.stages.map((v,i)=>v.item.spirit===r.focus?chapters[i]:'').filter(Boolean)
  return `<p>이번 질문에서는 <b>천장 ${generals[r.focus][0]}</b>에 주목해요. ‘${generals[r.focus][2]}’에 관한 단서라서 이 천장이 나온 단계에만 4점을 더해요. ${focused.length?'이번에는 '+focused.join('·')+'에 반영했어요.':'세 장면에 이 천장이 없어 추가 점수는 없어요.'}</p>
  <div class="lrFormula">${r.stages.map((x,i)=>names[i]+' '+x.value+' × '+[25,30,45][i]+'%').join(' + ')} = ${r.weighted}점 → <b>${r.score}점</b></div>
  <p>마무리를 조금 더 중요하게 본 윤하의 가중치입니다. 각 단계의 기본값은 50점이며 0~100점 안으로 제한합니다.</p>
  ${r.stages.map((x,i)=>folding(chapters[i]+' · '+names[i]+'　'+x.value+'점',`<div class="lrLines">
    ${x.lines.map(l=>`<section><b>${l.label}</b><strong data-tone="${l.points>0?'up':l.points<0?'low':'mid'}">${sign(l.points)}점</strong><p>${l.text}</p></section>`).join('')}
    <div class="lrFormula">50 ${x.lines.map(l=>sign(l.points)||0).map(t=>t==='0'?'+0':t).join(' ')} = ${x.raw}${x.raw===x.value?'':' → 범위 적용 '+x.value}점</div></div>`,i===0)).join('')}
    ${folding('이번 주제의 천장·육친 배점표',`<div class="lrWeights">${[...r.type.weights,...r.type.roles].map((v,i)=>`<span>${i<12?generals[i][0]:kin[i-12]} <b>${sign(v)}</b></span>`).join('')}</div><p>단계에 따라 해당하는 한 항목씩만 계산합니다. 겹치는 관계는 각각 기재합니다. 천장은 그 장면의 분위기, 육친은 그 일이 나에게 하는 역할입니다.</p>`)}`
}
function boardPanel(c){
  const cell=k=>{
    const l=c.earth[k],i=c.chain.indexOf(l.up)
    return button('general:'+l.spirit,`<small>${generals[l.spirit][0]}</small><b>${BR[l.up]} <i>${l.void?'空':ST[l.stem]}</i></b><span>지반 ${BR[k]}</span>${i>=0?' <em>'+c.chain.map((v,n)=>v===l.up?'초중말'[n]:'').join('')+'</em>':''}`,'lrCell',`title="천반 ${BR[l.up]} · ${kin[l.relation]} · ${l.strength}"`)
  }
  return `<p>${stamp(c.t)} · 연월일시 ${c.pillars.join(' ')} · ${c.night?'밤':'낮'} 귀인 ${br(c.noble)} · ${c.direction>0?'순행':'역행'}${c.t>=Date.UTC(2051,0,1)?' · 절기 예측값':''}</p>
  <div class="lrBoards">
    <section><h3>천지반</h3>
    <div class="lrBoard">${[5,6,7,8,4,9,3,10,2,1,0,11].map(cell).join('')}
    <div class="lrCenter"><small>월장 ${officer[c.monthGeneral]} ${BR[c.monthGeneral]}</small><b>${c.method}</b>${c.name}과<small>공망 ${c.empty.map(v=>BR[v]).join('·')}</small></div></div>
    <p>위에서부터 천장, 천반 지지와 작은 둔간, 지반 순이에요. 空은 공망입니다. 칸을 눌러 천장을 읽어 보세요.</p>
    <div class="lrScroll"><table><thead><tr><th>지반</th><th>천반</th><th>둔간</th><th>천장</th><th>육친</th><th>기세</th></tr></thead><tbody>${c.earth.map(l=>`<tr><td>${BR[l.seat]}</td><td>${BR[l.up]}</td><td>${l.void?'공망':ST[l.stem]}</td><td>${generals[l.spirit][0]}</td><td>${kin[l.relation]}</td><td>${l.strength}</td></tr>`).join('')}</tbody></table></div></section>
    <section><h3>사과 · 네 쌍의 단서</h3>
    <div class="lrLessons">${c.lessons.slice().reverse().map(l=>`<div><small>${l.index+1}과</small><span>${generals[c.earth[l.seat].spirit][0]}</span><b>${BR[l.up]}<br>${l.low}</b><small>${['비화','하생상','하극상','상극하','상생하'][l.r]}</small></div>`).join('')}</div>
    <p>오른쪽부터 읽어요. 1과는 일간 ${st(c.s)}의 집 ${br(home[c.s])} 위를 봐요. 3과는 일지 ${br(c.b)} 위를 봅니다. 각각 한 번 더 올라가면 2과와 4과가 돼요.</p>
    <h3>삼전 · ${c.method}법</h3>
    <div class="lrScroll"><table><tbody>${c.stages.map((l,i)=>`<tr><th>${names[i]}</th><td>${kin[l.relation]}</td><td>${l.void?'空':ST[l.stem]}${BR[l.up]}</td><td>${generals[l.spirit][0]}</td><td>${l.strength}</td></tr>`).join('')}</tbody></table></div>
    <h3>첫 단서를 정한 과정</h3><ol><li>${stamp(c.pivot.t)} ${c.pivot.name}부터 적용되는 월장 ${BR[c.monthGeneral]}을 점시 ${BR[c.hour]} 위에 놓습니다.</li>
    ${c.why.map(t=>'<li>'+t+'</li>').join('')}</ol>
    <h3>과체와 주요 격국</h3><p>${[c.name+'과',...c.forms].join(' · ')}<br>${c.meaning}</p>
    <p>삼전이 한 무리면 삼합, 한 칸씩 앞뒤로 이어지면 진여·퇴여, 한 자리에 모이면 독족으로 표시합니다. 아래는 세 지지 사이의 관계예요.</p>
    ${c.aspects.map(a=>`<p><b>${names[a.a]}·${names[a.b]}</b> ${a.links.join(' · ')||'직접 형충합파해 없음'}</p>`).join('')}
    </section>
  </div>`
}
function when({dates,c}){
  const start=Math.floor(c.t/DAY)*DAY
  const merged=new Set(dates.map(d=>d.wait))
  return `<p>언제 상황을 다시 확인해 볼까요? 점친 날 다음 12일 동안 삼전의 지지가 돌아오는 날을 찾습니다. 공망은 빈자리를 채우는 날, 복음은 맞은편에서 움직임을 주는 날을 우선합니다.</p>
    <div class="lrDates">${Array.from({length:12},(_,i)=>{
      const d=start+(i+1)*DAY,hit=dates.filter(x=>x.wait===i+1)
      return `<div class="${hit.length?'isHit':''}"><small>${dateStr(d).slice(5)}</small><b>${han(dayIndex(d))}</b><span>${hit.map(a=>names[a.i]).join(' ')}</span></div>`
    }).join('')}</div>
    ${dates.map(d=>`<p><b>${dateStr(d.t)} · ${names[d.i]}</b>　${br(c.chain[d.i])}${d.rule==='충'?'과 마주 보는 '+br(d.match)+'이 오는 날입니다.':d.rule==='전실'?'에 해당하는 빈자리가 다시 채워지는 날입니다.':'과 같은 지지가 돌아와요.'}</p>`).join('')}
    <p>${merged.size<2||c.method==='반음'||c.stages[2].void?'시기를 한 날로 좁힐 단서가 부족해요. ':''}날짜는 윤하에서 일 단위로 고른 참고 후보입니다. 실제 결과일을 예측하거나 사건이 이 순서로 일어난다고 보지는 않아요.</p>`
}
const evidence=(entry,kind)=>`<article><h3>${kind}</h3>${entry?`<b>${chapters[entry.stage]} · ${entry.label} (${sign(entry.points)}점)</b><p>${entry.text}</p>`:'뚜렷한 단서 없음'}</article>`
export function report(r){
  const {c,stages,score,relation:rel,type}=r
  const y=n=>100-n
  const path=stages.map((s,i)=>(i?'L':'M')+(1+2*i)+' '+y(s.value)).join(' ')
  const paired=[0,2,3,6,7].includes(r.input.topic)
  return `<div class="lrResult">
    <div class="lrRating" data-tone="${tone(score)}"><b>${score}</b>${grade(score)}</div>
    <div><small>${type.name} · ${stamp(c.t)} (UTC+9)${c.t>=Date.UTC(2051,0,1)?' · 절기 예측값':''}</small><h2>${r.ask}</h2>
      <h3>${r.outlook}</h3><p>${r.story}</p>
      ${r.input.note?`<p class="lrMemo">내 메모 · ${esc(r.input.note)}</p>`:''}
    </div></div>
    <p class="lrHint">전통 상징을 쉽게 읽기 위한 윤하 지수예요. 성공 확률이나 실제 결과를 뜻하지 않아요.</p>
    <div class="lrStages">${stages.map(({item,value,title,contrast},i)=>`<article>
      ${button('general:'+item.spirit,art(item.spirit)+`<span>${generals[item.spirit][0]}  ↗</span>`,'lrPortrait',`aria-label="${chapters[i]} ${generals[item.spirit][0]} 설명"`)}
      <div><div class="lrStageTitle"><h3>${chapters[i]} <small>${names[i]}</small></h3>${scoreBadge(value)}</div>
      <b>${title}</b><p>${r.summary[i]}</p>
      <p>${contrast}</p>${folding('이 장면을 이렇게 읽은 이유',`<p>${stages[i].lines[0].text}</p>
        <p>${br(item.up)} · ${kin[item.relation]} · ${relName[item.relation]}</p>
        <p>${stages[i].lines.find(l=>l.label.includes('나와의 관계')).text}</p>
        <p>${stages[i].lines.find(l=>l.label.includes('계절의 뒷받침')).text}</p>
        ${stages[i].lines.filter(l=>l!==stages[i].lines[0]&&!/나와의 관계|계절의 뒷받침/.test(l.label)).map(l=>`<p><b>${l.label} (${sign(l.points)}점)</b>　${l.text}</p>`).join('')}`)}
      </div></article>`).join('')}</div>
    <div class="lrLine" role="img" aria-label="삼전 흐름 ${stages.map((x,i)=>chapters[i]+' '+x.value+'점').join(', ')}">
      <svg viewBox="0 0 6 100" preserveAspectRatio="none" aria-hidden="true"><path d="${path}" fill="none" stroke="currentColor" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg>
      ${stages.map((x,i)=>`<span style="left:${(1+2*i)*100/6}%;top:${y(x.value)}%" data-tone="${tone(x.value)}">${chapters[i]} ${x.value}</span>`).join('')}
    </div>
    <p class="lrHint">각 점은 사건의 단계예요. 간격은 실제 소요 기간을 뜻하지 않아요. 그림을 누르면 해당 천장의 뜻을 볼 수 있어요.</p>
    <div class="lrPair">${evidence(r.plus,'가장 큰 가점')}${evidence(r.minus,'가장 큰 감점')}</div>
    <div class="lrAdvice"><h3>지금 할 수 있는 일</h3><p>${r.action}</p><p>${type.caution}</p></div>
    ${folding('왜 '+score+'점일까요?  ·  단계별 근거와 계산',audit(r))}
    ${folding(paired?'나와 상대방의 관계':'나와 이 일의 관계',`<div class="lrRel"><b>나 · ${rel.one}</b><span>${rel.arrow}</span><b>${paired?'상대':'대상'} · ${rel.two}</b></div>
      <h3>${rel.title}</h3><p>${rel.text} 생은 힘을 보태고 극은 조절하는 관계예요.</p>
      <p>간상신 ${br(c.lessons[0].up)} · 지상신 ${br(c.lessons[2].up)}　${rel.upper.map(k=>k+' · '+signs[k][1]).join(' ')||'직접 형충합파해는 없어요.'}</p>
      <p>일간과 일지를 두 입장에 빗댄 해석입니다. 실제 속마음이나 사실은 당사자에게 확인해 주세요. 여기서 따로 점수를 더하지 않아요.</p>`)}
    ${folding('언제 다시 살펴볼까요?  ·  응기 달력',when(r))}
    ${folding('전문가용 원본 육임식  ·  천지반·사과·삼전',boardPanel(c))}
    ${folding('처음 듣는 말 풀어 보기',glossary())}
    ${folding('계산 기준과 고전 출처',method)}`
}
