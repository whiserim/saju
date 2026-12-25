import {kstNow,DAY} from '../calendar.js'
import {stampText,offset,names,events,returns,solarReturn,calendarYear} from './sky.js'
import {houses,stars,lessons,situations} from './words.js'
import {comparePairs,path,advice,monthAge,signed} from './reading.js'
import {wheel,disk,formats} from './draw.js'
import {audit,unknown,panel,scoreTag,fold,btn,select,check,place,rubric,skyText,pct} from './panels.js'
import {escapeText} from '../chart.js'

function graph(data,index,current){
  const last=data.at(-1).to,xx=m=>40+900*m/last,xxi=p=>xx((p.m+p.to)/2),yy=v=>230-2*v
  const pt=p=>xxi(p)+','+yy(p.score)
  const tags=data.filter(p=>p.m===p.seg.from)
  return `<div class="qzGraph"><svg viewBox="0 0 968 272" aria-label="만 나이별 점수 그래프, 아래에서 시기를 선택할 수 있습니다">
    ${tags.map(({seg},i)=>`<rect x="${xx(seg.from)}" width="${xx(seg.to)-xx(seg.from)}" y="26" height="204" fill="currentColor" opacity="${i%2 ? .02 : .06}"/>
      <text x="${xx(seg.from)}" y="255" text-anchor="middle">${seg.from/12}세</text>`).join('')}
    ${[0,25,50,75,100].map(v=>`<text x="29" y="${yy(v)+5}" text-anchor="end">${v}</text><path d="M40 ${yy(v)}H940" stroke="currentColor" stroke-opacity="${v===50?.4:.13}" stroke-dasharray="4 3"/>`).join('')}
    <polyline points="${data.map(pt).join(' ')}" fill="none" stroke="var(--teal)" stroke-linejoin="round" stroke-width="2.6"/>
    ${[current,index].map((v,i)=>v<0?'':`<path d="M${xxi(data[v])} 27v203" stroke="${i?'var(--teal)':'#d59a54'}" stroke-width="2"/><circle cx="${xxi(data[v])}" cy="${yy(data[v].score)}" r="5" fill="${i?'var(--teal)':'#d59a54'}"/>`).join('')}
    ${data.map((p,i)=>`<rect data-qz="point" data-n="${i}" x="${xx(p.m)}" y="25" height="206" width="${xx(p.to)-xx(p.m)}" fill="transparent"><title>${monthAge(p.m)} · ${p.score}점</title></rect>`).join('')}
  </svg></div>`
}
export function timeline(s){
  if(!s.pals.length)return panel('평생 흐름',unknown)
  const {q,pals,domain}=s,data=path(q,pals,domain),today=kstNow()
  const current=data.findIndex(p=>today>=p.start&&today<p.end)
  const idx=s.point??Math.max(0,current)
  s.points=data
  const p=data[idx],before=data[idx-1],after=data[idx+1],seg=p.seg
  const title=domain<0?'종합':houses[domain][0]
  const topic=domain<0?seg.major:domain,area=houses[topic],major=houses[seg.major],minor=houses[p.minor]
  const delta=before?p.score-before.score:0
  const changes=before?p.rows.map((r,i)=>({title:r.title,value:r.points-before.rows[i].points})).filter(a=>a.value).sort((a,b)=>Math.abs(b.value)-Math.abs(a.value)):[]
  const sel=data.map(d=>monthAge(d.m)+' · '+d.range.slice(0,4)+'년 · '+d.score+'점')
  return `<div class="qzRow"><h2>평생 흐름</h2>${select('filter','분야',['종합',...houses.map(h=>h[0])],domain+1)}${btn('point',current,'지금으로',undefined,current<0)}</div>
   <p>배경이 바뀌면 긴 시기인 <b>대한</b>이 넘어가요. 선은 매년 생일에 읽는 <b>유년</b> 점수예요. 그래프나 아래 나이를 누르세요. ${current>=0?current===idx?'지금에 해당하는 구간을 선택했어요.':'금색은 현재, 파란색은 선택한 시점이에요.':''}</p>
   ${graph(data,idx,current)}
   <div class="qzRow qzSpans">${data.map((d,i)=>d.m===d.seg.from?btn('point',i,monthAge(d.m)+' · '+houses[d.seg.major][1],seg===d.seg):'').join('')}</div>
   <div class="qzRow">${btn('point',idx-1,'← 이전',undefined,!before)}${select('point','시기',sel,idx)}${btn('point',idx+1,'다음 →',undefined,!after)}</div>
   <div class="qzSplit"><div class="qzStack">
   ${panel(title+' · '+monthAge(p.m)+' '+scoreTag(p),`<small>${p.range} · 양력</small><p>${advice(p.score)}</p>
   <p>오래 이어지는 주제는 <b>${major[0]}</b>, 올해의 초점은 <b>${minor[0]}</b>이에요. ${minor[3]}</p>
   <p><b>${situations[topic][0]}</b> · ${situations[topic][1]} ${topic===p.minor?'':area[3]}</p>
   <div class="qzRow">${before?'직전 '+before.score+'점 → ':''}<b>선택 '+p.score+'점</b>${after?' → 다음 '+after.score+'점':''}</div>
   ${before?`<p><b>직전 구간과 ${signed(delta)}점 차이</b></p><p>${changes.length?changes.map(a=>a.title+' '+signed(a.value)+'점').join('<br>'):'가점과 감점이 모두 같아요.'}</p>`:''}
   ${btn('year',+p.range.slice(0,4),'이 해의 천문 사건 ↗')}`)}
   ${panel('지금 보는 대한 · '+major[1],`<p>${seg.range}<br>${monthAge(seg.from)}부터 ${monthAge(seg.to)} 직전까지</p>
      <p>${major[3]}</p>${btn('house',seg.major,'대한의 바탕 · '+pals[seg.major].score+'점 보기')}`)}
   </div>${audit(p)}</div>
   ${fold('시기와 점수를 정한 방법',cycleRules)}`
}
const cycleRules=`<p>명궁에서 시작해 상모·복덕·관록·천이·질액·처첩·노복·남녀·전택·형제·재백궁 순으로 읽습니다. 명궁 안의 도수를 3°씩 나눠 0~9를 얻고 10을 더한 기간을 첫 대한으로 봐요. 이후 10, 11, 15, 8, 7, 11, 4.5, 4.5, 4.5, 5, 5년씩 이동합니다. 소한은 명궁에서 매 생일 다음 궁으로 이동합니다. 전통 나이와 옛 도수표를 만 나이·양력 생일에 맞춘 근사이며 마지막 대한에서 마칩니다. 2월 29일은 평년에 2월 28일을 씁니다.</p>
  <p>종합은 대한 60%, 소한 40%입니다. 분야를 선택하면 그 궁 40%, 대한 35%, 소한 25%입니다. 같은 궁이 두 역할을 하면 두 비중이 합쳐집니다. 각 점수에서 50을 뺀 뒤 비중을 곱해 반올림합니다. 기본 50에 이 값들과 생일의 목성·토성 오행 관계를 합산합니다. 출생 시각과 같은 UTC+9 시각에 해당 분야(종합은 대한)와 같은 궁이면 1배, 삼합·맞은편은 0.5배입니다. 반년 경계는 별도 구간으로 나누고 그해 생일의 별 위치를 유지합니다.</p>`
