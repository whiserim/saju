import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {JSDOM} from 'jsdom'
import {koreanDates} from '../bundler.js'
import {defaults,MIN} from '../src/calendar.js'
import {annual,atYear,dayTotal,boundary,bureau,charts,move,lower,upper} from '../src/taiyi/engine.js'
import {judge,clamp} from '../src/taiyi/score.js'
import {tokens} from '../src/taiyi/plate.js'
import {yearly,bounds} from '../src/taiyi/timeline.js'
import {quiz} from '../src/taiyi/learn.js'

test('Taiyi • 金鏡式經 三、六, sample palace and host/guest sums in both directions',()=>{
  for(const [yin,k,h,a,b] of [
    [false,1,1,7,13],[false,2,1,6,1],[false,13,6,18,19],[false,22,9,16,30],
    [false,28,2,14,9],[true,1,9,5,29],[true,27,9,29,4],[true,52,8,33,7]
  ]){
    const c=bureau(k,yin)
    assert.deepEqual([c.house,c.host.n,c.guest.n],[h,a,b])
  }
  const c=bureau(22)
  assert.equal(c.host.chief,6)
  assert.equal(c.host.aide,8)
  assert.equal(c.guest.chief,3)
  assert.equal(c.guest.aide,9)
  assert.equal(judge(c).metrics.overall,63)
  for(const n of [0,1.5,73])assert.throws(()=>bureau(n),RangeError)
})
test('Taiyi • all 144 plates have eight distinct visible pins and reconcilable scores',()=>{
  for(const yin of [true,false])for(let ju=1;ju<=72;ju++){
    const c=bureau(ju,yin),x=judge(c)
    assert.notEqual(c.house,5)
    const coords=Object.values(tokens(c))
    assert.equal(coords.length,8)
    for(const [i,p] of coords.entries()){
      assert.ok(p.r<=31.01)
      for(const q of coords.slice(i+1))assert.ok(Math.hypot(q.x-p.x,q.y-p.y)>6.75)
    }
    for(const [a,s] of [[c.host,x.h],[c.guest,x.g]]){
      assert.equal(a.path.reduce((acc,n)=>acc+n,0),a.n)
      assert.equal(s.rows.reduce((acc,r)=>acc+r.points,55),s.raw)
      assert.equal(55+s.plus-s.minus,s.raw)
      assert.equal(s.value,clamp(s.raw))
      assert.ok(s.rows.every(r=>r.key in c.places&&r.fact&&r.why))
    }
    for(const [k,[v]] of Object.entries(x.raw))assert.equal(x.metrics[k],clamp(v))
    assert.equal(x.metrics.overall,Math.round((x.g.value+x.h.value)/2))
  }
})
test('Taiyi • solar terms, cyclic dates, double hours, solstice split and hard limits',()=>{
  const spring=boundary(2026,2),summer=boundary(2026,11),winter=boundary(2026,23)
  assert.equal(dayTotal(Date.UTC(504,6,9)),707501061)
  assert.equal(charts(spring-MIN)[0].year,2025)
  assert.equal(charts(spring)[0].year,2026)
  assert.equal(charts(spring)[1].start,spring)
  assert.equal(charts(summer-MIN)[3].yin,false)
  assert.equal(charts(summer)[3].yin,true)
  assert.equal(charts(winter-MIN)[3].yin,true)
  assert.equal(charts(winter)[3].yin,false)
  const night=Date.UTC(2026,0,1,23)
  assert.equal(charts(night)[2].total-charts(night-MIN)[2].total,1)
  assert.equal(charts(night)[3].total-charts(night-MIN)[3].total,1)
  for(const t of [atYear(1400),atYear(1592),spring,summer,winter,night,atYear(2026),atYear(2499)]){
    for(const c of charts(t)){
      assert.ok(c.start<=t&&t<c.end)
      if(c.end<=upper)assert.equal(charts(move(t,c.s,1))[c.s].start,c.end)
      if(c.start>lower)assert.equal(charts(move(t,c.s,-1))[c.s].end,c.start)
    }
  }
  assert.equal(move(lower,0,-1),lower)
  assert.equal(move(upper,3,1),upper)
  assert.throws(()=>charts(upper+MIN))
})
test('Taiyi • annual graph uses the same score as the plate, independent of events',()=>{
  for(const y of [1400,1446,1592,1914,1950,1969,1997,2008,2020,2026,2499]){
    assert.deepEqual(yearly(y).metrics,judge(charts(atYear(y))[0]).metrics)
    assert.deepEqual(yearly(y).metrics,judge(annual(y+72)).metrics)
    const [f,l]=bounds(y,500)
    assert.ok(f>=1400&&l<=2499&&l-f===499&&f<=y&&y<=l)
  }
  assert.equal(yearly(2020).metrics.overall,65)
})

