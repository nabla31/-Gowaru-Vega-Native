import { ProviderContext, Stream } from "../types";
import { coflixAjaxHeaders, resolveCoflixBase } from "./common";
const SKIP_HOSTS=["livavid.","kakaflix."];
export const getStream=async function({link,signal,providerContext,isDownload=false}:{link:string;type?:string;signal?:AbortSignal;providerContext:ProviderContext;isDownload?:boolean}):Promise<Stream[]>{
 const [episodeId,language="fr"]=String(link||"").split("|");if(!/^\d+$/.test(episodeId))return[];
 try{const base=await resolveCoflixBase(providerContext,signal);
 const r=await providerContext.axios.post(base+"/ajax/episode/player?episode_id="+encodeURIComponent(episodeId),"episode_id="+encodeURIComponent(episodeId),{signal,timeout:12000,headers:{...coflixAjaxHeaders(base,providerContext),"Content-Type":"application/x-www-form-urlencoded"}});
 const servers=r.data?.message;if(!Array.isArray(servers))return[];const streams:Stream[]=[],seen=new Set<string>();
 for(const server of servers){let url=server?.server_link;if(url&&typeof url==="object")url=url.url;if(typeof url!=="string")continue;url=url.trim();const low=url.toLowerCase();
 if(SKIP_HOSTS.some(h=>low.includes(h))||!/^https?:\/\//i.test(url)||!/\.(m3u8|mp4)(?:$|[?#])/i.test(url)||seen.has(url))continue;
 seen.add(url);streams.push({server:String(server?.version||"Coflix")+(language==="ja"?" · VOSTFR":" · VF"),link:url,type:/\.m3u8(?:$|[?#])/i.test(url)?"m3u8":"mp4",quality:"HD",headers:{Referer:base+"/",...providerContext.commonHeaders}});
 }return streams;
 }catch(e){if(signal?.aborted)throw e;console.warn("[Coflix] stream failed:",e);return[];}
};
