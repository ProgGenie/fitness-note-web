(()=>{
'use strict'
const {today,parse,weekday,shift,monday,month,move,range,preview,migrate}=Training
const root=document.getElementById('studio-fn'),main=root.querySelector('main'),nav=root.querySelector('nav')
const $=id=>document.getElementById(id)
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const ico=n=>Catalog.drawings.get(n)||'<i data-lucide="'+n+'" aria-hidden="true"></i>'
const btn=(a,t,c='',label='')=>'<button type="button" class="'+c+'" data-act="'+a+'" '+(label?'aria-label="'+esc(label)+'"':'')+'>'+t+'</button>'
const line=(a,b)=>'<div class="row line"><span>'+a+'</span><b>'+b+'</b></div>'
const row=(...parts)=>'<div class="row">'+parts.join('')+'</div>'
const field=(label,id,value,type='text',extra='')=>'<label class="field">'+label+'<input id="'+id+'" type="'+type+'" value="'+esc(value??'')+'" '+extra+'></label>'
const number=(label,id,v)=>field(label,id,v,'number','min="0" step="any" inputmode="decimal"')
const fmt=d=>parse(d).toLocaleDateString('de-DE',{day:'numeric',month:'short',year:'numeric'})
const num=n=>n.toLocaleString('de-DE',{maximumFractionDigits:2})
const days=['Mo','Di','Mi','Do','Fr','Sa','So'],periods=['Tag','Woche','Monat','Jahr']
const icons=['dumbbell','arrow-down-to-line','timer','move-horizontal','person-standing','bike','footprints','flame','activity','heart-pulse','mountain','target','zap','trophy','waves']
const genericCount=icons.length
icons.push(...Catalog.list.map(e=>e.icon))
const modes=['Pauschal je Übung','Pro Satz','Pro Wiederholung','Pro Minute']
const defaults=['Beinpresse','Latzug','Unterarmstütz','Brustpresse','Kniebeugen'].map((name,i)=>({
 name,icon:icons[i],v:[[3,12,100],[3,10,45],[3,45,0],[3,10,35],[3,15,0]][i],time:i===2,rate:null,mode:0
}))
const key='fitness-note.journal.v2'
let db,raw
try{
 raw=localStorage.getItem(key)
 db=raw?JSON.parse(raw):{ex:defaults,data:migrate(localStorage),goal:null}
 Catalog.merge(db,icons)
}catch{
 main.textContent='Lokale Daten sind nicht lesbar. Bitte den Browserspeicher prüfen. Es wurde nichts überschrieben.'
 return
}
const names=db.ex.map(e=>esc(e.name))
let date=today(),page=db.profile?0:10,period=1,pose=false,id=0,notice='',series=null,editIcon,back=3
const items=()=>db.data[date]||[]
const item=i=>items().find(x=>x.id===i)
const timeOf=x=>x.time??db.ex[x.id].time
const liftValues=x=>x.v[0]+' × '+x.v[1]+(timeOf(x)?' Sek.':' Wdh.')+(x.v[2]?' · '+num(x.v[2])+' kg':'')
let aiDraft=null,aiVector=null,VisionMemory
function matchId(r){
 if(r.match==='unknown')return null
 const i=db.ex.findIndex((e,j)=>(e.key||(j<5?Catalog.list[j].key:null))===r.match)
 if(i>=0)return i
 const byName=db.ex.findIndex(e=>e.name.toLowerCase()===r.exercise.toLowerCase())
 return byName>=0?byName:null
}
function onCreate(r,vector,remember){
 VisionMemory={remember}
 aiDraft={name:r.exercise.slice(0,60),gear:r.device.slice(0,50),group:r.muscles.slice(0,50),time:r.timed,v:[3,r.timed?30:10,0],auto:true,mode:0}
 aiDraft.type=Energy.infer(aiDraft)
 aiVector=vector
 editIcon=r.timed?'timer':'dumbbell'
 id=db.ex.length;page=6;back=2;customType=false;render()
}
const camera=cameraPanel({btn,ico,names,esc,matchId,onCreate,pose:()=>pose,onRender:()=>{if(page===2)render()},onSelect:i=>{id=i;page=5;render()}})
function save(change){
 const next=structuredClone(db)
 change(next)
 try{
   if(localStorage.getItem(key)!==raw)throw Error('Anderer Tab')
   const encoded=JSON.stringify(next)
   localStorage.setItem(key,encoded)
   raw=encoded;db=next
   names.splice(0,names.length,...db.ex.map(e=>esc(e.name)))
 }catch(e){throw Error(e.message==='Anderer Tab'?'Daten wurden in einem anderen Fenster geändert. Bitte neu laden.':'Lokaler Speicher voll oder gesperrt. Änderungen nicht gespeichert.')}
}
function kcal(x){
 const e=x.pricing||db.ex[x.id]
 if(e.rate==null)return null
 const [sets,count]=x.v
 return e.rate*[1,sets,sets*count,sets*count/60][e.mode]
}
const calories=x=>kcal(x)==null?'kcal offen – Wert fehlt':num(kcal(x))+' kcal'
function snapshot(x,ex){
 const e=ex[x.id]
 if(x.done&&e.rate!=null){x.time=e.time;x.pricing={rate:e.rate,mode:e.mode}}
 return x
}
const sum=list=>list.reduce((v,x)=>v+(kcal(x)??0),0)
function balance(){
 const list=items(),done=list.filter(x=>x.done),total=sum(done),target=db.goal??sum(list)
 const missing=list.filter(x=>kcal(x)==null).length
 const left=Math.max(0,target-total)
 const text=(!list.length&&!db.goal)?'Noch kein Tagesplan':missing&&db.goal==null&&list.every(x=>kcal(x)==null)?'Kalorienwerte fehlen':num(left)+' kcal offen'
 return {list,done,total,target,missing,text}
}
function finishMessage(x){
 const b=balance()
 notice=names[x.id]+' · '+calories(x)+'<br>'+num(b.total)+' kcal gesamt · '+b.text
}
function picker(){
 return row(btn('prev',ico('chevron-left'),'arrow','Zurück'),'<input class="date" id="date" aria-label="Datum auswählen" type="date" min="0001-01-01" max="9999-12-31" value="'+date+'">',btn('next',ico('chevron-right'),'arrow','Weiter'))
}
const details=e=>[e.group,e.gear].filter(Boolean).map(esc).join(' · ')
const searchBox=()=>'<input type="search" id="search" aria-label="Übung suchen" placeholder="Übung, Gerät oder Muskelgruppe"><small id="found"></small>'
const searchTag=i=>' data-search="'+esc([db.ex[i].name,db.ex[i].gear,db.ex[i].group].join(' ').toLowerCase())+'"'
function filterExercises(){
 const q=$('search').value.toLowerCase().trim().split(/\s+/)
 let count=0
 main.querySelectorAll('[data-search]').forEach(el=>{
   el.hidden=!q.every(term=>el.dataset.search.includes(term))
   if(!el.hidden)count++
 })
 $('found').textContent=count===1?'1 Übung':count+' Übungen'
}
function symbolButton(icon,i){
 const title=Catalog.list[i-genericCount]?.name||'Symbol '+(i+1)
 return btn('icon'+i,ico(icon),icon===editIcon?'active':'',title)
}
function exerciseRow(x,library=false){
 const i=x.id
 const check=btn('tick'+i,'<span class="'+(x.done?'done':'')+'">'+(x.done?ico('check'):'')+'</span>','tick',db.ex[i].name+(x.done?' wieder öffnen':' abhaken'))
 return '<div class="row lift"'+(library?searchTag(i):'')+'><div class="tile">'+ico(db.ex[i].icon)+'</div>'+
 btn('edit'+i,'<b>'+names[i]+'</b><small>'+(library?details(db.ex[i]):'')+'</small><small>'+liftValues(x)+'</small><small>'+(kcal(x)==null&&library?'':calories(x))+'</small>','text')+
 (library?btn('def'+i,ico('pencil'),'arrow','Bearbeiten: '+db.ex[i].name):date<=today()?check:ico('calendar-days'))+'</div>'
}
function dayView(){
 const b=balance(),percent=b.target>0?Math.min(100,Math.floor(b.total/b.target*100+1e-8)):0
 const week=days.map((day,i)=>{
   const d=shift(monday(date),i)
   return btn('day'+i,'<small>'+day+'</small>'+parse(d).getDate(),date===d?'picked':'',fmt(d)).replace('<button','<button style="--dot:'+(db.data[d]?.length?(date===d?'#202911':'var(--volt)'):'transparent')+'"')
 }).join('')
 return '<h1>'+(page?'Kalender':'Dein Training')+'</h1>'+picker()+'<div class="days">'+week+'</div>'+
 '<div class="row hero"><div><em class="label">'+(db.goal?'Tagesziel':'Tagesplan')+(b.target?' '+num(b.target)+' kcal':'')+' · '+b.done.length+'/'+b.list.length+' Übungen</em><h2>'+num(b.total)+' kcal</h2><small>'+b.text+'</small></div><div class="ring" style="background:conic-gradient(var(--volt) '+percent+'%,#3c4437 0)"><b>'+(b.target?percent+'%':'–')+'</b></div></div>'+
 (b.missing?'<small>'+b.missing+' ohne Kalorienwert. Summen enthalten nur bekannte Werte.</small>':'')+
 row('<h2>Übungen</h2>',btn('goal','Tagesziel','sel'))+
 b.list.map(x=>exerciseRow(x)).join('')+
 btn('nav3',ico('plus')+' Übung hinzufügen','primary')+
 btn('series',ico('calendar-days')+' Training verteilen','secondary')+
 btn('nav2',ico('scan-line')+' Foto erkennen','secondary')
}
function values(prefix,v,time){
 return row(number('Sätze',prefix+'0',v[0]),number(time?'Sek. je Satz':'Wdh. je Satz',prefix+'1',v[1]),number('Gewicht kg',prefix+'2',v[2]))
}
function readNumber(key,min=0,integer=false){
 const el=$(key),n=el.valueAsNumber
 if(!Number.isFinite(n)||n<min||n>1000000||(integer&&!Number.isInteger(n))){
   el.focus();throw Error('Bitte gültige Werte eingeben. Sätze und Wiederholungen müssen positive ganze Zahlen sein.')
 }
 return n
}
const readV=p=>[readNumber(p+'0',1,true),readNumber(p+'1',1,true),readNumber(p+'2')]
function profile(){
 const first=!db.profile
 return '<h1>'+(first?'Dein Startprofil':'Dein Profil')+'</h1>'+
 '<small>Dein Gewicht bestimmt die Kalorienvorschläge für alle Übungen. Du kannst einen Richtwert wählen oder dein genaues Gewicht eintragen.</small>'+
 '<div class="kg">'+[50,75,90].map(kg=>btn('kg'+kg,kg+' kg',db.profile?.kg===kg?'active':'')).join('')+'</div>'+
 row(number('Gewicht in kg','kg',db.profile?.kg),number('Größe in cm','cm',db.profile?.cm))+
 '<div class="hero"><em class="label">Persönliche Vorschläge</em><h2 id="profileExample">–</h2><small>Beispiel für 10 Minuten moderates Rudern am Gerät</small></div>'+
 '<small>Die MET-Schätzung verwendet Gewicht, Intensität und Zeit. Die Größe bleibt als Profilangabe gespeichert. Deine Angaben bleiben in diesem Browser.</small>'+
 (first?'<p>Für bisherige Trainings ohne Kalorienangabe wird das Startgewicht als Schätzung verwendet.</p>':'<p>Geändertes Gewicht gilt für offene und neue Übungen. Eigene Festwerte und abgeschlossene Trainings bleiben erhalten.</p>')+
 btn('saveProfile',first?'Profil speichern und starten':'Änderungen speichern','primary')+
 (first?'':btn('cancelProfile','Zurück','secondary'))
}
function profilePreview(){
 const kg=$('kg').valueAsNumber
 $('profileExample').textContent=kg>0?'ca. '+num(Energy.rate('erg',kg,true)*10)+' kcal':'–'
 main.querySelectorAll('.kg button').forEach(b=>b.classList.toggle('active',b.dataset.act==='kg'+kg))
}
function comparison(e,v){
 const [met,code,title]=Energy.types[e.type]
 const seconds=e.time?v[0]*v[1]:v[0]*v[1]*e.seconds
 const total=kg=>kg*met*seconds/3600
 return '<small>'+title+' · '+num(met)+' MET</small>'+
 '<div class="kg">'+[50,75,90].map(kg=>'<div class="'+(kg===db.profile.kg?'match':'')+'"><small>'+kg+' kg</small><b>'+num(total(kg))+'</b></div>').join('')+'</div>'+
 '<small>kcal für '+num(seconds/60)+' aktive Min.'+(e.time?'':' · '+num(e.seconds)+' Sek. je Wdh.')+'</small>'+
 '<small>Für '+num(db.profile.kg)+' kg etwa '+num(total(db.profile.kg))+' kcal.</small>'+
 '<details><summary>Berechnung und Quelle</summary><small>Bruttoverbrauch einschließlich Ruheumsatz. MET × kg × Stunden, ohne Satzpausen. Richtwerte für Aktivitätsgruppen, keine Messung. Zusatzgewicht und Körpergröße fließen nicht ein. <a href="https://pacompendium.com/" target="_blank" rel="noopener noreferrer">2024 Adult Compendium</a> · Code '+code+'</small></details>'
}
function autoEditor(e){
 const auto=e.auto!==false,type=e.type||Energy.infer(e,id)
 return '<label class="checkrow"><input id="auto" type="checkbox" '+(auto?'checked':'')+'>Automatisch mit Profilgewicht</label>'+
 '<section id="automatic"><label class="field">Aktivität und Intensität<select id="type">'+
 Object.entries(Energy.types).map(([k,t])=>'<option value="'+k+'" '+(type===k?'selected':'')+'>'+t[2]+'</option>').join('')+'</select></label>'+
 '<div id="tempo">'+number('Sekunden pro Wiederholung','seconds',e.seconds??3)+'</div><div id="compare"></div></section>'
}
function refreshEditor(){
 const time=$('time').checked
 $('automatic').hidden=!$('auto').checked
 $('manual').hidden=$('auto').checked
 $('tempo').hidden=time
 const values=[$('base0').valueAsNumber,$('base1').valueAsNumber]
 const seconds=$('seconds').valueAsNumber
 $('compare').innerHTML=values.every(n=>n>0)&&(time||seconds>0)?comparison({time,type:$('type').value,seconds},values):''
}
let customType=false
function entry(){
 const x=item(id)||{id,v:db.ex[id].v},e={...db.ex[id],time:timeOf(x)}
 return '<div class="row"><h1>'+names[id]+'</h1><div class="tile">'+ico(e.icon)+'</div></div><small>'+details(e)+'</small><small>'+fmt(date)+'</small>'+values('v',x.v,e.time)+
 '<div class="hero"><em class="label">Geschätzter Verbrauch</em><h2 id="estimate">'+calories(x)+'</h2><small>'+(x.pricing?'Beim Abschluss gespeichert':e.auto?'Automatisch · '+num(db.profile.kg)+' kg':'Eigene Vorgabe')+'</small></div><div id="entryCompare">'+comparison(e,x.v)+'</div>'+
 (date<=today()?btn('finish',ico('check')+' Als erledigt eintragen','primary'):'')+
 btn('save',item(id)?'Werte aktualisieren':'Einplanen',date>today()?'primary':'secondary')+
 btn('def'+id,ico('pencil')+' Übung bearbeiten','secondary')
}
function definition(){
 const e=db.ex[id]||aiDraft||{name:'',v:[3,10,0],time:false,rate:null,mode:0}
 return '<h1>'+(db.ex[id]?'Übung bearbeiten':'Neue Übung')+'</h1>'+
 field('Name','name',e.name,'text','maxlength="60" placeholder="z. B. Rudern"')+
 row(field('Muskelgruppe','group',e.group,'text','maxlength="50"'),field('Gerät','gear',e.gear,'text','maxlength="50"'))+
 '<small>Symbol</small><div class="icons">'+icons.slice(0,genericCount).map(symbolButton).join('')+'</div>'+
 '<details '+(Catalog.drawings.has(editIcon)?'open':'')+'><summary>42 Übungssymbole</summary><div class="icons">'+icons.slice(genericCount).map((icon,i)=>symbolButton(icon,i+genericCount)).join('')+'</div></details>'+
 '<label class="checkrow"><input type="checkbox" id="time" '+(e.time?'checked':'')+' >Dauer in Sekunden statt Wiederholungen</label><small id="unitNote"></small>'+
 '<small>Vorgaben für neue Einträge</small>'+values('base',e.v,e.time)+
 autoEditor(e)+'<section id="manual">'+number('Eigener Kalorienwert','rate',e.auto?null:e.rate)+
 '<label class="field">Berechnung<select id="mode">'+modes.map((m,i)=>'<option value="'+i+'" '+(e.mode===i?'selected':'')+'>'+m+'</option>').join('')+'</select></label>'+
 '<small>Pro Minute gilt für Zeitübungen, pro Wiederholung für Zählübungen. Bereits erfasste Kalorien bleiben erhalten.</small></section>'+
 (aiVector?'<label class="checkrow"><input type="checkbox" id="learnNew" checked>Gerätemerkmale lokal merken</label>':'')+
 btn('storeDef','Speichern','primary')+btn('cancelDef','Zurück','secondary')
}
function optionRow(e,i){
 const x=series.selected.find(x=>x.id===i)
 return '<div class="line" '+(x?'':searchTag(i))+'><label class="checkrow"><input type="checkbox" id="pick'+i+'" '+(x?'checked':'')+'>'+ico(e.icon)+names[i]+'</label><div id="values'+i+'" '+(x?'':'hidden')+'>'+values('r'+i+'_',x?.v||e.v,e.time)+'</div></div>'
}
function seriesForm(){
 return '<h1>Training verteilen</h1><small>Wähle die Übungen für alle Termine. Die Auswahl des Tages ist vorbelegt.</small>'+
 '<div id="selected">'+db.ex.map((e,i)=>series.selected.some(x=>x.id===i)?optionRow(e,i):'').join('')+'</div>'+
 '<details '+(series.selected.length?'':'open')+'><summary>Übungen auswählen</summary>'+searchBox()+'<div id="available">'+db.ex.map((e,i)=>series.selected.some(x=>x.id===i)?'':optionRow(e,i)).join('')+'</div></details>'+
 '<h2 style="margin-top:18px">Zeitraum</h2>'+row(btn('quarter','Letzte 3 Monate','choice compact'),btn('year','Vorjahr','choice compact'))+
 row(field('Von','from',series.from,'date'),field('Bis einschließlich','to',series.to,'date'))+
 '<div class="strip">'+days.map((d,i)=>'<label>'+d+'<input type="checkbox" id="dow'+i+'" '+(series.days.includes(i)?'checked':'')+'></label>').join('')+'</div>'+
 '<label class="field">Einträge<select id="status"><option value="done" '+(series.done?'selected':'')+'>Als erledigt nachtragen</option><option value="plan" '+(!series.done?'selected':'')+'>Als geplant eintragen</option></select></label>'+
 '<small>Erledigte Trainings sind bis einschließlich heute möglich. Gleiche Übungen am selben Tag werden übersprungen.</small>'+btn('preview','Vorschau anzeigen','primary')
}
function review(){
 const added=series.rows.reduce((a,r)=>a+r.add.length,0)
 const skipped=series.rows.length*series.selected.length-added
 return '<h1>Vorschau</h1><small>'+fmt(series.from)+' – '+fmt(series.to)+'</small><div class="hero"><em class="label">'+(series.done?'Erledigt':'Geplant')+'</em><h2>'+series.rows.length+' Termine</h2><small>'+added+' neue Übungseinträge · '+skipped+' bereits vorhanden</small></div>'+
 series.selected.map(x=>line(names[x.id],liftValues(x))).join('')+
 (added?btn('apply',added+' Einträge speichern','primary'):'')+btn('revise','Auswahl ändern','secondary')+
 '<details open><summary>Alle Termine prüfen</summary>'+series.rows.map(r=>line(days[weekday(r.day)]+' '+fmt(r.day),r.add.length+' neu'+(r.skipped?' · '+r.skipped+' übersprungen':''))).join('')+'</details>'
}
function stats(){
 const [from,to]=range(date,period)
 const entries=Object.entries(db.data).filter(([d])=>from<=d&&d<=to).sort(([a],[b])=>b.localeCompare(a))
 const log=entries.map(([d,xs])=>[d,xs.filter(x=>x.done)]).filter(([,xs])=>xs.length)
 const done=log.flatMap(([,xs])=>xs),missing=done.filter(x=>kcal(x)==null).length
 const max=Math.max(1,...log.map(([,xs])=>sum(xs)))
 return '<h1>Statistik</h1>'+row(...periods.map((t,i)=>btn('period'+i,t,'choice compact '+(period===i?'sel':''))))+
 '<br>'+picker()+'<div class="hero"><em class="label">'+fmt(from)+(period?' – '+fmt(to):'')+'</em><h2>'+num(sum(done))+' kcal</h2><small>'+log.length+' Trainingstage · '+done.length+' Übungen · '+done.reduce((a,x)=>a+x.v[0],0)+' Sätze</small></div>'+
 '<small>Geschätzter Verbrauch erledigter Übungen.'+(missing?' '+missing+' ohne Angabe fehlen in der Summe.':'')+'</small>'+
 '<details><summary>Alle Zeiträume für '+fmt(date)+'</summary>'+periods.map((t,i)=>{
   const [a,b]=range(date,i)
   return line(t,num(sum(Object.entries(db.data).filter(([d])=>d>=a&&d<=b).flatMap(([,xs])=>xs.filter(x=>x.done))))+' kcal')
 }).join('')+'</details>'+
 line('Wiederholungen',num(done.filter(x=>!timeOf(x)).reduce((a,x)=>a+x.v[0]*x.v[1],0)))+
 line('Dauer der Zeitübungen',num(done.filter(x=>timeOf(x)).reduce((a,x)=>a+x.v[0]*x.v[1],0))+' Sek.')+
 line('Bewegtes Gewicht',num(done.filter(x=>!timeOf(x)).reduce((a,x)=>a+x.v[0]*x.v[1]*x.v[2],0))+' kg')+
 '<h2 style="margin:18px 0">Verlauf</h2>'+log.map(([d,xs])=>btn('log'+d,row(fmt(d),'<b>'+num(sum(xs))+' kcal</b>')+'<div class="meter"><i style="width:'+100*sum(xs)/max+'%"></i></div>','history')).join('')+
 (log.length?'':'<small>Keine erledigten Übungen im Zeitraum.</small>')+btn('export','JSON exportieren','secondary')
}
function limitUnits(){
 const time=$('time').checked
 $('mode').options[2].disabled=time
 $('mode').options[3].disabled=!time
}
function render(){
 root.querySelector('header small').innerHTML=page===10?'Profil':btn('profile',ico('user-round')+num(db.profile.kg)+' kg','profile','Profil bearbeiten')
 let html
 if(page<2)html=dayView()
 if(page===2)html=camera.html(pose)
 if(page===3)html='<h1>Übungen</h1><small>Für '+fmt(date)+' auswählen oder mit dem Stift bearbeiten.</small>'+btn('new',ico('plus')+' Neue Übung','primary')+searchBox()+db.ex.map((e,id)=>exerciseRow({id,v:e.v},true)).join('')
 if(page===4)html=stats()
 if(page===5)html=entry()
 if(page===6)html=definition()
 if(page===7)html=seriesForm()
 if(page===8)html=review()
 if(page===10)html=profile()
 if(page===9)html='<h1>Tagesziel</h1><small>Leer lassen für die Summe der geplanten Übungen. Ein fester Wert gilt für alle Tage.</small>'+number('Eigenes Tagesziel in kcal','goal',db.goal)+btn('saveGoal','Speichern','primary')
 main.innerHTML=(notice?'<div role="status" class="notice">'+notice+'</div>':'')+html
 if(page===2)camera.attach()
 if(page===6){limitUnits();refreshEditor()}
 if(page===10)profilePreview()
 nav.hidden=page===10
 if($('search'))filterExercises()
 nav.innerHTML=['Heute','Plan','Erkennen','Übungen','Statistik'].map((t,i)=>btn('nav'+i,ico(['house','calendar-days','scan-line','dumbbell','chart-no-axes-column'][i])+(i===2?'':t),i===2?'cam':page===i?'sel':'',t)).join('')
 globalThis.lucide?.createIcons({attrs:{width:20,height:20}})
}
main.oninput=e=>{
 if(e.target.id==='search')filterExercises()
 if(page===10)profilePreview()
 if(page===6){
   if(e.target.id==='type')customType=true
   if(!db.ex[id]&&!customType&&['name','group','gear','time'].includes(e.target.id)){
     $('type').value=Energy.infer({name:$('name').value,gear:$('gear').value,group:$('group').value,time:$('time').checked})
   }
   refreshEditor()
 }
 if(page===5){
   try{
     const v=readV('v')
     $('estimate').textContent=calories({...item(id),id,v})
     $('entryCompare').innerHTML=comparison({...db.ex[id],time:item(id)?.time??db.ex[id].time},v)
   }catch{$('estimate').textContent='–'}
 }
}
main.onchange=e=>{
 const el=e.target
 if(el.id==='date'&&el.value&&el.validity.valid){date=el.value;notice='';if(page<2)page=1;render()}
 if(el.id.startsWith('pick')){
   const i=el.id.slice(4),entry=el.closest('.line')
   $('values'+i).hidden=!el.checked
   if(el.checked){
     entry.removeAttribute('data-search')
     $('selected').append(entry)
   }else{
     entry.dataset.search=[db.ex[i].name,db.ex[i].gear,db.ex[i].group].join(' ').toLowerCase()
     $('available').prepend(entry)
   }
   filterExercises()
 }
 if(el.id==='time'){
   $('base1').parentNode.firstChild.textContent=el.checked?'Sek. je Satz':'Wdh. je Satz'
   const seconds=$('seconds').valueAsNumber||3
   const factor=el.checked?seconds:1/seconds
   $('base1').value=Math.max(1,Math.round($('base1').valueAsNumber*factor))
   if(Number($('mode').value)>=2){
     $('mode').value=el.checked?'3':'2'
     if($('rate').value!=='')$('rate').value=Number(($('rate').valueAsNumber*(el.checked?60/seconds:seconds/60)).toFixed(6))
   }
   $('unitNote').textContent=db.ex[id]&&db.ex[id].time!==el.checked?'Die neue Vorgabe je Satz gilt auch für offene Pläne. Erledigte Einträge behalten ihre Einheit.':''
   limitUnits()
   refreshEditor()
 }
}
function selectDay(d){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||d.startsWith('0000'))throw Error('Datum außerhalb des Kalenderbereichs.')
 date=d
 if(page!==4)page=1
}
function act(a){
 if(a.startsWith('nav')||a==='profile'||a==='cancelDef'||a==='new'||a.startsWith('def')){aiDraft=null;aiVector=null}
 const i=Number(a.match(/\d+$/)?.[0])
 if(a==='profile'){camera.reset();page=10}
 else if(a==='cancelProfile'){date=today();page=0}
 else if(a==='saveProfile'){
   const kg=$('kg').valueAsNumber,cm=$('cm').valueAsNumber
   if(!(kg>0&&kg<1000&&cm>0&&cm<400))throw Error('Bitte Gewicht in kg und Körpergröße in cm prüfen.')
   save(next=>Energy.update(next,kg,cm))
   page=0;date=today()
 }
 else if(a.startsWith('nav')){camera.reset();page=i;if(i===0)date=today()}
 else if(a==='prev'||a==='next')selectDay(move(date,page===4?period:1,a==='prev'?-1:1))
 else if(a.startsWith('day'))selectDay(shift(monday(date),i))
 else if(a.startsWith('log')){page=1;selectDay(a.slice(3))}
 else if(a.startsWith('period'))period=i
 else if(a.startsWith('tick')){
   if(date>today())throw Error('Ein zukünftiges Training kann nur geplant werden.')
   save(next=>{
     const x=next.data[date].find(x=>x.id===i)
     x.done=!x.done
     if(!x.done&&timeOf(x)===next.ex[i].time)x.pricing=null
     else if(!x.pricing)snapshot(x,next.ex)
   })
   if(item(i).done)finishMessage(item(i))
 }
 else if(a==='pose'||a==='device'){camera.reset();pose=a==='pose'}
 else if(a.startsWith('edit')){id=i;page=5}
 else if(a==='new'||a.startsWith('def')){
   customType=false;back=page;id=a==='new'?db.ex.length:i
   editIcon=db.ex[id]?.icon||icons[0];page=6
 }
 else if(a==='cancelDef')page=back
 else if(a==='storeDef'){
   const name=$('name').value.trim(),time=$('time').checked,mode=Number($('mode').value)
   if(!name)throw Error('Bitte einen Namen eingeben.')
   if(db.ex.some((e,j)=>j!==id&&e.name.toLowerCase()===name.toLowerCase()))throw Error('Dieser Name ist bereits vergeben.')
   if((time&&mode===2)||(!time&&mode===3))throw Error('Bitte die Berechnung passend zur Dauer oder zu Wiederholungen wählen.')
   const auto=$('auto').checked,rate=auto?null:readNumber('rate')
   const type=$('type').value,seconds=auto&&!time?readNumber('seconds',0.01):($('seconds').valueAsNumber||3)
   const v=readV('base')
   save(next=>{
     const old=next.ex[id]
     if(old&&old.time!==time){
       for(const xs of Object.values(next.data))for(const x of xs){
         if(x.id!==id)continue
         if(x.done){x.time??=old.time; x.pricing??={rate:old.rate,mode:old.mode}}
         else {x.time=time;x.v[1]=v[1];x.pricing=null}
       }
     }
     next.ex[id]={...next.ex[id],name,time,mode,rate,auto,type,seconds,icon:editIcon,v,group:$('group').value.trim(),gear:$('gear').value.trim()}
     if(auto)Energy.apply(next.ex[id],next.profile.kg)
     for(const xs of Object.values(next.data)){
       for(const x of xs)if(x.id===id&&x.done&&!x.pricing)snapshot(x,next.ex)
     }
   })
   if(aiVector&&$('learnNew')?.checked){
     try{VisionMemory.remember(aiVector,id)}catch{alert('Übung gespeichert. Gerätemerkmale konnten nicht gespeichert werden.')}
   }
   aiDraft=null;aiVector=null
   if(item(id)?.done&&timeOf(item(id))!==time){
     page=3;notice='Einheit für neue Trainings geändert. Erledigte Trainings bleiben unverändert.'
   }else{page=5;notice='Übung gespeichert. Werte für '+fmt(date)+' prüfen.'}
 }
 else if(a==='finish'||a==='save'){
   const v=readV('v')
   if(a==='finish'&&date>today())throw Error('Datum liegt in der Zukunft.')
   save(next=>{
     const xs=next.data[date]??=[]
     let x=xs.find(x=>x.id===id)
     if(!x){x={id,done:false};xs.push(x)}
     x.v=v
     if(a==='finish')x.done=true
     if(!x.pricing)snapshot(x,next.ex)
   })
   page=date===today()?0:1
   if(item(id).done)finishMessage(item(id))
 }
 else if(a==='goal')page=9
 else if(a==='saveGoal'){
   const goal=$('goal').value===''?null:readNumber('goal',0.01)
   save(next=>{next.goal=goal});page=1
 }
 else if(a==='series'){
   series={selected:items().map(x=>({id:x.id,v:[...(timeOf(x)===db.ex[x.id].time?x.v:db.ex[x.id].v)]})),days:[weekday(date)],from:date,to:date,done:date<today()}
   page=7
 }
 else if(a==='preview'){
   const selected=db.ex.flatMap((e,id)=>$('pick'+id).checked?[{id,v:readV('r'+id+'_')}]:[])
   const from=$('from').value,to=$('to').value,done=$('status').value==='done'
   const weekdays=days.flatMap((_,i)=>$('dow'+i).checked?[i]:[])
   if(from.length!==10||to.length!==10)throw Error('Bitte zwei gültige Datumsangaben eingeben.')
   const rows=preview(db.data,selected,from,to,weekdays)
   if(done&&rows.some(r=>r.day>today()))throw Error('Bitte für künftige Termine „Als geplant eintragen“ auswählen.')
   series={selected,from,to,done,days:weekdays,rows};page=8
 }
 else if(a==='revise')page=7
 else if(a==='apply'&&page===8){
   save(next=>{
     for(const {day,add} of series.rows){
       const xs=next.data[day]??=[]
       for(const x of add)xs.push(snapshot({id:x.id,v:[...x.v],done:series.done},next.ex))
     }
   })
   const added=series.rows.filter(r=>r.add.length)
   date=added[0].day;page=1
   notice='Training an '+added.length+' Tagen '+(series.done?'nachgetragen.':'geplant.')
   series=null
 }
 else if(a==='export'){
   const link=document.createElement('a')
   link.href=URL.createObjectURL(new Blob([JSON.stringify({version:2,...db,profile:undefined},null,2)],{type:'application/json'}))
   link.download='fitness-note-'+today()+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
 }
}
root.onclick=e=>{
 const button=e.target.closest('button'),a=button?.dataset.act
 if(!a)return
 if(a.startsWith('ai')||['camera','library','accept','correct'].includes(a)){camera.action(a);return}
 if(a.startsWith('kg')){$('kg').value=a.slice(2);profilePreview();return}
 if(a.startsWith('icon')){
   editIcon=icons[Number(a.slice(4))]
   main.querySelectorAll('.icons button').forEach(b=>b.classList.toggle('active',b===button))
   return
 }
 if(a==='quarter'||a==='year'){
   const y=parse(today()).getFullYear()-1
   $('from').value=a==='year'?y+'-01-01':month(today(),-3)
   $('to').value=a==='year'?y+'-12-31':today()
   $('status').value='done';return
 }
 const old=page
 try{
   notice='';act(a);render()
   if(page!==old||notice)window.scrollTo(0,0)
 }catch(error){alert(error.message)}
}
render()
})()
