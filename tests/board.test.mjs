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

test("manual itinerary, no private details, owner edits only",async()=>{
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
test("split budget lines, visible paid amounts, no public edits or private fields",async()=>{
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
