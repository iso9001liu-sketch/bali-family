import test from "node:test";
import {strict as assert} from "node:assert";
import {DatabaseSync} from "node:sqlite";
import {readFileSync,readdirSync} from "node:fs";
import {board} from "../lib/board.ts";
import {base,family,estimate} from "../lib/island.ts";
const secret="unpublished-test-secret".repeat(3);
function setup(){
 const sql=new DatabaseSync(":memory:");sql.exec("PRAGMA foreign_keys=ON");
 for(const f of readdirSync("drizzle").filter(n=>n.endsWith(".sql")).sort())sql.exec(readFileSync("drizzle/"+f,"utf8"));
 const db={prepare(s){const q=sql.prepare(s);let a=[];return {bind(...args){a=args;return this},all(){return {results:q.all(...a)}},first(){return q.get(...a)},run(){return {meta:q.run(...a)}}}}};
 return async function act(payload={},root=false,origin="https://iso9001liu-sketch.github.io"){
  const res=await board(new Request("https://example.org/api/board",{method:"POST",headers:{"Content-Type":"text/plain",Origin:origin,...(root?{"X-Board-Key":secret}:{})},body:JSON.stringify({action:"list",key:"a".repeat(64),nick:"爸爸",...payload})}),db,secret);
  return {status:res.status,data:await res.json(),cors:res.headers.get("Access-Control-Allow-Origin")};
 }
}
test("Optional date and all five roles work on one device and across devices",async()=>{
 const req=setup();
 for(const nick of family){
 const r=await req({action:"add",nick,title:"看日落"});assert.equal(r.status,200);assert.equal(r.data.wishes.find(x=>x.nick===nick).day,-1);
 }
 const id=(await req()).data.wishes.find(w=>w.nick==="爸爸").id;
 const key="b".repeat(64),join={action:"join",id,on:true,nick:"肥肥"};
 let b=await req({key});assert.equal(b.data.wishes.length,5);assert.ok(b.data.wishes.every(w=>!w.mine));assert.equal(b.cors,"https://iso9001liu-sketch.github.io");
 await req(join);await req({...join,key});await req({...join,key,nick:"奶奶"});await req({...join,nick:"爸爸"});
 let w=(await req()).data.wishes.find(x=>x.id===id);assert.equal(w.count,3);assert.deepEqual(w.mineJoined,["肥肥"]);
 assert.ok(!JSON.stringify(w).includes("owner"));assert.ok(!JSON.stringify(w).includes("device"));
 await req({...join,key,on:false});assert.equal((await req()).data.wishes.find(x=>x.id===id).count,3);
 await req({...join,on:false});assert.equal((await req()).data.wishes.find(x=>x.id===id).count,2);
 assert.equal((await req({action:"remove",key,id})).status,403);
 assert.equal((await req({action:"moderate",id})).status,403);
 assert.equal((await req({action:"remove",id})).data.wishes.length,4);
 assert.equal((await req({action:"add",day:7,title:"整理相册"})).status,200);
 const remaining=(await req()).data.wishes;
 assert.equal(remaining.find(w=>w.title==="整理相册").day,7);
 assert.equal((await req({action:"moderate",id:remaining[0].id},true)).data.wishes.length,4);
});
test("Rejects unsafe or duplicate input and unauthorized plan changes",async()=>{
 const req=setup(),add={action:"add",title:"海边写生",day:0};
 for(const title of ["浮潜","水肺 潜水","Diving","sCuBa","<script>","https://example.org","13788886666"," ","a".repeat(61)])assert.equal((await req({...add,title})).status,400);
 for(const day of [-2,8,1.1,"19"])assert.equal((await req({...add,day})).status,400);
 assert.equal((await req({...add,nick:"陌生人"})).status,400);
 assert.equal((await req(add,false,"https://other.example")).status,403);
 assert.equal((await req(add)).status,200);assert.equal((await req(add)).status,409);
 const publish={action:"publish",days:base,money:estimate,revision:2};assert.equal((await req(publish)).status,403);
 const days=structuredClone(base);days[1].act="cards";days[2].secret="hidden";
 let r=await req({...publish,days},true);assert.equal(r.data.days[1].act,"cards");assert.ok(!JSON.stringify(r.data).includes("hidden"));
 assert.equal((await req({...publish,revision:1},true)).data.days[1].act,"cards");
 days[1].area="private hotel";assert.equal((await req({...publish,days},true)).status,400);
});

