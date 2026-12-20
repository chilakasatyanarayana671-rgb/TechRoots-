import { useMemo, useState, type KeyboardEvent } from 'react'
import { Bot, RotateCcw, RotateCw, ShieldAlert } from 'lucide-react'
import LabHeader from '../components/LabHeader'

const start={x:56,y:295,angle:0}
const finish={x:535,y:58}
function rayBoxDistance(x:number,y:number,angle:number,box:{x:number;y:number;width:number;height:number},limit:number) {
  const radians=angle*Math.PI/180
  const dx=Math.cos(radians)
  const dy=Math.sin(radians)
  let near=-Infinity
  let far=Infinity
  for(const [origin,direction,min,max] of [[x,dx,box.x,box.x+box.width],[y,dy,box.y,box.y+box.height]] as const) {
    if(Math.abs(direction)<1e-9) {
      if(origin<min||origin>max)return limit
      continue
    }
    const first=(min-origin)/direction
    const second=(max-origin)/direction
    near=Math.max(near,Math.min(first,second))
    far=Math.min(far,Math.max(first,second))
  }
  if(far<Math.max(near,0))return limit
  const distance=near>=0?near:far
  return distance>=0?Math.min(distance,limit):limit
}
export default function RoboticsPage() {
  const [pose,setPose]=useState(start)
  const [obstaclesEnabled,setObstaclesEnabled]=useState(true)
  const [collisions,setCollisions]=useState(0)
  const [collisionBlocked,setCollisionBlocked]=useState(false)
  const obstacle={x:220,y:135,width:110,height:125}
  const distance=Math.hypot(finish.x-pose.x,finish.y-pose.y)
  const reached=distance<30
  const frontDistance=useMemo(()=>{
    const bounds={x:15,y:15,width:570,height:330}
    const wall=rayBoxDistance(pose.x,pose.y,pose.angle,bounds,500)
    if(!obstaclesEnabled)return wall
    return Math.min(wall,rayBoxDistance(pose.x,pose.y,pose.angle,{x:obstacle.x-18,y:obstacle.y-18,width:obstacle.width+36,height:obstacle.height+36},500))
  },[obstaclesEnabled,obstacle.height,obstacle.width,obstacle.x,obstacle.y,pose.angle,pose.x,pose.y])
  const move=(direction:number)=>{
    const radians=pose.angle*Math.PI/180
    const next={x:pose.x+Math.cos(radians)*direction,y:pose.y+Math.sin(radians)*direction,angle:pose.angle}
    const outOfBounds=next.x<20||next.x>580||next.y<20||next.y>340
    const hits=obstaclesEnabled&&next.x>obstacle.x-20&&next.x<obstacle.x+obstacle.width+20&&next.y>obstacle.y-20&&next.y<obstacle.y+obstacle.height+20
    if(outOfBounds||hits){setCollisions(value=>value+1);setCollisionBlocked(true);return}
    setCollisionBlocked(false)
    setPose(next)
  }
  const rotate=(degrees:number)=>setPose(current=>({...current,angle:(current.angle+degrees+360)%360}))
  const reset=()=>{setPose(start);setCollisions(0);setCollisionBlocked(false)}
  const handleKeyDown=(event:KeyboardEvent<SVGSVGElement>)=>{
    if(event.key==='ArrowUp'||event.key==='ArrowDown'){event.preventDefault();move(event.key==='ArrowUp'?20:-20)}
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();rotate(event.key==='ArrowLeft'?-45:45)}
  }
  return <>
    <LabHeader eyebrow="Robotics · Lightweight 2D model" title="Drive a differential robot" description="Use on-screen controls or arrow keys to navigate a simple arena. Collision and distance values are calculated from the robot position."/>
    <section className="section"><div className="container">
      <div className="lab-notice"><strong>Simulation scope</strong><span>2D point-and-heading kinematics only: no wheel slip, acceleration, motor physics, battery, sensor noise or physical dimensions beyond the displayed collision radius.</span></div>
      <div className="robot-layout">
        <article className="lab-panel robot-arena-panel"><div className="lab-panel-head"><div><span className="eyebrow">Navigation challenge</span><h2>Reach the finish without collisions</h2></div><Bot/></div>
          <svg className="robot-arena" viewBox="0 0 600 360" role="img" aria-label="Robot navigation arena with start, finish, and an adjustable obstacle. Focus this diagram and use arrow keys to drive." tabIndex={0} onKeyDown={handleKeyDown}>
            <defs><pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M 30 0 L 0 0 0 30" fill="none" stroke="#e8eef5" strokeWidth="1"/></pattern></defs>
            <rect width="600" height="360" fill="url(#grid)"/><circle cx={start.x} cy={start.y} r="18" fill="#dcfce7" stroke="#16a34a"/><text x={start.x} y={start.y+4} textAnchor="middle" fontSize="10">START</text>
            <circle cx={finish.x} cy={finish.y} r="22" fill="#dbeafe" stroke="#2563eb"/><text x={finish.x} y={finish.y+4} textAnchor="middle" fontSize="10">FINISH</text>
            {obstaclesEnabled&&<rect x={obstacle.x} y={obstacle.y} width={obstacle.width} height={obstacle.height} rx="8" fill="#fed7aa" stroke="#f97316" strokeWidth="2"/>}
            <circle cx={pose.x} cy={pose.y} r="15" fill="#2563eb" stroke="#fff" strokeWidth="3"/><path d={`M ${pose.x} ${pose.y} L ${pose.x+23*Math.cos(pose.angle*Math.PI/180)} ${pose.y+23*Math.sin(pose.angle*Math.PI/180)}`} stroke="#0b1f3a" strokeWidth="4" strokeLinecap="round"/>
          </svg>
          <div className="robot-measurements"><span>Position: ({pose.x.toFixed(0)}, {pose.y.toFixed(0)}) units</span><span>Heading: {pose.angle.toFixed(0)}°</span><span>Finish distance: {distance.toFixed(1)} units</span><span>Collisions blocked: {collisions}</span></div>
          <div className="robot-controls" aria-label="Robot controls"><button onClick={()=>rotate(-45)} aria-label="Turn left"><RotateCcw/>Turn left</button><button onClick={()=>move(20)} aria-label="Move forward">↑ Forward</button><button onClick={()=>rotate(45)} aria-label="Turn right"><RotateCw/>Turn right</button><button onClick={()=>move(-20)} aria-label="Move backward">↓ Reverse</button><button onClick={reset}>Reset</button></div>
          <div className={`robot-feedback ${reached?'success':''}`} aria-live="polite">{reached?'Challenge complete — the robot reached the finish!':collisionBlocked?'Collision boundary reached; movement was stopped.':`Robot ${Math.min(100,Math.max(0,Math.round((1-distance/Math.hypot(finish.x-start.x,finish.y-start.y))*100)))}% of the way to the goal.`}</div>
        </article>
        <aside className="lab-side-panel"><h3>Sensor panel</h3><div className="robot-sensor"><span>Front distance (ray to obstacle / wall)</span><strong>{frontDistance.toFixed(0)} units</strong></div><label className="obstacle-toggle"><input type="checkbox" checked={obstaclesEnabled} onChange={event=>setObstaclesEnabled(event.target.checked)}/> Enable adjustable obstacle</label><p>Obstacle state updates both the collision boundary and front-facing distance sensor.</p><div className="lab-alert"><ShieldAlert/><span>Focus the arena and use arrow keys to drive. On-screen buttons remain available for touch and keyboard accessibility.</span></div></aside>
      </div>
    </div></section>
  </>
}
