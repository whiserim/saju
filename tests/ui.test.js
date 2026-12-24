import {test} from 'node:test'
import assert from 'node:assert/strict'
import {JSDOM} from 'jsdom'
import {readFileSync} from 'node:fs'
import {buildSync} from 'esbuild'
import {defaults} from '../src/calendar.js'

const script=buildSync({entryPoints:['src/main.js'],bundle:true,write:false,platform:'browser',target:'es2022'}).outputFiles[0].text
function page(setup){
  const {window:w}=new JSDOM(readFileSync('src/index.html','utf8'),{url:'https://example.org/',runScripts:'outside-only'})
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true}
  w.HTMLDialogElement.prototype.close=function(){this.open=false}
  w.scrollTo=()=>{}
  w.Blob=Blob
  setup?.(w)
  w.eval(script)
  const get=s=>w.document.querySelector(s)
  const click=s=>get(s).click()
  const set=(s,v)=>{get(s).value=String(v);get(s).dispatchEvent(new w.Event('input',{bubbles:true}))}
  return {w,get,click,set}
}
test('Glass highlights follow one control at a time and respect motion preferences',()=>{
  let frame, preference
  const {w,get}=page(win=>{
    preference=Object.assign(new win.EventTarget(),{matches:false})
    win.matchMedia=()=>preference
    win.requestAnimationFrame=fn=>{frame=fn;return 1}
    win.cancelAnimationFrame=()=>{frame=null}
  })
  const move=(selector,x,type='mouse')=>{
    const event=new w.MouseEvent('pointermove',{clientX:x,clientY:15,bubbles:true})
    get(selector).dispatchEvent(Object.assign(event,{pointerType:type}))
  }
  const x=selector=>get(selector).style.getPropertyValue('--gx')
  move('#year',25)
  move('#year',32)
  frame()
  assert.equal(x('#birthForm'),'32px')
  move('.chartTools button',17)
  frame()
  assert.equal(x('#birthForm'),'')
  assert.equal(x('.chartTools button'),'17px')
  preference.matches=true
  preference.dispatchEvent(new w.Event('change'))
  assert.equal(x('.chartTools button'),'')
  frame=null
  move('#year',54)
  assert.equal(frame,null)
  preference.matches=false
  move('#year',45,'touch')
  assert.equal(frame,null)
  w.close()
})

test('Unknown time, Korean date transitions and linked calendar selection',()=>{
  const {w,get,click,set}=page()
  set('#year',2024);set('#month',2);set('#day',4)
  click('#unknown');assert.equal(get('#hour').disabled,true)
  click('[type=submit]')
  assert.match(get('th.dim').textContent,/미상/)
  assert.match(get('#result').textContent,/17:27/)
  assert.equal(w.document.querySelectorAll('#decades button').length,20)
  click('#decades [data-v="10"]')
  assert.equal(get('#years .range').dataset.v,'2133')
  assert.match(get('#calendarPane h2').textContent,/2133년 11월/)
  assert.equal(get('.cell[aria-pressed=true] .num').textContent,'5')
  click('#years [data-v="2136"]')
  assert.equal(w.document.querySelectorAll('#months .range').length,12)
  click('#months [data-v="'+(2136*12+5)+'"]')
  assert.match(get('#calendarPane h2').textContent,/2136년 6월/)
  assert.equal(w.document.querySelectorAll('.days button').length,30)
  click('[data-move="1"]')
  assert.match(get('#calendarPane h2').textContent,/2136년 7월/)
  click('#unknown');set('#hour',17);set('#minute',27);click('[type=submit]')
  assert.match(get('.chart thead').textContent,/병인.*갑진/)
  assert.equal(get('th.dim'),null)
  w.close()
})

