export type Quote={rate:number,source:"Coinbase"|"exchangerate.dev"|"Frankfurter",fetched:number,asOf?:string};
export const validRate=(n:unknown):n is number=>typeof n==="number"&&Number.isFinite(n)&&n>100&&n<100000;
export const freshFor=60000;
export function convert(value:number,rate:number,from:"CNY"|"IDR"){
 if(!Number.isFinite(value)||value<0||!validRate(rate))return null;
 return from==="CNY"?Math.round(value*rate):Math.round(value/rate*100)/100;
}
export const sources=[
 {source:"Coinbase",url:"https://api.coinbase.com/v2/exchange-rates?currency=CNY"},
 {source:"exchangerate.dev",url:"https://api.exchangerate.dev/v1/latest/CNY?symbols=IDR"},
 {source:"Frankfurter",url:"https://api.frankfurter.dev/v2/rate/CNY/IDR"}
] as const;
export function decode(source:Quote["source"],d:any,now=Date.now()):Quote|undefined{
 if(source==="Coinbase"){
  const rate=Number(d?.data?.rates?.IDR);
  if(d?.data?.currency==="CNY"&&validRate(rate))return {rate,source,fetched:now};
 }else{
  const daily=source==="Frankfurter";
  const rate=daily?d?.rate:d?.rates?.IDR;
  const asOf=daily?d?.date:d?.effective_at?.IDR||d?.data_updated_at;
  if(d?.base!=="CNY"||(daily&&d.quote!=="IDR")||!validRate(rate)||typeof asOf!=="string")return;
  const age=now-Date.parse(asOf);
  if(Number.isFinite(age)&&age>=-60000&&age<7*86400000)return {rate,source,asOf,fetched:now};
 }
}
export async function latest(load:typeof fetch=fetch){
 for(const {source,url} of sources){
  try{
   const r=await load(url,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(3400),redirect:"error"});
   if(!r.ok)continue;
   const d=decode(source,await r.json());
   if(d)return d;
  }catch{}
 }
}
