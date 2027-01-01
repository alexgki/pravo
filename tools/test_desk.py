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
    page.route('https://app.test/',lambda route:route.fulfill(path='index.html',content_type='text/html'))
    page.goto('https://app.test/',timeout=30000)
    page.fill('#appeal','В квартире холодно. Скрытый текст 45872.')
    page.click('#make')
    page.click('#saveMatter')
    page.fill('#caseReg','TEST-01')
    page.fill('#caseDate','2028-02-01')
    assert page.input_value('#caseDue')=='2028-03-02'
    page.select_option('#caseRequest',label='Направлен')
    page.fill('#caseRequestDue','2028-02-14')
    page.select_option('#caseOutcome',label='Нарушение установлено')
    page.click('#caseForm button')
    assert page.is_visible('#desk')
    assert '45872' not in page.evaluate("JSON.stringify(localStorage)")
    assert page.evaluate("addDays('2028-02-28',1)")=='2028-02-29'
    page.click('#deskTabs button:nth-child(2)')
    page.evaluate("monthISO='2028-02';deskPage()")
    assert '14.02.2028' in page.inner_text('#deskRows')
    page.click('#nextMonth')
    assert '02.03.2028' in page.inner_text('#deskRows')
    page.click('#deskTabs button:nth-child(3)')
    assert 'Слабое отопление — 1' in page.inner_text('#deskRows')
    page.click('#deskTabs button:first-child')
    page.click('#registerMatter')
    page.check('#caseTexts')
    page.click('#caseForm button')
    page.reload(timeout=30000)
    page.click('#deskNav')
    page.fill('#deskSearch','нет такого')
    assert not page.locator('#deskRows details').count()
    page.fill('#deskSearch','TEST')
    page.locator('#deskRows summary').first.click()
    assert 'История документов · 2' in page.inner_text('#deskRows')
    page.get_by_text('Открыть в конструкторе',exact=True).click()
    assert '45872' in page.input_value('#appeal')
    assert page.input_value('#reg')=='TEST-01'
    page.fill('#draft','Вторая версия')
    page.click('#saveMatter')
    page.check('#caseTexts')
    page.click('#caseForm button')
    page.locator('#deskRows summary').first.click()
    assert 'История документов · 3' in page.inner_text('#deskRows')
    page.get_by_text('Реквизиты и сроки',exact=True).click()
    page.select_option('#caseState',label='Завершено')
    page.click('#caseForm button')
    assert page.evaluate("pendingDates(listMatters()[0]).length")==0
    page.set_viewport_size(dict(width=360,height=800))
    assert page.evaluate('document.body.scrollWidth')<=360
    page.locator('#deskRows summary').first.click()
    page.once('dialog',lambda msg:msg.accept())
    page.get_by_text('Удалить',exact=True).click()
    assert page.evaluate("listMatters().length")==0
    page.once('dialog',lambda msg:msg.accept())
    page.click('#newMatter')
    for num in ['C1','C2']:
        page.fill('#appeal','В доме нет света.')
        page.click('#saveMatter')
        page.fill('#caseReg',num)
        page.click('#caseForm button')
        if num=='C1':
            page.once('dialog',lambda msg:msg.accept())
            page.click('#newMatter')
    assert page.evaluate('listMatters().length')==2
    page.click('#registerMatter')
    page.fill('#caseReg','C1')
    page.click('#caseForm button')
    assert 'уже есть' in page.inner_text('#caseError')
    page.fill('#caseReg','C2')
    page.evaluate("""()=>{let other=listMatters().find(x=>x.reg==='C2');other.revision='updated';other.owner='other';localStorage.setItem(casePrefix+other.id,JSON.stringify(other))}""")
    page.click('#caseForm button')
    assert 'изменено' in page.inner_text('#caseError')
    assert page.evaluate("listMatters().find(x=>x.reg==='C2').owner")== 'other'
    assert not errors,errors
    print('Local register, privacy, history, deadlines and analytics OK')
