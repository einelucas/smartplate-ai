import { getLocalDateString, toUtcDateOnly } from "@/lib/community/dates";
import { storyMilo } from "./story-milo";
import { buildMidnightWeekStory } from "./story-week-midnight";

export type StoryKind = "weight" | "week" | "achievement";
export type StoryTheme = "signature" | "performance" | "minimal";
export const STORY_THEMES = [
  { id: "signature", label: "Signature", color: "#F8F3E5", description: "Creme e verde" },
  { id: "performance", label: "Midnight", color: "#092E25", description: "Verde-floresta e lima" },
  { id: "minimal", label: "Celebration", color: "#087942", description: "Verde vibrante e card creme" },
] as const;
export type StoryPeriod = 7 | 15 | 30;
export interface WeightEntry { date: string; weight: number }
export interface WeeklyStory { start: string; end: string; activeDays: number; activeDates?: string[]; mealCount: number; waterMl: number; waterGoalDays: number }
export interface AchievementStory { title: string; description: string; unlockedAt: string | null; rarity?: string }
export interface StoryInput {
  kind: StoryKind; theme: StoryTheme; name?: string;
  showWeight: boolean; showGraph?: boolean; showGoal?: boolean; period: StoryPeriod; timezone?: string;
  logs: WeightEntry[]; startWeight?: number; currentWeight?: number; targetWeight?: number;
  week?: WeeklyStory; streak?: number; achievement?: AchievementStory;
}
const DAY = 86400000;
const fmt = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
export const number = (value: number) => fmt.format(value);
const validWeight = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v > 0;
const escape = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, c => (({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" } as Record<string, string>)[c] || c));
const shortDate = (d: string) => d.slice(8, 10) + "/" + d.slice(5, 7);
const limit = (s: string, n: number) => Array.from(s).length > n ? Array.from(s).slice(0, n - 1).join("") + "…" : s;
function wrap(s: string, max: number, lines: number) {
  const words = s.trim().split(/\s+/);
  const result: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? current + " " + word : word;
    if (next.length > max && current) { result.push(current); current = word; }
    else current = next;
  }
  if (current) result.push(current);
  return result.slice(0, lines).map((line, i) => limit(line + (i === lines - 1 && result.length > lines ? "…" : ""), max));
}
export function getStoryWeights(logs: WeightEntry[], period: StoryPeriod, timezone?: string, now = new Date()) {
  const today = getLocalDateString(now, timezone);
  const start = new Date(toUtcDateOnly(today).getTime() - (period - 1) * DAY).toISOString().slice(0, 10);
  const map = new Map<string, number>();
  logs.map(l => ({ ...l, timestamp: Date.parse(l.date) }))
    .filter(l => Number.isFinite(l.timestamp) && validWeight(l.weight))
    .sort((a,b) => a.timestamp-b.timestamp)
    .forEach(l => { const day = getLocalDateString(new Date(l.timestamp), timezone); if (day >= start && day <= today) map.set(day,l.weight); });
  return { start, end: today, points: Array.from(map, ([date,weight]) => ({ date,weight })) };
}
export function goalProgress(start?: number, current?: number, target?: number) {
  if (!validWeight(start) || !validWeight(current) || !validWeight(target) || start === target) return null;
  return Math.max(0, Math.min(100, Math.round((current-start)/(target-start)*100)));
}
export function buildStorySvg(input: StoryInput) {
  if (input.kind === "week" && input.theme === "performance" && input.week) {
    return buildMidnightWeekStory({ ...input, week: input.week });
  }
  const night = input.theme === "performance";
  const celebration = input.theme === "minimal";
  const ink = night ? "#F9F5E8" : "#06432C";
  const muted = night ? "#C2DCCB" : "#376650";
  const accent = night ? "#D0F64A" : "#087A3D";
  const panel = night ? "#14503A" : "#E6EBD1";
  const outline = night ? "#37634D" : "#BBD4AB";
  const t = (x:number,y:number,value:unknown,size=36,color=ink,weight=500,anchor="start",spacing=0) =>
    '<text x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="'+weight+'" fill="'+color+'" text-anchor="'+anchor+'" letter-spacing="'+spacing+'">'+escape(value)+'</text>';
  const rect = (x:number,y:number,w:number,h:number,r=32,fill=panel) => '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'"/>';
  const multi = (x:number,y:number,value:string,size:number,chars:number,lines:number,anchor="start",color=ink) =>
    wrap(value,chars,lines).map((line,i)=>t(x,y+i*(size+12),line,size,color,700,anchor)).join("");
  const label = (value:string) => t(104,398,value,29,accent,750,"start",2);
  const title = (value:string) => t(104,475,value,69,ink,800);
  const markColor=night||celebration?"#D0F64A":"#087A3D";
  const logo='<g transform="translate(88 236) scale(2.4)" fill="none" stroke="'+markColor+'" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4 2 8 0 5.5-4.8 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></g>';
  const bg=night?"#092E25":celebration?"#087942":"#F8F3E5";
  const decor=night?'<g fill="none" stroke="#426B45" stroke-width="2" opacity=".65"><circle cx="1150" cy="100" r="340"/><circle cx="1150" cy="100" r="440"/></g><path d="M0 1690Q300 1730 570 1920H0Z" fill="#124B37"/><path d="M1080 1660Q800 1780 640 1920H1080Z" fill="#12543A"/>':
    '<path d="M740 0Q830 230 1080 245V0Z" fill="'+(celebration?"#B8ED38":"#BBD393")+'"/><path d="M900 0Q920 140 1080 170V0Z" fill="'+(celebration?"#64B92C":"#82B16A")+'"/><path d="M0 1660Q310 1750 550 1920H0Z" fill="'+(celebration?"#B8ED38":"#A9C681")+'"/><path d="M1080 1700Q820 1770 680 1920H1080Z" fill="'+(celebration?"#45A43D":"#D4E2BA")+'"/>';
  const head='<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920"><defs><linearGradient id="brand"><stop stop-color="#087942"/><stop offset="1" stop-color="#B8ED38"/></linearGradient><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop stop-color="'+accent+'" stop-opacity=".28"/><stop offset="1" stop-color="'+accent+'" stop-opacity="0"/></linearGradient></defs><rect width="1080" height="1920" fill="'+bg+'"/>'+decor+(celebration?rect(48,330,984,1360,72,"#F8F3E5"):"")+'<g font-family="sans-serif">'+logo+t(154,281,"SmartPlateAI",43,night||celebration?"#F9F5E8":ink,800);
  let content="";
  if(input.kind==="weight"){
    const range=getStoryWeights(input.logs,input.period,input.timezone);
    const p=range.points,first=p[0]?.weight,last=p[p.length-1]?.weight;
    const delta=p.length>=2?last-first:null;
    const metric=delta===null?"—":(delta>0?"+":delta<0?"−":"")+number(Math.abs(delta))+" kg";
    content+=label("MINHA JORNADA • PESO")+title("Minha evolução");
    const metricWidth=celebration?872:620;
    const metricSize=Math.min(celebration?145:112,Math.floor(metricWidth/(Math.max(metric.length,4)*.62)));
    if(!night)content+=rect(100,515,metricWidth,174,60,celebration?"#087942":"#DCEBC0");
    content+=t(celebration?536:126,637,metric,metricSize,celebration?"#F8F3E5":accent,800,celebration?"middle":"start",-2);
    if(!celebration)content+=storyMilo("weight",735,480,250);
    content+=t(104,738,"Variação registrada no período",35,muted,600)+t(104,790,shortDate(range.start)+" — "+shortDate(range.end)+"  ·  "+input.period+" dias",33,ink,700);
    const graph=input.showGraph!==false;
    if(graph){
      if(p.length>=2){
        const min=Math.min(...p.map(v=>v.weight)),max=Math.max(...p.map(v=>v.weight)),span=Math.max(max-min,1);
        const x0=toUtcDateOnly(p[0].date).getTime(),x1=toUtcDateOnly(p[p.length-1].date).getTime();
        const coords=p.map(v=>({x:110+(toUtcDateOnly(v.date).getTime()-x0)/Math.max(x1-x0,DAY)*858,y:1110-(v.weight-min)/span*245}));
        const path=coords.map((q,i)=>(i===0?"M":"L")+q.x+" "+q.y).join(" ");
        for(const y of [865,947,1029,1110])content+='<path d="M104 '+y+'H976" stroke="'+outline+'" stroke-width="2" stroke-dasharray="7 12"/>';
        content+='<path d="'+path+' L'+coords[coords.length-1].x+' 1130 L'+coords[0].x+' 1130 Z" fill="url(#area)"/><path d="'+path+'" fill="none" stroke="'+accent+'" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>';
        for(const q of (p.length<=7?coords:[coords[0],coords[coords.length-1]]))content+='<circle cx="'+q.x+'" cy="'+q.y+'" r="9" fill="'+bgForPoint(night)+'" stroke="'+accent+'" stroke-width="5"/>';
        content+=t(104,1180,shortDate(p[0].date),30,muted)+t(976,1180,shortDate(p[p.length-1].date),30,muted,500,"end");
      }else content+=t(540,1000,p.length?"Mais registros para ver a evolução":"Sem registros neste período",34,muted,500,"middle");
    }
    const y=graph?1230:900;
    const progress=goalProgress(input.startWeight,input.currentWeight,input.targetWeight);
    const exact=input.showWeight&&validWeight(first)&&validWeight(last);
    const goal=input.showGoal!==false&&progress!==null;
    if(exact){
      content+=rect(104,y,872,128,28)+t(130,y+39,"INÍCIO DO PERÍODO",25,muted,700)+t(130,y+99,number(first)+" kg",51,ink,800)+t(950,y+39,"ÚLTIMA PESAGEM",25,muted,700,"end")+t(950,y+99,number(last)+" kg",51,ink,800,"end");
    }else{
      content+=rect(104,y,celebration?610:872,104,28,celebration?"#E0F5A1":panel);
      content+='<g transform="translate(131 '+(y+27)+') scale(2)" stroke="'+accent+'" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-13 5 3 3 5-5"/></g>';
      content+=t(197,y+67,p.length+(p.length===1?" dia com pesagem":" dias com pesagem"),39,ink,750);
    }
    if(goal&&progress!==null){
      const gy=y+195, right=celebration?700:976;
      content+=t(104,gy,"Progresso da meta",35,muted,650)+t(right,gy,progress+"%",54,accent,800,"end");
      content+=rect(104,gy+27,right-104,19,9,outline)+rect(104,gy+27,(right-104)*progress/100,19,9,accent);
      if(input.showWeight&&validWeight(input.targetWeight))content+=t(104,gy+87,"Meta: "+number(input.targetWeight)+" kg",29,muted);
    }
    if(celebration)content+=storyMilo("weight",742,1350,282);
  }else if(input.kind==="week"&&input.week){
    const w=input.week;
    content+=label("RESUMO SEMANAL")+title("Minha semana")+t(104,545,shortDate(w.start)+" — "+shortDate(w.end),35,muted,600);
    const tiles=[["DIAS ATIVOS",String(w.activeDays)+"/7","Dias válidos para o streak"],["REFEIÇÕES",String(w.mealCount),"Refeições concluídas"],["HIDRATAÇÃO",number(w.waterMl/1000)+" L","Água registrada"],["META DE ÁGUA",String(w.waterGoalDays)+"/7","Dias com meta atingida"]];
    tiles.forEach(([heading,value,desc],i)=>{const x=104+(i%2)*446,y=595+Math.floor(i/2)*275;content+=rect(x,y,426,252)+t(x+24,y+49,heading,26,muted,750)+t(x+24,y+143,value,value.length>6?57:76,accent,800)+t(x+24,y+204,desc,24,muted);});
    if(input.streak!==undefined)content+=rect(104,1160,872,164)+t(130,1215,"SEQUÊNCIA ATUAL",28,muted,750)+t(130,1292,number(input.streak)+" dias",64,accent,800);
    content+=storyMilo("week",656,1330,345);
    if(input.showWeight&&validWeight(input.currentWeight))content+=t(104,1435,"Peso atual",35,muted)+t(104,1500,number(input.currentWeight)+" kg",50,ink,800);
    else content+=multi(104,1460,"Uma escolha de cada vez.",40,22,2);
  }else if(input.kind==="achievement"&&input.achievement){
    const a=input.achievement;
    content+=label("CONQUISTA")+title("Desbloqueada!");
    content+='<circle cx="540" cy="875" r="298" fill="'+accent+'" opacity=".08"/><circle cx="540" cy="875" r="265" fill="none" stroke="'+accent+'" stroke-width="3" stroke-dasharray="5 20" opacity=".4"/>';
    content+=storyMilo("achievement",282,580,516);
    content+=multi(540,1240,a.title,66,24,2,"middle")+multi(540,1440,a.description,37,42,3,"middle",muted);
    if(a.unlockedAt){const date=new Date(a.unlockedAt);if(Number.isFinite(date.getTime()))content+=t(540,1600,"Desbloqueada em "+shortDate(getLocalDateString(date,input.timezone)),31,accent,700,"middle");}
  }
  return head+content+(input.name?t(104,1650,limit(input.name,32),28,muted,600):"")+'</g></svg>';
}
function bgForPoint(night:boolean){return night?"#092E25":"#F8F3E5";}

// SVG images loaded through a Blob URL do not reliably inherit document fonts.
// Rasterize the artwork first, then paint text with the loaded self-hosted font.
export async function storyPng(svg: string, fontFamily: string): Promise<Blob> {
  const doc=new DOMParser().parseFromString(svg,"image/svg+xml");
  if(doc.querySelector("parsererror")) throw new Error("Story SVG inválido.");
  const textNodes=Array.from(doc.querySelectorAll("text"));
  const texts=textNodes.map(node=>({
    value:node.textContent??"",
    x:Number(node.getAttribute("x")),y:Number(node.getAttribute("y")),
    size:Number(node.getAttribute("font-size")??36),
    weight:Number(node.getAttribute("font-weight")??500),
    spacing:Number(node.getAttribute("letter-spacing")??0),
    fill:node.getAttribute("fill")??"#15253A",
    anchor:node.getAttribute("text-anchor")??"start",
  }));
  // Load the actual global font face for each weight before export, not a fallback.
  const family=fontFamily.split(",")[0].trim();
  const font=(size:number,weight:number)=>weight+" "+size+"px "+family;
  await Promise.all(Array.from(new Set(texts.map(t=>t.weight))).map(async weight=>{
    const faces=await document.fonts.load(font(36,weight),"SmartPlateAI áéíóúçã −0123456789");
    if(!faces.length||faces.some(face=>face.status!=="loaded")) throw new Error("Não foi possível carregar a fonte global.");
  }));
  textNodes.forEach(node=>node.remove());
  const artwork=new XMLSerializer().serializeToString(doc.documentElement);
  const source=URL.createObjectURL(new Blob([artwork],{type:"image/svg+xml;charset=utf-8"}));
  try{
    const image=new Image();
    await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(new Error("Não foi possível renderizar a imagem."));image.src=source;});
    const canvas=document.createElement("canvas");canvas.width=1080;canvas.height=1920;
    const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Canvas indisponível.");
    ctx.drawImage(image,0,0);
    ctx.textBaseline="alphabetic";
    for(const t of texts){
      ctx.font=font(t.size,t.weight);
      ctx.fillStyle=t.fill;
      ctx.textAlign=t.anchor==="end"?"right":t.anchor==="middle"?"center":"left";
      // Keep the native shaping/kerning on all browsers; spacing is supported
      // on recent Canvas implementations, older ones still render the global font.
      if("letterSpacing" in ctx) (ctx as CanvasRenderingContext2D & {letterSpacing:string}).letterSpacing=t.spacing+"px";
      ctx.fillText(t.value,t.x,t.y);
    }
    return await new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("Não foi possível gerar o PNG.")),"image/png"));
  }finally{URL.revokeObjectURL(source);}
}
