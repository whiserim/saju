import {DAY,dateStr,parts,age} from '../calendar.js'
import {gradeFor,scoreChart,transformsAt} from './score.js'
import {levels} from './engine.js'

// The two frames use the same fixed star positions. Never move a natal star or
// read a yearly/monthly layer to evaluate the ten-year interval.
export function decadeFrame(b,period){
  const flow=b.raw.horoscope(dateStr(period.start).replaceAll('.','-'),0).decadal
  if(flow.index!==period.index||flow.heavenlyStem+flow.earthlyBranch!==period.stem||
    flow.palaceNames[flow.index]!=='命宮')throw Error('대한 명궁·간지가 대한 구간과 일치하지 않습니다.')
  return periodFrame(b,flow,1)
}
function periodFrame(b,flow,level){
  const palaces=b.palaces.map((p,i)=>({...p,name:flow.palaceNames[i]}))
  return {palaces,stars:b.stars,soul:flow.index,natal:flow,flow,origin:b.natal,scope:levels[level],
    birthHua:transformsAt(b,b.natal),periodHua:transformsAt(b,flow)}
}

// These weights are a presentation model, not classical coefficients.
// Compare like topics, e.g. natal wealth with the newly positioned wealth palace.
export const birthWeight=30
export const cycleWeight=100-birthWeight
function blend(b,frame,basis,phase){
  const natal=basis[b.natal.palaceNames.indexOf(frame.palaces[phase.index].name)]
  const mix=key=>(birthWeight*natal[key]+cycleWeight*phase[key])/100
  const combined=mix('value'),value=Math.round(combined)
  const changed=phase.rules.map(rule=>{
    const old=natal.rules.find(r=>r.name===rule.name)
    return {name:rule.name,before:old?.state??'미성립',after:rule.state}
  }).filter(change=>change.before!==change.after)
  return {...phase,basis:natal,combined,phase,value,grade:gradeFor(value),changed,
    mixed:Math.min(mix('plus'),mix('minus'))>=15}
}

export const topics=[
  ['ability','역량',['命宮','身宮','遷移']],
  ['family','가정환경',['父母','田宅']],
  ['wealth','재물',['財帛','田宅']],
  ['work','직업',['官祿','財帛','遷移']],
  ['mind','심리·여유',['福德','命宮']],
  ['ties','인간관계',['兄弟','僕役','夫妻']],
  ['study','학업',['命宮','官祿','父母']]
]
// Fractions are applied by elapsed civil days when a birthday crosses a band.
export const bands=[
  {from:0,weights:[0,60,15,0,25,0,0]},
  {from:13,weights:[0,30,0,0,10,25,35]},
  {from:23,weights:[20,0,30,35,5,10,0]},
  {from:33,weights:[10,15,30,30,5,10,0]},
  {from:53,weights:[0,25,30,0,30,15,0]}
]
export function lifeIndex(birth,period,areas){
  const {year,month,day}=parts(birth)
  const anniversary=n=>Date.UTC(year+n,month-1,day)
  const days=(period.end-period.start)/DAY,segments=[]
  for(const [i,band] of bands.entries()){
    const start=Math.max(period.start,anniversary(band.from))
    const end=Math.min(period.end,bands[i+1]?anniversary(bands[i+1].from):period.end)
    if(start>=end)continue
    const weights=band.weights
    const mark=areas.reduce((total,item,j)=>total+item.value*weights[j],0)/100
    segments.push({start,end,days:(end-start)/DAY,weights,mark,ages:[age(birth,start),age(birth,end-DAY)]})
  }
  return {days,segments,value:Math.round(segments.reduce((v,s)=>v+s.mark*s.days,0)/days)}
}

export function analyzeDecade(b,period,basis){
  if(period.index<0)return null
  return analyzeFrame(b,period,basis,decadeFrame(b,period),1,b.periods.indexOf(period))
}
function analyzeFrame(b,period,basis,frame,level,number){
  const scores=scoreChart(frame).map(phase=>blend(b,frame,basis,phase))
  const areas=topics.map(([key,title,names])=>{
    const indices=names.map(n=>n==='身宮'?b.body:frame.flow.palaceNames.indexOf(n))
    const unique=[...new Set(indices)]
    const value=Math.round(unique.reduce((sum,i)=>sum+scores[i].value,0)/unique.length)
    return {key,title,names,indices,unique,value}
  })
  const living=lifeIndex(b.c.birth,period,areas)
  return {period,frame,scores,areas,living,overall:scores[frame.soul],number,level,scope:frame.scope}
}
export const analyzeDecades=(b,basis=scoreChart(b))=>b.periods.slice(1).map(p=>analyzeDecade(b,p,basis))

// Compare every level against the same natal scores. A parent period sets
// the visible range only, so its natal share is never counted a second time.
function interval(b,basis,r,p,level,number){
  const start=Math.max(b.min,p.start),end=Math.min(b.max+DAY,p.end)
  const f=b.raw.horoscope(dateStr(start).replaceAll('.','-'),0)
  const flow=level===2?f.yearly:f.monthly
  const stem=flow.heavenlyStem+flow.earthlyBranch
  if(flow.palaceNames[flow.index]!=='命宮'||stem!==p.ganji)throw Error(levels[level]+' 명궁·간지를 확인하세요.')
  const label=level===2?p.year+'년':(p.isLeapMonth?'윤':'')+p.month+'월'+(p.half?' '+p.half+'반':'')
  const period={start,end,stem,label,index:flow.index,year:level===2?p.year:r.year,
    ages:[age(b.c.birth,start),age(b.c.birth,end-DAY)]}
  return analyzeFrame(b,period,basis,periodFrame(b,flow,level),level,number)
}
export function intervalSeries(b,r,basis,cycles,previous){
  // Keep just the active decade and year. Reuse the rows for daily navigation.
  const same=previous?.[1]===cycles
  const years=same&&previous[2][0].period.start===r.period.start?previous[2]:
    b.years.filter(y=>r.period.first<=y.year&&y.year<=r.period.last)
      .map((p,i)=>interval(b,basis,r,p,2,i+1))
  const months=same&&previous[3][0].period.year===r.year?previous[3]:
    r.months.map((p,i)=>interval(b,basis,r,p,3,i+1))
  return [null,cycles,years,months]
}
export const activePeriod=(series,level,t)=>series[level]?.find(d=>d.period.start<=t&&t<d.period.end)
export function periodTitle(d){
  const {level,period:p}=d
  return (level===1?d.number+'대한':(level===3?p.year+'년 ':'')+p.label)+' · '+p.stem
}
