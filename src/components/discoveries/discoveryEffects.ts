import { discoveryColors } from '../../data/discoveries'
import { smooth } from '../../data/choreography'
import { seededRandom } from '../../data/geometry'
import type { DiscoveryCue } from './discoveryState'

type Dial = {x:number;y:number;radius:number}
const random=seededRandom(131213)
const motes=Array.from({length:76},()=>({a:random(),b:random(),c:random(),d:random(),e:random()}))
const tau=Math.PI*2

function star(ctx:CanvasRenderingContext2D,x:number,y:number,r:number) {
  ctx.beginPath()
  ctx.moveTo(x,y-r)
  ctx.quadraticCurveTo(x+r*.21,y-r*.18,x+r*.74,y)
  ctx.quadraticCurveTo(x+r*.19,y+r*.15,x,y+r)
  ctx.quadraticCurveTo(x-r*.19,y+r*.15,x-r*.74,y)
  ctx.quadraticCurveTo(x-r*.20,y-r*.19,x,y-r)
  ctx.fill()
}
function heart(ctx:CanvasRenderingContext2D,x:number,y:number,r:number) {
  ctx.beginPath()
  ctx.moveTo(x,y+r)
  ctx.bezierCurveTo(x-r*2,y-r*.38,x-r*.88,y-r*1.45,x,y-r*.39)
  ctx.bezierCurveTo(x+r*.88,y-r*1.45,x+r*2,y-r*.38,x,y+r)
  ctx.fill()
}

function flare(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,accent:string,alpha:number) {
  const light=ctx.createRadialGradient(x,y,0,x,y,r)
  light.addColorStop(0, '#fffaf0f5')
  light.addColorStop(.18, accent+'b6')
  light.addColorStop(1, accent+'00')
  ctx.globalAlpha=alpha
  ctx.fillStyle=light
  ctx.fillRect(x-r,y-r,r*2,r*2)
}

function words(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,age:number,opacity:number) {
  const message='FOLLOW THE SMALL LIGHTS'
  const step=Math.min(13,w*.025)
  const center=Math.max(step*message.length*.5+10,Math.min(w-step*message.length*.5-10,x))
  ctx.font='600 '+Math.max(13,step*1.4)+'px Cormorant Garamond, serif'
  ctx.textAlign='center'
  ctx.shadowColor='#a4e9ff'
  ctx.shadowBlur=9
  for(let i=0;i<message.length;i++) {
    const t=smooth(.05+i*.027,1.17+i*.024,age)
    const ax=center+(i-(message.length-1)/2)*step
    const ay=y-42-11*Math.cos((i/(message.length-1)-.5)*Math.PI)
    ctx.fillStyle='#dcfff3'
    ctx.globalAlpha=opacity*smooth(0,.31,t)
    ctx.fillText(message[i],x+(ax-x)*t+(1-t)*Math.sin(i*2.9)*17,y+(ay-y)*t-16*Math.sin(Math.PI*t))
  }
  ctx.shadowBlur=0
}

function foldedFlight(ctx:CanvasRenderingContext2D,x:number,y:number,dial:Dial,age:number,opacity:number,portrait:boolean) {
  const q=smooth(0,3.95,age)
  const r=dial.radius*(portrait?1.01:1.39)
  const rawAngle=Math.atan2((y-dial.y)*1.36,x-dial.x)
  const path=(t:number)=>{
    const turn=t*tau*1.03+rawAngle
    const lift=Math.sin(Math.PI*t)
    const drift=Math.sin(turn+.9)
    const blend=smooth(0,.23,t)*(1-smooth(.84,1,t))
    const px=x+(dial.x+Math.cos(turn)*r-x)*blend
    const py=y+(dial.y+Math.sin(turn)*r*.70-y)*blend-42*lift
    return {x:px,y:py,z:drift*blend}
  }
  ctx.lineCap='round'
  ctx.lineWidth=1.3
  let a=path(q)
  for(let i=1;i<32;i++){
    const t=q-i*.0084
    if(t<=0) break
    const b=path(t)
    const inside=Math.hypot(b.x-dial.x,b.y-dial.y)<dial.radius*.97
    ctx.globalAlpha=opacity*(1-i/32)**1.55*(inside&&b.z<0?.04:.58)
    ctx.strokeStyle='#e5fbff'
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()
    a=b
  }
  const head=path(q), behind=Math.hypot(head.x-dial.x,head.y-dial.y)<dial.radius*.98&&head.z<0
  if(behind) return
  const next=path(Math.min(1,q+.022))
  ctx.save()
  ctx.translate(head.x,head.y)
  ctx.rotate(Math.atan2(next.y-head.y,next.x-head.x))
  const scale=.68+.31*head.z+Math.min(1,dial.radius/100)*.24
  ctx.scale(scale,scale)
  ctx.globalAlpha=opacity
  ctx.shadowColor='#a5d8ee'
  ctx.shadowBlur=13
  ctx.fillStyle='#fffbef'
  ctx.beginPath();ctx.moveTo(26,0);ctx.lineTo(-16,-14);ctx.lineTo(-7,0);ctx.closePath();ctx.fill()
  ctx.fillStyle='#a9cbd8'
  ctx.beginPath();ctx.moveTo(26,0);ctx.lineTo(-7,0);ctx.lineTo(-19,11);ctx.closePath();ctx.fill()
  ctx.fillStyle='#dceef0'
  ctx.beginPath();ctx.moveTo(26,0);ctx.lineTo(-8,2);ctx.lineTo(-9,10);ctx.closePath();ctx.fill()
  ctx.restore()
}

