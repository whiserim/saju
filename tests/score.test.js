import {test} from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {koreanDates} from '../bundler.js'
import {natal,defaults} from '../src/calendar.js'

const bundle=await build({stdin:{
  contents:"export * from './src/ziwei/engine.js';export * from './src/ziwei/score.js'",
  resolveDir:process.cwd()
},bundle:true,format:'esm',platform:'browser',plugins:[koreanDates],write:false})
const {board,scoreChart,scorePalace,gradeFor,reading}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const make=(year,month,day,hour)=>board(natal({...defaults,year,month,day,hour}))
const group=(x,id)=>x.groups.find(g=>g.id===id)
const rule=(x,name)=>x.rules.find(r=>r.name===name)
const at=(y,m,d,h,i)=>scorePalace(make(y,m,d,h),i)
const sum=xs=>xs.reduce((total,v)=>total+v,0)

test('All seven natal bands have inclusive lower bounds and remain independent of mixed influences',()=>{
  for(const [lo,hi,label] of [[0,9,'대흉'],[10,24,'흉'],[25,39,'소흉'],[40,59,'평'],[60,74,'소길'],[75,89,'길'],[90,100,'대길']]){
    for(const n of [lo,hi])assert.equal(gradeFor(n)[1],label)
  }
  const b=board(natal(defaults)),x=scoreChart(b)
  assert.deepEqual(x[b.soul].groups.map(g=>g.total),[0,10,0,0,0,10,0,12,0])
  assert.deepEqual([x[b.soul].value,x[b.soul].plus,x[b.soul].minus,x[b.soul].mixed],[82,36,4,false])
  assert.deepEqual([x[5].value,x[5].plus,x[5].minus,x[5].mixed],[52,22,20,true])
  assert.equal(rule(x[b.soul],'살파랑').points,0)
  assert.equal(rule(x[b.soul],'영탐격').source,'later')
  assert.equal(group(x[b.soul],'bad').lines[0].excluded,'영탐격')
  assert.equal(rule(x[6],'녹마교치격').state,'파격')
  assert.match(rule(x[6],'녹마교치격').reason,/화성/)
  assert.equal(group(x[6],'extra').total,4)
  assert.equal(group(x[6],'glow').total,6) // (7 + 4) / 2
})

test('Opposite palace lends only half its light once. Changing the flow does not alter the natal result',()=>{
  const b=make(1990,6,15,12),before=scoreChart(b)
  for(const i of [5,7]){
    const x=before[i],other=b.palaces[x.rel.opposite]
    assert.equal(b.palaces[i].majorStars.length,0)
    assert.equal(other.majorStars.length,2)
    const grades={廟:10,旺:7,得:4,利:2,平:0,不:-5,陷:-10}
    const v=sum(other.majorStars.map(s=>grades[s.brightness]))/4
    assert.equal(group(x,'glow').total,Math.round(Math.abs(v))*Math.sign(v))
    assert.equal(group(x,'four').lines[0].value,0)
    assert.match(group(x,'four').lines[0].why,/이미/)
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
