"""Measure topic detection on synthetic appeals. Run from repository root."""
from pathlib import Path
import os, shutil
from playwright.sync_api import sync_playwright

lines=Path('tests/appeals.txt').read_text().splitlines()
assert len(lines)==60
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=None if os.getenv('CI') else shutil.which('chromium'))
    page=browser.new_page()
    page.set_content(Path('index.html').read_text())
    import json
    assert page.evaluate("data.map(d=>d[0])")==json.loads(Path("tests/topic_order.json").read_text()), "Check topic mapping before changing order"
    for name,start,end in [('development',0,40),('control',40,60)]:
        hit=expected=predicted=exact=0
        for n in range(start,end):
            labels,text=lines[n].split('|',1)
            want=set(map(int,labels.split(',')))
            got=set(page.evaluate("t=>{$('appeal').value=t;return detect().map(d=>data.indexOf(d))}",text))
            hit+=len(want & got)
            expected+=len(want)
            predicted+=len(got)
            exact+=got==want
            if got!=want:
                print(n+1,'missing',sorted(want-got),'extra',sorted(got-want))
        print(f'{name}: exact {exact}/{end-start}, recall {hit}/{expected}, precision {hit}/{predicted}')
        assert exact==end-start, "Topic regression in "+name
    browser.close()
