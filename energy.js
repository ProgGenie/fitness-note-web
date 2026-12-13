// 2024 Adult Compendium, see ENERGY.md. Classifications are estimates.
const Energy=(()=>{
 const types={
  strength:[3.5,'02054','Krafttraining · 8–15 Wdh.'],
  heavy:[5,'02052','Kreuzheben / Kniebeuge mit Last'],
  body:[3,'02056','Eigengewicht · allgemein'],
  moderate:[3.8,'02022','Eigengewicht · moderat'],
  light:[2.8,'02024','Rumpftraining · leicht'],
  fast:[7.5,'02020','Eigengewicht · intensiv'],
  run:[8.5,'12030','Laufen · ca. 8 km/h'],
  cycle:[6,'01220','Ergometer · 90–100 W'],
  elliptical:[5,'02048','Crosstrainer · moderat'],
  erg:[5,'02071','Rudergerät · unter 100 W'],
  stairs:[9.3,'02065','Treppensteiger · allgemein'],
  rope:[11,'02068','Seilspringen · allgemein']
 }
 const groups={
  strength:'press pull chest bench incline fly row drow ohp lateral front face curl ez triceps ext legcurl hack hip abduct adduct',
  heavy:'dead',body:'squat back calf bridge raise twist',moderate:'push dip chin lunges',
  light:'plank crunch side', fast:'climb',
  run:'run',cycle:'cycle',elliptical:'elliptic',erg:'erg',stairs:'stairs',rope:'rope'
 }
 const mapping=Object.fromEntries(Object.entries(groups).flatMap(([type,keys])=>keys.split(' ').map(k=>[k,type])))
 const infer=(e,i=-1)=>{
   const key=e.key||['press','pull','plank','chest','squat'][i]
   if(mapping[key])return mapping[key]
   const n=[e.name,e.gear,e.group].join(' ').toLowerCase()
   for(const [re,type] of [
     [/laufband|joggen|laufen/,'run'],[/ruderergometer|rudergerät/,'erg'],
     [/fahrrad|ergometer|radfahren/,'cycle'],[/crosstrainer/,'elliptical'],
     [/treppensteiger|stairmaster/,'stairs'],[/seilspring/,'rope'],[/stütz auf unterarm|unterarmstütz|seitstütz|plank|crunch/,'light'],
     [/liegestütz|klimmzug|klimmzüge|ausfallschritt/,'moderate'],[/kreuzheben/,'heavy'],[/körpergewicht/,'body']
   ])if(re.test(n))return type
   return e.time?'body':'strength'
 }
 function rate(type,kg,time,seconds=3){
   return types[type][0]*kg*(time?60:seconds)/3600
 }
 function apply(e,kg){
   e.mode=e.time?3:2
   e.rate=rate(e.type,kg,e.time,e.seconds)
   return e
 }
 function update(db,kg,cm){
   // Freeze known historical prices before updating the profile.
   for(const xs of Object.values(db.data))for(const x of xs){
     const old=db.ex[x.id]
     if(x.done&&!x.pricing&&old.rate!=null)x.pricing={rate:old.rate,mode:old.mode}
   }
   db.profile={kg,cm}
   db.ex.forEach((e,i)=>{
     e.auto??=e.rate==null
     e.type??=infer(e,i)
     e.seconds??=3
     if(e.auto)apply(e,kg)
   })
   // Fill previously unpriced completions once with the first available estimate.
   for(const xs of Object.values(db.data))for(const x of xs){
     const e=db.ex[x.id]
     if(x.done&&!x.pricing)x.pricing={rate:e.rate,mode:e.mode}
   }
 }
 return {types,mapping,infer,rate,apply,update}
})()
if(typeof module!=='undefined')module.exports=Energy