function paperFold(ctx:CanvasRenderingContext2D,x:number,y:number,age:number,opacity:number) {
  const separation=smooth(0,1.11,age)
  for(const side of [-1,1]){
    ctx.save()
    ctx.translate(x+side*separation*32,y-18-24*separation)
    ctx.rotate(side*(.06+separation*.37))
    ctx.scale(.72+separation*.41,1)
    const tint=ctx.createLinearGradient(-19,-25,20,28)
    tint.addColorStop(0,'#fff0d8')
    tint.addColorStop(.58,'#c6ac9c')
    tint.addColorStop(1,'#6c5151')
    ctx.fillStyle=tint
    ctx.globalAlpha=opacity*.90
    ctx.beginPath();ctx.moveTo(-22,-27);ctx.quadraticCurveTo(-8,-34,22,-24)
    ctx.quadraticCurveTo(17,-1,21,25);ctx.quadraticCurveTo(-3,19,-23,28);ctx.closePath();ctx.fill()
    ctx.strokeStyle='#4a364a'
    ctx.globalAlpha=opacity*.45
    ctx.lineWidth=.65
    for(let i=0;i<9;i++){
      ctx.beginPath();ctx.moveTo(-16,-20+i*4.5);ctx.quadraticCurveTo(-.4,-22+i*4.5,(i%3===1?8:14),-18+i*4.5);ctx.stroke()
    }
    ctx.restore()
  }
}

function silkHeart(ctx:CanvasRenderingContext2D,x:number,y:number,age:number,opacity:number) {
  const write=smooth(.10,2.40,age)
  if(write<.03) return
  for(let i=0;i<6;i++) {
    ctx.beginPath()
    for(let j=0;j<=Math.floor(write*84);j++){
      const a=j/84*tau
      const px=x+Math.sin(a)**3*(53+i*2.9)
      const py=y-25-(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))*(3.2+i*.13)
      if(j===0)ctx.moveTo(px,py); else ctx.lineTo(px,py)
    }
    ctx.strokeStyle=i%2?'#d34f65':'#f49a8f'
    ctx.lineWidth=1.15+i*.6
    ctx.globalAlpha=opacity*.20
    ctx.stroke()
  }
}

