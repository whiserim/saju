import {names,signs,lon,arc,degree} from './sky.js'
import {houseOf} from './reading.js'
import {stars,houses} from './words.js'
import {dateStr,timeStr} from '../calendar.js'

export const colors=['#ffd078','#f8f0d6','#accfef','#ffccac','#ff9680','#dfb385','#e8cc96','#d9afff','#9ed4ef','#f3a7a0','#a8edd5']
const polar=(x,r)=>[Math.sin(x*Math.PI/180)*r,-Math.cos(x*Math.PI/180)*r]
const circle=(r,stroke,fill='none')=>`<circle r="${r}" fill="${fill}" stroke="${stroke}"/>`
const line=(a,b,color,width=1)=>`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${color}" stroke-width="${width}"/>`
const group=([x,y],html)=>`<g transform="translate(${x} ${y})">${html}</g>`
const label=(text,size,color='#d7e3f5')=>`<text fill="${color}" font-size="${size}" y=".35em" text-anchor="middle">${text}</text>`
// Distribute labels on a ring. The leader lines stay anchored at true longitudes.
function spread(list,step){
  const arr=list.map(v=>({...v,a:v.x})).sort((a,b)=>a.x-b.x)
  for(let k=0;k<150;k++)for(const [j,p] of arr.entries()){
    const next=arr[(j+1)%arr.length],d=next.a-p.a+(j===arr.length-1?360:0)
    if(d<step){p.a-=(step-d)/2;next.a+=(step-d)/2}
  }
  return arr
}
export function wheel(q,focus,second){
  const zero=(q.life??0)*30,p=(x,r)=>polar(x-zero-15,r)
  let g=[239,203,170,125,76].map(r=>circle(r,'#c0d9ff38')).join('')
  for(let j=0;j<360;j+=5)g+=line(p(j,235),p(j,j%30?239:170),j%30?'#ddeafb55':'#ddeafb88')
  for(let s=0;s<12;s++){
    const id=houseOf(q,s)
    g+=group(p(s*30+15,220),label(id==null?signs[s]:houses[id][1],15,id===0?'#ffdc93':'#dce7fd'))
    if(id!==null)g+=group(p(s*30+15,187),label(signs[s],15,'#a6c5de'))
  }
  for(const v of spread(q.stars,19)){
    const dot=p(v.x,169),pt=p(v.a,137),color=colors[v.i],active=v.i===focus
    g+=line(dot,pt,color,active?2:1)+group(dot,circle(3,color,color))
    g+=group(pt,`<g role="button" tabindex="0" aria-label="${names[v.i]} 풀이" data-qz="star" data-n="${v.i}" style="cursor:pointer">
    <title>${names[v.i]} ${degree(v.x)}</title>${circle(20,active?'#fff':color,active?color:'#12263e')}${label(names[v.i],14,active?'#0e2032':color)}</g>`)
  }
  if(second)for(const v of spread(second,20)){
    g+=line(p(v.x,107),p(v.a,84),'#79decc88')+group(p(v.x,107),circle(2,'#7cedce','#7cedce'))+group(p(v.a,84),label(stars[v.i][0],13,'#93f5de'))
  }
  g+=group([0,-13],label(second?'두 하늘':q.life===null?'정오 가정':'나의 명반',18,'#ffdfa8'))+group([0,15],label(second?'안쪽 · 비교':q.life===null?'시각 미상':'명궁 '+signs[q.life],14))
  return `<svg class="qzWheel" viewBox="-248 -248 496 496" aria-label="칠정사여 황경 명반">${g}</svg>`
}
export function disk(phase,size=110){
  const phi=lon(phase),c=Math.cos(phi*Math.PI/180),w=Math.abs(c)*49
  const sweep=phi<=180?1:0
  return `<svg class="qzDisk" width="${size}" height="${size}" viewBox="-51 -51 102 102" aria-hidden="true">
  ${circle(49,'#f8e3bd4d','#1d2d43')}<path d="M0 -49 A49 49 0 0 ${sweep} 0 49 A${w} 49 0 0 ${c>0?1-sweep:sweep} 0 -49Z" fill="#f8e7c4"/>
  <g fill="#807a722a"><circle cx="10" cy="-22" r="14"/><circle cx="-18" cy="-15" r="18"/><circle cx="-24" cy="6" r="11"/><circle cx="15" cy="21" r="8"/><circle cx="28" cy="-12" r="8"/></g></svg>`
}
const pct=x=>x.toFixed(2)+'%'
export function panorama(now,overlay){
  // Horizontal coordinate is azimuth, y spans +90 to -90 degrees.
  const point=v=>[v.az/3.6,50-v.alt/1.8]
  let svg='',dots=''
  for(let j=0;j<=4;j++)svg+=line([j*25,0],[j*25,100],'#cdeaff20',.18)
  for(const y of [0,25,50,75,100])svg+=line([0,y],[100,y],y===50?'#e8c389bb':'#cdeaff20',.22)
  if(overlay)for(const v of overlay.planets){
    const [x,y]=point(v)
    dots+=`<span class="qzGhost" title="출생 ${names[v.i]}" style="left:${pct(x)};top:${pct(y)};color:${colors[v.i]}">${stars[v.i][0]}</span>`
  }
  const labels=[]
  for(const v of now.planets){
    const [x,y]=point(v)
    const options=[]
    for(let j=5;j<100;j+=10)for(let k=8;k<96;k+=2)
      if(!labels.some(([a,b])=>Math.abs(k-a)<16&&Math.abs(j-b)<9)&&!now.planets.map(point).some(([a,b])=>Math.abs(k-a)<9&&Math.abs(j-b)<5))
        options.push([k,j])
    const cost=([a,b])=>(a-x)**2*2+(b-y)**2
    const dest=options.sort((a,b)=>cost(a)-cost(b))[0]??[x,y]
    labels.push(dest)
    svg+=line([x,y],dest,colors[v.i],.25)
    dots+=`<i style="left:${pct(x)};top:${pct(y)};color:${colors[v.i]}"></i><b style="left:${pct(dest[0])};top:${pct(dest[1])};color:${colors[v.i]}">${names[v.i]}</b>`
  }
  return `<div class="qzHorizon"><div><span>천정 +90°</span><span>지평선 0°</span><span>−90°</span></div>
    <div><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${svg}</svg>${dots}</div></div>
    <div class="qzCompass"><span>북</span><span>동</span><span>남</span><span>서</span><span>북</span></div>`
}
function paintMoon(c,r,phase){
  const v=Math.cos(phase*Math.PI/180),side=phase<=180?1:-1
  c.save()
  c.scale(side,1)
  c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fillStyle='#1c3049';c.fill()
  c.save();c.clip()
  c.beginPath()
  c.arc(0,0,r,-Math.PI/2,Math.PI/2)
  c.ellipse(0,0,r*Math.abs(v),r,0,Math.PI/2,-Math.PI/2,v>=0)
  const g=c.createRadialGradient(.24*r,-.35*r,0,0,0,r)
  g.addColorStop(0,'#fffae7');g.addColorStop(1,'#e8d0a4')
  c.fillStyle=g;c.fill()
  for(let i=0;i<180;i++){
    c.beginPath();c.arc(Math.sin(i*12.34)*r*.91,Math.cos(i*23.1)*r*.8,r*(i%13===0?.19:.045),0,Math.PI*2)
    c.fillStyle='rgba(117,105,90,.06)';c.fill()
  }
  c.restore()
  c.beginPath();c.arc(0,0,r-.5,0,Math.PI*2);c.strokeStyle='#ffedc855';c.stroke();c.restore()
}
export const formats=[['휴대폰',1440,2560],['데스크톱',2560,1440],['정사각형',1800,1800],['달만 저장',1500,1500]]
export function poster(canvas,q,format,withName,withTime){
  const [,w,h]=formats[format]
  canvas.width=w;canvas.height=h
  if(!canvas.ownerDocument.defaultView.CanvasRenderingContext2D)return
  const c=canvas.getContext('2d'),r=Math.min(w,h)/2
  c.translate(w/2,h/2)
  if(format===3){paintMoon(c,r*.98,q.base.moon.phase);return}
  const bg=c.createLinearGradient(0,-h/2,0,h/2)
  bg.addColorStop(0,'#061223');bg.addColorStop(.72,'#153250');bg.addColorStop(1,'#31546d')
  c.fillStyle=bg;c.fillRect(-w/2,-h/2,w,h)
  const tau=2*Math.PI
  for(let j=1;j<1900;j++){
    const x=(Math.sin(j*73.17)*4352%1)*w/2,y=(Math.sin(j*25.17)*5345%1)*h/2
    c.beginPath();c.arc(x,y,(j%7)*.34,0,tau);c.fillStyle='rgba(225,232,248,'+(j%21+1)/31+')';c.fill()
  }
  for(let k=0;k<4;k++){
    c.beginPath();c.moveTo(-w/2,h/2)
    for(let x=-w/2;x<=w/2;x+=2)c.lineTo(x,.39*h+k*.026*h+.045*h*Math.sin(.006*x+k)*Math.abs(x/w*2)+10*Math.cos(x/34+k)+3*Math.sin(x/6))
    c.lineTo(w/2,h/2);c.fillStyle=['#203d59','#19324e','#112941','#091c33'][k];c.fill()
  }
  const text=(s,x,y,size,color='#f7e3bc')=>{
    c.fillStyle=color;c.font='600 '+size+'px "Noto Serif KR",serif';c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y,w*.93)
  }
  const ring=r*(h>w?.82:.65)
  for(const rad of [.5,.91,1]){
    c.beginPath();c.arc(0,0,rad*ring,0,tau);c.strokeStyle='#bacfe27a';c.lineWidth=1.6;c.stroke()
  }
  for(let j=0;j<360;j++){
    c.beginPath();c.moveTo(...polar(j,ring));c.lineTo(...polar(j,ring*(j%30===0?.91:j%5?.99:.96)));c.stroke()
    if(j%30===0)text(signs[j/30],...polar(j+15,ring*1.09),ring*.058,'#9cbdd9')
  }
  for(const v of spread(q.stars,20)){
    const pt=polar(v.x,ring*.91)
    c.beginPath();c.moveTo(...pt);c.lineTo(...polar(v.a,ring*.78));c.strokeStyle=colors[v.i];c.stroke()
    c.beginPath();c.arc(...pt,7,0,tau);c.fillStyle=colors[v.i];c.fill()
    text(names[v.i],...polar(v.a,ring*.7),ring*.066,colors[v.i])
  }
  paintMoon(c,ring*.34,q.base.moon.phase)
  text((withName&&q.c.a.name?q.c.a.name+'의 ':'')+'태어난 날의 하늘',0,-h*.427,r*.068)
  text(q.base.moon.label+'  ·  '+(q.base.moon.light*100).toFixed(1)+'%'+(q.life===null?'  ·  정오 가정':''),0,h*.404,r*.043)
  text((withTime?dateStr(q.c.wall)+(q.life===null?'':' '+timeStr(q.c.wall))+'    ·    ':'')+'潤下易學    七政四餘',0,h*.46,r*.034,'#ccdfef')
}
