import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DAY,MIN,terms,dayIndex} from '../src/calendar.js'
import {han} from '../src/rules.js'
import {board,arrange,segments,ring,first,until,personal,instruments} from '../src/qimen/engine.js'
import {ranked,choose,grade} from '../src/qimen/score.js'
import {goals} from '../src/qimen/guide.js'
import {planner} from '../src/qimen/periods.js'
const at=(y,m,d,h=0,mm=0)=>Date.UTC(y,m-1,d,h,mm)
const sum=xs=>xs.reduce((a,b)=>a+b,0)
const codes=b=>b.cells.map(c=>[c.n,c.sky+c.guest,c.star,c.door,c.god])
test('Rotating palace references, Kun hosting from center, stem and envoy in palace 5',()=>{
  // qimen-rs, docs/algorithm-sources.md, example charts for the five center cases.
  for(const [ju,h,source,leader,envoy] of [[1,0,1,1,1],[1,1,1,9,2],[5,1,5,4,6],[1,4,1,1,2],[-9,8,9,2,1]]){
    const b=arrange(ju,h)
    assert.deepEqual([b.source,b.leader,b.envoy],[source,leader,envoy])
  }
  assert.equal(arrange(1,4).raw,5)
  assert.deepEqual(codes(arrange(1,1)),[
    [1,'乙',9,4,4],[8,'己壬',2,9,5],[3,'丁',7,2,6],[4,'癸',6,7,7],
    [9,'戊',1,6,0],[2,'丙',8,1,1],[7,'庚',3,8,2],[6,'辛',4,3,3]])
})
test('1997 Jan 7 examples from qimenjie, local clock readings away from the solar-term boundary',()=>{
  const a=board(at(1997,1,7,20,40)),b=board(at(1997,1,7,22,40))
  assert.deepEqual([a.term.name,a.ju,han(a.day),han(a.hour),a.leader,a.envoy,a.starShift,a.doorShift],['소한',2,'己酉','甲戌',3,3,0,0])
  assert.deepEqual([han(b.hour),b.leader,b.envoy,b.horse,b.voids],['乙亥',1,4,'巳','申酉'])
  assert.deepEqual(codes(b),[[1,'己',3,6,0],[8,'庚',4,1,1],[3,'丙',9,8,2],[4,'戊辛',2,3,3],[9,'癸',7,4,4],[2,'壬',6,9,5],[7,'乙',1,2,6],[6,'丁',8,7,7]])
})
test('All 1,080 plate combinations keep one complete set of nine stems, doors, stars and gods',()=>{
  const sorted=xs=>[...xs].sort().join('')
  for(let j=-9;j<=9;j++)if(j)for(let h=0;h<60;h++){
    const b=arrange(j,h)
    assert.equal(sorted(b.earth),sorted(instruments))
    assert.equal(sorted(b.cells.flatMap(c=>[...c.sky,...c.guest])),sorted(instruments))
    assert.equal(sorted(b.cells.map(c=>c.star)),sorted(ring))
    assert.equal(sorted(b.cells.map(c=>c.door)),sorted(ring))
    assert.equal(sorted(b.cells.map(c=>c.god)),'01234567')
    assert.equal(b.cells.filter(c=>c.horse).length,1)
    assert.equal(b.cells.find(c=>c.n===b.leader).god,0)
    assert.equal(b.cells.find(c=>c.n===b.envoy).door,b.anchor)
    assert.ok(b.cells.filter(c=>c.empty).length>=1)
    assert.equal(personal(b,0).n,b.cells.find(c=>(c.sky+c.guest).includes('戊')).n)
  }
})
test('Every solar term within supported years splits exactly at the local minute, 23:00 rolls to next day',()=>{
  assert.throws(()=>board(first-1));assert.throws(()=>board(until))
  for(let y=1901;y<=2100;y++){
    for(const {name,t} of terms(y)){
      const before=board(t-MIN),after=board(t)
      assert.notEqual(before.term.name,name)
      assert.equal(after.term.name,name)
      assert.ok(Number.isInteger(after.ju)&&Math.abs(after.ju)<=9&&after.ju!==0)
      if(name==='하지'||name==='동지')assert.notEqual(Math.sign(before.ju),Math.sign(after.ju))
      const slots=segments(t)
      assert.equal(sum(slots.map(s=>s.to-s.from)),DAY)
      assert.ok(slots.some(s=>s.from===t))
      assert.ok(slots.every(s=>s.to>s.from))
    }
  }
  const t=at(2026,12,25)
  assert.equal(board(t+1379*MIN).day,dayIndex(t))
  assert.equal(board(t+1380*MIN).day,dayIndex(t+DAY))
  assert.equal(board(t+1380*MIN).hour,board(t+DAY).hour)
  assert.equal(board(t+DAY).hour%12,0)
  assert.equal(board(t+DAY+60*MIN).hour%12,1)
})
test('Score arithmetic, ranks, personal year adjustments and adverse caps stay traceable across every goal',()=>{
  const seen=new Set()
  for(let i=0;i<60;i++){
    const b=board(at(2026,2,1)+i*17*DAY+(i%12)*120*MIN)
    for(let g=0;g<goals.length;g++){
      const list=ranked(b,g,i),normal=ranked(b,g)
      assert.equal(choose(list,0),list[0])
      for(const x of list){
        const {c,base,raw,cap,personalRow,factors,value}=x
        assert.equal(sum(factors.map(f=>f.weight)),100)
        assert.equal(base,50+sum(factors.map(f=>f.v)))
        assert.equal(raw,base+personalRow.v)
        assert.equal(value,Math.max(0,Math.min(cap,Math.round(raw))))
        assert.equal(x.normal,choose(normal,c.n).value)
        assert.ok(value<=list[0].value&&grade(value)>=0)
        if(b.badHour)assert.ok(value<=39)
        if(c.penalty||c.grave||c.empty||x.flow==='문박')assert.ok(value<=59)
        seen.add(x.flow)
        seen.add(personalRow.v)
      }
    }
  }
  assert.equal(seen.size,10)
})
test('Day, month and ranked search agree with the board on clipped intervals, leap days and fixed directions',()=>{
  const p=planner(),start=at(2024,2,1),end=at(2024,2,29)
  for(const f of [{goal:4,dir:3,year:0},{goal:7,dir:0,year:null}]){
    const days=p.month(start,f)
    assert.equal(days.length,29)
    for(const d of days){
      assert.equal(d.avg,Math.round(sum(d.slots.map(s=>(s.to-s.from)*s.value))/DAY))
      assert.equal(d.best.value,Math.max(...d.slots.map(s=>s.value)))
    }
    const cutoff=start+605*MIN
    const available=p.search({start,end:start,lo:540,hi:1080,week:'all',after:cutoff},f)
    assert.equal(Math.min(...available.map(s=>s.from)),cutoff)
    assert.ok(available.every(s=>s.from>=cutoff))
    assert.deepEqual(p.search({start,end:start,lo:540,hi:1080,week:'all',after:start+1080*MIN},f),[])
    const rows=p.search({start,end,lo:570,hi:1045,week:'work'},f)
    for(const [i,s] of rows.entries()){
      assert.ok(s.to>s.from&&s.from%DAY>=570*MIN&&s.to%DAY<=1045*MIN)
      assert.ok(![0,6].includes(new Date(s.from).getUTCDay()))
      if(i)assert.ok(s.value<=rows[i-1].value)
      for(const t of [s.from,s.to-MIN]){
        const x=choose(ranked(board(t),f.goal,f.year),f.dir)
        assert.deepEqual([s.n,s.value],[x.c.n,x.value])
      }
    }
  }
  assert.throws(()=>p.search({start,end:start+90*DAY,lo:0,hi:1440},{}))
  assert.throws(()=>p.search({start,end,lo:600,hi:500},{}))
})
