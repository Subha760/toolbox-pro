import React,{useEffect,useRef,useState} from "react";
import {saveDownload} from "./download";
import {csvToJson,jwtInspect,diffLines,srtToVtt,calendarFile,wavBytes,zipFiles} from "./studio-engine.mjs";
import { stageTransfer } from "./local-transfer";
import { navigate } from "./router";
import "./advanced-studio.css";
const imageBlob=(canvas:HTMLCanvasElement,type="image/png",quality=.85)=>new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("Export failed.")),type,quality));
const textModes=["csv","jwt","diff","subtitle"];
const examples:Record<string,string>={csv:"name,quantity\nApples,3",jwt:"eyJhbGciOiJub25lIn0.eyJzdWIiOiJkZW1vIn0.",diff:"First line\nOld line",subtitle:"1\n00:00:01,000 --> 00:00:03,000\nHello"};
export function AdvancedStudio({mode}:{mode:string}){
 const [input,setInput]=useState(examples[mode]||""),[second,setSecond]=useState("First line\nNew line"),[result,setResult]=useState(""),[status,setStatus]=useState(""),[busy,setBusy]=useState(false);
 const [files,setFiles]=useState<File[]>([]),[width,setWidth]=useState("1200"),[quality,setQuality]=useState(".85"),[start,setStart]=useState("0"),[end,setEnd]=useState("5"),[title,setTitle]=useState(mode==="pdf-watermark"?"DRAFT":"Make today count"),[color,setColor]=useState("#16634e"),[shape,setShape]=useState("1080x1080"),[calendarStart,setCalendarStart]=useState(""),[calendarEnd,setCalendarEnd]=useState("");
 const [outputs,setOutputs]=useState<{name:string;blob:Blob}[]>([]),[progress,setProgress]=useState(0);
 const cancelled=useRef(false),video=useRef<HTMLVideoElement>(null),[videoUrl,setVideoUrl]=useState("");
 useEffect(()=>{if(mode!=="video"||!files[0]){setVideoUrl("");return;}const u=URL.createObjectURL(files[0]);setVideoUrl(u);return()=>URL.revokeObjectURL(u);},[files,mode]);
 useEffect(()=>()=>{cancelled.current=true},[]);
 const add=(name:string,blob:Blob)=>({name,blob});
 const run=async()=>{
  cancelled.current=false;setBusy(true);setStatus("");setResult("");setOutputs([]);setProgress(0);
  try{
   let next:{name:string;blob:Blob}[]=[];
   if(textModes.includes(mode)){
    const value=mode==="csv"?JSON.stringify(csvToJson(input),null,2):mode==="jwt"?JSON.stringify(jwtInspect(input),null,2):mode==="diff"?diffLines(input,second):srtToVtt(input);
    setResult(value);next=[add(mode==="subtitle"?"subtitles.vtt":mode==="diff"?"comparison.txt":"result.json",new Blob([value],{type:"text/plain;charset=utf-8"}))];
   }else if(mode==="calendar"){next=[add("event.ics",new Blob([calendarFile(title,calendarStart,calendarEnd,crypto.randomUUID()+"@toolinger")],{type:"text/calendar"}))];}
   else if(mode==="graphic"){
    const [w,h]=shape.split("x").map(Number),c=document.createElement("canvas");c.width=w;c.height=h;const ctx=c.getContext("2d")!;
    ctx.fillStyle=color;ctx.fillRect(0,0,w,h);ctx.strokeStyle="#fff";ctx.lineWidth=3;ctx.strokeRect(50,50,w-100,h-100);ctx.fillStyle="#fff";ctx.textAlign="center";ctx.font="bold "+Math.round(w*.062)+"px Georgia";
    const words=title.trim().split(/\s+/),lines:string[]=[];let line="";for(const word of words){if(ctx.measureText(line+" "+word).width>w*.78&&line){lines.push(line);line=word;}else line+=(line?" ":"")+word;}if(line)lines.push(line);if(!title.trim()||lines.length>8||lines.some(l=>ctx.measureText(l).width>w*.85))throw Error("Use a shorter headline.");lines.forEach((l,i)=>ctx.fillText(l,w/2,h/2+(i-(lines.length-1)/2)*w*.085));next=[add("social-graphic.png",await imageBlob(c))];
   }else{
    if(!files.length)throw Error("Choose a file first.");
    if(files.some(f=>f.size>40*1024*1024)||files.reduce((n,f)=>n+f.size,0)>80*1024*1024)throw Error("Limit files to 40 MB each and 80 MB total.");
    if(mode==="image-batch"){
     const max=Number(width),q=Number(quality);if(!Number.isInteger(max)||max<16||max>4096||!Number.isFinite(q)||q<.1||q>1)throw Error("Choose a maximum edge of 16–4096 pixels and quality .1–1.");
     for(let i=0;i<files.length;i++){if(cancelled.current)break;const bmp=await createImageBitmap(files[i]);try{if(bmp.width*bmp.height>24000000)throw Error("Image exceeds 24 megapixels.");const scale=Math.min(1,max/Math.max(bmp.width,bmp.height));const c=document.createElement("canvas");c.width=Math.max(1,Math.round(bmp.width*scale));c.height=Math.max(1,Math.round(bmp.height*scale));const ctx=c.getContext("2d")!;ctx.fillStyle="#fff";ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(bmp,0,0,c.width,c.height);next.push(add((i+1)+"-"+files[i].name.replace(/\.[^.]+$/,"")+".jpg",await imageBlob(c,"image/jpeg",q)));setProgress(Math.round((i+1)/files.length*100));}finally{bmp.close();}}
    }else if(mode==="pdf-watermark"||mode==="pdf-clean"){
     const {PDFDocument,StandardFonts,rgb,degrees}=await import("pdf-lib");const source=await PDFDocument.load(await files[0].arrayBuffer());if(source.getPageCount()>250)throw Error("Limit PDF files to 250 pages.");
     let pdf=source;if(mode==="pdf-clean"){pdf=await PDFDocument.create({updateMetadata:false});for(const p of await pdf.copyPages(source,source.getPageIndices()))pdf.addPage(p);}else{if(!title.trim()||title.length>100||/[^\x20-\x7e]/.test(title))throw Error("Use 1–100 printable ASCII characters.");const font=await pdf.embedFont(StandardFonts.HelveticaBold);for(const p of pdf.getPages()){const size=Math.min(32,p.getWidth()*.75/font.widthOfTextAtSize(title,1));p.drawText(title,{x:p.getWidth()*.12,y:p.getHeight()*.45,size,font,color:rgb(.3,.3,.3),opacity:.25,rotate:degrees(20)});}}
     const bytes=await pdf.save();next=[add(mode==="pdf-clean"?"clean-copy.pdf":"watermarked.pdf",new Blob([new Uint8Array(bytes)],{type:"application/pdf"}))];
    }else if(mode==="audio"){
     const ctx=new AudioContext();try{const decoded=await ctx.decodeAudioData(await files[0].arrayBuffer());if(!Number.isFinite(+start)||!Number.isFinite(+end)||+end>decoded.duration||+end<=+start)throw Error("Choose start and end within "+decoded.duration.toFixed(2)+" seconds.");next=[add("trimmed.wav",new Blob([wavBytes(decoded,+start,+end)],{type:"audio/wav"}))];}finally{await ctx.close();}
    }else if(mode==="video"){
     const v=video.current;if(!v||v.readyState<2||!v.videoWidth||v.seeking)throw Error("Wait for video to load and seek to the desired frame.");if(v.videoWidth*v.videoHeight>24000000)throw Error("Frame exceeds 24 megapixels.");const c=document.createElement("canvas");c.width=v.videoWidth;c.height=v.videoHeight;c.getContext("2d")!.drawImage(v,0,0);next=[add("video-frame.png",await imageBlob(c))];
    }else throw Error("Unsupported workspace.");
   }
   if(cancelled.current){setStatus("Cancelled. No new files retained.");return;}setOutputs(next);setProgress(100);setStatus(next.length+" result"+(next.length===1?"":"s")+" ready. Review and save.");
  }catch(e){if(!cancelled.current)setStatus(e instanceof Error?e.message:"Unable to process input.");}finally{setBusy(false);}
 };
 const fileMode=["image-batch","pdf-watermark","pdf-clean","audio","video"].includes(mode);
 return <section className="advanced-studio tool-panel"><div className="advanced-grid"><div className="advanced-controls"><h2>{fileMode?"Source files":"Compose"}</h2>
 {fileMode&&<label className="advanced-drop">Choose local {mode==="image-batch"?"images":"file"}<input aria-label="Source files" type="file" multiple={mode==="image-batch"} accept={mode==="image-batch"?"image/*":mode==="audio"?"audio/*":mode==="video"?"video/*":"application/pdf,.pdf"} disabled={busy} onChange={e=>{setFiles(Array.from(e.target.files||[]).slice(0,12));setOutputs([]);setStatus("");}}/><small>{files.length?files.map(x=>x.name).join(", "):"Nothing leaves your device."}</small></label>}
 {textModes.includes(mode)&&<label>Input<textarea aria-label="Studio input" value={input} onChange={e=>setInput(e.target.value)} disabled={busy}/></label>}
 {mode==="diff"&&<label>Updated text<textarea aria-label="Updated text" value={second} onChange={e=>setSecond(e.target.value)}/></label>}
 {["graphic","calendar","pdf-watermark"].includes(mode)&&<label>Title or text<input aria-label="Title or text" value={title} maxLength={200} onChange={e=>setTitle(e.target.value)}/></label>}
 {mode==="image-batch"&&<><label>Maximum edge (px)<input type="number" value={width} onChange={e=>setWidth(e.target.value)}/></label><label>JPEG quality<input type="range" min=".1" max="1" step=".05" value={quality} onChange={e=>setQuality(e.target.value)}/>{Math.round(+quality*100)}%</label><p>Up to 12 images. Resize, compress and re-encode in one step; transparency becomes white. Original files stay unchanged.</p></>}
 {mode==="graphic"&&<><label>Canvas size<select value={shape} onChange={e=>setShape(e.target.value)}><option>1080x1080</option><option>1080x1350</option><option>1920x1080</option></select></label><label>Background<input type="color" value={color} onChange={e=>setColor(e.target.value)}/></label><div className="graphic-preview" style={{background:color,aspectRatio:shape.replace("x","/")}}>{title}</div></>}
 {mode==="calendar"&&<><label>Start (local time)<input type="datetime-local" value={calendarStart} onChange={e=>setCalendarStart(e.target.value)}/></label><label>End (local time)<input type="datetime-local" value={calendarEnd} onChange={e=>setCalendarEnd(e.target.value)}/></label></>}
 {mode==="audio"&&<><label>Start seconds<input type="number" min="0" step=".1" value={start} onChange={e=>setStart(e.target.value)}/></label><label>End seconds<input type="number" min="0" step=".1" value={end} onChange={e=>setEnd(e.target.value)}/></label><p>Browser-supported audio only. Exports uncompressed WAV.</p></>}
 {mode==="video"&&videoUrl&&<video ref={video} src={videoUrl} controls preload="auto" style={{width:"100%"}}/>}
 {mode==="jwt"&&<p>Decoding is not authentication. Never paste a production secret or assume a decoded token is trusted.</p>}
 {mode==="pdf-clean"&&<p>Document-level metadata is not carried into the new document. Page content and embedded objects may still contain sensitive information. This is not redaction.</p>}
 <div className="advanced-actions"><button className="daily-primary" disabled={busy} onClick={run}>{busy?"Processing…":"Run Studio"}</button>{busy&&mode==="image-batch"&&<button className="daily-secondary" onClick={()=>{cancelled.current=true;setStatus("Cancelling after current image…");}}>Cancel batch</button>}</div></div>
 <div className="advanced-output"><h2>Review & export</h2><progress value={progress} max={100}/><p role="status">{status||"Results appear here after processing."}</p>{textModes.includes(mode)&&<textarea aria-label="Studio result" readOnly value={result}/>}
 {mode==="image-batch"&&outputs.length>0&&<div className="advanced-actions"><button className="daily-secondary" onClick={async()=>{try{saveDownload(await zipFiles(outputs),"toolinger-images.zip");}catch(e){setStatus(e instanceof Error?e.message:"ZIP export failed.");}}}>Save all as ZIP</button><button className="daily-primary" onClick={()=>{stageTransfer("image-to-pdf",outputs.map(o=>new File([o.blob],o.name,{type:o.blob.type})));navigate("tools/image-to-pdf");}}>Continue to Image to PDF</button></div>}
 {outputs.map(o=><div className="advanced-file" key={o.name}><span>{o.name}<small>{Math.ceil(o.blob.size/1024)} KB</small></span><button className="daily-secondary" onClick={()=>saveDownload(o.blob,o.name)}>Save file</button></div>)}</div></div></section>;
}
