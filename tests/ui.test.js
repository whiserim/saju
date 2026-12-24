import {test} from 'node:test'
import assert from 'node:assert/strict'
import {JSDOM} from 'jsdom'
import {readFileSync} from 'node:fs'
import {buildSync} from 'esbuild'

const script=buildSync({entryPoints:['src/main.js'],bundle:true,write:false,platform:'browser',target:'es2022'}).outputFiles[0].text
function page(){
  const {window:w}=new JSDOM(readFileSync('src/index.html','utf8'),{url:'https://example.org/',runScripts:'outside-only'})
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true}
  w.HTMLDialogElement.prototype.close=function(){this.open=false}
  w.scrollTo=()=>{}
  w.Blob=Blob
  w.eval(script)
  const get=s=>w.document.querySelector(s)
  const click=s=>get(s).click()
  const set=(s,v)=>{get(s).value=String(v);get(s).dispatchEvent(new w.Event('input',{bubbles:true}))}
  return {w,get,click,set}
}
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
  let backup,location
  w.showSaveFilePicker=async opts=>{
    location=opts.startIn
    return {createWritable:async()=>({write:async b=>{backup=await b.text()},close:async()=>{}})}
  }
  click('[data-action=export]')
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(location,'desktop')
  const json=JSON.parse(backup)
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
