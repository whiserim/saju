import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {JSDOM} from 'jsdom'
import {DAY,defaults,natal,addMonths,jeol,monthIndex,season,age} from '../src/calendar.js'
import {series,topics,rooting,stemLink,grade} from '../src/luck-score.js'
import {natalClimate,climateEffect,flowSeason,lensEffect,lenses} from '../src/luck-context.js'

const c=natal(defaults)
const t=jeol(2026,3)
const contiguous=xs=>{
  for(const [i,x] of xs.entries()){
    assert.ok(x.end>x.start)
    if(i)assert.equal(xs[i-1].end,x.start)
  }
}
test('Fortune series uses real 5-year anniversaries and solar half-years, including the first and last ranges',()=>{
  for(const chart of [c,natal({...defaults,sex:'F'}),natal({...defaults,unknown:true}),natal({...defaults,year:2050})]){
    const list=series(chart,chart.instant,'d',0)
    assert.equal(list.points.length,40)
    contiguous(list.points)
    for(let i=0;i<20;i++){
      const [a,b]=list.points.slice(2*i,2*i+2)
      assert.equal(a.start,chart.decades[i].start)
      assert.equal(b.start,addMonths(chart.decades[0].start,120*i+60))
      assert.equal(b.end,chart.decades[i].end)
      assert.equal(a.p,b.p)
      assert.equal(b.sub,'만 '+age(chart.birth,b.start)+'세')
      assert.deepEqual([a,b].map(x=>x.pieces[0].layers[0].share),[60,30])
    }
    if(chart.instant<chart.decades[0].start)assert.equal(list.selected,undefined)
    for(const unit of ['m','y']){
      const first=series(chart,chart.instant,unit,0)
      const end=chart.decades.at(-1).end
      assert.equal(first.selected.start,chart.instant)
      assert.equal(series(chart,end-1,unit,0).selected.end,end)
    }
  }
  const mid=jeol(2026,8)
  const prev=series(c,mid-1,'y',0),after=series(c,mid,'y',0)
  assert.equal(prev.selected.start,jeol(2026,2))
  assert.equal(after.selected.start,mid)
  assert.equal(after.selected.end,jeol(2027,2))
  assert.equal(prev.current.layers.at(-1).share,65)
  assert.equal(after.current.layers.at(-1).share,35)
  assert.equal(series(c,prev.next,'y',0).prev,prev.points[0].start)
  assert.equal(series(c,prev.prev,'y',0).next,prev.points[0].start)
})
test('Directional annual links include all five combinations, four clashes and energy transfer exactly once',()=>{
  for(let s=0;s<10;s++){
    assert.equal(stemLink(s,(s+5)%10)[0],'천간합')
    assert.ok(stemLink(s,(s+5)%10)[1]<0)
  }
  for(let s=0;s<4;s++){
    assert.deepEqual(stemLink(s,s+6).slice(0,2),['천간충 · 극을 받음',-26])
    assert.deepEqual(stemLink(s+6,s).slice(0,2),['천간충 · 상대를 극함',-15])
  }
  assert.equal(stemLink(0,2)[0],'설기')
  assert.equal(stemLink(2,0)[0],'생을 받음')
  assert.equal(stemLink(0,7)[0],'극을 받음')
  assert.equal(stemLink(7,0)[0],'극함')
  assert.equal(rooting(9,1).kind,'여기')
  assert.equal(rooting(7,1).kind,'중기')
  assert.ok(rooting(5,1).points>rooting(7,1).points)
  assert.equal(rooting(0,1),null)
  const links=new Set()
  for(let y=2020;y<2030;y++){
    for(const point of series(c,jeol(y,4),'m',0).points){
      const a=point.pieces[0].layers.at(-1)
      const lines=a.force.rows.filter(row=>row.name.startsWith('세운 천간'))
      assert.equal(lines.length,1)
      assert.equal(lines[0].points,stemLink(a.p,point.pieces[0].layers[1].p)[1])
      links.add(lines[0].points)
    }
  }
  assert.ok(links.has(-12)&&links.has(-26)&&links.has(18)&&links.has(-14))
})
test('Solar month, phase, and higher-level boundary splits reconcile before rounding and respect chuk days',()=>{
  const a=series(c,jeol(2027,1),'m',1,9),b=series(c,jeol(2027,1),'m',1,8)
  assert.equal(a.points.length,12)
  assert.equal(a.points[0].start,jeol(2026,2))
  assert.equal(a.selected.end,jeol(2027,2))
  assert.equal(a.selected.p,monthIndex(2027,1))
  assert.equal(a.selected.parts[1].start-b.selected.parts[1].start,DAY)
  assert.equal(a.selected.parts[1].end-a.selected.parts[1].start,3*DAY)
  assert.equal(series(c,a.selected.parts[1].start,'m',1).current.qi.kind,'중기')
  assert.equal(series(c,t,'m',1).selected.parts.length,2)
  const boundary=c.decades[3].start
  for(const unit of ['y','m']){
    const state=series(c,boundary,unit,4)
    assert.equal(state.current.start,boundary)
    assert.equal(state.current.layers[0].p,c.decades[3].index)
    assert.equal(series(c,boundary-1,unit,4).current.layers[0].p,c.decades[2].index)
    contiguous(state.points)
    for(const x of state.points){
      contiguous(x.pieces)
      contiguous(x.parts)
      const avg=x.pieces.reduce((sum,s)=>{
        assert.equal(s.layers.reduce((sum,z)=>sum+z.weight,0),100)
        assert.ok(s.layers.every(z=>z.force.value>=20&&z.force.value<=160))
        assert.equal(s.raw,50+s.layers.reduce((sum,z)=>sum+z.contribution,0))
        return sum+s.value*(s.end-s.start)
      },0)/(x.end-x.start)
      assert.equal(Math.round(avg),x.score)
    }
  }
  const vectors=topics.map((x,i)=>series(c,t,'m',i).points.map(p=>p.score).join())
  assert.equal(new Set(vectors).size,topics.length)
  assert.equal(grade(60),'소길')
  assert.equal(season(a.selected.start).year,2026)
})
test('Season labels follow the twelve branches, but the same winter or summer can help or hurt',()=>{
  const cold={vector:[-1,-1]},hot={vector:[1,1]}
  for(let p=0;p<60;p++){
    const label=flowSeason(p)
    assert.equal(label.name,['겨울','겨울','봄','봄','봄','여름','여름','여름','가을','가을','가을','겨울'][p%12])
    for(const original of [cold,hot,{vector:[0,0]}]){
      const x=climateEffect(original,[{p,weight:100}])
      assert.ok(Math.abs(x.points)<=8)
      if(label.index===3&&original!==hot)assert.ok(x.points<=0)
    }
  }
  const effect=(c,p)=>climateEffect(c,[{p,weight:100}]).points
  assert.equal(effect(hot,48),8) // 壬子
  assert.equal(effect(cold,48),-8)
  assert.equal(effect(hot,42),-8) // 丙午
  assert.equal(effect(cold,42),8)
  const partial=natalClimate(natal({...defaults,unknown:true}))
  assert.equal(partial.rows.length,6)
  assert.equal(partial.rows.filter(r=>r.weight===3).length,1)
  assert.equal(natalClimate(c).rows.length,8)
})
test('Four independent perspectives reconcile per layer and weather is added once, only to long periods',()=>{
  const date=c.decades[3].start
  for(const topic of [4,5]){
    const [a,b]=lenses[topic]
    for(const unit of ['d','y']){
      const before=series(c,date,unit,topic)
      const legacy=series(c,date,unit,topic,9,{lens:'original',climate:false})
      assert.deepEqual(legacy.points.map(x=>x.value),before.points.map(x=>x.value))
      const values=lenses[topic].map(({id})=>{
        const on=series(c,date,unit,topic,9,{lens:id,climate:true})
        const off=series(c,date,unit,topic,9,{lens:id,climate:false})
        assert.equal(on.ctx.lens.id,id)
        for(const [i,p] of on.points.entries()){
          assert.equal(p.baseline,off.points[i].score)
          for(const part of p.pieces){
            assert.equal(part.raw,part.base+part.climate.points)
            assert.equal(part.climate.rows.reduce((n,x)=>n+x.weight,0),100)
            for(const l of part.layers){
              assert.equal(l.link.points,l.link.rows.reduce((n,x)=>n+x.points,0))
              assert.equal(l.contribution,(l.top+l.lower+l.link.points)*l.weight/100)
            }
          }
        }
        return on.points.map(p=>p.score)
      })
      assert.notDeepEqual(values[0],values[1])
    }
    for(const lens of [a.id,b.id]){
      assert.deepEqual(series(c,date,'m',topic,9,{lens,climate:true}),series(c,date,'m',topic))
    }
  }
  const family=lenses[4][0]
  assert.equal(lensEffect({...c,cols:[null,0,0,12]},6,family).points,-16)
  assert.equal(lensEffect({...c,cols:[null,0,0,12]},1,family).points,8)
  const early=series(c,c.instant,'y',2,9,{climate:true})
  assert.deepEqual(early.current.climate.rows.map(r=>r.weight),[100])
  const split=series(c,date,'y',2,9,{climate:true})
  assert.ok(split.selected.pieces.length>1)
  assert.deepEqual(split.current.climate.rows.map(r=>r.weight),[30,70])
  assert.equal(split.current.climate.rows[0].p,c.decades[3].index)
  assert.equal(split.current.climate.rows[1].p,split.selected.p)
})
test('Graph topics and periods work with existing flows, calendar and unknown-hour charts',async()=>{
  const {window:w}=new JSDOM(readFileSync('src/index.html','utf8'),{runScripts:'outside-only',url:'https://example.org/#manse'})
  try{
    const script=await build({stdin:{contents:"import {reset,flowClick} from './src/flows.js';window.init=reset;document.addEventListener('click',e=>{const el=e.target.closest('button');if(el)flowClick(el)})",resolveDir:process.cwd()},bundle:true,write:false,platform:'browser'})
    w.scrollBy=()=>{}
    w.eval(script.outputFiles[0].text)
    const get=s=>w.document.querySelector(s),all=s=>[...w.document.querySelectorAll(s)],click=s=>get(s).click()
    w.init(c,()=>{})
    click('#years [data-v="2026"]')
    click('#months [data-v="'+2027*12+'"]')
    assert.equal(all('.ltPlot button').length,12)
    click('[data-ltopic="1"]')
    assert.match(get('.ltHeadline').textContent,/문서운/)
    assert.equal(all('.ltParts button').length,3)
    const start=+all('.ltParts button')[1].dataset.ltime
    get('#chukDays').value='8'
    get('#chukDays').dispatchEvent(new w.Event('change'))
    assert.equal(+all('.ltParts button')[1].dataset.ltime,start-DAY)
    all('.ltParts button')[1].click()
    assert.match(get('.ltFocus').textContent,/중기/)
    assert.match(get('.ltFocus').textContent,/세운 천간/)
    assert.match(get('.ltFocus').textContent,/통근|무근/)
    assert.equal(+get('.ltSteps [aria-pressed=true]').dataset.ltime,start-DAY)
    assert.match(get('.ltPower').textContent,/세운 천간/)
    assert.equal(get('.qiPhase.isActive').dataset.qi,'중기')
    click('.ltSteps button')
    assert.equal(get('.qiPhase.isActive').dataset.qi,'여기')
    click('[data-lunit="d"]')
    assert.equal(all('.ltPlot button').length,40)
    assert.equal(all('.ltSeasons span').length,40)
    assert.equal(get('[data-climate]').checked,true)
    click('[data-ltopic="4"]')
    assert.equal(get('[data-lens][aria-pressed=true]').dataset.lens,'family')
    click('[data-lens="income"]')
    assert.match(get('.ltHeadline').textContent,/개인 수입/)
    click('[data-lens="original"]')
    click('[data-climate]')
    assert.deepEqual(all('.ltPlot button i b').map(el=>+el.textContent),series(c,t,'d',4).points.map(p=>p.score))
    click('[data-climate]')
    click('[data-ltopic="5"]')
    assert.match(get('.ltHeadline').textContent,/학습·이해/)
    click('[data-lens="exam"]')
    assert.match(get('.ltHeadline').textContent,/시험 발휘/)
    assert.match(get('[data-luck-info=why]').textContent,/조습/)
    assert.equal(get('[data-lens="exam"] b').textContent,get('.ltHeadline b').textContent.split(' ')[0])
    click('[data-pan="1"]')
    assert.ok(get('.ltRail').scrollLeft>0)
    all('.ltPlot button')[11].click()
    assert.equal(get('#decades [aria-pressed=true]').dataset.v,'5')
    click('[data-deeper]')
    assert.equal(get('[data-lunit][aria-pressed=true]').dataset.lunit,'y')
    assert.ok(get('.ltClimate')&&get('[data-lens="exam"][aria-pressed=true]'))
    click('[data-deeper]')
    assert.equal(get('[data-lunit][aria-pressed=true]').dataset.lunit,'m')
    assert.equal(get('.ltClimate,.ltSeasons,[data-lens],[data-climate]'),null)
    click('[data-fold]')
    assert.equal(get('.ltPlot'),null)
    click('[data-fold]')
    w.init(natal({...defaults,unknown:true}),()=>{})
    assert.match(get('#luckTrends').textContent,/시주 제외/)
    assert.doesNotMatch(get('#luckTrends').textContent,/undefined|NaN/)
  }finally{w.close()}
})
