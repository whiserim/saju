import {mod,age,addMonths,season,jeol,yearIndex} from './calendar.js'
import {stems,branches,hidden,root,sk,se,elements,ko,god,pattern,names} from './rules.js'
import {monthQi} from './month-qi.js'
import {natalClimate,climateEffect,lenses,lensEffect} from './luck-context.js'

// Interpretive coefficients for this site, not quotations or probabilities.
// Columns are the ten gods in the same order as rules.god.
export const roles='비견 겁재 식신 상관 편재 정재 편관 정관 편인 정인'.split(' ')
export const topics=[
  ['종합운','여러 활동의 균형', [0,-7,10,1,5,7,-4,9,1,7]],
  ['문서운','기록·신청·심사',[-4,-10,5,-12,-12,-8,2,16,17,26]],
  ['직업운','직책·평가·조직 생활',[-3,-10,2,-19,6,9,10,25,6,15]],
  ['사업운','기획·실행·판로', [5,-12,20,17,24,12,-9,-3,-15,-4]],
  ['재물운','수입과 자원 관리',[-13,-23,13,9,22,25,-12,-6,-8,-4]],
  ['학업운','학습·이해·시험',[3,-6,12,5,-16,-12,1,10,19,24]],
  ['관계운','소통·협력과 조율',[16,-8,22,-13,9,6,-17,2,-6,10]]
]
export const roleMeaning=['동료와 보조를 맞추는 힘','같은 자원을 나누거나 경쟁하는 힘','준비한 것을 꾸준히 만들어 내는 힘','관행을 바꾸고 의견을 드러내는 힘','외부의 기회와 거래를 넓히는 힘','들어온 자원을 꾸준히 관리하는 힘','기한과 압박에 대응하는 힘','규칙을 지키고 책임을 맡는 힘','자료를 깊게 파고들어 재해석하는 힘','배운 것을 정리하고 기록으로 남기는 힘']
export const grade=n=>n>=90?'대길':n>=75?'길':n>=60?'소길':n>=40?'평':n>=25?'소흉':n>=10?'흉':'대흉'
export const tone=n=>n>=60?'up':n<40?'down':'even'
export const readStem=i=>sk[i%10]+elements[se(i)]
const clamp=(x,min,max)=>Math.min(max,Math.max(min,x))
const sum=rows=>rows.reduce((a,b)=>a+b,0)
const rel=(stem,other)=>mod(se(other)-se(stem),5)
const shares={2:[30,70],3:[20,20,60]}
const support=i=>i<2||i>=8
const role=(c,s)=>roles.indexOf(god(c.day,s))

// Monthly command and supportive qi are separate signals. Do not infer a special
// structure or an elemental conversion just from a pair of stems.
function profile(c,topic,lens){
  const natal=pattern(c).main
  const command=roles.indexOf(natal.relation)
  let helped=0,total=0
  c.cols.forEach((p,i)=>{
    if(p===null)return
    if(i!==1){total+=100;if(support(role(c,p)))helped+=100}
    const list=hidden[p%12],weight=i===2?2:1
    total+=100*weight
    Array.from(list).forEach((ch,j)=>{
      if(support(role(c,stems.indexOf(ch))))helped+=shares[list.length][j]*weight
    })
  })
  const ratio=Math.round(100*helped/total)
  // Limited patterns. Sign refers to reinforcement or interference with the
  // natal command. No claims about a definitively identified useful god.
  const pairs=[
    [[2,3,6],[0,1]], [[2,3,6],[0,1]], [[4,5],[8]], [[8,5],[7]],
    [[2,3],[0,1]], [[2,3],[0,1]], [[2,8,9],[4,5]], [[4,5,9],[3]],
    [[6,7],[4,5]], [[6,7],[4,5]]
  ]
  const [help,hurt]=pairs[command]
  const values=roles.map((name,i)=>{
    const domain=(lens?.values??topics[topic][2])[i]
    const frame=help.includes(i)?7:hurt.includes(i)?-7:0
    const balance=(support(i)?1:-1)*(ratio<35?9:ratio>55?-9:0)
    return {name,domain,frame,balance,value:domain+frame+balance}
  })
  return {natal,ratio,values,topic,lens}
}

