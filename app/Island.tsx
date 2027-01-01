"use client";
import {useState,useEffect,useCallback,useRef} from "react";
import {Check,Heart,CalendarDays,UsersRound,Leaf,Share2,RefreshCw,MapPin,Plane,Sunset,Coffee,ChevronDown,List,Plus,Utensils,Camera,Sun,MailOpen,Car,ChevronUp,Send} from "lucide-react";
import {base,family,when,check,activities,meals,daysOfWeek,type Board,type PlanDay} from "../lib/island";
const url="https://bali-family-wishes.iso9001liu.chatgpt.site";
function Avatar({member}:{member:string}){
 return <span aria-hidden className="avatar" style={{backgroundPosition:[1.6,25.2,50,74.8,98.5][family.indexOf(member)]+"% 50%"}}/>;
}
function Pic({num}:{num:number}){
 return <span className="photo" aria-hidden><span style={{left:(-101*(num%3)-0.6)+"%",transform:"translateY("+(-100*(Math.floor(num/3)+0.5)/3)+"%)"}}/></span>
}
function outline(d:number,day:PlanDay){
 const [title,detail,img]=activities[day.act]||activities.free;
 const food=meals[day.meal]||meals.local;
 if(d===0)return {title:"抵达巴厘岛",lines:[
 {tag:"傍晚",name:"抵达巴厘岛，前往"+day.area,text:"取好行李，一起坐车去住处。路上不加景点。",img:0,Icon:Plane},
 {tag:"晚上",name:"安顿行李，吃顿简餐",text:"第一晚只管放松，早点休息，明天再好好看海。",img:2,Icon:Sunset}]};
 if(d===3)return {title:"换个地方小住",lines:[
 {tag:"上午",name:"收拾行李，前往"+day.area,text:"留足时间退房，包车出发。途中按大家的体力安排休息。",img:1,Icon:Car},
 {tag:"中午",name:food,text:"途中找个有遮阴的地方坐坐，慢慢吃午饭。",img:7,Icon:Utensils},
 {tag:"下午",name:"入住后自由休息",text:"熟悉一下周边，晚餐就在附近解决。",img:8,Icon:Coffee}]};
 if(d===7)return {title:"回家啦",lines:[
 {tag:"上午",name:"睡到自然醒，整理行李",text:"在附近吃早午餐，清点随身物品，给回程留出时间。",img:7,Icon:Coffee},
 {tag:"午后",name:"前往机场，准备返程",text:"预留堵车和办理值机的时间。途中多休息，次日到家。",img:0,Icon:Plane}]};
 const main={tag:day.act==="tea"?"下午":"上午",name:title,text:detail,img,Icon:Camera};
 const meal={tag:"中午",name:food,text:"大家一起点菜分享，留一两样少油、不辣的选择。",img:3,Icon:Utensils};
 const rest={tag:"午后",name:"回住处午休",text:"留点时间午睡、阅读，傍晚再一起吃饭。",img:d<3?2:8,Icon:Coffee};
 return {title,lines:day.act==="tea"?[meal,main]:[main,meal,...(day.rest?[rest]:[])]};
}
function deviceKey(){
 const saved=localStorage.getItem("island-device");
 if(saved&&/^[a-f0-9]{64}$/.test(saved))return saved;
 const k=Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,"0")).join("");
 localStorage.setItem("island-device",k);
 return k;
}
export default function Island(){
 const [board,setBoard]=useState<Board>({wishes:[],days:base,revision:0});
 const [day,setDay]=useState(0),[overview,all]=useState(false),[person,choose]=useState(""),[title,write]=useState(""),[date,select]=useState(-1);
 const [error,warn]=useState(""),[sync,state]=useState("同步中"),[busy,setBusy]=useState(false),[confirm,ask]=useState(""),[toast,show]=useState(""),[share,showLink]=useState(false);
 const [section,sectionTo]=useState("plan"),[mine,filter]=useState(false);
 const key=useRef(""),serial=useRef(0),writing=useRef(false),note=useRef<HTMLTextAreaElement>(null),first=useRef<HTMLButtonElement>(null);
 const request=useCallback(async(payload:Record<string,unknown>={action:"list"})=>{
  const change=payload.action!=="list";
  if(writing.current)return false;
  if(change){setBusy(true);writing.current=true;warn("")}
  const order=++serial.current;
  try{
   const host=location.hostname.endsWith(".github.io")?url:"";
   const res=await fetch(host+"/api/board",{method:"POST",body:JSON.stringify({...payload,key:key.current}),headers:{"Content-Type":"text/plain;charset=UTF-8"},cache:"no-store",credentials:"omit",signal:AbortSignal.timeout(11000)});
   const data=await res.json() as Board & {error?:string};
   if(order!==serial.current)return false;
   if(!res.ok||!Array.isArray(data.wishes))throw new Error(data.error||"请稍后重试。");
   setBoard(data);state("已同步");return true;
  }catch(e){
   if(order!==serial.current)return false;
   if(change)warn(e instanceof Error&&/[一-龥]/.test(e.message)?e.message:"未能确认是否保存，请先刷新心愿单。");
   else state("同步失败");
   return false;
  }finally{if(change){writing.current=false;setBusy(false)}}
 },[]);
 useEffect(()=>{
   try{key.current=deviceKey();const name=localStorage.getItem("island-person")||"";if(family.includes(name))choose(name)}
   catch{key.current=Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,"0")).join("")}
   if(location.hash==="#wishes"){sectionTo("wishes");setTimeout(()=>document.getElementById("wishes")?.scrollIntoView(),100)}
   const refresh=()=>{if(!document.hidden)void request()};refresh();const interval=setInterval(refresh,15000);
   window.addEventListener("focus",refresh);document.addEventListener("visibilitychange",refresh);
   return()=>{clearInterval(interval);window.removeEventListener("focus",refresh);document.removeEventListener("visibilitychange",refresh)}
 },[request]);
 useEffect(()=>{if(toast){const t=setTimeout(()=>show(""),3600);return()=>clearTimeout(t)}},[toast]);
 function jump(target:"wishes"|"plan",focus=false){
   sectionTo(target);document.getElementById(target)?.scrollIntoView({block:"start"});
   if(focus)(person?note:first).current?.focus({preventScroll:true});
 }
 function pick(name:string){
   choose(name);warn("");ask("");try{localStorage.setItem("island-person",name)}catch{}
 }
 function suggest(text:string,d=-1){write(text);select(d);warn("");jump("wishes",true)}
 async function send(){
   const issue=check(title.trim(),person);
   if(issue){warn(issue);(!person?first:note).current?.focus();return}
   if(await request({action:"add",nick:person,title:title.trim(),day:date})){write("");select(-1);filter(false);show("心愿已发布，大家都能看到了");ask("")}
 }
 const curr=board.days[day],trip=outline(day,curr);
 const wishes=board.wishes.filter(w=>!mine||w.nick===person||w.companions.includes(person));
 return <>
 <header><div className="wrap top">
   <button className="brand" aria-label="返回顶部" onClick={()=>window.scrollTo({top:0,behavior:"smooth"})}><img src="./favicon.svg" alt="" width="42" height="42"/></button>
   <nav aria-label="行程与心愿"><button className={section==="plan"?"active":""} onClick={()=>jump("plan")}><CalendarDays/>每日行程</button><button className={section==="wishes"?"active":""} onClick={()=>jump("wishes",true)}><Heart/>心愿单</button></nav>
   <button className="share" onClick={async()=>{try{await navigator.clipboard.writeText(url+"/");show("公开链接已复制，可以分享给家人了")}catch{showLink(!share)}}}><Share2/>分享<span>行程</span></button>
 </div></header>
 {share&&<div className="wrap shareLink">长按复制公开链接 <input aria-label="公开链接" readOnly value={url+"/"} onFocus={e=>e.target.select()}/></div>}
 <main className="wrap">
  <section className="hero">
    <div className="kicker"><i/>BALI, INDONESIA</div>
    <h1>巴厘岛家庭之旅</h1>
    <div className="when"><CalendarDays/>2027年1月16日 – 23日 <i/> 8天7晚</div>
    <div className="chips"><span><UsersRound/>五人同行</span><span><Leaf/>轻松休闲</span><span>不安排潜水</span></div>
  </section>
  <div className="layout">
   <section id="plan" className="paper">
    <div className="heading"><h2><CalendarDays/>每日行程</h2><button className="sub" onClick={()=>all(!overview)}>{overview?<ChevronUp/>:<List/>}{overview?"收起总览":"八天总览"}</button></div>
    {overview&&<div className="overview">{board.days.map((a,i)=><button key={i} onClick={()=>{setDay(i);all(false)}}><b>{when(i)}</b><span>{a.area}</span>{outline(i,a).title}</button>)}</div>}
    <div className="dates">{daysOfWeek.map((w,i)=><button key={i} aria-label={when(i)+w} onClick={()=>{setDay(i);all(false)}} aria-pressed={day===i}><span>{w}</span><b>1.{16+i}</b></button>)}</div>
    <div className="where"><span>DAY {day+1}</span><h3>{trip.title}</h3><small><MapPin/>{curr.area}</small></div>
    <div className="lines">{trip.lines.map(({tag,Icon,name,text,img},i)=><div className="stop" key={i}>
      <div className="period">{tag}</div><div className={"track t"+i}><Icon/></div><Pic num={img}/><div className="desc"><h4>{name}</h4><p>{text}</p></div>
    </div>)}</div>
    <button className="addDay" onClick={()=>suggest("",day)}><Plus/>给 {when(day)} 写个心愿</button>
    <div className="ideas"><h3><Sun/>还想试试这些吗？</h3>
     <div>{(day<3?["coffeecg","cards","chess"]:["paint","tea","garden"]).map(id=><button key={id} onClick={()=>suggest(activities[id][0],day)}><Pic num={activities[id][2]}/><span>{activities[id][0]}<Plus/></span></button>)}</div>
    </div>
   </section>
   <section id="wishes" className="paper">
    <div className="heading"><h2><Heart className="coral"/>旅行心愿单</h2><button disabled={busy} onClick={async()=>{state("同步中");if(await request())show("已同步最新心愿")}} className={"sub "+(sync==="同步失败"?"red":"")}><RefreshCw/>{sync==="同步失败"?"重新同步":sync}</button></div>
    <form onSubmit={e=>{e.preventDefault();void send()}}>
     <fieldset disabled={busy}><legend>我是谁</legend><div className="people">{family.map((name,i)=><button type="button" key={name} aria-pressed={name===person} ref={i===0?first:undefined} onClick={()=>pick(name)}>
       <span className="face"><Avatar member={name}/>{name===person&&<i><Check/></i>}</span>{name}</button>)}</div>
     <label htmlFor="activity">想参加什么活动？</label>
     <div className="writing"><textarea placeholder="比如，傍晚一起去海边看日落…" id="activity" maxLength={60} rows={2} ref={note} value={title} onChange={e=>{write(e.target.value);warn("")}}/><small>{title.length}/60</small></div>
     <div className="buttons"><div className="select"><CalendarDays/><select aria-label="心愿日期（选填）" value={date} onChange={e=>select(+e.target.value)}><option value="-1">日期（选填）</option>{daysOfWeek.map((w,i)=><option key={i} value={i}>{when(i)} {w}</option>)}</select><ChevronDown/></div>
       <button type="submit" className="primary"><Send/>{busy?"同步中…":"发布心愿"}</button></div>
     </fieldset>
     {error&&<p role="alert" className="red">{error}</p>}
     <p className="tip">心愿公开可见，请勿填写联系方式或订单信息。</p>
    </form>
    <div className="posted"><div className="heading"><h3>大家的心愿 <span>{board.wishes.length}</span></h3>{person&&<button className="sub" onClick={()=>filter(!mine)}>{mine?"看全部":"只看"+person}</button>}</div>
     {sync==="同步失败"&&<p role="status" className="red">暂时无法获取新心愿，请重新同步。</p>}
     {!wishes.length&&sync!=="同步失败"&&<div className="empty"><MailOpen/><p>{sync==="同步中"?"正在读取心愿…":mine?"还没有参与的心愿":"第一份心愿，等你来写"}</p></div>}
     {wishes.map(w=>{
      const author=person===w.nick,joined=w.companions.includes(person),canUndo=w.mineJoined.includes(person);
      return <article key={w.id}><div className="by"><Avatar member={w.nick}/><b>{w.nick}</b><small>{when(w.day)}</small>
       {w.mine&&author&&<button className="minor" disabled={busy} onClick={()=>ask(confirm===w.id?"":w.id)}>撤回</button>}</div>
       <h4>{w.title}</h4><div className="join"><span>{w.companions.length?w.companions.join("、")+" 也想去":"发起了心愿"}</span>
        {!author&&<button disabled={busy||(joined&&!canUndo)} className={joined?"joined":""} aria-pressed={joined} onClick={async()=>{
         if(!person){warn("请先选择自己的头像，再加入心愿。");jump("wishes",true);return}
         if(await request({action:"join",id:w.id,nick:person,on:!joined}))show(joined?"已取消参与":"已加入心愿");
        }}><Heart/>{joined?(canUndo?"取消参与":"已参与"):"我也想去"}</button>}
        {author&&<b>{w.count} 人想去</b>}</div>
       {confirm===w.id&&<div className="confirm">撤回这条心愿？<button disabled={busy} onClick={()=>ask("")}>保留</button><button className="red" disabled={busy} onClick={async()=>{if(await request({action:"remove",id:w.id})){ask("");show("心愿已撤回")}}}>确认撤回</button></div>}
      </article>})}
    </div>
   </section>
  </div>
 </main>
 <footer className="wrap"><span><Leaf/>同行 · 巴厘岛家庭之旅</span><span>活动以当天商量为准，图片为示意图</span></footer>
 {toast&&<div className="toast" role="status"><Check/>{toast}</div>}
 </>
}
