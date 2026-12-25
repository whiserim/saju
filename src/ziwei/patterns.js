import {koName,neighbours,palaceName,transforms} from './engine.js'

// Textual conditions and Yunha's scoring policy are deliberately kept separate.
// A palace's own pattern never cascades into a second palace's score.
export const sources={
  one:['전서 권1','https://zh.wikisource.org/zh-hant/紫微斗數全書/卷一'],
  three:['전서 권3','https://zh.wikisource.org/zh-hant/紫微斗數全書/卷三'],
  later:['현대 격국 해설','https://docs.iztro.com/zh_TW/learn/pattern']
}
export const pairs=[
  ['左輔','右弼',4],['文昌','文曲',4],['天魁','天鉞',4],['太陽','太陰',4],['紫微','天府',4],
  ['擎羊','陀羅',-4],['火星','鈴星',-4],['地空','地劫',-4]
]
const bright=s=>['廟','旺'].includes(s?.brightness)
export const palaceLabel=p=>palaceName(p.name)+'('+p.earthlyBranch+')'
export const starLabel=s=>koName(s.name)+'('+s.name+')'
export const placed=p=>[...p.majorStars,...p.minorStars]
export function betweenFlanks(palaces,flanks,a,b){
  const [l,r]=flanks.map(i=>placed(palaces[i]).map(s=>s.name))
  return (l.includes(a)&&r.includes(b))||(l.includes(b)&&r.includes(a))
}

