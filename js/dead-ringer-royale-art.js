/* Royale-only equipment & rig dressing. Original hunter pivots and combat rules are unchanged.
 * Shared resources; visual weapon silhouettes do not change collision or ray origin. */
(function(root){
  'use strict';
  function create(T){
    const geos=new Set(),mats=new Set();
    const g=x=>(geos.add(x),x),m=x=>(mats.add(x),x);
    const rgb=x=>new T.Color(x).convertSRGBToLinear();
    const material=(color,roughness,metalness,emissive=0)=>m(new T.MeshStandardMaterial({color:rgb(color),roughness,metalness,emissive:rgb(emissive),emissiveIntensity:emissive?.72:0}));
    const obsidian=material(0x172730,.5,.58),steel=material(0x526970,.32,.76),ivory=material(0xd3ceba,.53,.36),copper=material(0xa9784b,.37,.72),rubber=material(0x0d161f,.85,.08);
    const cyan=material(0x38b3c2,.25,.4,0x27aebf),amber=material(0xcda366,.34,.5,0xb17634),teal=material(0x286e72,.46,.48);
    const box=g(new T.BoxGeometry(1,1,1)),round=g(new T.CylinderGeometry(1,1,1,10)),orb=g(new T.SphereGeometry(1,10,6)),bevel=g(new T.CylinderGeometry(.78,1,1,8));
    function mesh(p,geo,mat,x,y,z,sx,sy,sz){
      const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(sx,sy,sz);p.add(o);return o;
    }
    const b=(p,mat,x,y,z,w,h,d)=>mesh(p,box,mat,x,y,z,w,h,d);
    function tube(p,mat,x,y,z,r,l){const o=mesh(p,round,mat,x,y,z,r,l,r);o.rotation.x=Math.PI/2;return o;}
    function connector(p,mat,a,b,r){
      const A=new T.Vector3(...a),B=new T.Vector3(...b),v=B.clone().sub(A),c=A.clone().add(B).multiplyScalar(.5);
      const o=mesh(p,round,mat,c.x,c.y,c.z,r,v.length(),r);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o;
    }
    function weapon(id){
      const w=new T.Group();w.name=['KESTREL-H9','CAVITATION SMG','RAIL-SPEARGUN'][id]||'KESTREL-H9';
      // Fictional pressure tools: silhouette and emissive channel differ, grip anchor stays shared.
      if(id===1){
        b(w,obsidian,0,0,-.12,.25,.22,.49);
        b(w,ivory,0,.12,-.12,.22,.08,.38);
        tube(w,steel,0,0,-.47,.115,.23);tube(w,copper,0,0,-.56,.12,.06);
        for(const x of [-.125,.125]){b(w,teal,x,.018,-.09,.045,.12,.27);b(w,cyan,x,.035,-.1,.05,.028,.15);}
        b(w,obsidian,0,-.19,.02,.19,.20,.24);
        b(w,ivory,0,-.29,.02,.18,.035,.21);
        b(w,rubber,0,-.12,.15,.09,.19,.09);
        b(w,copper,0,.14,-.22,.11,.05,.10);
        w.userData.muzzleZ=-.61;
      }else if(id===2){
        b(w,obsidian,0,0,-.13,.22,.19,.48);
        b(w,ivory,0,.13,-.12,.21,.065,.40);
        for(const x of [-.105,.105]){
          b(w,steel,x,0,-.51,.062,.12,.68);
          b(w,cyan,x,.038,-.51,.068,.025,.54);
          b(w,copper,x,-.02,-.79,.085,.16,.075);
        }
        tube(w,rubber,0,0,-.52,.065,.49);
        tube(w,copper,0,0,-.40,.105,.055);tube(w,copper,0,0,-.62,.105,.055);
        b(w,amber,0,.10,-.29,.09,.065,.10);
        b(w,rubber,0,-.13,.13,.09,.22,.12);
        b(w,steel,0,-.13,-.08,.15,.10,.22);
        w.userData.muzzleZ=-.88;
      }else{
        b(w,obsidian,0,0,-.05,.19,.20,.45);
        b(w,ivory,0,.108,-.09,.19,.055,.38);
        tube(w,steel,0,0,-.39,.065,.49);
        tube(w,copper,0,0,-.27,.09,.085);tube(w,copper,0,0,-.55,.095,.085);
        for(const x of [-.087,.087]){b(w,teal,x,.01,-.24,.04,.10,.29);b(w,cyan,x,.04,-.27,.043,.024,.19);}
        b(w,rubber,0,-.15,.10,.09,.23,.13);
        b(w,ivory,0,-.15,-.13,.13,.18,.19);
        b(w,obsidian,0,.15,-.17,.075,.065,.09);
        b(w,copper,0,.13,.12,.15,.045,.10);
        w.userData.muzzleZ=-.67;
      }
      return w;
    }
    const prepared=new WeakMap();
    function dress(hunter,index=0){
      if(prepared.has(hunter))return prepared.get(hunter);
      const u=hunter.userData,scout=u.scout;
      if(!u?.weapon||!u?.limbs)throw Error('Original articulated hunter required');
      const chest=u.torso,head=u.helmet;
      const width=scout?.5:.7;
      // Armor fittings are attached to the original animated local pivots.
      // Rear pack keeps the original ivory cylinders recognizable.
      b(chest,obsidian,0,.04,.565,scout?.20:.24,.50,.06);
      b(chest,copper,0,.29,.60,scout?.23:.30,.08,.06);
      b(chest,teal,0,-.18,.60,.21,.10,.065);
      b(chest,cyan,0,.095,.605,.075,.19,.035);
      for(const side of [-1,1]){
        const x=side*(scout?.16:.255);
        b(chest,obsidian,x,.04,.445,.075,.45,.18);
        b(chest,copper,x,.18,.535,.075,.052,.08);
        b(chest,teal,x,-.09,.545,.055,.24,.055);
        connector(chest,rubber,[x,.25,.43],[side*(width*.46),.12,.05],.035);
        const arm=u.limbs[(side<0?'left':'right')+'Arm'],elbow=u.limbs[(side<0?'left':'right')+'Elbow'];
        b(arm,obsidian,side*.07,.015,.025,scout?.18:.24,.13,scout?.29:.37);
        b(arm,copper,side*.10,.035,.10,.08,.065,.19);
        b(elbow,teal,side*.05,-.16,.075,.09,.19,.075);
        b(elbow,cyan,side*.055,-.14,.121,.06,.065,.018);
      }
      b(head,obsidian,0,.18,.035,scout?.28:.36,.07,.31);
      b(head,copper,0,.215,.045,.12,.035,.23);
      b(head,teal,0,-.11,.20,.16,.15,.10);
      b(head,cyan,0,-.095,.258,.10,.04,.015);
      // Retain the exact original weapon group/pivot and muzzle animation.
      for(const child of u.weapon.children)if(child!==u.muzzle)child.visible=false;
      const weapons=[0,1,2].map(id=>{const o=weapon(id);u.weapon.add(o);return o;});
      const result={hunter,weapons,current:-1,originalMountX:u.weapon.position.x};
      prepared.set(hunter,result);equip(result,0);return result;
    }
    function equip(rig,id){
      id=Number.isInteger(id)&&id>=0&&id<3?id:0;
      if(rig.current===id)return;
      rig.current=id;
      rig.weapons.forEach((o,i)=>o.visible=i===id);
      const u=rig.hunter.userData;
      u.muzzle.position.z=rig.weapons[id].userData.muzzleZ;
      // Same animation pivot, slightly outward for the third-person view.
      u.weapon.position.x=rig.originalMountX+.09;
    }
    // Procedural combat layer on the existing pivots; no new model, collision,
    // input, damage or animation-file dependency. Every extra channel is absolute.
    const clamp=(n,l,h)=>Math.max(l,Math.min(h,Number.isFinite(n)?n:0));
    const envelope=(t)=>Math.sin(Math.PI*clamp(t,0,1));
    function resetCombat(rig){
      if(!rig.combatLayer)return;
      const u=rig.hunter.userData;
      u.weapon.position.y=1.12;u.weapon.rotation.z=0;u.torso.rotation.y=0;
      u.blade.rotation.x=0;u.limbs.leftLeg.rotation.z=0;u.limbs.rightLeg.rotation.z=0;
      rig.combatLayer=false;
    }
    function animateCombat(rig,p,time,gun,feedback=null){
      const u=rig.hunter.userData,motion=p.combatMotion;
      if(!motion){resetCombat(rig);return;}
      rig.combatLayer=true;
      const speed=clamp(motion.speed,0,1),slope=clamp(motion.slope,-1,1),side=clamp(motion.strafe,-1,1);
      const fire=clamp(motion.fire/.12,0,1),hurt=envelope(1-clamp(motion.hurt/.28,0,1));
      const reload=feedback?feedback.reload:p.reload>0?envelope(1-clamp(p.reload/(gun.reload||1),0,1)):0;
      const melee=p.melee>0?envelope(1-clamp(p.melee/.7,0,1)):0;
      const dash=clamp(motion.dash/.2,0,1);
      const guard=p.tactics?.intent==='defend'||p.tactics?.intent==='ambush'||p.tactics?.intent==='retreat'||p.tactics?.intent==='reload';
      root.DeadRingerWorld.animateHunter(rig.hunter,{time,moving:speed,fire,melee,dash:dash>.05,brace:guard});
      const wave=Math.sin(motion.phase),step=wave*speed*(guard?.22:.43);
      u.limbs.leftLeg.rotation.x=step;u.limbs.rightLeg.rotation.x=-step;
      u.limbs.leftKnee.rotation.x=Math.max(0,-wave)*speed*.44+Math.max(0,slope)*speed*.16;
      u.limbs.rightKnee.rotation.x=Math.max(0,wave)*speed*.44+Math.max(0,slope)*speed*.16;
      u.limbs.leftLeg.rotation.z=side*speed*.08;u.limbs.rightLeg.rotation.z=side*speed*.08;
      u.torso.rotation.x=clamp(dash*.17+speed*slope*.20+hurt*.09+(guard?.07:0),-.24,.36);
      u.torso.rotation.z=clamp(side*speed*.10+wave*speed*.018,-.12,.12);
      u.torso.rotation.y=melee*.26-reload*.10;
      u.limbs.leftArm.rotation.x+=reload*.70;
      u.limbs.leftElbow.rotation.x-=reload*.55;
      u.limbs.rightArm.rotation.x+=reload*.25+(feedback?feedback.kick*.18:fire*.12);
      u.weapon.position.y=1.12-(feedback?feedback.drop:reload*.13);
      u.weapon.rotation.x=clamp(motion.aimPitch*fire-(feedback?feedback.pitch:fire*.10)-reload*.20,-.72,.65);
      u.weapon.rotation.z=feedback?feedback.twist:reload*.35;
      u.weapon.position.z=-.52+(feedback?feedback.travel:fire*.12);
      u.helmet.rotation.x=clamp(-motion.aimPitch*fire*.45+hurt*.08,-.35,.35);
      u.blade.rotation.x=melee*.75;
      u.flash.visible=feedback?feedback.flash:fire>.15&&p.reload<=0;
    }
    function dispose(){geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());geos.clear();mats.clear();}
    return {dress,equip,weapon,animateCombat,resetCombat,dispose};
  }
  root.DeadRingerRoyaleArt=Object.freeze({create});
})(globalThis);
