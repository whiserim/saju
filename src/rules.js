import {mod} from './calendar.js'

export const stems='甲乙丙丁戊己庚辛壬癸', branches='子丑寅卯辰巳午未申酉戌亥'
export const sk='갑을병정무기경신임계', bk='자축인묘진사오미신유술해'
export const elements='목화토금수', names=['시주','일주','월주','연주']
export const hidden=['壬癸','癸辛己','戊丙甲','甲乙','乙癸戊','戊庚丙','丙己丁','丁乙己','戊壬庚','庚辛','辛丁戊','戊甲壬']
export const root=b=>stems.indexOf(hidden[b].at(-1))
export const han=i=>stems[i%10]+branches[i%12]
export const ko=i=>sk[i%10]+bk[i%12]
export const se=i=>Math.floor((i%10)/2)
export const be=i=>se(root(i%12))
const gods='비견 겁재 식신 상관 편재 정재 편관 정관 편인 정인'.split(' ')
export const god=(day,s)=>gods[mod(se(s)-se(day),5)*2+((day^s)&1)]
const states='장생 목욕 관대 건록 제왕 쇠 병 사 묘 절 태 양'.split(' ')
const starts=[11,6,2,9,2,9,5,0,8,3]
export const phase=(day,b)=>states[mod((b%12-starts[day%10])*(day%2?-1:1),12)]
const sounds='해중금 노중화 대림목 노방토 검봉금 산두화 간하수 성두토 백랍금 양류목 천중수 옥상토 벽력화 송백목 장류수 사중금 산하화 평지목 벽상토 금박금 복등화 천하수 대역토 차천금 상자목 대계수 사중토 천상화 석류목 대해수'.split(' ')
export const sound=i=>sounds[Math.floor(i/2)]

