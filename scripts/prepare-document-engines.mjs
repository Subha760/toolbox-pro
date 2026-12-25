import {execFileSync} from "node:child_process";
import {mkdtemp,rm,mkdir,cp,readdir,writeFile,readFile,access} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
const target=resolve("public/vendor");
const versions={pdf:"pdfjs-dist@5.7.284",ocr:"tesseract.js@6.0.1",core:"tesseract.js-core@6.0.0",eng:"@tesseract.js-data/eng@1.0.0",hin:"@tesseract.js-data/hin@1.0.0",ben:"@tesseract.js-data/ben@1.0.0"};
const marker=JSON.stringify(versions);
try{if(await readFile(join(target,"versions.json"),"utf8")===marker){await access(join(target,"pdf/pdf.mjs"));await access(join(target,"ocr/worker.min.js"));for(const lang of ["eng","hin","ben"])await access(join(target,"ocr/lang/"+lang+".traineddata.gz"));process.exit(0);}}catch{}
const temp=await mkdtemp(join(tmpdir(),"toolinger-vendor-"));
const staging=join(temp,"out");
await mkdir(staging,{recursive:true});
async function unpack(key){
 const dir=join(temp,key);await mkdir(dir);
 const npm=process.env.npm_execpath?process.execPath:process.platform==="win32"?"npm.cmd":"npm";
 const args=[...(process.env.npm_execpath?[process.env.npm_execpath]:[]),"pack",versions[key],"--ignore-scripts","--json","--pack-destination",dir];
 const pack=JSON.parse(execFileSync(npm,args,{encoding:"utf8",maxBuffer:10*1024*1024}))[0];
 execFileSync("tar",["-xzf",join(dir,pack.filename),"-C",dir]);
 return join(dir,"package");
}
async function copyIf(source,dest){try{await access(source);}catch{return;}await cp(source,dest,{recursive:true});}
try{
 const pdf=await unpack("pdf");await mkdir(join(staging,"pdf"));
 for(const name of ["pdf.mjs","pdf.worker.mjs"])await cp(join(pdf,"legacy/build",name),join(staging,"pdf",name));
 for(const name of ["cmaps","standard_fonts","wasm","iccs","LICENSE"])await copyIf(join(pdf,name),join(staging,"pdf",name));
 const ocr=await unpack("ocr");await mkdir(join(staging,"ocr"));
 for(const name of ["tesseract.min.js","worker.min.js"])await cp(join(ocr,"dist",name),join(staging,"ocr",name));
 await copyIf(join(ocr,"LICENSE.md"),join(staging,"ocr","LICENSE.md"));
 await copyIf(join(ocr,"LICENSE"),join(staging,"ocr","LICENSE"));
 const core=await unpack("core");await mkdir(join(staging,"ocr/core"));
 for(const name of await readdir(core))if(/^tesseract-core.*\.(js|wasm)$/.test(name)||/^LICENSE/i.test(name))await cp(join(core,name),join(staging,"ocr/core",name));
 await mkdir(join(staging,"ocr/lang"));
 for(const lang of ["eng","hin","ben"]){
  const dir=await unpack(lang);
  await cp(join(dir,"4.0.0_best_int/"+lang+".traineddata.gz"),join(staging,"ocr/lang/"+lang+".traineddata.gz"));
  await copyIf(join(dir,"LICENSE"),join(staging,"ocr/lang/LICENSE-"+lang));
 }
 await writeFile(join(staging,"NOTICE.txt"),"PDF.js (Apache-2.0), Tesseract.js and Tesseract.js-core (Apache-2.0), Tesseract English, Hindi and Bengali data (Apache-2.0). Exact npm release versions in versions.json. See package licences and https://github.com/mozilla/pdf.js, https://github.com/naptha/tesseract.js and https://github.com/naptha/tessdata.\n");
 await writeFile(join(staging,"versions.json"),marker);
 await rm(target,{recursive:true,force:true});await cp(staging,target,{recursive:true});
 console.log("Prepared pinned, same-origin document processing engines.");
}finally{await rm(temp,{recursive:true,force:true});}
