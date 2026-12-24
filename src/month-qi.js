import {DAY,jeol,monthIndex} from './calendar.js'
import {hidden,stems} from './rules.js'

// Fixed days from the opening 절. The final stem lasts up to the next 절,
// not a nominal day 30. Times share the calendar's UTC+9 wall-clock axis.
export function monthQi(year,month,chukDays=9){
  const pillar=monthIndex(year,month), branch=pillar%12
  const chars=[...hidden[branch]]
  const start=jeol(year,month)
  const end=month===12?jeol(year+1,1):jeol(year,month+1)
  // 월률분야 일수. 子卯酉 have no middle stem. The 8-day option only affects 丑.
  const lengths=branch===6?[10,9]:
    branch%3===0?[10]:
    branch%3===1?[branch===1&&chukDays===8?8:9,3]:[7,7]
  let from=start
  return chars.map((char,index)=>{
    const last=index===chars.length-1
    const until=last?end:from+lengths[index]*DAY
    const period={pillar,stem:stems.indexOf(char),kind:last?'본기':index===0?'여기':'중기',start:from,end:until}
    from=until
    return period
  })
}

// A calendar date can contain two successive periods. A midnight change
// belongs exclusively to the new date, without a zero-length segment.
export const qiOnDay=(periods,day)=>periods.filter(p=>p.start<day+DAY&&p.end>day)
