import {latest,freshFor,type Quote} from "../../../lib/rate";
export const dynamic="force-dynamic";
let last:Quote|undefined;
export async function GET(){
 const headers={"Access-Control-Allow-Origin":"https://iso9001liu-sketch.github.io","Cache-Control":"no-store"};
 if(!last||Date.now()-last.fetched>=freshFor){
   const quote=await latest();
   if(quote)last=quote;
   else if(!last||Date.now()-last.fetched>24*3600000)return Response.json({error:"汇率暂不可用"},{status:503,headers});
   else return Response.json({...last,stale:true},{headers});
 }
 return Response.json(last,{headers:{...headers,"Cache-Control":"public, max-age=15"}});
}
