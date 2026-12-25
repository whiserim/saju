import {outcomes} from './content.js'
const key='yunha.liuren.journal.v1',limit=200
const format='yunha.liuren.v1'
export const serialize=records=>JSON.stringify({format,records})
const text=(s,n)=>typeof s==='string'&&s.length<=n
const vec=(v,cap)=>Array.isArray(v)&&v.length===3&&v.every(n=>Number.isInteger(n)&&n>=0&&n<=cap)
function check(raw){
  if(!raw||typeof raw!=='object')throw Error('유효하지 않은 기록입니다.')
  const {t,topic,note,question,position,score,version,outlook,details,spirits,scores,outcome,result}=raw
  if(!Number.isInteger(t)||t<Date.UTC(1901,0,1)||t>=Date.UTC(2101,0,1)||
    ![topic,question,position,version,outlook].every(x=>text(x,140))||!text(note,240)||!text(result,500)||
    !Number.isInteger(score)||score<0||score>100||!Number.isInteger(outcome)||!outcomes[outcome]||
    !vec(spirits,11)||!vec(scores,100)||!Array.isArray(details)||!details.length||details.length>80||
    !details.every(v=>text(v,900)))throw Error('기록 형식이나 값이 올바르지 않아요.')
  return {t,topic,note,question,position,score,version,outlook,details,spirits,scores,outcome,result}
}
export function decode(data){
  const {format:id,records}=JSON.parse(data)??{}
  if(id!==format||!Array.isArray(records)||records.length>limit)throw Error('윤하 육임 기록 파일인지 확인해 주세요.')
  return records.map(check)
}
export function records(){
  const data=localStorage.getItem(key)
  return data?decode(data):[]
}
function write(list){
  if(list.length>limit)throw Error('최대 200개까지 저장해요. 파일을 백업한 뒤 오래된 기록을 정리해 주세요.')
  const data=serialize(list.map(check))
  if(new Blob([data]).size>4000000)throw Error('기록이 너무 커요. 먼저 기존 기록을 백업해 주세요.')
  localStorage.setItem(key,data)
}
const identity=r=>JSON.stringify([r.t,r.topic,r.question,r.note,r.position,r.version])
export function merge(incoming){
  const list=records(),ids=new Set(list.map(identity)),add=[]
  for(const item of incoming.map(check)){
    const k=identity(item)
    if(!ids.has(k)){ids.add(k);add.push(item)}
  }
  if(add.length)write([...add,...list])
  return add.length
}
export function update(original,changes){
  const list=records(),i=list.findIndex(r=>identity(r)===identity(original))
  if(i<0||list[i].result!==original.result||list[i].outcome!==original.outcome)throw Error('다른 탭에서 기록이 바뀌었어요. 내 기록을 다시 열어 주세요.')
  if(changes)list[i]={...list[i],result:changes.result,outcome:changes.outcome}
  else list.splice(i,1)
  write(list)
}
export function download(list){
  const url=URL.createObjectURL(new Blob([serialize(list)],{type:'application/json'}))
  const a=document.createElement('a')
  a.href=url;a.download='윤하-육임-'+new Date().toISOString().slice(0,10)+'.json'
  document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),15000)
}
