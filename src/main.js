import {defaults,natal,normalize,kstNow,pad,dateStr,lunar} from './calendar.js'
import {ko,relations} from './rules.js'
import {icon,result,links,table,readingDetail,recordLabel as label,summary,ageText,naeumVisible} from './chart.js'
import {reset,flowClick,selectedPeriods,revealPeriods} from './flows.js'
import {glassLight} from './glass.js'

const $=k=>document.getElementById(k)
const key='dalgyul.charts.v1'
const naeumKey='dalgyul.naeum'
let chart, example=true, library=[], timer
const identity=a=>JSON.stringify(normalize(a))
const saved=a=>library.some(b=>identity(a)===identity(b))
const siteName=document.title
const sections=[...document.querySelectorAll('.sections a')]
let ziwei, loadingZiwei
async function syncZiwei(){
  if($('ziweiView').hidden)return
  try{
    if(!ziwei){
      $('ziweiView').innerHTML='<p class="sheet" role="status">자미두수 명반을 불러오는 중입니다.</p>'
      loadingZiwei??=import('./ziwei/view.js')
      const module=await loadingZiwei
      ziwei??=module.createView($('ziweiView'))
    }
    if(!$('ziweiView').hidden)ziwei.show(chart,example,saved(chart.a))
  }catch(e){
    loadingZiwei=null
    $('ziweiView').innerHTML='<p class="sheet" role="alert">명반을 불러올 수 없습니다. 새로고침 후 다시 시도해 주세요.</p>'
    console.error(e)
  }
}
let qimen,loadingQimen
async function syncQimen(){
  const view=$('qimenView')
  if(view.hidden)return
  try{
    if(!qimen){
      view.innerHTML='<p class="sheet" role="status">기문국을 계산하고 있습니다.</p>'
      loadingQimen??=import('./qimen/view.js')
      const module=await loadingQimen
      qimen??=module.createQimen(view)
    }
    if(!view.hidden)qimen.show(chart,example,library)
  }catch(e){
    loadingQimen=null
    view.innerHTML='<p class="sheet" role="alert">기문국을 불러올 수 없습니다. 새로고침 후 다시 시도해 주세요.</p>'
    console.error(e)
  }
}
let qizheng
async function syncQizheng(){
  const view=$('qizhengView')
  if(view.hidden)return
  try{
    if(!qizheng){
      view.innerHTML='<p class="sheet" role="status">태어난 날의 하늘을 계산하고 있습니다.</p>'
      const module=await import('./qizheng/view.js')
      qizheng??=module.createQizheng(view)
    }
    if(!view.hidden)qizheng.show(chart,example,library,saved(chart.a))
  }catch(e){
    console.error(e)
    view.innerHTML='<p class="sheet" role="alert">칠정사여를 불러오지 못했습니다. 새로고침 후 다시 시도해 주세요.</p>'
  }
}
let taiyi,loadingTaiyi
async function syncTaiyi(){
  const view=$('taiyiView')
  if(view.hidden)return
  try{
    if(!taiyi){
      view.innerHTML='<p class="sheet" role="status">태을식반을 불러오는 중입니다.</p>'
      loadingTaiyi??=import('./taiyi/view.js')
      const module=await loadingTaiyi
      taiyi??=module.createTaiyi(view)
    }
    if(!view.hidden)taiyi.show(chart,example,library)
  }catch(e){
    loadingTaiyi=null
    taiyi?.stop()
    taiyi=null
    view.innerHTML='<p class="sheet" role="alert">태을식반을 불러올 수 없습니다. 새로고침 후 다시 시도해 주세요.</p>'
    console.error(e)
  }
}
let liuren,loadingLiuren
async function syncLiuren(){
  const view=$('liurenView')
  if(liuren||view.hidden)return
  view.innerHTML='<p class="sheet" role="status">육임신과를 불러오고 있어요.</p>'
  try{
    loadingLiuren??=import('./liuren/view.js')
    const module=await loadingLiuren
    liuren??=module.createLiuren(view)
  }catch(e){
    loadingLiuren=null
    view.innerHTML='<p class="sheet" role="alert">육임신과를 불러오지 못했어요. 새로고침 후 다시 시도해 주세요.</p>'
    console.error(e)
  }
}
const sectionFor=hash=>sections.find(link=>link.hash===hash)??sections[0]
function selectSection(hash){
  const active=sectionFor(hash)
  const home=active===sections[0]
  const {seal,preview}=active.dataset
  const title=active.textContent
  for(const link of sections){
    if(link===active)link.setAttribute('aria-current','page')
    else link.removeAttribute('aria-current')
  }
  document.title=home?siteName:title+' · '+siteName
  document.querySelector('.hero h1').textContent=home?'사주 만세력':title
  document.querySelector('.seal').replaceChildren(seal[0],document.createElement('br'),seal[1])
  // Keep the form, selected periods and scroll positions mounted across sections.
  const returning=$('preview').contains(document.activeElement)
  const purple=active.hash==='#ziwei'
  document.documentElement.toggleAttribute('data-ziwei',purple)
  $('manseView').hidden=!home
  $('ziweiView').hidden=!purple
  const qi=active.hash==='#qimen'
  $('qimenView').hidden=!qi
  const sky=active.hash==='#qizheng'
  $('qizhengView').hidden=!sky
  $('birthForm').hidden=!home&&!purple&&!sky
  const ty=active.hash==='#taiyi'
  $('taiyiView').hidden=!ty
  const liu=active.hash==='#liuren'
  $('liurenView').hidden=!liu
  $('preview').hidden=home||purple||qi||sky||ty||liu
  if(liu)syncLiuren()
  if(ty)syncTaiyi()
  else taiyi?.stop()
  $('submitCaption').textContent=sky?'하늘 보기':purple?'명반 보기':'만세력 보기'
  setState()
  if(sky)syncQizheng()
  if(purple)syncZiwei()
  if(qi)syncQimen()
  if(home)revealPeriods()
  if(!$('preview').hidden){
    $('previewTitle').textContent=title+' 준비 중'
    $('previewText').textContent=preview
  }
  if(returning)active.focus({preventScroll:true})
}
window.addEventListener('hashchange',()=>selectSection(location.hash))
function setTheme(dark,persist=false){
  const next=dark?'dark':'light'
  document.documentElement.dataset.theme=next
  $('theme').setAttribute('aria-pressed',String(dark))
  $('theme').title=dark?'라이트 테마로 전환':'다크 테마로 전환'
  $('theme').innerHTML=icon(dark?'sun':'moon')
  if(persist){
    try{localStorage.setItem('dalgyul.theme',next)}
    catch{toast('이 브라우저에서는 테마를 저장할 수 없습니다.')}
  }
}
function toast(text){
  $('toast').textContent=text
  $('toast').className='show'
  clearTimeout(timer);timer=setTimeout(()=>$('toast').className='',3300)
}
function parseList(arr){
  if(!Array.isArray(arr)||arr.length>2000)throw Error('2,000개 이하의 명식 목록만 지원합니다.')
  return arr.map(a=>{
    if(!a||typeof a!=='object'||!Object.keys(defaults).every(k=>Object.hasOwn(a,k))||Object.keys(defaults).some(k=>a[k]===null&&!(a.unknown&&['hour','minute'].includes(k))))throw Error('백업 파일의 명식 형식이 다릅니다.')
    return natal(a).a
  })
}
let storageFailed=false
function read(){
  try{library=parseList(JSON.parse(localStorage.getItem(key)||'[]'));storageFailed=false}
  catch{storageFailed=true;toast('브라우저 저장소에 접근할 수 없습니다. 사이트 데이터 설정을 확인해 주세요.')}
  $('savedCount').textContent=library.length
}
function updateLibrary(next){
  if(storageFailed)throw Error('기존 목록을 안전하게 읽을 수 없어 변경하지 않았습니다.')
  if(next.length>2000)throw Error('최대 2,000개까지 저장할 수 있습니다.')
  localStorage.setItem(key,JSON.stringify(next))
  library=next
  $('savedCount').textContent=library.length
  renderChart()
}
function fill(a){
  $('nickname').value=a.name??''
  for(const k of Object.keys(defaults)){
    if(k==='sex')$(a.sex==='M'?'male':'female').checked=true
    else if(k==='unknown')$(k).checked=a[k]
    else $(k).value=['month','day','hour','minute'].includes(k)?pad(a[k]??0):a[k]
  }
  setState()
}
function setState(){
  const unknown=$('unknown').checked, clock=$('clock').value
  $('hour').disabled=$('minute').disabled=unknown
  $('roll').disabled=unknown
  $('longitude').disabled=unknown||clock!=='solarTime'
  $('fold').disabled=unknown||clock==='fixed'
  $('basis').textContent=(clock==='legal'?'한국 법정시':clock==='fixed'?'UTC+9 고정':'진태양시')+(unknown?($('ziweiView').hidden?' · 시주 제외':' · 시진 가정'):$('roll').value==='23'?' · 23시 날짜 변경':' · 자정 날짜 변경')+' · 만 나이 기준'
}
function syncNaeumTips(){
  const visible=naeumVisible()
  for(const cell of $('result').querySelectorAll('[data-naeum-tip]')){
    if(visible)cell.title=cell.dataset.naeumTip
    else cell.removeAttribute('title')
  }
}
// Change the display in place so focus, timeline positions and the selected day stay intact.
function setNaeum(visible){
  document.documentElement.dataset.naeum=visible?'on':'off'
  if($('showNaeum'))$('showNaeum').checked=visible
  syncNaeumTips()
}
$('result').addEventListener('change',e=>{
  if(e.target.id!=='showNaeum')return
  setNaeum(e.target.checked)
  try{localStorage.setItem(naeumKey,document.documentElement.dataset.naeum)}
  catch{toast('이 브라우저에서는 납음오행 표시 설정을 저장할 수 없습니다.')}
})
function renderChart(){
  $('result').innerHTML=result(chart,example,saved(chart.a),selectedPeriods())
  syncNaeumTips()
  syncZiwei()
  syncQizheng()
  syncQimen()
  syncTaiyi()
}
function show(a){
  $('birthForm').classList.remove('zEditing')
  chart=natal(a);fill(chart.a);reset(chart,renderChart)
  $('error').textContent=''
}
function dialog(title,html,wide=false){
  $('modalTitle').textContent=title
  $('modalBody').innerHTML=html
  $('dialog').classList.toggle('wide',wide)
  if(!$('dialog').open)$('dialog').showModal()
  $('dialog').scrollTop=0
}
function notice(message){
  if($('dialog').open){
    let p=$('modalBody').querySelector('[role=status]')
    if(!p){p=document.createElement('p');p.className='note';p.setAttribute('role','status');$('modalBody').prepend(p)}
    p.textContent=message;$('dialog').scrollTop=0
  }else toast(message)
}
function list(){
  dialog('명식 보관함 · '+library.length,`<p class="muted">명식은 이 PC 또는 기기의 현재 브라우저에만 저장됩니다. 서버로 보내지 않으며 쿠키·캐시 초기화 시 사이트 데이터까지 삭제하면 명식도 사라집니다.</p>
  <div class="tools"><button class="outline" data-action="export" ${library.length?'':'disabled'}>${icon('download')}바탕화면에 백업</button><button class="outline" data-action="import">${icon('upload')}목록 불러오기</button></div>
  <p class="caption">목록 전체를 JSON 파일로 저장합니다. 파일은 암호화되지 않습니다. 저장 위치 선택을 지원하지 않는 브라우저에서는 다운로드 폴더를 확인하세요. 불러오면 중복을 제외하고 합칩니다.</p>
  ${library.length?library.map((a,i)=>{
    const c=natal(a)
    return `<div class="stored"><div><b>${label(c)}</b><p>${c.cols.map(x=>x===null?'미상':ko(x)).join(' · ')}</p><small>${summary(c)}</small></div>
    <button class="outline" data-index="${i}" data-action="load">열기</button>
    <button data-index="${i}" data-action="rename">이름 편집</button>
    <button data-index="${i}" data-action="versus">비교</button><button data-index="${i}" data-action="delete">삭제</button></div>`
  }).join(''):'<p class="empty">저장한 명식이 없습니다. 원국에서 ‘명식 저장’을 눌러 주세요.</p>'}`)
}
async function exportList(){
  const name='윤하역학_명식_'+dateStr(kstNow())+'.json'
  const blob=new Blob([JSON.stringify({format:'dalgyul-v1',charts:library},null,2)],{type:'application/json'})
  if(window.showSaveFilePicker){
    try{
      const file=await window.showSaveFilePicker({startIn:'desktop',suggestedName:name,types:[{description:'명식 목록',accept:{'application/json':['.json']}}]})
      const dest=await file.createWritable()
      await dest.write(blob);await dest.close()
      notice('명식 목록을 파일에 저장했습니다.');return
    }catch(e){
      if(e.name==='AbortError')return
      if(!['SecurityError','NotAllowedError','TypeError'].includes(e.name))throw e
    }
  }
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob);a.download=name;a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),20000)
  notice('백업을 다운로드했습니다. 브라우저 다운로드 위치를 확인해 주세요.')
}
$('file').onchange=async e=>{
  const file=e.target.files[0]
  if(!file)return
  try{
    if(file.size>3000000)throw Error('3MB 이하의 명식 백업 파일을 선택해 주세요.')
    const raw=JSON.parse(await file.text())
    if(raw.format!=='dalgyul-v1')throw Error('윤하 역학(潤下易學)의 명식 백업 파일을 선택해 주세요.')
    const src=parseList(raw.charts),merged=[...new Map([...library,...src].map(a=>[identity(a),a])).values()]
    const n=merged.length-library.length
    updateLibrary(merged);list();notice('명식 '+n+'개 추가 · 중복 '+(src.length-n)+'개 제외')
  }catch(e){notice(e instanceof SyntaxError?'읽을 수 없는 JSON 파일입니다.':e.message)}
  finally{$('file').value=''}
}
function compare(index){
  const choices=[chart,...library.filter(a=>identity(a)!==identity(chart.a)).map(natal)]
  if(choices.length<2){
    dialog('명식 비교','<p>현재 명식을 저장한 뒤 다른 생년월일로 만세력을 열어 비교하세요. 기존 백업 목록을 불러올 수도 있습니다.</p><div class="tools"><button class="outline" data-action="library">보관함 열기</button></div>')
    return
  }
  const pos=index!=null?choices.findIndex(x=>identity(x.a)===identity(library[index])):1
  const select=(k,v)=>`<label>${k}<select id="which${k}">${choices.map((c,i)=>`<option value="${i}" ${i===v?'selected':''}>${i===0?'현재 · ':''}${label(c)} · ${summary(c)}</option>`).join('')}</select></label>`
  dialog('명식 비교',`<div class="compareGrid">${select('A',0)}${select('B',Math.max(1,pos))}</div>
    <div id="compared">
      <div id="compareCharts"></div>
      <section id="compareRelations">
        <div class="compareHeading">
          <h3>두 명식 사이의 천간·지지 관계</h3>
          <label class="glassSwitch">같은 기둥끼리만 보기
            <input id="samePillars" type="checkbox" role="switch" aria-controls="compareLinks">
          </label>
        </div>
        <div id="compareLinks" aria-live="polite"></div>
      </section>
    </div>`,true)
  const toggle=$('samePillars')
  let a,b
  function refreshLinks(){
    const rows=relations(a.cols,b.cols,{samePillarsOnly:toggle.checked})
    $('compareLinks').innerHTML=toggle.checked&&!rows.length
      ?'<p class="muted">같은 기둥 사이에 해당하는 관계가 없습니다.</p>'
      :links(rows)
  }
  function refresh(){
    a=choices[+$('whichA').value]
    b=choices[+$('whichB').value]
    $('compareRelations').hidden=a===b
    if(a===b){
      $('compareCharts').innerHTML='<p class="note">서로 다른 명식을 선택해 주세요.</p>'
      $('compareLinks').replaceChildren()
      return
    }
    $('compareCharts').innerHTML=`<div class="compareGrid">${[a,b].map((c,i)=>`<div><h3>${i?'B':'A'} · ${ageText(c,kstNow())} · ${ko(c.day)}일주</h3>${table(c)}</div>`).join('')}</div>`
    refreshLinks()
  }
  toggle.onchange=refreshLinks
  $('whichA').onchange=$('whichB').onchange=refresh;refresh()
}
const ziweiGuide=`<article>
<h3>자미두수 명반</h3>
<p>통행 안성법으로 12궁과 14주성, 보조성, 잡성, 생년사화를 배치합니다. 명궁에서 오행국의 국수에 따라 첫 대한을 시작하며 양남·음녀는 순행, 음남·양녀는 역행합니다. 신궁은 금빛 표식으로 구분합니다.</p>
<h3>출생 시각과 한국 음력</h3>
<p>만세력과 같은 출생 기록과 시간 설정을 사용합니다. 한국 법정시에서는 당시 서머타임을 제거합니다. 진태양시는 경도와 균시차를 반영합니다. 환산 시각을 기준으로 자정 또는 23시에 날짜를 바꾼 뒤 한국 음력으로 변환합니다. 시간이 없으면 보정 후의 시진을 직접 가정할 수 있습니다. 가정한 시진은 저장하지 않습니다.</p>
<p>설날부터 새해로 봅니다. 윤달 1~15일은 해당 월, 16일 이후는 다음 월로 배치하며 음력 날짜는 유지합니다. 유일 달력은 한국 날짜 기준입니다. 양력 2050년 말까지 한국 음력 변환표를 쓰며 2051년 이후는 한국 표준시로 합삭과 중기를 계산한 예측값이어서 실제 발표와 차이가 날 수 있습니다.</p>
<h3>운과 나이</h3>
<p>대한은 10년씩 12구간입니다. 첫 대한 전에는 동한을 적용합니다. 대한과 소한 계산에는 태어날 때 1세, 설에 한 살 늘어나는 허세를 씁니다. 표시는 양력 생일 기준 만 나이로, 대한은 기간의 처음과 마지막, 유년은 시작일 기준입니다. 출생 전은 제외합니다.</p>
<h3>궁별 주성 밝기</h3>
<p>주성 밝기 탭의 원과 막대는 묘·왕·득·리·평·불·함 순서의 일곱 단계입니다. 두 주성은 각각 표시하며, 공궁에서는 대궁의 주성을 따로 안내합니다.</p>
<h3>본명과 대한 길흉 지수</h3>
<p>본명은 출생 시점의 궁별 구성입니다. 대한은 각 10년의 명궁을 기준으로 궁위와 사화를 다시 대조합니다. 종합운은 본명 명궁 30%와 대한 명궁 70%를 섞은 윤하의 참고 지수입니다. 생활환경은 연령별 관심 영역을 따로 가중평균합니다. 점수는 전통 해석을 요약한 자체 배점으로, 실제 사건의 확률을 뜻하지 않습니다.</p>
<p>성요 강도와 변동성은 별도 지표입니다. 길흉 지수는 주성과 길살의 조합, 사화·협궁·격국 등을 50점에서 가감합니다. 가점과 감점이 각각 15점 이상이면 길흉혼재로 표시합니다. 상세 판정 근거에서 파격과 중복 제외, 항목별 산식을 볼 수 있습니다.</p>
<p>주성 밝기로 바꾸면 점수 표시가 꺼지고 선택한 보기는 이 브라우저에 저장합니다. 동한과 유년·유월·유일의 길흉은 따로 채점하지 않습니다.</p>
<h3>궁과 별 읽기</h3>
<p>궁을 누르면 본궁, 삼합 두 궁, 맞은편 대궁을 함께 봅니다. 협궁은 양옆 두 궁입니다. 주성이 없는 공궁에는 대궁의 주성을 참고로 표시합니다. 묘·왕·득·리·평·불·함은 별의 밝기입니다. 밝기와 육길성·육살성은 별의 속성이며 궁 전체의 길흉을 나타내지 않습니다.</p>
<p>본명 주성과 생년사화는 고정하고 선택한 운에 따라 궁 이름과 해당 운의 사화·유동성을 겹쳐 표시합니다. 록·권·과·기는 각각 화록·화권·화과·화기입니다. 사화표의 별을 누르면 해당 별의 궁으로 이동합니다.</p>
<h3>자료와 오픈소스</h3><p><a href="https://astro.kasi.re.kr/life/pageView/8" target="_blank" rel="noreferrer">한국천문연구원 음양력</a> · <a href="https://github.com/urstory/manseryeok-js" target="_blank" rel="noreferrer">manseryeok-js 1.3.0</a> · <a href="https://github.com/SylarLong/iztro" target="_blank" rel="noreferrer">iztro 2.7.1</a> · <a href="https://github.com/cosinekitty/astronomy" target="_blank" rel="noreferrer">Astronomy Engine</a> · <a href="./licenses.txt" target="_blank" rel="noreferrer">라이선스</a></p>
</article>`
const guide=`<article>
<h3>날짜와 절입</h3><p>출생일은 양력 환산 1900~2050년입니다. 한국천문연구원 음양력 자료로 평달과 윤달을 구분합니다. 연주는 입춘, 월주는 각 절입 시각부터 바뀝니다. 음력 세차·월건과 다를 수 있습니다. 절입 시각은 UTC+9, 분 단위입니다.</p>
<p>1920~2028년은 한국천문연구원 특일 정보 기반의 절기표를 사용합니다. 2024년 소설은 연구원 달력자료의 04시 56분으로 표기합니다. 1920년 전과 2029년부터는 천문 계산값이며, 2051년부터는 Astronomy Engine의 태양 황경 예측값을 씁니다. 먼 미래의 날짜와 시각은 달라질 수 있습니다.</p>
<h3>태어난 시각</h3><p>기본값은 당시 한국 법정시이며 서머타임은 제거합니다. 고정 표준시는 연도에 관계없이 UTC+9입니다. 진태양시는 경도와 균시차를 보정합니다. 연주·월주에는 실제 절입 순간을 적용합니다. 일주 변경은 기본 자정이며 23시 선택 시 해당 시각부터 다음 일간으로 시주도 계산합니다. 시각 미상은 정오를 가정하고 시주는 제외합니다.</p>
<h3>나이와 대운</h3><p>모든 나이는 양력 생일 기준 만 나이입니다. 대운은 교운일, 세운은 입춘일 기준이며 출생 전 구간이 포함된 첫 세운은 만 0세입니다. 양남·음녀는 순행, 음남·양녀는 역행합니다. 출생과 다음 또는 직전 절입의 차이를 3일에 1년, 6시간에 1개월, 12분에 하루로 환산해 달력에 더합니다. 첫 교운부터 10년씩 20개를 표시합니다. 세운과 대운의 경계가 달라 양끝의 세운이 일부씩 겹칠 수 있습니다.</p>
<h3>명리 계산 기준</h3><p>천문 자료와 구분되는 명리 규칙은 학파에 따라 달라질 수 있습니다. 십성은 일간과 천간 또는 지장간 정기를 비교합니다. 지장간은 여기·중기·정기 순이며 십이운성은 원국 일간을 각 지지에 대입하는 봉법입니다. 토는 화와 같은 순서를 따릅니다.<span class="naeum"> 납음은 육십갑자 두 개씩 한 조입니다.</span></p>
<p>십이신살은 연지와 일지 각각을 기준으로 합니다. 천을귀인·문창귀인·건록·양인은 일간(양인은 양간만), 공망은 일주의 순, 도화는 연지 또는 일지, 백호·괴강은 각 간지 조합을 봅니다. 관계는 글자의 조합만 표시합니다. 왕지가 있는 삼합 두 글자는 반합으로 표기하며 합화 여부는 판단하지 않습니다.</p>
<h3>일운 달력의 월지 지장간</h3>
<p>절입 시각부터 하루를 24시간으로 세고 본기(정기)는 다음 절입 직전까지 이어집니다. 날짜 아래의 색 띠는 여기·중기·본기 구간을 나타냅니다. 바뀌는 날은 전환 시각에 맞춰 두 색으로 나누고, 날짜를 누르면 전후 지장간을 보여 줍니다.</p>
<p>일수 배분은 명리학의 월률분야 해석을 따릅니다. 인·사·신·해월은 여기 7일과 중기 7일, 진·미·술·축월은 여기 9일과 중기 3일, 오월은 여기 10일과 중기 9일입니다. 자·묘·유월은 여기 10일 뒤 바로 본기가 시작됩니다. <a href="https://contents.kocw.or.kr/document/lec/2012/Kicu/AnSungJae/05.pdf#page=1" target="_blank" rel="noreferrer">KOCW 지장간 강의자료</a></p>
<p>1월 달력에서 축월 여기만 8일로 바꿀 수 있습니다. 이 선택은 이 브라우저에 저장되며, 원국·격국이나 절입 시각에는 영향을 주지 않습니다.</p>
<h3>월지 격국의 주·부 구분</h3>
<p>일간과 월지를 중심으로 정한 이 사이트의 분류입니다. 왕지(子午卯酉)는 정기가 투간하지 않아도 주격으로 봅니다. 월지가 일간의 건록이거나 양간의 양인이면 건록격·양인격을 우선 표기합니다. 이외에는 연간·월간·시간에 같은 글자가 나타난 월지 지장간을 정기, 중기, 여기 순으로 살핍니다. 첫 번째를 주격으로, 나머지 투간한 글자를 부격으로 둡니다. 투간이 없으면 정기를 기준으로 합니다. 시간 미상은 시간의 투간을 제외합니다.</p>
<p>이 구분은 월령과 투간을 쉽게 확인하기 위한 것으로, 합화와 외격, 격의 성패는 판정하지 않습니다. <a href="https://www.donglishuzhai.net/chapter/3723.html" target="_blank" rel="noreferrer">『자평진전』 논용신변화</a> · <a href="https://zh.wikisource.org/zh-hant/三命通會/卷六" target="_blank" rel="noreferrer">『삼명통회』 권6</a></p>
<h3>운과 원국의 관계</h3>
<p>원국 옆의 위쪽 화살표는 다음 기간, 아래쪽 화살표는 이전 기간으로 이동합니다. 월운은 절입, 세운은 입춘, 대운은 교운 시각에 맞춰 바뀝니다. 생일 전후가 아니라 해당 세운·대운이 시작할 때의 만 나이를 표시합니다. 첫 교운 전에는 대운 비교를 생략합니다.</p>
<p>관계표의 각 칸은 원국 한 기둥과 운 한 기둥의 조합입니다. 천간합·천간충과 지지의 육합·충·형·자형·파·해·원진·귀문, 반합을 표시합니다. 완성된 삼합·방합·삼형과 운끼리의 관계는 따로 표시합니다.<span class="naeum"> 길흉 표시는 납음에만 적용합니다.</span></p>
<section class="naeum"><h3>납음오행과 길흉</h3>
<p>각 운을 누르면 해당 간지의 납음을 원국 네 기둥과 각각 비교합니다. 생·극·비화는 오행의 방향입니다. 길·흉은 원국 납음을 기준으로 고전에서 해당 짝을 반기거나 꺼리는지를 요약한 것입니다. 추가 오행이나 출생 계절 등에 따라 달라지면 조건부, 적용할 구체적인 근거가 없으면 판단 보류입니다. 개별 간지의 예외가 납음 일반 규칙보다 우선합니다.</p>
<p>원국의 배합에 관한 고전 설명을 대운·세운·월운·일운에 확장한 해석입니다. 조건의 충족 여부나 명식 전체의 길흉을 단정하지 않습니다. 천중수(泉中水)는 원문에서 정천수(井泉水)로도 적습니다. <a href="https://zh.wikisource.org/zh-hant/三命通會/卷一#释六十甲子性质吉凶" target="_blank" rel="noreferrer">『삼명통회』 권1</a> · <a href="https://docs.myfate.org/books/sanming-tonghui/volume-01/" target="_blank" rel="noreferrer">해중금 대조본</a></p>
</section>
<h3>출처와 오픈소스</h3>
<p><a href="https://astro.kasi.re.kr/kor/life/pageView/5" target="_blank" rel="noreferrer">한국천문연구원 월별 음양력</a> · <a href="https://astro.kasi.re.kr/kor/life/post/calendarData?year=2024" target="_blank" rel="noreferrer">달력자료</a> · <a href="https://github.com/urstory/manseryeok-js" target="_blank" rel="noreferrer">manseryeok-js 1.3.0</a> · <a href="https://github.com/cosinekitty/astronomy" target="_blank" rel="noreferrer">Astronomy Engine</a> · <a href="./licenses.txt" target="_blank" rel="noreferrer">라이선스</a></p>
</article>`
$('birthForm').oninput=e=>{
  setState();$('error').textContent=''
  if(e.target===$('nickname')){
    chart.a=normalize({...chart.a,name:$('nickname').value})
    renderChart()
  }
}
$('birthForm').onsubmit=e=>{
  e.preventDefault()
  const a={name:$('nickname').value}
  for(const k of Object.keys(defaults)){
    if(k==='unknown')a.unknown=$(k).checked
    else if(k==='sex')a.sex=$('male').checked?'M':'F'
    else if(['calendar','clock'].includes(k))a[k]=$(k).value
    else a[k]=Number($(k).value)
  }
  if($('longitude').disabled)a.longitude=defaults.longitude
  if(a.unknown)a.roll=0
  if($('fold').disabled)a.fold=0
  try{
    natal(a);example=false;show(a);$('settings').open=false
    if(!$('ziweiView').hidden)window.scrollTo({top:0,behavior:'smooth'})
    else if(!$('qizhengView').hidden)$('qizhengView').scrollIntoView?.({behavior:'smooth'})
    else if(innerWidth<850)$('result').scrollIntoView({behavior:'smooth'})
  }catch(e){$('error').textContent=e.message}
}
document.addEventListener('click',async e=>{
  const el=e.target.closest('button')
  if(!el)return
  const {action,index}=el.dataset
  if(action==='guide'&&!$('taiyiView').hidden){
    dialog('계산 기준',taiyi?.method??'태을식반을 불러오는 중입니다.')
    return
  }
  try{
    switch(action){
      case 'foldBirth':
        $('birthForm').classList.remove('zEditing')
        $('ziweiView').querySelector('[data-z=edit]')?.focus({preventScroll:true})
        break
      case 'theme':setTheme(document.documentElement.dataset.theme!=='dark',true);break
      case 'rename':{
        const savedChart=library[index]
        dialog('보관함 이름 편집',`<p class="muted">${label(natal(savedChart))}</p><label class="nickname">이름 <small>비워 두면 이름 없이 저장합니다.</small><input id="renameInput" maxlength="30" autocomplete="off"></label><div class="tools"><button class="outline" data-action="library">취소</button><button class="primary" data-action="renameSave" data-index="${index}">저장</button></div>`)
        $('renameInput').value=savedChart.name??''
        $('renameInput').select()
        break
      }
      case 'renameSave':{
        const source=library[index], next=normalize({...source,name:$('renameInput').value})
        if(identity(source)!==identity(next)&&saved(next))throw Error('같은 이름과 출생 정보로 이미 저장된 명식입니다.')
        const active=identity(chart.a)===identity(source)
        updateLibrary(library.map((item,i)=>i===+index?next:item))
        if(active){chart.a=next;$('nickname').value=next.name??'';renderChart()}
        list();break
      }
      case 'guide':
        if(!$('liurenView').hidden){dialog('육임 계산 기준',liuren?.method??'육임신과를 불러오고 있어요.');break}
        if(!$('qizhengView').hidden)dialog('계산 기준',qizheng?.method??'칠정사여를 불러오고 있습니다.')
        else dialog('계산 기준',!$('qimenView').hidden?(qimen?.method??'기문국을 불러오고 있습니다.'):$('ziweiView').hidden?guide:ziweiGuide)
        break
      case 'pairReading':{
        const slot=selectedPeriods()[+el.dataset.slot]
        dialog(slot.name+'과 원국의 관계',readingDetail(chart,slot,+el.dataset.pillar,selectedPeriods()))
        break
      }
      case 'top':window.scrollTo({top:0,behavior:'smooth'});break
      case 'close':$('dialog').close();break
      case 'library':list();break
      case 'compare':case 'versus':
        if(!$('qizhengView').hidden&&qizheng){$('dialog').close();qizheng.compare(index)}
        else compare(index)
        break
      case 'load':
        if(!$('preview').hidden||!$('qimenView').hidden||!$('liurenView').hidden){
          location.hash=sections[0].hash
          selectSection(location.hash)
        }
        example=false;show(library[index]);$('dialog').close();window.scrollTo({top:0,behavior:'smooth'});break
      case 'save':
        if(saved(chart.a)){list();break}
        updateLibrary([chart.a,...library]);toast('이 브라우저에 명식을 저장했습니다.');break
      case 'delete':dialog('명식 삭제',`<p>${label(natal(library[index]))} 명식을 이 브라우저에서 삭제할까요?</p><div class="tools"><button class="outline" data-action="library">취소</button><button class="primary" data-action="confirm" data-index="${index}">삭제</button></div>`);break
      case 'confirm':updateLibrary(library.filter((a,i)=>i!==+index));list();break
      case 'export':await exportList();break
      case 'import':$('file').click();break
      default:flowClick(el)
    }
  }catch(e){notice(e.message)}
})
window.addEventListener('storage',event=>{if(event.key===key||event.key===null){read();renderChart();if($('dialog').open)list()}})
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon))
setTheme(document.documentElement.dataset.theme==='dark')
try{setNaeum(localStorage.getItem(naeumKey)!=='off')}
catch{setNaeum(true)}
window.addEventListener('storage',e=>{
  if(e.key==='dalgyul.theme'||e.key===null)setTheme(e.newValue==='dark')
  if(e.key===naeumKey||e.key===null)setNaeum(e.newValue!=='off')
})
const now=kstNow(), l=lunar(now)
$('today').textContent='오늘  '+dateStr(now)+(l?'   /   음력 '+(l.isLeapMonth?'윤':'')+l.month+'월 '+l.day+'일':'')
const manseExample={...defaults,year:1986,month:10,day:25,hour:10,minute:42}
read()
show(sectionFor(location.hash)===sections[0]?manseExample:defaults)
selectSection(location.hash)
glassLight()
