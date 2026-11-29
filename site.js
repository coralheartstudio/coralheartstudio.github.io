/* Anschrift wird aus derselben Quelle geladen wie in der Lovebarometer-App (Admin > Postanschrift). Nur dort ändern. */
(function(){
  var FALLBACK="E-Mail: lovebarometer@gmx.de";
  function set(t){[].forEach.call(document.querySelectorAll(".addr"),function(e){e.innerHTML=t})}
  if(!document.querySelector(".addr"))return;
  fetch("https://firestore.googleapis.com/v1/projects/liebesbarometer-11a02/databases/(default)/documents/config/legal")
    .then(function(r){return r.json()})
    .then(function(d){
      var a=d&&d.fields&&d.fields.address&&d.fields.address.stringValue;
      if(!a){set(FALLBACK);return}
      set(a.replace(/\r/g,"").trim().slice(0,400).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/\n/g,"<br>"));
    })
    .catch(function(){set(FALLBACK)});
})();