// Relation is directional: the visitor is the stem whose force is being measured.
// A clash or combination replaces the ordinary control term; never count both.
export function stemLink(visitor,other){
  const d=Math.abs(visitor%10-other%10),i=rel(visitor,other)
  if(d===5)return ['천간합',-12,'둘이 묶여 단독으로 작용하는 힘을 낮춥니다. 합화는 가정하지 않습니다.']
  if(d===6)return i===3?['천간충 · 극을 받음',-26,'정면으로 부딪치며 상대가 이 천간을 누릅니다.']:['천간충 · 상대를 극함',-15,'정면으로 부딪치며 상대를 제어하는 데 힘을 씁니다.']
  return [
    ['비화',12,'같은 오행이 힘을 보탭니다.'],['설기',-14,'상대를 생하느라 힘이 빠져나갑니다.'],
    ['극함',-8,'상대를 다스리는 데 힘을 씁니다.'],['극을 받음',-18,'상대가 이 천간의 작용을 제약합니다.'],
    ['생을 받음',18,'상대가 이 천간을 길러 줍니다.']
  ][i]
}

export function rooting(stem,branch){
  const list=hidden[branch%12]
  for(let i=list.length-1;i>=0;i--){
    const s=stems.indexOf(list[i])
    if(se(s)!==se(stem))continue
    const kind=i===list.length-1?'본기':i===0?'여기':'중기'
    const points={본기:24,중기:14,여기:8}[kind]+(s===stem%10?4:0)
    return {s,kind,points}
  }
  return null
}
function strength(c,p,higher,active){
  const s=p%10,z=p%12,base=branches[z],local=rooting(s,z)
  const rows=[]
  const push=(name,points,why)=>rows.push({name,points,why})
  push(base+' 지장간 · '+(local?'통근':'무근'),local?.points??0,local?
    base+'의 '+local.kind+' '+stems[local.s]+'에 같은 오행의 뿌리가 있습니다.':'이 지지의 지장간 '+[...hidden[z]].join('·')+'에 같은 오행이 없습니다.')
  const branch=(label,b,i)=>{
    const k=rel(s,b)
    const explanations=['같은 오행이 받쳐 줍니다.','천간이 지지의 기운을 생하므로 밖으로 힘이 빠집니다.','천간이 아래 기운을 제어하느라 힘을 씁니다.','아래 기운이 위의 천간을 누릅니다.','아래 기운이 천간을 생해 힘을 보탭니다.']
    push(label+' · '+['비화','설기','극함','극을 받음','생을 받음'][k],i[k],explanations[k])
  }
  // Same-element support in the main qi is already counted as a local root.
  if(rel(s,root(z))!==0)branch(base+' 본기 '+stems[root(z)],root(z),[0,-16,-7,-17,16])
  if(active)branch('현재 '+active.kind+' '+stems[active.stem],active.stem,[22,-18,-8,-20,18])
  for(const parent of higher){
    const [title,points,why]=stemLink(s,parent.p)
    push(parent.label+' 천간 '+readStem(parent.p)+'('+stems[parent.p%10]+') · '+title,Math.round(points*parent.scale),why)
    const r=rooting(s,parent.p)
    if(r)push(parent.label+' '+branches[parent.p%12]+' 통근',Math.round(r.points*parent.scale/3),r.kind+' '+stems[r.s]+'에도 뿌리가 있습니다.')
  }
  const roots=[]
  let added=0
  c.cols.forEach((v,j)=>{
    if(v===null)return
    const r=rooting(s,v)
    if(!r)return
    added+=Math.round(r.points/4)
    roots.push(names[j]+' '+branches[v%12]+'의 '+stems[r.s])
  })
  if(roots.length)push('원국 통근',Math.min(16,added),roots.join(', ')+'에서 같은 오행을 얻습니다. 합산 한도는 16입니다.')
  const raw=80+sum(rows.map(r=>r.points))
  return {rows,raw,value:clamp(raw,20,160)}
}

