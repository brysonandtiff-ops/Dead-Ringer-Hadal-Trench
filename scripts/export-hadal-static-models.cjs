'use strict';
// Blender handoff of existing static Three.js geometry. No rig or animation export.
// Uses the bundled r128 constructors; original game assets are not changed.
// Procedural texture images are not embedded. The source material scalars are preserved.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const T=require('../vendor/three-r128.min.js'),R=require('../js/dead-ringer-royale-rules.js');
global.THREE=T;
require('../js/dead-ringer-environment-quality.js');
require('../js/dead-ringer-basin-world.js');require('../js/dead-ringer-royale-art.js');
const nop=()=>{},grad=()=>({addColorStop:nop});
function glb(model){
 model.updateMatrixWorld(true);
 const doc={asset:{version:'2.0',generator:'Dead Ringer static source handoff (Three.js r128)'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],accessors:[],bufferViews:[],buffers:[{byteLength:0}]};
 const buffers=[];let bytes=0,triangles=0;const materialIds=new Map(),geometryIds=new Map();
 const add=(array,target,type,count,componentType,min,max)=>{
  const data=Buffer.from(array.buffer,array.byteOffset,array.byteLength),padding=(4-data.length%4)%4;
  const view=doc.bufferViews.length;doc.bufferViews.push({buffer:0,byteOffset:bytes,byteLength:data.length,target});
  buffers.push(data);if(padding)buffers.push(Buffer.alloc(padding));bytes+=data.length+padding;
  const acc=doc.accessors.length,item={bufferView:view,componentType,count,type};if(min)item.min=min;if(max)item.max=max;doc.accessors.push(item);return acc;
 };
 const material=m=>{
  if(materialIds.has(m))return materialIds.get(m);
  const color=m.color||new T.Color(0xffffff),em=m.emissive||new T.Color(0);
  const index=doc.materials.length;
  const v={name:'Material '+index,pbrMetallicRoughness:{baseColorFactor:[color.r,color.g,color.b,m.opacity??1],metallicFactor:m.metalness??0,roughnessFactor:m.roughness??.7},
   emissiveFactor:[em.r,em.g,em.b].map(v=>Math.max(0,Math.min(1,v*(m.emissiveIntensity??1)))),doubleSided:m.side===T.DoubleSide};
  if(m.transparent)v.alphaMode='BLEND';
  doc.materials.push(v);materialIds.set(m,index);return index;
 };
 model.traverseVisible(o=>{
  if(!o.isMesh||o.isInstancedMesh||Array.isArray(o.material))return;
  const g=o.geometry,pos=g.getAttribute('position');if(!pos||!pos.count)return;
  let cached=geometryIds.get(g);
  if(!cached){
    const p=Float32Array.from(pos.array),min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
    for(let i=0;i<p.length;i++) {const k=i%3;if(!Number.isFinite(p[i]))throw Error('Nonfinite geometry');min[k]=Math.min(min[k],p[i]);max[k]=Math.max(max[k],p[i]);}
    const attributes={POSITION:add(p,34962,'VEC3',pos.count,5126,min,max)};
    const normal=g.getAttribute('normal'),uv=g.getAttribute('uv');
    if(normal)attributes.NORMAL=add(Float32Array.from(normal.array),34962,'VEC3',normal.count,5126);
    if(uv)attributes.TEXCOORD_0=add(Float32Array.from(uv.array),34962,'VEC2',uv.count,5126);
    let indices=null,count=pos.count;
    if(g.index){const a=Uint32Array.from(g.index.array);indices=add(a,34963,'SCALAR',a.length,5125);count=a.length;}
    if(count%3!==0)throw Error('Nontriangular geometry');
    cached={attributes,indices,count};geometryIds.set(g,cached);
  }
  const primitive={attributes:cached.attributes,material:material(o.material),mode:4};
  if(cached.indices!==null)primitive.indices=cached.indices;
  const mesh=doc.meshes.length;doc.meshes.push({name:o.name||'Mesh '+mesh,primitives:[primitive]});
  const node=doc.nodes.length;
  doc.nodes.push({name:o.name||'Part '+node,mesh,matrix:o.matrixWorld.toArray()});doc.scenes[0].nodes.push(node);triangles+=cached.count/3;
 });
 if(!triangles)throw Error('Empty model');
 doc.buffers[0].byteLength=bytes;
 let json=Buffer.from(JSON.stringify(doc)),pad=(4-json.length%4)%4;if(pad)json=Buffer.concat([json,Buffer.alloc(pad,32)]);
 const bin=Buffer.concat(buffers),header=Buffer.alloc(12),jh=Buffer.alloc(8),bh=Buffer.alloc(8);
 header.writeUInt32LE(0x46546c67,0);header.writeUInt32LE(2,4);header.writeUInt32LE(12+8+json.length+8+bin.length,8);
 jh.writeUInt32LE(json.length,0);jh.writeUInt32LE(0x4e4f534a,4);bh.writeUInt32LE(bin.length,0);bh.writeUInt32LE(0x004e4942,4);
 return {bytes:Buffer.concat([header,jh,json,bh,bin]),triangles,primitives:doc.meshes.length,materials:doc.materials.length};
}
function exportModels(output){
 const old=global.document;
 global.document={createElement(){return {width:0,height:0,getContext(){return {fillRect:nop,beginPath:nop,moveTo:nop,lineTo:nop,stroke:nop,fill:nop,arc:nop,closePath:nop,save:nop,restore:nop,translate:nop,rotate:nop,fillText:nop,strokeText:nop,measureText(){return {width:30}},createLinearGradient:grad,createRadialGradient:grad}}}}};
 const scene=new T.Scene(),world=DeadRingerBasinWorld.build(T,scene,{tier:'FOLD_SAFE',rules:R}),art=DeadRingerRoyaleArt.create(T);
 try{
  fs.mkdirSync(output,{recursive:true});
  const list=[];
  for(let i=0;i<6;i++)list.push(['prop-'+i+'-'+R.props[i].kind,R.props[i].name,world.prop(i)]);
  for(let i=0;i<3;i++)list.push(['weapon-'+i,R.guns[i].name,art.weapon(i)]);
  const landmarks=world.group.children.filter(o=>o.name.includes('non-playable skyline'));
  landmarks.forEach((m,i)=>{m.position.set(0,0,0);m.rotation.set(0,0,0);list.push(['landmark-'+i,m.name,m]);});
  const manifest=[];
  for(const [id,name,model] of list){
   const file=id+'.glb',r=glb(model);fs.writeFileSync(path.join(output,file),r.bytes);
   manifest.push({id,name,file,triangles:r.triangles,primitives:r.primitives,materials:r.materials,sha256:crypto.createHash('sha256').update(r.bytes).digest('hex')});
  }
  return manifest;
 }finally{world.dispose();art.dispose();if(old===undefined)delete global.document;else global.document=old;}
}
module.exports={glb,exportModels};
if(require.main===module){
 if(!process.argv[2])throw Error('Usage: node scripts/export-hadal-static-models.cjs OUTPUT_DIRECTORY');
 const out=path.resolve(process.argv[2]),manifest=exportModels(out);
 fs.writeFileSync(path.join(out,'model-manifest.json'),JSON.stringify({source:'Existing static game constructors',textureImagesEmbedded:false,rigsExported:false,models:manifest},null,2)+'\n');
 console.log('Exported '+manifest.length+' existing static models.');
}
