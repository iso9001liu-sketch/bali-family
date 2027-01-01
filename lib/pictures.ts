export const periods=["上午","中午","下午","晚上"];
export const pictures=["航班","用车","泳池","餐饮","田园","海景","人文","咖啡","住宿","集市","火山","梯田","购物","越野","节庆","日落","按摩","瀑布"];
export const stage=(time:string)=>!/^\d\d:\d\d$/.test(time)?0:time<"11:30"?0:time<"14:00"?1:time<"18:00"?2:3;
const groups:[number,RegExp][]=[
 [9,/la\s*brisa|集市|早市|夜市|市集|菜市|market/i],[10,/火山|巴杜尔|阿贡山|京打马尼|batur|volcano|kintamani/i],[11,/梯田|rice terrace|德格拉朗|tegalalang/i],[12,/购物|商场|小店|买包|逛街|伴手礼|买东西|fuguku|mall|shopping|shop|精品店/i],[13,/沙滩车|atv|越野|四轮|quad bike/i],[14,/节庆|节日|游行|祭祀|巡游|庆典|库宁安|表演|festival|舞蹈/i],[15,/晚霞|日落|夕阳|落日|黄昏|sunset/i],[16,/按摩|精油|spa|水疗|足疗|马杀鸡/i],[17,/瀑布|waterfall/i],
 [7,/咖啡|下午茶|早午餐|甜品|cafe|coffee|brunch|冰淇淋/i],[3,/餐|菜|吃|饭|烧烤|海鲜|披萨|火锅|午膳|food|pizza|dinner|lunch|breakfast/i],[2,/泳|泡水|玩水|水上乐园|pool/i],[5,/沙滩|海|冲浪|浪花|beach|surf|ocean/i],[6,/寺|庙|博物|美术|皇宫|王宫|手作|蜡染|temple|museum|palace/i],[1,/包车|接机|送机|打车|摩托|骑行|用车|专车|租车|taxi|transfer/i],[0,/机场|航班|飞|转机|airplane|airport/i],[8,/住|休息|别墅|退房|酒店|午睡|民宿|hotel|villa/i],[4,/稻田|公园|徒步|丛林|森林|散步|田野|自然|花园|猴|山|公路|garden/i]
];
export function picture(name:string,kind="活动",fallback=4){
 for(const [n,rx] of groups)if(rx.test(name.normalize("NFKC")))return n;
 return kind==="交通"?1:kind==="餐饮"?3:kind==="休息"?8:fallback;
}
