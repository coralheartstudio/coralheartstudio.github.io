/* Sprachwähler: Wahl merken (damit die Spracherkennung auf den deutschen Seiten nicht erneut umleitet), Menü per Escape oder Klick daneben schließen. */
(function(){
  document.addEventListener("click",function(e){
    var t=e.target,a=t.closest?t.closest(".lang a[data-l]"):null;
    if(a){try{localStorage.setItem("chs-lang",a.getAttribute("data-l"))}catch(x){}}
    var d=document.querySelector(".lang[open]");
    if(d&&!d.contains(t))d.removeAttribute("open");
  });
  document.addEventListener("keydown",function(e){
    var d=document.querySelector(".lang[open]");
    if(e.key==="Escape"&&d){d.removeAttribute("open");d.querySelector("summary").focus()}
  });
})();
/* Name, Anschrift, E-Mail und Aufsichtsbehörde kommen aus dem Appbelix-Admin (config/legal). Nur dort ändern. */
(function(){
  var els=document.querySelectorAll("[data-legal]");
  if(!els.length)return;
  var URL="https://europe-west3-promotion-platform-app.cloudfunctions.net/getLegal";
  function fail(){[].forEach.call(els,function(e){if(e.tagName!=="A")e.textContent="Die Angaben konnten nicht geladen werden. Bitte später erneut versuchen."})}
  fetch(URL,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({data:{}})})
    .then(function(r){return r.json()})
    .then(function(j){
      var d=j&&j.result;if(!d||!d.name)throw new Error("leer");
      [].forEach.call(els,function(e){
        var k=e.getAttribute("data-legal");
        if(k==="block"){
          e.textContent="";
          [d.name,d.street,d.city,d.extra].filter(Boolean).forEach(function(l,i){if(i)e.appendChild(document.createElement("br"));e.appendChild(document.createTextNode(l))});
        }else if(k==="email"){e.textContent=d.email||"";e.href="mailto:"+(d.email||"")}
        else if(k==="authority"){e.textContent=d.authority||"die zuständige Aufsichtsbehörde"}
      });
    })
    .catch(fail);
})();
