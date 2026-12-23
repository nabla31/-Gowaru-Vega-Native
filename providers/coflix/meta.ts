import { Info, Link, ProviderContext } from "../types";
import { coflixGetMovieRecord, coflixSlugFromLink } from "./common";
function meta($:any,p:string):string{return String($('meta[property="'+p+'"]').attr("content")||$('meta[name="'+p+'"]').attr("content")||"").trim();}
function decode(s:string):string{return String(s||"").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#039;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/\s+/g," ").trim();}
export const getMeta=async function({link,providerContext}:{link:string;providerContext:ProviderContext}):Promise<Info>{
 const slug=coflixSlugFromLink(link);
 try{const rec=await coflixGetMovieRecord(slug,providerContext),$=providerContext.cheerio.load(rec.html);
 const title=decode(meta($,"og:title")||$("h1").first().text()||$("title").first().text()||slug.replace(/-/g," "));
 const image=meta($,"og:image")||String($("meta[name='twitter:image']").attr("content")||"");
 const synopsis=decode(meta($,"og:description")||$("meta[name='description']").attr("content")||$(".description,.film-description,.detail-description").first().text());
 const series=/saison-\d+/i.test(slug),sm=slug.match(/saison-(\d+)/i),season=sm?Number(sm[1]):undefined;
 const linkList:Link[]=series?[{...(season?{seasonNumber:season}:{}),title:season?"Saison "+season:title,episodesLink:"coflix-season:"+slug}]:[{title:"Film",directLinks:rec.firstEpisodeId?[{title:"Lecture",link:rec.firstEpisodeId+"|fr",type:"movie"}]:[]}];
 return {title,image,poster:image||undefined,synopsis,imdbId:"",type:series?"series":"movie",linkList,webUrl:rec.baseUrl+"/film/"+slug+"/"};
 }catch(error){console.warn("[Coflix] metadata failed:",error);return{title:slug.replace(/-/g," "),image:"",synopsis:"",imdbId:"",type:/saison-\d+/i.test(slug)?"series":"movie",linkList:[]};}
};
