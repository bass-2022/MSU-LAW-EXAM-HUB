/* V4.4.2 authentication notifications; presentation only. */
(() => {
  "use strict";
  const messages = {
    adminLogin: ["เข้าสู่ระบบผู้ดูแลสำเร็จ", "ยินดีต้อนรับสู่ศูนย์ควบคุม SSB LAW EXAM HUB"],
    adminLogout: ["ออกจากระบบผู้ดูแลสำเร็จ", "ขอบคุณที่ดูแล SSB LAW EXAM HUB"],
    memberLogin: ["เข้าสู่ระบบสมาชิกสำเร็จ", "ยินดีต้อนรับกลับสู่ SSB LAW EXAM HUB"],
    memberLogout: ["ออกจากระบบสมาชิกสำเร็จ", "แล้วพบกันใหม่ ขอให้สนุกกับการเรียนกฎหมาย"]
  };
  const key = "ssb.auth.notice.v442";
  let timer;
  function show(event) {
    if (!Object.prototype.hasOwnProperty.call(messages,event)) return;
    let region = document.getElementById("ssb-auth-notice");
    if (!region) {
      region = document.createElement("div");
      region.id = "ssb-auth-notice";
      region.setAttribute("role","status");
      region.setAttribute("aria-live","polite");
      region.setAttribute("aria-atomic","true");
      document.body.append(region);
    }
    clearTimeout(timer);
    const card = document.createElement("div"); card.className = "ssb-auth-card";
    const mark = document.createElementNS("http://www.w3.org/2000/svg","svg");
    mark.setAttribute("viewBox","0 0 24 24"); mark.setAttribute("aria-hidden","true");
    mark.setAttribute("fill","none"); mark.setAttribute("stroke","currentColor");
    mark.setAttribute("stroke-width","1.8"); mark.setAttribute("stroke-linecap","round");mark.setAttribute("stroke-linejoin","round");
    const circle = document.createElementNS(mark.namespaceURI,"circle");circle.setAttribute("cx","12");circle.setAttribute("cy","12");circle.setAttribute("r","9");
    const tick = document.createElementNS(mark.namespaceURI,"path");tick.setAttribute("d","m8 12 2.5 2.5L16 9");mark.append(circle,tick);
    const copy = document.createElement("div");copy.className = "ssb-auth-copy";
    const title = document.createElement("strong");title.textContent = messages[event][0];
    const description = document.createElement("span");description.textContent = messages[event][1];copy.append(title,description);
    const close = document.createElement("button");close.type="button";close.className="ssb-auth-close";close.setAttribute("aria-label","ปิดการแจ้งเตือน");close.textContent="×";
    const dismiss = () => {clearTimeout(timer);region.replaceChildren();};
    close.addEventListener("click",dismiss);
    card.append(mark,copy,close);region.replaceChildren(card);
    timer = setTimeout(dismiss,6500);
  }
  function next(event) {
    if (!Object.prototype.hasOwnProperty.call(messages,event)) return;
    try {sessionStorage.setItem(key,JSON.stringify({event,at:Date.now()}));}catch (_) {}
  }
  function consume() {
    try {
      const raw=sessionStorage.getItem(key);
      sessionStorage.removeItem(key);
      if(raw){const item=JSON.parse(raw);if(Date.now()-item.at>=0 && Date.now()-item.at<60000)show(item.event);}
    }catch (_) {}
  }
  window.SSBAuthNotice=Object.freeze({show,next});
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",consume,{once:true});else consume();
})();
