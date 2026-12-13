const Training = (() => {
  const pad = n => String(n).padStart(2,'0')
  const iso = d => String(d.getFullYear()).padStart(4,'0')+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())
  const parse = day => new Date(day+'T12:00:00')
  const today = () => iso(new Date())
  function shift(day,n){
    const d=parse(day)
    d.setDate(d.getDate()+n)
    return iso(d)
  }
  const weekday = day => (parse(day).getDay()+6)%7
  const monday = day => shift(day,-weekday(day))
  function month(day,n){
    const d=parse(day), original=d.getDate()
    d.setDate(1)
    d.setMonth(d.getMonth()+n)
    const end=new Date(d.getFullYear(),d.getMonth()+1,0)
    d.setDate(Math.min(original,end.getDate()))
    return iso(d)
  }
  const start = (day,period) => [day,monday(day),day.slice(0,7)+'-01',day.slice(0,4)+'-01-01'][period]
  const move = (day,period,n) => period<2 ? shift(day,n*(period?7:1)) : month(day,n*(period===2?1:12))
  function range(day,period){
    const from=start(day,period)
    return [from,shift(move(from,period,1),-1)]
  }
  function preview(data,selected,from,to,days){
    if(!from||!to||from>to||parse(from)>parse(to)||!days.length||!selected.length)
      throw Error('Bitte Zeitraum, Wochentag und mindestens eine Übung auswählen.')
    const rows=[]
    for(let d=from;d<=to;d=shift(d,1)){
      if(days.includes(weekday(d))){
        const existing=data[d]||[]
        const add=selected.filter(x=>!existing.some(y=>y.id===x.id))
        rows.push({day:d,add,skipped:selected.length-add.length})
      }
      if(d===to)break
    }
    if(!rows.length)throw Error('Kein passender Wochentag im Zeitraum.')
    return rows
  }
  function migrate(store){
    const data={}
    for(let i=0;i<store.length;i++){
      const key=store.key(i)
      if(!/^fitness-note\.week\.\d{4}-\d\d-\d\d$/.test(key))continue
      const week=JSON.parse(store.getItem(key))
      week.forEach((list,j)=>{if(list.length)data[shift(key.slice(-10),j)]=list})
    }
    return data
  }
  return {iso,parse,today,shift,weekday,monday,month,move,range,preview,migrate}
})()
if(typeof module!=='undefined')module.exports=Training
