let pending:{target:string;files:File[]}|null=null;
export function stageTransfer(target:string,files:File[]){pending={target,files};}
export function peekTransfer(target:string){return pending?.target===target?pending.files:[];}
export function clearTransfer(target:string){if(pending?.target===target)pending=null;}