const half=(d,c)=>addMonths(c.decades[0].start,d*120+60)
function layersAt(c,t,unit,qi){
  const layers=[]
  const d=c.decades.findIndex(x=>x.start<=t&&t<x.end)
  if(d>=0){
    const back=t>=half(d,c)
    layers.push({label:'대운',p:c.decades[d].index,back,share:back?30:60})
  }
  if(unit!=='d'){
    const y=season(t).year,back=t>=jeol(y,8)
    layers.push({label:'세운',p:yearIndex(y),back,share:back?35:65})
    if(qi)layers.push({label:'월운',p:qi.pillar,qi,share:70})
  }
  return layers
}
function segment(c,ctx,unit,start,end,qi){
  const defs=layersAt(c,start,unit,qi)
  const weights=unit==='d'?[100]:unit==='y'?(defs.length===1?[100]:[30,70]):(defs.length===2?[25,75]:[10,25,65])
  const layers=defs.map((layer,j)=>{
    const {p,share,qi}=layer
    const higher=defs.slice(0,j).map(x=>({...x,scale:qi&&x.label==='대운'?0.5:1}))
    const force=strength(c,p,higher,qi)
    const stem=ctx.values[role(c,p)],below=qi?.stem??root(p%12)
    const branch=ctx.values[role(c,below)]
    const top=stem.value*share/100*force.value/100,lower=branch.value*(100-share)/100
    const link=ctx.lens?lensEffect(c,p,ctx.lens):null
    const contribution=(top+lower+(link?.points??0))*weights[j]/100
    return {...layer,force,stem,branch,below,top,lower,weight:weights[j],contribution,link}
  })
  const climate=ctx.climate?climateEffect(ctx.climate,layers):null
  const base=50+sum(layers.map(x=>x.contribution))
  const raw=base+(ctx.adjust?climate.points:0)
  return {start,end,qi,layers,base,climate,raw,value:clamp(raw,0,100)}
}
function aggregate(pieces){
  const start=pieces[0].start,end=pieces.at(-1).end
  const value=sum(pieces.map(x=>x.value*(x.end-x.start)))/(end-start)
  const baseline=sum(pieces.map(x=>clamp(x.base,0,100)*(x.end-x.start)))/(end-start)
  return {start,end,pieces,value,score:Math.round(value),baseline:Math.round(baseline)}
}
const contains=(x,t)=>x.start<=t&&t<x.end
// Opt in only on the Manse long-term graphs. Other consumers such as
// Taiyi's cross-chart series keep their original scoring convention.
export function series(c,t,unit,topic,chukDays=9,options={}){
  const long=unit==='d'||unit==='y'
  const lens=long?lenses[topic]?.find(x=>x.id===options.lens):null
  const ctx=profile(c,topic,lens),y=season(t).year
  if(long&&options.climate!=null){
    ctx.climate=natalClimate(c)
    ctx.adjust=!!options.climate
  }
  const min=c.instant,max=c.decades.at(-1).end
  const lo=season(min).year,hi=season(max-1).year
  const points=[],edges=c.decades.flatMap((d,j)=>[d.start,half(j,c)])
  const add=(start,end,props,phases=[])=>{
    start=Math.max(start,min);end=Math.min(end,max)
    if(start>=end)return
    const cuts=[...new Set([start,...edges,...phases.map(p=>p.start),end].filter(x=>x>=start&&x<=end))].sort((a,b)=>a-b)
    const pieces=cuts.slice(1).map((to,i)=>segment(c,ctx,unit,cuts[i],to,phases.find(p=>contains(p,cuts[i]))))
    const parts=phases.map(q=>pieces.filter(x=>x.qi===q)).filter(xs=>xs.length).map(xs=>({...aggregate(xs),qi:xs[0].qi}))
    points.push({...aggregate(pieces),...props,parts,active:contains({start,end},t)})
  }
  let title,prev,next
  if(unit==='d'){
    title='20개 대운 · 200년'
    for(const [i,d] of c.decades.entries()){
      const mid=half(i,c)
      for(const [a,b,label] of [[d.start,mid,'전반'],[mid,d.end,'후반']]){
        add(a,b,{p:d.index,label:(i+1)+'운 '+label,sub:'만 '+age(c.birth,a)+'세',title:(i+1)+'대운 '+ko(d.index)+' · '+label+' 5년'})
      }
    }
  }else if(unit==='y'){
    const first=lo+Math.floor((y-lo)/10)*10,last=Math.min(hi,first+9)
    title=first+'~'+last+'년'
    if(first>lo)prev=Math.max(min,jeol(first-10,2))
    if(last<hi)next=jeol(last+1,2)
    for(let i=first;i<=last;i++){
      const p=yearIndex(i),mid=jeol(i,8)
      for(const [a,b,label] of [[jeol(i,2),mid,'전반'],[mid,jeol(i+1,2),'후반']]){
        add(a,b,{p,label:i+'년',sub:label+' · '+ko(p),title:i+'년 '+ko(p)+' 세운 · '+label})
      }
    }
  }else{
    title=y+'년 입춘부터'
    if(y>lo)prev=Math.max(min,jeol(y-1,2))
    if(y<hi)next=jeol(y+1,2)
    for(let i=1;i<=12;i++){
      const month=i%12+1,calendarYear=y+Number(month===1)
      const phases=monthQi(calendarYear,month,chukDays),p=phases[0].pillar
      add(phases[0].start,phases.at(-1).end,{p,label:month+'월',sub:ko(p),title:calendarYear+'년 '+month+'월 · '+ko(p)+' 월운'},phases)
    }
  }
  const selected=points.find(p=>p.active)
  const current=selected?.pieces.find(p=>contains(p,t))
  return {points,ctx,title,prev,next,selected,current}
}
