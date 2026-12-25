import {assetUrl} from "./router";
const absolute=(path:string)=>new URL(assetUrl("vendor/"+path),location.origin).href;
let pdfModule:Promise<any>|undefined;
export async function openPdf(file:File){
 if(file.size>40*1024*1024)throw Error("Choose a PDF under 40 MB.");
 const url=absolute("pdf/pdf.mjs");
 pdfModule??=import(/* @vite-ignore */ url).catch(e=>{pdfModule=undefined;throw e;});
 const pdf=await pdfModule;pdf.GlobalWorkerOptions.workerSrc=absolute("pdf/pdf.worker.mjs");
 const task=pdf.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,enableXfa:false,cMapUrl:absolute("pdf/cmaps/"),cMapPacked:true,standardFontDataUrl:absolute("pdf/standard_fonts/"),wasmUrl:absolute("pdf/wasm/"),iccUrl:absolute("pdf/iccs/")});
 try{const doc=await task.promise;if(doc.numPages>50)throw Error("Choose a document with at most 50 pages.");return doc;}catch(e){await task.destroy().catch(()=>{});throw e;}
}
export async function renderPage(doc:any,pageNumber:number,scale:number){
 const page=await doc.getPage(pageNumber),original=page.getViewport({scale:1}),viewport=page.getViewport({scale});
 if(viewport.width*viewport.height>16_000_000)throw Error("Page is too large at this resolution.");
 const canvas=document.createElement("canvas");canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
 const ctx=canvas.getContext("2d")!;ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);
 await page.render({canvas,canvasContext:ctx,viewport,background:"#fff"}).promise;
 return {canvas,width:original.width,height:original.height};
}
export const canvasBlob=(canvas:HTMLCanvasElement,type="image/png",quality=.82)=>new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("Image export failed.")),type,quality));
let ocrScript:Promise<any>|undefined;
async function ocrModule(){
 const w=window as Window & {Tesseract?:any};if(w.Tesseract)return w.Tesseract;
 ocrScript??=new Promise((resolve,reject)=>{const script=document.createElement("script");script.src=absolute("ocr/tesseract.min.js");script.onload=()=>w.Tesseract?resolve(w.Tesseract):reject(Error("OCR engine unavailable."));script.onerror=()=>{script.remove();reject(Error("OCR runtime could not load."));};document.head.append(script);}).catch(e=>{ocrScript=undefined;throw e;});
 return ocrScript;
}
export async function startOcr(logger:(progress:any)=>void,language="eng"){
 const t=await ocrModule();
 if(!["eng","hin","ben","eng+hin","eng+ben"].includes(language))throw Error("Unsupported OCR language.");
 return t.createWorker(language.split("+"),1,{workerPath:absolute("ocr/worker.min.js"),corePath:absolute("ocr/core/"),langPath:absolute("ocr/lang/"),workerBlobURL:false,logger});
}
export type Redaction={page:number;x:number;y:number;w:number;h:number};
export function paintRedactions(canvas:HTMLCanvasElement,boxes:Redaction[],page:number){
 const ctx=canvas.getContext("2d")!;ctx.fillStyle="#000";
 for(const b of boxes.filter(x=>x.page===page)){const left=Math.max(0,Math.floor(b.x*canvas.width)-2),top=Math.max(0,Math.floor(b.y*canvas.height)-2);const right=Math.min(canvas.width,Math.ceil((b.x+b.w)*canvas.width)+2),bottom=Math.min(canvas.height,Math.ceil((b.y+b.h)*canvas.height)+2);ctx.fillRect(left,top,right-left,bottom-top);}
}
