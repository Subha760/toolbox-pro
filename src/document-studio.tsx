import React,{useEffect,useRef,useState} from "react";
import {openPdf,renderPage,canvasBlob,startOcr,paintRedactions,type Redaction} from "./document-engines";
import {zipFiles} from "./studio-engine.mjs";
import {saveDownload} from "./download";
import "./document-studio.css";
type Result={name:string;blob:Blob};
export default function DocumentStudio({mode}:{mode:string}){
 const [file,setFile]=useState<File|null>(null),[doc,setDoc]=useState<any>(null),[page,setPage]=useState(1),[preview,setPreview]=useState(""),[boxes,setBoxes]=useState<Redaction[]>([]),[draft,setDraft]=useState<Redaction|null>(null),[approved,setApproved]=useState(false);
 const [busy,setBusy]=useState(false),[status,setStatus]=useState(""),[quality,setQuality]=useState(".65"),[scale,setScale]=useState("1.5"),[outputs,setOutputs]=useState<Result[]>([]),[text,setText]=useState("");
 const documentRef=useRef<any>(null),ocrRef=useRef<any>(null),cancel=useRef(false),drag=useRef<{x:number;y:number}|null>(null);
 const [language,setLanguage]=useState("eng");
 const redaction=mode==="redact",ocr=mode.startsWith("ocr"),imageOnly=mode==="ocr-image",preserve=mode==="preserve";
 useEffect(()=>()=>{cancel.current=true;void documentRef.current?.destroy();void ocrRef.current?.terminate().catch(()=>{});},[]);
 useEffect(()=>{if(!redaction||!doc)return;let dead=false,url="";setPreview("");void (async()=>{try{const {canvas}=await renderPage(doc,page,1.15);const blob=await canvasBlob(canvas);if(!dead){url=URL.createObjectURL(blob);setPreview(url);}}catch(e){if(!dead)setStatus(e instanceof Error?e.message:"Preview failed.");}})();return()=>{dead=true;if(url)URL.revokeObjectURL(url);};},[doc,page,redaction]);
 async function choose(next:File|null){cancel.current=false;setFile(next);setBoxes([]);setApproved(false);setOutputs([]);setText("");setDoc(null);setPreview("");setPage(1);setStatus("");const old=documentRef.current;documentRef.current=null;if(old)await old.destroy().catch(()=>{});if(next&&redaction){setBusy(true);try{const loaded=await openPdf(next);if(cancel.current){await loaded.destroy();return;}documentRef.current=loaded;setDoc(loaded);setStatus("Drag a rectangle over every area to remove.");}catch(e){setStatus(e instanceof Error?e.message:"PDF could not be opened.");}finally{setBusy(false);}}}
 const point=(e:React.PointerEvent<HTMLDivElement>)=>{const r=e.currentTarget.getBoundingClientRect();return {x:Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),y:Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))};};
 function update(e:React.PointerEvent<HTMLDivElement>){if(!drag.current)return;const p=point(e),a=drag.current;setDraft({page,x:Math.min(a.x,p.x),y:Math.min(a.y,p.y),w:Math.abs(a.x-p.x),h:Math.abs(a.y-p.y)});}
 async function run(){
  if(!file||busy)return;cancel.current=false;setBusy(true);setStatus("Preparing local processing…");setOutputs([]);setText("");
  let temporary:any=null,worker:any=null;
  try{
   if(file.size>40*1024*1024)throw Error("Choose a file smaller than 40 MB.");
   if(redaction&&(!doc||!boxes.length||!approved))throw Error("Mark redactions and confirm review of every page.");
   if(preserve){
    const {compressJpegObjects}=await import("./pdf-preserve");
    const r=await compressJpegObjects(file,Number(quality),()=>cancel.current,(s)=>setStatus(s));
    if(cancel.current)return;
    setOutputs([{name:"optimized.pdf",blob:r.blob}]);setStatus(r.message);return;
   }
   const source=imageOnly?null:doc||(temporary=await openPdf(file));
   if(cancel.current)return;
   if(ocr){worker=await startOcr((m:any)=>{if(!cancel.current)setStatus((m.status||"Recognizing")+" "+Math.round((m.progress||0)*100)+"%");},language);ocrRef.current=worker;if(cancel.current)return;}
   const output:Result[]=[];const passages:string[]=[];
   if(imageOnly){const bitmap=await createImageBitmap(file);try{if(bitmap.width*bitmap.height>16_000_000)throw Error("Image exceeds 16 megapixels.");const canvas=document.createElement("canvas");canvas.width=bitmap.width;canvas.height=bitmap.height;canvas.getContext("2d")!.drawImage(bitmap,0,0);passages.push((await worker.recognize(canvas)).data.text);}finally{bitmap.close();}}
   else{
    const {PDFDocument}=await import("pdf-lib");const rebuild=mode==="compress"||redaction?await PDFDocument.create():null;
    for(let p=1;p<=source.numPages;p++){
     if(cancel.current)return;setStatus("Processing page "+p+" of "+source.numPages);
     const {canvas,width,height}=await renderPage(source,p,redaction?2:Number(scale));
     if(ocr)passages.push("Page "+p+"\n"+(await worker.recognize(canvas)).data.text);
     else if(rebuild){if(redaction)paintRedactions(canvas,boxes,p);const blob=await canvasBlob(canvas,redaction?"image/png":"image/jpeg",Number(quality));const bytes=await blob.arrayBuffer();const img=redaction?await rebuild.embedPng(bytes):await rebuild.embedJpg(bytes);rebuild.addPage([width,height]).drawImage(img,{x:0,y:0,width,height});}
     else output.push({name:"page-"+p+".png",blob:await canvasBlob(canvas)});
     canvas.width=1;canvas.height=1;
    }
    if(rebuild){const bytes=new Uint8Array(await rebuild.save());output.push({name:redaction?"flattened-redacted.pdf":"raster-compressed.pdf",blob:new Blob([bytes],{type:"application/pdf"})});}
   }
   if(cancel.current)return;
   if(ocr){const result=passages.join("\n\n");setText(result);output.push({name:"recognized-text.txt",blob:new Blob([result],{type:"text/plain;charset=utf-8"})});}
   setOutputs(output);const size=output.reduce((n,r)=>n+r.blob.size,0);
   setStatus(mode==="compress"?"Output "+Math.round(size/1024)+" KB; original "+Math.round(file.size/1024)+" KB. "+(size<file.size?"Size reduced.":"Output is not smaller; retain the original."):"Processing complete. Review the output before relying on it.");
  }catch(e){if(!cancel.current)setStatus(e instanceof Error?e.message:"Local document processing failed.");}
  finally{if(worker){await worker.terminate().catch(()=>{});if(ocrRef.current===worker)ocrRef.current=null;}if(temporary)await temporary.destroy().catch(()=>{});setBusy(false);if(cancel.current)setStatus("Cancelled.");}
 }
 return <section className="tool-panel doc-studio"><div className="doc-controls"><label className="advanced-drop">Choose source file<input aria-label="Source file" type="file" accept={imageOnly?"image/*":"application/pdf,.pdf"} disabled={busy} onChange={e=>void choose(e.target.files?.[0]||null)}/><small>{file?.name||"Files never leave this device."}</small></label>
 {preserve&&<><label>JPEG quality <input aria-label="JPEG quality" type="range" min=".2" max=".9" step=".05" value={quality} onChange={e=>setQuality(e.target.value)}/>{Math.round(+quality*100)}%</label><p>Optimizes eligible embedded RGB JPEG images in unsigned PDFs while retaining text and vector objects. Complex images are skipped. This rewrites the PDF, so do not use for signed or archival originals. If the result is not smaller, the original is returned unchanged.</p></>}
 {mode==="compress"&&<><label>JPEG quality <input aria-label="JPEG quality" type="range" min=".2" max=".9" step=".05" value={quality} onChange={e=>setQuality(e.target.value)}/>{Math.round(+quality*100)}%</label><p>Raster compression rebuilds the document as images. Searchable text, links, forms, signatures and accessibility structure are lost. Use on scanned copies, not original signed PDFs.</p></>}
 {!redaction&&!imageOnly&&!preserve&&<label>Render resolution<select aria-label="Render resolution" value={scale} onChange={e=>setScale(e.target.value)}><option value="1">Standard</option><option value="1.5">Detailed</option><option value="2">High</option></select></label>}
 {ocr&&<><label>OCR language<select aria-label="OCR language" disabled={busy} value={language} onChange={e=>setLanguage(e.target.value)}><option value="eng">English</option><option value="hin">हिंदी — Hindi</option><option value="ben">বাংলা — Bengali</option><option value="eng+hin">English + Hindi</option><option value="eng+ben">English + Bengali</option></select></label><p>Printed-text recognition uses local language models. Verify all results against the original.</p></>}
 {redaction&&<><p>All pages are rebuilt as images; original text, PDF objects, metadata and links are not copied. Mark all sensitive content, including every appearance on every page. Review the downloaded copy before sharing.</p>{doc&&<div className="redaction-tools"><button className="daily-secondary" disabled={busy||page===1} onClick={()=>setPage(p=>p-1)}>Previous</button><span>Page {page} / {doc.numPages}</span><button className="daily-secondary" disabled={busy||page===doc.numPages} onClick={()=>setPage(p=>p+1)}>Next</button><button className="daily-secondary" disabled={busy||!boxes.some(b=>b.page===page)} onClick={()=>{setBoxes(b=>b.filter(x=>x.page!==page));setApproved(false);}}>Clear page marks</button></div>}{preview&&<div className="redaction-canvas" aria-label="PDF page redaction preview" onPointerDown={e=>{if(busy)return;e.currentTarget.setPointerCapture(e.pointerId);drag.current=point(e);setDraft(null);}} onPointerMove={update} onPointerUp={e=>{if(!drag.current)return;const p=point(e),a=drag.current;drag.current=null;setDraft(null);if(Math.abs(a.x-p.x)>.003&&Math.abs(a.y-p.y)>.003){setBoxes(b=>[...b,{page,x:Math.min(a.x,p.x),y:Math.min(a.y,p.y),w:Math.abs(a.x-p.x),h:Math.abs(a.y-p.y)}]);setApproved(false);}}} onPointerCancel={()=>{drag.current=null;setDraft(null);}}><img src={preview} alt={"PDF page "+page} draggable={false}/>{[...boxes.filter(b=>b.page===page),...(draft?[draft]:[])].map((b,i)=><i key={i} style={{left:(b.x*100)+"%",top:(b.y*100)+"%",width:(b.w*100)+"%",height:(b.h*100)+"%"}}/>)}</div>}{doc&&<div className="redaction-tools"><button className="daily-secondary" disabled={busy} onClick={()=>{setBoxes(b=>[...b,{page,x:0,y:0,w:1,h:1}]);setApproved(false);}}>Redact full page</button><span>{boxes.length} marked areas</span></div>}<label><input type="checkbox" checked={approved} onChange={e=>setApproved(e.target.checked)}/> I reviewed all pages and accept flattening.</label></>}
 <button className="daily-primary" disabled={!file||busy||(redaction&&(!approved||!boxes.length))} onClick={()=>void run()}>{busy?"Processing…":"Run Studio"}</button>{busy&&<button className="daily-secondary" onClick={()=>{cancel.current=true;setStatus("Cancelling…");void ocrRef.current?.terminate().catch(()=>{});}}>Cancel</button>}</div><div className="doc-output"><h2>Review & export</h2><p role="status">{status||"Choose a file to start."}</p>{ocr&&<textarea aria-label="Recognized text" readOnly value={text}/>} {outputs.map(o=><div className="advanced-file" key={o.name}><span>{o.name}<small>{Math.ceil(o.blob.size/1024)} KB</small></span><button className="daily-secondary" onClick={()=>saveDownload(o.blob,o.name)}>Save file</button></div>)}{outputs.length>1&&<button className="daily-primary" onClick={async()=>{try{saveDownload(await zipFiles(outputs),"pages.zip");}catch(e){setStatus(e instanceof Error?e.message:"ZIP failed.");}}}>Save all as ZIP</button>}</div></section>;
}
