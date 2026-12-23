import { EpisodeLink, Post, ProviderContext } from "../types";
const SITE_CANDIDATES = ["https://coflix.gold", "https://coflix.wiki"];
const CACHE_KEY = "coflixBaseUrl";
const REQUEST_TIMEOUT = 12000;
export const coflixHeaders = (baseUrl: string, context: ProviderContext) => ({
  ...context.commonHeaders,
  "User-Agent": context.commonHeaders?.["User-Agent"] || context.commonHeaders?.["user-agent"] || "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml,application/json, text/javascript, */*; q=0.01",
  "Accept-Language": "fr-FR,fr;q=0.9,en-US;q=0.8,en;q=0.7", Referer: baseUrl + "/",
});
export const coflixAjaxHeaders = (baseUrl: string, context: ProviderContext) => ({ ...coflixHeaders(baseUrl, context), Accept: "application/json, text/javascript, */*; q=0.01", "X-Requested-With": "XMLHttpRequest" });
function readJson(value: any): any { if (typeof value !== "string") return value; try { return JSON.parse(value); } catch { return null; } }
export async function resolveCoflixBase(ctx: ProviderContext, signal?: AbortSignal): Promise<string> {
 const cached = await ctx.kvStore.get<string>(CACHE_KEY).catch(() => undefined);
 const candidates = [...(cached && SITE_CANDIDATES.includes(cached) ? [cached] : []), ...SITE_CANDIDATES.filter(x => x !== cached)];
 for (const baseUrl of candidates) { if (signal?.aborted) throw new Error("Coflix request aborted"); try {
  const r = await ctx.axios.get(baseUrl + "/ajax/search/suggest?keyword=test", { signal, timeout: 8000, headers: coflixAjaxHeaders(baseUrl, ctx) });
  const data = readJson(r.data); if (r.status >= 200 && r.status < 300 && typeof data?.html === "string") { await ctx.kvStore.set(CACHE_KEY, baseUrl).catch(() => undefined); return baseUrl; }
 } catch {} }
 throw new Error("Aucun domaine Coflix connu ne répond à l'API AJAX.");
}
export async function coflixGetJson(path: string, ctx: ProviderContext, signal?: AbortSignal): Promise<any> {
 const baseUrl = await resolveCoflixBase(ctx, signal); const r = await ctx.axios.get(baseUrl + path, { signal, timeout: REQUEST_TIMEOUT, headers: coflixAjaxHeaders(baseUrl, ctx) }); return { baseUrl, data: readJson(r.data) };
}
export async function coflixGetHtml(path: string, ctx: ProviderContext, signal?: AbortSignal): Promise<{baseUrl:string;html:string}> {
 const baseUrl = await resolveCoflixBase(ctx, signal); const r = await ctx.axios.get(baseUrl + path, { signal, timeout: REQUEST_TIMEOUT, headers: coflixHeaders(baseUrl, ctx) }); return { baseUrl, html: String(r.data || "") };
}
export function coflixSlugFromLink(link: string): string { const m=String(link||"").match(/\/film\/([^/?#]+)/i); return m?.[1] || String(link||"").replace(/^\/+|\/+$/g,"").replace(/^film\//i,""); }
export function coflixLanguage(slug:string):"fr"|"ja" { return /-vostfr$/i.test(slug) ? "ja" : "fr"; }
export function coflixEpisodeRows(html:string):Array<{number:number;id:string}> {
 const rows:Array<{number:number;id:string}>=[]; const p=/data-num=["'](\d+)["'][^>]*data-id=["'](\d+)["']|data-id=["'](\d+)["'][^>]*data-num=["'](\d+)["']/g; let m:RegExpExecArray|null;
 while((m=p.exec(html))!==null){const number=Number(m[1]||m[4]),id=String(m[2]||m[3]||"");if(number>0&&/^\d+$/.test(id)&&!rows.some(x=>x.number===number))rows.push({number,id});}
 return rows.sort((a,b)=>a.number-b.number);
}
export async function coflixGetMovieRecord(slug:string,ctx:ProviderContext,signal?:AbortSignal):Promise<{baseUrl:string;html:string;movieId:string;firstEpisodeId:string}> {
 const {baseUrl,html}=await coflixGetHtml("/film/"+encodeURIComponent(slug)+"/",ctx,signal);
 const id=html.match(/id=["']watch-page["'][\s\S]{0,250}?data-id=["'](\d+)/i)||html.match(/data-id=["'](\d+)/i);
 const ep=html.match(/data-ep-name=["'](\d+)/i)||html.match(/episode_play\s*=\s*\{\s*id\s*:\s*["'](\d+)/i)||html.match(/\/ep-(\d+)/i);
 return {baseUrl,html,movieId:id?.[1]||"",firstEpisodeId:ep?.[1]||""};
}
export function coflixParsePosts(html:string,baseUrl:string,ctx:ProviderContext):Post[] {
 const $=ctx.cheerio.load(html),posts:Post[]=[],seen=new Set<string>();
 $("a[href*='/film/']").each((_i:number,el:any)=>{const a=$(el),href=String(a.attr("href")||""),slug=coflixSlugFromLink(href);if(!slug||seen.has(slug))return;
 const img=a.find("img").first();let image=String(img.attr("data-src")||img.attr("data-lazy-src")||img.attr("src")||"").trim();if(image.startsWith("//"))image="https:"+image;else if(image.startsWith("/"))image=baseUrl+image;
 const title=String(a.attr("title")||img.attr("alt")||a.text()||slug.replace(/-/g," ")).trim();seen.add(slug);posts.push({title:title||slug.replace(/-/g," "),link:baseUrl+"/film/"+slug+"/",image,type:/saison-\d+/i.test(slug)?"series":"movie"});
 });return posts;
}
export async function coflixGetEpisodes(slug:string,ctx:ProviderContext,signal?:AbortSignal):Promise<EpisodeLink[]> {
 const rec=await coflixGetMovieRecord(slug,ctx,signal);if(!rec.movieId)return[];
 const {data}=await coflixGetJson("/ajax/episode/list-episode?movieId="+encodeURIComponent(rec.movieId),ctx,signal);
 const rows=coflixEpisodeRows(typeof data?.html==="string"?data.html:""),language=coflixLanguage(slug),sm=slug.match(/saison-(\d+)/i),seasonNumber=sm?Number(sm[1]):undefined;
 if(rows.length)return rows.map(row=>({...seasonNumber?{seasonNumber}:{},episodeNumber:row.number,title:"Épisode "+row.number,link:row.id+"|"+language}));
 return rec.firstEpisodeId?[{...seasonNumber?{seasonNumber}:{},episodeNumber:1,title:"Épisode 1",link:rec.firstEpisodeId+"|"+language}]:[];
}
