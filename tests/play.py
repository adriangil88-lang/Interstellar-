import random
from playwright.sync_api import sync_playwright
random.seed(3)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':393,'height':852},device_scale_factor=1,has_touch=True)
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/game/dist/interstellar.html'); pg.wait_for_timeout(500)
    pg.select_option('#np','2'); pg.click('#go'); pg.wait_for_timeout(800)
    n=0
    for i in range(400):
        try:
            if pg.locator('#ok').count(): pg.click('#ok',timeout=2000)
            elif pg.locator('#hok').count(): pg.click('#hok',timeout=2000)
            elif pg.locator('#sheet .opt').count():
                k=pg.locator('#sheet .opt').count(); q=pg.locator('#sheet .pr').inner_text()[:50]
                kind=q
                idx=0 if ('descart' in q.lower() or 'jettison' in q.lower() or 'Oort' in q or 'Fryby' in q) else random.randrange(k)
                pg.locator('#sheet .opt').nth(idx).click(timeout=2000); n+=1
            else: break
        except Exception as e: errs.append('click:'+str(e)[:120]); break
        pg.wait_for_timeout(40)
        if errs: break
    print('clics',n,'errores',errs[:5]); pg.screenshot(path='/home/claude/x/v/play.png')
    print(pg.locator('#top').inner_text())
    b.close()