test('Period steppers, rails, comparison cells, unknown hour and crossing January to Ipchun',()=>{
  const {w,get,click,set}=page()
  const values=()=>['m','y','d'].map(k=>{
    const v=get('[data-slot="'+k+'"]').dataset.value
    assert.equal(get('[data-row="'+k+'"][aria-pressed=true]')?.dataset.v??'-1',v)
    return Number(v)
  })
  const step=(key,d=1)=>click('[data-period="'+key+'"][data-dir="'+d+'"]')
  const original=get('.natalChart').textContent
  assert.equal(w.document.querySelectorAll('.periodChart .stepper button').length,6)
  assert.equal(w.document.querySelectorAll('.matrix .match').length,12)
  click('#years [data-v="2024"]')
  assert.deepEqual(values(),[2024*12+1,2024,2])
  step('m',-1)
  assert.deepEqual(values(),[2024*12,2023,2])
  step('m')
  assert.deepEqual(values(),[2024*12+1,2024,2])
  step('y')
  assert.deepEqual(values(),[2025*12+1,2025,2])
  step('d')
  assert.deepEqual(values(),[2035*12+1,2035,3])
  assert.match(get('#calendarPane h2').textContent,/2035년 2월/)
  assert.equal(get('.natalChart').textContent,original)
  click('.matrix [data-period="m"][data-dir="-1"]')
  assert.deepEqual(values(),[2035*12,2034,3])
  assert.ok(w.document.activeElement.closest('.matrix'))
  click('.matrix [data-period="m"][data-dir="1"]')
  assert.deepEqual(values(),[2035*12+1,2035,3])
  const verdict=get('.match [data-verdict]').textContent
  click('.match')
  assert.equal(get('.pairDetail [data-verdict]').textContent,verdict)
  assert.ok(get('.pairDetail a').href.startsWith('https://'))
  click('[data-action=close]')
  set('#nickname','확인')
  assert.deepEqual(values(),[2035*12+1,2035,3])
  click('#unknown');click('[type=submit]')
  click('#decades [data-v="2"]')
  assert.equal(w.document.querySelectorAll('.matrix .match').length,9)
  assert.ok(!get('.matrix tbody tr:first-child button'))
  w.close()
})
test('Decade bounds, before first period, and an overlapping solar year',()=>{
  const {w,get,click}=page()
  click('#decades [data-v="0"]')
  assert.equal(get('[data-slot="d"]').dataset.value,'0')
  click('#years [data-v="1996"]')
  assert.equal(get('[data-slot="m"]').dataset.value,String(1996*12+11))
  click('[data-period="d"][data-dir="-1"]')
  assert.equal(get('[data-slot="d"]').dataset.value,'-1')
  assert.equal(get('[data-period="d"][data-dir="-1"]').disabled,true)
  assert.equal(w.document.querySelectorAll('.matrix .match').length,8)
  click('[data-period="d"][data-dir="1"]')
  assert.equal(get('[data-slot="d"]').dataset.value,'0')
  click('#decades [data-v="19"]')
  assert.equal(get('[data-period="d"][data-dir="1"]').disabled,true)
  click('#years button:last-of-type')
  assert.equal(get('[data-period="y"][data-dir="1"]').disabled,true)
  click('#years button:first-child')
  assert.equal(get('[data-period="m"][data-dir="-1"]').disabled,true)
  assert.equal(get('.days button').disabled,true)
  w.close()
})

