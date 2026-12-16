import urllib.request,json,os,time,base64,sys,traceback
from pathlib import Path
out=Path(sys.argv[1])
base="http://127.0.0.1:4447"
sid=None
def request(method,path,data=None,timeout=20):
    body=json.dumps(data).encode() if data is not None else None
    req=urllib.request.Request(base+path,body,headers={"Content-Type":"application/json"},method=method)
    with urllib.request.urlopen(req,timeout=timeout) as r:
        result=json.load(r)
    return result.get("value",result)
def script(code,args=None):
    return request("POST","/session/"+sid+"/execute/sync",{"script":code,"args":args or []})
def screenshot(name):
    (out/name).write_bytes(base64.b64decode(request("GET","/session/"+sid+"/screenshot")))
    print("SCREENSHOT",name,flush=True)
def wait_for(code,seconds=8):
    end=time.monotonic()+seconds
    while time.monotonic()<end:
        v=script(code)
        if v:return v
        time.sleep(.25)
    raise RuntimeError("wait timed out: "+code)
try:
    caps={"capabilities":{"alwaysMatch":{"browserName":"firefox","acceptInsecureCerts":False,"moz:firefoxOptions":{"binary":os.environ["PREFIX"]+"/bin/firefox","args":["--no-remote"],"prefs":{"browser.shell.checkDefaultBrowser":False,"browser.startup.page":0}}}}}
    session=request("POST","/session",caps,30);sid=session["sessionId"]
    print("SESSION",session["capabilities"].get("browserVersion"),flush=True)
    request("POST","/session/"+sid+"/timeouts",{"script":10000,"pageLoad":30000,"implicit":0})
    request("POST","/session/"+sid+"/url",{"url":"http://127.0.0.1:8189/royale.html"},35)
    print("PAGE",script("return {title:document.title,ready:document.readyState,heading:document.querySelector('#panel-title')?.textContent,disabled:document.querySelector('#start')?.disabled,canvas:[document.querySelector('#game')?.width,document.querySelector('#game')?.height],webgl:!!document.createElement('canvas').getContext('webgl')};"),flush=True)
    screenshot("lobby.png")
    wait_for("return document.getElementById('start')&&!document.getElementById('start').disabled && document.getElementById('panel-title').textContent==='LAST SIGNAL STANDING'")
    script("document.getElementById('start').click();return true")
    wait_for("return document.getElementById('overlay').hidden")
    screenshot("started.png")
    before=script("return {timer:document.getElementById('timer').textContent,hud:document.getElementById('hud0').innerText,alive:document.getElementById('alive').innerText}")
    print("BEFORE",before,flush=True)
    # Actual keyboard events from WebDriver, not fixture state assignments.
    request("POST","/session/"+sid+"/actions",{"actions":[{"type":"key","id":"keyboard","actions":[{"type":"keyDown","value":"w"},{"type":"pause","duration":1000},{"type":"keyUp","value":"w"},{"type":"keyDown","value":" "},{"type":"pause","duration":900},{"type":"keyUp","value":" "}]}]},20)
    request("DELETE","/session/"+sid+"/actions")
    after=script("return {timer:document.getElementById('timer').textContent,hud:document.getElementById('hud0').innerText,alive:document.getElementById('alive').innerText}")
    print("AFTER",after,flush=True);screenshot("combat.png")
    if before["hud"]==after["hud"]:raise RuntimeError("HUD failed to change after keyboard movement/fire")
    script("document.getElementById('pause').click();return true");wait_for("return !document.getElementById('overlay').hidden")
    t=script("return document.getElementById('timer').textContent");time.sleep(1.5)
    if t!=script("return document.getElementById('timer').textContent"):raise RuntimeError("Timer advanced while paused")
    script("document.getElementById('start').click();return true");wait_for("return document.getElementById('overlay').hidden")
    print("PASS startup, local solo input, visible HUD state, pause/resume",flush=True)
except Exception as e:
    print("FAIL",repr(e),flush=True);traceback.print_exc()
    if hasattr(e,"read"):
        try:print(e.read().decode()[:3000],flush=True)
        except:pass
    sys.exit(1)
finally:
    if sid:
        try:request("DELETE","/session/"+sid,timeout=5)
        except:pass
