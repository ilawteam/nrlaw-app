# Merge all <style> blocks of the page head into one sheet and drop declarations that a later
# declaration with the same selector list, same @media/@supports context, same property and
# same-or-higher importance always overrides. Anything unusual is kept as is.
import re
def _split_top(s, sep):
    out=[];buf=[];depth=0;q=None;i=0
    while i<len(s):
        c=s[i]
        if q:
            buf.append(c)
            if c=='\\' and i+1<len(s): buf.append(s[i+1]); i+=2; continue
            if c==q: q=None
        elif c in '"\'': q=c; buf.append(c)
        elif c=='(': depth+=1; buf.append(c)
        elif c==')': depth-=1; buf.append(c)
        elif c==sep and depth==0: out.append(''.join(buf)); buf=[]
        else: buf.append(c)
        i+=1
    out.append(''.join(buf)); return out
def parse(css,pos=0):
    nodes=[];n=len(css)
    while pos<n:
        while pos<n and css[pos] in ' \t\r\n': pos+=1
        if pos>=n: break
        if css[pos]=='}': return nodes,pos+1
        if css.startswith('/*',pos):
            e=css.index('*/',pos)+2; nodes.append(('raw',css[pos:e])); pos=e; continue
        # read prelude up to { or ; at depth 0
        j=pos;q=None;depth=0
        while j<n:
            c=css[j]
            if q:
                if c=='\\': j+=2; continue
                if c==q: q=None
            elif c in '"\'': q=c
            elif c=='(': depth+=1
            elif c==')': depth-=1
            elif depth==0 and c in '{;}': break
            j+=1
        pre=css[pos:j].strip()
        if j>=n or css[j]==';':
            nodes.append(('raw',pre+';')); pos=j+1; continue
        if css[j]=='}':
            raise ValueError('unexpected } after '+pre[:60])
        if pre.startswith('@'):
            name=re.match(r'@([\w-]+)',pre).group(1).lower()
            if name in ('media','supports'):
                kids,pos=parse(css,j+1); nodes.append(('at',pre,kids)); continue
            # keep body raw (font-face, keyframes, page ...)
            k=j+1;d=1;q=None
            while d:
                c=css[k]
                if q:
                    if c=='\\': k+=2; continue
                    if c==q: q=None
                elif c in '"\'': q=c
                elif c=='{': d+=1
                elif c=='}': d-=1
                k+=1
            nodes.append(('raw',css[pos:k])); pos=k; continue
        # style rule: body up to matching }
        k=j+1;q=None;depth=0
        while True:
            c=css[k]
            if q:
                if c=='\\': k+=2; continue
                if c==q: q=None
            elif c in '"\'': q=c
            elif c=='(': depth+=1
            elif c==')': depth-=1
            elif c=='}' and depth==0: break
            elif c=='{' and depth==0: raise ValueError('nested { in rule '+pre[:60])
            k+=1
        body=css[j+1:k]
        decls=[]
        for d in _split_top(body,';'):
            d=d.strip()
            if not d: continue
            m=re.match(r'([\w-]+)\s*:(.*)$',d,re.S)
            if not m: decls.append([None,d,False]); continue
            v=m.group(2).strip(); imp=bool(re.search(r'!\s*important\s*$',v,re.I))
            decls.append([m.group(1).strip().lower(),v,imp])
        nodes.append(('rule',pre,decls)); pos=k+1
    return nodes,pos
def ser(nodes):
    out=[]
    for nd in nodes:
        if nd[0]=='raw': out.append(nd[1])
        elif nd[0]=='at':
            inner=ser(nd[2])
            if inner: out.append(nd[1]+'{'+inner+'}')
        else:
            ds=[(p+':'+v) if p else v for p,v,i in nd[2] if p is not False]
            if ds: out.append(nd[1]+'{'+';'.join(ds)+'}')
    return ''.join(out)
RISKY=re.compile(r'dvh|svh|lvh|dvw|svw|env\(|clamp\(|min\(|max\(|:has|-webkit-|-moz-|fit-content|\bclip\b|overflow-wrap|inset|aspect-ratio|gap|backdrop',re.I)
def norm_sel(s): return re.sub(r'\s+',' ',s.strip())
def dedupe(nodes):
    flat=[]  # (ctx, rule_index_obj, decl)
    def walk(ns,ctx):
        for nd in ns:
            if nd[0]=='at': walk(nd[2],ctx+(re.sub(r'\s+',' ',nd[1].strip()),))
            elif nd[0]=='rule':
                for d in nd[2]: flat.append((ctx,nd,d))
    walk(nodes,())
    later={}  # key -> (max importance seen later, set of rule ids)
    removed=0
    for ctx,rule,d in reversed(flat):
        p,v,imp=d
        if not p or p.startswith('-') or p.startswith('--'): continue
        key=(ctx,norm_sel(rule[1]),p)
        if key in later:
            limp,rid,lv=later[key]
            if (limp or not imp) and rid!=id(rule) and not RISKY.search(lv) and not RISKY.search(p):
                d[0]=False; removed+=1; continue
        prev=later.get(key)
        if prev is None or (imp and not prev[0]): later[key]=(imp,id(rule),v)
    return removed
def merge_html(html):
    head_end=html.index('</head>')
    blocks=list(re.finditer(r'<style(?:\s[^>]*)?>(.*?)</style>',html[:head_end],re.S))
    css=''.join(m.group(1) for m in blocks)
    nodes,_=parse(css)
    before=ser(nodes)
    removed=dedupe(nodes)
    after=ser(nodes)
    first=blocks[0]
    out=html[:first.start()]
    last_end=first.start()
    pieces=[]
    for m in blocks:
        pieces.append(html[last_end:m.start()]); last_end=m.end()
    between=''.join(pieces)
    assert between.strip()=='', 'non-style content between style blocks'
    out=html[:first.start()]+'<style id="appCss">'+after+'</style>'+html[last_end:]
    return out,removed,len(css),len(after),before
