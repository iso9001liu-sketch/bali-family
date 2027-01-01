"use client";
import {useEffect,useMemo,useRef,useState} from "react";
import {Copy,Download,Link2,Share2,X} from "lucide-react";
import {outline} from "./Agenda";
import {when,daysOfWeek,type PlanDay} from "../lib/island";
import {periods} from "../lib/pictures";

export function summary(days:PlanDay[],day:number){
 return days.flatMap((d,i)=>{
   if(day!==-1&&day!==i)return [];
   const rows=outline(i,d).lines.filter(r=>i!==0||r.slot>=2);
   return [{title:when(i)+" "+daysOfWeek[i],area:d.area,lines:rows.map(r=>(r.time||periods[r.slot])+"  "+r.name)}];
 });
}
type TripSummary=ReturnType<typeof summary>;
const tripTitle="巴厘岛家庭之旅";
function makeImage(items:TripSummary,snapshot:string,hero?:HTMLImageElement){
 const canvas=document.createElement("canvas");
 const ctx=canvas.getContext("2d");
 if(!ctx)throw Error();
 const font=(size:number,bold=false)=>{ctx.font=(bold?"600 ":"400 ")+size+"px -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif"};
 font(30);
 const wrap=(s:string)=>{
  const lines:string[]=[];let buf="";
  for(const c of s){if(ctx.measureText(buf+c).width>596){lines.push(buf);buf=""}buf+=c}
  if(buf)lines.push(buf);return lines;
 };
 const blocks=items.map(item=>{const rows=item.lines.flatMap(wrap);return {...item,rows,h:Math.max(120,rows.length*45+54)}});
 const height=376+blocks.reduce((n,d)=>n+d.h,0);
 if(height>12000)throw Error();
 const ratio=Math.min(1.35,4000/height);
 canvas.width=Math.round(1000*ratio);canvas.height=Math.ceil(height*ratio);
 ctx.scale(ratio,ratio);
 ctx.fillStyle="#fbfcf8";ctx.fillRect(0,0,1000,height);
 ctx.fillStyle="#154f42";ctx.fillRect(0,0,1000,278);
 if(hero){
  const w=hero.naturalWidth,h=hero.naturalHeight,s=Math.max(1000/w,278/h);
  ctx.drawImage(hero,0,(h-278/s)*0.5,1000/s,278/s,0,0,1000,278);
  const g=ctx.createLinearGradient(0,0,930,0);
  g.addColorStop(0,"rgba(9,52,44,.93)");g.addColorStop(1,"rgba(9,52,44,.15)");
  ctx.fillStyle=g;ctx.fillRect(0,0,1000,278);
 }
 ctx.fillStyle="#ffe8ac";font(26,true);ctx.fillText("BALI    /    INDONESIA",50,65);
 ctx.fillStyle="white";font(59,true);ctx.fillText(tripTitle,48,151);
 font(30);ctx.fillText(items.length===1?"2027 年  "+items[0].title:"2027 年 1 月 16 日 — 23 日   ·   8 天 7 晚",50,220);
 let y=292;
 for(const d of blocks){
  ctx.fillStyle="#145845";font(29,true);ctx.fillText(d.title,48,y+50);
  ctx.fillStyle="#51756b";font(25);ctx.fillText(d.area,48,y+90);
  ctx.fillStyle=d.rows.length?"#18372f":"#76877d";font(30);
  (d.rows.length?d.rows:["留白待定"]).forEach((line,j)=>ctx.fillText(line,315,y+Math.round((d.h-45*Math.max(1,d.rows.length))/2)+33+j*45,630));
  y+=d.h;ctx.fillStyle="#dce6de";ctx.fillRect(48,y,900,1);
 }
 font(23);ctx.fillStyle="#45665d";
 const stamp=new Intl.DateTimeFormat("zh-CN",{timeZone:"Asia/Shanghai",month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit",hour12:false}).format(new Date());
 ctx.fillText("五人同行   ·   不安排潜水",48,y+52);
 ctx.textAlign="right";ctx.fillText(snapshot||stamp+" 生成",950,y+52);
 return canvas.toDataURL("image/jpeg",.94);
}
export function ShareTrip({days,day,close,url,ready,snapshot}:{days:PlanDay[],day:number,close:()=>void,url:string,ready:boolean,snapshot:string}){
 const ref=useRef<HTMLDialogElement>(null);
 const [which,pick]=useState(-1),[src,image]=useState(""),[info,hint]=useState(""),[error,fail]=useState(false);
 const data=JSON.stringify(summary(days,which));
 const items:TripSummary=useMemo(()=>JSON.parse(data),[data]);
 const text=(snapshot?snapshot+" · 可能有更新\n":"")+tripTitle+" · 2027 年\n"+items.map(d=>d.title+" · "+d.area+"\n"+(d.lines.join("\n")||"留白待定")).join("\n\n");
 const [manual,setManual]=useState("");
 useEffect(()=>{
  const el=ref.current!,prev=document.body.style.overflow;document.body.style.overflow="hidden";el.showModal();
  return()=>{el.close();document.body.style.overflow=prev};
 },[]);
 useEffect(()=>{
  image("");fail(false);if(!ready)return;
  const hero=new Image();let alive=true;
  const render=(img?:HTMLImageElement)=>{if(!alive)return;try{image(makeImage(items,snapshot,img))}catch{if(img)render();else fail(true)}};
  hero.onload=()=>render(hero);hero.onerror=()=>render();hero.src="./bali.webp";
  return()=>{alive=false};
 },[items,ready,snapshot]);
 async function copy(s:string){
  try{await navigator.clipboard.writeText(s);setManual("");hint(s===url?"已复制协作链接，可粘贴到微信。":"已复制行程文字，可直接粘贴到群里。")}
  catch{setManual(s);hint("请长按选中下方内容并复制。")}
 }
 async function send(){
   try{
    const file=new File([await (await fetch(src)).blob()],"巴厘岛行程.jpg",{type:"image/jpeg"});
    if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file]});return}
   }catch(e){if(e instanceof Error&&e.name==="AbortError")return}
   hint("请长按上方行程图保存或转发，或点「保存图片」。");
 }
 return <dialog className="islandEditor tripShare" ref={ref} aria-label="分享行程" onCancel={e=>{e.preventDefault();close()}}>
  <div className="edHead"><h2>分享给家人</h2><button aria-label="关闭" onClick={close}><X/></button></div>
  <div className="edBody">
   <div className="shareRange">{[-1,day].map(i=><button key={i} aria-pressed={which===i} onClick={()=>{pick(i);hint("");setManual("")}}>{i<0?"全程 8 天":when(i)}</button>)}</div>
   <p>微信里可直接发图或发文字，不用打开外链。图片仅含公开行程，修改后需重新生成。</p>
   {ready&&snapshot&&<p role="status">{snapshot}，内容可能不是最新。</p>}
   {src?<img src={src} alt="巴厘岛行程图，长按保存或转发"/>:<p role="status">{!ready?"等待行程同步后再生成图片。":error?"行程过长，请改为单日分享或复制文字。":"正在生成行程图…"}</p>}
   <div className="shareTools">
    <button className="primary" disabled={!src} onClick={send}><Share2/>分享图片</button>
    {src&&<a href={src} download="巴厘岛行程.jpg"><Download/>保存图片</a>}
    <button disabled={!ready} onClick={()=>copy(text)}><Copy/>复制文字</button>
   </div>
   <div className="shareLive"><div><b>一起编辑</b><small>GitHub 公开页 · 免登录</small></div>
   <button onClick={()=>copy(url)}><Link2/>复制链接</button></div>
   <p>微信可能提示确认访问。常用时，可在手机浏览器打开链接后添加到主屏幕。</p>
   {info&&<p role="status">{info}</p>}
   {manual&&<textarea aria-label="待复制内容" readOnly value={manual} rows={manual===url?2:5} onFocus={e=>e.target.select()}/>}
  </div>
 </dialog>
}