export function paintDiscovery(ctx:CanvasRenderingContext2D,cue:DiscoveryCue,age:number,width:number,height:number,
  dial:Dial,reduced:boolean,gpu:boolean,density:number) {
  const item=cue.discovery
  const x=cue.x*width,y=cue.y*height
  const exit=1-smooth(item.seconds*.54,item.seconds,age)
  const light=smooth(0,.28,age)*exit
  ctx.save()
  ctx.globalCompositeOperation='screen'
  flare(ctx,x,y,item.object==='door'?64:38,item.accent,light*.44)
  if(reduced) {
    ctx.globalAlpha=.68
    ctx.fillStyle=item.accent
    star(ctx,x,y-15,8)
    if(item.object==='butterfly') words(ctx,x,y,width,2,.92)
    ctx.restore()
    return
  }

  if(item.object==='butterfly') words(ctx,x,y,width,age,exit)
  if(item.object==='plane') foldedFlight(ctx,x,y,dial,age,exit,width<680)
  if(item.object==='paper') {
    ctx.globalCompositeOperation='source-over'
    paperFold(ctx,x,y,age,light)
    ctx.globalCompositeOperation='screen'
  }
  if(item.object==='time'&&!gpu) silkHeart(ctx,x,y,age,exit)
  if(item.object==='mirror') {
    const beamLength=Math.min(width,height)*.61
    const glow=ctx.createRadialGradient(x,y,0,x,y,beamLength)
    glow.addColorStop(0,'#fdffe3a2')
    glow.addColorStop(.26,'#dce7d84f')
    glow.addColorStop(1,'#eaf7ff00')
    ctx.fillStyle=glow
    for(let i=0;i<5;i++){
      const a=.29+i*.59+age*.32+Math.sin(age*1.5+i)*.12
      ctx.globalAlpha=light*(.20+i*.047)
      ctx.beginPath();ctx.moveTo(x,y);ctx.arc(x,y,beamLength,a,a+.11+i*.019);ctx.fill()
    }
  }
  if(item.object==='door') {
    const shine=ctx.createLinearGradient(x,y,x+50,y-95)
    shine.addColorStop(0,'#fff2bfa8');shine.addColorStop(1,'#ffd77500')
    ctx.fillStyle=shine
    ctx.globalAlpha=light*.42
    ctx.beginPath();ctx.moveTo(x-11,y+9);ctx.lineTo(x+10,y+12);ctx.lineTo(x+111,y-93);ctx.lineTo(x-39,y-90);ctx.fill()
  }

  const count=item.object==='gem'?12:item.object==='jewel'?Math.floor(69*density):Math.floor(38*density)
  for(let i=0;i<count;i++){
    const p=motes[i]
    const start=item.object==='jewel'?.30+p.a*.40:p.a*.89
    const life=.81+p.c*1.60+(item.object==='gem'?.67:0)
    const a=age-start
    if(a<0||a>life) continue
    const t=a/life, rise=smooth(0,.13,t)
    let angle=p.b*tau, radius=(19+p.d*92)*(.20+.80*smooth(0,.88,t))
    let px=x+Math.cos(angle)*radius
    let py=y+Math.sin(angle)*radius*1.03+16*t*t
    let alpha=rise*(1-t)**.86*exit
    let size=1.2+p.c*3.4
    ctx.fillStyle=item.accent
    ctx.strokeStyle=item.accent
    switch(item.object){
      case 'number':
        px=x+(p.b-.5)*130+13*t
        py=y-77+t*(104+p.d*75)
        ctx.strokeStyle=i%4===1?'#fff5d3':'#ffcb6b'
        ctx.globalAlpha=alpha*.85;ctx.lineWidth=.6+p.c
        ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+3+p.c*4,py+6+p.c*12);ctx.stroke()
        continue
      case 'jewel':
        radius=14+(1-Math.exp(-t*3.4))*(38+p.d*92)
        px=x+Math.cos(angle)*radius
        py=y-22+Math.sin(angle)*radius + 47*t*t
        ctx.globalAlpha=alpha*.51
        ctx.strokeStyle=i%3===0?'#ffdb98':'#d498ff'
        ctx.fillStyle=ctx.strokeStyle
        ctx.beginPath();ctx.moveTo(px-Math.cos(angle)*8,py-Math.sin(angle)*8-6*t);ctx.lineTo(px,py);ctx.stroke()
        break
      case 'bubble':
      case 'glass':
        px=x+(p.b-.5)*(53+31*t)+Math.sin(t*6+p.d*10)*12
        py=y-(25+p.c*133)*t+12*t*t
        ctx.globalAlpha=alpha*.76
        if(item.object==='bubble'&&i%3===0){ heart(ctx,px,py,size*1.28); continue }
        ctx.beginPath();ctx.arc(px,py,size*(1.1-p.c*.17),0,tau);ctx.stroke()
        ctx.globalAlpha=alpha*.9
        ctx.fillRect(px-size*.33,py-size*.54,1,1)
        continue
      case 'mirror':
        angle=i*2.399+age*.45
        radius=(.56+p.a*1.65)*dial.radius
        px=dial.x+Math.cos(angle)*radius
        py=dial.y+Math.sin(angle)*radius*.64
        alpha*=.21+.79*Math.sin(i*21.+age*3.2)**6
        break
      case 'gem': {
        angle=i*tau/12+t*(1.1+p.b)
        radius=18+(45+p.c*116)*smooth(0,.91,t)
        ctx.fillStyle=discoveryColors[i]
        px=x+Math.cos(angle)*radius
        py=y+Math.sin(angle)*radius*.77-15*t
        const tail=9+21*t
        ctx.globalAlpha=alpha*.39
        ctx.strokeStyle=discoveryColors[i]
        ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px-Math.cos(angle)*tail,py-Math.sin(angle)*tail*.77);ctx.stroke()
        for(let j=1;j<4;j++) {
          ctx.globalAlpha=alpha*.33/j
          ctx.fillRect(px-Math.cos(angle)*tail*j*.56 + Math.sin(j+i)*4,
            py-Math.sin(angle)*tail*j*.43,1.5,1.5)
        }
        size=5.3+p.a*5.1
        break
      }
      case 'door':
        px=x+Math.cos(angle)*radius*.66
        py=y-28+Math.sin(angle)*radius*.68+67*t*t
        ctx.save();ctx.translate(px,py);ctx.rotate(p.d*8+t*6)
        ctx.globalAlpha=alpha
        ctx.fillStyle=i%4===0?'#bda3f4':'#ffe2a2'
        ctx.fillRect(-size*.55,-size*.2,size*1.1,size*.42)
        ctx.restore()
        continue
      case 'eye':
        alpha*=.57
        size*=.72
        break
      default:
        alpha*=.55
    }
    ctx.globalAlpha=alpha
    if(i%4===0||item.object==='gem') star(ctx,px,py,size)
    else {
      ctx.beginPath();ctx.arc(px,py,Math.max(.55,size*.4),0,tau);ctx.fill()
    }
  }
  ctx.restore()
}
