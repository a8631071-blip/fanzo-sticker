"""Append verified public LINE releases; never revise or remove existing entries."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone, timedelta
import json
from pathlib import Path
import re
from urllib.request import Request, urlopen
from urllib.parse import urlparse
from urllib.robotparser import RobotFileParser
from lxml import html

ROOT = "https://store.line.me"
AUTHOR = "/stickershop/author/5965541/zh-Hant"
NAME = "煩躁胖子"
UA = "FanzoCatalogueSync/1.0 (+https://a8631071-blip.github.io/fanzo-sticker/line/)"
URL = re.compile(r"/(stickershop|emojishop)/product/([a-f0-9]+)/zh-Hant")
CDN = "https://stickershop.line-scdn.net"
TW = timezone(timedelta(hours=8))
ROBOTS = RobotFileParser()
MAX_PAGES = 120
MAX_NEW = 60

def download(path):
    with urlopen(Request(ROOT + path, headers={"User-Agent": UA, "Accept-Language": "zh-TW"}), timeout=20) as res:
        if res.geturl() != ROOT + path or res.status != 200:
            raise ValueError("LINE redirected or returned an unexpected page: " + path)
        raw = res.read(3_000_001)
        if len(raw)>3_000_000:
            raise ValueError("Unexpected LINE HTML size")
        return raw

def page(path):
    if not ROBOTS.can_fetch(UA, ROOT + path):
        raise ValueError("LINE robots rules do not allow " + path)
    return html.fromstring(download(path))

def scalar(node,xpath):
    return node.xpath("string(" + xpath + ")").strip()

def inventory(p):
    doc=page(AUTHOR + (f"?page={p}" if p>1 else ""))
    title=doc.xpath('//*[@data-test="author-name"]/parent::*')
    if len(title)!=1 or scalar(title[0],'.//*[@data-test="author-name"]')!=NAME:
        raise ValueError(f"Unexpected creator, page {p}")
    n=re.search(r"([0-9,]+)\s*項",title[0].text_content())
    if not n:
        raise ValueError("Missing creator item count")
    if p>1 and scalar(doc,'//nav[contains(@class,"Pagination")]/strong')!=str(p):
        raise ValueError(f"Incorrect pagination on page {p}")
    out=[]
    for node in doc.xpath('//*[@data-test="author-item"]'):
        href=scalar(node,"a/@href")
        m=URL.fullmatch(href)
        if not m:
            raise ValueError("Unexpected product href "+href)
        shop,product=m.groups()
        title=scalar(node,'.//*[@data-test="item-name"]')
        if not title:
            raise ValueError("Missing title in listing")
        out.append(("sticker" if shop=="stickershop" else "emoji",product,title,href))
    if not out:
        raise ValueError("Empty creator listing")
    return int(n[1].replace(",","")),out,scalar(doc,'//*[@data-test="next-btn"]/@href')

def emoji_group(n):
    fixed={104:"英文字母數字",161:"日文假名",265:"日文假名＋英文字母數字"}
    if n in fixed:
        return fixed[n]
    for lo,hi,s in ((8,40,"一般表情貼"),(112,144,"英文字母數字＋一般表情"),(169,201,"日文假名＋一般表情"),(273,305,"日文假名＋英文字母數字＋一般表情")):
        if lo<=n<=hi:
            return s
    raise ValueError(f"Unknown emoji group: {n}")

def sticker_spec(d,tiles):
    if d.xpath('//*[@data-test="sticker-name-title"]/../../..//*[@data-test="popup-effect-sticker-icon"]') or any("effect" in v.get("type","").lower() for v in tiles):
        return "有聲特效貼圖" if any(v.get("soundUrl") for v in tiles) else "特效貼圖"
    if "長型大貼圖" in d.text_content() or any("big" in v.get("type","").lower() for v in tiles):
        return "大貼圖"
    if any(v.get("popupUrl") for v in tiles):
        return "有聲全螢幕貼圖" if any(v.get("soundUrl") for v in tiles) else "全螢幕貼圖"
    typography={v.get("type","").lower() for v in tiles}
    if len(typography)!=1:
        raise ValueError("Mixed/unknown sticker preview types")
    t=next(iter(typography))
    labels={"static":"靜態貼圖","animation":"動態貼圖","animation_sound":"有聲動態貼圖","sound":"有聲貼圖","custom":"隨你填貼圖","message":"訊息貼圖"}
    if t not in labels:
        raise ValueError("Unhandled LINE sticker type "+t)
    if t=="static" and any(v.get("animationUrl") or v.get("soundUrl") for v in tiles):
        raise ValueError("Sticker resources conflict with the displayed static type")
    return labels[t]

def product(entry):
    kind,pid,title,path=entry
    d=page(path)
    if scalar(d,'//meta[@property="og:url"]/@content')!=ROOT+path:
        raise ValueError("Product canonical URL changed")
    author=d.xpath(f'//*[@data-test="{kind}-author"]')
    if len(author)!=1 or author[0].text_content().strip()!=NAME or author[0].get("href") not in (AUTHOR,"/emojishop/author/11555830/zh-Hant"):
        raise ValueError("Product author could not be verified")
    if scalar(d,f'//*[@data-test="{kind}-name-title"]')!=title or len(d.xpath('//*[@data-test="purchase-btn"]'))!=1:
        raise ValueError("Item title changed mid-sync or is not purchasable")
    cover=scalar(d,'//meta[@property="og:image"]/@content')
    prefix=CDN+("/sticonshop/v1/product/" if kind=="emoji" else "/stickershop/v1/product/")+pid+"/"
    if not cover.startswith(prefix) or not re.fullmatch(r"[^/]+/main\.png(?:\?v=\d+)?",cover[len(prefix):]):
        raise ValueError("Unexpected product cover")
    vals=[json.loads(s) for s in d.xpath('//*[contains(concat(" ",normalize-space(@class)," ")," FnStickerPreviewItem ")]/@data-preview')]
    if len(vals)<8 or len({str(t['id']) for t in vals})!=len(vals):
        raise ValueError("Product previews are incomplete")
    result={"type":kind,"id":pid,"zh":title,"en":"","cover":cover,"keywords":[],"reviewPending":True,"previewCount":len(vals)}
    if kind=="emoji":
        modes={t["type"] for t in vals}
        if len(modes)!=1 or not modes<= {"static","animation"}:
            raise ValueError("Unexpected emoji preview modes")
        if [int(t['id']) for t in vals]!=list(range(1,len(vals)+1)):
            raise ValueError("Emoji preview numbering is incomplete")
        prefix=f"{CDN}/sticonshop/v1/sticon/{pid}/iPhone/"
        tiles=[(t.get("staticUrl") or t["fallbackStaticUrl"]).removeprefix(prefix) for t in vals[:4]]
        if len(set(tiles))!=4 or any(not re.fullmatch(r"\d+\.png\?v=\d+",v) for v in tiles):
            raise ValueError("Emoji preview images could not be verified")
        result.update(tiles=tiles,emojiPack=emoji_group(len(vals)),emojiCount=len(vals),productSpec="動態表情貼" if "animation" in modes else "靜態表情貼")
    else:
        result.update(productSpec=sticker_spec(d,vals))
    return result

def run(base,delta,apply):
    ROBOTS.parse(download("/robots.txt").decode("utf8").splitlines())
    first,rows,next_page=inventory(1)
    if first<len(rows):
        raise ValueError("Published item count is inconsistent")
    pages=(first+len(rows)-1)//len(rows)
    if pages>MAX_PAGES:
        raise ValueError("Catalogue exceeds safe sync limit")
    with ThreadPoolExecutor(max_workers=3) as pool:
        for p,(n,batch,nxt) in enumerate(pool.map(inventory,range(2,pages+1)),2):
            if n!=first or (p<pages and nxt!=f"?page={p+1}") or (p==pages and nxt):
                raise ValueError(f"Creator list changed or was incomplete on page {p}")
            rows.extend(batch)
    keys=[(kind,pid) for kind,pid,_,_ in rows]
    if len(keys)!=first or len(set(keys))!=first or (pages>1 and next_page!="?page=2") or (pages==1 and next_page):
        raise ValueError("Creator pages do not exactly match LINE's published count; retain the last good version")
    existing=json.loads(delta.read_text()) if delta.exists() else {"schema":1,"updated":None,"rows":[]}
    if existing["schema"]!=1:
        raise ValueError("Unrecognized live catalogue schema")
    core=json.loads((base/"catalog.json").read_text())
    known={(r["type"],r["id"]) for part in core["parts"] for r in json.loads((base/part).read_text())}
    old={(r["type"],r["id"]) for r in existing["rows"]}
    new=[entry for entry in rows if entry[:2] not in known|old]
    missing={key for key in (known|old)-set(keys) if key[0]!="theme"}
    print(f"LINE: {first} items / {pages} pages; {len(new)} new; {len(missing)} existing LINE IDs absent (retained)",flush=True)
    if len(new)>MAX_NEW:
        raise ValueError("Unexpectedly large set of additions; review before publishing")
    with ThreadPoolExecutor(max_workers=3) as pool:
        additions=list(pool.map(product,new))
    for r in additions:
        print(r["id"],r["zh"],r["productSpec"],r["previewCount"],flush=True)
    if additions and apply:
        doc={"schema":1,"updated":datetime.now(TW).date().isoformat(),"rows":additions+existing["rows"]}
        tmp=delta.with_suffix(".tmp")
        tmp.write_text(json.dumps(doc,ensure_ascii=False,separators=(",",":"))+"\n")
        tmp.replace(delta)
    print("Updated the data file" if additions and apply else "No file changed",flush=True)

if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--base",type=Path,default=Path("line"))
    cli.add_argument("--delta",type=Path,default=Path("line-live.json"))
    cli.add_argument("--apply",action="store_true",help="Write only fully verified new records")
    opt=cli.parse_args()
    run(opt.base,opt.delta,opt.apply)
