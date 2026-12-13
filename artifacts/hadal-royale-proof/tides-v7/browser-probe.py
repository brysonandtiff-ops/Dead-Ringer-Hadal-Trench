import urllib.request,json,os,time,base64,sys,traceback,re
from pathlib import Path
out=Path(sys.argv[1]);base="http://127.0.0.1:4460";sid=None
def req(method,path,data=None,timeout=25):
    r=urllib.request.Request(base+path,json.dumps(data).encode() if data is not None else None,headers={"Content-Type":"application/json"},method=method)
    with urllib.request.urlopen(r,timeout=timeout) as f:return json.load(f).get("value")
def js(code,args=None):return req("POST","/session/"+sid+"/execute/sync",{"script":code,"args":args or []})
def shot(name):
    (out/name).write_bytes(base64.b64decode(req("GET","/session/"+sid+"/screenshot",timeout=30)));print("CAPTURE",name,flush=True)
def wait(code,seconds=10):
    end=time.monotonic()+seconds
    while time.monotonic()<end:
        x=js(code)
        if x:return x
        time.sleep(.20)
    raise RuntimeError("Timeout: "+code)
def select(id,value):
    js("const e=document.getElementById(arguments[0]);e.value=arguments[1];e.dispatchEvent(new Event('change',{bubbles:true}));return e.value",[id,str(value)])
def click(id):js("document.getElementById(arguments[0]).click();return true",[id])
def key(k,ms):
    req("POST","/session/"+sid+"/actions",{"actions":[{"type":"key","id":"keyboard","actions":[{"type":"keyDown","value":k},{"type":"pause","duration":ms},{"type":"keyUp","value":k}]}]})
    req("DELETE","/session/"+sid+"/actions")
def check_layout(label):
    v=js("return {width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,clientWidth:document.documentElement.clientWidth,coarse:matchMedia('(pointer:coarse)').matches,stageWidth:document.getElementById('stage').clientWidth}")
    assert v["scrollWidth"]<=v["clientWidth"]+1,v
    print("LAYOUT",label,json.dumps(v),flush=True);return v
