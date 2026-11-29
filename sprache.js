/* Erzeugt von tools/bauen.js, nicht von Hand ändern. Leitet beim ersten Besuch der deutschen Seiten auf die Systemsprache um. */
(function(){
  try{
    var L=["en","fr","es","it","nl","pl","pt","tr","ru","hi","id","ar","ja","bn","ur","vi","fil","ko","th","mr","te","ta","fa","pa","sw","ha","gu","jv","uk","ro","ml","kn","my","he","el","cs","hu","sv","km"];
    if(/bot|crawl|spider|google|bing|slurp|baidu|yandex|duckduck/i.test(navigator.userAgent||""))return;
    try{if(localStorage.getItem("chs-lang"))return}catch(e){}
    var al={iw:"he","in":"id",tl:"fil"};
    var ls=navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||""];
    var k=null;
    for(var i=0;i<ls.length;i++){
      var p=String(ls[i]).toLowerCase().split("-")[0];p=al[p]||p;
      if(p==="de")return;
      if(L.indexOf(p)>-1){k=p;break}
    }
    if(!k)return;
    var path=location.pathname.replace(/index\.html$/,"");
    var last=path.split("/").filter(Boolean).pop();
    var page=["lovebarometer","atoll","appbelix"].indexOf(last)>-1?last:"";
    var base=page?path.slice(0,path.lastIndexOf(page+"/")):path;
    if(base.slice(-1)!=="/")base+="/";
    var zu=base+k+"/"+(page?page+"/":"");
    location.replace(zu+location.search+location.hash);
  }catch(e){}
})();
