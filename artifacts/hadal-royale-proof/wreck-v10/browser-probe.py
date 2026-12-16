import urllib.request,json,os,time,base64,sys,traceback,re
from pathlib import Path
out=Path(sys.argv[1]);base="http://127.0.0.1:4465";sid=None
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
def pose(i=0):
    return js("const a=document.getElementById('hud'+arguments[0]).dataset.wreckPose;return a?JSON.parse(a):null",[i])
def travel(axis,target,positive,negative,tolerance=.38):
    for n in range(32):
        p=pose();d=target-p[axis]
        if abs(d)<=tolerance:return p
        key(positive if d>0 else negative,int(max(100,min(1450,abs(d)/4.5*1000*.8))))
        time.sleep(.14)
    raise RuntimeError("Cannot reach "+axis+"="+str(target)+": "+str(pose()))
try:
    session=req("POST","/session",{"capabilities":{"alwaysMatch":{"browserName":"firefox","moz:firefoxOptions":{"binary":os.environ["PREFIX"]+"/bin/firefox","args":["--no-remote"],"prefs":{"browser.shell.checkDefaultBrowser":False,"browser.startup.page":0}}}}},30)
    sid=session["sessionId"];print("SESSION",session["capabilities"].get("browserVersion"),flush=True)
    req("POST","/session/"+sid+"/timeouts",{"script":30000,"pageLoad":30000,"implicit":0})
    try:req("POST","/session/"+sid+"/window/rect",{"width":800,"height":690,"x":0,"y":0})
    except Exception as e:print("WINDOW_RESIZE_UNAVAILABLE",repr(e),flush=True)
    req("POST","/session/"+sid+"/url",{"url":"http://127.0.0.1:8208/royale.html"},35)
    wait("return !!window.DeadRingerWreck&&!document.getElementById('start').disabled&&document.getElementById('mode').options.length===4")
    gpu=js("const c=document.createElement('canvas'),v=DeadRingerGraphics.attemptWebGL(THREE,c);if(v.ok)v.renderer.dispose();return {ok:v.ok,reason:v.reason,kind:v.kind||null,active:document.getElementById('renderer-note').textContent}")
    print("ACTUAL_GPU_PIXEL_PROBE",json.dumps(gpu),flush=True)
    (out/"gpu-readiness.json").write_text(json.dumps(gpu,indent=2))
    select("mode",3);shot("01-preview-lobby.png")
    click("start");wait("return document.body.dataset.training==='true'&&document.getElementById('overlay').hidden&&!!document.getElementById('hud0').dataset.wreckPose")
    print("PREVIEW_START",pose(),flush=True);shot("02-south-entrance.png")
    frames=out/"frames";frames.mkdir(exist_ok=True);records=[]
    def cap(label):
        shot(label+".png");f=frames/("%03d.png"%len(records));f.write_bytes((out/(label+".png")).read_bytes())
        records.append({"file":f.name,"time":time.monotonic(),"pose":pose(),"label":label})
    cap("03-south-approach")
    def save_blob(id,name):
        data=req("POST","/session/"+sid+"/execute/async",{"script":"const cb=arguments[arguments.length-1],el=document.getElementById(arguments[0]);fetch(el.href).then(r=>r.blob()).then(b=>{const f=new FileReader();f.onload=()=>cb(f.result.split(',')[1]);f.onerror=()=>cb(null);f.readAsDataURL(b);}).catch(()=>cb(null));","args":[id]},30)
        assert data
        (out/name).write_bytes(base64.b64decode(data))
    click("capture-video")
    wait("return document.getElementById('capture-status').textContent.includes('Recording actual rendered frames')")

    travel("z",5,"s","w")
    wait("return document.getElementById('hud0').innerText.includes('CARGO HOLD')")
    shot("04a-cargo-hold.png")
    time.sleep(.8)
    click("capture-video")
    wait("return !document.getElementById('capture-video-link').hidden")
    file=js("return document.getElementById('capture-video-link').download")
    save_blob("capture-video-link","original-"+file)
    save_blob("capture-video-receipt","video-receipt.json")
    r=json.loads((out/"video-receipt.json").read_text())
    assert r["kind"]=="continuous_canvas_recording" and r["frameCopies"]>=3 and r["renderer"]=="CPU 3D",r
    playback=wait("const v=document.getElementById('capture-preview');return v.readyState>=2&&{width:v.videoWidth,height:v.videoHeight,error:v.error?.message||null}")
    assert playback["width"]==r["width"] and not playback["error"],playback
    print("CONTINUOUS_CANVAS_VIDEO_PASS",json.dumps(r),json.dumps(playback),flush=True)
    travel("z",0,"s","w");p=pose();assert p["visits"]["south"] and p["visits"]["interior"] and p["y"]==0,p
    cap("04-lower-interior")
    assert "ENGINEERING BAY" in js("return document.getElementById('hud0').innerText")
    travel("z",-5,"s","w")
    wait("return document.getElementById('hud0').innerText.includes('CONTROL ROOM')")
    shot("04b-control-room.png")


    travel("z",-9,"s","w");assert pose()["visits"]["north"],pose();cap("05-north-exit")
    travel("x",14,"d","a");travel("z",0,"s","w")
    travel("x",9,"d","a");p=pose();assert 1.4<p["y"]<2.4,p;cap("06-ramp-ascent")
    travel("x",0,"d","a");p=pose();assert abs(p["y"]-4)<.01 and p["visits"]["deck"],p;cap("07-upper-deck")
    click("capture-png");wait("return !document.getElementById('capture-image-link').hidden")
    save_blob("capture-image-link","actual-upper-deck.png")
    save_blob("capture-image-receipt","image-receipt.json")
    r=json.loads((out/"image-receipt.json").read_text())
    assert r["renderer"]=="CPU 3D" and r["scene"]=="wreck-preview" and r["width"]>0,r
    assert (out/"actual-upper-deck.png").read_bytes().startswith(b"\x89PNG\r\n\x1a\n")
    print("COMPLETED_FRAME_PNG_PASS",json.dumps(r),flush=True)

    travel("x",-9,"d","a");cap("08-ramp-descent")
    travel("x",-14,"d","a");p=pose();assert p["y"]==0 and all(p["visits"].values()),p;cap("09-route-complete")
    print("LIVE_ROUTE_PASS",json.dumps(p),flush=True)
    travel("x",-16,"d","a")
    travel("z",-5,"s","w")
    water=pose();assert water["water"] and water["y"]==0,water
    key("w",450)
    wet=pose();assert wet["water"] and wet["splashes"]>0,wet
    shot("09b-water-interaction.png")
    print("LIVE_WATER_FOOTSTEPS_PASS",json.dumps(wet),flush=True)
    time.sleep(.85)
    (out/"route-receipt.json").write_text(json.dumps(records,indent=2))
    click("pause");wait("return !document.getElementById('overlay').hidden")
    prev=pose();key("w",450);assert prev==pose()
    click("settings");wait("return document.getElementById('controls').open")
    health=js("return document.getElementById('graphics-report').textContent");print("GRAPHICS_HEALTH",health,flush=True)
    (out/"graphics-health.txt").write_text(health+"\n")
    click("close");click("start");wait("return document.getElementById('overlay').hidden")
    click("pause");click("back-lobby");wait("return document.body.dataset.screen==='lobby'&&document.body.dataset.training==='false'")
    # Existing input router, explicit simulated standard controller for second local player.
    js("window.qaPad={id:'QA simulated standard controller',index:0,mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[window.qaPad]});return true")
    select("mode",4);click("settings");wait("return Array.from(document.getElementById('p1').options).some(o=>o.value==='pad-0')")
    select("p1","pad-0");time.sleep(.6);click("close");wait("return !document.getElementById('start').disabled")
    click("start");wait("return document.getElementById('stage').classList.contains('split')&&!!document.getElementById('hud1').dataset.wreckPose")
    before=[pose(0),pose(1)];js("qaPad.axes[1]=-1;return true");time.sleep(1.1);js("qaPad.axes[1]=0;return true");time.sleep(.3)
    after=[pose(0),pose(1)]
    assert before[0]==after[0] and after[1]["z"]<before[1]["z"]-.25,(before,after)
    shot("10-together-preview.png");print("SIMULATED_TOGETHER_INDEPENDENCE_PASS",json.dumps({"before":before,"after":after}),flush=True)
    click("pause");click("back-lobby");wait("return document.body.dataset.screen==='lobby'")
    select("mode",1);click("start");wait("return document.body.dataset.training==='false'&&document.getElementById('hud0').textContent.includes('KESTREL')")
    before=js("return document.getElementById('hud0').textContent");key(" ",350);time.sleep(.2);after=js("return document.getElementById('hud0').textContent")
    assert before!=after and 'TRAVERSAL' not in after,(before,after)
    shot("11-royale-return.png");print("NORMAL_ROYALE_RETURN_PASS",flush=True)
    click("pause")
    # Actual source-model inspection, no live gameplay claims for orthographic fixture.
    sheet=js(r"""
      const T=THREE,scene=new T.Scene();scene.userData.inspection=true;
      const w=DeadRingerWreck.build(T,scene,{pixel:1});
      for(const o of w.group.children)o.visible=!!o.userData.wreckSolid;
      const tile=document.createElement('canvas'),r=DeadRingerCpuRenderer.create(T,tile);r.setSize(460,340);r.setViewport(0,0,460,340);
      const c=document.createElement('canvas');c.width=960;c.height=760;const x=c.getContext('2d');x.fillStyle='#07121b';x.fillRect(0,0,c.width,c.height);x.fillStyle='#c7e5e8';x.font='bold 20px sans-serif';x.fillText('WRECK V10 · ACTUAL COLLISION ASSEMBLY',20,30);x.font='12px sans-serif';x.fillText('Orthographic source-model fixture / CPU compatibility renderer',20,50);
      const dirs=[[0,0,-1],[1,0,0],[0,0,1],[-1,0,0]],names=['FRONT','RIGHT','REAR','LEFT'],stats=[];
      for(let i=0;i<4;i++){const cam=new T.OrthographicCamera(-15.5,15.5,11.46,-11.46,.1,160);cam.position.set(dirs[i][0]*42,2.5,dirs[i][2]*42);cam.lookAt(0,2.5,0);r.render(scene,cam);stats.push(r.getStats());const ox=12+(i%2)*475,oy=62+Math.floor(i/2)*346;x.drawImage(tile,ox,oy);x.strokeStyle='#345a63';x.strokeRect(ox,oy,460,340);x.fillStyle='#adcdd2';x.font='bold 12px sans-serif';x.fillText(names[i],ox+9,oy+16);}
      r.dispose();w.dispose();return {png:c.toDataURL('image/png').split(',')[1],stats};
    """)
    assert all(x["polygons"]>0 for x in sheet["stats"])
    (out/"12-wreck-orthographic.png").write_bytes(base64.b64decode(sheet["png"]))
    (out/"orthographic.json").write_text(json.dumps(sheet["stats"],indent=2))
    print("PASS V10 live rooms, route, water, PNG, continuous video, simulated Together, normal Royale return, four orthographic assembly views",flush=True)
except Exception as e:
    print("FAIL",repr(e),flush=True);traceback.print_exc();sys.exit(1)
finally:
    if sid:
        try:req("DELETE","/session/"+sid,timeout=5)
        except:pass
