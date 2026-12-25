import {test} from 'node:test'
import assert from 'node:assert/strict'
import {JSDOM} from 'jsdom'
import {build} from 'esbuild'
import {DAY,terms,dayIndex} from '../src/calendar.js'
import {han} from '../src/rules.js'
import {board,cast,timing,BR,links} from '../src/liuren/engine.js'
import {read,snapshot,grade} from '../src/liuren/reading.js'
import {generals,topics} from '../src/liuren/content.js'
import {decode,serialize} from '../src/liuren/journal.js'

const input={t:Date.UTC(2026,1,18,9),topic:2,question:2,position:0,note:''}
const chart=(day,m,h)=>board(Array.from({length:60},(_,i)=>han(i)).indexOf(day),BR.indexOf(m),BR.indexOf(h))
test('육임대전 권7 섭해 사례와 삼전 회귀 예제',()=>{
  for(const [day,m,h,method,chain,g] of [
    ['丁卯','亥','丑','섭해','亥酉未',[2,0,10]],
    ['庚子','申','戌','섭해','午辰寅',[1,3,5]],
    ['丙辰','辰','卯','별책','亥午午'],
    ['壬辰','酉','酉','복음','亥辰戌'],
    ['丁丑','未','未','복음','丑戌未'],
    ['己未','酉','未','팔전','酉酉酉'],
    ['甲子','申','子','적극','戌午寅'],
    ['壬申','亥','申','요극','巳申亥']
  ]){
    const b=chart(day,m,h)
    assert.equal(b.method,method)
    assert.equal(b.chain.map(x=>BR[x]).join(''),chain)
    if(g)assert.deepEqual(b.stages.map(x=>x.spirit),g)
    if(day==='丁卯')assert.match(b.why.join(' '),/丑 1회, 亥 5회/)
  }
})
test('60일진 × 12월장 × 12시진, 9가지 취전법과 공망·귀인·사과·삼전',()=>{
  const methods=new Set()
  for(let d=0;d<60;d++)for(let m=0;m<12;m++)for(let h=0;h<12;h++){
    const b=board(d,m,h)
    methods.add(b.method)
    assert.ok(b.meaning&&b.why.length)
    assert.equal(b.earth[h].up,m)
    assert.equal(b.lessons.length,4)
    assert.equal(b.earth.filter(l=>l.void).length,2)
    assert.equal(b.earth[b.seat].up,b.noble)
    assert.equal(b.earth[b.seat].spirit,0)
    for(const col of ['up','seat','spirit'])assert.equal(new Set(b.earth.map(l=>l[col])).size,12)
    assert.equal(b.chain.length,3)
    for(const [i,l] of b.stages.entries()){
      assert.equal(l.up,b.chain[i])
      assert.ok(generals[l.spirit])
      assert.equal(l.void,b.empty.includes(l.up))
      assert.equal(l.void,l.stem===null)
    }
  }
  assert.deepEqual(methods,new Set('적극 비용 섭해 요극 묘성 별책 팔전 복음 반음'.split(' ')))
  assert.deepEqual(links(3,10),['육합'])
  assert.deepEqual(links(5,8),['육합','형','파'])
  assert.deepEqual(links(0,6),['충'])
})
test('중기 바로 전후 월장 교체, 자정과 낮밤 경계, 양끝 연도와 응기',()=>{
  for(const y of [1901,2026,2050,2051,2100]){
    const termsOfYear=terms(y)
    for(const [i,a] of termsOfYear.entries()){
      const prior=cast(a.t-1),after=cast(a.t)
      assert.equal(after.monthGeneral,(12-Math.floor(i/2)+(i%2?0:1))%12)
      assert.equal(after.monthGeneral!==prior.monthGeneral,i%2===1)
      assert.equal(after.monthBranch!==prior.monthBranch,i%2===0)
      const dates=timing(after)
      assert.equal(dates.length,3)
      for(const d of dates){
        assert.equal(dayIndex(d.t)%12,d.match)
        assert.ok(d.t>a.t&&d.t<=a.t+12*DAY)
      }
    }
  }
  const at=(h,m)=>cast(Date.UTC(2026,3,6,h,m))
  assert.equal(at(4,59).night,true)
  assert.equal(at(5,0).night,false)
  assert.equal(at(16,59).night,false)
  assert.equal(at(17,0).night,true)
  assert.equal(at(23,0).hour,0)
  assert.equal(at(22,59).day,at(23,59).day)
  assert.notEqual(at(23,59).day,at(24,0).day)
  assert.throws(()=>cast(Date.UTC(1900,11,31)))
  assert.throws(()=>cast(Date.UTC(2101,0,1)))
  assert.throws(()=>cast(NaN))
})
test('같은 복음판에서 분실물과 기다리는 소식의 길흉이 다른 근거',()=>{
  const ask=topic=>read({...input,topic,question:0,t:Date.UTC(2026,1,18,0)})
  const lost=ask(5),reply=ask(3)
  assert.equal(lost.c.method,'복음')
  assert.deepEqual(lost.c,reply.c)
  const gradeForRest=r=>r.stages.flatMap(s=>s.lines.filter(l=>l.label.startsWith('복음')).map(l=>l.points))
  assert.deepEqual(gradeForRest(lost),[9])
  assert.deepEqual(gradeForRest(reply),[-10])
  assert.ok(lost.dates.some(d=>d.rule==='전실'))
  assert.ok(lost.dates.some(d=>d.rule==='충'))
})
test('예시와 각 세부 질문의 배점 재현, 메모와 상황의 영향, 기록 검증',()=>{
  const demo=read(input)
  assert.equal(demo.score,60)
  assert.deepEqual(demo.stages.map(x=>x.value),[64,31,76])
  assert.equal(grade(demo.score),'소길')
  const changed=read({...input,note:'다른 메모',position:2})
  assert.equal(changed.score,demo.score)
  assert.notEqual(changed.action,demo.action)
  assert.equal(topics.length,12)
  for(const [topic,type] of topics.entries()){
    for(const [question] of type.questions.entries())for(let j=0;j<12;j++){
      const r=read({...input,topic,question,t:input.t+DAY*j+7200000*j})
      for(const x of r.stages){
        const sum=x.lines.reduce((n,l)=>n+l.points,50)
        assert.ok(x.lines.every(l=>l.label&&l.text&&Number.isInteger(l.points)))
        assert.equal(x.value,Math.min(100,Math.max(0,sum)))
      }
      assert.equal(r.score,Math.round(r.stages.reduce((n,s,i)=>n+s.value*[25,30,45][i],0)/100))
      const entry={...snapshot(r),result:'',outcome:0}
      assert.ok(entry.details.includes(r.summary[1]))
      assert.deepEqual(decode(serialize([entry])),[entry])
      assert.doesNotMatch(serialize([entry]),/undefined|NaN/)
    }
  }
  const row={...snapshot(demo),result:'',outcome:0}
  for(const bad of [{score:101},{spirits:[12,0,0]},{result:'a'.repeat(501)},{t:0.3},{outcome:-1},{details:[{}]}]){
    assert.throws(()=>decode(serialize([{...row,...bad}])))
  }
  assert.throws(()=>decode('{}'))
})
const script=(await build({stdin:{contents:"import {createLiuren} from './src/liuren/view.js';createLiuren(document.getElementById('liurenView'))",resolveDir:process.cwd()},bundle:true,write:false,platform:'browser',target:'es2022'})).outputFiles[0].text
function page(t){
  const {window:w}=new JSDOM('<div id="liurenView"></div>',{url:'https://example.org/#liuren',runScripts:'outside-only'})
  t.after(()=>w.close())
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true}
  w.HTMLDialogElement.prototype.close=function(){this.open=false}
  w.eval(script)
  const get=s=>w.document.querySelector(s),all=s=>Array.from(w.document.querySelectorAll(s))
  const click=v=>get('[data-lr="'+v+'"]').click()
  return {w,get,all,click}
}
test('체험, 천장 설명, 12일 응기, 식반, 입문 퀴즈 및 갤러리',t=>{
  const {click,get,all}=page(t)
  assert.equal(all('.lrTopics button').length,12)
  click('demo')
  assert.equal(all('.lrStages article').length,3)
  assert.match(get('.lrFormula').textContent,/59.5점/)
  assert.match(get('.lrLines').parentNode.closest('section').textContent,/지지 육합/)
  assert.match(get('.lrResult').textContent,/금액과 일정/)
  assert.equal(all('.lrDates>div').length,12)
  assert.equal(all('.lrCell').length,12)
  assert.equal(all('.lrLessons>div').length,4)
  get('.lrPortrait').click()
  assert.match(get('dialog[open]').textContent,/주작/)
  click('close')
  click('tab:learn')
  assert.equal(all('.lrQuizzes article').length,3)
  assert.deepEqual(all('.lrPair .lrBadge').map(e=>e.textContent),['복음 +9점','복음 -10점'])
  assert.equal(all('.lrGallery button').length,12)
  for(const q of all('.lrQuizzes article')){
    const e=q.querySelector('.lrFeedback')
    q.querySelectorAll('button')[+e.dataset.answer].click()
    assert.equal(e.hidden,false)
    assert.match(e.textContent,/맞았어요/)
  }
  for(const [i,g] of generals.entries()){
    click('general:'+i)
    assert.ok(get('dialog[open]').textContent.includes(g[0]))
    click('close')
  }
  click('tab:ask')
  assert.ok(get('.lrResult'))
})
test('사용자 질문, 기록·중복·결과 수정·내보내기·삭제·가져오기 및 HTML 이스케이프',async t=>{
  const {w,get,all,click}=page(t)
  click('topic:5')
  const html='<img src=x onerror=alert(1)>'
  get('[name=note]').value=html
  get('#lrTime').value='2026-02-18T09:00'
  get('[name=question][value="2"]').click()
  click('tab:learn')
  click('tab:ask')
  assert.equal(get('[name=note]').value,html)
  get('.lrSubmit').click()
  assert.equal(get('.lrMemo img'),null)
  assert.match(get('.lrMemo').textContent,/onerror/)
  assert.equal(w.localStorage.length,0)
  click('save')
  click('save')
  assert.match(get('.lrMessage').textContent,/이미/)
  click('tab:records')
  assert.equal(all('form[data-entry]').length,1)
  get('[name=result]').value=html
  get('[name=outcome]').value='2'
  get('form[data-entry] button[type=submit]').click()
  assert.equal(get('[name=result]').value,html)
  assert.equal(get('[name=outcome]').value,'2')
  assert.equal(get('#liurenView img'),null)
  w.Blob=Blob
  let blob
  w.URL.createObjectURL=b=>{blob=b;return 'blob:test'}
  w.HTMLAnchorElement.prototype.click=function(){}
  click('backup')
  const text=await blob.text()
  assert.equal(decode(text)[0].result,html)
  click('remove:0')
  assert.ok(get('dialog[open]'))
  click('confirm:0')
  assert.equal(all('form[data-entry]').length,0)
  const picker=get('#lrBackup')
  Object.defineProperty(picker,'files',{value:[blob]})
  picker.dispatchEvent(new w.Event('change',{bubbles:true}))
  await new Promise(resolve=>setTimeout(resolve,40))
  assert.equal(get('[name=result]').value,html)
  assert.equal(get('[name=outcome]').value,'2')
  assert.equal(get('#liurenView img'),null)
})
