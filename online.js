function onlinePanel({btn,ico,esc,matchId,onCreate,onRender}){
 const key='fitness-note.worker.v1'
 let config=null,modal='',result=null,info='',busy=false,controller
 try{config=JSON.parse(localStorage.getItem(key))}catch{}
 function valid(c){
   return /^https:\/\/fitness-note-api\.[a-z0-9-]+\.workers\.dev$/.test(c?.url)&&/^fn_[a-f0-9]{64}$/.test(c?.token)
 }
 function reset(){
   controller?.abort()
   controller=null;busy=false;modal='';result=null;info=''
 }
 function html(canvas,accept){
   const note=info?'<div role="status" class="notice">'+esc(info)+'</div>':''
   if(busy)return note+btn('aiCancel','Abbrechen','secondary')
   if(modal==='settings')return '<div class="line"><h2>KI-Zugang</h2><small>Nur die Adresse deines eigenen Workers verwenden. Kein OpenAI-Schlüssel.</small>'+
     '<label class="field">Worker-Adresse<input id="workerUrl" type="url" autocomplete="off" placeholder="https://fitness-note-api.…workers.dev" value="'+esc(config?.url||'')+'"></label>'+
     '<label class="field">Persönlicher Zugangscode<input id="workerToken" type="password" autocomplete="off" placeholder="fn_…" autocapitalize="off" spellcheck="false"></label>'+
     '<small>Der Zugangscode bleibt in diesem Browser gespeichert. Er ist im JSON-Export nicht enthalten.</small>'+note+
     btn('aiSave','Verbindung prüfen und speichern','primary')+btn('aiCancel','Zurück','secondary')+'</div>'
   if(modal==='confirm')return '<div class="line"><h2>Dieses Bild senden?</h2><small>Das angezeigte Bild geht als verkleinertes JPEG über '+esc(config.url)+' an OpenAI. Bitte keine unbeteiligten Personen abbilden. Die Anfrage kann Kosten verursachen. OpenAI kann Daten zur Missbrauchsüberwachung bis zu 30 Tage aufbewahren. Profil und Training bleiben lokal.</small>'+
     btn('aiSend','Foto senden und analysieren','primary')+btn('aiCancel','Abbrechen','secondary')+'</div>'
   const usable=valid(config)
   let out=note
   if(result&&result.match!=='unknown'){
     const i=matchId(result)
     out+='<div class="hero"><em class="label">KI-Vorschlag · bitte prüfen</em><h2>'+esc(result.exercise)+'</h2><small>'+esc([result.device,result.muscles].filter(Boolean).join(' · '))+'</small>'+
      (result.alternative?'<small>Alternative: '+esc(result.alternative)+'</small>':'')+'</div>'
     if(i==null)out+=btn('aiNew','Als neue Übung bearbeiten','primary')
   }

   out+=accept
   if(canvas)out+=btn(usable?'aiConfirm':'aiSettings',ico('sparkles')+(usable?' Mit OpenAI prüfen':' KI-Zugang einrichten'),'secondary')
   if(!canvas||usable)out+=btn('aiSettings',usable?'KI-Zugang ändern':'KI-Zugang einrichten','sel')
   return out
 }
 async function action(a,canvas,suggest){
   if(a==='aiCancel'){reset();onRender();return}
   if(busy)return
   if(a==='aiNew'&&result){onCreate(result);return}
   if(a==='aiSettings'||a==='aiConfirm'){
     modal=a==='aiSettings'?'settings':'confirm';info='';onRender();return
   }
   const setup=a==='aiSave'
   if(!setup&&(a!=='aiSend'||modal!=='confirm'||!canvas))return
   const c=setup?{url:document.getElementById('workerUrl').value.trim().replace(/\/$/,''),token:document.getElementById('workerToken').value.trim()}:config
   if(!valid(c)){alert('Bitte die vollständige Worker-Adresse und einen persönlichen fn_-Code eingeben.');return}
   const active=new AbortController()
   controller=active
   const timer=setTimeout(()=>active.abort(),32000)
   busy=true;info=setup?'Zugang wird geprüft …':'Bild wird analysiert …';onRender()
   try{
     const body=setup?null:await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.82))
     if(!setup&&(!body||body.size>750000))throw Error('size')
     const response=await fetch(c.url+(setup?'/check':'/analyze'),{
       method:'POST',redirect:'error',referrerPolicy:'no-referrer',credentials:'omit',
       headers:{Authorization:'Bearer '+c.token},body,signal:active.signal
     })
     const data=await response.json()
     if(active!==controller)return
     if(!response.ok)throw Error(data.error)
     if(setup){
       localStorage.setItem(key,JSON.stringify(c));config=c
       info='Worker verbunden · persönliches Tageslimit '+Number(data.quota)+'.'
     }else{
       result=data.result
       const id=matchId(result)
       suggest(id)
       info=result.match==='unknown'?'Keine sichere Zuordnung. Bitte manuell auswählen.':'Persönliches Restkontingent: '+Number(data.remaining)
     }
     modal=''
   }catch(e){
     info=({size:'Bild zu groß. Bitte ein anderes Foto wählen.',access:'Zugangscode ungültig oder gesperrt.',quota:'Tageslimit erreicht. Lokale Erkennung bleibt verfügbar.',provider:'OpenAI-Anfrage fehlgeschlagen. API-Schlüssel und Guthaben prüfen.',setup:'Worker unvollständig eingerichtet.'})[e.message]||'Keine Analyse möglich. Verbindung oder Worker prüfen.'
     if(!setup)modal=''
   }finally{
     clearTimeout(timer)
     if(controller===active){busy=false;controller=null;onRender()}
   }
 }
 return {reset,html,action,locked:()=>busy||!!modal}
}
