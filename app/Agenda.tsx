import {Exchange,useQuote} from "./Exchange";
import {rollup,type Category,type PlanDay,type Totals,type Line,activities,meals,when,daysOfWeek} from "../lib/island";
import {picture,periods} from "../lib/pictures";
import {Plus,Sunrise,Sun,Sunset,Moon,Wallet,PenLine,CalendarDays,Plane,BedDouble,Car,Utensils,Camera,Motorbike,CardSim,ShieldCheck,BookOpenCheck,Check} from "lucide-react";

import type {Focus} from "./Editor";
type Start=(f:Focus)=>void;
export function Pic({num}:{num:number}){
 const i=num%9;
 return <span className="photo" aria-hidden><span style={{backgroundImage:num>=9?"url(./scenes.webp)":undefined,left:(-101*(i%3)-0.6)+"%",transform:"translateY("+(-100*(Math.floor(i/3)+0.5)/3)+"%)"}}/></span>
}
type Row={name:string,pic:number,slot:number,sub:string,edit?:string,time?:string};
export function outline(i:number,d:PlanDay){
 const lines:Row[]=[];
 const add=(slot:number,name:string,pic:number,sub:string)=>lines.push({slot,name,pic,sub});
 if(i===0){
  add(2,"抵达巴厘岛，前往"+d.area,0,"取好行李，一起坐车去住处。路上不加景点。");
  add(3,"安顿行李，吃顿简餐",2,"第一晚只管放松，早点休息。");
 }else if(i===3){
  add(0,"仓古退房",2,"收拾行李，办理退房。");
  add(1,"前往"+d.area,1,"带上行李，转往下一处住处。");
  add(2,"入住"+d.area,8,"办理入住。");
 }else if(i===7){
  add(1,"退房，整理行李",8,"在附近吃午餐，清点随身物品。");
  add(2,"前往机场，准备返程",1,"预留堵车和办理值机的时间。");
  add(3,"离开巴厘岛",0,"经香港转机，次日到家。");
 }
 if(d.act!=="free"&&activities[d.act]){const [name,desc,img]=activities[d.act];add(d.act==="tea"?2:0,name,picture(name,"活动",img),desc)}
 if(d.meal!=="local"&&meals[d.meal])add(1,meals[d.meal],3,"餐饮");
 if(d.rest)add(2,"回住处午休",8,"休息");
 for(const e of (d.events||[]) as Line[])lines.push({slot:e.slot,name:e.name,pic:e.pic,time:e.time,sub:[e.time,e.place,e.note,e.cost!=null?fmt(e.cost)+(e.paid?" 已支付":" 预算"):""].filter(Boolean).join(" · "),edit:e.id});
 lines.sort((a,b)=>a.slot-b.slot||(a.time||"").localeCompare(b.time||""));
 return {title:lines.map(x=>x.name).join(" · ")||"未安排",lines};
}
export function Stages({day,info,start}:{day:number,info:PlanDay,start:Start}){
 const rows=outline(day,info).lines;
 return <div className="stages">{periods.map((name,i)=>{
 if(day===0&&i<2)return null;
 const Icon=[Sunrise,Sun,Sunset,Moon][i],here=rows.filter(x=>x.slot===i);
 const add=(id?:string)=>start({type:"event",day,slot:i,line:info.events.find(e=>e.id===id)});
 return <div className={"stage s"+i} key={name}>
  <b><Icon/>{name}</b>
  <div>{here.map((x,j)=><div key={j} className="booking"><Pic num={x.pic}/><div><h4>{x.name}</h4>{x.sub&&<p>{x.sub}</p>}</div>
  {x.edit&&<button className="change" aria-label={"修改"+x.name} onClick={()=>add(x.edit)}><PenLine/></button>}</div>)}
  {!here.length&&<button onClick={()=>add()} className="addActivity" aria-label={"添加"+when(day)+name+"活动"}><Plus/>添加活动</button>}
  </div>
  {!!here.length&&<button onClick={()=>add()} className="moreSlot" aria-label={"添加"+when(day)+name+"活动"}><Plus/></button>}
 </div>})}
 <p className="tip">无需登录，输入活动名称即可自动配图。保存后会同步给大家。</p>
 </div>
}
const fmt=(n:number)=>"¥"+(Math.round(n*100)/100).toLocaleString("zh-CN",{minimumFractionDigits:Number.isInteger(Math.round(n*100)/100)?0:2,maximumFractionDigits:2});
const budgetMeta:Record<Category,[typeof Plane,string]>={
  机票:[Plane,"往返机票"],住宿:[BedDouble,"两段住宿"],打车:[Car,"打车"],租摩托:[Motorbike,"租摩托"],
  入境:[BookOpenCheck,"入境"],保险:[ShieldCheck,"保险"],电话卡:[CardSim,"电话卡"],活动:[Camera,"活动"],餐饮:[Utensils,"餐饮"]
};
export function Budget({m,start}:{m:Totals,start:Start}){
 const fx=useQuote();
 const {paid,planned,left,total}=rollup(m);
 const scale=Math.max(m.limit,total);
 return <section className="paper money" id="budget">
  <div className="heading"><h2><Wallet/>全家预算</h2><button onClick={()=>start({type:"limits"})}><PenLine/>修改预算</button></div>
  <div className="moneyBox">
   <div><small>总预算 · 人民币</small><strong>{fmt(m.limit)}</strong></div>
   <div><small>扣除已支付后</small><strong>{m.pending?"待核":fmt(m.limit-paid)}</strong></div>
   <div className="moneyBar" aria-hidden><span style={{background:"#166950",width:paid/scale*100+"%"}}/><span style={{background:"#dfa150",width:planned/scale*100+"%"}}/></div>
   <div className="moneyBottom"><span>已支付 <b>{fmt(paid)}</b></span><span>预算未付 <b>{fmt(planned)}</b></span></div>
  </div>
  <Exchange fx={fx}/>
  {m.items.map(({category,value,paid:part,allPaid})=>{
    const [Icon,name]=budgetMeta[category];
    const split=part>0&&!allPaid;
    return <button className="moneyLine" key={category} onClick={()=>start({type:"expense",category})} title={"修改"+name+"金额和支付状态"}>
     <Icon/><b>{name}</b>
     <span className={"stateTag"+(allPaid?" settled":"")}>{allPaid?<><Check/>已支付</>:"预算"}</span>
     <strong className={value===null?"unfilled":""}>{value===null?"待填写":fmt(value)}</strong>
     <PenLine className="feeEdit"/>
     {split&&<small className="partial">其中已支付 {fmt(part)}，预算未付 {fmt((value??0)-part)}</small>}
    </button>
  })}
  <div className="balance"><b>{left<0?"超出预算":"尚未分配"}</b><strong>{m.pending?"待核":fmt(Math.abs(left))}</strong></div>
  <p className="tip">点任意一项修改金额和支付状态。空项不计入合计，机动金目标 {fmt(m.buffer)} 不另扣。</p>
 </section>
}
