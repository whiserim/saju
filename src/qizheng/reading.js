import {mod,addMonths,DAY,dateStr} from '../calendar.js'
import {names,signs,rulers,arc,slowSigns} from './sky.js'
import {houses} from './words.js'

export const element=[1,4,4,3,1,0,2,0,4,1,2]
const els='목화토금수'
export const houseOf=(q,s)=>q.life===null?null:mod(s-q.life,12)
export const branch=s=>('술유신미오사진묘인축자해'[s]+'('+signs[s]+')')
export const signed=n=>(n>0?'+':'')+n
export const grade=n=>['대길','길','소길','평','소흉','흉','대흉'][[90,75,60,40,25,10,0].findIndex(v=>n>=v)]
export const mood=n=>n>=60?'plus':n<40?'minus':'level'
export const advice=n=>n>=75?'도움 쪽 신호가 두드러져요. 잘해 온 방식을 어디에 더 써 볼지 떠올려 보세요.':n>=60?'도움 쪽으로 조금 기울어요. 작은 시도부터 늘려 보는 장면으로 읽어 보세요.':n>=40?'한 방향으로 크게 기울지 않아요. 돕는 조건과 걸리는 조건을 따로 살펴보세요.':n>=25?'조율할 조건이 조금 더 많아요. 서두르기 전에 한 번 더 점검할 부분을 찾아보세요.':'부담 쪽 신호가 모여 있어요. 무리하지 않고 여유를 둘 방법을 생각해 보세요.'
// Summaries in 三辰通載; ordered like sky.names. A missing entry is neutral.
const seats=[
 '묘戌 낙巳 호辰 희寅 왕午 노酉','묘戌 왕酉 희巳 낙申 순亥丑 노寅','묘午 왕巳 희辰 호亥子',
 '묘辰 왕亥 낙酉 호巳 희午','묘卯 왕丑 호戌 낙未 희申 호寅','묘亥 낙寅 호申 희未','묘丑 낙子 왕辰 호戌 희午',
 '묘丑 왕亥 호寅 낙申 희午戌 노未','묘未 왕寅 호巳 낙酉 희申 순子 노戌','묘午 낙卯 왕辰 호酉 희戌 노申','묘亥 왕戌 낙寅 호未 희卯巳 노辰'
]
export const seat=(i,s)=>seats[i].split(' ').find(item=>item.includes(signs[s]))?.[0]??'보통'
export const position=v=>[seat(v.i,v.s),rulers[v.s]===v.i?'입원':'',v.m.lord===v.i?'승전':''].filter(Boolean).join(' · ')
function relation(owner,i){
  const r=mod(element[i]-element[owner],5)
  const source=names[i]+'('+els[element[i]]+')',target=names[owner]+'('+els[element[owner]]+')'
  return {name:['비 · 같은 기운','자 · 내어 줌','재 · 다스림','난 · 압박','은 · 도움'][r],value:[5,-3,2,-10,9][r],why:
    [source+' · '+target+'은 같은 오행이라 힘이 모여요.',target+'이 '+source+' 쪽에 힘을 내어 줘요. 쓸 에너지가 늘어난다고 봐요.',target+'이 '+source+' 쪽을 제어해요. 주도할 여지로 읽어요.',source+' 쪽이 '+target+'을 제약해요. 조율이 필요하다고 봐요.',source+' 쪽이 '+target+'을 북돋아요. 주변의 도움으로 읽어요.'][r]}
}
const bound=n=>Math.max(0,Math.min(100,n))
function total(rows){
  const sum=50+rows.reduce((s,r)=>s+r.points,0),score=bound(sum)
  const up=rows.reduce((s,r)=>s+Math.max(0,r.points),0)
  return {rows,sum,score,up,down:50+up-sum}
}
export function palaces(q){
  if(q.life===null)return []
  return houses.map((h,id)=>{
    const s=(q.life+id)%12,owner=rulers[s],v=q.stars[owner],at=houseOf(q,v.s)
    const rows=[],add=(title,points,why)=>rows.push({title,points,why})
    const key=seat(owner,v.s),familiar=['묘','왕'].includes(key),inOwn=rulers[v.s]===owner
    const settled=v.m.lord===owner
    add('궁주 자리 · '+key,({묘:12,왕:10,낙:7,희:6,호:4,순:3,노:-10,보통:0})[key],
      names[owner]+'이 자리한 '+branch(v.s)+'궁은 '+(key==='보통'?'특별한 선호가 없는 자리예요.':key==='노'?'힘을 펴기 불편하다고 보는 자리예요.':(familiar?'특히 ':'')+'성질을 드러내기 편한 자리예요.'))
    add('입원',inOwn?9:0,names[owner]+'이 '+branch(v.s)+'궁의 주인'+(inOwn?'이라 익숙한 환경으로 봐요.':'이 아니어서 가산이 없어요.'))
    add('승전',settled?7:0,v.m.name+'의 주인은 '+names[v.m.lord]+'. '+(settled?'자기 별자리에 들어 있어요.':'궁주와 다릅니다.'))
    const strong=[0,9,10,6,4,3,8].includes(at)
    add('궁주의 활동 무대 · '+(strong?'강궁':'약궁'),strong?4:-4,names[owner]+'이 '+houses[at][1]+'에 있어요. 성학대성에서 '+(strong?'역할이 잘 드러나는 자리로 봐요.':'역할이 간접적으로 드러나는 자리로 봐요.'))
    if(owner>=2)add('움직임 · '+(v.retro?'역행':'순행'),v.retro?-6:0,'황경이 하루에 약 '+signed(+v.speed.toFixed(3))+'° 변해요. 역행은 돌아보는 수고로 읽어요.')
    const residents=q.stars.filter(p=>p.s===s),excluded=[]
    const others=q.stars.filter(p=>p.i!==owner)
    for(const p of others){
      const d=mod(p.s-s,12),along=p.s===v.s
      if(!along&&![0,4,6,8].includes(d)){excluded.push(names[p.i]);continue}
      const aspect=d===0?'이 궁 안':along?'궁주와 동궁':d===6?'맞은편':'삼합'
      const w=d===0?1:along ? .8 : .5,r=relation(owner,p.i)
      add(names[p.i]+' · '+aspect+' · '+r.name,Math.round(r.value*w),
        branch(p.s)+'궁에서 '+r.why+' '+signed(r.value)+' × '+w+'배')
    }
    const raw=total(rows)
    return {id,s,owner,at,residents,excluded,...raw,strength:raw.up+raw.down,mixed:Math.min(raw.up,raw.down)}
  })
}
export const monthAge=m=>'만 '+Math.floor(m/12)+'세'+(m%12?' '+m%12+'개월':'')
export function periods(q){
  if(q.life===null)return []
  let n=0
  const birth=Math.floor(q.c.birth/DAY)*DAY
  return [10+Math.floor((q.asc%30)/3),10,11,15,8,7,11,4.5,4.5,4.5,5,5].map((length,k)=>{
    const from=n,to=n+=length*12,major=mod(-k,12)
    const start=addMonths(birth,from),end=addMonths(birth,to)
    return {major,from,to,start,end,range:dateStr(start)+' ~ '+dateStr(end-DAY)}
  })
}
export function path(q,pals,domain){
  const spans=periods(q),out=[]
  if(!spans.length)return out
  const birth=spans[0].start,slow=slowSigns(q,Math.ceil(spans.at(-1).to/12))
  for(const seg of spans){
    for(let m=seg.from;m<seg.to;){
      const age=Math.floor(m/12),to=Math.min(seg.to,12*(age+1)),minor=age%12
      const start=addMonths(birth,m),end=addMonths(birth,to)
      const rows=[],main=pals[seg.major],year=pals[minor],target=pals[domain]??main
      const add=(title,points,why,id)=>rows.push({title,points,why,id})
      const mix=(label,p,w)=>add(label+' · '+houses[p.id][1],Math.round((p.score-50)*w),
        '출생 명반의 '+houses[p.id][0]+' 지수에서 중립값을 뺀 뒤 반영해요. ('+p.score+' − 50) × '+w,p.id)
      if(pals[domain])mix('선택 분야',target,.4)
      mix('대한',main,domain<0 ? .6 : .35)
      mix('소한',year,domain<0 ? .4 : .25)
      for(const [j,i] of [5,6].entries()){
        const transit=slow[age][j],d=mod(transit-target.s,12),r=relation(target.owner,i)
        const w=d===0?1:[4,6,8].includes(d) ? .5 : 0
        add(names[i]+' · '+(d===0?'같은 궁':d===6?'맞은편':[4,8].includes(d)?'삼합':'해당 없음'),
          Math.round(r.value*w),dateStr(addMonths(birth,age*12))+' 생일 시점 '+branch(transit)+'궁과 '+houses[target.id][1]+'의 관계. '+(w?r.why+' '+signed(r.value)+' × '+w+'배':'살피는 네 자리 밖이어서 영향은 0점이에요.'))
      }
      const raw=total(rows)
      out.push({...raw,m,to,age,seg,minor,start,end,range:dateStr(start)+' ~ '+dateStr(end-DAY)})
      m=to
    }
  }
  return out
}
export function comparePairs(q,b){
  const pairs=[]
  for(const a of q.stars.slice(0,7))for(const p of b.stars.slice(0,7)){
    const gap=arc(a.x,p.x),[angle,label,meaning]=[[0,'합','관심이 비슷한 쪽에 모이기 쉬워요. 서로 앞서려 하지는 않는지 살펴보세요.'],[120,'삼합각','한쪽의 방식이 다른 쪽의 행동을 돕는 장면을 떠올려 보세요.'],[180,'충','서로 다른 관점이 선명해질 수 있어요. 양쪽의 필요를 번갈아 들어 보세요.']].sort((x,y)=>Math.abs(x[0]-gap)-Math.abs(y[0]-gap))[0]
    const diff=Math.abs(angle-gap)
    if(diff<=4)pairs.push({a:a.i,b:p.i,gap,angle,label,meaning,diff})
  }
  return pairs.sort((a,b)=>a.diff-b.diff)
}
