'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {exportModels}=require('../scripts/export-hadal-static-models.cjs');
test('static model handoff exports exactly thirteen reproducible GLB 2.0 assets',()=>{
 const p=fs.mkdtempSync(path.join(os.tmpdir(),'hadal-model-test-'));
 try{
  const first=exportModels(path.join(p,'a')),second=exportModels(path.join(p,'b'));
  a.equal(first.length,13);a.deepEqual(first,second);a.equal(new Set(first.map(x=>x.id)).size,13);
  for(const m of first){
   const b=fs.readFileSync(path.join(p,'a',m.file));
   a.equal(b.readUInt32LE(0),0x46546c67);a.equal(b.readUInt32LE(4),2);a.equal(b.readUInt32LE(8),b.length);
   const n=b.readUInt32LE(12);a.equal(n%4,0);a.equal(b.readUInt32LE(16),0x4e4f534a);
   const j=JSON.parse(b.subarray(20,20+n).toString());const off=20+n;
   a.equal(b.readUInt32LE(off+4),0x004e4942);a.equal(b.readUInt32LE(off),b.length-off-8);
   a.equal(j.buffers[0].byteLength,b.length-off-8);a.ok(!j.animations&&!j.skins);
   a.ok(m.triangles>0&&m.triangles<10000);a.equal(j.meshes.length,m.primitives);
   for(const v of j.bufferViews){a.equal(v.byteOffset%4,0);a.ok(v.byteOffset+v.byteLength<=j.buffers[0].byteLength);}
   for(const node of j.nodes){a.equal(node.matrix.length,16);a.ok(node.matrix.every(Number.isFinite));}
   let triangles=0;
   for(const mesh of j.meshes)for(const primitive of mesh.primitives){
    const acc=j.accessors[primitive.attributes.POSITION];
    a.equal(acc.type,'VEC3');a.ok(acc.count>0&&acc.min.every(Number.isFinite)&&acc.max.every(Number.isFinite));
    triangles+=(primitive.indices===undefined?acc.count:j.accessors[primitive.indices].count)/3;
   }
   a.equal(triangles,m.triangles);
  }
 }finally{fs.rmSync(p,{recursive:true,force:true});}
});
