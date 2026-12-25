import {DAY,dateStr,parts,age} from '../calendar.js'
import {gradeFor,scoreChart,transformsAt} from './score.js'

// The two frames use the same fixed star positions. Never move a natal star or
// read a yearly/monthly layer to evaluate the ten-year interval.
export function decadeFrame(b,period){
  const flow=b.raw.horoscope(dateStr(period.start).replaceAll('.','-'),0).decadal
  if(flow.index!==period.index||flow.heavenlyStem+flow.earthlyBranch!==period.stem||
    flow.palaceNames[flow.index]!=='命宮')throw Error('대한 명궁·간지가 대한 구간과 일치하지 않습니다.')
  const palaces=b.palaces.map((p,i)=>({...p,name:flow.palaceNames[i]}))
  return {palaces,stars:b.stars,soul:flow.index,natal:flow,flow,origin:b.natal,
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
  const frame=decadeFrame(b,period)
  const scores=scoreChart(frame).map(phase=>blend(b,frame,basis,phase))
  const areas=topics.map(([key,title,names])=>{
    const indices=names.map(n=>n==='身宮'?b.body:frame.flow.palaceNames.indexOf(n))
    const unique=[...new Set(indices)]
    const value=Math.round(unique.reduce((sum,i)=>sum+scores[i].value,0)/unique.length)
    return {key,title,names,indices,unique,value}
  })
  const living=lifeIndex(b.c.birth,period,areas)
  return {period,frame,scores,areas,living,overall:scores[period.index],number:b.periods.indexOf(period)}
}
export const analyzeDecades=(b,basis=scoreChart(b))=>b.periods.slice(1).map(p=>analyzeDecade(b,p,basis))
