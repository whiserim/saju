import {DAY,MIN,addMonths,defaults,natal} from '../calendar.js'
import {recordLabel} from '../chart.js'
import {cities,chartFor,calendarYear,offset} from './sky.js'
import {palaces} from './reading.js'
import {poster} from './draw.js'
import {place,btn,intro,skyView,plate,personality,domains} from './panels.js'
import {timeline,phenomena,compare,souvenir,method} from './journey.js'

const titles=['한눈에','하늘 여행','별과 명반','나의 성향','열두 궁','평생 흐름','천문 달력','두 사람','그림 저장']
const panels=[intro,skyView,plate,personality,domains,timeline,phenomena,compare,souvenir]
const demo={...defaults,year:1992,month:9,day:8,hour:21}
function save(root,s){
  const canvas=root.querySelector('canvas'),status=root.querySelector('#qzExport')
  canvas.toBlob(blob=>{
    if(!blob){status.textContent='그림을 저장하지 못했어요. 다시 시도해 주세요.';return}
    const a=document.createElement('a')
    a.href=URL.createObjectURL(blob)
    a.download='yunha-'+(s.format===3?'moon':'sky')+'.png'
    a.click()
    status.textContent='PNG 다운로드를 요청했어요.'
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  },'image/png')
}
export function createQizheng(root){
  const s={tab:0,place:0,placeB:0,overlay:false,star:1,house:0,domain:-1,year:calendarYear(Date.now()),
    format:0,withName:false,withTime:false,partner:0}
  const goTop=()=>root.querySelector('.qzNav').scrollIntoView?.({block:'start'})
  function calculate(){
    s.q=chartFor(s.c,cities[s.place])
    s.pals=palaces(s.q)
  }
  function render(){
    const {q,tab}=s
    if(tab===7)s.b=chartFor(natal(s.library[s.partner-1]??demo),cities[s.placeB])
    root.innerHTML=`<section class="sheet qzShell">
      <div class="qzRow qzHead"><div><strong>${s.example?'예시 명식 · ':''}${recordLabel(q.c)}</strong>
      <small>관측지는 하늘의 방위·고도에만 적용해요. ${q.c.a.clock==='solarTime'?'명궁 시각은 시간 설정의 동경 '+q.c.a.longitude+'°를 적용해요.':''}</small></div>
      ${place('place',s.place)}<button data-action="save">${s.saved?'저장됨':'명식 저장'}</button><button data-action="guide">읽는 법</button></div>
      ${q.life===null?'<p class="qzNotice">시간 미상 · 정오로 가정한 하늘이에요. 달의 위치와 주야가 달라질 수 있어 명궁·성향·길흉은 보류했어요.</p>':''}
      <div class="qzNav" role="group" aria-label="칠정사여 둘러보기">${titles.map((title,j)=>btn('tab',j,title,j===tab)).join('')}</div>
      <div class="qzContent">${panels[tab](s)}</div>
      <div class="qzFoot"><small>천체 위치는 천문 계산값입니다. 전통 풀이와 윤하의 길흉 점수는 자기 이해를 위한 참고 자료예요.</small>
      ${btn('tab',(tab+1)%titles.length,titles[(tab+1)%titles.length]+' →')}</div></section>`
    if(tab===8)poster(root.querySelector('canvas'),q,s.format,s.withName,s.withTime)
    if(tab===5){
      const el=root.querySelector('.qzGraph')
      if(el)el.scrollLeft=(s.points[s.point??+root.querySelector('select[data-qz=point]').value].m/s.points.at(-1).to)*el.scrollWidth-el.clientWidth/2
    }
  }
  function route(el){
    const action=el.dataset.qz,n=Number(el.dataset.n??el.value),old=s.tab
    const scope=el.closest(".qzSpans")?".qzSpans ":el.closest(".qzNav")?".qzNav ":""
    switch(action){
      case 'tab':s.tab=n;break
      case 'look':s.tab=2;s.star=n;break
      case 'star':s.star=n;break
      case 'house':s.tab=4;s.house=n;break
      case 'domain':s.tab=5;s.domain=n;break
      case 'filter':s.domain=n-1;break
      case 'point':s.point=n;break
      case 'pickYear':s.year=1900+n;break
      case 'year':s.tab=6;s.year=n;break
      case 'jump':s.tab=1;s.t=n;s.overlay=true;break
      case 'move':{
        const next=[addMonths(s.t+offset,-12)-offset,s.t-DAY,s.t-60*MIN,s.q.utc,s.t+60*MIN,s.t+DAY,addMonths(s.t+offset,12)-offset,Date.now()][n]
        s.t=Math.min(Date.UTC(2250,0,1),Math.max(Date.UTC(1800,0,1),next))
        break
      }
      case 'place':s.place=n;calculate();break
      case 'placeB':case 'partner':case 'format':s[action]=n;break
      case 'overlay':case 'withName':case 'withTime':s[action]=el.checked;break
      case 'download':save(root,s);return
      default:return
    }
    render()
    const next=old!==s.tab||action==='tab'
    const focus=next?root.querySelector('.qzNav [aria-pressed=true]'):root.querySelector(scope+el.localName+'[data-qz="'+action+'"]'+(el.dataset.n!=null?'[data-n="'+n+'"]':''))
    focus?.focus?.({preventScroll:true})
    if(next)goTop()
    else if(action==='point'&&innerWidth<730&&el.localName==='rect')root.querySelector('select[data-qz=point]')?.scrollIntoView?.({block:'center'})
    if(innerWidth<730&&['star','house'].includes(action)&&old===s.tab&&s.tab!==7)root.querySelector('.qzSplit .qzBox')?.scrollIntoView?.({block:'start'})
  }
  root.addEventListener('click',e=>{
    const el=e.target.closest('[data-qz][data-n]')
    if(!el)return
    e.stopPropagation()
    route(el)
  })
  root.addEventListener('change',e=>{if(e.target.dataset.qz)route(e.target)})
  root.addEventListener('keydown',e=>{
    if(e.target.matches('g[data-qz]')&&['Enter',' '].includes(e.key)){e.preventDefault();route(e.target)}
  })
  return {
    method,
    show(c,example,library,saved){
      const partner=s.library?.[s.partner-1]
      s.partner=partner?library.findIndex(a=>a===partner||JSON.stringify(a)===JSON.stringify(partner))+1:0
      if(s.c!==c){
        Object.assign(s,{c,point:null,tab:0,withName:false,withTime:false,eventCache:null,next:null})
        calculate()
        s.t=s.q.utc
      }
      Object.assign(s,{example,library,saved})
      render()
    },
    compare(index){
      s.tab=7
      const other=s.library.findIndex(a=>JSON.stringify(a)!==JSON.stringify(s.c.a))
      s.partner=Number.isInteger(+index)&&s.library[+index]?Number(index)+1:other+1
      render();goTop()
    }
  }
}
