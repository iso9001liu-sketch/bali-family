import {type PlanDay,type Totals,type Line,activities,meals,when,daysOfWeek} from "../lib/island";
import {picture,periods} from "../lib/pictures";
import {Plus,Sunrise,Sun,Sunset,Moon,Wallet,PenLine,CalendarDays,Plane,BedDouble,Car,Utensils,Camera,Leaf} from "lucide-react";

export const manager="https://bali-family-jan27.iso9001liu.chatgpt.site/";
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
 for(const e of (d.events||[]) as Line[])lines.push({slot:e.slot,name:e.name,pic:e.pic,time:e.time,sub:e.time||"",edit:e.id});
 lines.sort((a,b)=>a.slot-b.slot||(a.time||"").localeCompare(b.time||""));
 return {title:lines.map(x=>x.name).join(" · ")||"未安排",lines};
}
export function Stages({day,info}:{day:number,info:PlanDay}){
 const rows=outline(day,info).lines;
 return <div className="stages">{periods.map((name,i)=>{
 if(day===0&&i<2)return null;
 const Icon=[Sunrise,Sun,Sunset,Moon][i],here=rows.filter(x=>x.slot===i);
 const link=manager+"?add="+day+"&slot="+i;
 return <div className={"stage s"+i} key={name}>
  <b><Icon/>{name}</b>
  <div>{here.map((x,j)=><div key={j} className="booking"><Pic num={x.pic}/><div><h4>{x.name}</h4>{x.sub&&<p>{x.sub}</p>}</div>
  {x.edit&&<a className="change" aria-label={"修改"+x.name} href={link+"&edit="+encodeURIComponent(x.edit)} target="_blank" rel="noreferrer"><PenLine/></a>}</div>)}
  {!here.length&&<a href={link} target="_blank" rel="noreferrer" className="addActivity" aria-label={"添加"+when(day)+name+"活动"}><Plus/>添加活动</a>}
  </div>
  {!!here.length&&<a href={link} target="_blank" rel="noreferrer" className="moreSlot" aria-label={"添加"+when(day)+name+"活动"}><Plus/></a>}
 </div>})}
 <p className="tip">添加或修改活动会打开私人管理页。输入活动名称即可自动配图。</p>
 </div>
}
const fmt=(n:number)=>"¥"+(Math.round(n*100)/100).toLocaleString("zh-CN",{minimumFractionDigits:Number.isInteger(Math.round(n*100)/100)?0:2,maximumFractionDigits:2});
export function Budget({m}:{m:Totals}){
 const booked=m.flight+m.hotel,extras=m.rides+m.food+m.activities+m.other;
 const left=m.limit-booked-extras;
 const parts=[
 {name:"往返机票",amount:m.flight,Icon:Plane,tag:"五人合计",color:"#176a58"},
 {name:"两段住宿",amount:m.hotel,Icon:BedDouble,tag:"7 晚合计",color:"#64aaa2"},
 {name:"接送及交通",amount:m.rides,Icon:Car,tag:"预估",color:"#e7b15d"},
 {name:"活动",amount:m.activities,Icon:Camera,tag:"按已填费用",color:"#858cc1"},
 {name:"餐饮",amount:m.food,Icon:Utensils,tag:"按已填费用",color:"#cf8060"},
 {name:"其他预留",amount:m.other,Icon:Leaf,tag:"早餐、入境、保险等",color:"#94a5b7"}];
 return <section className="paper money" id="budget">
  <div className="heading"><h2><Wallet/>全家预算</h2><a href={manager+"?finance=1"} rel="noreferrer" target="_blank"><PenLine/>修改预算</a></div>
  <div className="moneyBox">
   <div><small>总预算 · 人民币</small><strong>{fmt(m.limit)}</strong></div>
   <div><small>机酒后余额</small><strong>{m.pending?"待核":fmt(m.limit-booked)}</strong></div>
   <div className="moneyBar">{parts.map(o=><span key={o.name} style={{background:o.color,width:(o.amount/Math.max(m.limit,booked+extras))*100+"%"}}/>)}</div>
   <div className="moneyBottom"><span>机酒合计 {fmt(booked)}</span><span>计划及预留 {fmt(extras)}</span></div>
  </div>
  {parts.map(({name,amount,Icon,tag,color})=><div className="moneyLine" key={name}><i style={{background:color}}/><Icon/><b>{name}</b><small>{tag}</small><strong>{!amount?("待填写"):fmt(amount)}</strong></div>)}
  <div className="balance"><b>{left<0?"超出预算":"尚未分配"}</b><strong>{m.pending?"待核":fmt(Math.abs(left))}</strong></div>
  <p className="tip">尚未填写的费用不计入合计。机动金目标 {fmt(m.buffer)}，不重复扣除。修改预算需登录管理页。</p>
 </section>
}
