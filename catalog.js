// Stable keys, independent of the order of the personal library.
// Name, focus, equipment, example reps (negative = seconds), head, pose, apparatus.
const Catalog=(()=>{
const stand='M24 13V27L16 42M24 27L32 42'
const sit='M18 12V28H33L36 42'
const squat='M19 13L26 27H12L10 41H16'
const flat='M11 28H32L39 40'
const bench='M5 32H33M9 33V42M30 33V42'
const seat='M12 16V33H29M20 33V43'
const bar='M8 10H40M11 6V14M37 6V14'
const plate='M5 32H43M9 26V38M39 26V38'
const bike='M9 31a6 6 0 1 0 .1 0M38 31a6 6 0 1 0 .1 0M9 37L18 24L24 37H9M24 37L34 23L38 37'
const rows=[
['press','Beinpresse','Beine','Beinpresse',12,'9 20','M13 25L20 35L25 20L35 25','M4 23L15 40H38M30 17L39 29M34 22L44 10'],
['pull','Latzug','Rücken','Latzug',10,'22 15','M22 20V32H34L36 43M22 22L10 18V10M22 22L34 18V10','M5 9H39M22 9V3M13 36H28M18 36V44'],
['plank','Unterarmstütz','Rumpf','Körpergewicht',-45,'7 19','M13 21L29 25L43 31V35M14 22V33H5','M4 38H44'],
['chest','Brustpresse','Brust','Brustpresse',10,'18 6',sit+'M18 16H35',seat+'M35 10V21L42 33V42'],
['squat','Kniebeugen','Beine','Körpergewicht',15,'17 8',squat+'M19 16H4','M5 45H40'],
['bench','Bankdrücken','Brust','Langhantel',10,'6 27',flat+'M15 28V10M28 28V10',bench+bar],
['incline','Schrägbankdrücken','Brust','Kurzhanteln',10,'8 17','M12 21L26 32H36L40 42M16 24V9M27 29V13','M5 21L21 36H37M20 36V43M11 8H21M23 12H32'],
['fly','Butterfly','Brust','Butterfly-Maschine',12,'24 9',stand+'M24 16L13 22H5M24 16L35 22H43','M6 14V27M42 14V27M16 31H32'],
['push','Liegestütze','Brust','Körpergewicht',12,'7 11','M13 14L29 23L43 32V36M14 15V35H8','M4 39H44'],
['dip','Dips','Trizeps','Dip-Station',10,'22 6','M22 12L25 28L33 38H19M22 15L12 20L16 28M23 15L34 20L31 28','M5 28H17M30 28H43M8 28V43M40 28V43'],
['chin','Klimmzüge','Rücken','Klimmzugstange',8,'24 12','M24 18V31L18 42M24 31L30 42M24 20L12 17V6M24 20L36 17V6','M4 5H44'],
['row','Rudern am Kabel','Rücken','Kabelzug',12,'9 11','M11 17L15 33L29 29L39 36M12 20L24 24L32 20','M32 20H44V40H6M36 32L40 39'],
['drow','Einarmiges Rudern','Rücken','Kurzhantel',10,'7 11','M12 15L31 21L38 40M14 16L10 32M21 19L27 25L21 31','M4 35H20M8 35V42M15 31H27M16 28V34M26 28V34'],
['dead','Kreuzheben','Rücken','Langhantel',8,'13 9','M17 14L32 24L23 32L26 43M18 15V32M26 20V32',plate],
['back','Rückenstrecker','Rücken','Rückenstrecker',12,'6 9','M11 13L26 25L42 40M13 15L12 24L22 18','M20 26L30 35M25 31L15 43H44M37 43L44 36'],
['ohp','Schulterdrücken','Schultern','Kurzhanteln',10,'24 10',stand+'M24 17H10V6M24 17H38V6','M4 5H16M32 5H44M6 3V8M42 3V8'],
['lateral','Seitheben','Schultern','Kurzhanteln',12,'24 7',stand+'M5 16H43','M5 12V20M43 12V20'],
['front','Frontheben','Schultern','Hantelscheibe',12,'17 7','M17 13V28L14 42M17 28L22 42M17 16H34','M38 10a6 6 0 1 0 .1 0'],
['face','Face Pulls','Schultern','Kabelzug',12,'15 8','M15 14L20 29L15 42M20 29L28 42M16 17L29 19L22 11','M23 11L43 6V43'],
['curl','Bizepscurls','Bizeps','Kurzhanteln',12,'24 7',stand+'M24 15L13 24L9 15M24 15L35 24L39 15','M4 14H14M34 14H44'],
['ez','SZ-Curls','Bizeps','SZ-Stange',10,'24 7',stand+'M24 16L12 23L16 17M24 16L36 23L32 17','M4 16H12L18 19L24 16L30 19L36 16H44M7 12V20M41 12V20'],
['triceps','Trizepsdrücken','Trizeps','Kabelzug',12,'15 8','M16 14L13 28L9 42M13 28L22 42M16 16L21 24L30 31','M25 31H36M30 31L40 5H44V43'],
['ext','Beinstrecker','Beine','Beinstrecker',12,'18 6','M18 12V28H31L43 23M18 16L23 26',seat+'M38 19L42 29M40 27L32 42'],
['legcurl','Beinbeuger','Beine','Beinbeuger',12,'6 26','M12 27H32L39 13M14 27L8 38',bench+'M34 11L44 15M43 14V41'],
['calf','Wadenheben','Waden','Stufe',15,'21 7','M21 13V28L18 38L24 42M21 28L28 38L34 42M21 16H37','M19 45H41V7'],
['lunges','Ausfallschritte','Beine','Körpergewicht',10,'21 7','M21 13V25H35V41H42M21 25L13 37L4 32M12 21L21 16L29 22','M4 45H44'],
['hack','Hackenschmidt-Kniebeuge','Beine','Hackenschmidt-Maschine',10,'33 8','M30 13L22 26L10 20L15 37M29 15L21 13','M42 4L20 44M6 39H24M25 7L38 14'],
['hip','Hip Thrust','Gesäß','Langhantel',12,'5 21','M11 24H34L39 40M13 24L19 18L25 23','M3 29H15M8 29V42M21 23H32M23 18V28M30 18V28'],
['bridge','Glute Bridge','Gesäß','Körpergewicht',12,'6 36','M12 36L25 25L33 23L40 38M12 36H24','M3 42H45'],
['abduct','Abduktion','Gesäß','Abduktorenmaschine',15,'24 7','M24 13V25L10 30L6 42M24 25L38 30L42 42','M14 19H4L8 15M4 19L8 23M34 19H44L40 15M44 19L40 23M18 31H30'],
['adduct','Adduktion','Beine','Adduktorenmaschine',15,'24 7','M24 13V26L18 30V42M24 26L30 30V42','M3 19H15L11 15M15 19L11 23M45 19H33L37 15M33 19L37 23M13 32H35'],
['crunch','Crunches','Rumpf','Körpergewicht',15,'8 18','M12 23L22 35L32 22L42 35M13 25L20 19L13 16','M4 40H44'],
['side','Seitstütz','Rumpf','Körpergewicht',-30,'10 16','M15 20L30 29L43 37M15 20V36H8M15 20L22 4','M4 41H44'],
['raise','Beinheben','Rumpf','Körpergewicht',12,'6 33','M12 34H27L35 9M27 34L43 12M13 34L21 29','M4 39H44'],
['twist','Russian Twist','Rumpf','Medizinball',16,'14 9','M16 15L23 34L32 23L43 30M17 18L8 28','M8 25a6 6 0 1 0 .1 0M12 40H40'],
['climb','Mountain Climbers','Rumpf','Körpergewicht',-30,'7 12','M13 15L29 19L43 35M13 15V35H7M29 19L18 28L31 35','M4 40H44'],
['run','Laufband','Ausdauer','Laufband',-600,'27 6','M25 12L19 25L30 29L35 39M19 25L12 34L4 30M23 16L14 13L10 20M23 16L32 21L38 14','M3 43H43V15H36'],
['cycle','Fahrradergometer','Ausdauer','Ergometer',-600,'27 7','M24 12L17 23L28 26L24 36M24 13L30 20L35 20',bike],
['elliptic','Crosstrainer','Ausdauer','Crosstrainer',-600,'22 6','M22 12V24L12 37M22 24L32 28L37 36M22 15L12 19M22 15L34 13','M4 40L42 39M12 37L10 7M37 36L33 5'],
['erg','Ruderergometer','Ausdauer','Rudergerät',-300,'9 12','M12 17L19 32L30 26L38 34M14 20L22 23H29','M3 38H44M29 23L40 29M40 23a6 6 0 1 0 .1 0M12 35H23'],
['stairs','Treppensteiger','Ausdauer','Stairmaster',-300,'22 6','M22 12L18 25L11 39M18 25L29 22V32M21 15L31 18L37 12','M4 43H19V36H34V26H44V9'],
['rope','Seilspringen','Ausdauer','Springseil',-60,'24 11','M24 17V30L17 38M24 30L31 38M24 19L10 24M24 19L38 24','M10 24Q-2 2 24 2Q50 2 38 24M12 43H36']
]
const list=rows.map(([key,name,group,gear,reps])=>({key,name,group,gear,icon:'fit-'+key,v:[reps< -60?1:3,Math.abs(reps),0],time:reps<0,rate:null,mode:0}))
const drawings=new Map(rows.map(([key,name,group,gear,reps,head,body,equipment])=>{
 const [x,y]=head.split(' ')
 return ['fit-'+key,'<svg aria-hidden="true" class="figure" viewBox="0 0 48 48" fill="none" stroke-linecap="round" stroke-linejoin="round"><path stroke="var(--volt)" stroke-width="2.6" d="'+equipment+'"/><path stroke="currentColor" stroke-width="3.5" d="'+body+'"/><circle fill="currentColor" cx="'+x+'" cy="'+y+'" r="4"/></svg>']
}))
function merge(db,oldIcons){
 if(db.catalog===1)return
 list.forEach((base,i)=>{
   const existing=i<5?db.ex[i]:db.ex.find(x=>x.name.toLowerCase()===base.name.toLowerCase())
   if(!existing){db.ex.push(structuredClone(base));return}
   existing.group??=base.group
   existing.gear??=base.gear
   if(i<5&&existing.icon===oldIcons[i])existing.icon=base.icon
 })
 db.catalog=1
}
return {list,drawings,merge}
})()
if(typeof module!=='undefined')module.exports=Catalog
