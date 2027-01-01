export const family=["爷爷","奶奶","爸爸","妈妈","肥肥"];
export const areas=["仓古","乌布","沙努尔","努沙杜瓦","金巴兰","水明漾","库塔","巴厘岛"];
export const activities:Record<string,[string,string,number]>={
 beach:["巴图博隆海滩散步","趁早晨凉快，沿平坦路段走一小段。长辈随时可以坐下看海，风雨大就去咖啡馆。",5],
 bake:["亲子披萨手作","孩子揉面，大家各选一种配料。提前问好开课时间和座位，也可以改在住处一起做。",7],
 coffeecg:["稻田边吃早茶","挑能遮雨、有靠背椅的位置，看看风吹过稻田。",4],
 arma:["ARMA 美术馆赏画","只挑一两个展厅，边逛边休息。各自选出最喜欢的画，再交换答案。",6],
 rice:["稻田观景与写生","找一处有遮阴的观景位，坐下来画张明信片，雨后避开湿滑田埂。",4],
 palace:["乌布王宫短游","选一个院落慢慢看木雕，台阶多的地方就折返。",6],
 green:["竹建筑参访","事先核实预约和台阶情况，走累了就改成在附近休息。",4],
 paint:["巴厘蜡染手作课","选一节坐着完成的体验课，各做一块不同花色的小方巾。",7],
 boardwalk:["海滨步道看船","沿海边走一小段，找个树荫下的座位看船。",5],
 chess:["家庭桌游时间","带一副大家都会玩的桌游，输了的人负责挑下一顿甜点。",7],
 cards:["制作旅行明信片","给未来的自己写一张卡片，画下今天见过的颜色。",7],
 garden:["住处周边慢走","沿平路走走，在树荫下歇一会儿，不赶时间。",4],
 tea:["下午茶与读书","准备一点水果和点心，挑本喜欢的书慢慢看。",2],
 album:["一起整理家庭相册","每个人选三张最喜欢的照片，拼成一份全家的旅行相册。",8],
 free:["自由活动","当天看天气和体力再决定，在附近走走或回去休息。",2],
};
export const meals:Record<string,string>={milk:"Milk & Madu 早午餐",warung:"仓古家常菜",duck:"Bebek Bengil 脏鸭餐",madub:"Milk & Madu 家庭午餐",ricebowl:"印尼炒饭与鸡汤",simple:"打包简餐回住处",fruit:"家庭咖啡馆简餐",local:"就近用餐"};
export const categories=["机票","住宿","打车","租摩托","入境","保险","电话卡","活动","餐饮"] as const;
export type Category=typeof categories[number];
export type BudgetItem={category:Category,value:number|null,paid:number,allPaid:boolean};
export type Totals={limit:number,buffer:number,pending:boolean,items:BudgetItem[]};
export const estimate:Totals={limit:25000,buffer:600,pending:false,
 items:categories.map((category,i)=>{
  const value=[10700,4900.86][i]??null;
  return {category,value,paid:value??0,allPaid:i<2};
 })};
const nonnegative=(n:unknown):n is number=>typeof n==="number"&&Number.isFinite(n)&&n>=0;
export function cleanMoney(m:Totals):Totals|undefined{
 if(!m||!nonnegative(m.limit)||m.limit<1||!nonnegative(m.buffer)||typeof m.pending!=="boolean"||!Array.isArray(m.items)||m.items.length!==categories.length)return;
 const items:BudgetItem[]=[];
 for(const category of categories){
   const o=m.items.find(r=>r?.category===category);
   if(!o||typeof o.allPaid!=="boolean"||!nonnegative(o.paid)||(o.value!==null&&!nonnegative(o.value))||o.paid>(o.value??0)||(o.allPaid&&(o.value===null||o.paid!==o.value)))return;
   items.push({category,value:o.value,paid:o.paid,allPaid:o.allPaid});
 }
 return {limit:m.limit,buffer:m.buffer,pending:m.pending,items};
}
export function rollup(m:Totals){
 const cents=(n:number)=>Math.round(n*100);
 const total=m.items.reduce((n,r)=>n+cents(r.value??0),0);
 const paid=m.items.reduce((n,r)=>n+cents(r.paid),0);
 return {paid:paid/100,planned:(total-paid)/100,left:(cents(m.limit)-total)/100,total:total/100};
}
export type Line={id:string,name:string,time:string,kind:string,slot:number,pic:number,autoPic?:boolean,cost?:number|null,paid?:boolean,place?:string,note?:string};
export type PlanDay={events:Line[],area:string,act:string,meal:string,rest:boolean};
export type Wish={id:string,nick:string,title:string,day:number,mine:boolean,companions:string[],mineJoined:string[],count:number};
export type Board={manual?:Totals,money:Totals,wishes:Wish[],days:PlanDay[],revision:number};
export const base:PlanDay[]=Array.from({length:8},(_,i)=>({area:i<3?"仓古":"乌布",act:"free",meal:"local",rest:false,events:i===1?[{name:"La Brisa 周日集市",time:"",kind:"活动",id:"brisa",slot:0,pic:9}]:[]}));
export const daysOfWeek=["周六","周日","周一","周二","周三","周四","周五","周六"];
export const when=(d:number)=>d===-1?"日期随意":"1月"+(16+d)+"日";
export const noDive=/(潜水|浮潜|深潜|水肺|潜店|自由潜|潜泳|潜旅|潜浮|水下潜|diving|scuba|snorke?l|dive)/i;
export function check(title:string,nick:string){
 if(!family.includes(nick))return "先选一下你是谁。";
 if(!title.trim()||title.length>60)return "写下 1 至 60 个字的活动。";
 const joined=(title+" "+nick).normalize("NFKC");
 if(noDive.test(joined.replace(/[\s\p{P}\p{Cf}]/gu,"")))return "这次旅行不安排潜水，换一件想做的事吧。";
 if(/https?:|www\.|[<>@]|\p{Cc}|\p{Cf}|(?:\d[\s-]*){7}/iu.test(joined))return "请使用简短的活动名，别放链接、联系方式或证件信息。";
 return "";
}

export const eventKinds=["活动","餐饮","打车","租摩托","休息"] as const;
export const cents=(n:number)=>Math.round(n*100)/100;
export const eventCategory=(kind:string):Category=>kind==="休息"?"活动":kind==="交通"?"打车":kind as Category;
export function withEvents(m:Totals,days:PlanDay[]):Totals{
 const items=m.items.map(r=>({...r}));
 for(const d of days)for(const e of d.events){
   if(e.cost==null)continue;
   const item=items.find(r=>r.category===eventCategory(e.kind))!;
   item.allPaid=(item.value===null||item.allPaid)&&!!e.paid;
   item.value=cents((item.value??0)+e.cost);
   if(e.paid)item.paid=cents(item.paid+e.cost);
 }
 return {...m,items};
}
