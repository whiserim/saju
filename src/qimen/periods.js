import {DAY,MIN,parts,lastDay} from '../calendar.js'
import {first,until,floorDay,segments,board} from './engine.js'
import {choose,ranked} from './score.js'

// Stores no birth attributes. A result cached here depends only on the time,
// purpose, compass sector and optional sexagenary year.
export function planner(){
  const cache=new Map()
  function day(date,{goal,dir,year}){
    const start=floorDay(date),key=[start,goal,dir,year].join('/')
    if(cache.has(key))return cache.get(key)
    const slots=segments(start).map(({from,to})=>{
      const b=board(from),x=choose(ranked(b,goal,year),dir)
      return {from,to,value:x.value,n:x.c.n,hour:b.hour,term:b.term.name}
    })
    const avg=Math.round(slots.reduce((a,s)=>a+s.value*((s.to-s.from)/MIN),0)/1440)
    const good=slots.filter(x=>x.value>=60)
    const best=slots.reduce((a,x)=>x.value>a.value||x.value===a.value&&x.to-x.from>a.to-a.from?x:a)
    const result={start,slots,avg,best,good:good.length}
    if(cache.size>=200)cache.delete(cache.keys().next().value)
    cache.set(key,result)
    return result
  }
  function month(t,filter){
    const {year,month}=parts(t)
    return Array.from({length:lastDay(year,month)},(_,i)=>day(Date.UTC(year,month-1,i+1),filter))
  }
  function search({start,end,lo,hi,week,after=first},filter){
    if(![start,end,lo,hi].every(Number.isFinite)||start<first||end>=until||end<start||end-start>=90*DAY)
      throw Error('1901~2100년 안에서 시작일부터 최대 90일까지 선택해 주세요.')
    if(lo<0||hi>1440||lo>=hi)throw Error('끝 시각을 시작 시각보다 늦게 선택해 주세요.')
    const found=[]
    for(let t=start;t<=end;t+=DAY){
      const w=new Date(t).getUTCDay(),weekend=w===0||w===6
      if(week==='work'&&weekend||week==='rest'&&!weekend)continue
      for(const s of day(t,filter).slots){
        const from=Math.max(t+lo*MIN,s.from,after),to=Math.min(t+hi*MIN,s.to)
        if(from<to)found.push({...s,from,to})
      }
    }
    return found.sort((a,b)=>b.value-a.value||(b.to-b.from)-(a.to-a.from)||a.from-b.from)
  }
  return {day,month,search}
}