test("manual itinerary, no private details, owner-only bulk publication",async()=>{
 const req=setup();
 const b=(await req()).data;
 assert.equal(b.days.flatMap(d=>d.events).length,1);
 assert.equal(b.days[1].events[0].name,"La Brisa 周日集市");
 assert.equal(b.days[1].events[0].time,"");
 assert.equal(b.money.limit,25000);
 const days=structuredClone(base);
 days[4].events=[{slot:0,pic:11,id:"new",name:"写生",time:"11:00",kind:"活动",place:"private detail",desc:"private detail"}];
 const payload={action:"publish",days,revision:3,money:{...estimate,limit:26000,hotelNote:"private detail"}};
 assert.equal((await req(payload)).status,403);
 assert.equal((await req(payload,true)).status,200);
 const data=(await req()).data;
 assert.equal(data.money.limit,26000);
 assert.deepEqual(data.days[4].events,[{slot:0,pic:11,id:"new",name:"写生",time:"11:00",kind:"活动"}]);
 assert.ok(!JSON.stringify(data).includes("private detail"));
});

import {rollup} from "../lib/island.ts";
test("split budget lines, visible paid amounts, no bulk overwrite or private fields",async()=>{
 const req=setup();
 const {money}= (await req()).data;
 assert.deepEqual(rollup(money),{paid:15600.86,planned:0,left:9399.14,total:15600.86});
 assert.equal(money.items.length,9);
 assert.equal(money.items.filter(x=>x.value===null).length,7);
 const sim=money.items.find(x=>x.category==="电话卡");
 Object.assign(sim,{value:145.33,paid:0,allPaid:false,receipt:"secret"});
 const payload={money,days:base,action:"publish",revision:4};
 assert.equal((await req(payload)).status,403);
 assert.equal((await req(payload,true)).status,200);
 const result=(await req()).data.money;
 assert.deepEqual(rollup(result),{paid:15600.86,planned:145.33,left:9253.81,total:15746.19});
 assert.ok(!JSON.stringify(result).includes("secret"));
 sim.paid=145.33;sim.allPaid=true;payload.revision++;
 assert.deepEqual(rollup((await req(payload,true)).data.money),{paid:15746.19,planned:0,left:9253.81,total:15746.19});
 sim.paid=300;
 assert.equal((await req(payload,true)).status,400);
});

