import { useEffect, useState } from "react";
export type Task = {
  id: string;
  title: string;
  done: boolean;
  due: string;
  priority: string;
};
export type Habit = { id: string; title: string; days: string[] };
export type Expense = {
  id: string;
  title: string;
  cents: number;
  category: string;
  date: string;
};
export type ShoppingItem = {
  id: string;
  title: string;
  quantity: number;
  cents: number;
  done: boolean;
};
export type Budget = { limit: number; currency: string; expenses: Expense[] };
export type Water = {
  day: string;
  goal: number;
  entries: { id: string; ml: number }[];
};
export type Meal = {
  day: string;
  breakfast: string;
  lunch: string;
  dinner: string;
};
export const DAILY_PREFIX = "toolinger-daily-";
const text = (v: unknown): v is string =>
  typeof v === "string" && v.length < 20000;
const date = (v: unknown): v is string =>
  typeof v === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(v) &&
  Number.isFinite(Date.parse(v)) &&
  new Date(v).toISOString().slice(0, 10) === v;
const nonnegative = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 1e12;
const list = (v: unknown, validate: (item: any) => boolean) =>
  Array.isArray(v) && v.length <= 10000 && v.every(validate);
export const SCHEMAS: Record<string, (v: any) => boolean> = {
  tasks: (v) =>
    list(
      v,
      (x) =>
        x &&
        text(x.id) &&
        text(x.title) &&
        typeof x.done === "boolean" &&
        (x.due === "" || date(x.due)) &&
        ["Normal", "High", "Low"].includes(x.priority),
    ),
  packing: (v) =>
    list(
      v,
      (x) =>
        x &&
        text(x.id) &&
        text(x.title) &&
        typeof x.done === "boolean" &&
        text(x.due) &&
        text(x.priority),
    ),
  habits: (v) =>
    list(v, (x) => x && text(x.id) && text(x.title) && list(x.days, date)),
  budget: (v) =>
    v &&
    nonnegative(v.limit) &&
    Number.isSafeInteger(v.limit) &&
    ["INR", "USD", "EUR", "GBP"].includes(v.currency) &&
    list(
      v.expenses,
      (x) =>
        x &&
        text(x.id) &&
        text(x.title) &&
        nonnegative(x.cents) &&
        Number.isSafeInteger(x.cents) &&
        text(x.category) &&
        date(x.date),
    ),
  shopping: (v) =>
    list(
      v,
      (x) =>
        x &&
        text(x.id) &&
        text(x.title) &&
        nonnegative(x.quantity) &&
        x.quantity > 0 &&
        nonnegative(x.cents) &&
        Number.isSafeInteger(x.cents) &&
        typeof x.done === "boolean",
    ),
  water: (v) =>
    v &&
    date(v.day) &&
    nonnegative(v.goal) &&
    v.goal > 0 &&
    list(v.entries, (x) => x && text(x.id) && nonnegative(x.ml) && x.ml > 0),
  meals: (v) =>
    list(
      v,
      (x) =>
        x &&
        text(x.day) &&
        text(x.breakfast) &&
        text(x.lunch) &&
        text(x.dinner),
    ),
};
const JOURNAL="toolinger-daily-journal-";
let db:IDBDatabase|null=null;
let init:Promise<void>|undefined;
let values=new Map<string,unknown>();
let queue:Promise<void>=Promise.resolve();
let channel:BroadcastChannel|null=null;
const changed=()=>window.dispatchEvent(new Event("toolinger:storage"));
const legacyRead=(key:string)=>{try{const raw=JSON.parse(localStorage.getItem(DAILY_PREFIX+key)||"null");return SCHEMAS[key]?.(raw)?raw:undefined;}catch{return undefined;}};
const journalRead=(key:string):{raw:string;value:unknown}|null=>{try{const raw=localStorage.getItem(JOURNAL+key);if(!raw)return null;const item=JSON.parse(raw);if(item&&("value" in item)&&(item.value===null||SCHEMAS[key]?.(item.value)))return {raw,value:item.value};}catch{}return null;};
function openDatabase(){return new Promise<IDBDatabase>((resolve,reject)=>{
 if(!("indexedDB" in window)){reject(Error("IndexedDB unavailable"));return;}
 const request=indexedDB.open("toolinger-daily",1);let expired=false;
 const timer=window.setTimeout(()=>{expired=true;reject(Error("Database opening timed out"));},2500);
 request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains("sections"))request.result.createObjectStore("sections");};
 request.onsuccess=()=>{window.clearTimeout(timer);if(expired)request.result.close();else resolve(request.result);};
 request.onerror=()=>{window.clearTimeout(timer);reject(request.error);};
 request.onblocked=()=>{window.clearTimeout(timer);expired=true;reject(Error("Database upgrade blocked"));};
});}
function transaction(changes:Map<string,unknown>){return new Promise<void>((resolve,reject)=>{
 if(!db){reject(Error("Database unavailable"));return;}
 try{const tx=db.transaction("sections","readwrite"),store=tx.objectStore("sections");for(const [key,value] of changes){if(value===null)store.delete(key);else store.put(value,key);}tx.oncomplete=()=>resolve();tx.onabort=tx.onerror=()=>reject(tx.error||Error("Database write failed"));}catch(e){reject(e);}
});}
function loadSnapshot(){return new Promise<Map<string,unknown>>((resolve,reject)=>{
 if(!db){reject(Error("Database unavailable"));return;}
 try{const tx=db.transaction("sections","readonly"),store=tx.objectStore("sections"),result=new Map<string,unknown>(),cursor=store.openCursor();
 cursor.onsuccess=()=>{const row=cursor.result;if(row){const key=String(row.key);if(SCHEMAS[key]?.(row.value))result.set(key,row.value);row.continue();}};
 tx.oncomplete=()=>resolve(result);tx.onabort=tx.onerror=()=>reject(tx.error||Error("Database read failed"));}catch(e){reject(e);}
});}
export function initDailyStorage(){
 if(init)return init;
 init=(async()=>{
  try{
   db=await openDatabase();values=await loadSnapshot();
   const migrate=new Map<string,unknown>(),journals=new Map<string,string>();
   for(const key of Object.keys(SCHEMAS)){
    const pending=journalRead(key),old=legacyRead(key);
    if(pending){migrate.set(key,pending.value);journals.set(key,pending.raw);}
    else if(!values.has(key)&&old!==undefined)migrate.set(key,old);
   }
   if(migrate.size)await transaction(migrate);
   for(const [key,value] of migrate){if(value===null)values.delete(key);else values.set(key,value);}
   for(const key of Object.keys(SCHEMAS)){try{if(legacyRead(key)!==undefined)localStorage.removeItem(DAILY_PREFIX+key);if(journals.has(key)&&localStorage.getItem(JOURNAL+key)===journals.get(key))localStorage.removeItem(JOURNAL+key);}catch{}}
   db.onversionchange=()=>db?.close();
   if(typeof BroadcastChannel!=="undefined"){channel=new BroadcastChannel("toolinger-daily-db");channel.onmessage=()=>{void queue.then(async()=>{if(!db)return;values=await loadSnapshot();for(const key of Object.keys(SCHEMAS)){const pending=journalRead(key);if(pending){if(pending.value===null)values.delete(key);else values.set(key,pending.value);}}changed();}).catch(()=>{});};}
  }catch{db?.close();db=null;values.clear();for(const key of Object.keys(SCHEMAS)){const pending=journalRead(key),old=legacyRead(key);if(pending){if(pending.value!==null)values.set(key,pending.value);try{if(pending.value===null)localStorage.removeItem(DAILY_PREFIX+key);else localStorage.setItem(DAILY_PREFIX+key,JSON.stringify(pending.value));localStorage.removeItem(JOURNAL+key);}catch{}}else if(old!==undefined)values.set(key,old);}}
 })();
 return init;
}
export function dailyStorageMode(){return db?"IndexedDB":"Browser local storage fallback";}
export function readDaily<T>(key:string,fallback:T):T{
 if(db)return values.has(key)?values.get(key) as T:fallback;
 const stored=legacyRead(key);return stored!==undefined?stored as T:values.has(key)?values.get(key) as T:fallback;
}
function applyChanges(changes:Map<string,unknown>){
 for(const [key,value] of changes)if(!Object.hasOwn(SCHEMAS,key)||(value!==null&&!SCHEMAS[key](value)))throw Error("This data could not be saved.");
 const before=new Map<string,string|null>(),journal=new Map<string,string>();
 let durable=true;
 if(db){
  for(const [key,value] of changes){try{const raw=JSON.stringify({id:crypto.randomUUID(),value});localStorage.setItem(JOURNAL+key,raw);journal.set(key,raw);}catch{durable=false;}}
  for(const [key,value] of changes){if(value===null)values.delete(key);else values.set(key,value);}changed();
  const persist=queue.catch(()=>{}).then(()=>transaction(changes)).then(()=>{for(const [key,raw] of journal){try{if(localStorage.getItem(JOURNAL+key)===raw)localStorage.removeItem(JOURNAL+key);}catch{}}channel?.postMessage("changed");});
  queue=persist;
  return {durable,done:persist};
 }
 try{
  for(const [key,value] of changes){const k=DAILY_PREFIX+key;before.set(k,localStorage.getItem(k));if(value===null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(value));}
 }catch(e){for(const [key,value] of before){try{if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);}catch{}}return {durable:false,done:Promise.reject(e)};}
 for(const [key,value] of changes){if(value===null)values.delete(key);else values.set(key,value);}changed();
 return {durable:true,done:Promise.resolve()};
}
export async function writeDaily(key:string,value:unknown){const job=applyChanges(new Map([[key,value]]));try{await job.done;return true;}catch{return job.durable;}}
export function useDaily<T>(key:string,fallback:T){
 const [value,setValue]=useState<T>(()=>readDaily(key,fallback)),[saved,setSaved]=useState(true);
 useEffect(()=>{const refresh=()=>setValue(readDaily(key,fallback));window.addEventListener("toolinger:storage",refresh);window.addEventListener("storage",refresh);return()=>{window.removeEventListener("toolinger:storage",refresh);window.removeEventListener("storage",refresh);};},[key]);
 const update=(next:T)=>{setValue(next);void writeDaily(key,next).then(setSaved).catch(()=>setSaved(false));};
 return [value,update,saved] as const;
}
export const newId=()=>crypto.randomUUID();
export function exportLocalData(){const data:Record<string,unknown>={};for(const key of Object.keys(SCHEMAS)){const v=readDaily(key,undefined);if(v!==undefined&&SCHEMAS[key](v))data[key]=v;}return {format:"toolinger-backup",version:1,created:new Date().toISOString(),data};}
export function validateBackup(raw: unknown): Record<string, unknown> {
  const b = raw as any;
  if (
    !b ||
    b.format !== "toolinger-backup" ||
    b.version !== 1 ||
    !b.data ||
    Array.isArray(b.data) ||
    typeof b.data !== "object"
  )
    throw new Error("Choose a Toolinger version 1 backup.");
  const entries = Object.entries(b.data);
  if (!entries.length)
    throw new Error("This backup contains no daily-life data.");
  for (const [key, value] of entries)
    if (!Object.hasOwn(SCHEMAS, key) || !SCHEMAS[key](value))
      throw new Error(`Invalid backup data: ${key}. Nothing was imported.`);
  return b.data;
}
export async function restoreBackup(data:Record<string,unknown>){const job=applyChanges(new Map(Object.entries(data)));await job.done;}
export async function clearDaily(){const job=applyChanges(new Map(Object.keys(SCHEMAS).map(key=>[key,null])));await job.done;}
