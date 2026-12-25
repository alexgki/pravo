"""Refresh a fixed list of Russian legal documents. Run from repository root."""
import json, re, subprocess
from pathlib import Path
from datetime import datetime, timezone
from bs4 import BeautifulSoup

def clean(node):
    return ' '.join(node.get_text().split())

def parse(raw, url):
    if 'consultant.ru' in url:
        soup = BeautifulSoup(raw, 'html.parser')
        title = clean(soup.title).split(chr(92))[0].replace('(последняя редакция)', '').strip()
        if re.search('/[a-f0-9]{40}/$',url):
            rows = [clean(n) for n in soup.select('.document-page__content > p:not([class])') if clean(n)]
            if not title.startswith('ЖК РФ Статья ') or len(rows)<2 or not any(r.startswith('1. ') for r in rows):
                raise ValueError(title)
            return title,rows
        prefix=url.replace('https://www.consultant.ru','')
        rows = [[clean(a),'https://www.consultant.ru'+a['href']] for a in soup.select('a[href]') if a['href'].startswith(prefix) and clean(a).startswith('Статья ')]
        if len(rows)<(190 if '51057' in url else 10):
            raise ValueError('Неполный индекс '+title)
        if '51057' in url:
            title='ЖК РФ · № 188-ФЗ'
        return title+' · Указатель статей',rows
    soup = BeautifulSoup(raw.decode(), 'html.parser')
    title = clean(soup.h1)
    rows = [clean(n) for n in soup.select('.main-center-block > p, .main-center-block-article-text p, .main-center-block > pre')]
    rows = [r for r in rows if r]
    if len(rows)<15 or sum(map(len,rows))<4000:
        raise ValueError(title)
    return title,rows

def update():
    old = Path('data/catalog.json')
    previous = {d['url']:d for d in json.loads(old.read_text())} if old.exists() else {}
    docs=[]
    for url in Path('sources.txt').read_text().splitlines():
        if not url.startswith(('https://legalacts.ru/', 'https://www.consultant.ru/')):
            raise ValueError(url)
        raw=subprocess.check_output(['curl','-fsS','--max-time','60','--retry','2',url])
        title,rows=parse(raw,url)
        prior=previous.get(url)
        if prior and (title.split(' (ред.')[0][:50]!=prior['title'].split(' (ред.')[0][:50] or len(rows)<len(prior['rows'])*0.85):
            raise ValueError('Проверить изменение структуры '+url)
        kind='court' if '/sud/' in url or '/reshenie-' in url else 'law'
        docs.append(dict(title=title,url=url,kind=kind,rows=rows))
        print(kind,len(rows),title[:65],flush=True)
    if not docs or previous.keys()-set(d['url'] for d in docs):
        raise ValueError('Проверить список источников')
    temp=old.with_suffix('.tmp')
    temp.write_text(json.dumps(docs,ensure_ascii=False,indent=1))
    temp.replace(old)
    Path('data/checked.txt').write_text(datetime.now(timezone.utc).date().isoformat())
if __name__=='__main__':
    update()
