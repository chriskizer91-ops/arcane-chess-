#!/usr/bin/env python3
"""stage.py : test helper. Builds the game in "stage" mode (the test drives the clock, frames are drawn only
when asked for) and gives small helpers to set up a position, play a move, step time and take pictures.

    from stage import Stage
    with Stage() as st:
        st.setup({36: 1, 27: -1, 60: 6, 4: -6})      # square -> piece code (negative = black)
        st.move(36, 27)                               # start a move (does not wait)
        frames = st.film(2.0, every=0.1)              # step 2 s of game time, one picture every 0.1 s
        st.sheet(frames, 'pawn_attack.jpg', cols=5)

Squares: 0 = a8 (black's left rook corner) ... 63 = h1.  Pieces: 1 pawn 2 knight 3 bishop 4 rook 5 queen 6 king
7 arcane rook 8 arcane bishop 9 arcane queen.
Needs: playwright, Pillow, Google Chrome at /usr/bin/google-chrome (set CHROME to change)."""
import os, sys, subprocess, base64, io, tempfile, json
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.dirname(HERE); ROOT = os.path.dirname(SRC)
STEPS = ['1_ui', '2_modes', '3_extras', '4_look', '5_texpack', '6_glow', '7_polish', '8_motion']

def build(dst=None, stage=True):
    """run every step in src/steps that exists, then splice the pieces in. Returns the path of the test page."""
    dst = dst or os.path.join(ROOT, '_stage.html'); t = tempfile.mkdtemp(); cur = os.path.join(SRC, 'original', 'index.html')
    for i, n in enumerate(STEPS):
        p = os.path.join(SRC, 'steps', n + '.py')
        if not os.path.exists(p): continue
        nxt = os.path.join(t, f'{i}.html'); a = [sys.executable, p, cur, nxt]
        if n == '5_texpack': os.makedirs(os.path.join(t, 'tex'), exist_ok=True); a.append(os.path.join(t, 'tex'))
        subprocess.run(a, check=True, capture_output=True, cwd=SRC); cur = nxt
    env = dict(os.environ, PIECES_DIR=os.path.join(SRC, 'pieces'), VENDOR='src/tools/vendor/')
    subprocess.run([sys.executable, os.path.join(HERE, 'splice.py'), cur, dst] + (['--stage'] if stage else []), check=True, capture_output=True, env=env)
    return dst

class Stage:
    def __init__(self, w=640, h=480, page=None, cine=True, rules=2, mobile=False, hashv='#nocard-stage', settings=None):
        self.w, self.h, self.page_path, self.cine, self.rules, self.mobile, self.hashv = w, h, page, cine, rules, mobile, hashv
        self.settings = settings or {}
    def __enter__(self):
        from playwright.sync_api import sync_playwright
        self.page_path = self.page_path or build()
        self._p = sync_playwright().start()
        self.b = self._p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), chromium_sandbox=True,
                                         args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'])
        ctx = self.b.new_context(viewport={'width': self.w, 'height': self.h}, is_mobile=self.mobile, has_touch=self.mobile)
        self.pg = ctx.new_page(); self.errors = []
        self.pg.on('pageerror', lambda e: self.errors.append('PAGEERR ' + str(e)[:400]))
        self.pg.on('console', lambda m: m.type == 'error' and self.errors.append(m.text[:300]))
        s = dict(gv=2, gfx='high', cine=self.cine, sound=False, rules=self.rules, mode='pvp', speed='normal', tips=False); s.update(self.settings)
        self.pg.add_init_script("try{localStorage.setItem('arcaneChess3d',%s)}catch(e){}" % json.dumps(json.dumps(s)))
        self.pg.goto('file://' + self.page_path + self.hashv)
        self.pg.wait_for_function("window.DBG&&DBG.KIT&&DBG.KIT.TXON.value===1", timeout=120000)
        self.pg.wait_for_timeout(900); self.run(1.2)
        self.pg.add_style_tag(content='.hud,.evalbar,.vhint,#tip{display:none!important}')
        return self
    def __exit__(self, *a):
        self.b.close(); self._p.stop()
    def js(self, code): return self.pg.evaluate(code)
    def run(self, sec, dt=1/30): self.pg.evaluate(f"DBG.run({sec},{dt})")
    def shot(self):
        d = self.pg.evaluate("DBG.shot()"); return Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGB')
    def page_shot(self, path):
        """whole page including banners and buttons (draws one frame first)"""
        self.pg.evaluate("DBG.shot()"); self.pg.screenshot(path=path)
    def setup(self, pieces, turn=1, **extra):
        b = [0]*64
        for k, v in pieces.items(): b[int(k)] = v
        st = dict(b=b, turn=turn, castle=0, ep=-1, half=0, full=1, caps=[0, 0], aq=0, spells=[7, 7], frozen=-1, rep=[]); st.update(extra)
        self.pg.evaluate("""st=>{const D=DBG;D.newGame();D.tweens.length=0;D.G.load(st);D.S.busy=false;D.S.over=null;D.refreshLegal();D.render();
          D.po.forEach(o=>{if(o){o.userData.anim=0;o.position.y=0;}});D.cam.cw=0;D.cam.theta=D.cam.tTheta;D.cam.phi=D.cam.tPhi;D.cam.rad=D.cam.tRad;}""", st)
        self.pg.wait_for_timeout(600); self.run(.6)
        self.pg.evaluate("DBG.po.forEach(o=>{if(o){o.userData.anim=0;o.position.y=0;}})")
    def move(self, f, t, spell=None):
        """start a move; spell: 1 fireball, 2 frost, 3 blink"""
        return self.pg.evaluate("""([f,t,sp])=>{const D=DBG,m=D.S.legal.find(m=>(m&63)===f&&((m>>6)&63)===t&&((m>>>20)&3)===(sp||0));
          if(!m)return 'no such move';D.playMove(m);return 'ok';}""", [f, t, spell])
    def film(self, sec, every=.1, start=0, dt=1/60):
        frames = []
        if start: self.run(start, dt)
        n = int(round(sec/every))
        for i in range(n):
            self.run(every, dt); frames.append(self.shot())
        return frames
    def until_idle(self, limit=20):
        t = 0
        while t < limit and self.pg.evaluate("DBG.S.busy"):
            self.run(.25); t += .25
        return t
    def look(self, sq, rad=3.2, phi=1.25, theta=0, y=.5):
        """park the normal camera near a square. theta 0 = from white's side (behind white pieces)"""
        self.pg.evaluate(f"(()=>{{const c=DBG.cam,v=DBG.W3({sq});c.target.set(v.x,{y},v.z);c.rad=c.tRad={rad};c.phi=c.tPhi={phi};c.theta=c.tTheta={theta};}})()")
    @staticmethod
    def sheet(frames, path, cols=5, labels=None, scale=1.0):
        from PIL import ImageDraw
        w, h = frames[0].size; w2, h2 = int(w*scale), int(h*scale); rows = (len(frames)+cols-1)//cols
        im = Image.new('RGB', (cols*w2, rows*h2), (20, 20, 24)); d = ImageDraw.Draw(im)
        for i, f in enumerate(frames):
            x, y = (i % cols)*w2, (i//cols)*h2; im.paste(f.resize((w2, h2), Image.LANCZOS) if scale != 1 else f, (x, y))
            if labels: d.text((x+6, y+4), str(labels[i]), fill=(255, 255, 255))
        im.save(path, quality=88); return path
