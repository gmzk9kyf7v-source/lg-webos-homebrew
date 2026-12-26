#!/usr/bin/env python3
"""Offline Chromium tests. Real webOS injection/HTTP behavior requires the television."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent
PORTAL='https://epictvparaiphone.top/iphone/'
PROFILE='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.3 Safari/605.1.15'
HTML='''<!doctype html><html><head><meta charset="utf-8"></head><body>
<div class="velo centro bloqueo" id="install">Guárdala como app</div>
<div class="velo centro bloqueo" id="other">Confirmar cierre de sesión</div>
<div style="height:1300px"></div><video style="width:640px;height:360px" id="player"></video>
<script>window.atStart={ua:navigator.userAgent,standalone:navigator.standalone,display:matchMedia('(display-mode: standalone)').matches,wide:matchMedia('(min-width: 1000px)').matches};</script>
</body></html>'''
count=0
def check(label, assertion):
 global count
 assert assertion,label
 count+=1
 print('PASS',label)
with sync_playwright() as pw:
 browser=pw.chromium.launch(headless=True,args=['--no-sandbox'],**({} if os.environ.get('EPIC_TEST_BROWSER')=='playwright' else {'executable_path':os.environ.get('EPIC_TEST_BROWSER','/usr/bin/chromium')}))
 for profile in [None, PROFILE]:
  ctx=browser.new_context(viewport={'width':1920,'height':1080},**({'user_agent':profile} if profile else {}))
  ctx.add_init_script(path=ROOT/'webOSUserScripts/userScript.js')
  headers=[]
  def respond(route):
   headers.append(route.request.headers.get('user-agent'))
   route.fulfill(status=200,content_type='text/html; charset=utf-8',body=HTML)
  ctx.route('https://epictvparaiphone.top/**',respond)
  ctx.route('https://example.test/**',lambda route:route.fulfill(status=200,content_type='text/html; charset=utf-8',body=HTML))
  p=ctx.new_page()
  errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
  p.goto(PORTAL)
  check('native/custom HTTP distinct from JS',headers[0]==PROFILE if profile else headers[0]!=PROFILE)
  check('JS UA before page script',p.evaluate('atStart.ua')==PROFILE)
  check('standalone before page script',p.evaluate('atStart.standalone') is True)
  check('standalone media query',p.evaluate('atStart.display') is True)
  check('desktop viewport and media unchanged',p.evaluate('atStart.wide && innerWidth===1920 && innerHeight===1080'))
  p.wait_for_function("getComputedStyle(document.getElementById('install')).display === 'none'",timeout=6000)
  check('unrelated dialog stays visible',p.locator('#other').is_visible())
  p.evaluate("document.getElementById('install').style.display='block'")
  p.wait_for_function("getComputedStyle(document.getElementById('install')).display === 'none'",timeout=6000)
  check('notice restyled again hidden',p.locator('#install').is_hidden())
  p.evaluate("document.body.insertAdjacentHTML('beforeend','<div id=again class=\"velo centro bloqueo\">Abrir como app web</div>')")
  p.wait_for_function("getComputedStyle(document.getElementById('again')).display === 'none'",timeout=6000)
  check('new notice hidden',p.locator('#again').is_hidden())
  p.evaluate("document.getElementById('again').textContent='Confirmar cierre de sesión'")
  p.locator('#again').wait_for(state='visible',timeout=6000)
  check('reused notice restores ordinary dialog',p.locator('#again').is_visible())
  p.evaluate("let n=document.getElementById('again');n.style.display='grid';n.textContent='Guárdala'+String.fromCharCode(10)+'como app';")
  p.locator('#again').wait_for(state='hidden',timeout=6000)
  check('multiline notice text recognized',p.locator('#again').is_hidden())
  p.evaluate("document.getElementById('again').className='dialog'")
  p.locator('#again').wait_for(state='visible',timeout=6000)
  check('class removal restores original inline display',p.evaluate("document.getElementById('again').style.display")=='grid')
  p.evaluate("document.getElementById('again').className='velo centro bloqueo'")
  p.locator('#again').wait_for(state='hidden',timeout=6000)
  p.evaluate("window.oldDialog=document.getElementById('again');window.oldDialog.remove()")
  p.wait_for_function("oldDialog.style.display==='grid'",timeout=6000)
  check('detached notice releases inline style',p.evaluate("oldDialog.style.display")=='grid')
  p.evaluate("oldDialog.textContent='Confirmar salida';document.body.appendChild(oldDialog)")
  check('reinserted ordinary dialog stays visible',p.locator('#again').is_visible())

  p.evaluate("window.dispatchEvent(new Event('resize')); document.dispatchEvent(new KeyboardEvent('keydown',{keyCode:406,bubbles:true}))")
  check('diagnostic accessible',p.get_by_role('status').is_visible())
  check('diagnostic records origin UA',('sí' if profile else 'no') in p.get_by_role('status').inner_text())
  p.evaluate("document.dispatchEvent(new KeyboardEvent('keydown',{keyCode:461,bubbles:true}))")
  check('Back closes diagnosis',p.get_by_role('status').count()==0)
  p.evaluate("document.dispatchEvent(new KeyboardEvent('keydown',{keyCode:406,bubbles:true}));document.querySelector('[role=status]').remove()")
  check('Back not consumed when site removed diagnosis',p.evaluate("document.dispatchEvent(new KeyboardEvent('keydown',{keyCode:461,bubbles:true,cancelable:true}))"))
  p.evaluate("""let v=document.getElementById('player');Object.defineProperties(v,{paused:{get:()=>false},ended:{get:()=>false},videoWidth:{get:()=>1280},videoHeight:{get:()=>720}});document.dispatchEvent(new KeyboardEvent('keydown',{keyCode:405,bubbles:true}))""")
  check('yellow centers offscreen playing video',p.locator('#player').bounding_box()['y'] <1080)
  check('yellow not consumed when video is visible',p.evaluate("document.dispatchEvent(new KeyboardEvent('keydown',{keyCode:405,bubbles:true,cancelable:true}))"))
  check('no JS errors',not errors)
  p.goto('https://example.test/')
  check('no injection on foreign origin',p.locator('#install').is_visible() and p.evaluate('atStart.standalone') is None)
  ctx.close()
 ctx=browser.new_context(viewport={'width':1920,'height':1080})
 ctx.route('https://epictvparaiphone.top/**',lambda route:route.fulfill(status=200,body='portal fixture'))
 p=ctx.new_page();p.goto((ROOT/'index.html').as_uri())
 p.get_by_role('button',name='Diagnóstico').click()
 p.wait_for_timeout(3250)
 check('diagnostics cancel auto navigation',p.url.startswith('file:') and p.locator('#report').is_visible())
 p.get_by_role('button',name='Abrir ahora').click()
 p.wait_for_url(PORTAL);check('manual opens direct top-level HTTPS',p.url==PORTAL)
 p.goto((ROOT/'index.html').as_uri());p.keyboard.press('ArrowRight');p.wait_for_timeout(3250)
 check('arrow navigation cancels countdown',p.url.startswith('file:'))
 p.goto((ROOT/'index.html').as_uri());p.wait_for_url(PORTAL,timeout=6000)
 check('default startup opens direct',p.url==PORTAL)
 browser.close()
print('TOTAL',count,'PASS')
