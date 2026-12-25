const synonyms = {photo:["image","portrait"],pic:["image","photo"],picture:["image","photo"],shrink:["compress","resize"],combine:["merge"],money:["finance","budget"],todo:["task","planner"],movie:["video"],sound:["audio"],subtitles:["subtitle"],jpg:["jpeg","image"]};
function near(a,b){if(a.length<4||Math.abs(a.length-b.length)>1)return false;let i=0,j=0,d=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue;}if(++d>1)return false;if(a.length>=b.length)i++;if(b.length>=a.length)j++;}return d+a.length-i+b.length-j<=1;}
export function toolSearchScore(tool,query,category=""){
 const q=query.toLowerCase().trim();if(!q)return 1;
 const name=tool.name.toLowerCase(), hay=[name,tool.description,...tool.keywords,category,tool.id].join(" ").toLowerCase(), words=hay.split(/[^a-z0-9]+/);
 let score=0;for(const token of q.split(/\s+/)){if(name.includes(token))score+=12;else if(hay.includes(token))score+=6;else if((synonyms[token]||[]).some(x=>hay.includes(x)))score+=3;else if(words.some(w=>near(token,w)))score+=1;else return 0;}return score+(name===q?50:0);
}
