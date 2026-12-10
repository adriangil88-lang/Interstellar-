import sys,asyncio
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':393,'height':852},device_scale_factor=2,has_touch=True)
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto('file:///home/claude/game/dist/interstellar.html'); pg.wait_for_timeout(800)
    pg.screenshot(path='/home/claude/x/v/ui0.png')
    pg.select_option('#np','1'); pg.wait_for_timeout(200)
    pg.click('#go'); pg.wait_for_timeout(1500)
    pg.screenshot(path='/home/claude/x/v/ui1.png')
    # avanzar unas decisiones
    for i in range(6):
        try:
            if pg.locator('#ok').count(): pg.click('#ok')
            elif pg.locator('#sheet .opt').count(): pg.locator('#sheet .opt').first.click()
            pg.wait_for_timeout(300)
        except Exception as e: errs.append('click '+str(e)); break
    pg.screenshot(path='/home/claude/x/v/ui2.png')
    for t in ['ship','mats','market']:
        pg.click('#tabs button[data-t=%s]'%t); pg.wait_for_timeout(500); pg.screenshot(path='/home/claude/x/v/ui_%s.png'%t)
    print('errores:',errs[:8])
    b.close()
