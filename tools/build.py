import json
from pathlib import Path

catalog=json.loads(Path('data/catalog.json').read_text())
assert len(catalog)==len(set(Path('sources.txt').read_text().splitlines()))
assert any('27.06.2017 N 22' in d['title'] and any(r.startswith('12. Наниматели') for r in d['rows']) for d in catalog)
for doc in catalog:
    assert doc['rows'] and doc['url'].startswith('https://')
    for row in doc['rows']:
        assert isinstance(row,str) or row[1].startswith('https://www.consultant.ru/document/')
checked=Path('data/checked.txt').read_text().strip()
js='const catalog='+json.dumps(catalog,ensure_ascii=False).replace('<',r'\u003c')+';\n'
js+='const checked='+json.dumps(checked)+';\n'
for part in ['topics','directions','arguments','cases','editor','monitor','inspection','explanations','conclusions','reasoning','formal','letter','catalog','inquiries','questions','import','comparison','materials','scenarios','findings','expertise','measures','desk','chronology','qualification','assistant']:
    js+=Path('src/'+part+'.js').read_text()+'\n'
layout=Path('src/layout.html').read_text()
Path('index.html').write_text(layout.replace('__CSS__',Path('src/style.css').read_text()).replace('__JS__',js))
