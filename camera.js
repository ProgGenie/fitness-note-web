function cameraPanel({btn,ico,names,pose,onSelect,onRender}){
  let pending=false, suggestion=null, canvas=null, vector=null, message='', revision=0
  const reset=()=>{revision++;suggestion=null;canvas=null;vector=null;message=''}
  function html(isPose){
    const ready=suggestion!==null
    return '<h1>Erkennen</h1><div class="row">'+btn('device','Gerät','choice '+(!isPose?'sel':''))+btn('pose','Körperhaltung','choice '+(isPose?'sel':''))+'</div>'+
    '<div class="view" id="preview">'+(canvas?'':ico(isPose?'person-standing':'camera'))+'</div>'+
    '<small role="status">'+(message||(isPose?'Unterarmstütz oder Kniebeuge von der Seite aufnehmen. Den ganzen Körper zeigen.':'Gerät allein und möglichst immer aus demselben Winkel aufnehmen. Beim ersten Mal die Übung zuordnen.'))+'</small>'+
    (ready?btn('accept',names[suggestion]+' auswählen','primary'):'')+
    (vector?'<label class="row line"><span>Bildmerkmale auf diesem Gerät merken</span><input type="checkbox" id="learn" '+(ready?'':'checked')+'></label>':'')+
    (canvas&&!pending?'<label class="row line">Übung<select id="correction" style="font-size:16px;max-width:65%;height:44px">'+names.map((n,i)=>'<option value="'+i+'" '+(i===suggestion?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'+btn('correct','Auswahl übernehmen','secondary'):'')+
    (pending?'':btn('camera',ico('camera')+' Foto aufnehmen','primary')+btn('library','Aus Fotos wählen','secondary'))+
    '<small>Analyse auf diesem Gerät. Die App speichert und versendet keine Fotos.</small>'
  }
  function attach(){
    if(canvas) document.getElementById('preview')?.replaceChildren(canvas)
  }
  async function load(file){
    if(!file || pending) return
    reset()
    const token=revision
    pending=true
    message='Foto wird lokal analysiert … Beim ersten Mal wird das Modell geladen.'
    onRender()
    const url=URL.createObjectURL(file)
    try{
      const image=new Image()
      image.src=url
      await image.decode()
      if(token!==revision)return
      const scale=Math.min(1,1024/Math.max(image.naturalWidth,image.naturalHeight))
      canvas=document.createElement('canvas')
      canvas.width=Math.round(image.naturalWidth*scale)
      canvas.height=Math.round(image.naturalHeight*scale)
      canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height)
      attach()
      const lib=await import('./vision.mjs')
      if(token!==revision)return
      const result=await lib.analyze(canvas,pose())
      if(token!==revision)return
      vector=result.vector
      suggestion=vector?lib.nearest(vector):result.id
      message=suggestion!==null?'Vorschlag prüfen und bestätigen.':vector?'Kein eindeutiger Treffer. Welche Übung gehört zu diesem Gerät?':result.found?'Haltung unklar. Bitte seitlich aufnehmen oder Übung auswählen.':'Keine Person erkannt. Bitte den ganzen Körper zeigen.'
    }catch(error){
      if(token===revision)message=canvas?'Analyse nicht verfügbar. Internet und lokalen Speicher prüfen oder manuell auswählen.':'Bild nicht lesbar. Bitte ein JPEG oder PNG auswählen.'
    }finally{
      URL.revokeObjectURL(url)
      pending=false
      onRender()
    }
  }
  for(const id of ['camera','library']){
    const input=document.getElementById(id)
    input.onchange=()=>{const file=input.files[0];input.value='';load(file)}
  }
  async function action(a){
    if(a==='camera'||a==='library'){document.getElementById(a).click();return}
    const id=a==='accept'?suggestion:Number(document.getElementById('correction').value)
    if(vector&&document.getElementById('learn')?.checked){
      try{(await import('./vision.mjs')).remember(vector,id)}
      catch{message='Merkmale konnten nicht gespeichert werden. Haken entfernen und erneut bestätigen.';onRender();return}
    }
    reset()
    onSelect(id)
  }
  return {reset,html,attach,action}
}
