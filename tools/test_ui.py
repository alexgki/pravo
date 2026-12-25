"""Run from project root with Playwright and Chromium installed."""
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(5000)
    page.set_content(Path('index.html').read_text())
    for i in range(4):
        page.locator('.example').nth(i).click()
        assert page.evaluate('i=>detect().length===1 && detect()[0]===data[i]',i)
        page.click('#make')
        assert page.input_value('#draft') and page.locator('#links a').count()
    page.click('nav button:nth-of-type(2)')
    page.fill('#query','Статья 36. Право собственности')
    page.wait_for_timeout(500)
    assert page.locator('#list summary').count()>=1
    page.click('nav button:nth-of-type(3)')
    assert page.locator('#list summary').count()>=6
    page.fill('#query','независимо от факта пользования')
    page.wait_for_timeout(500)
    page.locator('#list summary').first.click()
    page.get_by_text('12. Наниматели',exact=False).first.wait_for()
    page.set_viewport_size(dict(width=360,height=800))
    assert page.evaluate('document.body.scrollWidth')<=360
    assert not errors,errors
    print('OK')
    page.click('#guide')
    assert page.locator('#list details').count()==30
    page.click('#filters button:last-child')
    assert page.locator('#list details').count()==9
    page.click('#filters button:nth-child(3)')
    assert page.locator('#list details').count()==13
    assert page.evaluate('document.body.scrollWidth')<=360
    page.click('nav button:first-of-type')
    page.select_option('#group','3')
    assert page.locator('.example:visible').count()==4
    failures=page.evaluate("""()=>data.flatMap((d,i)=>{
      choose(i);
      const matches=detect();
      $('make').click();
      return matches.length===1 && matches[0]===d && !$('result').hidden &&
      $('draft').value.includes(d[5]) && $('links').querySelector('a') ? []:[d[0]]
    })""")
    assert not failures,failures
    page.fill('#appeal','Пахнет газом')
    assert page.is_visible('#danger')
    assert not errors,errors
    print('Topics and guidance OK')