// A month-command classification, without assuming transformation or a special outer pattern.
export function pattern(c){
  const [hour,day,month,year]=c.cols
  const branch=month%12, master=day%10, king=branch%3===0
  const shown=[[year,'연간'],[month,'월간'],[hour,'시간']]
  const rank=[...hidden[branch]].reverse().map((char,r)=>{
    const i=stems.indexOf(char)
    const places=shown.filter(([v])=>v!==null&&v%10===i).map(([,where])=>where)
    const qi=r===0?'정기':r===1&&hidden[branch].length===3?'중기':'여기'
    const relation=god(master,i)
    let title=relation+'격'
    if(!r&&'寅卯巳午巳午申酉亥子'[master]===branches[branch])title='건록격'
    else if(!r&&master%2===0&&'卯 午 午 酉 子'[master]===branches[branch])title='양인격'
    else if(!r&&relation==='겁재')title='월겁격'
    return {title,char,reading:sk[i],qi,places,relation}
  })
  const special=['건록격','양인격'].includes(rank[0].title)
  const exposed=rank.filter(x=>x.places.length)
  const main=king||special?rank[0]:exposed[0]??rank[0]
  return {king,branch:branches[branch]+bk[branch],main,sub:exposed.filter(x=>x!==main),
    reason:king?'왕지 · 정기 우선':special?'일간과 월지의 록 관계':exposed.length?'월지 지장간 투간':'투간 없음 · 정기 기준'}
}
const twelve='겁살 재살 천살 지살 년살 월살 망신살 장성살 반안살 역마살 육해살 화개살'.split(' ')
export const twelveStar=(base,b)=>twelve[mod(b-[5,2,11,8][base%4],12)]
export function stars(c,i){
  const g=c.day%10,b=i%12, z=branches[b]
  const result=[]
  for(const [title,table] of [
    ['천을귀인',['丑未','子申','亥酉','亥酉','丑未','子申','丑未','寅午','卯巳','卯巳']],
    ['문창귀인','巳午申酉申酉亥子寅卯'],
    ['건록','寅卯巳午巳午申酉亥子'],
    ['양인',['卯','','午','','午','','酉','','子','']]
  ])if(table[g].includes(z))result.push(title)
  const start=mod(c.day%12-g,12)
  if([mod(start-1,12),mod(start-2,12)].includes(b))result.push('공망')
  if(['갑진','을미','병술','정축','무진','임술','계축'].includes(ko(i)))result.push('백호대살')
  if(['경진','경술','임진','무술'].includes(ko(i)))result.push('괴강살')
  if(twelveStar(c.day,b)==='년살'||twelveStar(c.cols[3],b)==='년살')result.push('도화살')
  return result
}
const stemPairs={'천간합':'甲己 乙庚 丙辛 丁壬 戊癸','천간충':'甲庚 乙辛 丙壬 丁癸'}
const branchPairs={
  '육합':'子丑 寅亥 卯戌 辰酉 巳申 午未','충':'子午 丑未 寅申 卯酉 辰戌 巳亥',
  '형':'子卯 寅巳 巳申 申寅 丑戌 戌未 未丑','자형':'辰辰 午午 酉酉 亥亥',
  '파':'子酉 丑辰 寅亥 卯午 巳申 未戌','해':'子未 丑午 寅巳 卯辰 申亥 酉戌',
  '원진':'子未 丑午 寅酉 卯申 辰亥 巳戌','귀문':'子酉 丑午 寅未 卯申 辰亥 巳戌'
}
const groups={'삼합':'申子辰 亥卯未 寅午戌 巳酉丑','방합':'寅卯辰 巳午未 申酉戌 亥子丑','삼형':'寅巳申 丑戌未'}
export const periodNames=['월운','세운','대운']
const allNames=[...names,...periodNames]
const pairRules=[['s',stemPairs],['b',branchPairs]].map(([k,obj])=>{
  const matches=new Map()
  for(const [title,list] of Object.entries(obj)){
    for(const pair of list.split(' ')){
      for(const code of new Set([pair,pair[1]+pair[0]])){
        if(!matches.has(code))matches.set(code,[])
        matches.get(code).push(title)
      }
    }
  }
  return [k,matches]
})
function matchedPairs(x,y){
  const hits=[]
  for(const [k,lookup] of pairRules){
    const code=x[k]+y[k],titles=lookup.get(code)
    if(titles)hits.push([code,titles.join(' · ')])
  }
  return hits
}
const pillar=(v,i)=>({slot:i,s:stems[v%10],b:branches[v%12],name:allNames[i]})
// Direct pairs are shown at each intersection. Multi-branch groups are resolved
// over the complete selection so a complete triad isn't counted as a half triad.
export function transitRelations(cols,visitors){
  const selected=[...cols,...visitors].map((v,i)=>v===null?null:pillar(v,i))
  const grid=selected.slice(0,4).map(x=>selected.slice(4).map(y=>x&&y?matchedPairs(x,y):[]))
  const shared=[]
  for(let i=4;i<selected.length;i++){
    const x=selected[i]
    if(!x)continue
    for(const y of selected.slice(i+1).filter(Boolean)){
      for(const [code,type] of matchedPairs(x,y))shared.push([code,type,x.name+' · '+y.name])
    }
  }
  for(const [type,list] of Object.entries(groups))for(const group of list.split(' ')){
    const hits=selected.flatMap((x,i)=>x&&group.includes(x.b)?[i]:[])
    if(!hits.some(i=>i>=4))continue
    const letters=[...group].filter(g=>hits.some(i=>selected[i].b===g))
    const label=hits.map(i=>allNames[i]).join(' · ')
    if(letters.length===3)shared.push([group,type,label])
    else if(letters.length===2&&type==='삼합'&&letters.includes(group[1])){
      const code=letters.join('')
      for(const i of hits.filter(i=>i<4))for(const j of hits.filter(j=>j>=4)){
        if(selected[i].b!==selected[j].b)grid[i][j-4].push([code,'반합'])
      }
      const visitorHits=hits.filter(i=>i>=4)
      if(new Set(visitorHits.map(i=>selected[i].b)).size===2)shared.push([code,'반합',visitorHits.map(i=>allNames[i]).join(' · ')])
    }
  }
  return {grid,shared}
}
export function relations(cols,other,{samePillarsOnly=false}={}){
  const items=x=>x.flatMap((v,i)=>v===null?[]:[pillar(v,i)])
  const a=items(cols), b=other?items(other):a, rows=[]
  a.forEach((x,i)=>b.forEach((y,j)=>{
    if(!other&&i>=j)return
    // Unknown hours are omitted from items, so match the original pillar slots.
    if(other&&samePillarsOnly&&x.slot!==y.slot)return
    for(const [code,type] of matchedPairs(x,y))rows.push([code,type,(other?'A ':'')+x.name+' － '+(other?'B ':'')+y.name])
  }))
  if(!other)for(const [type,list] of Object.entries(groups))for(const group of list.split(' ')){
    const hits=a.filter(x=>group.includes(x.b))
    const size=new Set(hits.map(x=>x.b)).size
    if(size===3)rows.unshift([group,type,hits.map(x=>x.name).join(' · ')])
    if(size===2&&type==='삼합'&&hits.some(x=>x.b===group[1]))rows.push([[...group].filter(g=>hits.some(x=>x.b===g)).join(''),'반합',hits.map(x=>x.name).join(' · ')])
  }
  return rows
}
