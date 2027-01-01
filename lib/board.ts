import {family,areas,activities,meals,base,check,estimate,type Line,type PlanDay} from "./island.ts";
const pages="https://iso9001liu-sketch.github.io";
const live="https://bali-family-wishes.iso9001liu.chatgpt.site";
const validId=(id:unknown)=>typeof id==="string"&&/^[a-f\d-]{36}$/i.test(id);
function safeDays(a:unknown):PlanDay[]|undefined {
 if(!Array.isArray(a)||a.length!==8||!a.every(d=>d&&areas.includes(d.area)&&typeof d.act==="string"&&Object.hasOwn(activities,d.act)&&typeof d.meal==="string"&&Object.hasOwn(meals,d.meal)&&typeof d.rest==="boolean"))return;
 for(const d of a){
  if(!Array.isArray(d.events)||d.events.length>240)return;
  for(const e of d.events)if(!e||typeof e.id!=="string"||!/^[a-z0-9_-]{1,56}$/i.test(e.id)||!Number.isInteger(e.slot)||e.slot<0||e.slot>3||!Number.isInteger(e.pic)||e.pic<0||e.pic>17||typeof e.name!=="string"||!e.name.trim()||e.name.length>120||typeof e.time!=="string"||(e.time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time))||!["活动","餐饮","休息","交通"].includes(e.kind))return;
 }
 return a.map(({area,act,meal,rest,events})=>({area,act,meal,rest,events:events.map(({id,name,time,kind,slot,pic}:Line)=>({id,name,time,kind,slot,pic}))}));
}
async function hash(key:string){
 const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(key));
 return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,"0")).join("");
}
export async function board(req:Request,db:D1Database,admin?:string){
 const origin=req.headers.get("origin")||"";
 const headers:Record<string,string>={"Cache-Control":"no-store","Vary":"Origin","X-Content-Type-Options":"nosniff"};
 if(origin===pages)Object.assign(headers,{"Access-Control-Allow-Origin":pages,"Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type"});
 const reply=(data:unknown,status=200)=>Response.json(data,{status,headers});
 const fail=(error:string,status=400)=>reply({error},status);
 if(origin&&origin!==new URL(req.url).origin&&origin!==live&&origin!==pages)return fail("请从旅行网站打开。",403);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 const root=!!admin&&admin.length>=32&&req.headers.get("x-board-key")===admin;
 try{
 let x:any={action:"list"};
 if(req.method==="POST"){
  if(Number(req.headers.get("content-length"))>(root?190000:4900))return fail("内容过长。",413);
  if(!/^(application\/json|text\/plain)\b/i.test(req.headers.get("content-type")||""))return fail("请检查提交格式。");
  const raw=await req.text();
  if(raw.length>(root?100000:3200))return fail("内容过长。",413);
  try{x=JSON.parse(raw)}catch{return fail("内容格式有误。")}
 }else if(req.method!=="GET")return fail("不支持此操作。",405);
 if(!x||typeof x.action!=="string")return fail("请重试。");
 const {action,id}=x;
 const key=typeof x.key==="string"&&/^[a-f0-9]{64}$/.test(x.key)?await hash(x.key):"";
 if(action==="publish"||action==="moderate"){
   if(!root)return fail("需要管理权限。",403);
   if(action==="publish"){
    const days=safeDays(x.days);
    const money=x.money;
    if(!money||typeof money.pending!=="boolean"||!Object.keys(estimate).every(k=>k==="pending"||(Number.isFinite(money[k])&&money[k]>=0))||money.limit<1)return fail("预算格式有误。");
    const totals=Object.fromEntries(Object.keys(estimate).map(k=>[k,money[k]]));
    if(!days||!Number.isSafeInteger(x.revision)||x.revision<0)return fail("行程格式有误。");
    await db.prepare("INSERT INTO plan(id,revision,days) VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET days=excluded.days, revision=excluded.revision WHERE excluded.revision>=plan.revision").bind(x.revision,JSON.stringify({days,money:totals})).run();
   }else{
    if(!validId(id))return fail("没有这条心愿。");
    await db.prepare("DELETE FROM wishes WHERE id=?").bind(id).run();
   }
 }else if(action!=="list"){
   if(!key)return fail("请刷新本页再提交。",403);
   if((action==="add"||action==="join")&&!family.includes(x.nick))return fail("请选择家庭成员。");
   if(action==="add"){
     if(x.day==null||x.day==="")x.day=-1;
     if(typeof x.nick!=="string"||typeof x.title!=="string"||!Number.isInteger(x.day)||x.day< -1||x.day>7)return fail("请检查日期和活动。");
     const nick=x.nick.trim(),title=x.title.trim().replace(/ +/g," "),issue=check(title,nick);
     if(issue)return fail(issue);
     const now=Date.now();
     const added=await db.prepare(`INSERT INTO wishes(id,owner,nick,title,day,created)
      SELECT ?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM wishes)<150
      AND (SELECT COUNT(*) FROM wishes WHERE owner=? AND created>?)<15
      AND (SELECT COUNT(*) FROM wishes WHERE created>?)<35
      AND NOT EXISTS(SELECT 1 FROM wishes WHERE title=? AND day=? AND nick=?)`)
      .bind(crypto.randomUUID(),key,nick,title,x.day,now,key,now-3600000,now-60000,title,x.day,nick).run();
     if(!added.meta.changes)return fail("可能已许过同样的心愿，或心愿太多了。请刷新后再试。",409);
   }else if(!validId(id))return fail("没有这条心愿。");
   else if(action==="remove"){
    const outcome=await db.prepare("DELETE FROM wishes WHERE id=? AND owner=?").bind(id,key).run();
    if(!outcome.meta.changes)return fail("只能撤回本机发布的心愿。",403);
   }else if(action==="join"&&typeof x.on==="boolean"){
    if(x.on)await db.prepare("INSERT OR IGNORE INTO hearts(wish,voter,device) SELECT id,?,? FROM wishes WHERE id=? AND nick!=?").bind(x.nick,key,id,x.nick).run();
    else await db.prepare("DELETE FROM hearts WHERE wish=? AND voter=? AND device=?").bind(id,x.nick,key).run();
   }else return fail("不支持此操作。");
 }
 const [result,plan]=await Promise.all([
 db.prepare(`SELECT w.id,w.nick,w.title,w.day,(w.owner=?) AS mine,
 (SELECT COUNT(*) FROM hearts h WHERE h.wish=w.id)+1 AS count,
 (SELECT group_concat(h.voter) FROM hearts h WHERE h.wish=w.id) AS companions,
 (SELECT group_concat(h.voter) FROM hearts h WHERE h.wish=w.id AND h.device=?) AS mineJoined
 FROM wishes w ORDER BY w.created DESC LIMIT 150`).bind(key,key).all<{mine:number;companions:string|null;mineJoined:string|null}>(),
 db.prepare("SELECT days,revision FROM plan WHERE id=1").first<{days:string;revision:number}>()
 ]);
 const wishes=result.results.map(w=>({...w,mine:!!w.mine,companions:w.companions?.split(",")||[],mineJoined:w.mineJoined?.split(",")||[]}));
 const current=plan?JSON.parse(plan.days):null;
 return reply({wishes,days:current?.days||base,money:current?.money||estimate,revision:plan?.revision||0});
 }catch{return fail("心愿暂时未同步，请稍后刷新确认。",503)}
}
