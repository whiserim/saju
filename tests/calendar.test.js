import {test} from 'node:test'
import assert from 'node:assert/strict'
import {solarToLunar,lunarToSolar,getGapjaAt} from '@fullstackfamily/manseryeok'
import data from './kasi.json' with {type:'json'}
import {natal,defaults,stamp,parts,pad,age,DAY,MIN,terms,lastDay,dayIndex,season,yearIndex,monthIndex} from '../src/calendar.js'
import {ko,han,phase,relations,god,sound,stems,hidden} from '../src/rules.js'
import {monthQi,qiOnDay} from '../src/month-qi.js'

// Reference tables downloaded from KASI. Only dates, day cycles, and terms are astronomical data.
// https://astro.kasi.re.kr/kor/life/post/calendarData?year=2024
// https://astro.kasi.re.kr/kor/life/pageView/5?search_check=G&search_dp=1&search_month=02&search_year=2024
test('KASI 2021–2028, 192 published calendar table entries',()=>{
  for(const [y,list] of Object.entries(data.terms)){
    assert.equal(list.length,24)
    assert.deepEqual(terms(+y).map(t=>[t.month,t.day,t.hour,t.minute].map(pad).join('')),list)
  }
})
test('KASI 13 months, Gregorian to Korean lunar, reverse, leap status, day stem/branch',()=>{
  let count=0
  for(const [key,list] of Object.entries(data.days)){
    const y=+key.slice(0,4),m=+key.slice(4)
    assert.equal(list.length,lastDay(y,m))
    list.forEach((v,i)=>{
      const day=Date.UTC(y,m-1,i+1)
      const l=solarToLunar(y,m,i+1).lunar
      assert.equal(l.year+(l.isLeapMonth?'윤':'')+pad(l.month)+pad(l.day)+ko(dayIndex(day)),v)
      assert.equal(stamp(lunarToSolar(l.year,l.month,l.day,l.isLeapMonth).solar),day)
      count++
    })
  }
  assert.equal(count,398)
})
test('Every supported day agrees with the library cycle and lunar roundtrips',()=>{
  for(let t=Date.UTC(1900,0,1);t<Date.UTC(2051,0,1);t+=DAY){
    const {year:y,month:m,day:d}=parts(t)
    const {lunar:l,gapja}=solarToLunar(y,m,d)
    assert.equal(han(dayIndex(t)),gapja.dayPillarHanja)
    assert.equal(stamp(lunarToSolar(l.year,l.month,l.day,l.isLeapMonth).solar),t)
  }
})
test('Before and at all 1812 month boundaries, UTC+9',()=>{
  for(let y=1900;y<=2050;y++)for(const term of terms(y).filter(t=>t.type==='jeolgi')){
    for(const delta of [-MIN,0]){
      const t=term.t+delta,x=parts(t)
      const lib=getGapjaAt(x.year,x.month,x.day,x.hour,x.minute)
      const s=season(t)
      assert.equal(ko(yearIndex(s.year)),lib.yearPillar)
      assert.equal(ko(monthIndex(s.calendarYear,s.month)),lib.monthPillar)
    }
  }
})
test('Month qi uses exact UTC+9 boundaries, with both stages on a transition date',()=>{
  const jan=monthQi(2027,1)
  assert.deepEqual(jan.map(p=>[p.kind,stems[p.stem],p.start]),[
    ['여기','癸',Date.UTC(2027,0,5,23,10)],
    ['중기','辛',Date.UTC(2027,0,14,23,10)],
    ['본기','己',Date.UTC(2027,0,17,23,10)]
  ])
  assert.equal(jan.at(-1).end,Date.UTC(2027,1,4,10,46))
  const short=monthQi(2027,1,8)
  assert.equal(short[1].start,jan[1].start-DAY)
  assert.equal(short[2].start,jan[2].start-DAY)
  assert.equal(short[2].end,jan[2].end)
  const previous=monthQi(2026,12).at(-1)
  assert.deepEqual(qiOnDay([previous,...jan],Date.UTC(2027,0,5)),[previous,jan[0]])
  assert.deepEqual(qiOnDay(jan,Date.UTC(2027,0,14)),jan.slice(0,2))
  assert.deepEqual(qiOnDay(jan,Date.UTC(2027,0,15)),[jan[1]])
  assert.deepEqual(qiOnDay([{start:0,end:DAY},{start:DAY,end:2*DAY}],DAY),[{start:DAY,end:2*DAY}])
})
test('All 12 monthly commands follow the natal hidden stems and meet the next term without gaps',()=>{
  const lengths=[[10],[9,3],[7,7],[10],[9,3],[7,7],[10,9],[9,3],[7,7],[10],[9,3],[7,7]]
  for(const year of [1900,2024,2026,2050,2051,2259])for(let m=1;m<=12;m++){
    const items=monthQi(year,m)
    const next=m===12?monthQi(year+1,1):monthQi(year,m+1)
    assert.equal(items.map(p=>stems[p.stem]).join(''),hidden[m%12])
    assert.deepEqual(items.slice(0,-1).map(p=>(p.end-p.start)/DAY),lengths[m%12])
    assert.equal(items.at(-1).kind,'본기')
    assert.equal(items.at(-1).end,next[0].start)
    assert.equal(items[0].start,terms(year)[(m-1)*2].t)
    items.forEach((p,i)=>{assert.ok(p.end>p.start);if(i)assert.equal(p.start,items[i-1].end)})
    if(m!==1)assert.deepEqual(monthQi(year,m,8),items)
  }
})
test('Season transition, unknown hour, DST, local mean and apparent solar time, fold',()=>{
  const x={year:2024,month:2,day:4,hour:17,minute:27}
  assert.equal(natal(x).cols.map(ko).join(' '),'신유 무술 병인 갑진')
  assert.equal(natal({...x,minute:26}).cols.map(ko).join(' '),'신유 무술 을축 계묘')
  assert.equal(natal({...x,unknown:true}).cols[0],null)
  assert.equal(natal({...x,unknown:true}).notes.length,2)
  assert.equal(natal({year:1988,month:7,day:3,hour:0}).corrected,Date.UTC(1988,6,2,23,30))
  assert.equal(natal({year:1955,month:2,day:1}).instant,Date.UTC(1955,1,1,15,0))
  assert.throws(()=>natal({year:1988,month:5,day:8,hour:2}))
  const fold={year:1988,month:10,day:9,hour:2}
  assert.equal(natal({...fold,fold:1}).instant-natal(fold).instant,60*MIN)
  assert.equal(natal({hour:0,minute:5,clock:'solarTime'}).day,natal({}).day-1)
  assert.equal(natal({hour:23,roll:23}).day,natal({}).day+1)
  assert.throws(()=>natal({year:2001,month:2,day:29}))
  assert.throws(()=>natal({year:2020,month:5,day:3,calendar:'leap'}))
  assert.equal(natal({year:2020,month:4,day:2,calendar:'leap'}).birth,Date.UTC(2020,4,24))
})
test('봉법, 십성, 납음, 관계, 만 나이 및 순역행',()=>{
  assert.equal(phase(0,11),'장생')
  assert.equal(phase(1,5),'목욕')
  assert.equal(phase(4,6),'제왕')
  assert.equal(god(0,7),'정관')
  assert.equal(sound(0),'해중금')
  assert.equal(sound(59),'대해수')
  assert.ok(relations([null,0,4,8]).some(x=>x[1]==='삼합'))
  const c=natal(defaults)
  assert.equal(age(c.birth,Date.UTC(2020,4,16)),29)
  assert.equal(age(c.birth,Date.UTC(2020,4,17)),30)
  assert.equal(c.decades[0].index,18)
  assert.equal(natal({sex:'F'}).decades[0].index,16)
  assert.equal(parts(c.decades.at(-1).end).year-parts(c.decades[0].start).year,200)
})
test('Projected solar terms cover the 200 year range, strictly ordered',()=>{
  for(let year=2051;year<=2263;year++)terms(year).forEach((v,i,list)=>{
    assert.equal(v.month,Math.floor(i/2)+1)
    if(i)assert.ok(v.t>list[i-1].t)
  })
})
