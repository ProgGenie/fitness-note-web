import {FilesetResolver, ImageEmbedder, PoseLandmarker} from './assets/vision_bundle.mjs'

let runtime, current
async function model(pose) {
  if(current?.pose===pose) return current.task
  current?.task.close()
  current=null
  runtime ??= await FilesetResolver.forVisionTasks('./assets/wasm')
  const factory=pose?PoseLandmarker:ImageEmbedder
  const task=await factory.createFromOptions(runtime,{
    baseOptions:{modelAssetPath:pose?'./assets/pose.task':'./assets/equipment.tflite'},
    runningMode:'IMAGE', ...(pose?{}:{l2Normalize:true})
  })
  current={task,pose}
  return task
}

function angle(a,b,c){
  const u=Math.atan2(a.y-b.y,a.x-b.x), v=Math.atan2(c.y-b.y,c.x-b.x)
  return Math.acos(Math.cos(u-v))*180/Math.PI
}

// Use pixel coordinates because normalized axes have different scales.
export function classify(points,w,h){
  if(!points) return null
  for(const side of [0,1]){
    const [shoulder,elbow,wrist,hip,knee,ankle]=[11,13,15,23,25,27].map(i=>{
      const p=points[i+side]
      return {x:p.x*w,y:p.y*h,visible:p.visibility>.48}
    })
    if(![shoulder,hip,knee,ankle].every(p=>p.visible)) continue
    const leg=angle(hip,knee,ankle)
    const horizontal=Math.abs(shoulder.x-ankle.x)>2*Math.abs(shoulder.y-ankle.y)
    if(horizontal && leg>145 && angle(shoulder,hip,knee)>145 && elbow.visible && wrist.visible &&
       elbow.y>shoulder.y && Math.abs(angle(shoulder,elbow,wrist)-90)<40 &&
       Math.abs(wrist.y-elbow.y)<Math.abs(wrist.x-elbow.x)) return 2
    const other=[23,25,27].map(i=>points[i+1-side]).map(p=>({x:p.x*w,y:p.y*h,visible:p.visibility>.48}))
    const split=other.every(p=>p.visible) && (angle(...other)>140 ||
      Math.abs(other[2].x-ankle.x)>Math.hypot(shoulder.x-hip.x,shoulder.y-hip.y)*1.3)
    if(!split && !horizontal && shoulder.y<hip.y && ankle.y>knee.y && ankle.y>hip.y &&
       leg<118 && angle(shoulder,hip,knee)<125) return 4
  }
  return null
}

export async function analyze(canvas,pose){
  const task=await model(pose)
  if(pose){
    const points=task.detect(canvas).landmarks[0]
    return {id:classify(points,canvas.width,canvas.height),found:!!points}
  }
  const vector=Array.from(task.embed(canvas).embeddings[0].floatEmbedding)
  return {vector}
}

const key='fitness-note.equipment.v1'
const refs=()=>JSON.parse(localStorage.getItem(key)||'[]')
export function remember(vector,id){
  const data=refs()
  if(data.length>=100) throw Error('Speicher für Geräte voll')
  localStorage.setItem(key,JSON.stringify([...data,{id,vector}]))
}
export function nearest(vector){
  const scores=refs().map(x=>({id:x.id,score:ImageEmbedder.cosineSimilarity(
      {floatEmbedding:vector},{floatEmbedding:x.vector})})).sort((a,b)=>b.score-a.score)
  const best=scores[0]
  if(!best || best.score<.81 || scores.some(x=>x.id!==best.id && best.score-x.score<.04)) return null
  return best.id
}
