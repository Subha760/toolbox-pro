import React,{useEffect,useRef,useState} from "react";
import {saveDownload} from "./download";
import {canvasBlob} from "./document-engines";
import "./document-studio.css";
const presets=[0,90,180,270];
export default function MediaStudio({mode}:{mode:string}){
 const photo=mode==="photo";
 const [file,setFile]=useState<File|null>(null),[url,setUrl]=useState(""),[result,setResult]=useState<Blob|null>(null),[resultUrl,setResultUrl]=useState(""),[status,setStatus]=useState(""),[busy,setBusy]=useState(false),[progress,setProgress]=useState(0);
 const [brightness,setBrightness]=useState(100),[contrast,setContrast]=useState(100),[saturation,setSaturation]=useState(100),[rotation,setRotation]=useState(0),[crop,setCrop]=useState(0),[edge,setEdge]=useState(720),[bitrate,setBitrate]=useState(1000),[accepted,setAccepted]=useState(false);
 const video=useRef<HTMLVideoElement>(null),stop=useRef<(()=>void)|null>(null);
 useEffect(()=>{if(!file){setUrl("");return;}const u=URL.createObjectURL(file);setUrl(u);return()=>URL.revokeObjectURL(u);},[file]);
 useEffect(()=>{if(!result){setResultUrl("");return;}const u=URL.createObjectURL(result);setResultUrl(u);return()=>URL.revokeObjectURL(u);},[result]);
 useEffect(()=>()=>{stop.current?.();},[]);
 async function run(){
  if(!file||busy)return;setBusy(true);setResult(null);setProgress(0);setStatus("Processing locally…");
  try{
   if(file.size>80*1024*1024)throw Error("Select a file under 80 MB.");
   if(photo){
    const bitmap=await createImageBitmap(file);try{if(bitmap.width*bitmap.height>24_000_000)throw Error("Image exceeds 24 megapixels.");
     const sw=Math.max(1,Math.floor(bitmap.width*(1-2*crop/100))),sh=Math.max(1,Math.floor(bitmap.height*(1-2*crop/100))),sx=Math.floor((bitmap.width-sw)/2),sy=Math.floor((bitmap.height-sh)/2);
     const c=document.createElement("canvas"),turned=rotation%180!==0;c.width=turned?sh:sw;c.height=turned?sw:sh;const ctx=c.getContext("2d")!;ctx.translate(c.width/2,c.height/2);ctx.rotate(rotation*Math.PI/180);ctx.filter="brightness("+brightness+"%) contrast("+contrast+"%) saturate("+saturation+"%)";ctx.drawImage(bitmap,sx,sy,sw,sh,-sw/2,-sh/2,sw,sh);
     setResult(await canvasBlob(c));setProgress(100);setStatus("Photo ready. Compare it with the original.");}finally{bitmap.close();}
   }else{
    if(!accepted)throw Error("Confirm that this export removes audio.");
    const candidate=video.current;if(!candidate||candidate.readyState<2||!Number.isFinite(candidate.duration)||candidate.duration>120||candidate.duration<=0)throw Error("Choose a browser-supported video of at most 120 seconds and wait for it to load.");
    const v:HTMLVideoElement=candidate;
    if(typeof MediaRecorder==="undefined"||!HTMLCanvasElement.prototype.captureStream)throw Error("Video encoding is unavailable on this browser.");
    const mime=["video/webm;codecs=vp9","video/webm;codecs=vp8","video/mp4"].find(x=>MediaRecorder.isTypeSupported(x));if(!mime)throw Error("No supported video encoder.");
    const scale=Math.min(1,edge/Math.max(v.videoWidth,v.videoHeight)),canvas=document.createElement("canvas");canvas.width=Math.max(2,Math.floor(v.videoWidth*scale/2)*2);canvas.height=Math.max(2,Math.floor(v.videoHeight*scale/2)*2);const ctx=canvas.getContext("2d")!;
    v.pause();v.currentTime=0;if(v.seeking)await new Promise<void>((resolve,reject)=>{const timeout=window.setTimeout(()=>{v.removeEventListener("seeked",done);reject(Error("Could not seek video."));},5000);function done(){clearTimeout(timeout);resolve();}v.addEventListener("seeked",done,{once:true});});
    const stream=canvas.captureStream(24);let recorder:MediaRecorder;
    try{recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:bitrate*1000});}catch(e){stream.getTracks().forEach(t=>t.stop());throw e;}
    const chunks:Blob[]=[];let cancelled=false,frame=0,timer=0;v.muted=true;
    const blob=await new Promise<Blob>((resolve,reject)=>{
     function cleanup(){cancelAnimationFrame(frame);clearTimeout(timer);v.pause();v.removeEventListener("ended",finish);v.removeEventListener("error",fail);stream.getTracks().forEach(t=>t.stop());stop.current=null;}
     function finish(){if(recorder.state!=="inactive")recorder.stop();}
     function fail(){cancelled=true;finish();}
     stop.current=()=>{cancelled=true;finish();};
     recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);if(chunks.reduce((n,c)=>n+c.size,0)>80*1024*1024)fail();};
     recorder.onerror=()=>{cleanup();reject(Error("Video encoder failed."));};
     recorder.onstop=()=>{cleanup();cancelled?reject(Error("Video compression cancelled or exceeded the output limit.")):resolve(new Blob(chunks,{type:recorder.mimeType}));};
     const draw=()=>{if(recorder.state==="inactive"||cancelled)return;ctx.drawImage(v,0,0,canvas.width,canvas.height);setProgress(Math.min(99,Math.round(v.currentTime/v.duration*100)));frame=requestAnimationFrame(draw);};
     try{ctx.drawImage(v,0,0,canvas.width,canvas.height);recorder.start(500);v.addEventListener("ended",finish);v.addEventListener("error",fail);timer=window.setTimeout(fail,Math.ceil(v.duration*1000)+20000);void v.play().then(draw).catch(fail);}catch(e){cleanup();reject(e);}
    });
    setResult(blob);setProgress(100);setStatus("Silent video ready. Original "+Math.ceil(file.size/1024)+" KB; output "+Math.ceil(blob.size/1024)+" KB. "+(blob.size<file.size?"Size reduced.":"Output not smaller."));
   }
  }catch(e){setStatus(e instanceof Error?e.message:"Processing failed.");}finally{setBusy(false);}
 }
 const range=(name:string,value:number,set:(v:number)=>void,min:number,max:number)=> <label>{name} · {value}<input aria-label={name} type="range" min={min} max={max} value={value} onChange={e=>set(+e.target.value)}/></label>;
 return <section className="tool-panel doc-studio"><div className="doc-controls"><label className="advanced-drop">Choose source file<input aria-label="Source file" type="file" accept={photo?"image/*":"video/*"} disabled={busy} onChange={e=>{setFile(e.target.files?.[0]||null);setResult(null);setStatus("");setProgress(0);}}/></label>
 {photo?<><div className="media-preview">{url&&<img src={url} alt="Original image preview" style={{filter:"brightness("+brightness+"%) contrast("+contrast+"%) saturate("+saturation+"%)",transform:"rotate("+rotation+"deg)",clipPath:"inset("+crop+"%)"}}/>}</div>{range("Brightness",brightness,setBrightness,20,180)}{range("Contrast",contrast,setContrast,20,180)}{range("Saturation",saturation,setSaturation,0,200)}{range("Center crop percent",crop,setCrop,0,40)}<label>Rotation<select value={rotation} onChange={e=>setRotation(+e.target.value)}>{presets.map(p=><option key={p}>{p}</option>)}</select></label><button className="daily-secondary" onClick={()=>{setBrightness(100);setContrast(100);setSaturation(100);setRotation(0);setCrop(0);}}>Reset adjustments</button></>:<>{url&&<video ref={video} src={url} controls={!busy} muted playsInline preload="auto"/>}<label>Maximum edge<select value={edge} onChange={e=>setEdge(+e.target.value)}><option value="480">480 px</option><option value="720">720 px</option><option value="1080">1080 px</option></select></label><label>Video bitrate<select value={bitrate} onChange={e=>setBitrate(+e.target.value)}><option value="500">500 kbps</option><option value="1000">1000 kbps</option><option value="2000">2000 kbps</option></select></label><p>Browser encoding runs in real time. This version exports video only, without audio. Use clips up to two minutes. Keep this tab visible.</p><label><input type="checkbox" checked={accepted} onChange={e=>setAccepted(e.target.checked)}/> I want a silent video.</label></>}
 <button className="daily-primary" disabled={!file||busy||(!photo&&!accepted)} onClick={()=>void run()}>{busy?"Processing…":"Run Studio"}</button>{busy&&!photo&&<button className="daily-secondary" onClick={()=>stop.current?.()}>Cancel</button>}</div><div className="doc-output"><h2>Review & export</h2><progress value={progress} max={100}/><p role="status">{status||"Results appear here."}</p>{resultUrl&&(photo?<img src={resultUrl} alt="Edited photo"/>:<video src={resultUrl} controls playsInline/>)}{result&&<button className="daily-primary" onClick={()=>saveDownload(result,photo?"edited-photo.png":result.type.includes("mp4")?"compressed-video.mp4":"compressed-video.webm")}>Save file</button>}</div></section>;
}