sheet=r"""
const T=THREE,kind=arguments[0],id=arguments[1],art=DeadRingerRoyaleArt.create(T);
const scene=new T.Scene();scene.userData.inspection=true;
let model,world=null;
if(kind==='weapon')model=art.weapon(id);
else if(kind==='hunter'){model=DeadRingerWorld.createHunter(id);art.equip(art.dress(model,id),id===0?0:2);DeadRingerWorld.animateHunter(model,{time:0});}
else if(kind==='prop'){const temp=new T.Scene();world=DeadRingerBasinWorld.build(T,temp,{rules:HadalRoyale,tier:'FOLD_SAFE'});model=world.prop(id);model.name=HadalRoyale.props[id].name;}
else if(kind==='sector'){
 const temp=new T.Scene();world=DeadRingerBasinWorld.build(T,temp,{rules:HadalRoyale,tier:'FOLD_SAFE'});
 const sector=HadalRoyale.sectors[id],[x,z,w,d]=HadalRoyale.cover[sector.cover];model=new T.Group();model.name=sector.name+' / modular encounter cover';
 for(const o of world.group.children){
  if(o.isMesh&&!o.isInstancedMesh&&o.position.y>.1&&Math.abs(o.position.x-x)<=w/2+.15&&Math.abs(o.position.z-z)<=d/2+.15){
   const child=o.clone();child.position.x-=x;child.position.z-=z;model.add(child);
  }
 }
}else{const temp=new T.Scene();world=DeadRingerBasinWorld.build(T,temp,{rules:HadalRoyale,tier:'FOLD_SAFE'});model=world.group.children.filter(o=>o.name.includes('non-playable skyline'))[id];model.position.set(0,0,0);model.rotation.set(0,0,0);}
scene.add(model);scene.updateMatrixWorld(true);
const bounds=new T.Box3().setFromObject(model),center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
const range=Math.max(size.x,size.y,size.z)*.64,dist=Math.max(4,range*4);
const tile=document.createElement('canvas'),rend=DeadRingerCpuRenderer.create(T,tile);rend.setSize(370,350);rend.setViewport(0,0,370,350);
const c=document.createElement('canvas');c.width=780;c.height=810;const x=c.getContext('2d');
x.fillStyle='#07121b';x.fillRect(0,0,c.width,c.height);x.fillStyle='#c7e5e8';x.font='bold 20px sans-serif';x.fillText(model.name||'Diver rig',20,32);
x.font='12px sans-serif';x.fillStyle='#8ab5bd';x.fillText('ACTUAL SOURCE MODEL / ORTHOGRAPHIC CPU INSPECTION',20,53);
const dirs=[[0,0,-1],[1,0,0],[0,0,1],[-1,0,0]],names=['FRONT','RIGHT','REAR','LEFT'],stats=[];
for(let i=0;i<4;i++){
 const cam=new T.OrthographicCamera(-range*370/350,range*370/350,range,-range,.1,dist*4);
 cam.position.copy(center).add(new T.Vector3(...dirs[i]).multiplyScalar(dist));cam.lookAt(center);rend.render(scene,cam);stats.push(rend.getStats());
 const ox=15+(i%2)*385,oy=67+Math.floor(i/2)*368;
 x.drawImage(tile,ox,oy);x.strokeStyle='#2d5963';x.strokeRect(ox,oy,370,350);x.fillStyle='#a8cbd0';x.font='bold 12px sans-serif';x.fillText(names[i],ox+10,oy+19);
}
rend.dispose();art.dispose();if(world)world.dispose();
return {png:c.toDataURL('image/png').split(',')[1],stats,name:model.name};
"""
try:
    s=req("POST","/session",{"capabilities":{"alwaysMatch":{"browserName":"firefox","moz:firefoxOptions":{"binary":os.environ["PREFIX"]+"/bin/firefox","args":["--no-remote"],"prefs":{"browser.shell.checkDefaultBrowser":False,"browser.startup.page":0}}}}},30)
    sid=s["sessionId"];print("SESSION",s["capabilities"].get("browserVersion"),flush=True)
    req("POST","/session/"+sid+"/timeouts",{"script":30000,"pageLoad":30000,"implicit":0})
    req("POST","/session/"+sid+"/url",{"url":"http://127.0.0.1:8203/royale.html"},35)
    wait("return !!window.DeadRingerRoyaleArt&&!document.getElementById('start').disabled&&document.getElementById('gun0').options.length===3")
    time.sleep(.4);shot("01-lobby.png")
    budgets=js("return Object.entries(DeadRingerEnvironmentQuality.quality).map(([tier,config])=>({tier,...config}))")
    assert len(budgets)==4 and budgets[0]["shadowSize"]==0 and budgets[-1]["shadowSize"]==2048
    (out/"quality-profiles.json").write_text(json.dumps(budgets,indent=2))
    print("QUALITY_SOURCE_PROFILES",json.dumps(budgets),flush=True)

    metrics={"desktop":check_layout("desktop")}
    bounds=js("const b=document.getElementById('start').getBoundingClientRect(),p=document.querySelector('.panel').getBoundingClientRect();return {buttonTop:b.top,buttonBottom:b.bottom,panelTop:p.top,panelBottom:p.bottom}")
    assert bounds['buttonBottom']<=bounds['panelBottom']-1 and bounds['buttonTop']>=bounds['panelTop'],bounds
    metrics['desktop_start_button']=bounds
    print("DESKTOP_START_FULLY_VISIBLE",bounds,flush=True)

    select("gun0",0)
    click("start");wait("return document.getElementById('overlay').hidden&&document.getElementById('hud0').textContent.includes('KESTREL')")
    shot("02-solo.png")
    before=js("return document.getElementById('hud0').innerText")
    key(" ",550)
    after=js("return document.getElementById('hud0').innerText")
    print("COMBAT",before.replace("\n"," / "),"->",after.replace("\n"," / "),flush=True)
    assert before!=after and re.search(r'KESTREL-H9 · [0-9]+/12',after),after
    shot("03-combat.png")
    frames=out/"frames";frames.mkdir(exist_ok=True);times=[]
    for i in range(4):
        times.append(time.monotonic());(frames/("%03d.png"%i)).write_bytes(base64.b64decode(req("GET","/session/"+sid+"/screenshot",timeout=20)))
        if i==1:key(" ",350)
        if i==3:key("\ue014",250)
        time.sleep(.12)
    durations=[max(.05,b-a) for a,b in zip(times,times[1:])]+[.35]
    with (out/"frames.concat").open("w") as f:
        for i,dt in enumerate(durations):f.write("file 'frames/%03d.png'\nduration %.6f\n"%(i,dt))
        f.write("file 'frames/003.png'\n")
    print("SAMPLED_CAPTURE",len(times),round(sum(durations),3),flush=True)
    click("pause");wait("return !document.getElementById('overlay').hidden")
    t=js("return document.getElementById('timer').textContent");time.sleep(1.0);assert t==js("return document.getElementById('timer').textContent")
    shot("04-paused.png")
    click("settings");wait("return document.getElementById('controls').open")
    health=wait("return document.getElementById('graphics-report').textContent.includes('Recent submissions:')&&document.getElementById('graphics-report').textContent")
    before_retry=js("return {timer:document.getElementById('timer').textContent,hud:document.getElementById('hud0').innerText}")
    js("window.qaOriginalCanvas=document.getElementById('game');return true")
    click("retry-webgl")
    result=wait("return document.getElementById('graphics-report').textContent.includes('retry')&&document.getElementById('graphics-report').textContent.includes('CPU 3D')&&document.getElementById('graphics-report').textContent")
    time.sleep(.5)
    after_retry=js("return {timer:document.getElementById('timer').textContent,hud:document.getElementById('hud0').innerText,sameCanvas:window.qaOriginalCanvas===document.getElementById('game'),quality:document.getElementById('quality').value}")
    assert before_retry['timer']==after_retry['timer'] and before_retry['hud']==after_retry['hud'] and after_retry['sameCanvas'] and after_retry['quality']=='FOLD_SAFE',(before_retry,after_retry)
    print("GRAPHICS_RETRY_PRESERVES_MATCH",json.dumps({"before":before_retry,"after":after_retry,"health":health,"retry":result}),flush=True)
    (out/"graphics-health.json").write_text(json.dumps({"initial":health,"retry":result,"before":before_retry,"after":after_retry},indent=2))
    js("document.getElementById('graphics-title').scrollIntoView({block:'center'});return true")
    shot("05-controls.png")
    click("close")
    click("start")
    wait("return document.getElementById('overlay').hidden")
    key(" ",300)
    assert js("return document.getElementById('hud0').innerText")!=after_retry['hud']
    print("RESUME_AFTER_RETRY_PASS",flush=True)
    click("pause");wait("return !document.getElementById('overlay').hidden")
    click("back-lobby");wait("return document.body.dataset.screen==='lobby'")
    # Explicitly simulated standard gamepad, never reported as hardware.
    js("window.qaPad={id:'QA simulated standard controller',index:0,mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[window.qaPad]});return true")
    select("mode",2);select("gun1",2);click("settings")
    wait("return Array.from(document.getElementById('p1').options).some(o=>o.value==='pad-0')")
    select("p1","pad-0");time.sleep(.6);click("close")
    wait("return !document.getElementById('start').disabled")
    click("start");wait("return document.getElementById('stage').classList.contains('split')&&!document.getElementById('view1').hidden")
    shot("06-together.png")
    p1=js("return document.getElementById('hud0').innerText")
    p2=js("return document.getElementById('hud1').innerText")
    js("qaPad.buttons[7]={pressed:true,value:1};return true");time.sleep(1.0);js("qaPad.buttons[7]={pressed:false,value:0};return true")
    p2after=js("return document.getElementById('hud1').innerText");assert p2!=p2after
    print("TOGETHER_SIMULATED_PAD_PASS",p1.replace("\n"," / "),p2after.replace("\n"," / "),flush=True)
    click("pause");wait("return !document.getElementById('overlay').hidden")
    # Compact supporting viewport, not real Android touch or physical acceptance.
    try:
        req("POST","/session/"+sid+"/window/rect",{"width":420,"height":800,"x":0,"y":0})
        time.sleep(.7);metrics["compact"]=check_layout("compact")
        if metrics["compact"]["width"]>700:raise RuntimeError("Window manager did not resize to compact viewport")
        click("start");wait("return document.getElementById('overlay').hidden")
        shot("07-compact-together.png")
        click("pause");wait("return !document.getElementById('overlay').hidden")
        click("back-lobby");wait("return document.body.dataset.screen==='lobby'")
        select("mode",1);shot("08-compact-lobby.png")
    except Exception as e:
        print("COMPACT_BLOCKED",repr(e),flush=True)
        metrics["compact_error"]=str(e)
    (out/"layout.json").write_text(json.dumps(metrics,indent=2))
    print("MATCH_FLOW_PASS",flush=True)
    # Independent view fixtures using the exact live production constructors and renderer.
    results=[]
    for kind,count in [("sector",4)]:
        for i in range(count):
            a=js(sheet,[kind,i]);assert all(x["polygons"]>0 for x in a["stats"]),a["stats"]
            name="ortho-%s-%d.png"%(kind,i)
            (out/name).write_bytes(base64.b64decode(a["png"]))
            results.append({"file":name,"model":a["name"],"views":a["stats"]})
            print("ORTHO_CAPTURE",kind,i,a["name"],flush=True)
    (out/"orthographic.json").write_text(json.dumps(results,indent=2))
    print("PASS actual browser match, graphics retry, simulated Together and four sector cover sheets",flush=True)
    # Separate source-scene fixtures, not simulated gameplay or a GPU capture.
    setup=r"""
    const T=THREE,scene=new T.Scene(),world=DeadRingerBasinWorld.build(T,scene,{rules:HadalRoyale,tier:'FOLD_SAFE'});
    const canvas=document.createElement('canvas'),render=DeadRingerCpuRenderer.create(T,canvas);
    render.setSize(900,560);render.setViewport(0,0,900,560);
    const camera=new T.PerspectiveCamera(60,900/560,.1,330);
    camera.position.set(-17,3.4,10);camera.lookAt(-17,.12,-5.2);
    window.qaTidal={scene,world,canvas,render,camera};return true;
    """
    js(setup)
    render_water=r"""
    const f=window.qaTidal;f.world.update(arguments[0],48,false);f.render.render(f.scene,f.camera);
    return {png:f.canvas.toDataURL('image/png').split(',')[1],stats:f.render.getStats()};
    """
    wave=out/"water-frames";wave.mkdir(exist_ok=True);stats=[]
    for i in range(24):
        result=js(render_water,[i/8]);assert result["stats"]["waveSegments"]>0
        data=base64.b64decode(result["png"]);(wave/("%03d.png"%i)).write_bytes(data)
        if i==0:(out/"09-tidal-water.png").write_bytes(data)
        if i==12:(out/"10-tidal-water-phase-b.png").write_bytes(data)
        stats.append(result["stats"])
    assert (wave/"000.png").read_bytes()!=(wave/"012.png").read_bytes()
    (out/"water-motion.json").write_text(json.dumps({"kind":"actual source scene, controlled sample clock, CPU renderer","frameCount":24,"sampleHz":8,"stats":stats},indent=2))
    print("TIDAL_SOURCE_MOTION_PASS",len(stats),flush=True)
    layout=r"""
    const f=window.qaTidal,T=THREE,cam=new T.OrthographicCamera(-54,54,54,-54,.1,330);
    cam.position.set(0,110,0);cam.up.set(0,0,-1);cam.lookAt(0,0,0);cam.updateMatrixWorld(true);
    f.render.setSize(960,960);f.render.setViewport(0,0,960,960);f.world.update(1.5,48,false);f.render.render(f.scene,cam);
    const x=f.canvas.getContext('2d');x.globalAlpha=1;x.font='bold 15px sans-serif';x.textAlign='center';
    for(const s of HadalRoyale.sectors){const v=new T.Vector3(s.center[0],0,s.center[1]).project(cam),px=(v.x+1)*480,py=(1-v.y)*480;
      x.fillStyle='#08121bdc';x.fillRect(px-112,py-11,224,25);x.fillStyle='#'+s.color.toString(16).padStart(6,'0');x.fillText(s.name,px,py+6);}
    x.fillStyle='#08121bdc';x.fillRect(360,465,240,30);x.fillStyle='#d2eced';x.fillText('CONTAINMENT HEART',480,484);
    x.textAlign='left';x.fillStyle='#071019dc';x.fillRect(14,14,440,50);x.fillStyle='#d2eced';x.font='bold 19px sans-serif';x.fillText('HADAL BASIN / SECTOR ROUTES',26,36);x.font='12px sans-serif';x.fillText('ACTUAL SOURCE-SCENE CPU RENDER · 96m PLAYABLE DIAMETER',26,54);
    return f.canvas.toDataURL('image/png').split(',')[1];
    """
    (out/"11-world-layout.png").write_bytes(base64.b64decode(js(layout)))
    js("qaTidal.world.dispose();qaTidal.render.dispose();delete window.qaTidal;return true")
    print("WORLD_LAYOUT_CAPTURE_PASS",flush=True)
except Exception as e:
    print("FAIL",repr(e),flush=True);traceback.print_exc();sys.exit(1)
finally:
    if sid:
        try:req("DELETE","/session/"+sid,timeout=5)
        except:pass
