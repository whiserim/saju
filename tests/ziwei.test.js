import {test} from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {koreanDates} from '../bundler.js'
import {DAY,defaults,natal,mod,dateStr,yearIndex,dayIndex,age} from '../src/calendar.js'
import {han} from '../src/rules.js'
import {newYear,koreanLunar,monthsOf,winter,ruleMonth} from '../src/ziwei/dates.js'

// Test the same calendar injection used by the deployed, code-split build.
const out=await build({entryPoints:['src/ziwei/engine.js'],bundle:true,format:'esm',platform:'browser',plugins:[koreanDates],write:false})
const {board,reading,neighbours}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'))
const make=(a={})=>board(natal({...defaults,...a}))

test('Korean new moons reach natal stars, nominal age, annual, monthly and daily palaces',()=>{
  // KASI monthly tables for October 2026 and February 2027 differ from China by one day.
  const b=make()
  for(const [y,m,d,lm,ganji] of [[2026,10,11,9,'戊午'],[2027,2,7,1,'丁巳']]){
    const t=Date.UTC(y,m-1,d),c=make({year:y,month:m,day:d,hour:0})
    assert.deepEqual(c.birth,{year:y,month:lm,day:1,isLeapMonth:false})
    assert.equal(c.raw.rawDates.lunarDate.lunarDay,1)
    assert.equal(c.soul,lm-1)
    assert.equal(c.raw.rawDates.chineseDate.daily.join(''),ganji)
    const r=reading(b,t),last=reading(b,t-DAY)
    assert.equal(r.layers[3].index,r.layers[4].index)
    assert.equal(r.layers[4].heavenlyStem+r.layers[4].earthlyBranch,ganji)
    assert.equal(r.nominal-last.nominal,Number(lm===1))
    assert.equal(r.year-last.year,Number(lm===1))
  }
})
test('Reference chart, opposite, trines, flanks, stars, four transformations and 12 time slots',()=>{
  // Independent published example https://github.com/SylarLong/iztro/discussions/321
  const b=make({month:6,day:15,hour:12,sex:'F'})
  assert.equal(b.palaces[b.soul].earthlyBranch,'子')
  assert.deepEqual(b.palaces[b.soul].majorStars.map(s=>s.name),['武曲','天府'])
  assert.deepEqual(b.palaces.find(p=>p.name==='官祿').majorStars.map(s=>s.name),['紫微','天相'])
  assert.deepEqual(b.natal.mutagen,['太陽','武曲','太陰','天同'])
  assert.equal(board(natal({...defaults,unknown:true})),null)
  for(let hour=0;hour<12;hour++){
    const v=board(natal({...defaults,unknown:true}),hour)
    assert.equal(v.soul,mod(v.birth.month-1-hour,12))
    assert.equal(v.body,mod(v.birth.month-1+hour,12))
    assert.equal(new Set(v.palaces.flatMap(p=>p.majorStars.map(s=>s.name))).size,14)
    for(const k of ['soft','tough'])assert.equal(v.stars.filter(({star:s})=>s.type===k).length,6)
    const a=neighbours(v.soul)
    assert.equal(v.palaces[a.opposite].name,'遷移')
    assert.deepEqual(a.trines.map(i=>v.palaces[i].name).sort(),['財帛','官祿'].sort())
    assert.deepEqual(a.flanks.map(i=>v.palaces[i].name).sort(),['父母','兄弟'].sort())
  }
})
test('Late zi, corrected solar time and both halves of the leap month',()=>{
  const one={year:2027,month:2,day:6,hour:23,minute:30}
  assert.equal(make(one).birth.year,2026)
  assert.equal(make({...one,roll:23}).birth.year,2027)
  assert.equal(make({...one,day:7,hour:0,minute:2,clock:'solarTime'}).birth.year,2026)
  const leap={year:2023,month:2,day:15,calendar:'leap'}
  const a=make(leap),b=make({...leap,day:16})
  assert.equal(b.soul,mod(a.soul+1,12))
  const c=make()
  const before=reading(c,a.day),after=reading(c,b.day)
  assert.equal(before.month.end,after.month.start)
  assert.equal(before.month.half,'전')
  assert.equal(after.month.half,'후')
  assert.equal(after.layers[3].index,mod(before.layers[3].index+1,12))
  assert.equal(after.days[15].index,after.layers[4].index)
  assert.equal(after.days[14].index,before.layers[4].index)
})
test('Decadal direction, start ages, transitions, all palace names, flowing transformations and small limits',()=>{
  for(const sex of ['M','F'])for(const year of [1990,1991]){
    const b=make({sex,year})
    assert.equal(b.periods[1].index,b.soul)
    const dir=(sex==='M')===(year===1990)?1:-1
    for(const [j,p] of b.periods.slice(1).entries()){
      assert.equal(p.index,mod(b.soul+dir*j,12))
      assert.equal(p.last-p.first,9)
      assert.equal(p.ages[0],age(b.c.birth,p.start))
      const r=reading(b,p.start)
      assert.equal(r.layers[1].index,p.index)
      assert.equal(r.layers[2].index,mod(yearIndex(r.year)-2,12))
      assert.equal(r.layers[4].index,r.days[0].index)
      assert.equal(r.layers[3].index,mod(r.layers[2].index-ruleMonth(b.birth)+b.hour+1,12))
      for(const layer of r.layers){
        assert.equal(layer.palaceNames[layer.index],'命宮')
        assert.equal(new Set(layer.palaceNames).size,12)
        for(const star of layer.mutagen)assert.ok(b.stars.some(x=>x.star.name===star))
      }
      assert.equal(reading(b,p.start-DAY).period,b.periods[j])
    }
    assert.ok(reading(b,b.max).small>=0)
    assert.equal(reading(b,b.min).period.index,-1)
  }
})
test('Lunar month segmentation stays gap-free from the oldest birth through the final projected decade',()=>{
  for(let y=1899;y<=2176;y++){
    const list=monthsOf(y)
    assert.ok([12,14].includes(list.length))
    assert.equal(list[0].start,newYear(y))
    assert.equal(list.at(-1).end,newYear(y+1))
    list.forEach((m,i)=>{
      if(i)assert.equal(list[i-1].end,m.start)
      const l=koreanLunar(m.start)
      assert.equal(l.day,m.half==='후'?16:1)
      assert.equal(l.year,y)
      assert.equal(ruleMonth(l),m.rule)
      assert.equal(ruleMonth(koreanLunar(m.end-DAY)),m.rule)
    })
  }
  for(let y=2000;y<2050;y++)for(const m of winter(y)){
    const {year,month,isLeapMonth}=m
    assert.deepEqual(koreanLunar(m.start),{year,month,isLeapMonth,day:1},dateStr(m.start))
  }
  assert.equal(koreanLunar(Date.UTC(2051,0,1)).day,19)
})
