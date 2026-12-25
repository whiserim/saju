import {Ecliptic,GeoVector,Equator,Horizon,Observer,AstroTime,AngleBetween,Illumination,MoonPhase,
  SearchMoonPhase,SearchLunarEclipse,SearchGlobalSolarEclipse,SearchSunLongitude} from 'astronomy-engine'
import {DAY,MIN,mod,parts,timeStr,dateStr,addMonths} from '../calendar.js'

export const offset=540*MIN
export const bodies=['Sun','Moon','Mercury','Venus','Mars','Jupiter','Saturn']
export const names=['태양','달','수성','금성','화성','목성','토성','자기','월패','나후','계도']
export const signs='戌酉申未午巳辰卯寅丑子亥'
export const rulers=[4,3,2,1,0,2,3,4,5,6,6,5]
export const mansionNames='각항저방심미기두우여허위실벽규루위묘필자삼정귀류성장익진'
export const mansionHan='角亢氐房心尾箕斗牛女虛危室壁奎婁胃昴畢觜參井鬼柳星張翼軫'
export const lon=x=>mod(x,360)
const delta=(a,b)=>lon(a-b+180)-180
export const arc=(a,b)=>Math.abs(delta(a,b))
export const stampText=t=>dateStr(t+offset)+' '+timeStr(t+offset)
export const degree=x=>Number(x).toFixed(2)+'°'
export const cities=[
 ['서울',37.5665,126.978],['인천',37.456,126.705],['수원',37.264,127.029],['춘천',37.882,127.73],
 ['강릉',37.752,128.876],['대전',36.35,127.385],['세종',36.48,127.289],['청주',36.643,127.489],
 ['전주',35.824,127.148],['광주',35.16,126.852],['목포',34.812,126.392],['대구',35.871,128.601],
 ['포항',36.019,129.343],['울산',35.539,129.311],['부산',35.18,129.076],['창원',35.228,128.681],['제주',33.5,126.531]
]
// Shoushi ecliptic widths in traditional units from Ji. 365.2575 old degrees per circle.
// Source tables and epoch: https://goodstar.app/zh-CN/qizheng/methods/shoushi-mansions-ziqi
const starts=[296.7275,309.5975,319.1575,335.5575,341.0375,347.3075,0,9.59,33.06,39.96,51.08,60.0875,76.0375,94.3575,103.6975,121.5675,133.9275,149.7375,160.8175,177.3175,177.3675,187.6475,218.6775,220.7875,233.7875,240.0975,257.8875,277.9775]
const old=365.2575,epoch=2188925.23667
const precession=t=>(5028.796195*t+1.1054348*t*t)/3600
export function framework(utc){
  const jd=utc/DAY+2440587.5,t=(jd-2451545)/36525
  const ji=270-9.2217*360/old+precession(t)-precession((epoch-2451545)/36525)
  const zi=lon(ji+mod(jd-epoch+1256.5224,10227.1792)*360/10227.1792)
  // Mean lunar orbital elements (Meeus, chapters 22 and 47). Guolao convention: Ketu ascending.
  const node=lon(125.0445479-1934.1362891*t+0.0020754*t*t+t**3/467441-t**4/60616000)
  const apogee=lon(83.3532465+4069.0137287*t-0.01032*t*t-t**3/80053+t**4/18999000+180)
  return {ji,extras:[zi,apogee,lon(node+180),node]}
}
export function mansion(x,ji){
  const d=lon(x-ji)*old/360
  const i=d>=starts[0]?starts.slice(0,6).findLastIndex(v=>v<=d):starts.findLastIndex(v=>v<=d)
  return {i,name:mansionNames[i]+'수('+mansionHan[i]+')',lord:[5,3,6,0,1,4,2][i%7],within:(d-starts[i])*360/old}
}
export const sign=x=>Math.floor(lon(x)/30)
const lng=(i,t)=>Ecliptic(GeoVector(bodies[i],new Date(t),true)).elon
const slowCache=new WeakMap()
export function slowSigns(q,count){
  if(!slowCache.has(q))slowCache.set(q,[])
  const list=slowCache.get(q)
  while(list.length<count){
    const t=addMonths(q.c.birth,12*list.length)+mod(q.utc+offset,DAY)-offset
    list.push([5,6].map(i=>sign(lng(i,t))))
  }
  return list
}
export function seven(utc,place){
  const observer=new Observer(place[1],place[2],0),time=new AstroTime(new Date(utc))
  return bodies.map((body,i)=>{
    const vector=GeoVector(body,time,true),e=Ecliptic(vector)
    const eq=Equator(body,time,observer,true,true)
    const h=Horizon(time,observer,eq.ra,eq.dec)
    const speed=delta(lng(i,utc+DAY/2),lng(i,utc-DAY/2))
    return {i,x:e.elon,lat:e.elat,az:h.azimuth,alt:h.altitude,speed,retro:speed<0,vector}
  })
}
export function lunarDisk(t){
  const when=new Date(t),phase=MoonPhase(when),light=Illumination('Moon',when).phase_fraction
  const label=['삭 무렵','초승달','상현 무렵','차오르는 달','보름 무렵','기우는 달','하현 무렵','그믐달'][Math.round(phase/45)%8]
  return {phase,light,label}
}
export function scene(utc,place){
  const planets=seven(utc,place),moon=lunarDisk(utc),pairs=[]
  for(const a of planets)for(const b of planets.slice(0,a.i)){
    pairs.push({a:a.i,b:b.i,separation:AngleBetween(a.vector,b.vector)})
  }
  pairs.sort((a,b)=>a.separation-b.separation)
  return {utc,place,planets,moon,closest:pairs[0],sunNear:pairs.find(p=>p.b===0)}
}
// Input is the shared calendar's actual instant on its UTC+9 wall axis. Do not apply
// apparent solar time twice. For the palace only, reuse the calendar's hour branch.
export function chartFor(c,place=cities[0]){
  const utc=c.instant-offset,base=scene(utc,place),{ji,extras}=framework(utc)
  const stars=[...base.planets,...extras.map((x,j)=>({i:j+7,x}))].map(v=>({...v,s:sign(v.x),m:mansion(v.x,ji)}))
  const hour=c.cols[0]===null?null:c.cols[0]%12
  const asc=hour===null?null:lon(stars[0].x+30*(hour-3))
  const life=asc==null?null:sign(asc)
  const mans=asc==null?null:mansion(asc,ji)
  return {c,place,base,utc,ji,stars,hour,asc,life,mans,main:mans?.lord,body:stars[1].m.lord,night:stars[0].alt<0}
}
export function moonFacts(utc){
  const when=new Date(utc)
  const last=SearchMoonPhase(0,when,-32).date.getTime()
  const full=SearchMoonPhase(180,when,32).date.getTime()
  return {age:(utc-last)/DAY,full}
}
export function eclipses(utc){
  return [SearchGlobalSolarEclipse,SearchLunarEclipse].map((search,i)=>{
    const list=[]
    let t=utc-395*DAY
    while(t<utc&&list.length<8){
      const e=search(new Date(t))
      const peak=e.peak.date.getTime()
      list.push({type:i?'월식':'일식',kind:({partial:'부분',annular:'금환',total:'개기',penumbral:'반영'})[e.kind],peak})
      if(peak>=utc)break
      t=peak+DAY
    }
    return list.reduce((a,b)=>Math.abs(a.peak-utc)<=Math.abs(b.peak-utc)?a:b)
  })
}
// Search unwrapped short arcs; reject the 180° discontinuity. Retrograde crossings count.
export function crossings(i,j,target,from,to,stepDays=6){
  const difference=t=>delta(lng(i,t)-(typeof j==='number'?lng(j,t):j.fixed),target)
  const result=[]
  let a=from,da=difference(a)
  while(a<to){
    let b=Math.min(to,a+stepDays*DAY),db=difference(b)
    if((da<0)!==(db<0)&&Math.abs(db-da)<180){
      let lo=a,hi=b
      while(hi-lo>10000){
        const mid=(lo+hi)/2
        if((difference(mid)<0)===(da<0))lo=mid
        else hi=mid
      }
      result.push(Math.round((lo+hi)/2))
    }
    a=b;da=db
  }
  return result
}
export function events(q,year){
  const start=Date.UTC(year,0,1)-offset,end=Date.UTC(year+1,0,1)-offset
  const result=[]
  for(const i of [4,5,6]){
    for(const t of crossings(i,{fixed:q.stars[i].x},0,start,end,2))
      result.push({t,title:names[i]+' 회귀',detail:'출생 당시 '+names[i]+'의 황경 '+degree(q.stars[i].x)+'를 다시 통과합니다.'})
    for(const a of [0,180])for(const t of crossings(i,0,a,start,end,4))
      result.push({t,title:names[i]+' · 태양 '+(a?'충':'합'),detail:a?'지구에서 볼 때 태양과 반대쪽 황경에 옵니다.':'두 천체가 같은 황경에 놓입니다. 실제로 겹쳐 보인다는 뜻은 아닙니다.'})
  }
  for(const a of [0,180])for(const t of crossings(5,6,a,start,end,2))
    result.push({t,title:'목성 · 토성 '+(a?'충':'합'),detail:'두 행성의 지구 중심 황경 차이가 '+a+'°입니다.'})
  return result.sort((a,b)=>a.t-b.t)
}
export function returns(q,start){
  return [5,6].map(i=>({i,t:crossings(i,{fixed:q.stars[i].x},0,start+MIN,start+(i===5?14:32)*366*DAY,9)[0]}))
}
export const calendarYear=utc=>parts(utc+offset).year
export function solarReturn(q,y){
  const {month,day}=parts(q.utc+offset)
  return SearchSunLongitude(q.stars[0].x,new Date(Date.UTC(y,month-1,day)-4*DAY),9)?.date.getTime()
}
