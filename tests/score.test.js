import {test} from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {koreanDates} from '../bundler.js'
import {natal,defaults} from '../src/calendar.js'

const bundle=await build({stdin:{
  contents:"export * from './src/ziwei/engine.js';export * from './src/ziwei/score.js';export * from './src/ziwei/decades.js'",
  resolveDir:process.cwd()
},bundle:true,format:'esm',platform:'browser',plugins:[koreanDates],write:false})
const {board,scoreChart,scorePalace,gradeFor,reading,analyzeDecades,analyzeDecade,lifeIndex,bands}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const make=(year,month,day,hour)=>board(natal({...defaults,year,month,day,hour}))
const group=(x,id)=>x.groups.find(g=>g.id===id)
const rule=(x,name)=>x.rules.find(r=>r.name===name)
const at=(y,m,d,h,i)=>scorePalace(make(y,m,d,h),i)
const sum=xs=>xs.reduce((total,v)=>total+v,0)

test('Decadal frames follow the ten-year boundary in both directions and compare matching topics',()=>{
  for(const attrs of [{},{sex:'F'},{year:2000,month:2,day:29},{year:2050,sex:'F'}]){
    const b=board(natal({...defaults,...attrs})),base=scoreChart(b),list=analyzeDecades(b,base)
    assert.equal(analyzeDecade(b,b.periods[0],base),null)
    assert.equal(list.length,12)
    if(!attrs.year)assert.deepEqual(list.slice(0,3).map(d=>d.frame.soul),attrs.sex==='F'?[8,7,6]:[8,9,10])
    for(const d of list){
      const {frame,scores,overall,living,period}=d
      const last=b.raw.horoscope(new Date(period.end-86400000).toISOString().slice(0,10),0).decadal
      assert.equal(frame.soul,last.index)
      assert.deepEqual(frame.flow.palaceNames,last.palaceNames)
      assert.deepEqual(frame.flow.mutagen,last.mutagen)
      assert.equal(overall,scores[frame.soul])
      assert.equal(sum(living.segments.map(s=>s.days)),living.days)
      assert.equal(living.value,Math.round(sum(living.segments.map(s=>s.mark*s.days))/living.days))
      for(const x of scores){
        assert.equal(b.palaces[x.basis.index].name,frame.palaces[x.index].name)
        assert.equal(x.phase.raw,50+sum(x.phase.groups.map(g=>g.total)))
        assert.equal(x.basis.raw,50+sum(x.basis.groups.map(g=>g.total)))
        assert.equal(x.value,Math.round((x.basis.value*30+x.phase.value*70)/100))
        assert.ok(x.value>=0&&x.value<=100)
      }
    }
  }
})

test('Decadal pattern changes, stacked transformations and opposite clash have separate evidence',()=>{
  const list=analyzeDecades(board(natal(defaults))),x=list[0].overall
  assert.deepEqual([x.basis.value,x.phase.value,x.combined,x.value],[60,55,56.5,57])
  assert.deepEqual(list[0].frame.flow.mutagen,['天同','天機','文昌','廉貞'])
  assert.ok(list[1].overall.changed.some(r=>r.name==='영탐격'&&r.before==='성립'&&r.after==='미성립'))
  assert.ok(list[3].overall.changed.some(r=>r.name==='일월병명격'&&r.before==='미성립'&&r.after==='성립'))
  const values=(i,id,str)=>group(list[6].scores[i],id).lines.filter(l=>l.label.includes(str)).map(l=>l.value)
  assert.deepEqual(values(1,'overlap','화기 중첩'),[-6])
  assert.deepEqual(values(7,'overlap','중첩 화기 충'),[-4])
  assert.deepEqual(values(7,'four','화기 충'),[-7])
})

test('Life-stage weights change at birthdays and never feed back into the palace scores',()=>{
  assert.deepEqual(bands.map(b=>sum(b.weights)),[100,100,100,100,100])
  const d=analyzeDecades(board(natal(defaults)))[0]
  assert.deepEqual(d.living.segments.map(s=>[s.ages,s.days,s.mark]),[[[3,12],3383,60.65],[[13,13],250,59.45]])
  assert.deepEqual([d.overall.value,d.living.value],[57,61])
  const leap=lifeIndex(Date.UTC(2000,1,29),{start:Date.UTC(2013,1,28),end:Date.UTC(2013,2,2)},d.areas)
  assert.deepEqual(leap.segments.map(s=>[s.ages,s.days]),[[[12,12],1],[[13,13],1]])
  assert.equal(leap.value,Math.round((60.65+59.45)/2))
})

test('All seven natal bands have inclusive lower bounds and remain independent of mixed influences',()=>{
  for(const [lo,hi,label] of [[0,9,'대흉'],[10,24,'흉'],[25,39,'소흉'],[40,59,'평'],[60,74,'소길'],[75,89,'길'],[90,100,'대길']]){
    for(const n of [lo,hi])assert.equal(gradeFor(n)[1],label)
  }
  const b=board(natal(defaults)),x=scoreChart(b)
  assert.deepEqual(x[b.soul].groups.map(g=>g.total),[0,0,0,0,0,-2,0,12,0])
  assert.deepEqual([x[b.soul].value,x[b.soul].plus,x[b.soul].minus,x[b.soul].mixed],[60,14,4,false])
  assert.deepEqual([x[1].value,x[1].plus,x[1].minus,x[1].mixed],[51,17,16,true])
  assert.equal(x[b.soul].intensity,7)
  assert.equal(rule(x[b.soul],'살파랑').points,0)
  assert.equal(rule(x[b.soul],'영탐격').source,'later')
  assert.equal(group(x[b.soul],'bad').lines[0].excluded,'영탐격')
  assert.equal(rule(x[6],'녹마교치격').state,'파격')
  assert.match(rule(x[6],'녹마교치격').reason,/화성/)
  assert.equal(group(x[6],'extra').total,4)
  assert.equal(x[6].intensity,5.5) // (왕 6 + 득 5) / 2
  assert.equal(group(x[6],'glow').total,0)
})

