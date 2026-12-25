export function csvToJson(input){
 if(input.length>500000)throw Error("CSV is too large.");
 const rows=[];let row=[],cell="",quoted=false,closed=false;
 for(let i=0;i<input.length;i++){const c=input[i];if(quoted){if(c==='"'){if(input[i+1]==='"'){cell+='"';i++;}else{quoted=false;closed=true;}}else cell+=c;continue;}
 if(c==='"'&&!cell&&!closed){quoted=true;continue;}
 if(c===","||c==="\r"||c==="\n"){row.push(cell);cell="";closed=false;if(c!==","){if(c==="\r"&&input[i+1]==="\n")i++;rows.push(row);row=[];}continue;}
 if(closed||c==='"')throw Error("Unexpected CSV quote.");cell+=c;}
 if(quoted)throw Error("Unclosed CSV quote.");if(cell||row.length||closed){row.push(cell);rows.push(row);}
 const headers=rows.shift();if(!headers||headers.some(h=>!h.trim())||new Set(headers).size!==headers.length)throw Error("Use unique, nonempty CSV headers.");
 return rows.filter(r=>r.some(Boolean)).map(r=>{if(r.length!==headers.length)throw Error("CSV rows must match the header width.");return Object.fromEntries(headers.map((h,i)=>[h,r[i]]));});
}
export function jwtInspect(input){
 const parts=input.trim().split(".");if(parts.length!==3||input.length>50000)throw Error("Enter a compact three-part JWT.");
 const decode=s=>JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0))));
 return {header:decode(parts[0]),claims:decode(parts[1]),signatureVerified:false};
}
export function diffLines(a,b){
 const x=a.split("\n"),y=b.split("\n");if(x.length>500||y.length>500||a.length+b.length>100000)throw Error("Limit comparison to 500 lines per side and 100,000 characters.");
 const table=Array.from({length:x.length+1},()=>new Uint16Array(y.length+1));
 for(let i=x.length-1;i>=0;i--)for(let j=y.length-1;j>=0;j--)table[i][j]=x[i]===y[j]?table[i+1][j+1]+1:Math.max(table[i+1][j],table[i][j+1]);
 let i=0,j=0;const result=[];while(i<x.length||j<y.length){if(i<x.length&&j<y.length&&x[i]===y[j]){result.push("  "+x[i++]);j++;}else if(i<x.length&&(j===y.length||table[i+1][j]>=table[i][j+1]))result.push("- "+x[i++]);else result.push("+ "+y[j++]);}return result.join("\n");
}
export function srtToVtt(s){if(s.length>1000000)throw Error("Subtitle input is too large.");const blocks=s.trim().replace(/\r\n?/g,"\n").split(/\n\s*\n/);if(!blocks.length||blocks.some(b=>!/^\d+\n\d{2,}:\d{2}:\d{2},\d{3} --> \d{2,}:\d{2}:\d{2},\d{3}\n[\s\S]+$/.test(b)))throw Error("Use standard numbered SRT cues.");return "WEBVTT\n\n"+blocks.map(b=>b.replace(/^\d+\n/,"").replace(/^(\d{2,}:\d{2}:\d{2}),(\d{3}) --> (\d{2,}:\d{2}:\d{2}),(\d{3})/,"$1.$2 --> $3.$4")).join("\n\n")+"\n";}
export function calendarFile(title,start,end,uid,now=new Date()){
 const a=new Date(start),b=new Date(end);if(!title.trim()||!Number.isFinite(+a)||!Number.isFinite(+b)||b<=a)throw Error("Enter a title and an end time after the start.");
 const date=d=>d.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}Z$/,"Z");
 const esc=s=>s.replace(/\\/g,"\\\\").replace(/\r?\n/g,"\\n").replace(/[,;]/g,"\\$&");
 return ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Toolinger//Calendar Export//EN","BEGIN:VEVENT","UID:"+uid,"DTSTAMP:"+date(now),"DTSTART:"+date(a),"DTEND:"+date(b),"SUMMARY:"+esc(title),"END:VEVENT","END:VCALENDAR",""].join("\r\n");
}
export function wavBytes(buffer,start,end){
 const rate=buffer.sampleRate,channels=buffer.numberOfChannels,from=Math.floor(start*rate),to=Math.min(buffer.length,Math.floor(end*rate)),frames=to-from;
 if(!Number.isFinite(frames)||from<0||frames<1||frames*channels*2>60*1024*1024)throw Error("Choose a valid audio range under 60 MB.");
 const bytes=new ArrayBuffer(44+frames*channels*2),v=new DataView(bytes),str=(offset,s)=>[...s].forEach((c,i)=>v.setUint8(offset+i,c.charCodeAt(0)));
 str(0,"RIFF");v.setUint32(4,bytes.byteLength-8,true);str(8,"WAVE");str(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,channels,true);v.setUint32(24,rate,true);v.setUint32(28,rate*channels*2,true);v.setUint16(32,channels*2,true);v.setUint16(34,16,true);str(36,"data");v.setUint32(40,frames*channels*2,true);
 const data=Array.from({length:channels},(_,i)=>buffer.getChannelData(i));let p=44;for(let i=from;i<to;i++)for(const d of data){const n=Math.max(-1,Math.min(1,d[i]));v.setInt16(p,n<0?n*32768:n*32767,true);p+=2;}return bytes;
}
