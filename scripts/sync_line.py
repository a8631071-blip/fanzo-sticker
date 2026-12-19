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
THEME_AUTHOR = "/themeshop/author/11555829/zh-Hant"
NAME = "煩躁胖子"
UA = "FanzoCatalogueSync/1.0 (+https://a8631071-blip.github.io/fanzo-sticker/line/)"
URL = re.compile(r"/(stickershop|emojishop)/product/([a-f0-9]+)/zh-Hant")
UUID = r"[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}"
THEME_URL = re.compile(rf"/themeshop/product/({UUID})/zh-Hant")
THEME_CDN = "https://shop.line-scdn.net/themeshop/v1/products/"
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

def inventory(p,author=AUTHOR):
    doc=page(author + (f"?page={p}" if p>1 else ""))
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
        if author==THEME_AUTHOR:
            m=THEME_URL.fullmatch(href)
            if not m:
                raise ValueError("Unexpected theme href "+href)
            kind,product="theme",m[1]
        else:
            m=URL.fullmatch(href)
            if not m:
                raise ValueError("Unexpected product href "+href)
            shop,product=m.groups()
            kind="sticker" if shop=="stickershop" else "emoji"
        title=scalar(node,'.//*[@data-test="item-name"]')
        if not title:
            raise ValueError("Missing title in listing")
        out.append((kind,product,title,href))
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

VOCAB = {
    "豬": "豬", "小豬": "豬", "貓": "貓", "狗": "狗", "狗狗": "狗",
    "熊貓": "熊貓", "青蛙": "青蛙", "鴨": "鴨子", "羊": "羊", "雞": "雞",
    "蘑菇": "蘑菇", "怪獸": "怪獸", "大叔": "眼鏡大叔", "動物": "動物",
    "晚安": "晚安", "早安": "早安", "聖誕": "聖誕", "平安夜": "聖誕",
    "新年": "新年", "生日": "生日", "職場": "職場", "上班": "職場",
    "工作": "工作回覆", "工地": "工地", "教會": "信仰", "信仰": "信仰",
    "路上小心": "關心", "關心": "關心", "抱抱": "抱抱", "愛心": "愛心",
    "無字": "無字表情", "情緒": "情緒反應", "可愛": "可愛", "吐槽": "吐槽",
    "厭世": "厭世", "曖昧": "曖昧", "戀愛": "戀愛", "告白": "告白",
    "委屈": "委屈", "生氣": "生氣", "開心": "開心", "搞笑": "搞笑",
    "日常": "日常回覆", "回覆": "日常回覆", "兩字": "兩字回覆",
    "英文": "英文短句", "台語": "台語", "迷因": "迷因",
    "塗鴉": "塗鴉", "手寫": "手寫", "蠟筆": "蠟筆", "黏土": "黏土",
    "像素": "像素", "霓虹": "霓虹", "彩色": "彩色字", "黑白": "黑白線稿",
}

def derive_keywords(title, description, spec=""):
    text = f"{title} {description}"
    found = []
    for word, tag in VOCAB.items():
        if word in text and tag not in found:
            found.append(tag)
    for part in re.split(r"[・｜|，,、：:\s]+", title):
        part = part.strip("（）()！!？?")
        if 2 <= len(part) <= 6 and part not in found:
            found.append(part)
    if "動態" in spec and "動態" not in found:
        found.append("動態")
    return found[:6]

