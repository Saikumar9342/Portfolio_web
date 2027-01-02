"use client";
import {useEffect,useLayoutEffect,useRef,useState,type CSSProperties} from "react";
import type {HouseRoom,RoomTransition} from "./house-rooms";
import {prefetchRoomImage,roomNames} from "./house-rooms";
import styles from "./house-panorama.module.css";
import {LocalClock} from "./house-objects";
import {useRefreshments} from "./house-refreshments";
import {useHouseSound} from "./house-sound";

const IMAGE="/spatial-archive/house/hall-panorama.webp";
const DEG=Math.PI/180;
type Spot={id:string;u:number;v:number;room?:HouseRoom;kind?:"seat"|"ac"|"lamp"|"resume"|"clock"|"coffee"|"travel";label:string;bounds?:[number,number,number,number]};
// Calibrated photographic targets; normalized equirectangular coordinates.
const spot=(id:string,x:number,y:number,label:string,room?:HouseRoom,kind?:Spot["kind"],bounds?:[number,number,number,number]):Spot=>({id,u:x/1774,v:y/887,label,room,kind,bounds});
const SPOTS:Spot[]=[
 spot("screening",96,461,"Screening room","screening",undefined,[42,279,148,652]),
 spot("entrance",278,460,"Outside","entrance",undefined,[239,356,316,560]),
 spot("office",499,462,"Office","office",undefined,[460,357,537,559]),
 spot("gallery",694,454,"Project gallery","gallery",undefined,[630,314,764,597]),
 spot("study",1080,454,"Career study","study",undefined,[1012,315,1143,596]),
 spot("bedroom",1284,460,"Quiet room","bedroom",undefined,[1244,356,1329,558]),
 spot("kitchen",1516,460,"Skills kitchen","kitchen",undefined,[1478,356,1556,559]),
 spot("sofa",893,571,"Sit down",undefined,"seat"),spot("chair",1590,554,"Sit down",undefined,"seat"),spot("ac",886,293,"AC",undefined,"ac"),spot("lamp",431,474,"Lamp",undefined,"lamp"),spot("book",1375,531,"Portfolio notebook",undefined,"resume"),spot("clock",1452,401,"India Standard Time",undefined,"clock",[1432,382,1471,420]),spot("coffee-left",720,533,"Take a sip",undefined,"coffee",[706,522,735,545]),spot("coffee-right",1628,538,"Take a sip",undefined,"coffee",[1618,528,1639,547]),spot("travel-left",832,406,"Read travel journal",undefined,"travel",[777,346,888,463]),spot("travel-right",953,406,"Read travel journal",undefined,"travel",[898,346,1001,463])
];
export function panoramaHeading(room:HouseRoom){return room==="passage"?125:0}
export function panoramaDoorHeading(room:HouseRoom){const spot=SPOTS.find(s=>s.room===room);return spot?(spot.u-.5)*360:undefined}
export function isPanoramaHall(room:HouseRoom){return room==="hall"||room==="passage"}

