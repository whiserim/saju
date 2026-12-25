import {dateStr,timeStr,yearIndex} from '../calendar.js'
import {icon,lunarText} from '../chart.js'
import {han} from '../rules.js'
import {koName,levels,palaceName,transforms,hourLabel} from './engine.js'
import {gz,majors,nameAt} from './plate.js'

const item=(key,value,note='')=>`<div><dt>${key}</dt><dd>${value}${note?`<small>${note}</small>`:''}</dd></div>`
export function headline(b){
  if(!b)return '<strong>출생 시진 선택</strong>'
  const {raw,palaces,soul,body}=b,p=palaces[soul]
  return `<strong class="${p.majorStars.length>1?'zDouble':''}"><span>명궁${p.majorStars.length?' 주성':''}</span> ${majors(p)}</strong>
    <dl>${item('명궁',gz(p))}${item('신궁',gz(palaces[body]))}${item('명주',koName(raw.soul))}${item('신주',koName(raw.body))}${item('오행국',koName(raw.fiveElementsClass))}</dl>`
}
const clockName=c=>c.a.clock==='solarTime'?'진태양시':c.a.clock==='fixed'?'UTC+9 고정':'한국 법정시'
export function birthSummary(c,b,example){
  const time=c.a.unknown?'시간 미상':timeStr(c.wall)
  const correction=timeStr(c.corrected)===time?'':timeStr(c.corrected)+' · '
  const note=!b?'시진 선택 필요':c.a.unknown?hourLabel(b.hour)+' 가정':correction+hourLabel(b.hour)
  return `<div class="zTop"><dl>
    ${item('생년월일',dateStr(c.birth),lunarText(c.lunar))}
    ${item('출생 시간',time,note)}
    ${item('시간 기준',clockName(c),c.a.clock==='solarTime'?'동경 '+c.a.longitude+'°':c.a.roll===23?'23시 날짜 변경':'자정 날짜 변경')}
    ${item('성별',c.a.sex==='M'?'남성':'여성',example?'예시<span> 명식</span>':'')}
    </dl><div><button class="outline" data-action="save"></button></div>
  </div>`
}
export function facts(ctx){
  const {b,r}=ctx
  const {palaces,raw,c}=b
  const starLocation=name=>{
    const p=palaces.find(p=>[...p.majorStars,...p.minorStars].some(s=>s.name===name))
    return p?palaceName(p.name)+' · '+gz(p):''
  }
  const year=han(yearIndex(b.birth.year))
  const pair=(label,i)=>item(label,gz(palaces[i]),palaceName(palaces[i].name)+' · '+majors(palaces[i]))
  return `<section class="sheet zSheet" id="zFacts" tabindex="-1">
    <div class="zPanelHead"><h2>명식 상세</h2><button class="outline" data-action="guide">${icon('info')}계산 기준</button></div>
    <dl class="zCoreData">
      ${pair('명궁',b.soul)}${pair('신궁',b.body)}
      ${item('명주',koName(raw.soul)+' '+raw.soul,starLocation(raw.soul))}
      ${item('신주',koName(raw.body)+' '+raw.body,starLocation(raw.body))}
      ${item('오행국',koName(raw.fiveElementsClass),raw.fiveElementsClass)}
      ${item('적용 음력',lunarText(b.birth).slice(3),year+'년 · '+hourLabel(b.hour)+(c.a.unknown?' 가정':''))}
      ${item('적용 양력',dateStr(b.day),clockName(c)+' · '+(c.a.roll===23?'23시':'자정')+' 변경')}
      ${item('대한 진행',b.periods[2].index===(b.soul+1)%12?'순행':'역행',dateStr(b.periods[1].start)+' 시작')}
    </dl>
    <div class="zHeading"><h3>본명 십이궁</h3><span>궁 이름을 누르면 본명반의 해당 위치로 이동합니다.</span></div>
    <div class="zTableWrap"><table><thead><tr><th>궁위</th><th>간지</th><th>주성 · 밝기</th><th>보조성</th><th>생년사화</th><th>대한</th></tr></thead>
      <tbody>${Array.from({length:12},(_,j)=>{
        const i=(b.soul+12-j)%12,p=palaces[i],per=b.periods.find(d=>d.index===i)
        return `<tr class="${per===r.period?'zNow':''}"><td><button data-z="natal" data-i="${i}">${palaceName(p.name)}${p.isBodyPalace?' · 신':''}</button></td><td>${gz(p)}</td>
          <td>${p.majorStars.map(s=>koName(s.name)+'('+koName(s.brightness)+')').join(' · ')||'공궁'}</td>
          <td>${p.minorStars.map(s=>koName(s.name)).join(' · ')||'없음'}</td>
          <td>${b.natal.mutagen.map((name,n)=>b.stars.some(s=>s.index===i&&s.star.name===name)?transforms[n]:'').filter(Boolean).join(' · ')||'없음'}</td>
          <td>${per.first}~${per.last}</td></tr>`
      }).join('')}</tbody>
    </table></div></section>`
}
export function copyText({b,r,level,settings}){
  const layer=r.layers[level]
  const list=b.palaces.map((p,i)=>{
    const stars=[...p.majorStars,...p.minorStars,...(settings.misc?p.adjectiveStars:[])]
    return nameAt(layer,i)+' '+gz(p)+(p.isBodyPalace?' [신궁]':'')+'  '+(p.majorStars.length?'':'공궁  ')+stars.map(s=>
      koName(s.name)+(s.brightness?'('+koName(s.brightness)+')':'')+(transforms[layer.mutagen.indexOf(s.name)]??'')).join(' · ')
  })
  return ['윤하 역학 · 자미두수 '+levels[level]+'반'+(level?' · '+dateStr(r.t):''),b.c.a.unknown?hourLabel(b.hour)+' 가정':'',...list].filter(Boolean).join('\n')
}