test('Empty palaces borrow intensity only. Changing the flow does not alter the natal result',()=>{
  const b=make(1990,6,15,12),before=scoreChart(b)
  for(const i of [5,7]){
    const x=before[i],other=b.palaces[x.rel.opposite]
    assert.equal(b.palaces[i].majorStars.length,0)
    assert.equal(other.majorStars.length,2)
    const grades={廟:7,旺:6,得:5,利:4,平:3,不:2,陷:1}
    assert.equal(x.intensity,sum(other.majorStars.map(s=>grades[s.brightness]))/2)
    assert.equal(group(x,'glow').total,0)
    assert.equal(x.borrowed,true)
    assert.ok(!group(x,'four').lines.some(l=>l.why.includes('밝기')))
  }
  reading(b,Date.UTC(2036,1,1))
  assert.deepEqual(scoreChart(b),before)
})

test('Positive, broken and overlapping patterns account for every replacement exactly once',()=>{
  const fire=at(1978,7,19,18,8),broken=at(1973,5,17,13,8)
  assert.equal(rule(fire,'화탐격').points,14)
  assert.equal(group(fire,'bad').total,0)
  assert.equal(rule(broken,'화탐격').state,'파격')
  assert.match(rule(broken,'화탐격').reason,/화기/)
  assert.equal(group(broken,'bad').total,-5)
  const shared=at(1936,9,9,0,6)
  assert.equal(rule(shared,'기월동량격').points,12)
  assert.equal(rule(shared,'일월병명격').state,'중복 제외')
  assert.equal(group(shared,'patterns').total,12)
  const lucky=at(1904,10,13,4,6)
  assert.equal(rule(lucky,'삼기가회격').points,18)
  assert.equal(lucky.groups.flatMap(g=>g.lines).filter(l=>l.excluded==='삼기가회격'&&l.value===0).length,3)
  const pressure=at(1971,5,17,1,7)
  assert.equal(rule(pressure,'양타협기').points,-18)
  assert.equal(pressure.groups.flatMap(g=>g.lines).filter(l=>l.excluded==='양타협기').length,2)
  const dual=at(1994,12,18,1,9)
  assert.deepEqual(['plus','minus','total'].map(k=>group(dual,'patterns')[k]),[12,12,0])
  assert.equal(group(dual,'side').total,0)
  assert.equal(rule(at(1913,2,8,0,0),'자부동궁격').state,'성립')
  assert.equal(rule(at(2033,10,25,17,0),'자부동궁격').state,'파격')
  assert.equal(rule(at(1970,10,4,0,6),'녹마교치격').points,12)
  assert.equal(rule(at(1910,4,10,13,7),'화령협명').points,-12)
  assert.equal(rule(at(2018,2,5,3,1),'일출부상격').points,10)
  assert.equal(rule(dual,'월랑천문격').state,'중복 제외')
  const king=at(2000,5,13,20,5)
  assert.equal(rule(king,'군신경회격').points,16)
  assert.equal(group(king,'good').lines.filter(l=>l.excluded==='군신경회격').length,2)
})

test('Cap adjustments and all underlying contributions reconcile for all twelve palaces across time slots',()=>{
  const capped=group(at(1917,6,6,6,0),'patterns')
  assert.deepEqual([capped.raw,capped.total,capped.plus,capped.minus],[30,20,20,0])
  for(let j=0;j<48;j++){
    const b=make(1901+(j*23)%149,1+j%12,1+j%27,j%24)
    const scores=scoreChart(b)
    assert.equal(scores.length,12)
    for(const x of scores){
      assert.equal(x.groups.length,9)
      assert.ok(Number.isInteger(x.value)&&x.value>=0&&x.value<=100)
      assert.equal(x.raw,50+x.plus-x.minus)
      assert.equal(x.raw,50+sum(x.groups.map(g=>g.total)))
      assert.equal(x.value,Math.min(100,Math.max(0,x.raw)))
      assert.equal(x.mixed,x.plus>=15&&x.minus>=15)
      for(const g of x.groups){
        assert.equal(sum(g.lines.map(l=>l.value)),g.raw)
        assert.ok(Math.abs(g.total)<=g.limit&&g.plus>=0&&g.minus>=0)
        assert.equal(g.plus-g.minus,g.total)
        assert.ok(g.lines.every(l=>l.label&&l.why&&!/undefined|NaN/.test(l.label+l.why)))
      }
      for(const r of x.rules){
        assert.equal(r.met,r.checks.every(c=>c.ok))
        if(r.broken||!r.met)assert.equal(r.points,0)
      }
    }
  }
})
