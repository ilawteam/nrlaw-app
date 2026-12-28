# يحوّل قوالب الوورد (طلب تجديد من الوقف/الشطب) إلى JSON فيه رموز تُملأ في التطبيق ببيانات الدرجة
import zipfile, re, json, base64, os, html
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.join(HERE,'..','templates')
PH=[(r'\(\s*الدائرة وفقا لدرجة القضية المتداولة\s*\)','CIRCUIT'),
    (r'\(\s*رقم القضية\s*\)','NO'),
    (r'\(\s*الرقم الالي للقضية\s*\)','AUTO'),
    (r'\(\s*الصفة / اسم المدعي عليه\s*–\s*المستأنف ضده\s*\)','DEFENDANT'),
    (r'\(\s*الصفة / اسم المدعي\s*–\s*المستأنف\s*\)','PLAINTIFF'),
    (r'\(\s*تاريخ الحكم بال(?:وقف|شطب)\s*\)','DATE'),
    (r'\(\s*صفة الموكل / اسم الموكل\s*\)','CLIENT'),
    (r'\(\s*صفة الموكل\s*\)','CROLE'),
    (r'\(\s*صفة الخصم / اسم الخصم\s*\)','OPP')]
def conv(src,name):
    z=zipfile.ZipFile(src); x=z.read('word/document.xml').decode('utf-8')
    defaults={}
    def fixp(p):
        runs=re.findall(r'<w:r[ >].*?</w:r>',p,re.S)
        txt=''.join(html.unescape(t) for t in re.findall(r'<w:t[^>]*>([^<]*)</w:t>',p))
        new=txt
        for rx,tok in PH:
            for m in re.finditer(rx,new): defaults[tok]=m.group(0)
            new=re.sub(rx,'{{'+tok+'}}',new)
        new=re.sub(r'(\{\{NO\}\})\s{4,}',r'\1        ',new)
        if new==txt: return p
        rpr=re.search(r'<w:rPr>.*?</w:rPr>',runs[0],re.S); rpr=rpr.group(0) if rpr else ''
        start=p.index(runs[0]); end=p.rindex(runs[-1])+len(runs[-1])
        run='<w:r>'+rpr+'<w:t xml:space="preserve">'+html.escape(new,quote=False)+'</w:t></w:r>'
        return p[:start]+run+p[end:]
    x=re.sub(r'<w:p[ >].*?</w:p>',lambda m:fixp(m.group(0)),x,flags=re.S)
    for _,tok in PH:
        if tok in ('OPP','CROLE') and tok not in defaults: continue
    left=re.findall(r'\([^)]{0,40}(?:القضية|الموكل|الخصم|المدعي|تاريخ)[^)]{0,40}\)',re.sub(r'<[^>]+>','',x))
    assert not left,(name,left)
    zo=zipfile.ZipFile(os.path.join(OUT,name+'.docx'),'w')
    for n in z.namelist():
        if n=='word/document.xml': zo.writestr(zipfile.ZipInfo(n,(2026,1,1,0,0,0)),x.encode('utf-8'),compress_type=zipfile.ZIP_STORED)
        else:
            zi=zipfile.ZipInfo(n,(2026,1,1,0,0,0)); zo.writestr(zi,z.read(n),compress_type=zipfile.ZIP_DEFLATED)
    zo.close()
    json.dump(defaults,open(os.path.join(OUT,name+'.def.json'),'w',encoding='utf-8'),ensure_ascii=False)
    print(name,sorted(defaults))
conv(os.path.join(HERE,'templates','renew_waqf.docx'),'renew_waqf')
conv(os.path.join(HERE,'templates','renew_shatb.docx'),'renew_shatb')
