import {branches,stems,ko,root,god,names} from './rules.js'

// These indices and weights describe Yunha's interpretation only.
// Positive values mean warmth and dryness. Branches also encode the season.
export const skyClimate=[ [1,0],[1,0],[2,2],[2,1],[0,0],[0,0],[-1,1],[-1,0],[-2,-2],[-2,-2] ]
export const earthClimate=[
  [-2,-2],[-2,-1],[1,0],[1,-1],[0,-2],[2,1],
  [2,2],[1,2],[0,1],[-1,1],[0,2],[-2,-2]
]
const seasons=[
  ['봄','인묘진','배우고 새로 시작하는 흐름'],
  ['여름','사오미','앞장서고 밖으로 표현하는 흐름'],
  ['가을','신유술','결과를 추리고 정리하는 흐름'],
  ['겨울','해자축','힘을 모으고 내실을 다지는 흐름']
]
export function flowSeason(p){
  const index=Math.floor(((p%12+10)%12)/3)
  const [name,group,meaning]=seasons[index]
  return {index,name,group,meaning}
}
const combine=rows=>[0,1].map(i=>rows.reduce((s,row)=>s+row.vector[i]*row.weight,0)/rows.reduce((s,row)=>s+row.weight,0))
export function natalClimate(c){
  const rows=[]
  c.cols.forEach((p,i)=>{
    if(p===null)return
    rows.push({name:names[i]+' '+stems[p%10],weight:1,vector:skyClimate[p%10]},
      {name:names[i]+' '+branches[p%12],weight:i===2?3:1,vector:earthClimate[p%12]})
  })
  return {rows,vector:combine(rows)}
}
const outside=x=>Math.max(0,Math.abs(x)-0.25)
export function climateEffect(natal,layers){
  const rows=layers.map(({p,label,weight})=>{
    const stem=skyClimate[p%10],branch=earthClimate[p%12]
    const vector=combine([{vector:stem,weight:30},{vector:branch,weight:70}])
    return {pillar:ko(p),p,weight,stem,branch,vector,...flowSeason(p),label}
  })
  const flow=combine(rows)
  const axes=natal.vector.map((before,i)=>{
    const after=before+0.5*flow[i]
    const change=outside(before)-outside(after)
    return {before,after,change}
  })
  const raw=5*(axes[0].change+axes[1].change)
  const points=Math.sign(raw)*Math.min(8,Math.round(Math.abs(raw)+1e-10))||0
  return {rows,axes,flow,raw,points}
}

// Alternative topic lenses. Order matches the ten roles in luck-score.js.
// The shared profile's strength and pattern coefficients are unchanged.
export const lenses={
  4:[
    {id:'family',title:'가정 지원',subject:'가족에게 받아 쓸 수 있는 자원의 흐름',
      meaning:'재성은 생활 자원, 인성은 돌봄과 뒷받침으로 봅니다. 연주·월주와 운의 연결도 따로 봅니다.',
      limit:'부모의 실제 소득, 집안 형편이나 용돈 액수를 판정할 수는 없어요.',
      values:[-9,-20,-2,-10,14,17,-14,-1,14,23]},
    {id:'income',title:'개인 수입',subject:'직접 일해 수입을 만드는 흐름',
      meaning:'식상은 만들어 내는 일, 재성은 대가를 받는 일로 봅니다. 두 역할이 연결되는지 살펴봅니다.',
      limit:'실제 연봉이나 보유 자산을 뜻하지 않습니다.',
      values:[-6,-16,19,14,22,25,-6,6,-7,-2]}
  ],
  5:[
    {id:'learn',title:'학습·이해',subject:'새 내용을 익히고 정리하는 과정',
      meaning:'인성의 이해·기억과 식상의 설명·정리를 함께 봅니다. 공부한 내용을 자기 말로 풀어내는 힘도 반영합니다.',
      limit:'학습 흐름만으로 지능이나 학교 성적을 판단할 수는 없어요.',
      values:[5,0,15,10,-6,-4,0,7,23,25]},
    {id:'exam',title:'시험 발휘',subject:'배운 내용을 제한된 시간 안에 보여 주는 과정',
      meaning:'식상의 문제 풀이와 표현, 관성의 시간·규칙 대응을 나눠 봅니다. 인성은 준비한 지식을 뜻합니다.',
      limit:'실제 석차나 합격 확률을 뜻하지 않습니다.',
      values:[5,4,22,18,-6,-3,10,19,7,12]}
  ]
}

// For each incoming layer, use a single complementary signal, not a count
// of duplicate characters. Family ties use only the year and month branches.
export function lensEffect(c,p,lens){
  const rows=[]
  const add=(name,points,why)=>rows.push({name,points,why})
  if(lens.id==='family'){
    for(const i of [3,2]){
      const z=c.cols[i]%12,b=p%12
      const pair=names[i]+' '+branches[z]+' · 운 '+branches[b]
      if(Math.abs(z-b)===6)add(pair+' 충',-8,'지지가 맞부딪쳐 지원의 연속성에 부담을 주는 신호로 읽습니다.')
      else if((z+b)%12===1)add(pair+' 육합',4,'두 지지의 연결을 지원을 이어 가는 신호로 읽습니다.')
    }
    if(!rows.length)add('연지·월지',0,'운의 지지와 직접 충이나 육합이 없습니다.')
  }else{
    const types=v=>[god(c.day,v),god(c.day,root(v%12))]
    const arriving=types(p)
    const original=c.cols.flatMap((v,i)=>v===null?[]:types(v).slice(i===1?1:0))
    const [left,right,name,why]={
      learn:[['정인','편인'],['식신','상관'],'이해와 설명','배운 내용을 스스로 설명하는 과정'],
      exam:[['식신','상관'],['정관','편관'],'풀이와 시간 관리','문제를 풀어 평가 기준에 맞춰 제출하는 과정'],
      income:[['식신','상관'],['정재','편재'],'생산과 수입','결과물을 만들어 대가를 받는 과정']
    }[lens.id]
    const find=(a,b)=>[arriving.find(x=>a.includes(x)),original.find(x=>b.includes(x))]
    const pairs=[find(left,right),find(right,left)]
    const pair=pairs.find(x=>x[0]&&x[1])
    add(name,pair?5:0,pair?`운의 ${pair[0]} · 원국의 ${pair[1]}. ${why}을 한 번만 가산합니다.`:
      `${why}을 함께 뒷받침하는 운과 원국의 짝이 없습니다. 별도 감점은 없습니다.`)
  }
  return {rows,points:rows.reduce((s,x)=>s+x.points,0)}
}
