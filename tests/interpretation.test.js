import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pattern,ko,han,sound} from '../src/rules.js'
import {interpret} from '../src/na-eum.js'
const pos=name=>Array.from({length:60},(_,i)=>i).find(i=>ko(i)===name)
const pair=(x,y)=>interpret(pos(x),pos(y))
test('All 3,600 directional pairs have consistent elements and reference information',()=>{
  const all=new Set()
  for(let i=0;i<60;i++)for(let j=0;j<60;j++){
    const r=interpret(i,j),reverse=interpret(j,i)
    assert.ok(r.explanation&&r.href.startsWith('https://'))
    assert.equal(r.a,sound(i))
    assert.equal(r.b,sound(j))
    assert.ok(r.heading.replaceAll('乙已','乙巳').replaceAll('已卯','己卯').startsWith(han(i-i%2)+han(i-i%2+1)))
    assert.equal(r.relation,({'비화':'비화','운생원국':'원국생운','원국생운':'운생원국','운극원국':'원국극운','원국극운':'운극원국'})[reverse.relation])
    all.add(r.kind)
  }
  assert.deepEqual(all,new Set(['길','흉','조건부','판단 보류']))
})
test('Specific pillars overrule general tone pairs, without reversing the source direction',()=>{
  assert.equal(pair('기축','을묘').kind,'길')
  assert.equal(pair('무자','을묘').kind,'흉')
  assert.equal(pair('정축','임술').kind,'흉')
  assert.equal(pair('병자','임술').kind,'길')
  assert.equal(pair('임술','병자').kind,'판단 보류')
  assert.equal(pair('임신','병인').kind,'조건부')
  assert.equal(pair('임술','무오').kind,'길')
  assert.equal(pair('임술','무오').relation,'원국극운')
})
test('Cardinal month follows principal qi first, while other visible stems are secondary',()=>{
  const p=pattern({cols:[pos('병인'),pos('갑자'),pos('경오'),pos('기사')]})
  assert.ok(p.king)
  assert.equal(p.main.char,'丁')
  assert.equal(p.main.title,'상관격')
  assert.deepEqual(p.sub.map(a=>[a.char,a.title,a.places]),[['己','정재격',['연간']],['丙','식신격',['시간']]])
  const noHour=pattern({cols:[null,pos('갑자'),pos('경오'),pos('기사')]})
  assert.equal(noHour.sub.length,1)
  const wood=pattern({cols:[null,pos('갑자'),pos('정묘'),pos('경진')]})
  assert.equal(wood.main.title,'양인격')
  assert.equal(wood.sub.length,0)
  const tiger=pattern({cols:[null,pos('갑자'),pos('병인'),pos('경진')]})
  assert.equal(tiger.main.title,'건록격')
  assert.equal(tiger.sub[0].title,'식신격')
})
test('Non-cardinal priority, same visible stem in multiple places, all day/month combinations',()=>{
  const p=pattern({cols:[pos('병인'),pos('임진'),pos('무인'),pos('병오')]})
  assert.equal(p.main.char,'丙')
  assert.deepEqual(p.main.places,['연간','시간'])
  assert.equal(p.sub[0].char,'戊')
  for(let d=0;d<10;d++)for(let m=0;m<60;m++){
    const z=pattern({cols:[null,d,m,1]})
    assert.equal(z.king,m%3===0)
    assert.ok(z.main.title.endsWith('격'))
    if(z.king)assert.equal(z.main.qi,'정기')
    for(const item of z.sub)assert.ok(item.places.length&&!item.places.includes('시간')&&item.char!==z.main.char)
  }
})