type View={yaw:number;pitch:number;zoom?:number};
type Renderer={gl:WebGLRenderingContext;program:WebGLProgram;texture:WebGLTexture;buffer:WebGLBuffer;aspect:WebGLUniformLocation|null;yaw:WebGLUniformLocation|null;pitch:WebGLUniformLocation|null;zoom:WebGLUniformLocation|null;dispose:()=>void};
const vertex=`attribute vec2 position;varying vec2 screen;void main(){screen=position;gl_Position=vec4(position,0.,1.);}`;
const fragment=`precision highp float;varying vec2 screen;uniform sampler2D photo;uniform float aspect,yaw,pitch,zoom;
void main(){
 float f=max(1.02,.55/aspect)/zoom;vec3 d=normalize(vec3(screen.x*f*aspect,screen.y*f,1.));
 float cp=cos(pitch),sp=sin(pitch),cy=cos(yaw),sy=sin(yaw);
 vec3 p=vec3(d.x,d.y*cp+d.z*sp,d.z*cp-d.y*sp);
 vec3 w=vec3(p.x*cy+p.z*sy,p.y,p.z*cy-p.x*sy);
 float u=fract(atan(w.x,w.z)/6.28318530718+.5);
 float v=.5-asin(clamp(w.y,-1.,1.))/3.14159265359;
 gl_FragColor=texture2D(photo,vec2(u,v));
}`;
function createRenderer(canvas:HTMLCanvasElement):Renderer{
 const gl=canvas.getContext("webgl",{alpha:false,antialias:false,powerPreference:"low-power",preserveDrawingBuffer:false});
 if(!gl)throw Error("Panorama graphics unavailable");
 const compile=(kind:number,code:string)=>{const s=gl.createShader(kind);if(!s)throw Error("shader");gl.shaderSource(s,code);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const msg=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(msg||"shader compilation")}return s};
 const vs=compile(gl.VERTEX_SHADER,vertex),fs=compile(gl.FRAGMENT_SHADER,fragment),program=gl.createProgram();
 if(!program)throw Error("program");
 gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
 gl.deleteShader(vs);gl.deleteShader(fs);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program)||"program link");
 gl.useProgram(program);
 const buffer=gl.createBuffer(),texture=gl.createTexture();
 if(!buffer||!texture)throw Error("texture");
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
 const attr=gl.getAttribLocation(program,"position");gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.uniform1i(gl.getUniformLocation(program,"photo"),0);
 return {gl,program,texture,buffer,aspect:gl.getUniformLocation(program,"aspect"),yaw:gl.getUniformLocation(program,"yaw"),pitch:gl.getUniformLocation(program,"pitch"),zoom:gl.getUniformLocation(program,"zoom"),dispose:()=>{gl.deleteTexture(texture);gl.deleteBuffer(buffer);gl.deleteProgram(program)}};
}
export function projectSpot(u:number,v:number,view:View,width:number,height:number,zoom=1,clip=true){
 const lon=(u-.5)*2*Math.PI,lat=(.5-v)*Math.PI;
 const wx=Math.sin(lon)*Math.cos(lat),wy=Math.sin(lat),wz=Math.cos(lon)*Math.cos(lat);
 const yaw=view.yaw*DEG,pitch=view.pitch*DEG,cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 const x=wx*cy-wz*sy,z=wx*sy+wz*cy,y=wy*cp-z*sp,depth=z*cp+wy*sp;
 if(depth<=.05)return null;
 const f=Math.max(1.02,.55/(width/height))/zoom,sx=x/(depth*f*(width/height)),sy2=y/(depth*f);
 if(clip&&(Math.abs(sx)>1.08||Math.abs(sy2)>1.1))return null;
 return {x:(sx+1)*width/2,y:(1-sy2)*height/2};
}
export function PanoramaHall({room,transition,onMove,onFallback,onResume,onInterest}:{room:"hall"|"passage";transition:RoomTransition|null;onMove:(room:HouseRoom)=>void;onFallback:()=>void;onResume:()=>void;onInterest:(el:HTMLElement)=>void}){
 const sound=useHouseSound(),setAcAudio=sound.ac,refresh=useRefreshments();
 const host=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null),buttons=useRef(new Map<string,HTMLButtonElement>()),renderer=useRef<Renderer|null>(null),latest=useRef<View>({yaw:panoramaHeading(room),pitch:0}),zoom=useRef(1),fallback=useRef(onFallback),[loaded,setLoaded]=useState(false),[seated,setSeated]=useState(false),[ac,setAc]=useState(false),[lamp,setLamp]=useState(true),[clockHint,setClockHint]=useState(false);
 fallback.current=onFallback;
 const transitionRef=useRef(transition);transitionRef.current=transition;
 const seatRef=useRef(seated);seatRef.current=seated;
 const repaint=useRef<()=>void>(()=>{}),airflow=useRef<HTMLDivElement>(null);
 useEffect(()=>{setAcAudio(ac&&!transition);return()=>setAcAudio(false)},[ac,transition,setAcAudio]);
 useLayoutEffect(()=>{
  const el=host.current,c=canvas.current;if(!el||!c)return;
  const stage=el.closest<HTMLElement>("[data-room]");if(!stage)return;
  let r:Renderer;try{r=createRenderer(c)}catch{fallback.current();return}
  renderer.current=r;let ready=false,disposed=false;const image=new Image();const timeout=window.setTimeout(()=>{if(!ready&&!disposed)fallback.current()},7000);
  const draw=()=>{
   if(disposed||!ready)return;
   const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;
   const ratio=Math.min(devicePixelRatio||1,1.25,1440/w),cw=Math.max(1,Math.round(w*ratio)),ch=Math.max(1,Math.round(h*ratio));
   if(c.width!==cw||c.height!==ch){c.width=cw;c.height=ch}
   const view={yaw:latest.current.yaw,pitch:latest.current.pitch+(seatRef.current?-7:0)},cameraZoom=zoom.current*(latest.current.zoom||1);
   const g=r.gl;g.viewport(0,0,cw,ch);g.uniform1f(r.aspect,w/h);g.uniform1f(r.yaw,view.yaw*DEG);g.uniform1f(r.pitch,view.pitch*DEG);g.uniform1f(r.zoom,cameraZoom);g.drawArrays(g.TRIANGLES,0,6);
   const flow=airflow.current;if(flow){const origin=projectSpot(886/1774,276/887,view,w,h,cameraZoom),left=projectSpot(826/1774,276/887,view,w,h,cameraZoom,false),right=projectSpot(946/1774,276/887,view,w,h,cameraZoom,false),end=projectSpot(886/1774,355/887,view,w,h,cameraZoom,false);const visible=Boolean(origin&&left&&right&&end&&!transitionRef.current);flow.style.visibility=visible?"visible":"hidden";if(origin&&left&&right&&end){flow.style.left=origin.x+"px";flow.style.top=origin.y+"px";flow.style.width=Math.min(w*.38,Math.hypot(right.x-left.x,right.y-left.y))+"px";flow.style.height=Math.min(h*.34,Math.hypot(end.x-origin.x,end.y-origin.y))+"px";flow.style.transform=`translateX(-50%) rotate(${Math.atan2(origin.x-end.x,end.y-origin.y)}rad)`}}
   for(const spot of SPOTS){const b=buttons.current.get(spot.id);if(!b)continue;
     const p=projectSpot(spot.u,spot.v,view,w,h,cameraZoom);const visible=Boolean(p)&&!transitionRef.current;
     b.style.visibility=visible?"visible":"hidden";b.tabIndex=visible?0:-1;b.setAttribute("aria-hidden",visible?"false":"true");
     if(p){b.style.left=p.x+"px";b.style.top=p.y+"px";b.style.setProperty("--cue-x",(Math.max(82,Math.min(w-82,p.x))-p.x)+"px");b.style.setProperty("--cue-y",(Math.max(22,Math.min(h-22,p.y))-p.y)+"px");if(spot.bounds){const [x1,y1,x2,y2]=spot.bounds;const points=[[x1,y1],[x2,y1],[x2,y2],[x1,y2]].map(([x,y])=>projectSpot(x/1774,y/887,view,w,h,cameraZoom,false));if(points.every(Boolean)){const xs=points.map(q=>q!.x),ys=points.map(q=>q!.y);const bw=Math.max(44,Math.min(w*.4,Math.max(...xs)-Math.min(...xs))),bh=Math.max(44,Math.min(h*.8,Math.max(...ys)-Math.min(...ys)));b.style.width=bw+"px";b.style.height=bh+"px";if(spot.kind==="coffee"){const sx=bw/(x2-x1),sy=bh/(y2-y1),patchX=spot.id==="coffee-left"?675:1597;b.style.setProperty("--coffee-bg-size",`${1774*sx}px ${887*sy}px`);b.style.setProperty("--coffee-bg-position",`-${patchX*sx}px -${y1*sy}px`)}}else{b.style.width="";b.style.height=""}}}
   }
  };
  repaint.current=draw;const handle=(e:Event)=>{latest.current=(e as CustomEvent<View>).detail;draw()};
  const contextLost=(e:Event)=>{e.preventDefault();fallback.current()};
  const resize=new ResizeObserver(draw);resize.observe(el);stage.addEventListener("house-camera",handle);c.addEventListener("webglcontextlost",contextLost);
  image.onload=()=>{if(disposed)return;try{const g=r.gl;g.bindTexture(g.TEXTURE_2D,r.texture);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,image);if(g.getError()!==g.NO_ERROR)throw Error("texture upload");ready=true;draw();setLoaded(true)}catch{fallback.current()}};
  image.onerror=()=>fallback.current();image.src=IMAGE;
  return()=>{disposed=true;window.clearTimeout(timeout);resize.disconnect();stage.removeEventListener("house-camera",handle);c.removeEventListener("webglcontextlost",contextLost);r.dispose();renderer.current=null};
 },[]);

 useLayoutEffect(()=>{repaint.current()},[seated,transition,ac]);
 useLayoutEffect(()=>{
  if(transition?.step!=="walking"){zoom.current=1;repaint.current();return}
  let id=0,start=performance.now();const run=(t:number)=>{const x=Math.min(1,(t-start)/850);zoom.current=1+(.30)*(x*x*(3-2*x));repaint.current();if(x<1)id=requestAnimationFrame(run)};id=requestAnimationFrame(run);return()=>cancelAnimationFrame(id)
 },[transition?.step]);
 return <div ref={host} className={styles.panorama} data-hall-panorama data-interior-room={room} data-panorama-ready={loaded} data-panorama-transition={transition?.step} style={{"--panorama-backdrop":`url("/spatial-archive/house/${room}.webp")`} as CSSProperties}>
  <canvas ref={canvas} className={styles.canvas} aria-hidden="true"/>
  {ac&&<div ref={airflow} className={styles.airflow} data-ac-airflow aria-hidden="true"><i/><i/><i/><i/></div>}
  <div className={styles.targets}>{SPOTS.map(spot=><button key={spot.id} ref={el=>{if(el)buttons.current.set(spot.id,el);else buttons.current.delete(spot.id)}} type="button" data-panorama-target={spot.id} data-prop={spot.kind} data-panorama-door={spot.room} data-furniture-seat={spot.kind==="seat"?true:undefined} data-furniture-ac={spot.kind==="ac"?true:undefined} data-furniture-lamp={spot.kind==="lamp"?true:undefined} data-coffee-prop={spot.kind==="coffee"?spot.id:undefined} data-coffee-lifted={spot.kind==="coffee"&&refresh.lift?.id===spot.id?"true":undefined} data-hall-picture={spot.kind==="travel"?true:undefined} className={styles.target} aria-hidden="true" tabIndex={-1} aria-label={spot.room?"Open door to "+roomNames[spot.room]:spot.kind==="seat"?(seated?"Stand up":"Sit down"):spot.kind==="ac"?(ac?"Switch air conditioner off":"Switch air conditioner on"):spot.kind==="lamp"?(lamp?"Switch lamp off":"Switch lamp on"):spot.label} aria-pressed={spot.kind==="seat"?seated:spot.kind==="ac"?ac:spot.kind==="lamp"?lamp:undefined}
  onPointerEnter={()=>{if(spot.room)void prefetchRoomImage(spot.room)}} onFocus={()=>{if(spot.room)void prefetchRoomImage(spot.room)}} onClick={e=>{if(transition)return;if(spot.room)onMove(spot.room);else if(spot.kind==="seat")setSeated(v=>!v);else if(spot.kind==="ac"){sound.effect("power");setAc(v=>!v)}else if(spot.kind==="lamp"){sound.effect("power");setLamp(v=>!v)}else if(spot.kind==="resume")onResume();else if(spot.kind==="clock")setClockHint(v=>!v);else if(spot.kind==="coffee")void refresh.start("coffee",spot.id,e.currentTarget);else if(spot.kind==="travel")onInterest(e.currentTarget)}}>
  {spot.kind==="clock"?<><LocalClock/><span data-clock-hint={clockHint}>India Standard Time</span></>:<><i data-lit={spot.kind==="ac"?ac:spot.kind==="lamp"?lamp:undefined}/><span>{spot.kind==="seat"?(seated?"Stand up":"Sit down"):spot.kind==="ac"?(ac?"AC on":"AC off"):spot.kind==="lamp"?(lamp?"Lamp on":"Lamp off"):spot.label}</span></>}</button>)}</div>
  {refresh.layer}
  {seated&&<button className={styles.stand} type="button" data-camera-ui onClick={()=>setSeated(false)}>Stand up ↑</button>}
  {!loaded&&<span className={styles.loading} role="status">Opening the hall…</span>}
 </div>
}
