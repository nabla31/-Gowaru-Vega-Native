/* Native Vega bundle builder */
const esbuild=require("esbuild"),fs=require("fs"),path=require("path"),{minify}=require("terser");
const {createProviderHeader,extractManifestProviders}=require("./provider-build-metadata");
const root=__dirname,providersDir=path.join(root,"providers"),dist=path.join(root,"dist");
const manifest=extractManifestProviders(JSON.parse(fs.readFileSync(path.join(root,"manifest.json"),"utf8")));
const dirs=fs.readdirSync(providersDir,{withFileTypes:true}).filter(x=>x.isDirectory()).map(x=>x.name);
(async()=>{fs.rmSync(dist,{recursive:true,force:true});fs.mkdirSync(dist,{recursive:true});let count=0;
for(const name of dirs){const entry=manifest.find(x=>x.value===name);if(!entry)throw new Error('Missing manifest entry for '+name);const out=path.join(dist,name);fs.mkdirSync(out,{recursive:true});
for(const mod of ['catalog','posts','meta','stream','episodes','settings']){const src=path.join(providersDir,name,mod+'.ts');if(!fs.existsSync(src))continue;
const result=await esbuild.build({entryPoints:[src],bundle:true,platform:'node',format:'cjs',target:'es2015',write:false,keepNames:true,treeShaking:true});let code=result.outputFiles[0].text;
const mini=await minify(code,{compress:{passes:2},mangle:false,format:{comments:false}});code=createProviderHeader(entry)+(mini.code||code);fs.writeFileSync(path.join(out,mod+'.js'),code);count++;}}
console.log('Built '+count+' modules for '+dirs.length+' provider(s).');})().catch(e=>{console.error(e);process.exit(1);});
