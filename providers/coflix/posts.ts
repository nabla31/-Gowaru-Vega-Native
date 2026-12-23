import { Post, ProviderContext } from "../types";
import { coflixGetHtml, coflixGetJson, coflixParsePosts } from "./common";
export const getPosts=async function({filter,page=1,signal,providerContext}:{filter:string;page:number;providerValue:string;signal:AbortSignal;providerContext:ProviderContext}):Promise<Post[]>{
 if(page>1)return[];try{if(String(filter||"")==="home"){const {baseUrl,html}=await coflixGetHtml("/",providerContext,signal);return coflixParsePosts(html,baseUrl,providerContext);}
 const q=String(filter||"").replace(/^search:/,"").trim();if(!q)return[];const {data,baseUrl}=await coflixGetJson("/ajax/search/suggest?keyword="+encodeURIComponent(q),providerContext,signal);return coflixParsePosts(String(data?.html||""),baseUrl,providerContext);
 }catch(e){if(signal?.aborted)throw e;console.warn("[Coflix] getPosts failed:",e);return[];}
};
export const getSearchPosts=async function({searchQuery,page=1,signal,providerContext}:{searchQuery:string;page:number;providerValue:string;signal:AbortSignal;providerContext:ProviderContext}):Promise<Post[]>{
 const q=String(searchQuery||"").trim();if(!q||page>1)return[];try{const {data,baseUrl}=await coflixGetJson("/ajax/search/suggest?keyword="+encodeURIComponent(q),providerContext,signal);return coflixParsePosts(String(data?.html||""),baseUrl,providerContext);}catch(e){if(signal?.aborted)throw e;console.warn("[Coflix] search failed:",e);return[];}
};
