/* custom profile photo: stored per account in localStorage, resized to 256px */
(function(){
  var PFX="starsave:avatar:",SIZE=256;
  var pav=document.getElementById("pav"),sav=document.getElementById("sav"),
      pmail=document.getElementById("pmail"),file=document.getElementById("phf"),
      eph=document.getElementById("eph"),rph=document.getElementById("rph");
  if(!pav||!file)return;
  var tr=function(s){try{return (window.lang==="en"&&window.T&&T[s])||s}catch(e){return s}};
  function key(){var m=(pmail.textContent||"").trim().toLowerCase();return m?PFX+m:null}
  function get(){try{var k=key();return k?localStorage.getItem(k):null}catch(e){return null}}
  function put(v){try{var k=key();if(!k)return false;if(v)localStorage.setItem(k,v);else localStorage.removeItem(k);return true}catch(e){return false}}
  function paint(el,src){
    if(src){el.style.backgroundImage="url("+src+")";el.classList.add("has-img")}
    else{el.style.backgroundImage="";el.classList.remove("has-img")}
  }
  function apply(){var s=get();paint(pav,s);if(sav)paint(sav,s);rph.hidden=!s}
  function say(m){if(typeof window.toast==="function")window.toast(m)}
  function pick(){file.value="";file.click()}
  pav.addEventListener("click",pick);eph.addEventListener("click",pick);
  rph.addEventListener("click",function(){put(null);apply();say("Foto dihapus.")});
  file.addEventListener("change",function(){
    var f=file.files&&file.files[0];if(!f)return;
    if(!/^image\//.test(f.type)){say("File harus berupa gambar.");return}
    var url=URL.createObjectURL(f),img=new Image();
    img.onload=function(){
      var s=Math.min(img.naturalWidth,img.naturalHeight),sx=(img.naturalWidth-s)/2,sy=(img.naturalHeight-s)/2;
      var c=document.createElement("canvas");c.width=c.height=SIZE;
      var g=c.getContext("2d");g.imageSmoothingQuality="high";g.drawImage(img,sx,sy,s,s,0,0,SIZE,SIZE);
      URL.revokeObjectURL(url);
      var out;try{out=c.toDataURL("image/jpeg",.86)}catch(e){say("Gambar tidak bisa dibaca.");return}
      if(put(out)){apply();pav.classList.remove("swap");void pav.offsetWidth;pav.classList.add("swap");say("Foto profil diperbarui.")}
      else say("Gambar tidak bisa dibaca.");
    };
    img.onerror=function(){URL.revokeObjectURL(url);say("Gambar tidak bisa dibaca.")};
    img.src=url;
  });
  /* re-apply whenever the signed-in account changes */
  new MutationObserver(apply).observe(pmail,{childList:true,characterData:true,subtree:true});
  /* drop photos of accounts that no longer exist */
  try{
    var users=JSON.parse(localStorage.getItem("starsave:users")||"{}"),dead=[];
    for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&k.indexOf(PFX)===0&&!users[k.slice(PFX.length)])dead.push(k)}
    dead.forEach(function(k){localStorage.removeItem(k)});
  }catch(e){}
  apply();
})();
