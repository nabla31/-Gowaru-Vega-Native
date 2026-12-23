function createProviderHeader(e){if(!e||typeof e.value!=='string'||typeof e.version!=='string'||!/^[A-Za-z0-9_.-]+$/.test(e.value)||!/^[A-Za-z0-9_.+-]+$/.test(e.version))throw new Error('Invalid manifest provider');return '// @vega-provider '+e.value+'\n// @vega-version '+e.version+'\n';}
function extractManifestProviders(p){const a=Array.isArray(p)?p:p&&Array.isArray(p.providers)?p.providers:[];return a.filter(e=>e&&!(e.type==='source'&&!e.value));}
module.exports={createProviderHeader,extractManifestProviders};
