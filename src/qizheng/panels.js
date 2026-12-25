import {dateStr} from '../calendar.js'
import {names,cities,scene,stampText,degree,moonFacts,eclipses,offset,rulers,arc} from './sky.js'
import {stars,houses,lessons,situations} from './words.js'
import {branch,grade,mood,advice,signed,houseOf,position} from './reading.js'
import {wheel,disk,panorama,colors} from './draw.js'
export {audit,unknown,panel,fold,rubric,skyText,pct}
export const btn=(action,n,text,active,disabled=false)=>`<button type="button" data-qz="${action}" data-n="${n}"${active===undefined?'':' aria-pressed="'+!!active+'"'}${disabled?' disabled':''}>${text}</button>`
export const select=(action,title,options,idx)=>`<label>${title} <select data-qz="${action}">${options.map((o,i)=>`<option value="${i}" ${i===idx?'selected':''}>${o}</option>`).join('')}</select></label>`
export const check=(a,title,yes)=>`<label><input type="checkbox" role="switch" data-qz="${a}" ${yes?'checked':''}> ${title}</label>`
export const place=(a,i)=>select(a,'관측지',cities.map(c=>c[0]),i)
const list=items=>items.join(' · ')||'없음'
const namesOf=vs=>list(vs.map(v=>names[v.i]))
const pct=v=>(v*100).toFixed(1)+'%'
const unknown='출생 시각이 있어야 명궁을 정할 수 있어요. 위에서 ‘시간 모름’을 해제하고 시각을 입력한 뒤 하늘 보기를 눌러 주세요.'
const date=t=>dateStr(t+offset)
const columns=(headers,rows)=>`<div class="qzScroll" tabindex="0"><table><thead><tr>${headers.map(h=>'<th>'+h+'</th>').join('')}</tr></thead><tbody>${rows.map(r=>'<tr>'+r.map(t=>'<td>'+t+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`
const panel=(title,content)=>`<section class="qzBox"><h3>${title}</h3>${content}</section>`
const fold=(title,content)=>`<details><summary>${title}</summary>${content}</details>`
const skyText=b=>b.planets[0].alt>=0?'해가 떠 있던 낮':'해가 지평선 아래 있던 때'
const duo=p=>names[p.b]+'과 '+names[p.a]+' · '+degree(p.separation)
const superlative=(pals,high)=>[...pals].sort((a,b)=>(b.score-a.score)*(high?1:-1))[0]
export function intro({q,pals}){
  const b=q.base,moon=b.moon,up=b.planets.filter(v=>v.alt>=0)
  const week='일월화수목금토'[new Date(q.c.birth).getUTCDay()]
  const main=q.life===null?'달과 별의 위치를 정오로 가정했어요':week+'요일, '+(q.night?'해가 지평선 아래 있었어요':'해가 떠 있던 낮이었어요')
  const above=up.length?namesOf(up)+'이 지평선 위에 있었어요.':'칠정이 모두 지평선 아래에 있었어요.'
  return `<div class="qzHero"><div><small>태어난 날의 하늘  ·  ${q.place[0]}</small>
    <h2>${main}</h2><p>${above} 하늘에서 가장 가까운 쌍은 ${names[b.closest.b]}과 ${names[b.closest.a]}이었어요. 두 방향의 차이는 ${degree(b.closest.separation)}였어요.</p>
    <div class="qzRow">${btn('tab',1,'하늘 움직여 보기 ↗')}${btn('tab',2,'내 명반 보기 ↗')}</div></div>
    <div>${disk(moon.phase,144)}<strong>${moon.label} · ${pct(moon.light)}</strong><small>달의 밝은 면 비율</small></div></div>
    <div class="qzGrid">
      ${panel('칠정사여가 처음이라면','<p>'+lessons[0][1]+'</p><p>태어난 순간의 배치를 동그란 지도에 옮겨, 성향과 생활의 여러 면을 풀어 보는 동아시아 전통 점성술이에요.</p>'+btn('tab',2,'열한 별 알아보기'))}
      ${q.life===null?panel('시각이 필요한 풀이',unknown):panel('나를 읽는 두 별',`<p>명주 <b>${names[q.main]}</b>은 ${stars[q.main][3]}을, 신주 <b>${names[q.body]}</b>은 ${stars[q.body][3]}을 상징해요.</p>${btn('tab',3,'두 별을 고른 이유')}`)}
      ${pals.length?panel('먼저 살펴볼 주제',[true,false].map(high=>{
        const p=superlative(pals,high)
        return `<p>${high?'상대적으로 높은 분야':'상대적으로 낮은 분야'}<br>${btn('house',p.id,houses[p.id][0]+' · '+grade(p.score)+' '+p.score+'점 ↗')}</p>`
      }).join('')):panel('달을 간직해 보세요','<p>이날의 달 모양을 배경화면이나 투명 이미지로 저장할 수 있어요.</p>'+btn('tab',8,'그림으로 저장'))}
    </div>`
}
export function skyView(s){
  const {q,t}=s,b=t===q.utc?q.base:scene(t,q.place),birth=t===q.utc
  if(s.facts?.t!==t)s.facts={t,...moonFacts(t),eclipses:eclipses(t)}
  const f=s.facts,up=b.planets.filter(p=>p.alt>=0)
  return `<div class="qzRow"><h2>${birth?'태어난 날':q.place[0]+'의 하늘'} · ${stampText(t)}</h2><small>UTC+9</small>${check('overlay','출생 위치 겹쳐 보기',s.overlay)}</div>
    <div class="qzRow">${['−1년','−1일','−1시간','출생','+1시간','+1일','+1년','현재'].map((a,i)=>btn('move',i,a)).join('')}</div>
    <div class="qzSplit"><div class="qzNight">${panorama(b,s.overlay&&!birth?q.base:null)}
      <p>${skyText(b)} · 지평선 위 ${up.length}개</p><small>북쪽에서 한 바퀴 펼친 하늘이에요. 선 끝의 점이 실제 위치예요. ${s.overlay&&!birth?'빈 원 속 한자는 태어난 날의 위치예요.':''} 밝은 하늘, 날씨, 지형에 따라 눈에 보이지 않을 수 있어요.</small></div>
      <div class="qzStack">${panel(b.moon.label+' · '+pct(b.moon.light),`<div class="qzRow">${disk(b.moon.phase,78)}<p>삭부터 ${f.age.toFixed(1)}일 지났어요.<br>다음 보름은 ${date(f.full)}이에요.</p></div>`)}
      ${panel('눈여겨볼 배치',`<p>두 방향의 차이가 가장 작은 쌍<br><b>${duo(b.closest)}</b></p><p>태양에 가장 가까운 천체<br><b>${names[b.sunNear.a]} · ${degree(b.sunNear.separation)}</b></p><p>역행 중 · ${namesOf(b.planets.filter(p=>p.retro))}</p><small>지구에서 본 방향 사이의 각도예요. 역행은 배경 별에 비해 뒤로 움직이는 듯 보이는 현상이에요.</small>`)}
      </div></div>
    ${fold('칠정의 위치와 움직임',columns(['천체','방위각','고도','황경','하루 변화','출생과 황경차'],b.planets.map(p=>[names[p.i],degree(p.az),degree(p.alt),degree(p.x),signed(+p.speed.toFixed(3))+'°',degree(arc(q.stars[p.i].x,p.x))]))+'<p>방위각은 북쪽 0°, 동쪽 90°로 돌아갑니다. 고도는 지평선을 기준으로 한 높이예요. 1일 변화량은 전후 12시간 차이입니다.</p>')}
    <h3>이 시점에서 가장 가까운 일식과 월식</h3><p>전 세계를 기준으로 찾은 최대 식 시각이에요. 선택한 도시에서 관측할 수 있는지는 별개예요.</p>
    <div class="qzRow">${f.eclipses.map(e=>btn('jump',e.peak,e.kind+e.type+' · '+stampText(e.peak)+' 열기')).join('')}</div>`
}
function starCard(q,i){
  const v=q.stars[i],a=stars[i],id=houseOf(q,v.s)
  return `<div class="qzBox"><div class="qzRow">${i===1?disk(q.base.moon.phase,62):`<span aria-hidden="true" class="qzOrb qzOrb${i}" style="--tint:${colors[i]}">${i>=7?a[0]:""}</span>`}<h2>${names[i]} <small>${a[0]}</small> · ${a[1]}</h2></div>
    <small>${i<7?'칠정 · 실제 천체':'사여 · 계산한 자리'}</small><p>${a[2]}</p>
    <h3>내 하늘에서는</h3><p>하늘 한 바퀴를 360°로 놓으면 이 별의 위치는 ${degree(v.x)}예요. 이 각도를 황경이라고 해요. 열두 칸으로 나누면 ${branch(v.s)}궁, 스물여덟 칸으로 나누면 ${v.m.name}에 들어요. ${i<7?(v.alt<0?'지평선 아래':'지평선 위')+'에 있었어요.':''}</p>
    <p>${id==null?'시각이 없어 삶의 분야를 연결하지 않았어요.':houses[id][0]+' 분야에서 '+a[3]+'을 떠올려 보세요.'}</p>
    <p><b>살릴 점</b> ${a[4]}</p><p><b>살필 점</b> ${a[5]}</p>
    ${id==null?'':btn('house',id,houses[id][1]+' 점수 근거 ↗')}</div>`
}
export function plate(s){
  const {q,star}=s
  return `<h2>열한 별로 읽는 내 명반</h2><p>원은 태양이 지나는 길을 열두 칸으로 나눈 지도예요. 위쪽부터 시계 방향으로 읽어요. 점은 별의 위치이고 선은 이름표와 이어져요.</p>
    <div class="qzRow">${names.map((n,i)=>btn('star',i,n,star===i)).join('')}</div>
    <div class="qzSplit"><div class="qzNight">${wheel(q,star)}<small>별 이름을 누르면 그 별의 풀이가 열려요. 사여 네 자리는 실제로 보이는 별이 아니에요.</small></div>${starCard(q,star)}</div>
    ${fold('열한 별의 12궁·28수와 전통 배치',columns(['별','황경','궁','분야','28수 안 위치','도주','배치'],q.stars.map(v=>[names[v.i],degree(v.x),branch(v.s),houses[houseOf(q,v.s)]?.[1]??'미정',v.m.name+' '+degree(v.m.within),names[v.m.lord],position(v)]))+'<p>같은 하늘을 서로 다른 폭의 28칸으로 나눠 보기도 해요. 각 칸의 대표 별을 도주라고 불러요. 묘·왕·낙 등은 그 위치에서 역할을 얼마나 편하게 드러내는지 읽는 전통 분류예요.</p>')}`
}
export function personality({q}){
  if(q.life===null)return panel('명주와 신주',unknown)
  const first=q.stars[q.main],second=q.stars[q.body]
  return `<h2>나를 읽는 두 별 · ${names[q.main]}과 ${names[q.body]}</h2>
    <p>${q.main===q.body?'같은 별이 두 역할을 맡았어요. 선택할 때와 생활할 때 같은 주제가 반복된다고 해석해요.':'무엇을 향해 가는지와 일상에서 어떻게 반응하는지를 나누어 살펴보세요.'}</p>
    <div class="qzGrid">${[first,second].map((v,j)=>{
      const a=stars[v.i],h=houses[houseOf(q,v.s)]
      return panel((j?'일상의 반응 · 신주 ':'선택의 방향 · 명주 ')+names[v.i],`<p><b>${a[1]}</b> · ${a[3]}</p><p>${a[4]}</p><p>${a[5]}</p>
      <p>이 별은 <b>${h[1]}</b>에 있어요. ${h[3]}</p><hr>
      <p>${j?'달의 위치 '+degree(q.stars[1].x)+' → '+q.stars[1].m.name:'태양 '+degree(q.stars[0].x)+'와 '+'자축인묘진사오미신유술해'[q.hour]+'시 → 명도 '+degree(q.asc)+' → '+q.mans.name} → 대표 별 ${names[v.i]}</p>${btn('look',v.i,'명반에서 찾기') }`)
    }).join('')}</div>
    ${panel('명궁과 명주는 어떻게 다를까요?',`<p>명궁은 ‘나’의 출발 칸인 ${branch(q.life)}궁이에요. 이 칸의 주인은 ${names[rulers[q.life]]}이에요. 명주는 더 촘촘한 28수로 명도 자리를 찾아 정하므로, 이 칸의 주인과 다를 수 있어요.</p>${btn('house',0,'명궁 점수 살펴보기')}`)}`
}
export const scoreTag=p=>`<b class="qzGrade ${mood(p.score)}">${grade(p.score)} ${p.score}점</b>`
const scoreNote='점수는 윤하가 전통 상징에 배점을 붙인 해석 지수예요. 사건이나 성공 확률을 예측하지 않아요.'
const rubric=`<p>90 이상 대길 · 75~89 길 · 60~74 소길 · 40~59 평 · 25~39 소흉 · 10~24 흉 · 0~9 대흉</p>
 <p>모든 분야는 50점에서 출발합니다. 궁주 자리의 묘 +12, 왕 +10, 낙 +7, 희 +6, 호 +4, 순 +3, 노 −10, 그 밖은 0점입니다. 강궁은 명·관록·복덕·처첩·남녀·전택·천이궁, 약궁은 나머지 다섯 궁입니다. 입원 +9, 승전 +7, 강궁 +4 또는 약궁 −4, 오행성 역행 −6을 따로 합칩니다. 자리 선호와 자기 자리 여부는 서로 다른 항목이에요.</p>
 <p>궁주를 기준으로 같은 오행 +5, 내가 생하면 −3, 내가 극하면 +2, 나를 극하면 −10, 나를 생하면 +9예요. 일·화·나후는 화, 월·수·월패는 수, 목·자기는 목, 토·계도는 토, 금성은 금입니다.</p>
 <p>궁주 자신은 한 번 더 세지 않아요. 다른 별은 대상 궁 안 1배, 궁주와 같은 궁 0.8배, 네 칸 떨어진 삼합과 여섯 칸 떨어진 맞은편 0.5배 순으로 첫 조건 한 번만 적용해요. 그 밖은 0점입니다. 다른 별이 같은 궁에 있으면 동궁이라고 불러요. 각 항목은 정수로 반올림하며 정확히 중간이면 큰 수를 택해요. 마지막에 0~100으로 제한해요.</p>`