test('Theme and safe optional labels, including legacy records with no name',()=>{
  const {w,get,set,click}=page()
  click('#theme')
  assert.equal(w.document.documentElement.dataset.theme,'dark')
  assert.equal(w.localStorage.getItem('dalgyul.theme'),'dark')
  w.document.documentElement.removeAttribute('data-theme')
  w.eval(readFileSync('src/theme.js','utf8'))
  assert.equal(w.document.documentElement.dataset.theme,'dark')
  click('#theme')
  assert.equal(w.localStorage.getItem('dalgyul.theme'),'light')
  click('[data-action=save]')
  const legacy=JSON.parse(w.localStorage.getItem('dalgyul.charts.v1'))[0]
  assert.equal('name' in legacy,false)
  set('#nickname','  가 <img src="x">  ')
  click('[data-action=save]')
  assert.equal(get('#savedCount').textContent,'2')
  click('[data-action=library]')
  assert.equal(get('.stored img'),null)
  assert.match(get('.stored b').textContent,/가 <img/)
  click('[data-action=rename]')
  set('#renameInput','이름 테스트')
  click('[data-action=renameSave]')
  assert.equal(get('#nickname').value,'이름 테스트')
  assert.match(get('.stored b').textContent,/이름 테스트/)
  click('[data-action=close]')
  click('[data-action=compare]')
  assert.ok(get('#whichA option').textContent.includes('이름 테스트'))
  w.close()
})
test('The global na-eum switch filters tables, tooltips, reports and dialogs in place',()=>{
  const {w,click,get}=page(win=>{
    win.localStorage.setItem('dalgyul.charts.v1',JSON.stringify([{...defaults,year:1997}]))
  })
  const style=w.document.createElement('style')
  style.textContent=readFileSync('src/style.css','utf8')
  w.document.head.append(style)
  const hidden=selector=>assert.equal(w.getComputedStyle(get(selector)).display,'none',selector)
  const visible=selector=>assert.notEqual(w.getComputedStyle(get(selector)).display,'none',selector)
  const selectors=['.natalChart .naeum','.periodChart .naeum','.matrix .tone','.judgment',
    '#decades .tone','#years .tone','#months .tone','.days .tone','#dayDetail .naeum',
    '.matrixTitle .naeum','#flows .sectionHead .naeum','.soundPanel','#dailyReading .soundPanel']
  assert.equal(get('#showNaeum').checked,true)
  const selected=get('.days [aria-pressed=true]'),tip=get('.match').title
  assert.ok(tip)
  get('#years').scrollLeft=381
  click('#showNaeum')
  assert.equal(get('#years').scrollLeft,381)
  assert.equal(get('.days [aria-pressed=true]'),selected)
  assert.equal(w.localStorage.getItem('dalgyul.naeum'),'off')
  assert.equal(get('.match[title]'),null)
  selectors.forEach(hidden)
  visible('.matrix .aspects')
  visible('.counts')
  click('.match')
  hidden('.pairDetail .tone')
  hidden('.pairDetail .naeum')
  visible('.pairDetail .aspects')
  click('[data-action=close]')
  click('[data-action=compare]')
  hidden('#compared .naeum')
  visible('#samePillars')
  click('[data-action=close]')
  click('[data-action=guide]')
  hidden('#modalBody section.naeum')
  click('[data-action=close]')
  click('#showNaeum')
  assert.equal(get('.match').title,tip)
  selectors.forEach(visible)
  w.close()
})
test('A saved na-eum preference survives new charts, period changes and other tabs',()=>{
  const {w,get,click}=page(win=>win.localStorage.setItem('dalgyul.naeum','off'))
  assert.equal(get('#showNaeum').checked,false)
  click('#unknown');click('[type=submit]')
  click('#years [data-v="2024"]')
  click('.days button')
  assert.equal(get('#showNaeum').checked,false)
  assert.equal(get('.match[title],.soundPanel[open]'),null)
  w.dispatchEvent(new w.StorageEvent('storage',{key:'dalgyul.naeum',newValue:'on'}))
  assert.equal(get('#showNaeum').checked,true)
  assert.ok(get('.match').title)
  click('.days button')
  assert.ok(get('#dailyReading .soundPanel').open)
  w.close()
})
test('Each selected level opens its own readings. An unknown hour has no verdict',()=>{
  const {w,click,get}=page()
  assert.ok(get('.dayMaster')&&get('.monthBranch')&&get('.patterns'))
  click('#unknown');click('[type=submit]')
  for(const [key,target] of [['d','#decades button'],['y','#years .range'],['m','#months .range'],['day','.days button']]){
    click(target)
    const panel=get('[data-panel="'+key+'"]')
    assert.equal(panel.open,true)
    assert.equal(panel.querySelectorAll('[data-verdict]').length,3)
    assert.equal(panel.querySelectorAll('a').length,3)
    assert.ok(panel.querySelector('.noHour'))
  }
  w.close()
})
test('Compare only matching pillars without shifting unknown hours or losing multiple matches',()=>{
  const other={...defaults,year:1997,day:5,hour:20}
  const fixtures=[other,{...defaults,year:1997,unknown:true},{...defaults,year:1986}]
  const {w,click,get}=page(win=>win.localStorage.setItem('dalgyul.charts.v1',JSON.stringify(fixtures)))
  const choose=(id,index)=>{
    get(id).value=String(index)
    get(id).dispatchEvent(new w.Event('change',{bubbles:true}))
  }
  const pairs=()=>Array.from(w.document.querySelectorAll('#compareLinks small'),el=>el.textContent)
  click('[data-action=compare]')
  const all=pairs(),table=get('#compared table')
  assert.equal(get('#samePillars').checked,false)
  assert.equal(all.length,11)
  click('#samePillars')
  const same=['시주','일주','일주','월주','연주'].map(p=>'A '+p+' － B '+p)
  assert.deepEqual(pairs(),same)
  assert.equal(get('#compared table'),table)
  click('#samePillars')
  assert.deepEqual(pairs(),all)
  click('#samePillars')
  choose('#whichB',2)
  const withoutHour=['A 일주 － B 일주','A 월주 － B 월주','A 연주 － B 연주']
  assert.deepEqual(pairs(),withoutHour)
  choose('#whichB',3)
  assert.equal(get('#compareLinks .links'),null)
  assert.match(get('#compareLinks').textContent,/같은 기둥 사이에 해당하는 관계가 없습니다/)
  choose('#whichB',0)
  assert.equal(get('#compareRelations').hidden,true)
  choose('#whichA',2)
  assert.equal(get('#compareRelations').hidden,false)
  assert.deepEqual(pairs(),withoutHour)
  click('[data-action=close]')
  click('[data-action=library]')
  click('[data-action=versus]')
  assert.deepEqual(pairs(),all)
  click('#samePillars')
  assert.deepEqual(pairs(),same)
  w.close()
})
test('Browser-only save, desktop export, import, duplicate filtering, comparison and invalid data handling',async()=>{
  const {w,get,click,set}=page()
  assert.equal(w.localStorage.length,0)
  click('[data-action=save]')
  set('#year',1995);click('#unknown');click('[type=submit]');click('[data-action=save]')
  assert.equal(get('#savedCount').textContent,'2')
  click('[data-action=compare]')
  assert.equal(w.document.querySelectorAll('#compared table').length,2)
  assert.ok(get('#compared .links'))
  click('[data-action=close]');click('[data-action=library]')
  let backup,location,filename
  w.showSaveFilePicker=async opts=>{
    location=opts.startIn
    filename=opts.suggestedName
    return {createWritable:async()=>({write:async b=>{backup=await b.text()},close:async()=>{}})}
  }
  click('[data-action=export]')
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(location,'desktop')
  assert.equal(w.document.title,'윤하(潤下) 만세력')
  assert.equal(get('.brand').textContent,w.document.title)
  assert.equal(get('footer span').textContent,w.document.title)
  assert.match(filename,/^윤하만세력_명식_/)
  const json=JSON.parse(backup)
  assert.equal(json.format,'dalgyul-v1')
  assert.equal(json.charts.length,2)
  assert.equal(json.charts[0].hour,null)
  assert.ok(!('name' in json.charts[0]))
  const second=page(),file=second.get('#file')
  const restore=async str=>{
    Object.defineProperty(file,'files',{value:[{size:str.length,text:async()=>str}],configurable:true})
    await file.onchange({target:file})
  }
  second.click('[data-action=library]')
  await restore(backup);await restore(backup)
  assert.equal(second.get('#savedCount').textContent,'2')
  assert.equal(second.w.document.querySelectorAll('.stored').length,2)
  json.charts[0].year='bad'
  await restore(JSON.stringify(json))
  assert.equal(second.get('#savedCount').textContent,'2')
  second.click('[data-action=load]')
  assert.match(second.get('.bio').textContent,/1995.05.17.*시간 미상/)
  second.click('[data-action=library]');second.click('[data-action=delete]');second.click('[data-action=confirm]')
  assert.equal(second.get('#savedCount').textContent,'1')
  w.close();second.w.close()
})
