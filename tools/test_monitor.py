"""Run from project root with Playwright and Chromium installed."""
import os, shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=None if os.getenv('CI') else shutil.which('chromium'))
    page = browser.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(5000)
    page.route('https://app.test/vendor/fflate.js',lambda route:route.fulfill(path='vendor/fflate.js',content_type='application/javascript'))
    page.set_content(Path('index.html').read_text().replace('<meta charset="utf-8">','<meta charset="utf-8"><base href="https://app.test/">'))
    page.set_viewport_size(dict(width=390,height=844))
    page.clock.set_fixed_time("2026-06-02T12:00:00Z")
    page.fill('#appeal','В ГИС ЖКХ управляющей организацией не размещен отчет о выполнении договора управления.')
    assert page.evaluate('analyse().some(r=>r.id===30)')
    page.click('#make')
    assert 'результат мониторинга' in page.inner_text('#error')
    page.fill('#gisYear','2025')
    page.fill('#gisDate','2026-03-31')
    page.select_option('#gisResult','absent')
    page.select_option('#gisResponse','issued')
    page.fill('#gisIssued','2026-04-04')
    page.fill('#gisNumber','12/А')
    page.click('#make')
    assert 'первый квартал' in page.inner_text('#error')
    page.fill('#gisDate','2026-04-02')
    page.click('#make')
    draft=page.input_value('#draft')
    print(draft)
    assert all(t in draft for t in ['частью 10.1 статьи 161','02.04.2026','не размещён','части 1 статьи 8','части 1 статьи 49','04.04.2026 № 12/А','довод об отсутствии отчёта в ГИС ЖКХ подтвердился'])
    page.click('#incoming')
    page.select_option('#gisResult','posted')
    assert page.is_disabled('#save')
    page.click('#make')
    draft=page.input_value('#draft')
    assert 'не подтвердился' in draft and 'предостережение' not in draft and '12/А' not in draft
    page.click('#incoming')
    page.select_option('#tone',index=0)
    page.select_option('#gisResult','absent')
    page.select_option('#gisResponse','none')
    page.fill('#gisDate','2026-03-31')
    page.click('#make')
    draft=page.input_value('#draft')
    assert 'ещё не истёк' in draft and 'предостережение' not in draft
    page.click('#incoming')
    page.fill('#appeal','Нет отопления.')
    assert page.is_hidden('#gisCheck') and not page.input_value('#gisYear')
    assert not errors,errors
