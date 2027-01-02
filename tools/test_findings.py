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
    page.fill('#appeal','В квартире холодно. В подъезде не убирают.')
    page.evaluate("""() => {
      for (const [id, fact] of [[1,'Акт замера фиксирует отклонение.'], [3,'Журнал подтверждает уборку.']]) {
        addMaterial('Внутренняя запись','Документ '+id);
        const e=materialEntries.at(-1);
        e.issue.value=String(id);
        e.statement.value=fact;
        e.statement.dispatchEvent(new Event('input',{bubbles:true}));
        e.confirm.click();
      }
    }""")
    page.click('#findingsOpen')
    for topic, outcome, action, reason, detail in [
        ('1','yes','taken','Температура ниже установленной нормы.','Произведён перерасчёт.'),
        ('3','no','none','График уборки соблюдён.','Основания для вмешательства отсутствуют.')]:
        page.select_option('#reviewIssue',topic)
        page.select_option('#reviewBody select[aria-label="Предварительная оценка"]','finding')
        checks=page.locator('#reviewBody input[type=checkbox]')
        for i in range(checks.count()-1):
            checks.nth(i).check()
        page.select_option('#finding-outcome',outcome)
        page.fill('#finding-reason',reason)
        page.select_option('#finding-action',action)
        assert checks.last.is_disabled()
        page.fill('#finding-detail',detail)
        checks.last.check()
    page.click('#reviewReturn')
    page.click('#make')
    text=page.input_value('#draft')
    for part in ['Акт замера фиксирует отклонение.', 'Журнал подтверждает уборку.', 'отопления подтвердился.', 'уборки подъезда не нашёл подтверждения', 'Произведён перерасчёт.', 'Меры реагирования не принимались.']:
        assert text.count(part)==1,(part,text)
    assert 'Внутренняя запись' not in text
    page.click('#reviewNav')
    page.select_option('#finding-outcome','partly')
    assert page.is_disabled('#save')
    page.click('#reviewReturn')
    page.click('#make')
    assert 'Завершите' in page.inner_text('#error')
    assert page.evaluate("""() => data.every((d,i)=>findingText(i,{outcome:'partly',reason:'Причина',action:'none',detail:'Оценка'},['Источник']).includes('подтвердился частично.'))""")
    assert not errors,errors
    print('Findings OK')
    page.click('#reviewNav')
    page.select_option('#reviewIssue','3')
    page.select_option('#scenario','done')
    page.fill('#case-period','март 2026 года')
    page.fill('#finding-reason','')
    checks=page.locator('#reviewBody input[type=checkbox]')
    assert checks.last.is_disabled()  # partial finding needs a specific explanation
    page.select_option('#finding-outcome','no')
    checks.last.check()
    page.click('#reviewReturn')
    page.click('#make')
    text=page.input_value('#draft')
    assert 'Проверенный период — март 2026 года.' in text
    assert 'отклонений от установленного объёма и сроков не выявлено' in text
    assert 'График уборки соблюдён.' not in text
    assert page.evaluate("""() => {
      const amount=(charged,expected)=>scenarioText(41,{scenario:"amount",period:"март",charged,expected});
      return amount("100,20","99.99").includes("0,21 руб.") &&
        amount("0","0").includes("Расхождений") && amount("0","1").includes("ниже") &&
        !amount("1,234","0") && !amount("-1","0") && !amount("","0") &&
        !scenarioText(3,{scenario:"twice",period:"март"}) &&
        data.every((d,i)=>Object.keys(scenarioOptions(i)).every(scenario=>
          scenarioText(i,{scenario,period:"март",charged:"1",expected:"0"}).includes("март")));
    }""")
    page.click('#reviewNav')
    page.select_option('#scenario','')
    assert page.is_disabled('#save')
    assert not errors,errors
    print('Scenarios OK')
