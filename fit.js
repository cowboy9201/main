/* 全遊戲共用：按鈕、訊息、顯示框與全螢幕的尺寸比例固定。
   以「全螢幕時的畫面大小」排版，再把整個遊戲畫面（含文字、框線、圓角、觸控範圍）一起等比縮放；全螢幕時倍率＝1，外觀不變。
   遊戲本身不知道有縮放，玩法、判定、存檔都不受影響。 */
(function(){
"use strict";
var W=window,D=document,host=null;
try{host=W.frameElement&&W.frameElement.id==="fitF"?W.parent:null}catch(e){}
/* ---------- 在縮放框裡的遊戲：全螢幕改由外層整頁進入，倍率才會一致 ---------- */
if(host){
 var H=host.document,fsE=function(){return H.fullscreenElement||H.webkitFullscreenElement||null},req=function(o){var d=H.documentElement;return(d.requestFullscreen||d.webkitRequestFullscreen).call(d,o)},ext=function(){return(H.exitFullscreen||H.webkitExitFullscreen).call(H)},get=function(){return fsE()?D.documentElement:null};
 ["fullscreenElement","webkitFullscreenElement"].forEach(function(k){try{Object.defineProperty(D,k,{configurable:true,get:get})}catch(e){}});
 try{Element.prototype.requestFullscreen=req;Element.prototype.webkitRequestFullscreen=req;D.exitFullscreen=ext;D.webkitExitFullscreen=ext}catch(e){}
 D.addEventListener("click",function(e){var b=e.target&&e.target.closest&&e.target.closest("[onclick*='location.reload']");if(b)host.__fitReload=1},true);
 return;
}
if(W.top!==W)return;
/* ---------- 倍率：目前可用畫面 ÷ 全螢幕畫面 ---------- */
var A=function(){return Math.max(screen.width,screen.height)},B=function(){return Math.min(screen.width,screen.height)},isFs=function(){return!!(D.fullscreenElement||D.webkitFullscreenElement)};
var ua=navigator.userAgent,mobile=/Android|iPhone|iPad|iPod/i.test(ua)||/Macintosh/.test(ua)&&navigator.maxTouchPoints>1;
function rate(w,h){
 var a=A(),b=B(),land=w>=h,rw=land?a:b,rh=land?b:a;
 if(!mobile&&land!==(screen.width>=screen.height)){rw=land?b:b*9/16;rh=land?b*9/16:b} /* 電腦上拉成另一種方向的視窗：以同高（同寬）的直式（橫式）畫面為基準 */
 return isFs()?w/rw:Math.min(w/rw,h/rh);
}
/* ---------- 手機、平板：用瀏覽器原生的檢視區縮放 ---------- */
if(mobile){
 var meta=null,org="",cur=1,off=false,lw=0,lh=0;
 var real=function(){var v=W.visualViewport;return v?[v.width*v.scale,v.height*v.scale]:[W.innerWidth*cur,W.innerHeight*cur]};
 var typing=function(){var a=D.activeElement;return!!a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)};
 var put=function(s){cur=s;meta.setAttribute("content",s===1?org:org.replace(/width\s*=\s*device-width/i,"width="+Math.round(lw/s)).replace(/initial-scale\s*=\s*[\d.]+/i,"initial-scale="+s+",minimum-scale="+s).replace(/maximum-scale\s*=\s*[\d.]+/i,"maximum-scale="+s))};
 var fitM=function(){
  if(off||!meta)return;var r=real(),w=Math.round(r[0]),h=Math.round(r[1]);if(!w||!h)return;
  if(typing()&&Math.abs(w-lw)<3&&h<lh)return; /* 只是跳出鍵盤：不縮放 */
  if(Math.abs(w-lw)<3&&Math.abs(h-lh)<3)return;
  lw=w;lh=h;var s=Math.round(Math.min(1,rate(w,h))*1000)/1000;if(s>.985)s=1;if(s===cur)return;put(s);
  if(s!==1){var n=0,seen=lw,chk=function(){if(cur!==s||lw!==seen||typing())return;if(Math.abs(W.innerWidth-seen)<3&&Math.abs(W.innerWidth-seen/s)>4){if(++n>1)put(1);else setTimeout(chk,1800)}};setTimeout(chk,1800)} /* 連續兩次確認瀏覽器完全不理會才還原成原本顯示，下次改變大小會再試 */
 };
 var find=function(){if(meta)return true;meta=D.querySelector('meta[name="viewport"]');if(!meta)return false;org=meta.getAttribute("content")||"";if(!/device-width/.test(org))off=true;fitM();return true};
 if(!find()){var mo=new MutationObserver(function(){if(find())mo.disconnect()});mo.observe(D.documentElement,{childList:true,subtree:true})}
 var later=function(){fitM();setTimeout(fitM,120);setTimeout(fitM,450)};
 W.addEventListener("resize",fitM);W.addEventListener("orientationchange",later);if(W.visualViewport)W.visualViewport.addEventListener("resize",fitM);
 ["fullscreenchange","webkitfullscreenchange"].forEach(function(n){D.addEventListener(n,later)});D.addEventListener("focusout",later);W.addEventListener("load",later);
 return;
}
/* ---------- 電腦：把遊戲放進同源的框，以全螢幕大小排版後整框縮放 ---------- */
if(!("srcdoc" in D.createElement("iframe"))||!D.doctype)return;
D.write('<plaintext id="fitSrc" style="display:none">'); /* 這行之後的遊戲原始碼先當純文字收下，不在外層執行 */
var made=false;
function make(){
 if(made)return;made=true;
 var p=D.getElementById("fitSrc");if(!p)return;var at="";[].forEach.call(D.documentElement.attributes,function(a){at+=" "+a.name+'="'+a.value.replace(/&/g,"&amp;").replace(/"/g,"&quot;")+'"'});
 var html="<!DOCTYPE html><html"+at+'><head><script src="fit.js"><\/script>'+p.textContent;p.remove();
 var st=D.createElement("style");st.textContent="html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:#000}#fitF{position:fixed;left:0;top:0;border:0;margin:0;padding:0;max-width:none;max-height:none;transform-origin:0 0;background:#000}";D.head.appendChild(st);
 var f=D.createElement("iframe");f.id="fitF";f.name=W.name||"";f.allow="fullscreen *; autoplay *; clipboard-read *; clipboard-write *; gamepad *; screen-wake-lock *";f.setAttribute("allowfullscreen","");
 var fit=function(){var w=W.innerWidth,h=W.innerHeight;if(!w||!h)return;var s=rate(w,h);if(Math.abs(s-1)<.004)s=1;var x=Math.round(w/s),y=Math.round(h/s);
  if(f._x!==x||f._y!==y){f._x=x;f._y=y;f.style.width=x+"px";f.style.height=y+"px"}f.style.transform=s===1?"none":"scale("+w/x+","+h/y+")"};
 fit();D.body.appendChild(f);
 var c=f.contentWindow,d=f.contentDocument;d.open();d.write(html);d.close();html="";
 var name=function(){try{W.name=f.contentWindow.name}catch(e){}};
 W.addEventListener("resize",fit);["fullscreenchange","webkitfullscreenchange"].forEach(function(n){D.addEventListener(n,function(){fit();try{f.contentDocument.dispatchEvent(new Event("fullscreenchange"))}catch(e){}})});
 W.addEventListener("beforeunload",name);W.addEventListener("pagehide",name);
 var home=function(){W.location.replace(W.location.pathname+W.location.search)};
 W.addEventListener("popstate",function(){if(!W.location.hash)home()}); /* 返回鍵：回選單 */
 c.addEventListener("pagehide",function(){name();setTimeout(function(){f.style.visibility="hidden";if(W.__fitReload)W.location.reload();else home()},0)}); /* 遊戲裡按「離開」：整頁回選單 */
 var ti=function(){try{var t=f.contentDocument.title;if(t&&D.title!==t)D.title=t}catch(e){}};f.addEventListener("load",function(){ti();try{f.contentWindow.focus()}catch(e){}});ti();
 W.addEventListener("focus",function(){try{f.contentWindow.focus()}catch(e){}});
}
if(D.readyState==="loading")D.addEventListener("DOMContentLoaded",make);else make();
})();
