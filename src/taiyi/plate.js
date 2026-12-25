import {houses,ring,godKo,names,gua,palace,spot,title,schemes,unit,bureau} from './engine.js'
import {labels,grade,grades,signed,meanings,judge} from './score.js'
import {people,scenes,reading,explainSide,heading,glossary,method,citation} from './learn.js'

const point=(i,r)=>[50+r*Math.sin(Math.PI*i/8),50-r*Math.cos(Math.PI*i/8)]
export function tokens(c){
  const slots={}
  for(const [key,i] of Object.entries(c.places))(slots[i]??=[]).push(key)
  const points={}
  for(const [i,keys] of Object.entries(slots))keys.forEach((key,n)=>{
    // Stagger a crowded sector radially; the leader line retains its exact bearing.
    const radius=keys.length>1?31-n*([0,0,11,9.5,7][keys.length]):key==='tai'?14:keys[0].length===2?24:31
    const angle=i==='null'?0:+i
    const [x,y]=i==='null'?[50+(n-(keys.length-1)/2)*7,50]:point(angle,radius)
    points[key]={x,y,r:Math.hypot(x-50,y-50),angle:i==='null'?null:angle}
  })
  return points
}
function orbit(c,focus){
  const coords=tokens(c)
  const rays=Array.from({length:16},(_,i)=>{
    const [x,y]=point(i+.5,46)
    const [u,v]=point(i+.5,8)
    return `<path d="M${u} ${v} L${x} ${y}"/>`
  }).join('')
  const ticks=Array.from({length:128},(_,i)=>{
    const [x,y]=point(i/8,49),[u,v]=point(i/8,i%8?48.4:47.5)
    return `M${x} ${y}L${u} ${v}`
  }).join(' ')
  const pins=Object.entries(coords).map(([k,{x,y}])=>{
    const [name,han,, ,tone]=people[k],place=c.places[k]
    return `<button class="tyPin" data-tone="${tone}" data-ty="star" data-val="${k}" aria-pressed="${focus===k}"
      aria-label="${name} · ${place==null?'중5궁':spot(place)}" title="${name} · ${han}" style="left:${x}%;top:${y}%">${name.length===3?name.slice(0,2):name}</button>`
  }).join('')
  const idx=c.places[focus]
  return `<div class="tyMap" aria-label="태을식반, 북쪽이 위" role="group">
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <defs><radialGradient id="tyCore"><stop stop-color="#457bad" stop-opacity=".34"/><stop offset="1" stop-color="#0c2440" stop-opacity=".1"/></radialGradient></defs>
      <g fill="none" stroke="#c7e2ff60" stroke-width=".16">
        <circle cx="50" cy="50" r="46" fill="url(#tyCore)"/>
        ${[49.4,47,38,34,24,14,8].map(r=>`<circle cx="50" cy="50" r="${r}"/>`).join('')}
        <g opacity=".6">${rays}</g><path d="${ticks}" stroke="#ffe2a0"/>
        ${idx===null?'':`<path d="M50 50 L${point(idx,46).join(' ')}" stroke="#f6d99d" stroke-width=".45" stroke-dasharray="1 .7"/>`}
      </g>
      <g text-anchor="middle" dominant-baseline="central">
        ${[...ring].map((s,i)=>{
          const [x,y]=point(i,40.55)
          const label=(dy,text,size,fill)=>`<text x="${x}" y="${y+dy}" font-size="${size}" fill="${fill}">${text}</text>`
          return label(i%2?-1.85:-3.6,s,3.25,i===idx?'#ffde90':'#e0edff')+label(i%2?1.85:0,godKo[i],2.6,'#c2d9f1')+
            (i%2?'':label(3.3,names[houses[i/2]]+houses[i/2],2.68,'#ffe5ab'))
        }).join('')}
        ${Object.values(c.places).includes(null)?'':'<text x="50" y="50" fill="#c4d8ef" font-size="2.7">중5</text>'}
      </g>
    </svg>${pins}
  </div>`
}
export function animatePins(root,from,to,ms){
  if(!from||!to||!ms||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return
  const a=tokens(from),b=tokens(to)
  for(const pin of root.querySelectorAll('.tyPin')){
    const k=pin.dataset.val,u=a[k],v=b[k]
    if(!pin.animate||u.x===v.x&&u.y===v.y)continue
    let path
    if(u.angle===null||v.angle===null)path=[[u.x,u.y],[v.x,v.y]]
    else {
      const turn=(v.angle-u.angle+24)%16-8
      path=Array.from({length:25},(_,j)=>point(u.angle+turn*j/24,u.r+(v.r-u.r)*j/24))
    }
    pin.animate(path.map(([x,y])=>({left:x+'%',top:y+'%'})),{duration:ms,easing:'ease-in-out'})
  }
}
export const mark=n=>`<strong class="tyMark" data-mark="${n>=60?'high':n<40?'low':'even'}">${n}점 · ${grade(n)}</strong>`
export function starPanel(x,focus){
  const {c,h,g}=x
  const i=c.places[focus],p=i==null?5:houses[i/2]
  const [name,han,role,story]=people[focus]
  const related=Object.keys(c.places).filter(k=>k!==focus&&c.places[k]===i)
  const rows=[h,g].map((s,j)=>s.rows.filter(r=>r.key===focus).map(r=>`<p><b>${j?'객':'주'}측 ${signed(r.points)} · ${r.name}</b> ${r.why}</p>`).join('')).join('')
  return `<div class="tySelector">${Object.entries(people).map(([k,[word,, , ,tone]])=>`<button data-tone="${tone}" data-ty="star" data-val="${k}" aria-pressed="${k===focus}">${word}</button>`).join('')}</div>
    <div class="tyStar" aria-live="polite">
      <span>${i==null?'중5궁':spot(i)+' · '+(p?palace(p):'사잇자리')}</span>
      <h3>${name} <small>${han}</small> · ${role}</h3>
      <p>${story}</p>${related.length?`<p>같은 위치에 ${related.map(k=>people[k][0]).join(' · ')} 표시도 있어요.</p>`:''}
      ${rows||'<p>시격을 정하는 데 사용합니다. 직접 더하거나 빼는 점수는 없어요.</p>'}
    </div>`
}
export function hero(x,{focus,s,playing,speed}){
  const {c,metrics:m}=x
  return `<section class="tyNight" id="tyNight">
    <div class="tyLead">
      <div class="tyMeta">${schemes[s]} · ${s===1?c.year+'년 ':s===3?c.range.slice(0,10)+' ':''}${c.label} · ${c.pillar} · ${title(c)}</div>
      <h2>${heading(x)}</h2>
      <div class="tyBig"><b>${m.overall}</b><span>점&nbsp; ${grade(m.overall)}</span><em>${x.lead}</em></div>
      <p>${reading(x)}</p>
      <div class="tyBars">${['stable','growth','change','conflict'].map(k=>`<button data-ty="metric" data-val="${k}">
        <span>${labels[k]}</span><i><i style="width:${m[k]}%"></i></i><b>${m[k]}</b></button>`).join('')}</div>
      <small>변화와 갈등은 높을수록 그 신호가 강합니다. 눌러서 산식을 확인하세요.</small>
      <div class="tyActions"><button class="tyLight" data-ty="why">왜 ${m.overall}점인가요?</button><button data-ty="intro">처음이라면</button></div>
    </div>
    <div class="tyOrrery">${orbit(c,focus)}
      <div class="tyMotion">
        <button data-ty="step" data-val="-1" aria-label="이전 ${unit[s]}">◀</button>
        <button data-ty="play" aria-pressed="${playing}">${playing?'Ⅱ 일시정지':'▷ '+unit[s]+'별 재생'}</button>
        <button data-ty="step" data-val="1" aria-label="다음 ${unit[s]}">▶</button>
        <select aria-label="재생 속도" data-tfield="speed">${[1,2,5].map(v=>`<option ${v===speed?'selected':''} value="${v}">×${v}</option>`).join('')}</select>
      </div>
      <small>북쪽이 위 · 금색은 기준, 파랑은 주측, 분홍은 객측</small>
      <div class="tyPinHint">선택한 표시 · ${people[focus][0]} · ${people[focus][2]}</div>
    </div>
    ${!c.yin&&[13,22,28].includes(c.ju)?`<div class="tyClassic">
      <b>고전의 같은 배치 · ${c.ju}국</b>
      <p>${c.ju===22?'백룡득운에서 주산은 16, 객산은 30입니다. 주대장은 6궁, 객대장은 3궁에 있어요. 주둔할 땅의 기운이 주대장을 돕고 객대장과는 같은 성질이어서 양쪽 모두 진을 치기에 길하다고 풀이했어요.':c.ju===13?'뇌공입수에서는 주산 18, 객산 19입니다. 두 수가 비슷해도 주대장은 8궁에, 객대장은 9궁에 놓이죠. 바로 이 자리와 주변 기운을 함께 따져요.':'회군무언에서는 주산 14, 객산 9입니다. 두 수로 장수가 선 곳을 구하고, 그 자리와 주변 기운을 짚어 복병을 살피는 예입니다.'}</p>
      <small>예제와 배치가 같은 연도를 볼 수 있어요. 고전은 구체적인 상황을 따로 판단했고, 위 점수는 윤하의 공통 규칙으로 계산했어요. ${citation(6)}</small>
    </div>`:''}
  </section>`
}
export function roles(x,{role,scene}){
  const [name,scenario,h,g]=scenes[scene]
  const q=explainSide(x,role,scenes[scene]),{host,guest}=x.metrics
  return `<div class="tyRow"><h2>나라면 어느 쪽일까?</h2>
    <select data-tfield="scene" aria-label="상황 선택">${scenes.map(([n],i)=>`<option value="${i}" ${n===name?'selected':''}>${n}</option>`).join('')}</select></div>
    <p>${scenario} 역할을 골라 양쪽의 사정을 비교해 보세요.</p>
    <div class="tySides">${[h,g].map((team,i)=>`<button data-ty="role" data-val="${i?'g':'h'}" aria-pressed="${role===(i?'g':'h')}">
      <span>${i?'객(客) · 도전':'주(主) · 유지'}</span><b>${team}</b>${mark(i?guest:host)}
      <i><i style="width:${i?guest:host}%"></i></i></button>`).join('')}</div>
    <div class="tyRole"><h3>${q.team}의 입장</h3><p>${q.framing} ${q.action}</p>
      ${[q.good,q.bad].map((r,j)=>r?`<div><b>${j?'걸림돌':'도움'} · ${r.name} ${signed(r.points)}점</b><p>${r.fact} ${r.why}</p></div>`:`<p>${j?'별도의 감점이 없어요. 결과가 보장된다는 뜻은 아니에요.':'이번 판에는 가산점이 없어요. 가장 큰 제약 한 가지부터 살펴보세요.'}</p>`).join('')}
      <small>${q.detail}</small></div><p class="tyNote">역할 선택은 풀이의 관점만 바꿉니다. 두 점수는 독립적이며 승률이 아닙니다.</p>`
}
function auditSide(x,j){
  const {c}=x,a=j?x.g:x.h,v=j?c.guest:c.host,p=j?'객':'주'
  return `<div class="tySideAudit">
    <h3>${p}측 ${mark(a.value)}</h3>
    <p>기본 55 + 가점 ${a.plus} − 감점 ${a.minus} = ${a.raw}${a.value===a.raw?'':' → '+a.value}점</p>
    <div class="tyPath">${j?'시격':'문창'} ${spot(v.from)}부터<br>${v.path.join(' + ')} = ${p}산 <b>${v.n}</b><br>대장 ${palace(v.chief)} · 참장 ${v.chief} × 3 → ${palace(v.aide)}</div>
    ${a.rows.map(r=>`<details class="tyRule">
      <summary>${r.name} <b class="${r.points<0?'tyMinus':'tyPlus'}">${signed(r.points)}점</b></summary>
      <p>${r.fact} ${r.why}</p>
      <button data-ty="locate" data-val="${r.key}">${people[r.key][0]} 위치 보기 ↑</button>
    </details>`).join('')}
  </div>`
}
const population=new Map()
function distribution(c,score){
  if(!population.has(c.yin))population.set(c.yin,Array.from({length:72},(_,i)=>judge(bureau(i+1,c.yin)).metrics.overall))
  const values=population.get(c.yin)
  const higher=values.filter(n=>n>score).length,tied=values.filter(n=>n===score).length
  return `${c.yin?'음둔':'양둔'} 72국의 종합 범위는 ${Math.min(...values)}~${Math.max(...values)}점이에요. 이번보다 높은 판은 ${higher}개, 같은 판은 ${tied}개, 낮은 판은 ${72-higher-tied}개예요. 양쪽을 평균하므로 종합에는 극단적인 등급이 나오기 어렵습니다.`
}
export function audit(x){
  const {c,h,g,metrics:m}=x
  return `<summary>상세 판정 근거와 계산식</summary>
  <div class="tyAuditHead"><h3>종합 ${m.overall}점 · ${grade(m.overall)}</h3>
    <p>주측 ${h.value}점과 객측 ${g.value}점의 평균은 ${(h.value+g.value)/2}점입니다. ${Math.abs(h.value-g.value)<6?'두 점수 차가 6점 미만이면 팽팽하다고 표시합니다.':'두 점수 차가 6점 이상이면 높은 쪽을 우세로 표시합니다.'}</p>
    <p>전통 배치를 설명하기 위해 윤하가 만든 점수예요. 최종 지수는 0~100으로 제한하고 소수 첫째 자리에서 반올림합니다. 변화·갈등 등은 보조 지표이며 종합에 다시 더하지 않아요.</p>
    <p>${distribution(c,m.overall)}</p>
    <p class="tyNote">기본 55점과 각 배점은 윤하의 편집 기준입니다. 지휘관의 제약을 출발점이나 조력자의 제약보다 크게 반영했습니다. 태을과의 거리는 16자리 중 더 짧은 방향으로 세며, 1~2칸을 옆으로 봅니다.</p>
    <button data-ty="unfold">세부 항목 모두 펼치기</button>
  </div>
  <div class="tyPair">${auditSide(x,0)}${auditSide(x,1)}</div>
  <h3>지표별 계산</h3>
  <p>출발점, 대장, 참장 세 자리씩 총 여섯 자리에서 제약 ${x.blocks}건을 셌어요. 중앙·같은 자리·옆·정반대 중 하나만 셉니다. 그중 정반대는 ${x.collisions}건이고, 양측의 장수가 겹친 궁은 ${x.contacts}곳입니다.</p>
  ${Object.entries(x.raw).map(([k,[v,expr]])=>`<div id="tyCalc-${k}" class="tyCalc" tabindex="-1"><b>${labels[k]} ${m[k]}</b><p>${meanings[k]}</p><small>${expr} = ${+v.toFixed(2)}${m[k]!==v?' → '+m[k]:''}</small></div>`).join('')}
  <details><summary>모든 배점과 등급 보기</summary><p>양쪽 모두 기본 55점입니다. 태을 8·3·4궁은 주측, 9·2·7·6궁은 객측을 돕는 것으로 보고 해당 측 +8점, 반대 측 −8점입니다. 1궁은 0점입니다. 음양이 서로 보완되면 +8, 겹치면 −6입니다. 11 이상 장산 +5, 9 이하 단산 −4, 10은 0입니다. 상대보다 수가 크면 +6, 작으면 −6, 동수는 0입니다.</p>
  <p>출발점·대장·참장 순으로 같은 자리 −9·−14·−7점, 정반대 −7·−11·−6점, 옆 −4·−6·−3점, 중앙은 대장 −8점·참장 −4점입니다. 제약이 없으면 +3·+6·+3점입니다. 양측 장수가 한 궁에서 만나면 양쪽에 한 번씩 −6점입니다.</p>
  <p>${grades.map(([n,label])=>n+'점부터 '+label).reverse().join(' · ')}</p></details>
  <details><summary>어떻게 ${title(c)}을 구했나요?</summary><p>${schemes[c.s]} · ${c.range} 직전까지</p>
    <p>태을은 한 궁에 세 번 머뭅니다. 이번은 ${c.phase+1}번째로, ${['하늘','땅','사람'][c.phase]}을 보는 차례입니다. 이 순서 자체에는 점수를 주지 않습니다.</p>
    <p>${c.formula} = ${c.total}. 72로 나눈 나머지가 ${c.total%72}이므로 ${c.ju}국입니다. 나머지 0은 72국입니다.</p>
    <p>문창·시격에서 태을 직전까지 시계 방향으로 정궁의 번호를 더합니다. 사잇자리에서 출발하면 첫걸음을 1로 세고, 태을과 같은 곳에서 시작하면 그 궁의 수만 씁니다. 대장은 일의 자리, 참장은 대장 수의 세 배에서 일의 자리를 씁니다. 끝이 0이면 십의 자리를 취합니다.</p>
  </details>`
}
export const references=`<details class="sheet tyBox"><summary>처음 보는 말 · 용어 사전</summary>${glossary.map(([name,def])=>`<details><summary>${name}</summary><p>${def}</p></details>`).join('')}</details><details class="sheet tyBox"><summary>계산 기준과 출전</summary>${method}</details>`
export function boardTable(c){
  return `<details class="tyTable"><summary>태을식반 전체 · 16자리와 중앙</summary>
    <p>태을의 궁 번호는 기문둔갑과 다릅니다. 북쪽부터 시계 방향으로 읽어 보세요.</p>
    <table><thead><tr><th>자리</th><th>십육신</th><th>구궁</th><th>놓인 표시</th></tr></thead><tbody>
    ${Array.from({length:17},(_,n)=>{
      const slot=n===16?null:n,p=n===16?5:houses[n/2]
      return `<tr><th>${n===16?'중앙':ring[n]}</th><td>${godKo[n]||'중앙'}</td><td>${p?gua[p]+' '+palace(p):'사이'}</td><td>${Object.keys(c.places).filter(k=>c.places[k]===slot).map(k=>people[k][0]).join(' · ')||'비어 있음'}</td></tr>`
    }).join('')}</tbody></table></details>`
}
