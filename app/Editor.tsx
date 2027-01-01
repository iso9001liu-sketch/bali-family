import {useEffect,useRef,useState,type ReactNode} from "react";
import {Check,X,Trash2} from "lucide-react";
import {areas,eventCategory,eventKinds,when,daysOfWeek,type Board,type Category,type Line} from "../lib/island";
import {pictures,picture,stage,periods} from "../lib/pictures";
import {Pic} from "./Agenda";
export type Focus={type:"area",day:number}|{type:"event",day:number,slot:number,line?:Line}|{type:"expense",category:Category}|{type:"limits"};
type Submit=(x:Record<string,unknown>,day?:number)=>void;
const money=(n:number|null|undefined)=>n==null?"":String(n);
function Amount({title,value,set,required=false,min=0}:{title:string,value:string,set:(s:string)=>void,required?:boolean,min?:number}){
 return <label>{title}<input type="number" min={min} step="0.01" inputMode="decimal" max="10000000" value={value} required={required} placeholder="待填写" onChange={e=>set(e.target.value)}/></label>
}
function Status({paid,set}:{paid:boolean,set:(b:boolean)=>void}){
 return <div className="payChoice" role="group" aria-label="支付状态">{["预算","已支付"].map((n,i)=><button type="button" aria-pressed={paid===!!i} key={n} onClick={()=>set(!!i)}>{n}</button>)}</div>
}
function Form({children,save,remove}:{children:ReactNode,save:()=>void,remove?:()=>void}){
 const [sure,ask]=useState(false);
 return <form onSubmit={e=>{e.preventDefault();if(!sure)save()}}>
 {children}
 <p className="tip">有链接的人都能查看和修改。请勿填写订单号、联系方式或私人住址。</p>
 {sure?<div className="confirm">从全家行程中移除？<button type="button" onClick={()=>ask(false)}>取消</button><button type="button" className="red" onClick={remove}>确认移除</button></div>:
 <div className="editorActions">{remove&&<button type="button" className="removeEvent" onClick={()=>ask(true)}><Trash2/>移除</button>}
 <button type="submit" className="primary"><Check/>保存并同步</button></div>}
 </form>
}
function EventForm({focus:f,submit}:{focus:Extract<Focus,{type:"event"}>,submit:Submit}){
 const e=f.line;
 const [day,date]=useState(f.day),[slot,period]=useState(f.slot),[time,at]=useState(e?.time||"");
 const [name,title]=useState(e?.name||""),[kind,type]=useState(e?.kind==="交通"?"打车":e?.kind||"活动"),[pic,image]=useState(e?.autoPic===false?e.pic:-1);
 const [place,locate]=useState(e?.place||""),[note,memo]=useState(e?.note||""),[cost,price]=useState(money(e?.cost)),[paid,pay]=useState(!!e?.paid);
 const original=e?{id:e.id,before:{day:f.day,line:e}}:{};
 const preview=pic===-1?picture(name,kind==="打车"||kind==="租摩托"?"交通":kind):pic;
 const choose=(i:number)=>{period(i);if(time&&stage(time)!==i)at("")};
 return <Form save={()=>submit({action:"event",...original,day,line:{name,slot,kind,pic,place,note,time,cost:cost===""?null:+cost,paid}},day)} remove={e?()=>submit({action:"drop",...original}):undefined}>
  <label>活动名称<input placeholder="例如，去海边看日落" value={name} onChange={a=>title(a.target.value)} required maxLength={60}/></label>
  <div className="editPair">
   <label>日期<select value={day} onChange={a=>{const next=+a.target.value;date(next);if(next===0&&slot<2)choose(2)}}>{daysOfWeek.map((w,i)=><option key={i} value={i}>{when(i)} {w}</option>)}</select></label>
   <label>时段<select value={slot} onChange={a=>choose(+a.target.value)}>{periods.map((p,i)=>day===0&&i<2?null:<option value={i} key={p}>{p}</option>)}</select></label>
   <label>时间（选填）<input type="time" min={day===0?"14:00":undefined} value={time} onChange={a=>{const t=a.target.value;at(t);if(t)period(Math.max(day===0?2:0,stage(t)))}}/></label>
   <label>类型<select value={kind} onChange={a=>type(a.target.value)}>{eventKinds.map(k=><option key={k}>{k}</option>)}</select></label>
  </div>
  <div className="editPic"><Pic num={preview}/><label>配图<select value={pic} onChange={a=>image(+a.target.value)}><option value={-1}>自动匹配 · {pictures[preview]}</option>{pictures.map((n,i)=><option key={n} value={i}>{n}</option>)}</select></label></div>
  <label>地点（选填）<input placeholder="景点或餐厅名称" value={place} maxLength={60} onChange={a=>locate(a.target.value)}/></label>
  <label>公开备注（选填）<input value={note} maxLength={60} onChange={a=>memo(a.target.value)}/></label>
  <div className="editPair"><Amount title="全家费用（元）" value={cost} set={price} required={paid}/><Status paid={paid} set={pay}/></div>
  <small>填入金额会自动计入「{eventCategory(kind)}」，无需在预算中重复填写。</small>
 </Form>
}
function CostForm({board:b,category,submit}:{board:Board,category:Category,submit:Submit}){
 const before=(b.manual||b.money).items.find(r=>r.category===category)!;
 const [amount,set]=useState(money(before.value)),[paid,pay]=useState(before.allPaid),[part,partial]=useState(before.allPaid?"":before.paid?String(before.paid):"");
 const fees=b.days.flatMap((d,i)=>d.events.filter(e=>e.cost!=null&&eventCategory(e.kind)===category).map(e=>({day:i,line:e})));
 const [checks,change]=useState(fees.map(x=>!!x.line.paid));
 return <Form save={()=>submit({action:"expense",category,before,value:amount===""?null:+amount,paid:paid?+amount:+part,allPaid:paid,linked:fees.map(({line},i)=>({id:line.id,cost:line.cost,was:line.paid,paid:checks[i]})).filter(r=>r.was!==r.paid)})}>
  <Amount title={fees.length?"补充金额（不含下列行程费用）":category+"金额（元）"} value={amount} set={set} required={paid||!!part}/>
  {category==="打车"&&<button className="quote" type="button" onClick={()=>{set("900");pay(false);partial("")}}>采用三笔用车估价 · ¥900</button>}
  <Status paid={paid} set={p=>{pay(p);partial("")}}/>
  {!paid&&amount!==""&&+amount>0&&<Amount title="其中已付（选填，元）" value={part} set={partial}/>}
  {!!fees.length&&<><h3>行程已计入</h3>{fees.map(({day,line},i)=><div className="costLink" key={line.id}><span>{when(day)} · {line.name}　¥{line.cost}</span><Status paid={checks[i]} set={p=>change(checks.map((v,j)=>i===j?p:v))}/></div>)}<small>如需改动这几笔金额，请编辑对应活动。</small></>}
  <small>状态只用于记账，不会发起付款或更改订单。</small>
 </Form>
}
export function Editor({focus:f,initial:b,close,submit,busy,error}:{focus:Focus,initial:Board,close:()=>void,submit:Submit,busy:boolean,error:string}){
 const ref=useRef<HTMLDialogElement>(null);
 const [limit,total]=useState(money(b.money.limit)),[buffer,reserve]=useState(money(b.money.buffer)),[area,choose]=useState(f.type==="area"?b.days[f.day].area:"");
 useEffect(()=>{const el=ref.current!,overflow=document.body.style.overflow;document.body.style.overflow="hidden";el.showModal();return()=>{el.close();document.body.style.overflow=overflow}},[]);
 const heading=f.type==="event"?f.line?"编辑活动":"添加活动":f.type==="area"?when(f.day)+" · 所在区域":f.type==="expense"?f.category+" · 费用":"全家预算";
 return <dialog className="islandEditor" aria-labelledby="editHeading" ref={ref} onCancel={e=>{e.preventDefault();if(!busy)close()}}>
 <div className="edHead"><h2 id="editHeading">{heading}</h2><button disabled={busy} aria-label="关闭" onClick={close}><X/></button></div>
 <div className="edBody"><fieldset disabled={busy}>
 {f.type==="event"?<EventForm focus={f} submit={submit}/>:f.type==="expense"?<CostForm board={b} category={f.category} submit={submit}/>:
 f.type==="limits"?<Form save={()=>submit({action:"limits",limit:+limit,buffer:+buffer,before:{limit:b.money.limit,buffer:b.money.buffer}})}>
  <Amount title="总预算（人民币）" value={limit} set={total} required min={1}/>
  <Amount title="机动金目标（元）" value={buffer} set={reserve} required/>
  <small>机动金包含在结余里，不另扣。点击各费用行可单独编辑金额和支付状态。</small>
 </Form>:<Form save={()=>submit({action:"area",day:f.day,before:b.days[f.day].area,area})}>
  <label>所在区域<select value={area} onChange={a=>choose(a.target.value)}>{areas.map(k=><option key={k}>{k}</option>)}</select></label>
 </Form>}
 </fieldset></div>
 {(error||busy)&&<div className={"edAlert"+(error?" red":"")} role="alert">{error||"正在同步…"}</div>}
 </dialog>
}