export function phenomena(s){
  const {q,year}=s
  if(s.eventCache?.year!==year)s.eventCache={year,list:events(q,year),sun:solarReturn(q,year)}
  const {list,sun}=s.eventCache
  const start=Math.max(q.utc,Date.UTC(year,0,1)-offset)
  if(s.next?.start!==start)s.next={start,list:returns(q,start)}
  const birthYear=calendarYear(q.utc)
  const all=list.filter(e=>!e.title.includes('회귀')||e.t>q.utc+DAY)
  if(sun>q.utc+DAY)all.push({t:sun,title:'태양 회귀',detail:'태양이 태어난 날의 황경으로 돌아와요. 달력상 생일과 조금 다를 수 있어요.'})
  return `<div class="qzRow"><h2>다시 만나는 별</h2>${btn('year',year-1,'이전 해',undefined,year<=1900)}
  ${select('pickYear','연도',Array.from({length:266},(_,i)=>1900+i+'년'),year-1900)}${btn('year',year+1,'다음 해',undefined,year>=2165)}${btn('year',calendarYear(Date.now()),'올해')}</div>
  <p>태어난 순간의 별이 같은 황경으로 돌아오는 일을 회귀라고 해요. 역행할 때는 한 자리를 여러 번 지나기도 해요. 시각은 UTC+9 근삿값입니다.</p>
  <div class="qzGrid">${s.next.list.map(({i,t})=>panel(names[i]+'의 다음 회귀',`<small>${stampText(start)} 이후</small><p><b>${t?stampText(t):'탐색 범위 밖'}</b></p>
    <p>${i===5?'약 12년에 한 바퀴 도는 목성은 배움과 성장의 상징이에요. 이전보다 넓어진 경험을 떠올려 보세요.':'약 29년에 한 바퀴 도는 토성은 책임과 축적의 상징이에요. 오래 쌓아 온 것을 살펴보세요.'}</p>${t?btn('jump',t,'그 순간의 하늘 보기'):''}`)).join('')}</div>
  <h3>${year}년의 합·충·회귀</h3>
  <p>${year<birthYear?'출생 전이므로 회귀를 제외했어요. ':''}화성·목성·토성과 태양, 목성과 토성의 합·충을 찾아요. 사건을 누르면 하늘에서 출생 위치와 겹쳐 볼 수 있어요.</p>
  <div class="qzAudit">${all.sort((a,b)=>a.t-b.t).map(e=>`<div><div><b>${e.title}</b> · ${stampText(e.t)}<p>${e.detail}</p></div>${btn('jump',e.t,'열기 ↗')}</div>`).join('')||'해당하는 사건이 없어요.'}</div>`
}
const label=a=>escapeText([a.name,a.year+'.'+a.month+'.'+a.day,({solar:'양력',lunar:'음력',leap:'윤달'})[a.calendar],a.unknown?'시간 미상':a.hour+'시 '+a.minute+'분'].filter(Boolean).join(' · '))
export function compare(s){
  const {q,b,library}=s,pairs=comparePairs(q,b)
  const same=q.utc===b.utc
  return `<h2>두 사람의 하늘</h2><p>A는 지금 보고 있는 명식이에요. B는 보관함에서 고르세요. 위의 출생 정보를 바꾸고 명식 저장을 누르면 비교할 사람을 추가할 수 있어요.</p>
    <div class="qzRow">${select('partner','B',['체험용 예시 · 1992.09.08',...library.map(label)],s.partner)}${place('placeB',s.placeB)}</div>
    ${same?'<p>두 시각이 같습니다. 다른 명식을 선택하면 차이를 볼 수 있어요.</p>':''}
    <div class="qzGrid">${[q,b].map((v,j)=>panel((j?'B':'A')+' · '+label(v.c.a),`<div class="qzRow">${disk(v.base.moon.phase,78)}<div>${v.base.moon.label} · ${pct(v.base.moon.light)}<br>${v.place[0]} · ${v.life==null?'시간 미상, 정오 가정':skyText(v.base)}</div></div>
    <p>${v.life===null?'명주·신주 판독 보류':'명주 '+names[v.main]+' · '+stars[v.main][1]+'<br>신주 '+names[v.body]+' · '+stars[v.body][1]}</p>`)).join('')}</div>
    <div class="qzSplit"><div class="qzNight">${wheel(q,s.star,b.stars)}<small>바깥 한글은 A, 안쪽 한자는 B입니다. 원 위의 작은 점이 실제 황경을 가리켜요.</small></div>
    <div>${q.life===null||b.life===null?'<p>출생 시각이 없는 쪽은 정오를 가정했어요. 특히 달의 각도는 바뀔 수 있습니다.</p>':panel('같은 점과 다른 점',`<p>${q.main===b.main?'두 사람의 명주가 같아요. '+stars[q.main][3]+'이 공통 주제예요.':'A가 '+stars[q.main][1]+' 쪽에 주목할 때 B는 '+stars[b.main][1]+' 쪽을 먼저 볼 수 있어요.'}</p><p>${q.body===b.body?'두 사람의 신주가 같은 별을 가리켜요.':'일상에서 편한 방식은 다를 수 있어요. 각자 하루를 마무리하는 방법을 비교해 보세요.'}</p>`)}
    <h3>두 하늘 사이의 연결 ${pairs.length}개</h3><p>칠정끼리 황경 차이가 0°, 120°, 180°에서 4° 이내인 쌍을 가까운 순서로 봅니다. 관계의 좋고 나쁨을 판정하지 않아요.</p>
    ${pairs.map((p,i)=>`<details ${i?'':'open'}><summary>A ${names[p.a]} · B ${names[p.b]} · ${p.label} ${p.gap.toFixed(2)}°</summary><p>${stars[p.a][1]}과 ${stars[p.b][1]}의 만남이에요. ${p.meaning}</p><small>기준 ${p.angle}°에서 ${p.diff.toFixed(2)}° 차이</small></details>`).join('')||'이 범위에 들어오는 쌍은 없어요.'}</div></div>`
}
export function souvenir(s){
  const [,w,h]=formats[s.format],solo=s.format===3
  return `<h2>나의 하늘 간직하기</h2>
   <div class="qzSplit"><div class="qzPreview"><canvas aria-label="내 하늘 이미지 미리보기"></canvas></div>
   <div class="qzStack"><div class="qzRow">${formats.map(([title],i)=>btn('format',i,title,s.format===i)).join('')}</div>
   ${solo?'<p>밝은 면이 어느 쪽인지 보여주는 투명 배경의 달 그림이에요. 글자는 들어가지 않아요.</p>':`<p>태어난 순간의 달 모양과 열한 별의 황경을 담았어요. 위쪽 0°에서 시계 방향으로 읽습니다. 배경의 작은 별과 산은 장식이에요.</p>
     <div class="qzRow">${s.q.c.a.name?check('withName','이름 넣기',s.withName):''}${check('withTime','생년월일·시각 넣기',s.withTime)}</div>`}
   <small>이 브라우저에서 그림을 만듭니다. 공유하기 전에 개인정보가 있는지 확인하세요.</small>
   ${btn('download',0,'PNG 저장 · '+w+' × '+h)}<p role="status" id="qzExport"></p></div></div>`
}
export const method=`<article><h3>칠정사여 읽는 법</h3>${lessons.map(([h,t])=>'<h4>'+h+'</h4><p>'+t+'</p>').join('')}
  <h3>계산 방법과 한계</h3><p>출생 시각은 만세력의 한국 시각 설정을 적용하고 실제 순간을 UTC로 환산합니다. 천체 위치에는 진태양시 보정을 다시 더하지 않습니다. 시각 미상은 정오로 추정하고 명궁·점수는 보류합니다.</p>
  <p><a href="https://github.com/cosinekitty/astronomy" target="_blank" rel="noreferrer">Astronomy Engine</a>으로 지구 중심의 날짜 기준 황경·위도, 관측지 지평 좌표(해발 0m, 대기 굴절 제외), 달의 위상과 식을 구합니다. 달 그림은 북반구의 표준 방향입니다. 회귀와 합·충은 황경차의 부호 변화를 탐색해 근사하므로 정지점 근처의 아주 짧은 재통과는 누락될 수 있어요.</p>
  <p>사여는 관측 천체와 구별합니다. 자기는 수시력의 기점과 10227.1792일 주기를 쓰고, 28수는 기수 기점과 수시력의 부등폭을 현대 각도로 환산해 세차를 근사합니다. 월패는 달의 평균 원지점, 나후는 평균 하강 교점, 계도는 평균 상승 교점입니다. 평균 궤도 요소는 미우스의 천문 알고리즘을 따릅니다. 명칭을 반대로 쓰는 문헌도 있어요.</p>
  <p>춘분점에서 술궁으로 시작해 30°씩 나눕니다. 묘시 기명법을 간략화해 태양 황경 + 30° × (자시부터 센 시지 번호 − 3)으로 명도를 둡니다. 자시는 0입니다. 실제 지평선 상승점과 구분합니다. 명도와 달이 든 수의 도주를 각각 명주와 신주로 택합니다. 궁의 강약은 성학대성, 자리 선호는 삼신통재(三辰通載) 총론 계열을 참조합니다.</p>
  <h3>윤하의 해석 지수</h3><p>고전이 정한 표준 점수는 없습니다. 아래 수치와 현대어 풀이는 전통 상징을 탐색하기 위한 윤하의 규칙입니다.</p>${rubric}${cycleRules}
  <p><a target="_blank" rel="noreferrer" href="https://zh.wikisource.org/wiki/欽定古今圖書集成/博物彙編/藝術典/第567卷">장과성종 · 명궁과 행한</a> · <a target="_blank" rel="noreferrer" href="https://lhttjdr.github.io/calendar/docs/folk/qizheng">역법과 성명법 대조</a> · <a target="_blank" rel="noreferrer" href="https://goodstar.app/zh-CN/qizheng/methods/shoushi-mansions-ziqi">수시력의 28수와 자기</a></p></article>`
