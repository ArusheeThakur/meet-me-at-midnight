import { smooth } from '../../../data/choreography'
import { noise } from './simulation'

// These gestures are abstract pen strokes, with no words or source lettering.
const marks = [
  [[0,.07],[.06,-.02],[.14,-.05],[.18,.05],[.13,.17],[.05,.17],[.09,.04],[.24,-.04],[.27,.047],[.32,.079],[.42,-.018],[.51,-.025]],
  [[.02,.28],[.10,.19],[.21,.16],[.24,.25],[.31,.22],[.38,.13],[.36,.068],[.31,.082],[.38,.19],[.51,.21],[.63,.13],[.71,.145]],
  [[.14,.39],[.26,.32],[.37,.29],[.48,.35],[.55,.30],[.69,.29],[.76,.32],[.85,.25],[.91,.27]],
]

export function drawInkMarks(ctx:CanvasRenderingContext2D,width:number,height:number,time:number,presence:number) {
  if(presence<.34) return
  const passAge=(time+1.7)%18.8
  const episode=Math.floor((time+1.7)/18.8)
  const side=episode%2===0?1:-1
  const x=width*(side>0?.766:.112)
  const y=height*(width<680?.239:.329)
  const scale=Math.min(width*.18,height*.31)
  const wash=smooth(.24,1.15,passAge)*(1-smooth(6,9,passAge))*smooth(.34,.85,presence)
  if(wash<.008) return
  ctx.save()
  const ink=ctx.createLinearGradient(x,y,x+scale,y+scale*.4)
  ink.addColorStop(0,'#b7ac9c')
  ink.addColorStop(.64,'#deccac')
  ink.addColorStop(1,'#77726d')
  ctx.strokeStyle=ink
  ctx.lineJoin='round'
  ctx.lineCap='round'
  for(let row=0;row<marks.length;row++){
    const points=marks[row]
    const amount=smooth(.45+row*.66,3.75+row*.72,passAge)*(points.length-1)
    const from=smooth(5.72+row*.16,9.1,passAge)*(points.length-1)
    const drift=(noise(time*.18+row*7.1)-.5)*scale*.07
    const start=Math.ceil(from)
    ctx.globalAlpha=wash*(.39-row*.063)
    ctx.lineWidth=width<680?.7:.92
    ctx.beginPath()
    for(let i=start;i<Math.min(points.length-1,Math.ceil(amount));i++){
      const [ax,ay]=points[i]
      const [bx,by]=points[i+1]
      const f=Math.min(1,amount-i)
      if(i===start)ctx.moveTo(x+ax*scale+drift,y+ay*scale)
      ctx.quadraticCurveTo(x+(ax+(bx-ax)*.37*f)*scale+drift,y+(ay+(by-ay)*.81*f)*scale,
        x+(ax+(bx-ax)*f)*scale+drift,y+(ay+(by-ay)*f)*scale)
    }
    ctx.stroke()
  }
  ctx.restore()
}
