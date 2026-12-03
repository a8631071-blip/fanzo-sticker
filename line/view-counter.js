(() => {
  "use strict";
  const counters=document.querySelectorAll("[data-view-counter]");
  if (!counters.length) return;
  const endpoint="https://script.google.com/macros/s/AKfycbyPnL4xJaUOd6z183MDd7tpQ6u0OXLOUv5BVGS5SB-sp7w9Hr_JYI3g-Iulmh6Tc0tG/exec";
  const hostMatches=(host,domain)=>host===domain || host.endsWith("."+domain);
  function source() {
    const tag=new URLSearchParams(location.search).get("utm_source")?.trim().toLowerCase();
    if (["threads","threads.net","threads.com"].includes(tag)) return "threads";
    if (["line","facebook","instagram","google"].includes(tag)) return tag;
    if (!document.referrer) return "unknown";
    try {
      const url=new URL(document.referrer);
      if (url.origin===location.origin) return "internal";
      const h=url.hostname.toLowerCase();
      if (hostMatches(h,"threads.com") || hostMatches(h,"threads.net")) return "threads";
      if (hostMatches(h,"line.me")) return "line";
      if (hostMatches(h,"facebook.com") || hostMatches(h,"fb.com")) return "facebook";
      if (hostMatches(h,"instagram.com")) return "instagram";
      if (/^(?:[a-z0-9-]+\.)*google\.(?:com(?:\.tw)?|co\.jp|co\.uk)$/.test(h)) return "google";
      return url.protocol==="https:" || url.protocol==="http:" ? "other" : "unknown";
    } catch (_) { return "unknown"; }
  }
  function render(total) {
    if (!Number.isSafeInteger(total) || total<0) return;
    const value="累計瀏覽 "+new Intl.NumberFormat("zh-TW").format(total);
    for (const node of counters) { node.textContent=value; node.hidden=false; }
  }
  async function request(options) {
    const res=await fetch(endpoint,{credentials:"omit",referrerPolicy:"no-referrer",...options});
    if (!res.ok) throw Error("Counter unavailable");
    return res.json();
  }
  async function run() {
    if (document.visibilityState==="hidden") return;
    document.removeEventListener("visibilitychange",run);
    try {
      if (navigator.globalPrivacyControl!==true && navigator.doNotTrack!=="1") {
        const write=await request({method:"POST",body:JSON.stringify({source:source()}),keepalive:true,headers:{"Content-Type":"text/plain;charset=UTF-8"}});
        if (write.ok===true && Number.isSafeInteger(write.total)) {render(write.total);return;}
      }
    } catch (_) {}
    try { const read=await request({cache:"no-store"});render(read.total); } catch (_) {}
  }
  document.addEventListener("visibilitychange",run);
  run();
})();
