import {han,ko} from '../rules.js'
import {dateStr,timeStr} from '../calendar.js'
import {direction as D,palace,gates,stars,spirits,instruments} from './engine.js'
import {gateInfo,starInfo,godInfo,goals,glossary,symbols} from './guide.js'
import {signed,grade,grades} from './score.js'

export const tag=v=>'data-grade="'+grade(v)+'"'
export const label=v=>grades[grade(v)][1]
export const place=n=>D[n]+'쪽'
export const name=n=>palace[n]+'궁('+n+')'
export const juName=b=>(b.ju>0?'양둔 ':'음둔 ')+Math.abs(b.ju)+'국'
const human=v=>v>0?'도움':v<0?'부담':'중립'
const badge=(text,v)=>`<span class="qPill" data-way="${Math.sign(v)}">${text}</span>`
const upDown=x=>x.factors.slice().sort((a,b)=>Math.abs(b.v)-Math.abs(a.v))
function highlighted(x,positive){
  const cond=x.signals.find(s=>s.name==='오불우시'&&!positive)??x.signals.find(s=>positive?s.v>0:s.v<0)
  const f=upDown(x).find(a=>positive?a.v>0:a.v<0)
  if(cond&&(!f||!positive&&(x.caps.length||Math.abs(f.v)<=5)))return [cond.name,cond.why]
  if(f)return [f.label,f.title==='겹친 조건'&&cond?cond.why:f.why]
  if(x.personalRow&&(positive?x.personalRow.v>0:x.personalRow.v<0))return ['나와의 관계',x.personalRow.why]
  return positive?['추진 요인','뚜렷하게 밀어주는 조건이 적으니 준비한 내용의 완성도를 먼저 확인하세요.']:['점검할 부분','현재 기준에 뚜렷한 감점은 없습니다. 일정과 상대방의 사정은 별도로 확인해 주세요.']
}
export function plain(x){
  const [good,help]=highlighted(x,true),[bad,care]=highlighted(x,false)
  const explain=(name,title,why,v)=>`<div>${badge(name,v)}<strong>${title}</strong><p>${why}</p></div>`
  const plus=explain('도움',good,help,1),minus=explain('점검',bad,care,-1)
  const amounts=[...x.factors,x.personalRow].filter(Boolean).map(a=>a.v)
  const gains=amounts.reduce((s,v)=>s+Math.max(0,v),0),losses=gains+50-x.raw
  const balance=`기본 50점에 도움이 되는 조건이 ${gains}점, 부담이 되는 조건이 ${losses}점입니다.`
  return `<div class="qPlain"><p class="qBalance">${balance}</p>${x.value<50||x.caps.length?minus+plus:plus+minus}</div>
    <p class="qAction"><b>${x.value>=60?'이렇게 해보세요':'먼저 준비할 일'}</b> ${goals[x.g][x.value>=60?3:4]}</p>`
}
export function breakdown(x){
  const sum=x.factors.map(f=>(f.v<0?'− ':'+ ')+Math.abs(f.v)).join(' ')
  return `<details id="qAudit" class="qDetail"><summary>${place(x.c.n)} ${goals[x.g][0]} ${x.value}점 · 계산과 풀이</summary>
    <p>50점에서 시작합니다. 각 항목은 비중 × 강도 ÷ 4로 계산합니다. 강도는 −2부터 +2까지이고, 비중이 20%인 항목은 최대 10점을 더하거나 뺍니다.</p>
    <div class="qMath">50 ${sum} = ${x.base}점
      ${x.personalRow?`<br>연명 반영　${x.base} ${signed(x.personalRow.v)} = ${x.raw}점`:''}
      <br>반올림 ${Math.round(x.raw)}점 · 0~${x.cap}점 범위 적용　<strong>${x.value}점 · ${label(x.value)}</strong>
    </div>
    ${x.caps.length?`<p>${x.caps.map(([k,v])=>k+' 상한 '+v+'점').join(' / ')}. 가장 낮은 상한을 적용합니다. ${Math.round(x.raw)>x.cap?'가점이 커도 이 조건 때문에 점수를 낮췄습니다.':'반올림한 값이 상한 이하여서 더 깎지 않았습니다.'}</p>`:''}
    <ol class="qReasons">${x.factors.map((f,i)=>`<li>
      <div class="qRow"><b>${f.title} · ${f.weight}%</b>${badge(human(f.v)+' '+signed(f.v)+'점',f.v)}</div>
      <strong>${f.label}</strong><p>${f.why}</p>
      ${i===6?x.signals.map(s=>`<p><b>${s.name} (강도 ${signed(s.v)})</b> ${s.why}</p>`).join(''):''}
      <small>${f.weight} × ${signed(f.rate)} ÷ 4 = ${signed(f.v)}점</small>
    </li>`).join('')}
    ${x.personalRow?`<li><div class="qRow"><b>${x.personalRow.name}</b>${badge(signed(x.personalRow.v)+'점',x.personalRow.v)}</div><p>${x.personalRow.why}</p><p>같은 방위의 일반 지수 ${x.normal}점 · 개인 지수 ${x.value}점</p></li>`:''}</ol>
  </details>`
}
export function boardDetails(b,list,x,expert){
  const source=name(b.source),skyCell=list.find(a=>a.c.guest).c
  const cell=n=>{
    if(n===5)return `<div class="qMiddle"><strong>중궁 · 5</strong><b>지반 ${b.earth[5]}</b><small>천금 → ${name(skyCell.n)}<br>중궁은 곤궁에 기탁</small></div>`
    const a=list.find(item=>item.c.n===n),c=a.c
    const flags=[n===b.leader?'직부성':'',n===b.envoy?'직사문':'',c.empty?'공망':'',c.horse?'역마':'',c.penalty?'격형':'',c.grave?'입묘':'',a.flow==='문박'||a.flow==='수제'?a.flow:''].filter(Boolean)
    return `<button data-q="dir" data-n="${n}" aria-pressed="${n===x.c.n}" ${tag(a.value)}>
      <small>${D[n]} · ${name(n)}</small><strong>${a.value}점 · ${label(a.value)}</strong>
      <span>천 ${c.sky}${c.guest?' + '+c.guest:''} / 지 ${c.ground}${n===2?' + '+b.earth[5]:''}</span>
      <b>${gates[c.door]} · ${stars[c.star]}${c.guest?'·천금':''}</b>
      <span>${spirits[c.god]}</span>
      <small class="qFlags">${flags.join(' · ')||'　'}</small>
    </button>`
  }
  return `<details id="qBoard" class="qDetail" ${expert?'open':''}><summary>기문국 원본 · ${juName(b)} · ${b.term.name} ${'상중하'[b.yuan]}원</summary>
    <p>전통 도표는 위가 남쪽, 왼쪽이 동쪽입니다. 방위를 선택하면 위의 판정도 바뀝니다. 천은 움직이는 조건인 천반, 지는 바탕인 지반입니다. + 뒤는 가운데에서 옮겨 온 글자입니다.</p>
    <div class="qPillars">${[b.year,b.month,b.day,b.hour].map((v,i)=>`<span>${'연월일시'[i]}주 <b>${han(v)}</b> ${ko(v)}</span>`).join('')}</div>
    <div class="qBoard">${[4,9,2,3,5,7,8,1,6].map(cell).join('')}</div>
    <h3>이 판을 만든 순서</h3>
    <ol>
      <li>${dateStr(b.term.t)} ${timeStr(b.term.t)}에 시작한 ${b.term.name}, 부두 ${b.fu}의 ${'상중하'[b.yuan]}원으로 ${juName(b)}을 정했습니다.</li>
      <li>${Math.abs(b.ju)}궁에서 ${instruments} 순으로 숫자를 ${b.ju>0?'올려':'내려'} 지반을 놓았습니다. 시주 ${han(b.hour)}의 순수 ${b.head}는 ${b.hidden}에 숨고, 이 글자의 원래 자리는 ${source}입니다.</li>
      <li>직부성 ${stars[b.source]}을 ${name(b.leader)}에 놓고 별과 천반을 돌렸습니다. 천금은 천예와 함께 움직입니다. 팔신은 직부부터 ${b.ju>0?'시계':'반시계'} 방향입니다.</li>
      <li>직사문 ${gates[b.anchor]}은 ${source}부터 ${b.hour%10}칸 ${b.ju>0?'순행':'역행'}해 ${name(b.raw)}${b.raw===5?'을 거쳐 곤궁(2)':''}에 놓았습니다. 시주 공망은 ${b.voids}, 역마는 ${b.horse}입니다.</li>
    </ol>
    <p>이 시각 전체에 해당하는 배치　${[b.badHour?'오불우시':'',...[[b.starShift,'구성'],[b.doorShift,'팔문']].map(([k,n])=>!k?n+' 복음':k===4?n+' 반음':'')].filter(Boolean).join(' · ')||'오불우시·복음·반음 없음'}</p>
    <p>삼기육의　${[...instruments].map(k=>k+' '+symbols[k]).join(' · ')}</p>
  </details>`
}
function glossaryBlock(title,entries){
  return `<h3>${title}</h3><dl>${entries.map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`
}
export function basics(){
  const list=(names,info)=>Object.keys(info).map(k=>[names[k]+'('+info[k][0]+') · '+info[k][1],info[k][2]])
  return `<details id="qWords" class="qDetail"><summary>처음 읽는 기문둔갑 · 용어와 상징</summary>
    <p>하고 싶은 일과 시간을 정하고, 움직일 방향이 있으면 고릅니다. 문은 하는 일, 별은 일을 펼치는 방식, 신은 주변 분위기라고 생각해 보세요. 세 요소와 주변 조건을 함께 비교합니다.</p>
    ${glossaryBlock('판을 읽는 순서',glossary)}
    ${glossaryBlock('팔문 · 무엇을 하려는가',list(gates,gateInfo))}
    ${glossaryBlock('구성 · 어떻게 풀어가는가',list(stars,starInfo))}
    ${glossaryBlock('팔신 · 주변 분위기는 어떤가',list(spirits,godInfo))}
    ${glossaryBlock('삼기육의 · 위아래 두 글자',Object.entries(symbols))}
  </details>`
}
export const method=`<h3>시가기문 · 전반기문 · 탁보법(拆補法)</h3>
  <p>양력 1901~2100년, 한국 표준시(UTC+9) 고정입니다. 과거 서머타임과 경도 보정은 적용하지 않습니다. 연주는 입춘, 월주는 12절, 국은 24절기의 절입 분에 바뀝니다. 윤하 만세력의 절기 자료를 공유하며 2051년부터는 천문 계산으로 추정합니다.</p>
  <p>자시가 시작되는 23시에 일주를 넘깁니다. 양력 하루에 들어오는 자시의 앞뒤와 절입 전후를 따로 표시합니다. 구간은 시작 시각을 포함하고 끝 시각은 다음 구간입니다. 중궁은 곤궁에 기탁하고 천금은 천예를 따릅니다. 입묘는 乙坤·丙乾·丁艮의 삼기입묘, 격형은 천반 육의에 적용합니다. 기탁한 천간도 입묘·격형에 포함합니다.</p>
  <h3>윤하 길흉 지수</h3>
  <p>기본 50점에 목적과 문 25%, 천반·지반 20%, 구성 10%, 팔신 10%, 문과 궁 15%, 계절 10%, 특수 조건 10%의 가감을 적용합니다. 천간 조합은 주된 글자로 청룡반수·비조질혈·청룡도주·백호창광·주작입강·등사요교·대격·소격·형격을 우선하고 나머지는 오행 관계로 풀이합니다. 모든 유파의 격국을 포괄하지 않습니다.</p>
  <p>문은 왕·상·휴·수·사, 별은 왕·상·휴·수·폐 순으로 +2, +1, 0, −1, −2를 부여합니다. 월지 오행과 같으면 문은 왕, 별은 상입니다. 문이 월지를 생하면 휴, 별이 월지를 생하면 왕입니다. 세부 강도와 사유는 선택한 방향의 계산에서 볼 수 있습니다.</p>
  <p>개인 기문은 선택한 명식의 연주 천간이 있는 천반 궁을 봅니다. 갑년은 해당 연주가 숨은 육의로 찾습니다. 대상 궁이 연명궁을 생하면 +6, 극하면 −6, 비화 +3, 연명궁이 상대를 생하면 −2, 극하면 −3점입니다. 같은 연주인 사람은 결과가 같습니다. 명식은 이 브라우저에서만 사용합니다.</p>
  <p>반올림 뒤 오불우시 또는 격형과 문박·입묘가 겹치면 39점, 공망·격형·삼기입묘·문박이 있으면 59점까지로 제한합니다. 자동 방위는 매 구간 최고점입니다. 동점은 북쪽부터 시계 방향으로 먼저 나오는 방위입니다. 고정 방위는 선택한 쪽만 봅니다.</p>
  <p>${grades.map(([n,l])=>l+' '+n+'점 이상').join(' · ')}</p>
  <p>전통 배치법을 바탕으로 현대적인 목적, 비중과 상한을 윤하에서 정했습니다. 점수는 성공 확률이 아닙니다. 실제 안전, 건강, 금전, 법률과 관련된 판단은 현실 조건과 전문가의 조언을 우선하세요.</p>
  <p class="qLinks"><a href="https://zh.wikisource.org/wiki/遁甲演義" target="_blank" rel="noreferrer">둔갑연의 ↗</a> · <a href="https://zh.wikisource.org/zh-hant/奇門遁甲元靈經" target="_blank" rel="noreferrer">기문둔갑원령경 ↗</a> · <a href="https://github.com/SpenserCai/qimen-rs/blob/main/docs/algorithm-sources.md" target="_blank" rel="noreferrer">전반 배치와 예제 ↗</a> · <a href="https://github.com/SpenserCai/qimen-rs/blob/main/docs/extensions.md" target="_blank" rel="noreferrer">문박과 형묘 ↗</a> · <a href="https://qimenjie.com/zh-Hant-TW/learn/how-to-read-the-chart" target="_blank" rel="noreferrer">기문국 대조 예제 ↗</a></p>`
