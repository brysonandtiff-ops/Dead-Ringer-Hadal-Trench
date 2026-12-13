import urllib.request,json,os,time,base64,sys,traceback
from pathlib import Path
out=Path(sys.argv[1]); base="http://127.0.0.1:4451"; sid=None
def request(method,path,data=None,timeout=20):
    req=urllib.request.Request(base+path,json.dumps(data).encode() if data is not None else None,headers={"Content-Type":"application/json"},method=method)
    with urllib.request.urlopen(req,timeout=timeout) as r:return json.load(r).get("value")
def script(code,args=None):return request("POST","/session/"+sid+"/execute/sync",{"script":code,"args":args or []})
def shot(name):
    (out/name).write_bytes(base64.b64decode(request("GET","/session/"+sid+"/screenshot",timeout=30)));print("CAPTURE",name,flush=True)
def wait(code,seconds=12):
    end=time.monotonic()+seconds
    while time.monotonic()<end:
        v=script(code)
        if v:return v
        time.sleep(.25)
    raise RuntimeError("Timeout: "+code)
try:
    session=request("POST","/session",{"capabilities":{"alwaysMatch":{"browserName":"firefox","moz:firefoxOptions":{"binary":os.environ["PREFIX"]+"/bin/firefox","args":["--no-remote"],"prefs":{"browser.shell.checkDefaultBrowser":False,"browser.startup.page":0}}}}},30)
    sid=session["sessionId"];print("SESSION",session["capabilities"].get("browserVersion"),flush=True)
    request("POST","/session/"+sid+"/timeouts",{"script":15000,"pageLoad":30000,"implicit":0})
    request("POST","/session/"+sid+"/url",{"url":"http://127.0.0.1:8193/royale.html"},35)
    v=wait("return document.getElementById('start')&&!document.getElementById('start').disabled&&document.getElementById('gun0').options.length===3 && {heading:document.getElementById('panel-title').textContent,renderer:document.getElementById('renderer-note').textContent,canvas:[document.getElementById('game').width,document.getElementById('game').height]}")
    print("LOBBY_PASS",v,flush=True);shot("visual-v2-lobby.png")
    script("document.getElementById('start').click();return true")
    wait("return document.getElementById('overlay').hidden && document.getElementById('hud0').textContent.includes('KESTREL')")
    before=script("return document.getElementById('hud0').innerText")
    shot("visual-v2-solo.png")
    request("POST","/session/"+sid+"/actions",{"actions":[{"type":"key","id":"keyboard","actions":[{"type":"keyDown","value":"w"},{"type":"pause","duration":800},{"type":"keyUp","value":"w"},{"type":"keyDown","value":" "},{"type":"pause","duration":1100},{"type":"keyUp","value":" "}]}]},25)
    request("DELETE","/session/"+sid+"/actions")
    after=script("return document.getElementById('hud0').innerText")
    print("HUD_BEFORE",before,"HUD_AFTER",after,flush=True)
    if before==after:raise RuntimeError("No combat state change")
    shot("visual-v2-combat.png")
    frames=out/"frames";frames.mkdir(exist_ok=True)
    times=[]
    for i in range(12):
        t=time.monotonic()
        (frames/("%03d.png"%i)).write_bytes(base64.b64decode(request("GET","/session/"+sid+"/screenshot",timeout=15)))
        times.append(t)
        if i==3:
            request("POST","/session/"+sid+"/actions",{"actions":[{"type":"key","id":"keyboard","actions":[{"type":"keyDown","value":" "},{"type":"pause","duration":500},{"type":"keyUp","value":" "}]}]},15)
            request("DELETE","/session/"+sid+"/actions")
        if i==7:
            request("POST","/session/"+sid+"/actions",{"actions":[{"type":"key","id":"keyboard","actions":[{"type":"keyDown","value":"w"},{"type":"pause","duration":500},{"type":"keyUp","value":"w"}]}]},15)
            request("DELETE","/session/"+sid+"/actions")
        time.sleep(.22)
    durations=[max(.05,b-a) for a,b in zip(times,times[1:])]+[.35]
    with (out/"frames.concat").open("w") as f:
        for i,dt in enumerate(durations):
            f.write("file 'frames/%03d.png'\nduration %.6f\n"%(i,dt))
        f.write("file 'frames/011.png'\n")
    print("SAMPLED_CAPTURE",len(times),"frames",round(sum(durations),3),"seconds",flush=True)

    script("document.getElementById('pause').click();return true");wait("return !document.getElementById('overlay').hidden")
    t=script("return document.getElementById('timer').textContent");time.sleep(1.2)
    if t!=script("return document.getElementById('timer').textContent"):raise RuntimeError("Pause timer advanced")
    shot("visual-v2-paused.png")
    script("document.getElementById('start').click();return true");wait("return document.getElementById('overlay').hidden")
    script("document.getElementById('settings').click();return true");wait("return document.getElementById('controls').open")
    shot("visual-v2-controls.png")
    print("PASS startup, actual browser match, keyboard action state change, pause/resume and settings",flush=True)
except Exception as e:
    print("FAIL",repr(e),flush=True);traceback.print_exc()
    sys.exit(1)
finally:
    if sid:
        try:request("DELETE","/session/"+sid,timeout=5)
        except:pass
