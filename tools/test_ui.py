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
    assert page.eval_on_selector('#tone','e=>e.selectedIndex')==1
    page.fill('#appeal','Почему я должен платить за лифт?')
    page.click('[data-open="record"]')
    values={'agency':'Жилищная инспекция','subject':'О плате за содержание лифта','greeting':'Уважаемый Иван Иванович','reg':'№ 101','dateIn':'2026-03-03','decision':'Оснований для исключения платы не установлено.','facts':'Изучен договор управления.','action':'Направлено уведомление.','appealOrder':'Пример порядка обжалования','signer':'Начальник отдела'}
    page.click("#record summary")
    for key,value in values.items(): page.fill('#'+key,value)
    page.click('#record .primary')
    page.click('#make')
    text=page.input_value('#draft')
    positions=[text.index(x) for x in ['Жилищная инспекция','О плате','Уважаемый Иван Иванович!','03.03.2026 за № 101','Изучен договор','В пункте 12','«Наниматели','Расходы на техническое обслуживание','Правовые основания','Направлено уведомление','Порядок обжалования','Оснований','Начальник отдела']]
    assert positions==sorted(positions)
    for draft in (text,page.evaluate("reply(data[0],false)")):
        assert "Применительно к поставленному вопросу" not in draft
        assert "Количество поездок" not in draft
        assert "техническое обслуживание и текущий ремонт лифта" in draft
    assert "пользуется он лифтом или нет" in page.evaluate("reply(data[0],false)")
    assert "Если Вы живёте" not in text and "в силу прямого указания закона" in text
    assert 'В силу части 1 статьи 39' in text and 'текущий ремонт' in text and 'первом этаже' in text
    assert page.evaluate("""()=>data.every((d,i)=>[false,true].every(style=>{
        const text=reply(d,style);
        const point=courtPoint(i);
        if(point && (!courtExcerpt(point)||!text.includes('«'+courtExcerpt(point).slice(0,-1)+'».')||!(style && point===12 || text.includes(courtMeaning[point]))))return false;
        return !!conclusions[d[0]] && text.endsWith(((style && formalResults[i]) || conclusions[d[0]]).slice(1)) && explanationsByTopic[d[0]] && text.includes(style?applicationFor(i):explanationsByTopic[d[0]]) && !text.toLowerCase().includes("само по себе")
    }))""")
    page.click('#clearBtn')
    page.click('nav button:nth-of-type(4)')
    page.locator('#list summary').first.click()
    assert 'Правовые основания' in page.inner_text('#list details:first-child')
    page.select_option('#sampleTone',index=1)
    assert 'Здравствуйте!' in page.locator('#list details p').first.text_content()
    page.click('nav button:first-of-type')
    page.select_option('#tone',index=0)
    for i in range(4):
        page.click('[data-open="samples"]')
        page.locator('.example').nth(i).click()
        assert page.evaluate('i=>detect().includes(data[i])',i)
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
    assert page.locator('.guideMenu button').count()==68
    assert page.evaluate('document.body.scrollWidth')<=360
    assert page.evaluate("""()=>[...document.querySelectorAll('.guideMenu button')].every((b,i)=>{
        b.click();
        const reader=document.querySelector('.guideReader');
        return reader.querySelector('h2').textContent===guideTopics[i][0] &&
          reader.innerText.includes(applicationFor(i)) && reader.querySelector('a') && !reader.innerText.includes('undefined')
    })""")
    page.fill('#query','лифт первом')
    page.wait_for_function("document.querySelectorAll('.guideMenu button').length===1")
    assert 'первом этаже' in page.inner_text('.guideReader')
    page.get_by_role('button',name='Сбросить').click()
    page.select_option('#filters select','7')
    assert page.locator('.guideMenu button').count()==4
    page.get_by_role('button',name='Сбросить').click()
    page.click('#filters button:nth-child(2)')
    assert page.locator('#list details').count()==30
    page.click('#filters button:last-child')
    assert page.locator('#list details').count()==9
    page.click('#filters button:nth-child(4)')
    assert page.locator('#list details').count()==13
    assert page.evaluate('document.body.scrollWidth')<=360
    page.click('nav button:first-of-type')
    page.click("#incoming")
    page.click('[data-open="samples"]')
    page.select_option('#group' ,'3')
    assert page.locator('.example:visible').count()==4
    page.evaluate("document.getElementById('samples').close()")
    failures=page.evaluate("""()=>data.flatMap((d,i)=>{
      choose(i);
      const matches=detect();
      $('make').click();
      return matches.includes(d) && matches.length===(i===1?2:1) && !$('result').hidden &&
      $('draft').value.includes(d[5]) && $('links').querySelector('a') ? []:[d[0]]
    })""")
    assert not failures,failures
    page.click('#incoming')
    page.fill('#appeal','Пахнет газом')
    assert page.is_visible('#danger')
    assert not errors,errors
    print('Topics and guidance OK')

    page.fill('#appeal','В ГИС ЖХК нет квитанции. Перерасчёт платы за жилищные и коммунальные услуги. Начисление платы КР на СОИ.')
    assert page.evaluate('detect().map(d=>categories[data.indexOf(d)])')==[7,8,8,9]
    page.select_option('#tone',index=1)
    page.click('#make')
    draft=page.input_value('#draft')
    assert all(x in draft for x in ('209-ФЗ','354','491','29(1)')) and 'undefined' not in draft
    assert page.evaluate('official.length===data.length && data.length===68')
    assert not errors,errors
    print('New directions OK')

    assert page.is_visible('#draft') and not page.is_visible('#appeal')
    page.click('#incoming')
    page.fill('#appeal','В январе было холодно. В феврале снова холодно, прошу провести проверку и выдать предписание. Как получить перерасчёт? Где архив?')
    assert len(page.evaluate("parts()"))==2
    assert page.locator('.issue').count()==0
    page.click('#make')
    assert 'не распознана' in page.inner_text('#basis')
    assert page.evaluate('document.body.scrollWidth')<=360
    page.set_viewport_size(dict(width=1366,height=768))
    assert page.is_visible('#appeal') and page.is_visible('#draft')
    page.fill('#appeal',('В квартире холодно. Батареи холодные. Как получить перерасчёт?\n'*300))
    page.select_option('#tone',index=0)
    page.click('#make')
    assert page.input_value('#draft').count("Для проверки качества отопления")==1
    assert page.evaluate("document.querySelector('#make').getBoundingClientRect().bottom")<=768
    print(page.evaluate("document.body.scrollHeight"))
    assert not errors,errors
    print("Compact layout OK")

    assert page.evaluate("""() => data.every((_,id)=>reasoningRules.some(r=>r.ids.includes(id)&&r.legal&&r.plain))""")
    page.fill('#appeal','Администрация назначила временную управляющую организацию. Как вносится запись в реестр лицензий?')
    page.click('#make')
    assert '31 Обзора' in page.input_value('#draft')
    assert 'необходимо надлежащее решение собственников' not in page.input_value('#draft')
    page.fill('#appeal','В подъезде не убирают. Как проверить качество уборки без председателя совета дома?')
    page.click('#make')
    assert 'АКПИ14-1289' in page.input_value('#draft')
    assert page.evaluate("""() => {
      const both=composeLetter([3,38],true,{passages:new Map([[3,['контроль']],[38,['контроль']]])});
      return both.split('АКПИ14-1289').length===2 &&
        both.split(relevantRules(3)[0].legal).length===2 &&
        !composeLetter([28],false,{passages:new Map([[28,['Смена УК по решению собрания']]])}).includes('31 Обзора') &&
        !composeLetter([0],true).includes("отдельной строкой") &&
        composeLetter([0],true,{passages:new Map([[0,['лифт отдельной строкой']]])}).includes(relevantRules(0)[0].legal) &&
        composeLetter([0],false).includes(relevantRules(0)[0].plain)
    }""")
    assert not errors,errors
    print('Reasoning OK')

    for query,expected,phrases in [
        ('В квартире всего 15 °C. Как это зафиксировать? Как сделать перерасчёт?', [1,39], ['15 °C','результат замера','Снижение платы за отопление']),
        ('В подъезде не убирают. В квартире холодно. Прошу сделать перерасчёт.', [1,3,38,39], ['стоимость уборки','Снижение платы за отопление']),
        ('Отключили свет за долги. Погасил долг, когда включат?', [54,55], ['20 дней','двух календарных дней']),
        ('Купил квартиру. Обязан ли я погашать долг прежнего владельца?', [53], ['капитальный ремонт']),
        ('В квартире холодно. Перерасчёт не нужен.', [1], ['отоплен']),
        ('На фасаде рекламный щит. Во дворе сломаны качели.', [59,61], ['реклам','площадки']),
    ]:
        page.fill('#appeal',query)
        page.click('#make')
        assert page.evaluate('detect().map(d=>data.indexOf(d))')==expected,query
        assert 'не распознана' not in page.inner_text('#basis'),query
        assert all(p in page.input_value('#draft') for p in phrases),query
    assert not errors,errors
    print('Context OK')
    for query, phrases in [
        ('В подъезде не убирают. В квартире холодно. Прошу провести проверку.', ['По уборке сравнивают','При оценке отопления']),
        ('Соседи сверху затопили квартиру. В какой срок составят акт?', ['12 часов','вине соседа']),
        ('Как опломбировать новый счётчик воды? Это бесплатно?', ['производится без взимания платы','без взимания платы с потребителя','нарушили пломбу']),
    ]:
        page.fill('#appeal',query)
        page.select_option('#tone',index=1)
        page.click('#make')
        assert all(page.input_value('#draft').count(x)==1 for x in phrases),query
        assert 'не распознана' not in page.inner_text('#basis'),query
    print('Shared requests OK')
    page.click('#requestsNav')
    assert page.is_visible('#plan') and not page.is_visible('#result')
    assert page.evaluate('data.every((_,i)=>inquiryRules.has(i))')
    page.fill('#appeal','В квартире холодно. Звонила диспетчеру. Прошу сделать перерасчёт. В подъезде не убирают.')
    page.wait_for_selector('#needs h3')
    page.wait_for_function("document.querySelector('#needs').innerText.includes('График уборки')")
    plan=page.evaluate('planText()')
    assert all(x in plan for x in ['Акты замеров','журнала обращений','График уборки','расчёт её изменения'])
    page.locator('#needs input').first.uncheck()
    assert 'Акты замеров' not in page.evaluate('planText()')
    page.click('#returnEditor')
    page.click('#requestsNav')
    assert not page.locator('#needs input').first.is_checked()
    page.set_viewport_size(dict(width=360,height=800))
    assert page.evaluate('document.body.scrollWidth')<=360
    page.click('#clearBtn')
    assert page.is_disabled('#copyPlan') and page.is_visible('#plan')
    page.fill('#appeal','Где архив?')
    page.wait_for_selector('#needs summary')
    assert page.is_disabled('#exportPlan')
    assert not errors,errors
    print('Inquiries OK')
    page.click('#returnEditor')
    page.set_viewport_size(dict(width=1366,height=768))
    page.select_option('#tone',index=1)
    page.fill('#appeal','Прошу обязать управляющую организацию указывать показания ОДПУ в платёжных документах и счетах-фактурах. Обязательно ли подписывать акт сверки?')
    page.click('#make')
    draft=page.input_value('#draft')
    assert all(x in draft for x in ('В отношении требования','29(4)','пункта 69','Пунктом 34','трёх рабочих дней','43/пр','акта сверки','Таким образом,')),draft
    assert '01-26-МКД' not in draft and 'само по себе' not in draft.lower()
    page.fill('#appeal','Должны ли быть показания ОДПУ в квитанции?')
    page.click('#make')
    assert 'счёте-фактуре' not in page.input_value('#draft')
    assert page.evaluate('matters.length===data.length')
    assert not errors,errors
    print('Formal letters OK')
    original=page.input_value('#draft')
    page.click('#guide')
    page.get_by_role('button',name='По обращению · 1',exact=True).click()
    assert page.locator('.guideMenu button').count()==1
    assert 'ОДПУ' in page.inner_text('.guideReader h2')
    page.click('nav button:first-of-type')
    assert original==page.input_value('#draft')
    assert not errors,errors
    print('Question filters OK')
    page.fill('#appeal','В квартире холодно.')
    page.click('#materialButton')
    page.set_input_files('#materialFiles',dict(name='private.txt',mimeType='text/plain',buffer='Внутренняя запись 12345'.encode()))
    page.wait_for_selector('#materialList details')
    assert page.input_value('#appeal')=='В квартире холодно.'
    assert page.input_value('#materialList select')=='1'
    assert page.is_disabled('#materialList input[type=checkbox]')
    fact='Согласно акту от 12 января температура составила 16 градусов.'
    page.locator('#materialList textarea').last.fill(fact)
    def generate_after_material():
        page.locator('#materials .link').first.click()
        page.click('#make')
        text=page.input_value('#draft')
        assert 'private.txt' not in text and '12345' not in text
        return text
    assert fact not in generate_after_material()
    page.click('#materialButton')
    page.check('#materialList input[type=checkbox]')
    assert generate_after_material().count(fact)==1
    page.click('#materialButton')
    page.locator('#materialList textarea').first.fill('Изменённый акт')
    assert not page.is_checked('#materialList input[type=checkbox]')
    assert page.is_disabled("#word")
    page.check('#materialList input[type=checkbox]')
    page.locator('#materials .link').first.click()
    page.fill('#appeal','Течёт крыша.')
    page.click('#make')
    assert fact not in page.input_value('#draft')
    page.once('dialog',lambda dialog:dialog.accept())
    page.click('#clearBtn')
    assert page.locator('#materialList details').count()==0
    assert not errors,errors
    print('Materials OK')

    page.fill('#appeal','В квартире холодно. Температура воздуха в комнате 15 °C. В подъезде не убирают.')
    page.click('#materialButton')
    page.set_input_files('#materialFiles',dict(name='private.txt',mimeType='text/plain',buffer='Внутренняя запись 12345. Температура воздуха в комнате 20,5 °С.'.encode()))
    page.wait_for_selector('.comparison .divergence')
    assert page.input_value('#materialList select')=='1'
    page.click('.comparison section button')
    suggestion=page.locator('#materialList textarea').last.input_value()
    assert '15 °C' in suggestion and '20,5 °C' in suggestion
    assert suggestion not in generate_after_material()
    page.click('#materialButton')
    page.check('#materialList input[type=checkbox]')
    assert suggestion in generate_after_material()
    page.click('#materialButton')
    page.locator('#materialList textarea').first.fill('В комнате температура воздуха 15,0 градусов.')
    page.wait_for_selector('.comparison section')
    assert page.locator('.comparison .divergence').count()==0
    assert not page.locator('#materialList textarea').last.input_value()
    assert not page.is_checked('#materialList input[type=checkbox]')
    assert page.evaluate("""()=>{
      const values=(text,id)=>[...extractIndicators(evidenceUnits(text,[id]),id,comparisonIndicators.find(c=>c.ids.includes(id))).keys()];
      return values('Температура горячей воды 42 °C',1).length===0 &&
        values('Температура воздуха по нормативу не менее 18 °C',1).length===0 &&
        values('Уборка подъезда не выполнена',3)[0]==='не выполнена' &&
        values('Лифт работает',4)[0]==='работает' &&
        values('С крыши течёт вода. Выявлена протечка кровли',2)[0]==='выявлена' &&
        values('Площадь квартиры 56,3 м²',44)[0]==='56,3 м²' &&
        values('Начислено за лифт 250 руб.',0)[0]==='250 руб.'
    }""")
    assert not errors,errors
    print('Comparison OK')
    page.locator('#materials .link').first.click()
    page.click('#reviewNav')
    assert page.locator('#reviewIssue option').count()==2
    page.select_option('#reviewIssue','1')
    page.select_option('#reviewBody select','concern')
    page.locator('#reviewBody textarea').fill('Контрольный вывод по отоплению.')
    include=page.locator('#reviewBody input').last
    assert include.is_disabled()
    page.click('#reviewDocuments')
    page.locator('#materialList textarea').first.fill('Температура воздуха в комнате 20 °C.')
    page.wait_for_selector('.comparison .divergence')
    page.locator('#materialList textarea').last.fill('В акте указана температура 20 °C.')
    page.check('#materialList input[type=checkbox]')
    page.locator('#materials .link').first.click()
    page.locator('#reviewBody input').first.check()
    assert include.is_disabled()
    page.check('.reviewWarning input')
    assert "ст. 49 Закона" in page.text_content("#qualificationMemo")
    include.check()
    page.select_option('#reviewIssue','3')
    page.select_option('#reviewBody select','missing')
    page.get_by_text('Подготовить основу вывода').click()
    assert 'График уборки' in page.input_value('#reviewBody textarea')
    page.click('#reviewReturn')
    page.click('#make')
    draft=page.input_value('#draft')
    assert 'Пределы полномочий' not in draft and 'Оцените условия предостережения' not in draft
    assert draft.count('Контрольный вывод по отоплению.')==1 and 'График уборки подъезда, журналы' not in draft
    assert 'не все выводы' in page.inner_text('#basis')
    page.click('#reviewNav')
    page.select_option('#reviewIssue','1')
    include.uncheck()
    page.click('#reviewReturn')
    assert page.is_disabled('#save')
    page.once('dialog',lambda dialog:dialog.accept())
    page.click('#clearBtn')
    page.click('#reviewNav')
    assert page.is_hidden('#reviewControls')
    assert page.evaluate('assessments.size')==0
    assert page.evaluate("""()=>data.every((d,i)=>{
       $('appeal').value=d[2];$('topic').value=i;selectedIssue=i;reviewPage();
       return $('reviewIssue').value===String(i)&&$('reviewBody').querySelector('a')&&
       !$('reviewBody').textContent.includes('undefined')
    })""")
    page.set_viewport_size(dict(width=360,height=800))
    assert page.evaluate('document.body.scrollWidth')<=360
    assert not errors,errors
    print('Expertise OK')
    page.set_viewport_size(dict(width=1366,height=768))
    page.click('nav button:first-of-type')
    page.evaluate("document.getElementById('topic').value='-1'")
    page.fill('#appeal','В квартире холодно. Звонила диспетчеру.')
    page.click('#requestsNav')
    page.locator('#needs input').last.uncheck()
    page.click('#measureNav')
    assert page.locator('#measureContext button').count()==1
    page.click('#measureContext button')
    assert 'Акты замеров' in page.input_value('[name=items]')
    page.on('dialog',lambda msg: msg.accept())
    for kind,ref in [('request','ст. 58'),('demand','ст. 80'),('caution','ст. 49'),('memo','ст. 57–60'),('decision','ст. 64'),('order','90.1')]:
        if kind!='request':page.select_option('#measureType',kind)
        assert page.is_disabled('#measureSave')
        page.evaluate("""()=>{for(const element of $('measureForm').elements)if(element.name&&!element.value)element.value=element.type==='date'?'2030-10-10':'Тест '+element.name}""")
        page.click('#measureForm button')
        draft=page.input_value('#measureText')
        assert ref in draft and 'ПРОЕКТ' in draft and 'undefined' not in draft
        if kind=='request':assert 'не является обязательным' in draft and 'журнала обращений' not in draft
        if kind=='caution':assert 'Тест deadline' not in draft and 'представить' not in draft
        if kind=='order':assert '10.10.2030' in draft
        page.check('#measureVerified')
        assert page.is_enabled('#measureSave')
        if kind=='order':
            import zipfile
            with page.expect_download() as downloaded:
                page.click('#measureWord')
            with zipfile.ZipFile(downloaded.value.path()) as doc:
                assert '10.10.2030' in doc.read('word/document.xml').decode()
            with page.expect_download() as downloaded:
                page.click('#measureSave')
            assert downloaded.value.path().read_text()==draft
        page.fill('#measureText',draft+' Изменено.')
        assert page.is_disabled('#measureWord')
    page.set_viewport_size(dict(width=360,height=800))
    assert page.evaluate('document.body.scrollWidth')<=360
    page.click('nav button:first-of-type')
    page.click('#clearBtn')
    page.click('#measureNav')
    assert page.is_visible('#measureEmpty') and not page.input_value('#measureText')
    assert not errors,errors
    print('Measures OK')
    page.click('nav button:first-of-type')
    page.fill('#appeal','В квартире холодно. Нет отопления.')
    page.evaluate("""() => {
      for (const n of [16,20]) {
        addMaterial('Температура воздуха в комнате '+n+' °C.', 'Акт '+n);
        materialEntries.at(-1).issue.value='1';
      }
    }""")
    page.click('#assistantOpen')
    assert 'разные сведения' in page.text_content('#assistantReport')
    assert page.evaluate('assistantBox.scrollWidth <= assistantBox.clientWidth')
    with page.expect_download() as downloaded:
        page.click('#assistantFile')
    brief=downloaded.value.path().read_text()
    assert '16 °C' in brief and '20 °C' in brief and 'Акт 16' in brief
    assert "Пределы полномочий" in brief
    page.locator('#assistantReport details:not(.caseMentions)').first.evaluate('(el)=>el.open=true')
    page.locator('#assistantReport details:not(.caseMentions) button').first.click()
    assert page.input_value('#reviewIssue')=='1'
    assert page.is_visible('#reviewBody .reviewWarning')
    page.click('#assistantReview')
    page.click('#assistantRequest')
    assert page.is_visible('#plan')
    assert not errors,errors
    print('Assistant OK')
    page.click('nav button:first-of-type')
    page.fill('#appeal','05.03.2024 начислено за февраль 2024 года 1 250,50 руб. по адресу ул. Мира, д. 5. Постановление Правительства РФ от 13.08.2006 № 491.')
    page.evaluate("addMaterial('Осмотр 29 февраля 2024 года. Ошибка 31.02.2024.', 'Акт № 12-А от 2024-03-01')")
    page.click('#assistantOpen')
    cards=page.locator('.caseMentions')
    dates=cards.first.text_content()
    assert dates.index('29.02.2024')<dates.index('01.03.2024')<dates.index('05.03.2024')
    assert 'Хронология · 3' in dates,dates
    fields=cards.last.text_content()
    for item in ['Адрес · ул. Мира, д. 5','Период · за февраль 2024','Сумма · 1 250,50 руб.', 'Номер · № 12-А','ссылка на акт · 13.08.2006']:
        assert item in fields,fields
    cards.first.locator('summary').click()
    assert page.evaluate('assistantBox.scrollWidth <= assistantBox.clientWidth')
    with page.expect_download() as downloaded:
        page.click('#assistantFile')
    assert '29.02.2024 · Материал' in downloaded.value.path().read_text()
    assert not errors,errors
    print('Chronology OK')
    assert page.evaluate("data.every((d,i)=>qualificationRoutes.filter(([ids])=>ids.includes(i)).length===1)")
    assert page.evaluate("""() => {
      $("facts").value="Общие обстоятельства";
      const state={status:"concern"};
      const check=(docs, multiple)=>qualification(1, [], state, docs, false, [], multiple);
      return !!check([],true).gap && !check([],false).gap &&
        !!check([{confirm:{checked:false}}],false).gap;
    }""")
