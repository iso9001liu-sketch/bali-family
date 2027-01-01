import {GET as quote} from './app/api/rate/route.ts';
import {board} from './lib/board.ts';
// Mount the same API at /api/board with a server-only D1 binding.
export default {
 fetch(request:Request,env:{DB:D1Database;BALI_BOARD_ADMIN?:string}){
  if(request.method==="GET"&&new URL(request.url).pathname==="/api/rate")return quote();
  if(new URL(request.url).pathname!=="/api/board")return new Response("Not found",{status:404});
  return board(request,env.DB,env.BALI_BOARD_ADMIN);
 }
};
