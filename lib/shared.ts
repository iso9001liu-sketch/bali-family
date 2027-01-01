import {areas,base,estimate,categories,eventCategory,check,family,eventKinds,cleanMoney,cents,type PlanDay,type Line,type Totals} from "./island.ts";
import {picture,stage} from "./pictures.ts";
type Snapshot={days:PlanDay[],money:Totals};
type State=Snapshot & {owner?:Snapshot};
type RecordRow={revision:number,days:string};
// Object order differs between the seeded plan, D1 and the owner projection.
const canonical=(obj:unknown)=>JSON.stringify(obj,(_,v)=>v&&typeof v==="object"&&!Array.isArray(v)
 ?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const same=(a:unknown,b:unknown)=>canonical(a)===canonical(b);
const validAmount=(x:unknown):x is number=>typeof x==="number"&&Number.isFinite(x)&&x>=0&&x<=10000000&&x===cents(x);
const validDay=(n:number)=>Number.isInteger(n)&&n>=0&&n<8;
const conflict="这项内容刚被其他人修改。请关闭后重新打开，核对最新内容再保存。";
function find(days:PlanDay[],id:string){
 for(const [day,d] of days.entries()){
  const line=d.events.find(e=>e.id===id);
  if(line)return {day,line};
 }
}
// A private-site save changes only the fields the owner actually changed.
function mergeOwner(s:State,next:Snapshot){
 const prev=s.owner??{days:base,money:estimate};
 for(const [i,d] of next.days.entries()){
  const old=prev.days[i],dest=s.days[i];
  if(d.area!==old.area)dest.area=d.area;
  dest.act=d.act;dest.meal=d.meal;dest.rest=d.rest;
 }
 const ids=new Set([...prev.days,...next.days].flatMap(d=>d.events.map(e=>e.id)));
 for(const id of ids){
  const before=find(prev.days,id),after=find(next.days,id);
  if(same(before,after))continue;
  const current=find(s.days,id);
  if(current)s.days[current.day].events=s.days[current.day].events.filter(e=>e.id!==id);
  if(after)s.days[after.day].events.push({...current?.line,...after.line});
 }
 for(const key of ["limit","buffer","pending"] as const){
  if(prev.money[key]!==next.money[key])Object.assign(s.money,{[key]:next.money[key]});
 }
 next.money.items.forEach((item,i)=>{if(!same(prev.money.items[i],item))s.money.items[i]={...item}});
 s.owner=next;
}
function patch(s:State,x:any):string|undefined{
 if(x.action==="area"){
  if(!validDay(x.day)||!areas.includes(x.area))return "请选择当天所在区域。";
  if(x.before!==s.days[x.day].area)return conflict;
  s.days[x.day].area=x.area;
 }else if(x.action==="limits"){
  if(!validAmount(x.limit)||x.limit<1||!validAmount(x.buffer))return "请核对总预算和机动金。";
  if(x.before?.limit!==s.money.limit||x.before?.buffer!==s.money.buffer)return conflict;
  s.money.limit=x.limit;s.money.buffer=x.buffer;
 }else if(x.action==="expense"){
  const i=categories.indexOf(x.category);
  if(i<0||!(x.value===null||validAmount(x.value))||!validAmount(x.paid)||x.paid>(x.value??0)||typeof x.allPaid!=="boolean"||(x.allPaid&&x.value!==x.paid))return "请核对金额与支付状态。";
  if(!same(x.before,s.money.items[i]))return conflict;
  if(x.linked!==undefined){
   if(!Array.isArray(x.linked)||x.linked.length>40)return "请分批更新活动。";
   for(const row of x.linked){
     const e=find(s.days,row?.id)?.line;
     if(!e||e.cost==null||e.cost!==row.cost||e.paid!==row.was||typeof row.paid!=="boolean"||eventCategory(e.kind)!==x.category)return conflict;
     e.paid=row.paid;
   }
  }
  const allPaid=x.allPaid||(x.value>0&&x.value===x.paid);
  s.money.items[i]={category:x.category,value:x.value,paid:x.paid,allPaid};
  if(i<=1)s.money.pending=s.money.items.slice(0,2).some(a=>a.value===null);
 }else if(x.action==="event"||x.action==="drop"){
  const current=x.id?find(s.days,x.id):undefined;
  if(x.id&&(!current||!same(current,x.before)))return conflict;
  if(current)s.days[current.day].events=s.days[current.day].events.filter(e=>e.id!==x.id);
  if(x.action==="drop")return current?undefined:"找不到这项活动。";
  const a=x.line;
  if(!validDay(x.day)||!a||!Number.isInteger(a.slot)||a.slot<0||a.slot>3||(x.day===0&&a.slot<2))return "请重新选择日期和时段。";
  if(!eventKinds.includes(a.kind)||typeof a.time!=="string"||(a.time&&(!/^([01]\d|2[0-3]):[0-5]\d$/.test(a.time)||stage(a.time)!==a.slot)))return "请核对活动类型和时间。";
  if(typeof a.name!=="string"||!a.name.trim()||[a.name,a.place,a.note].some(t=>typeof t!=="string"||t.length>60))return "请填写活动名称，每项限 60 字。";
  for(const text of [a.name,a.place,a.note])if(text.trim()){
    const issue=check(text.trim(),family[0]);if(issue)return issue;
  }
  if(!Number.isInteger(a.pic)||a.pic< -1||a.pic>17)return "请选择活动配图。";
  if((a.cost!==null&&!validAmount(a.cost))||typeof a.paid!=="boolean"||(a.paid&&a.cost===null))return "请核对费用和支付状态。";
  if(s.days.reduce((n,d)=>n+d.events.length,0)>=240||s.days[x.day].events.length>=40)return "当天或全程活动数量已满。";
  const line:Line={id:current?.line.id??crypto.randomUUID(),name:a.name.trim(),time:a.time,slot:a.slot,kind:a.kind,
   pic:a.pic===-1?picture(a.name,a.kind==="打车"||a.kind==="租摩托"?"交通":a.kind):a.pic,autoPic:a.pic===-1,
   place:a.place.trim(),note:a.note.trim(),cost:a.cost,paid:a.paid};
  if(s.days[x.day].events.some(e=>e.name===line.name&&e.slot===line.slot&&e.time===line.time))return "这个时段已有同名活动，请核对。";
  s.days[x.day].events.push(line);
 }else return "不支持此操作。";
}
// Compare-and-swap protects edits from other devices, even on the first write.
export async function updateShared(db:D1Database,x:any,owner?:Snapshot){
 for(let n=0;n<4;n++){
   const row=await db.prepare("SELECT revision,days FROM plan WHERE id=1").first<RecordRow>();
   const s:State=row?JSON.parse(row.days):structuredClone({days:base,money:estimate});
   let revision=row?.revision??0;
   if(owner){
     if(x.revision<revision)return;
     if(row&&!s.owner&&revision>0)s.owner=structuredClone({days:s.days,money:s.money});
     mergeOwner(s,owner);revision=x.revision;
   }else{
     const error=patch(s,x);
     if(error)return {error,status:error===conflict?409:400};
   }
   if(!cleanMoney(s.money))return {error:"请检查预算金额。",status:400};
   const value=JSON.stringify(s);
   const res=row?await db.prepare("UPDATE plan SET revision=?,days=? WHERE id=1 AND revision=? AND days=?").bind(revision,value,row.revision,row.days).run():
     await db.prepare("INSERT OR IGNORE INTO plan(id,revision,days) VALUES(1,?,?)").bind(revision,value).run();
   if(res.meta.changes)return;
 }
 return {error:conflict,status:409};
}
