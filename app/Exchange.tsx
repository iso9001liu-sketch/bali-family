"use client";
import {useCallback,useEffect,useRef,useState} from "react";
import {ArrowLeftRight,RefreshCw} from "lucide-react";
import {convert,freshFor,latest,validRate,type Quote} from "../lib/rate";
const storage="bali-cny-idr-v1";
function usable(q:Quote|undefined):q is Quote{
 return !!q&&validRate(q.rate)&&Number.isFinite(q.fetched)&&q.fetched<=Date.now()+300000&&Date.now()-q.fetched<86400000&&["Coinbase","Frankfurter","exchangerate.dev"].includes(q.source);
}
function time(n:number){
 return new Intl.DateTimeFormat("zh-CN",{timeZone:"Asia/Shanghai",month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit",hour12:false}).format(n);
}
export function useQuote(){
 const [quote,set]=useState<Quote>(),[busy,wait]=useState(true),[failed,fail]=useState(false);
 const loading=useRef(false);
 const refresh=useCallback(async()=>{
  if(loading.current)return;
  loading.current=true;wait(true);
  try{
   const host=location.hostname.endsWith(".github.io")?"https://bali-family-wishes.iso9001liu.chatgpt.site":"";
   let data:(Quote&{stale?:boolean})|undefined;
   if(host)data=await latest();
   if(!usable(data))try{
    const r=await fetch(host+"/api/rate",{signal:AbortSignal.timeout(12000),cache:"no-store",credentials:"omit"});
    if(r.ok)data=await r.json() as Quote;
   }catch{}
   if(!host&&(!usable(data)||data.stale))data=(await latest())??data;
   if(!usable(data))throw Error();
   set(data);fail(!!data.stale);
   try{localStorage.setItem(storage,JSON.stringify(data))}catch{}
  }catch{fail(true);set(q=>usable(q)?q:undefined)}
  finally{loading.current=false;wait(false)}
 },[]);
 useEffect(()=>{
  try{const last=JSON.parse(localStorage.getItem(storage)||"null");if(usable(last)){set(last);fail(true)}}catch{}
  const check=()=>{if(!document.hidden)void refresh()};
  check();const timer=setInterval(check,freshFor);
  document.addEventListener("visibilitychange",check);
  return()=>{clearInterval(timer);document.removeEventListener("visibilitychange",check)};
 },[refresh]);
 return {quote,busy,failed,refresh};
}
export function Exchange({fx}:{fx:ReturnType<typeof useQuote>}){
 const {quote:q,busy,failed,refresh}=fx;
 const [currency,unit]=useState<"CNY"|"IDR">("CNY"),[value,fill]=useState("100");
 const cny=currency==="CNY";
 const result=q&&value!==""?convert(Number(value),q.rate,currency):null;
 const digits=(n:number,places=2)=>n.toLocaleString("zh-CN",{maximumFractionDigits:places});
 const kind=failed?"上次成功获取":q?.source==="Frankfurter"?"每日参考价":q?.source==="exchangerate.dev"?"延迟参考价":"最新参考价";
 return <section className="exchange" id="exchange">
  <div className="fxHeader"><h3>汇率换算</h3><button type="button" disabled={busy} onClick={refresh} aria-label="刷新汇率"><RefreshCw/>{busy?"更新中":"刷新"}</button></div>
  <div className="fxRate" role="status">{q?"1 元 ≈ "+digits(q.rate,4)+" 印尼盾":busy?"正在获取人民币兑印尼盾汇率…":"暂时无法获取汇率，请稍后刷新"}</div>
  <div className="fxCalc">
   <label>{cny?"人民币 CNY":"印尼盾 IDR"}<input aria-label={cny?"人民币金额":"印尼盾金额"} type="number" inputMode="decimal" min="0" step="any" value={value} onChange={e=>fill(e.target.value)}/></label>
   <button type="button" className="flip" aria-label="切换换算方向" onClick={()=>{unit(cny?"IDR":"CNY");fill(result==null?(cny?"100000":"100"):String(result))}}><ArrowLeftRight/></button>
   <div>{cny?"印尼盾 IDR":"人民币 CNY"}<output>{result===null?"—":digits(result,cny?0:2)}</output></div>
  </div>
  {q&&<small className={failed?"fxStale":""}>{kind} · {q.source} · {q.asOf?(q.asOf.length===10?q.asOf:time(Date.parse(q.asOf)))+" 报价":time(q.fetched)+" 获取"}{failed?" · 更新失败，正在使用缓存":""}</small>}
  <small>每分钟自动检查。实际换汇以柜台或银行报价为准。</small>
 </section>
}
