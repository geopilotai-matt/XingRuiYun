// GitHub snapshot upload is text-only; binary icons are stored as base64 in assets-base64/
const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'assets-base64/manifest.json'),'utf8'));
for(const {path:p,file} of manifest){
 const dest=path.join(root,p); fs.mkdirSync(path.dirname(dest),{recursive:true});
 fs.writeFileSync(dest,Buffer.from(fs.readFileSync(path.join(root,'assets-base64',file),'utf8').replace(/\s/g,''),'base64'));
 console.log('restored',p);
}
