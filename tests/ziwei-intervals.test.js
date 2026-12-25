import {test} from 'node:test'
import assert from 'node:assert/strict'
import {JSDOM} from 'jsdom'
import {build} from 'esbuild'
import {koreanDates} from '../bundler.js'
import {natal,defaults,DAY} from '../src/calendar.js'

const bundle=await build({stdin:{
  contents:"export * from './src/ziwei/engine.js'; export {scoreChart,gradeFor} from './src/ziwei/score.js'; export * from './src/ziwei/decades.js'; export {createView} from './src/ziwei/view.js'; export {natal,defaults} from './src/calendar.js'",
  resolveDir:process.cwd()
},bundle:true,format:'iife',globalName:'ziwei',platform:'browser',plugins:[koreanDates],write:false})
const js=bundle.outputFiles[0].text
const {board,reading,scoreChart,gradeFor,analyzeDecades,intervalSeries,activePeriod}=Function(js+';return ziwei')()
test('Annual and lunar month scores cover exactly the selected ranges, using the matching natal palace',()=>{
  for(const attrs of [{},{sex:'F',year:2000,month:2,day:29}]){
    const b=board(natal({...defaults,...attrs})),basis=scoreChart(b),cycles=analyzeDecades(b,basis)
    let series
    for(const t of [b.min,Date.UTC(2023,3,6),b.max]){
      const r=reading(b,t)
      series=intervalSeries(b,r,basis,cycles,series)
      const same=intervalSeries(b,reading(b,t+DAY),basis,cycles,series)
      assert.equal(same[2],series[2])
      assert.equal(same[3],series[3])
      for(const level of [2,3]){
        const items=series[level],target=level===2?r.period:b.years.find(y=>y.year===r.year)
        assert.equal(items[0].period.start,target.start)
        assert.equal(items.at(-1).period.end,target.end)
        const active=activePeriod(series,level,t)
        assert.equal(active.frame.soul,r.layers[level].index)
        assert.deepEqual(active.frame.flow.mutagen,r.layers[level].mutagen)
        assert.deepEqual(active.frame.flow.palaceNames,r.layers[level].palaceNames)
        for(const [i,d] of items.entries()){
          if(i)assert.equal(items[i-1].period.end,d.period.start)
          assert.equal(d.overall,d.scores[d.frame.soul])
          assert.equal(d.overall.grade,gradeFor(d.overall.value))
          assert.equal(d.living.days,(d.period.end-d.period.start)/DAY)
          for(const x of d.scores){
            assert.equal(x.basis,basis[b.natal.palaceNames.indexOf(d.frame.palaces[x.index].name)])
            assert.equal(x.value,Math.round((30*x.basis.value+70*x.phase.value)/100))
            assert.ok(x.groups.some(g=>g.title===d.scope+'사화'))
          }
        }
      }
      if(r.year===2023){
        assert.equal(series[3].length,14)
        assert.equal(activePeriod(series,3,t-DAY).period.label,'윤2월 전반')
        assert.equal(activePeriod(series,3,t).period.label,'윤2월 후반')
      }
    }
  }
})
function page(beginner=false){
  const {window:w}=new JSDOM('<form id="birthForm"></form><div id="zHero"></div><main id="ziweiView"></main>',
    {url:'https://example.org/#ziwei',runScripts:'outside-only'})
  w.scrollBy=()=>{}
  w.localStorage.setItem('yunha.ziwei.display',JSON.stringify({beginner}))
  const lib=w.eval(js+';ziwei')
  const one=s=>w.document.querySelector(s),all=s=>[...w.document.querySelectorAll(s)]
  lib.createView(one('main')).show(lib.natal(lib.defaults),true,false)
  const date=one('#zDate')
  date.value='2023-04-06'
  date.dispatchEvent(new w.Event('change',{bubbles:true}))
  return {one,all,w,click:s=>one(s).click()}
}
test('The three graphs sync with the visible chart, date, overview, and their own audit',()=>{
  const {one,all,click,w}=page()
  const count=n=>all('#zSeries'+n+' .zTrendGrid button').length
  assert.deepEqual([1,2,3].map(count),[12,10,14])
  const point=n=>'#zSeries'+n+' .zTrendGrid [aria-pressed=true]'
  assert.match(one(point(3)).textContent,/윤2월 후반/)
  assert.match(one(point(2)).textContent,/2023년/)
  assert.equal(all('#zRail2 .zRailScore').length,10)
  assert.equal(all('#zRail3 .zRailScore').length,14)
  const year=one('#zSeries2 .zTrendReadout').innerHTML
  const month=one('#zSeries3 .zTrendGrid [data-i="3"]')
  month.dispatchEvent(new w.Event('pointermove',{bubbles:true}))
  assert.equal(one('#zSeries2 .zTrendReadout').innerHTML,year)
  assert.match(one('#zSeries3 .zTrendReadout div:not([hidden])').textContent,/윤2월 전반/)
  month.click()
  assert.equal(one('#zDate').value,'2023-03-22')
  assert.match(one('#zComparison .zMetric').textContent,/유월 길흉/)
  assert.equal(one(point(3)+' b').textContent,one('.zWheel b').textContent)
  click('#zSeries3 .zDecExplain')
  assert.match(one('.zEquation').textContent,/유월.*70%/)
  assert.match(one('.zHuaPair').textContent,/유월사화/)
  click('#zSeries2 .zTrendGrid [data-i="1"]')
  assert.match(one('#zComparison .zMetric').textContent,/유년 길흉/)
  assert.equal(one(point(2)+' b').textContent,one('.zWheel b').textContent)
  assert.match(one('#zSeries3 .zArrows b').textContent,/2014년/)
  click('#zSeries3 [aria-label="다음 유년"]')
  assert.match(one('#zSeries3 .zArrows b').textContent,/2015년/)
  click('#zSeries2 [aria-label="다음 대한"]')
  assert.match(one(point(2)).textContent,/2024년/)
  assert.equal(one('#zDate').value,'2024-02-10')
  const field=one('#zField3')
  field.value='work'
  field.dispatchEvent(new w.Event('change',{bubbles:true}))
  assert.deepEqual(all('.zSeriesField').map(el=>el.value),['work','work','work'])
  click('#zSeries2 [data-i="bars"]')
  assert.equal(all('#zSeries3 .zPlot button').length,12)
  click('#zSeries3 .zPlot [data-i="2"]')
  assert.match(one('.zScoreBadge').textContent,/유월/)
  click('#zSeries3 [data-i="table"]')
  assert.equal(all('#zSeries2 tbody tr').length,10)
  click('#zSeries2 td [data-i="3"][data-field="wealth"]')
  assert.match(one('.zScoreBadge').textContent,/유년/)
  assert.match(one('#zSeries2 .zNow').textContent,/2026년/)
  assert.doesNotMatch(one('main').textContent,/undefined|NaN|\$\{/)
  w.close()
})
test('Beginners can open monthly scores from the chart and return to the lunar calendar',()=>{
  const {one,click,w}=page(true)
  click('.zLevels [data-i="3"]')
  assert.equal(one('.zlDecades').open,false)
  click('.zlMeter [data-z="jump"]')
  assert.equal(one('.zlDecades').open,true)
  click('#zSeries3 .zTrendGrid [data-i="4"]')
  assert.match(one('.zlMeter').textContent,/유월/)
  assert.match(one('#zlWhen').textContent,/윤2월 후반/)
  click('#zSeries3 [data-to="zCalendar"]')
  assert.equal(w.document.activeElement.id,'zCalendar')
  click('#zSeries2 [data-z="periodPlate"]')
  assert.match(one('#zlWhen').textContent,/유년반/)
  assert.match(one('.zlMeter').textContent,/유년/)
  w.close()
})