SPECIES_RULES=[(r"教會","教會"),(r"達摩","達摩"),(r"財神","財神"),(r"咬字獸","咬字獸"),
(r"柴犬|柴柴|柴阿倔","柴犬"),(r"法鬥","法鬥"),(r"熊貓|瞇半拍","熊貓"),(r"浣熊","浣熊"),(r"水豚","水豚"),
(r"青蛙|蛙","青蛙"),(r"倉鼠","倉鼠"),(r"企鵝","企鵝"),(r"刺蝟|噗刺球","刺蝟"),(r"大象|小象","大象"),
(r"松鼠","松鼠"),(r"狐狸|星鎧狐|霜耳","狐狸"),(r"恐龍","恐龍"),(r"鴨|扣鴨","鴨子"),(r"烏鴉","烏鴉"),
(r"米啾蛋|雞","雞"),(r"貓","貓"),(r"羊|咩|捲咩咚","羊"),(r"豬","豬"),(r"熊","一般熊"),(r"藍啾|鳥|啾","一般鳥"),
(r"黑青犬|狗狗|小狗","一般狗"),(r"怪獸","怪獸"),(r"鬼魂|小白飄|阿鬼仔","鬼魂"),(r"蘑菇|孤菇|菇","蘑菇"),
(r"橡果|萬橡仔","橡果"),(r"機器人|鐵豆","機器人"),(r"抹布","抹布"),
(r"煩躁胖子|眼鏡大叔|大叔|鬍渣|派阿白|懶教人|缺角74|睏包仔|歐練","男人")]
PURPOSE_RULES=[(r"職場|上班|辦公|加班|開工|收工|工地","職場"),(r"早安|晚安|問候","問候"),
(r"聖誕|新年|生日|節慶|祝福","節慶祝福"),(r"吐槽|厭世|幹話","吐槽搞笑"),(r"字母|假名|注音","字母拼字"),
(r"英文","英文回覆"),(r"台語","台語回覆"),(r"關心|抱抱|愛心|想你","關心"),(r"祈福|教會|信仰|平安|達摩|財神","祈福"),
(r"情緒|心情","情緒反應"),(r"無字|純圖","無字表情"),(r"回覆|接話|日常","日常回覆")]
STYLE_RULES=[(r"手寫|手繪","手寫"),(r"蠟筆","蠟筆"),(r"像素|點陣","像素"),(r"黏土","黏土"),(r"霓虹|螢光","霓虹"),
(r"水彩","水彩"),(r"毛筆|書法","毛筆書法"),(r"印章","印章"),(r"塗鴉","塗鴉"),(r"漫畫","漫畫"),
(r"彩色字|彩字","彩色字"),(r"黑白","黑白線稿"),(r"拼布","拼布"),(r"泡泡","泡泡"),(r"油畫","油畫"),(r"可愛|萌","可愛")]
def classify_basic(row):
    """Fill IP/species/purpose/style/keywords for new rows; visual form needs image review."""
    text=row.get("zh","")+" "+row.get("searchText","")+" "+" ".join(row.get("keywords") or [])
    pref=re.split(r"[・｜|，,、：:\-－\s]+",row.get("zh",""))[0].strip("（）()！!？?")
    row.setdefault("ip",[pref] if 2<=len(pref)<=8 else [row.get("zh","")[:10]])
    if not row.get("species"):
        row["species"]=next((name for pat,name in SPECIES_RULES if re.search(pat,text)),"擬人生物")
    for field,rules,default in (("purpose",PURPOSE_RULES,"主題裝飾" if row.get("type")=="theme" else "日常回覆"),
                                ("style",STYLE_RULES,"主題插畫" if row.get("type")=="theme" else "角色插畫")):
        vals=list(row.get(field) or [])
        for pat,name in rules:
            if re.search(pat,text) and name not in vals: vals.append(name)
        row[field]=(vals or [default])[:4]
    kw=list(row.get("keywords") or [])+row["ip"]+[row["species"]]+row["purpose"]+row["style"]
    row["keywords"]=list(dict.fromkeys(kw))[:10]
    row.setdefault("contentKey",row.get("zh","")+"\u0000"+"\u0000".join(sorted(row["keywords"])))
    return row

def product(entry):
    kind,pid,title,path=entry
    d=page(path)
    if scalar(d,'//meta[@property="og:url"]/@content')!=ROOT+path:
        raise ValueError("Product canonical URL changed")
    author=d.xpath(f'//*[@data-test="{kind}-author"]')
    expected_author=(THEME_AUTHOR,) if kind=="theme" else (AUTHOR,"/emojishop/author/11555830/zh-Hant")
    if len(author)!=1 or author[0].text_content().strip()!=NAME or author[0].get("href") not in expected_author:
        raise ValueError("Product author could not be verified")
    if scalar(d,f'//*[@data-test="{kind}-name-title"]')!=title or len(d.xpath('//*[@data-test="purchase-btn"]'))!=1:
        raise ValueError("Item title changed mid-sync or is not purchasable")
    cover=scalar(d,'//meta[@property="og:image"]/@content')
    description=scalar(d,'//meta[@property="og:description"]/@content')
    if kind=="theme":
        prefix=f"{THEME_CDN}{pid[:2]}/{pid[2:4]}/{pid[4:6]}/{pid}/"
        if not cover.startswith(prefix) or not re.fullmatch(r"[0-9]+/WEBSTORE/icon_198x278\.png",cover[len(prefix):]):
            raise ValueError("Unexpected theme cover")
        return classify_basic({"type":"theme","id":pid,"zh":title,"en":"","cover":cover,"keywords":derive_keywords(title,description,"LINE 主題"),
                "searchText":scalar(d,'//meta[@property="og:description"]/@content'),
                "reviewPending":True,"productSpec":"LINE 主題"})
    prefix=CDN+("/sticonshop/v1/product/" if kind=="emoji" else "/stickershop/v1/product/")+pid+"/"
    if not cover.startswith(prefix) or not re.fullmatch(r"[^/]+/main\.png(?:\?v=\d+)?",cover[len(prefix):]):
        raise ValueError("Unexpected product cover")
    vals=[json.loads(s) for s in d.xpath('//*[contains(concat(" ",normalize-space(@class)," ")," FnStickerPreviewItem ")]/@data-preview')]
    if len(vals)<8 or len({str(t['id']) for t in vals})!=len(vals):
        raise ValueError("Product previews are incomplete")
    result={"type":kind,"id":pid,"zh":title,"en":"","cover":cover,"keywords":[],"searchText":description,"reviewPending":True,"previewCount":len(vals)}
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
    result["keywords"]=derive_keywords(title,description,result.get("productSpec",""))
    return classify_basic(result)