export function patternsFor(b,i){
  const {palaces,natal}=b,p=palaces[i],own=placed(p)
  const {trines,opposite,flanks}=neighbours(i)
  const four=[i,...trines,opposite],isLife=i===b.soul
  const names=new Map(four.flatMap(j=>placed(palaces[j]).map(s=>[s.name,{where:j,star:s}])))
  const here=n=>names.get(n)?.where===i
  const at=n=>{
    const index=names.get(n)?.where??b.stars.find(entry=>entry.star.name===n)?.index
    return index==null?'해당 별 없음':palaceLabel(palaces[index])+(names.has(n)?'':' · 삼방사정 밖')
  }
  const check=(ok,text)=>({ok:!!ok,text})
  const local=n=>check(here(n),koName(n)+' 동궁 · '+at(n))
  const strong=n=>check(bright(names.get(n)?.star),koName(n)+' 묘·왕 · '+at(n)+' '+(koName(names.get(n)?.star.brightness)||''))
  const meet=n=>check(names.has(n),koName(n)+' · '+at(n))
  const branch=s=>check(s.includes(p.earthlyBranch),[...s].join('·')+' 중 한 자리 · 현재 '+p.earthlyBranch)
  const side=(a,b)=>check(betweenFlanks(palaces,flanks,a,b),flanks.map(j=>{
    const found=placed(palaces[j]).filter(s=>s.name===a||s.name===b)
    return palaceLabel(palaces[j])+' '+(found.map(starLabel).join('·')||'해당 별 없음')
  }).join(' / '))
  const sha=[...own,...(b.flow?.stars[i]??[])].filter(s=>s.type==='tough').map(s=>s.name)
  const scope=b.flow?(b.scope??'대한'):'생년'
  const taboo=natal.mutagen[3]
  const all=[]
  function add(name,han,base,source,rule,checks,{keys=[],replace=[],breaks=[],note=''}={}){
    const met=checks.every(c=>c.ok)
    const broken=met&&breaks.length>0
    all.push({name,han,base,source,rule,checks,keys,replace,met,broken,note,
      reason:broken?'윤하 파격 조건 · '+breaks.join(' / ')+' 때문에 가점을 제외합니다.':'',
      state:!met?'미성립':broken?'파격':!base?'변화성':'성립',
      points:met&&!broken?base:0})
  }
  const avoid=(except=[])=>{
    const pressure=sha.filter(n=>!except.includes(n))
    return [here(taboo)?scope+' '+koName(taboo)+' 화기':'',
      b.flow&&here(b.origin.mutagen[3])?'생년 '+koName(b.origin.mutagen[3])+' 화기':'',
      pressure.length>=2?'본궁 살성 2개 이상 · '+pressure.map(koName).join('·'):''].filter(Boolean)
  }
  // The same stem may transform a minor star. Use the actual natal assignment.
  if(isLife){
    add('자부동궁격','紫府同宮',14,'three','인·신 명궁에 자미와 천부가 함께 있어야 합니다.',
      [branch('寅申'),local('紫微'),local('天府')],{keys:['紫微','天府'],breaks:sha.length?['명궁에 '+sha.map(koName).join('·')+' 동궁']:avoid(),note:'명궁에 육살성이 하나라도 있으면 가점을 보류합니다. 갑년생 한정 조건은 적용하지 않습니다.'})
    add('기월동량격','機月同梁',12,'three','인·신 명궁의 삼방사정에 천기·태음·천동·천량이 모두 있어야 합니다.',
      [branch('寅申'),...['天機','太陰','天同','天梁'].map(meet)],
      {keys:['天機','太陰','天同','天梁'],breaks:avoid(),note:'공궁도 대궁을 포함한 네 궁에서 실제 배치를 확인합니다.'})
    add('일월병명격','日月並明',12,'later','명궁 삼방사정에 태양과 태음이 있고 둘 다 묘 또는 왕이어야 합니다.',
      [strong('太陽'),strong('太陰')],{keys:['太陽','太陰'],breaks:avoid()})
    for(const [n,title,han,source,value] of [['火星','화탐격','貪火相逢','one',14],['鈴星','영탐격','鈴貪','later',12]]){
      add(title,han,value,source,'명궁에 탐랑과 '+koName(n)+'이 함께 있고 둘 다 묘 또는 왕이어야 합니다.',
        [local('貪狼'),local(n),strong('貪狼'),strong(n)],{keys:['貪狼',n],replace:['star:'+n],breaks:avoid([n]),
          note:'성립하면 '+koName(n)+'의 육살성 감점을 제외합니다. 파격 검토에서도 이 별을 뺍니다.'})
    }
    add('삼기가회격','三奇加會',18,'later','명궁 삼방사정에서 '+scope+' 화록·화권·화과를 모두 봅니다.',
      natal.mutagen.slice(0,3).map((n,k)=>check(names.has(n),transforms[k]+' · '+koName(n)+' · '+at(n))),
      {keys:['祿','權','科'],replace:['hua:0','hua:1','hua:2'],breaks:avoid(),note:'세 사화의 개별 가점 대신 조합 점수를 한 번 적용합니다.'})
    add('살파랑','殺破狼',0,'later','칠살·파군·탐랑이 명궁과 삼합 두 궁에 나뉘어 있습니다.',
      ['七殺','破軍','貪狼'].map(n=>check([i,...trines].includes(names.get(n)?.where),koName(n)+' · '+at(n))),
      {note:'변화가 큰 조합이라는 표시만 남깁니다. 별도의 길흉 가감은 없습니다.'})
    add('군신경회격','君臣慶會',16,'one','명궁에 자미·좌보·우필이 함께 있어야 합니다.',
      ['紫微','左輔','右弼'].map(local),{keys:['紫微','左輔','右弼'],replace:['star:左輔','star:右弼'],breaks:avoid()})
    add('월랑천문격','月朗天門',10,'one','해(亥) 명궁에 태음이 있어야 합니다.',
      [branch('亥'),local('太陰')],{keys:['太陰'],breaks:avoid()})
    for(const [a,d,title,han] of [['地空','地劫','공겁협명','空劫夾命'],['火星','鈴星','화령협명','火鈴夾命']]){
      add(title,han,-12,'three','명궁 양쪽에 '+koName(a)+'과 '+koName(d)+'이 한 개씩 있어야 합니다.',
        [side(a,d)],{keys:[a,d],replace:['side:'+a],note:'같은 협궁 조합의 기본 감점은 제외합니다.'})
    }
  }
  if(isLife||p.name==='官祿'){
    add('일출부상격','日出扶桑',10,'one','묘(卯) 자리에 있는 명궁 또는 관록궁에 태양이 있어야 합니다.',
      [branch('卯'),local('太陽')],{keys:['太陽'],breaks:avoid()})
  }
  add('녹마교치격','祿馬交馳',12,'one','선택한 궁에 녹존과 천마가 함께 있어야 합니다.',
    [local('祿存'),local('天馬')],{keys:['祿存','天馬'],replace:['star:祿存','star:天馬'],
      breaks:[...avoid(),...sha.filter(n=>['擎羊','火星'].includes(n)).map(koName),
        ...p.adjectiveStars.filter(s=>['截路','空亡'].includes(s.name)).map(s=>koName(s.name))],
      note:'경양·화성·절로·공망 중 하나가 동궁해도 파격으로 봅니다. 삼합에서만 만나면 인정하지 않습니다.'})
  add('양타협기','羊陀夾忌',-18,'three','본궁에 '+scope+' 화기가 있고 양옆 궁에 경양과 타라가 갈라져 있어야 합니다.',
    [check(here(taboo),koName(taboo)+' 화기 · '+at(taboo)),side('擎羊','陀羅')],
    {keys:['忌','擎羊','陀羅'],replace:['side:擎羊','hua:3'],note:'선택한 궁에도 명궁의 협기 구조를 적용합니다. 협궁 및 화기 감점은 따로 더하지 않습니다.'})

  // One shared component can support only the strongest scoring combination.
  const used=new Map(),replaced=new Map()
  for(const rule of all.filter(r=>r.points).sort((a,b)=>Math.abs(b.points)-Math.abs(a.points))){
    const shared=rule.keys.find(k=>used.has(k))
    if(shared){
      rule.points=0
      rule.state='중복 제외'
      rule.reason=koName(shared)+'을 함께 쓰는 '+used.get(shared)+'의 절댓값이 더 크거나 같아 한 번만 반영합니다.'
    }else{
      rule.keys.forEach(k=>used.set(k,rule.name))
      rule.replace.forEach(k=>replaced.set(k,rule.name))
    }
  }
  return {rules:all.sort((a,b)=>Number(b.met)-Number(a.met)),replaced}
}
