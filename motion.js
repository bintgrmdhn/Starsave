/* motion layer: tab direction, new-row highlight, theme crossfade */
(function(){
  var reduce=window.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches;
  var ORDER=["home","sum","tx","goals","assets","reports","export","me"],prev="home";
  var orig=window.showTab;
  if(typeof orig==="function"){
    window.showTab=function(t){
      var d=Math.sign(ORDER.indexOf(t)-ORDER.indexOf(prev))||0;
      document.documentElement.style.setProperty("--tdir",d);
      prev=t;return orig.apply(this,arguments);
    };
  }
  var list=document.getElementById("list");
  if(list&&!reduce){
    var seen=[],ready=false;
    new MutationObserver(function(){
      var rows=[].slice.call(list.querySelectorAll(".item[data-id]"));
      var ids=rows.map(function(r){return r.dataset.id});
      if(ready&&ids.length>seen.length&&ids.length-seen.length<=2&&seen.every(function(i){return ids.indexOf(i)>-1})){
        rows.forEach(function(r){if(seen.indexOf(r.dataset.id)<0){r.classList.add("fresh");setTimeout(function(){r.classList.remove("fresh")},1500)}});
      }
      seen=ids;ready=true;
    }).observe(list,{childList:true});
  }
  ["mb"].forEach(function(id){var b=document.getElementById(id);if(b)b.addEventListener("click",fade,true)});
  document.querySelectorAll("#thm button").forEach(function(b){b.addEventListener("click",fade,true)});
  function fade(){
    if(reduce)return;var h=document.documentElement;h.classList.add("themeX");
    clearTimeout(fade.t);fade.t=setTimeout(function(){h.classList.remove("themeX")},600);
  }
})();
