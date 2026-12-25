import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {JSDOM} from 'jsdom'
import {build} from 'esbuild'
import {koreanDates} from '../bundler.js'
import {DAY,MIN,natal,defaults} from '../src/calendar.js'
import {arc,chartFor,framework,mansion,cities,eclipses,events,returns,seven,solarReturn,moonFacts,scene} from '../src/qizheng/sky.js'
import {palaces,periods,path,grade,comparePairs} from '../src/qizheng/reading.js'
const q=chartFor(natal(defaults))
const close=(a,b,tol)=>assert.ok(Math.abs(a-b)<tol,`${a} vs ${b}`)
test('Qizheng: 7 physical bodies, 4 derived points, Shoushi worked example and epoch',()=>{
  assert.equal(q.stars.length,11)
  assert.equal(q.utc,Date.UTC(1990,4,17,5,30))
  const {ji,extras}=framework((2214048.99819-2440587.5)*DAY)
  const point=mansion(extras[0],ji)
  assert.equal(point.i,21)
  close(point.within*365.2575/360,23.99,.01)
  const vals=framework(Date.UTC(2000,0,1,12)).extras
  close(vals[1],263.35325,.00001)
  close(vals[3],125.04455,.00001)
  close(arc(vals[2],vals[3]),180,.00001)
  for(let i=0;i<36000;i++){
    const m=mansion(i/100,q.ji)
    assert.ok(m.i>=0&&m.i<28&&m.within>=0&&m.within<31)
  }
  const alt=chartFor(q.c,cities.at(-1))
  assert.notEqual(q.stars[1].alt,alt.stars[1].alt)
  assert.equal(q.asc,alt.asc)
  assert.equal(q.stars[1].x,alt.stars[1].x)
  const dawn=chartFor(natal({...defaults,hour:6}))
  close(dawn.asc,dawn.stars[0].x,1e-8)
})
test('Qizheng: local clock conversions preserve the physical instant',()=>{
  const a=chartFor(natal({year:1988,month:7,day:3,hour:0}))
  assert.equal(a.utc,Date.UTC(1988,6,2,14,30))
  const b=chartFor(natal({year:1955,month:2,day:1}))
  assert.equal(b.utc,Date.UTC(1955,1,1,6))
  const c=chartFor(natal({...defaults,clock:'solarTime',longitude:126.98}))
  assert.equal(c.utc,q.utc)
  assert.equal(c.stars[1].x,q.stars[1].x)
  const d=chartFor(natal({year:2020,month:4,day:2,calendar:'leap'}))
  assert.equal(d.utc,Date.UTC(2020,4,24,5,30))
})
test('Qizheng: each other star is counted at most once and each annual factor is auditable',()=>{
  const pals=palaces(q)
  for(const p of pals){
    const influenced=p.rows.filter(row=>row.why.includes('×')).map(row=>row.title.split(' · ')[0])
    assert.equal(influenced.length+p.excluded.length,10)
    assert.equal(new Set([...influenced,...p.excluded]).size,10)
  }
  const all=path(q,pals,-1),work=path(q,pals,9)
  assert.equal(all.length,work.length)
  assert.ok(all.some((p,i)=>p.score!==work[i].score))
  for(const row of work){
    assert.equal(row.rows[0].points,Math.round((pals[9].score-50)*.4))
    assert.equal(row.rows[1].points,Math.round((pals[row.seg.major].score-50)*.35))
    assert.equal(row.rows[2].points,Math.round((pals[row.minor].score-50)*.25))
    assert.ok(row.rows.every(r=>r.title&&r.why&&Number.isInteger(r.points)))
  }
})
test('Qizheng: lunar phase, eclipse, return and conjunction reference checks',()=>{
  const t=Date.UTC(2024,3,8,18,18)
  const e=eclipses(t)
  close(e[0].peak,t,3*MIN)
  assert.equal(e[0].kind,'개기')
  assert.equal(e[1].kind,'반영')
  assert.ok(scene(t,cities[0]).moon.light<.001)
  assert.ok(moonFacts(t).full>t)
  const meet=events(q,2020).find(e=>e.title==='목성 · 토성 합')
  close(meet.t,Date.UTC(2020,11,21,18,20),20*MIN)
  for(const {i,t} of returns(q,q.utc)){
    assert.ok(t>q.utc+MIN)
    assert.ok(arc(seven(t,cities[0])[i].x,q.stars[i].x)<.001)
  }
  const sun=solarReturn(q,2025)
  assert.ok(arc(seven(sun,cities[0])[0].x,q.stars[0].x)<.001)
})
test('Qizheng: exact score breakdown, half-year boundaries, annual coverage, unknown time',()=>{
  for(const cfg of [defaults,{...defaults,year:2000,month:2,day:29},{...defaults,year:1955,month:7},{...defaults,year:2050}]){
    const a=chartFor(natal(cfg)),pals=palaces(a),spans=periods(a)
    assert.equal(pals.length,12)
    assert.equal(new Set(spans.map(d=>d.major)).size,12)
    const validate=p=>{
      assert.equal(50+p.rows.reduce((v,r)=>v+r.points,0),p.sum)
      assert.equal(50+p.up-p.down,p.sum)
      assert.equal(Math.max(0,Math.min(100,p.sum)),p.score)
      assert.ok(grade(p.score))
    }
    pals.forEach(validate)
    for(const topic of [-1,0,1,9,11]){
      const data=path(a,pals,topic)
      assert.equal(data[0].start,a.c.birth)
      assert.equal(data.at(-1).end,spans.at(-1).end)
      assert.ok(data.some(p=>p.to-p.m===6))
      data.forEach((p,j)=>{
        validate(p)
        if(j)assert.equal(p.start,data[j-1].end)
        assert.ok(p.start>=p.seg.start&&p.end<=p.seg.end)
      })
    }
  }
  const u=chartFor(natal({...defaults,unknown:true}))
  assert.equal(u.life,null)
  assert.equal(u.main,undefined)
  assert.deepEqual(palaces(u),[])
  assert.deepEqual(periods(u),[])
  assert.deepEqual(path(u,[],-1),[])
  assert.equal(comparePairs(q,q).filter(p=>p.a===p.b).length,7)
})
test('Qizheng: all nine screens, shared library, privacy switches, controls and unknown time',async t=>{
  const script=(await build({entryPoints:['src/main.js'],plugins:[koreanDates],bundle:true,write:false,platform:'browser',target:'es2022'})).outputFiles[0].text
  const {window:w}=new JSDOM(readFileSync('src/index.html','utf8'),{url:'https://example.org/#qizheng',runScripts:'outside-only'})
  t.after(()=>w.close())
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true}
  w.HTMLDialogElement.prototype.close=function(){this.open=false}
  w.scrollBy=w.scrollTo=()=>{}
  const errors=[]
  w.addEventListener('error',e=>errors.push(e.message))
  w.localStorage.setItem('dalgyul.charts.v1',JSON.stringify([{...defaults,year:1980,name:'<a>별'}]))
  w.eval(script)
  await new Promise(r=>w.setTimeout(r,10))
  const get=s=>w.document.querySelector(s),root=get('#qizhengView')
  const click=(a,n)=>root.querySelector('[data-qz="'+a+'"]'+(n==null?'':'[data-n="'+n+'"]')).dispatchEvent(new w.MouseEvent('click',{bubbles:true}))
  const tab=n=>click('tab',n)
  const choose=(a,v)=>{const el=get('select[data-qz='+a+']');el.value=v;el.dispatchEvent(new w.Event('change',{bubbles:true}))}
  assert.ok(get('.qzHero'),root.textContent.slice(0,120))
  choose('place',3)
  assert.match(get('.qzHero').textContent,/춘천/)
  tab(1);click('move',5);click('overlay')
  assert.equal(root.querySelectorAll('.qzGhost').length,7)
  tab(2)
  for(let i=0;i<11;i++){
    click('star',i)
    assert.match(get('.qzBox').textContent,/살릴 점/)
    assert.match(get('.qzBox').textContent,i<7?/실제 천체/:/계산한 자리/)
  }
  click('star',9)
  assert.equal(root.querySelectorAll('.qzWheel g[role=button]').length,11)
  assert.match(get('.qzBox').textContent,/나후/)
  tab(3);assert.match(root.textContent,/명주/)
  tab(4);click('house',9);assert.match(get('.qzAudit').textContent,/기본 50/)
  click('domain',9);assert.equal(get('select[data-qz=filter]').value,'10')
  choose('point',12);assert.match(root.textContent,/만 12세/)
  assert.match(root.textContent,/직전 구간과/)
  assert.ok(get('.qzAudit [data-qz=house]'))
  choose('filter',0);click('point',0)
  assert.ok(get('.qzGraph'))
  tab(6);choose('pickYear',120)
  assert.match(root.textContent,/목성 · 토성 합/)
  click('jump')
  assert.ok(get('.qzHorizon'))
  tab(7);choose('partner',1)
  assert.match(root.textContent,/<a>별/)
  assert.equal(root.querySelector('.qzBox a'),null)
  tab(8);assert.equal(get('canvas').width,1440)
  assert.equal(get('[data-qz=withTime]').checked,false)
  click('format',1);assert.equal(get('canvas').width,2560)
  click('format',2);assert.equal(get('canvas').width,1800)
  click('format',3);assert.equal(get('canvas').width,1500)
  get('#qizhengView [data-action=guide]').click()
  assert.match(get('#modalBody').textContent,/수시력/)
  get('#dialog').close()
  get('#unknown').click();get('#birthForm button[type=submit]').click()
  tab(4);assert.match(root.textContent,/시간 모름/)
  assert.equal(get('.qzAudit'),null)
  tab(5);assert.equal(get('.qzGraph'),null)
  get('[data-action=compare]').click();assert.ok(get('[data-qz=partner]'))
  assert.deepEqual(errors,[])
})