const eventDraft={action:"event",day:4,line:{name:"日落时看海",kind:"活动",time:"16:00",slot:2,pic:-1,place:"沙滩",note:"一起拍照",cost:120.50,paid:false}};
const deviceB={key:"b".repeat(64)};
const siteOrigin="https://bali-family-wishes.iso9001liu.chatgpt.site";
test("anonymous editors on GitHub and Sites see activity, image and budget changes across devices",async()=>{
 const req=setup(),second=()=>req(deviceB,false,siteOrigin);
 const res=await req(eventDraft);assert.equal(res.status,200);
 const b=(await second()).data;
 const line=b.days[4].events[0];
 assert.equal(line.name,eventDraft.line.name);assert.equal(line.pic,15);
 assert.equal(rollup(b.money).planned,120.5);
 const move={...deviceB,action:"event",day:6,id:line.id,before:{day:4,line},line:{...line,pic:-1,name:"看梯田",paid:true}};
 assert.equal((await req(move,false,siteOrigin)).status,200);
 const after=(await req()).data,moved=after.days[6].events[0];
 assert.equal(moved.pic,11);assert.equal(after.days[4].events.length,0);
 assert.equal(rollup(after.money).paid,15721.36);
 assert.equal(rollup(after.money).planned,0);
 assert.equal((await req(move)).status,409);
 assert.equal((await req({action:"drop",id:moved.id,before:{day:6,line:moved}})).status,200);
 assert.equal(rollup((await second()).data.money).paid,15600.86);
});
test("simultaneous edits merge unrelated budget categories and reject stale writes",async()=>{
 const req=setup();
 const budget=(await req()).data.manual;
 const fee=(category,value)=>({action:"expense",category,value,paid:0,allPaid:false,before:budget.items.find(x=>x.category===category)});
 const [one,two]=await Promise.all([req(fee("打车",900)),req({...deviceB,...fee("电话卡",200)},false,siteOrigin)]);
 assert.equal(one.status,200);assert.equal(two.status,200);
 assert.equal(rollup((await req()).data.money).planned,1100);
 assert.equal((await req(fee("打车",65))).status,409);
 const before=(await req()).data.manual.items[2];
 assert.equal((await req({...fee("打车",900),before,paid:900,allPaid:true})).status,200);
 const limits={action:"limits",before:{limit:25000,buffer:600},limit:26500,buffer:400};
 assert.equal((await req(limits)).status,200);
 const saved=(await req(deviceB)).data.money;
 assert.equal(rollup(saved).paid,16500.86);assert.equal(rollup(saved).left,9799.14);
 assert.equal((await req(limits)).status,409);
});
test("anonymous changes survive manager sync and an unrelated private-site publication",async()=>{
 const req=setup();
 await req(eventDraft);
 const before={day:1,line:base[1].events[0]};
 const result=await req({...eventDraft,id:"brisa",before,day:1,line:{...eventDraft.line,name:"逛周日集市",cost:null}});
 assert.equal(result.status,200);
 const area={action:"area",day:2,area:"金巴兰",before:"仓古"};
 assert.equal((await req(area)).status,200);
 await req({action:"expense",category:"保险",before:estimate.items[5],value:21,paid:21,allPaid:true});
 const pub={action:"publish",revision:1,days:base,money:estimate};
 assert.equal((await req(pub,true)).status,200);
 const next=structuredClone(pub);next.revision=2;next.money.limit=25300;next.days[6].act="tea";
 const {data}=await req(next,true);
 assert.equal(data.days[2].area,"金巴兰");assert.equal(data.days[1].events[0].name,"逛周日集市");assert.equal(data.days[4].events.length,1);
 assert.equal(data.money.limit,25300);assert.equal(data.money.items[5].paid,21);assert.equal(data.days[6].act,"tea");
 assert.equal(data.owner,undefined);
});
test("guest validation and paid status changes for a linked activity",async()=>{
 const req=setup();
 for(const patch of [{name:"潜水"},{note:"https://example.com"},{time:"09:00"},{pic:18},{cost:-1},{cost:null,paid:true},{kind:"机票"}]){
   assert.equal((await req({...eventDraft,line:{...eventDraft.line,...patch}})).status,400);
 }
 assert.equal((await req({...eventDraft,day:0,line:{...eventDraft.line,slot:1,time:""}})).status,400);
 const res=await req({...eventDraft,line:{...eventDraft.line,extraField:"not-public"}});
 assert.ok(!JSON.stringify(res.data).includes("not-public"));
 const line=res.data.days[4].events[0],before=res.data.manual.items[7];
 const fee={action:"expense",category:"活动",before,value:null,paid:0,allPaid:false,linked:[{id:line.id,was:false,cost:120.5,paid:true}]};
 assert.equal((await req(fee)).status,200);
 const b=(await req(deviceB)).data;assert.equal(b.days[4].events[0].paid,true);assert.equal(b.money.items[7].paid,120.5);
});
