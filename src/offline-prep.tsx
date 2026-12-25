import {useEffect,useRef,useState} from "react";
export function OfflinePrep(){
 const [status,setStatus]=useState(""),[busy,setBusy]=useState(false);
 const channel=useRef<MessageChannel|null>(null),timer=useRef<number|null>(null);
 const close=()=>{channel.current?.port1.close();channel.current=null;if(timer.current!==null)window.clearTimeout(timer.current);timer.current=null;};
 useEffect(()=>()=>{channel.current?.port1.close();if(timer.current!==null)window.clearTimeout(timer.current);},[]);
 function prepare(){const worker=navigator.serviceWorker?.controller;if(!worker){setStatus("Offline preparation is unavailable here. On the secure website, reload after the first visit.");return;}close();const ch=new MessageChannel();channel.current=ch;setBusy(true);setStatus("Preparing small app assets…");const finish=(s:string)=>{close();setBusy(false);setStatus(s);};ch.port1.onmessage=({data})=>{if(data.error)finish(data.error);else if(data.done)finish("App assets cached. Models and large media runtimes may still require internet.");else setStatus("Caching "+data.progress+" / "+data.total+" assets");};timer.current=window.setTimeout(()=>finish("Offline preparation timed out."),120000);worker.postMessage({type:"PREPARE_OFFLINE"},[ch.port2]);}
 return <section className="hub-panel offline-prep"><h3>Prepare for offline use</h3><p>Cache supported small application assets before going offline. AI models, large runtimes and external services are not included.</p><button className="daily-secondary" disabled={busy} onClick={prepare}>{busy?"Preparing…":"Prepare offline assets"}</button><p role="status">{status}</p></section>;
}
