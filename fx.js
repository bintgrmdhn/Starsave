/* motion v2: pointer light, lens nav, aurora drift, ring sweep, value glow, press light */
(function(){
  /* ---- icon rail: label floats beside the icon on hover/focus, the rail never widens ---- */
  var tip=document.createElement("div");tip.id="sidetip";tip.setAttribute("role","tooltip");document.body.appendChild(tip);
  var TSEL=".side .snv,.side .abtn,.side .suser";
  function tipText(b){
    if(b.classList.contains("suser")){var n=document.getElementById("sname");return n?n.textContent:""}
    var l=b.querySelector(".lbl");return l?l.textContent.trim():""
  }
  function showTip(b){
    if(!window.matchMedia("(min-width:1024px)").matches)return;
    var sd=document.getElementById("side");if(sd&&sd.classList.contains("open"))return;
    var t=tipText(b);if(!t)return;
    b.removeAttribute("title");
    tip.textContent=t;var r=b.getBoundingClientRect();
    tip.style.left=(r.right+14)+"px";tip.style.top=(r.top+r.height/2)+"px";tip.classList.add("on");
  }
  function hideTip(){tip.classList.remove("on")}
  document.addEventListener("mouseover",function(e){var b=e.target.closest&&e.target.closest(TSEL);if(b)showTip(b)});
  document.addEventListener("mouseout",function(e){var b=e.target.closest&&e.target.closest(TSEL);if(b&&!(e.relatedTarget&&b.contains(e.relatedTarget)))hideTip()});
  document.addEventListener("focusin",function(e){var b=e.target.closest&&e.target.closest(TSEL);if(b&&e.target.matches(":focus-visible"))showTip(b)});
  document.addEventListener("focusout",hideTip);
  window.addEventListener("scroll",hideTip,{passive:true});

  /* ---- the logo at the top of the rail expands / collapses it; the choice is remembered ---- */
  var side=document.getElementById("side"),brand=side&&side.querySelector(".sbrand");
  if(brand){
    brand.setAttribute("role","button");brand.setAttribute("tabindex","0");
    var KEY="starsave:rail";
    function setOpen(o,save){
      side.classList.toggle("open",o);brand.setAttribute("aria-expanded",String(o));
      brand.setAttribute("aria-label",o?"Ciutkan menu":"Lebarkan menu");hideTip();
      if(save)try{localStorage.setItem(KEY,o?"1":"0")}catch(e){}
    }
    var saved=false;try{saved=localStorage.getItem(KEY)==="1"}catch(e){}
    setOpen(saved,false);
    brand.addEventListener("click",function(){setOpen(!side.classList.contains("open"),true)});
    brand.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();brand.click()}});
  }
  var reduce=window.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches;
  var fine=window.matchMedia&&matchMedia("(hover:hover) and (pointer:fine)").matches;
  if(reduce)return;
  var body=document.body;

  /* ---- active tab: lens slide + aurora drift + ring sweep ---- */
  var DRIFT={home:[0,0],sum:[-3,2],tx:[3,-2],goals:[-4,-3],assets:[4,3],reports:[-2,4],export:[2,-4],me:[0,3]};
  var NAVS=["#bnav [data-tab]",".side .snv[data-tab]"];
  function onBtn(sel){var l=document.querySelectorAll(sel);for(var i=0;i<l.length;i++)if(l[i].classList.contains("on"))return l[i];return null}
  function snap(sel){var e=onBtn(sel);if(!e)return null;var r=e.getBoundingClientRect();return r.width?{el:e,r:r}:null}
  function nudge(p,sel){
    if(!p)return;var n=onBtn(sel);if(!n||n===p.el)return;
    var r=n.getBoundingClientRect();if(!r.width)return;
    n.style.setProperty("--dx",(p.r.left-r.left)+"px");n.style.setProperty("--dy",(p.r.top-r.top)+"px");
  }
  function clearLens(){NAVS.forEach(function(s){document.querySelectorAll(s).forEach(function(b){b.style.removeProperty("--dx");b.style.removeProperty("--dy")})})}
  function sweep(root){
    (root||document).querySelectorAll(".rng,.gring").forEach(function(el){
      var v=el.style.getPropertyValue("--p");if(!v)return;
      el.style.transition="none";el.style.setProperty("--p","0");void el.offsetWidth;el.style.transition="";
      requestAnimationFrame(function(){el.style.setProperty("--p",v)});
    });
  }
  var base=window.showTab;
  if(typeof base==="function"){
    window.showTab=function(t){
      var snaps=NAVS.map(snap);clearLens();
      var out=base.apply(this,arguments);
      NAVS.forEach(function(s,i){nudge(snaps[i],s)});
      var d=DRIFT[t]||[0,0];body.style.setProperty("--ax",d[0]+"%");body.style.setProperty("--ay",d[1]+"%");
      requestAnimationFrame(function(){sweep(document.getElementById("t-"+t))});
      return out;
    };
  }
  var gl=document.getElementById("gl");
  if(gl)new MutationObserver(function(){sweep(gl)}).observe(gl,{childList:true});

  /* ---- numbers glow when they change ---- */
  var cu=window.countUp;
  if(typeof cu==="function"){
    window.countUp=function(el,to){
      var from=el._v||0,first=!el._seen;el._seen=true;
      var out=cu.apply(this,arguments);
      var hidden=false;try{hidden=!!hideBal}catch(e){}
      if(!first&&!hidden&&to!==from){
        var good=el.id==="exp"?to<from:to>from;
        el.classList.remove("pgood","pbad");void el.offsetWidth;
        el.classList.add(good?"pgood":"pbad");
        clearTimeout(el._gt);el._gt=setTimeout(function(){el.classList.remove("pgood","pbad")},1200);
      }
      return out;
    };
  }

  /* ---- press: pool of light from the touch point ---- */
  document.addEventListener("pointerdown",function(e){
    var t=e.target.closest&&e.target.closest(".abtn,.gplus,.gbtn,.sr");
    if(!t||t.disabled||t.matches(".bfab"))return;
    var r=t.getBoundingClientRect(),s=document.createElement("span");
    s.className="rip";s.style.left=(e.clientX-r.left)+"px";s.style.top=(e.clientY-r.top)+"px";
    s.style.setProperty("--rs",Math.max(r.width,r.height)*2.4/10);
    t.appendChild(s);s.addEventListener("animationend",function(){s.remove()});
  },{passive:true});

  /* ---- pointer light, tilt and aurora parallax (mouse devices only) ---- */
  if(!fine)return;
  var SEL=".card,.gc,.acard2,.rcard,.dk,.rk>div",lit=[],last=null,raf=0;
  function park(c){c.style.setProperty("--mx","-500px");c.style.setProperty("--my","-500px");c.style.setProperty("--tx","0");c.style.setProperty("--ty","0")}
  document.addEventListener("pointermove",function(e){
    last=e;if(raf)return;
    raf=requestAnimationFrame(function(){
      raf=0;var ev=last;
      body.style.setProperty("--px",(ev.clientX/innerWidth*2-1).toFixed(3));
      body.style.setProperty("--py",(ev.clientY/innerHeight*2-1).toFixed(3));
      var now=[],n=ev.target&&ev.target.closest?ev.target.closest(SEL):null;
      while(n){now.push(n);n=n.parentElement&&n.parentElement.closest(SEL)}
      lit.forEach(function(c){if(now.indexOf(c)<0)park(c)});
      now.forEach(function(c){
        var r=c.getBoundingClientRect();
        c.style.setProperty("--mx",(ev.clientX-r.left)+"px");c.style.setProperty("--my",(ev.clientY-r.top)+"px");
        if(c.classList.contains("dk")){
          c.style.setProperty("--tx",((ev.clientX-r.left)/r.width*2-1).toFixed(3));
          c.style.setProperty("--ty",((ev.clientY-r.top)/r.height*2-1).toFixed(3));
        }
      });
      lit=now;
    });
  },{passive:true});
  document.addEventListener("pointerleave",function(){lit.forEach(park);lit=[]});
})();