function audit(p){
  return `<div class="qzAudit"><h3>어떻게 ${p.score}점이 됐나요?</h3>
    <p>기본 50 + 도움 ${p.up} − 부담 ${p.down} = ${p.sum}${p.sum===p.score?'':' → 범위 조정 '+p.score}점</p>
    ${p.rows.map(r=>`<div><div><strong>${r.title}</strong><p>${r.why}</p>${r.id==null?'':btn('house',r.id,'이 궁의 원점수 근거 ↗')}</div><b class="${mood(r.points>0?80:r.points<0?10:50)}">${signed(r.points)}점</b></div>`).join('')}
    ${p.excluded?.length?`<p><b>이번 계산에서 빠진 별</b><br>${p.excluded.join(" · ")}<br>대상 궁, 궁주가 있는 궁, 삼합, 맞은편 어느 곳에도 없어 더하거나 빼지 않았어요.</p>`:""}<small>${scoreNote}</small>${fold('전체 배점표와 길흉 구간',rubric)}</div>`
}
export function domains({q,pals,house}){
  if(!pals.length)return panel('열두 궁',unknown)
  const p=pals[house],h=houses[house],o=stars[p.owner]
  const strongest=[...p.rows].sort((a,b)=>Math.abs(b.points)-Math.abs(a.points))[0]
  return `<h2>삶의 열두 분야</h2><p>궁은 삶의 한 분야를 살펴보는 칸이에요. 궁을 고르면 어떤 별이 그 점수를 만들었는지 볼 수 있어요.</p>
    <div class="qzTiles">${pals.map(v=>btn('house',v.id,`<span>${houses[v.id][0]}</span>${scoreTag(v)}`,house===v.id)).join('')}</div>
    <div class="qzSplit"><div class="qzStack">${panel(h[0]+' · '+h[1]+' '+scoreTag(p),`<p>${h[2]}${h[2].endsWith('지')?'':'을'} 살펴봐요. ${advice(p.score)}</p><h3>생활 속에서 떠올려 보기</h3><p>${situations[p.id][1]}</p>
     <h3>무엇이 가장 크게 작용했나요?</h3><p>${strongest.title} (${signed(strongest.points)}점) · ${strongest.why}</p>
     <p>각 칸의 담당 별을 궁주라고 해요. ${branch(p.s)}궁을 맡은 <b>${names[p.owner]}</b>은 ${houses[p.at][1]}에 있어요. 이 분야에서 ${o[3]}을 떠올려 보세요.</p>
     ${btn('look',p.owner,names[p.owner]+'을 명반에서 찾기')}<p><b>이 칸의 별</b> · ${namesOf(p.residents)}${p.residents.length?'':'<br>빈 궁도 담당 별과 주변 궁을 통해 읽습니다.'}</p>
     <p>${h[3]}</p>${btn('domain',p.id,'이 주제의 평생 흐름 ↗')}`)}
     ${panel('신호의 세기와 엇갈림',`<p>세기 ${p.strength} · 도움 ${p.up}과 부담 ${p.down}을 더한 값이에요. 어느 쪽이든 작용이 많으면 커져요.</p><p>엇갈림 ${p.mixed} · 두 방향 중 작은 값이에요. ${p.mixed?'서로 상쇄된 점수가 있어요. 도움과 부담을 함께 읽어 보세요.':'신호가 한쪽에 모여 있어요.'}</p>`)}</div>
     ${audit(p)}</div>`
}
