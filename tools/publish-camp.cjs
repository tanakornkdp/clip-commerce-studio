// Publish copies only. Never write into YungPhoto or replace a previously published prop.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../../Gen Clip AI');
const dest=path.join(root,'SharedAssetLibrary/public');
for(const [name,id] of [['01 Trekking pole','pole'],['02 Water bottle','bottle'],['04 Camp torch','torch']]){
 const src=path.join(root,'YungPhoto/CampingV26',name+'.glb');
 const file=path.join(dest,'camp-v26-'+id+'.glb');
 if(!fs.existsSync(file))fs.copyFileSync(src,file,fs.constants.COPYFILE_EXCL);
 if(!fs.readFileSync(src).equals(fs.readFileSync(file)))throw Error('Changed asset: publish a new version for '+name);
 console.log('Verified',file);
}
