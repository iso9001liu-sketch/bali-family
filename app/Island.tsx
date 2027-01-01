"use client";
import {useState,useEffect,useCallback,useRef} from "react";
import {Check,Heart,CalendarDays,UsersRound,Leaf,Share2,RefreshCw,MapPin,Wallet,ChevronDown,List,Plus,MailOpen,Car,ChevronUp,Send} from "lucide-react";
import {ShareTrip} from "./ShareTrip";
import {Editor,type Focus} from "./Editor";
import {Stages,outline,Budget} from "./Agenda";
import {base,estimate,family,when,check,cleanMoney,daysOfWeek,type Board} from "../lib/island";
const publicLink="https://iso9001liu-sketch.github.io/bali-family/";
const savedTrip="bali-board-v1";
const boardHost="https://bali-family-wishes.iso9001liu.chatgpt.site";
function Avatar({member}:{member:string}){
 return <span aria-hidden className="avatar" style={{backgroundPosition:[1.6,25.2,50,74.8,98.5][family.indexOf(member)]+"% 50%"}}/>;
}
function deviceKey(){
 const saved=localStorage.getItem("island-device");
 if(saved&&/^[a-f0-9]{64}$/.test(saved))return saved;
 const k=Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,"0")).join("");
 localStorage.setItem("island-device",k);
 return k;
}
export default function Island(){
 const [savedAt,saved]=useState(0);
 const [board,setBoard]=useState<Board>({wishes:[],days:base,money:estimate,revision:0});
 const [day,setDay]=useState(0),[overview,all]=useState(false),[person,choose]=useState(""),[title,write]=useState(""),[date,select]=useState(-1);
 const [error,warn]=useState(""),[sync,state]=useState("同步中"),[busy,setBusy]=useState(false),[confirm,ask]=useState(""),[toast,show]=useState(""),[share,showLink]=useState(false);
 const [edit,open]=useState<{focus:Focus,initial:Board}|null>(null);
 const [editError,report]=useState("");
 const start=(focus:Focus)=>{report("");open({focus,initial:board})};
 const [section,sectionTo]=useState("plan"),[mine,filter]=useState(false);
 const refreshing=useRef(false),key=useRef(""),serial=useRef(0),writing=useRef(false),note=useRef<HTMLTextAreaElement>(null),first=useRef<HTMLButtonElement>(null);
 const request=useCallback(async(payload:Record<string,unknown>={action:"list"})=>{
  const change=payload.action!=="list";
  const editing=["event","drop","limits","area","expense"].includes(String(payload.action));
  if(writing.current||(!change&&refreshing.current))return false;
  if(!change)refreshing.current=true;
  if(change){setBusy(true);writing.current=true;if(editing)report("");else warn("")}
  const order=++serial.current;
  try{
   const host=location.hostname.endsWith(".github.io")?boardHost:"";
   const res=await fetch(host+"/api/board",{method:"POST",body:JSON.stringify({...payload,key:key.current}),headers:{"Content-Type":"text/plain;charset=UTF-8"},cache:"no-store",credentials:"omit",signal:AbortSignal.timeout(11000)});
   const data=await res.json() as Board & {error?:string};
   if(order!==serial.current)return false;
   if(!res.ok||!Array.isArray(data.wishes))throw new Error(data.error||"请稍后重试。");
   const at=Date.now();
   setBoard(data);saved(at);state("已同步");
   try{
    const raw=JSON.stringify(data);
    if(localStorage.getItem(savedTrip)!==raw)localStorage.setItem(savedTrip,raw);
    localStorage.setItem(savedTrip+"-at",String(at));
   }catch{}
   return true;
  }catch(e){
   if(order!==serial.current)return false;
   if(change)(editing?report:warn)(e instanceof Error&&/[一-龥]/.test(e.message)?e.message:"未能确认是否保存，请刷新页面核对。");
   else state("同步失败");
   return false;
  }finally{if(change){writing.current=false;setBusy(false)}else refreshing.current=false}
 },[]);
 useEffect(()=>{
   try{
    const cached=JSON.parse(localStorage.getItem(savedTrip)||"null") as Board;
    const at=Number(localStorage.getItem(savedTrip+"-at"));
    if(at>0&&at<=Date.now()&&Array.isArray(cached?.days)&&cached.days.length===8&&
       cached.days.every(d=>typeof d.area==="string"&&Array.isArray(d.events)&&d.events.every(e=>typeof e?.name==="string"))&&
       Array.isArray(cached.wishes)&&cached.wishes.every(w=>Array.isArray(w.companions)&&Array.isArray(w.mineJoined))&&cleanMoney(cached.money)){
     setBoard(cached);saved(at);
    }
   }catch{}
   try{key.current=deviceKey();const name=localStorage.getItem("island-person")||"";if(family.includes(name))choose(name)}
   catch{key.current=Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,"0")).join("")}
   if(location.hash==="#exchange"){sectionTo("budget");setTimeout(()=>document.getElementById("exchange")?.scrollIntoView(),120)}
   if(location.hash==="#budget"){sectionTo("budget");setTimeout(()=>document.getElementById("budget")?.scrollIntoView(),120)}
   if(location.hash==="#wishes"){sectionTo("wishes");setTimeout(()=>document.getElementById("wishes")?.scrollIntoView(),100)}
   const refresh=()=>{if(!document.hidden)void request()};refresh();const interval=setInterval(refresh,5000);
   window.addEventListener("focus",refresh);document.addEventListener("visibilitychange",refresh);
   return()=>{clearInterval(interval);window.removeEventListener("focus",refresh);document.removeEventListener("visibilitychange",refresh)}
 },[request]);
 useEffect(()=>{if(toast){const t=setTimeout(()=>show(""),3600);return()=>clearTimeout(t)}},[toast]);
 function jump(target:"wishes"|"plan"|"budget",focus=false){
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
 async function submit(payload:Record<string,unknown>,date?:number){
   if(await request(payload)){
     if(date!==undefined)setDay(date);
     open(null);show(payload.action==="drop"?"已移除，行程已同步":"已保存并同步给大家");
   }else void request();
 }
 const snapshot=sync==="已同步"?"":savedAt?"上次同步 "+new Date(savedAt).toLocaleString("zh-CN",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit",hour12:false}):"初始行程";
 const curr=board.days[day];
 const wishes=board.wishes.filter(w=>!mine||w.nick===person||w.companions.includes(person));
 return <>
 <header><div className="wrap top">
   <button className="brand" aria-label="返回顶部" onClick={()=>window.scrollTo({top:0,behavior:"smooth"})}><img src="./favicon.svg" alt="" width="42" height="42"/></button>
   <nav aria-label="行程与心愿"><button className={section==="plan"?"active":""} onClick={()=>jump("plan")}><CalendarDays/>每日行程</button><button className={section==="wishes"?"active":""} onClick={()=>jump("wishes",true)}><Heart/>心愿单</button><button className={section==="budget"?"active":""} onClick={()=>jump("budget")}><Wallet/>预算</button></nav>
   <button className="share" onClick={()=>showLink(true)}><Share2/>分享<span>行程</span></button>
 </div></header>
 {share&&<ShareTrip days={board.days} day={day} url={publicLink} ready={sync!=="同步中"||savedAt>0} snapshot={snapshot} close={()=>showLink(false)}/>}
 <main className="wrap">
  <section className="hero">
    <div className="kicker"><i/>BALI, INDONESIA</div>
    <h1>巴厘岛家庭之旅</h1>
    <div className="when"><CalendarDays/>2027年1月16日 – 23日 <i/> 8天7晚</div>
    <div className="chips"><span><UsersRound/>五人同行</span><span><Leaf/>轻松休闲</span><span>不安排潜水</span></div>
  </section>
  {sync==="同步失败"&&<button className="syncWarning" onClick={()=>void request()}><RefreshCw/>暂时无法同步 · {snapshot} · 点此重试</button>}
  <div className="layout">
   <div className="planColumn"><section id="plan" className="paper">
    <div className="heading"><h2><CalendarDays/>每日行程</h2><button className="sub" onClick={()=>all(!overview)}>{overview?<ChevronUp/>:<List/>}{overview?"收起总览":"八天总览"}</button></div>
    {overview&&<div className="overview">{board.days.map((a,i)=><button key={i} onClick={()=>{setDay(i);all(false)}}><b>{when(i)}</b><span>{a.area}</span>{outline(i,a).title}</button>)}</div>}
    <div className="dates">{daysOfWeek.map((w,i)=><button key={i} aria-label={when(i)+w} onClick={()=>{setDay(i);all(false)}} aria-pressed={day===i}><span>{w}</span><b>1.{16+i}</b></button>)}</div>
    <div className="where"><span>DAY {day+1}</span><h3>{when(day)}　{daysOfWeek[day]}</h3><button className="areaEdit" aria-label={"编辑所在区域 "+curr.area} onClick={()=>start({type:"area",day})}><MapPin/>{curr.area}<ChevronDown/></button></div>
    <Stages start={start} day={day} info={curr}/>
    <button className="addDay" onClick={()=>suggest("",day)}><Heart/>给 {when(day)} 写个心愿</button>
   </section>
   <Budget start={start} m={board.money||estimate}/>
   </div>
   <section id="wishes" className="paper">
    <div className="heading"><h2><Heart className="coral"/>旅行心愿单</h2><button disabled={busy} onClick={async()=>{state("同步中");if(await request())show("已同步最新内容")}} className={"sub "+(sync==="同步失败"?"red":"")}><RefreshCw/>{sync==="同步失败"?"重新同步":sync}</button></div>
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
     {sync==="同步失败"&&<p role="status" className="red">暂时无法获取更新，请重新同步。</p>}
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
 <footer className="wrap"><span><Leaf/>同行 · 巴厘岛家庭之旅</span><span>任何人可填写，保存后自动同步 · 图片为示意图</span></footer>
 {edit&&<Editor initial={edit.initial} focus={edit.focus} submit={submit} busy={busy} error={editError} close={()=>open(null)}/>}
 {toast&&<div className="toast" role="status"><Check/>{toast}</div>}
 </>
}
