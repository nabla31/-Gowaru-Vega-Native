/* Vega provider API types, aligned with Zenda-Cross/vega-providers. */
import { AxiosStatic } from "axios";
import * as cheerio from "cheerio";
export interface Post {title:string;link:string;image:string;type?:"movie"|"series";[key:string]:any}
export interface EpisodeLink {seasonNumber?:number;episodeNumber?:number;title:string;link:string;description?:string;image?:string}
export interface Stream {server:string;link:string;type:string;quality?:string;headers?:Record<string,string>}
export interface Link {seasonNumber?:number;title:string;quality?:string;episodesLink?:string;directLinks?:{seasonNumber?:number;episodeNumber?:number;title:string;link:string;type?:"movie"|"series"}[]}
export interface Info {title:string;image:string;poster?:string;synopsis:string;imdbId:string;type:string;linkList:Link[];webUrl?:string}
export interface ProviderKvStore {get:<T=unknown>(key:string)=>Promise<T|undefined>;set:(key:string,value:unknown)=>Promise<void>;delete:(key:string)=>Promise<boolean>;keys:()=>Promise<string[]>;clear:()=>Promise<void>}
export type ProviderContext={axios:AxiosStatic;commonHeaders:Record<string,string>;cheerio:typeof cheerio;kvStore:ProviderKvStore;openWebView?:(url:string)=>Promise<any>;getCookies?:(url:string)=>Promise<Record<string,string>>};
