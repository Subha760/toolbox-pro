import {PDFDocument,PDFName,PDFNumber,PDFRawStream,PDFDict} from "pdf-lib";
import {canvasBlob} from "./document-engines";
const name=(key:string)=>PDFName.of(key);
export async function compressJpegObjects(file:File,quality:number,cancel:()=>boolean,progress:(s:string)=>void){
 if(!Number.isFinite(quality)||quality<.2||quality>.9)throw Error("Choose a valid JPEG quality.");
 const raw=new Uint8Array(await file.arrayBuffer());
 const pdf=await PDFDocument.load(raw,{updateMetadata:false});
 const objects=pdf.context.enumerateIndirectObjects();
 if(objects.some(([,o])=>o instanceof PDFDict&&(o.get(name("Type"))===name("Sig")||o.has(name("ByteRange"))||o.get(name("FT"))===name("Sig"))))throw Error("Signed PDFs are not supported. Keep the signed original.");
 let count=0,seen=0;
 for(const [ref,obj] of objects){
  if(cancel())throw Error("Cancelled.");
  if(!(obj instanceof PDFRawStream))continue;
  const d=obj.dict;
  if(d.get(name("Subtype"))!==name("Image")||d.get(name("Filter"))!==name("DCTDecode")||d.get(name("ColorSpace"))!==name("DeviceRGB")||d.get(name("BitsPerComponent"))?.toString()!=="8")continue;
  if(["SMask","Mask","Decode","DecodeParms","Alternates","ImageMask","SMaskInData","Matte"].some(k=>d.has(name(k))))continue;
  const w=d.get(name("Width")),h=d.get(name("Height"));
  if(!(w instanceof PDFNumber)||!(h instanceof PDFNumber)||w.asNumber()*h.asNumber()>16000000||w.asNumber()<1||h.asNumber()<1)continue;
  seen++;progress("Checking JPEG image "+seen+"…");
  let bitmap:ImageBitmap|null=null;
  try{
   bitmap=await createImageBitmap(new Blob([new Uint8Array(obj.getContents())],{type:"image/jpeg"}),{imageOrientation:"none"});
   if(bitmap.width!==w.asNumber()||bitmap.height!==h.asNumber())continue;
   const c=document.createElement("canvas");c.width=bitmap.width;c.height=bitmap.height;c.getContext("2d")!.drawImage(bitmap,0,0);
   const bytes=new Uint8Array(await (await canvasBlob(c,"image/jpeg",quality)).arrayBuffer());c.width=1;c.height=1;
   if(bytes.length>=obj.getContents().length)continue;
   const replacement=d.clone(pdf.context);replacement.set(name("Length"),PDFNumber.of(bytes.length));
   pdf.context.assign(ref,PDFRawStream.of(replacement,bytes));count++;
  }catch{/* A JPEG that cannot be decoded safely is left unchanged. */}finally{bitmap?.close();}
 }
 if(cancel())throw Error("Cancelled.");
 const bytes=count?new Uint8Array(await pdf.save({useObjectStreams:true})):raw;
 const smaller=bytes.length<raw.length;
 return {blob:new Blob([smaller?bytes:raw],{type:"application/pdf"}),message:smaller?"Optimized "+count+" JPEG image(s). "+Math.round(raw.length/1024)+" KB → "+Math.round(bytes.length/1024)+" KB. Text and other objects retained. Review the result.":"No net size reduction. Original file returned unchanged."};
}