def inventory_all(author):
    first,rows,next_page=inventory(1,author)
    if first<len(rows):
        raise ValueError("Published item count is inconsistent")
    pages=(first+len(rows)-1)//len(rows)
    if pages>MAX_PAGES:
        raise ValueError("Catalogue exceeds safe sync limit")
    with ThreadPoolExecutor(max_workers=3) as pool:
        for p,(n,batch,nxt) in enumerate(pool.map(lambda p: inventory(p,author),range(2,pages+1)),2):
            if n!=first or (p<pages and nxt!=f"?page={p+1}") or (p==pages and nxt):
                raise ValueError(f"Creator list changed or was incomplete on page {p}")
            rows.extend(batch)
    keys=[(kind,pid) for kind,pid,_,_ in rows]
    if len(keys)!=first or len(set(keys))!=first or (pages>1 and next_page!="?page=2") or (pages==1 and next_page):
        raise ValueError("Creator pages do not exactly match LINE's published count; retain the last good version")
    return rows,pages

def run(base,delta,apply):
    ROBOTS.parse(download("/robots.txt").decode("utf8").splitlines())
    shop_rows,shop_pages=inventory_all(AUTHOR)
    theme_rows,theme_pages=inventory_all(THEME_AUTHOR)
    rows=shop_rows+theme_rows
    keys={row[:2] for row in rows}
    existing=json.loads(delta.read_text()) if delta.exists() else {"schema":1,"updated":None,"rows":[]}
    try:
        backfill=json.loads((Path(__file__).parent/"backfill_keywords.json").read_text())
    except Exception:
        backfill={}
    try:
        classification=json.loads((Path(__file__).parent/"backfill_classification.json").read_text())
    except Exception:
        classification={}
    changed=False
    for r in existing["rows"]:
        # 人工分類表為準：形式/IP/物種/情境/風格/關鍵字/contentKey 逐欄覆寫自動分類，
        # 避免新作先被自動帶入的欄位擋住人工修正，也讓去重鍵回到 live 資料。
        fill=classification.get(r["id"]) or {}
        for k,v in fill.items():
            if r.get(k)!=v:
                r[k]=v; changed=True
        if not r.get("ip") or not r.get("species"):
            classify_basic(r); changed=True
        if not r.get("keywords"):
            kw=backfill.get(r["id"]) or derive_keywords(r.get("zh",""),r.get("searchText",""),r.get("productSpec",""))
            if kw:
                r["keywords"]=kw
                changed=True
    if existing["schema"]!=1:
        raise ValueError("Unrecognized live catalogue schema")
    core=json.loads((base/"catalog.json").read_text())
    known={(r["type"],r["id"]) for part in core["parts"] for r in json.loads((base/part).read_text())}
    old={(r["type"],r["id"]) for r in existing["rows"]}
    new=[entry for entry in rows if entry[:2] not in known|old]
    missing=(known|old)-keys
    print(f"LINE: {len(shop_rows)} stickers/emoji ({shop_pages} pages) and {len(theme_rows)} themes ({theme_pages} pages); "
          f"{len(new)} new; {len(missing)} existing LINE IDs absent (retained)",flush=True)
    if len(new)>MAX_NEW:
        raise ValueError("Unexpectedly large set of additions; review before publishing")
    with ThreadPoolExecutor(max_workers=3) as pool:
        additions=list(pool.map(product,new))
    for r in additions:
        print(r["id"],r["zh"],r["productSpec"],r.get("previewCount",""),flush=True)
    if (additions or changed) and apply:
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