test('Taiyi • direct route, roles, audit links, playback, history, quizzes and local comparison',async t=>{
  const js=await build({entryPoints:['src/main.js'],bundle:true,plugins:[koreanDates],write:false,platform:'browser',target:'es2022'})
  const {window:w}=new JSDOM(readFileSync('src/index.html','utf8'),{url:'https://example.org/#taiyi',runScripts:'outside-only',pretendToBeVisual:true})
  t.after(()=>w.close())
  const key='dalgyul.charts.v1',records=JSON.stringify([{...defaults,name:'<img onerror=1>',unknown:true}])
  w.localStorage.setItem(key,records)
  const errors=[]
  w.addEventListener('error',e=>errors.push(e.message))
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true}
  w.HTMLDialogElement.prototype.close=function(){this.open=false}
  w.scrollTo=()=>{}
  w.eval(js.outputFiles[0].text)
  const wait=()=>new Promise(r=>setTimeout(r,10))
  const get=s=>w.document.querySelector(s),count=s=>w.document.querySelectorAll(s).length
  const click=(a,v)=>get('[data-ty="'+a+'"]'+(v==null?'':'[data-val="'+v+'"]')).click()
  const change=(name,value)=>{
    const el=get('[data-tfield="'+name+'"]')
    if(typeof value==='boolean')el.checked=value
    else el.value=String(value)
    el.dispatchEvent(new w.Event('change',{bubbles:true}))
  }
  await wait()
  assert.equal(get('#taiyiView').hidden,false)
  assert.equal(count('.tyPin'),8)
  assert.equal(count('.tyTabs button'),4)
  assert.equal(count('#tyList tbody tr'),17)
  click('intro');assert.ok(get('#tyIntro').open)
  const form=get('#tyClock')
  form.elements.time.value='2026-07-01T12:00';form.requestSubmit()
  assert.equal(get('.tyBig b').textContent,'43')
  click('why');assert.ok(get('#tyAudit').open)
  click('unfold');assert.equal(count('.tyRule:not([open])'),0)
  get('.tyRule button').click()
  click('metric','growth');assert.equal(w.document.activeElement.id,'tyCalc-growth')
  click('star','strike');assert.match(get('.tyStar').textContent,/객측의 출발점/)
  change('scene',1);click('role','g');assert.match(get('.tyRole').textContent,/신작 팀/)
  click('scale',3);click('step',1);assert.match(get('.tyMeta').textContent,/시계/)
  click('span',500);change('metric','balance')
  click('year',2020);assert.match(get('.tyFocusYear').textContent,/코로나19/)
  assert.equal(get('.tyBig b').textContent,'65')
  change('history',false);assert.doesNotMatch(get('#tyEra').textContent,/코로나19/)
  assert.equal(get('.tyBig b').textContent,'65')
  const years=get('#tyYears')
  years.elements.first.value=1450;years.elements.last.value=2000;years.requestSubmit()
  assert.ok(get('#tySpanError').textContent)
  years.elements.last.value=1460;years.requestSubmit()
  assert.equal(get('[data-tfield=era]').value,'1450')
  for(let i=0;i<4;i++){click('choose',i);assert.match(get('#tySchool').textContent,/군사의 조언/)}
  for(const [i,q] of quiz.entries()){
    click('answer',q[2])
    if(i===0){click('example',22);assert.match(get('.tyMeta').textContent,/양둔 22국/)}
    if(i+1<quiz.length)click('next')
  }
  assert.match(get('#tyQuiz').textContent,/12개 맞힘/)
  for(const [j,name] of [[13,'뇌공입수'],[22,'백룡득운'],[28,'회군무언']]){
    click('example',j);assert.ok(get('.tyClassic').textContent.includes(name))
  }
  click('reset');click('now')
  form.elements.time.value='2026-07-01T12:00';form.requestSubmit()
  click('compare');await wait()
  assert.equal(count('#tyCompare .tyLegend b'),3,get('#tyCompare').textContent)
  assert.equal(count('#tyCompare .tyDot'),3,get('#tyCompare').textContent)
  change('record',0)
  assert.match(get('#tyCompare').textContent,/출생 시각이 없어/)
  assert.equal(count('#tyCompare img'),0)
  assert.equal(count('#tyCompare .tyDot'),2)
  change('assumed',3);assert.equal(count('#tyCompare .tyDot'),3)
  click('closeCompare')
  assert.equal(w.localStorage.getItem(key),records)
  change('speed',5)
  click('play')
  assert.equal(get('[data-ty=play]').getAttribute('aria-pressed'),'true')
  await new Promise(resolve=>setTimeout(resolve,480))
  assert.match(get('.tyMeta').textContent,/2027년/)
  w.location.hash='#manse';await wait()
  assert.ok(get('#taiyiView').hidden)
  assert.equal(get('[data-ty=play]').getAttribute('aria-pressed'),'false')
  assert.deepEqual(errors,[])
})
