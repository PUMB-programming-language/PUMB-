/* Pump Plus 21.21.2 — интерпретатор языка */
(function(){
var VER="21.21.2";
function Ret(v){this.v=v}
var BRK={},CNT={};
var KW=["set","keep","title","say","log","h","text","style","image","link","input","button","row","table","page","go","every","load","each","repeat","while","if","elif","else","fn","return","stop","skip","toggle","add","use","end"];
function dist(a,b){var m=[],i,j;for(i=0;i<=a.length;i++)m[i]=[i];for(j=1;j<=b.length;j++)m[0][j]=j;
  for(i=1;i<=a.length;i++)for(j=1;j<=b.length;j++)m[i][j]=Math.min(m[i-1][j]+1,m[i][j-1]+1,m[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
  return m[a.length][b.length]}
function near(w){var b=null,bd=3;KW.forEach(function(k){var d=dist(w,k);if(d<bd){bd=d;b=k}});return b}
function count(a){return a.reduce(function(t,n){return t+1+count(n.body||[])+count(n.els||[])},0)}
var LV={info:["INFO","#2f81f7","log"],out:["OUT","#8b8b98","log"],dbg:["LOG","#8b8b98","log"],warn:["WARN","#d29922","warn"],error:["ERROR","#f85149","error"]};
function clog(l,m){var v=LV[l];
  console[v[2]]("%cPUMP%c "+v[0]+"%c "+m,"background:#6c3df4;color:#fff;font-weight:bold;padding:1px 6px;border-radius:3px","color:"+v[1]+";font-weight:bold","color:inherit")}
function parse(src){
  var lines=src.split("\n").map(function(t,k){return{t:t.trim(),n:k+1}}).filter(function(x){return x.t&&x.t[0]!=="#"}),i=0;
  var BL=["if","repeat","while","each","fn","button","row","page","every"];
  function stop(l){return l.t==="end"||l.t==="else"||l.t.indexOf("elif ")===0}
  function tail(){
    var l=lines[i];if(!l)return null;
    if(l.t==="else"){i++;return block()}
    if(l.t.indexOf("elif ")===0){i++;var b=block();return[{kw:"if",rest:l.t.slice(5),body:b,els:tail(),ln:l.n}]}
    return null;
  }
  function block(){
    var out=[];
    while(i<lines.length&&!stop(lines[i])){
      var l=lines[i++],kw=l.t.split(/\s+/)[0],rest=l.t.slice(kw.length).trim();
      if(BL.indexOf(kw)>=0){var b=block(),e=tail();i++;out.push({kw:kw,rest:rest,body:b,els:e,ln:l.n})}
      else out.push({kw:kw,rest:rest,t:l.t,ln:l.n});
    }
    return out;
  }
  var all=[];while(i<lines.length){all=all.concat(block());i++}
  return all;
}
var OPS={and:"&&",or:"||",not:"!"};
function js(e){return e.replace(/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|\b(and|or|not)\b/g,function(m,s,w){return s||OPS[w]})}
function start(root,src){
  (window._pt||[]).forEach(clearInterval);window._pt=[];var t0=performance.now();
  root.innerHTML="";
  var K="pump:"+location.pathname+":",keeps=[],pages={},pg=null,pgBase=0,curPage="",ups=[],last=null,cur=root,rebuild=false;
  var env={
    random:function(n){return Math.floor(Math.random()*n)},len:function(x){return x.length},
    push:function(a,x){a.push(x)},remove:function(a,x){var k=a.indexOf(x);if(k>=0)a.splice(k,1)},
    keys:Object.keys,sum:function(a){return a.reduce(function(x,y){return x+y},0)},sortby:function(a,k){return a.slice().sort(function(x,y){return x[k]>y[k]?1:-1})},num:Number,str:String,upper:function(x){return String(x).toUpperCase()},lower:function(x){return String(x).toLowerCase()},
    join:function(a,s){return a.join(s===undefined?", ":s)},now:function(){return new Date().toLocaleTimeString()}
  };
  var log=document.createElement("pre");log.style.cssText="white-space:pre-wrap;margin:8px 0 0";
  function ev(e,s){return new Function("v","with(v){return("+js(e)+")}")(s||env)}
  function fmt(t,s){return String(t).replace(/\{([^{}]+)\}/g,function(m,e){try{return ev(e,s)}catch(_){return m}})}
  function add(tag,f){
    var el=document.createElement(tag);cur.appendChild(el);last=el;
    if(f){var u=function(){try{f(el)}catch(e){el.textContent="Ошибка: "+e.message}};if(!rebuild)ups.push(u);u()}
    return el;
  }
  function refresh(){
    ups.forEach(function(u){u()});
    keeps.forEach(function(k){try{localStorage.setItem(K+k,JSON.stringify(env[k]))}catch(e){}});
  }
  function run(ns,s){
    ns.forEach(function(n){
      try{step(n,s)}catch(e){
        if(e instanceof Ret||e===BRK||e===CNT)throw e;
        var d=document.createElement("div");d.style.color="#e33";
        d.textContent="Ошибка (строка "+n.ln+"): "+e.message;log.appendChild(d);clog("error","line "+n.ln+"  "+e.message);
      }
    });
  }
  function showPage(name){
    var p=pages[name];if(!p)throw Error("нет страницы «"+name+"»");
    curPage=name;ups.length=pgBase;pg.innerHTML="";
    var pc=cur,pr=rebuild;cur=pg;rebuild=false;
    try{run(p.body,env)}finally{cur=pc;rebuild=pr}
    try{location.hash=name}catch(e){}
  }
  function assign(s,name,val){var o=s;while(o&&o!==Object.prototype&&!Object.prototype.hasOwnProperty.call(o,name))o=Object.getPrototypeOf(o);((o&&o!==Object.prototype)?o:s)[name]=val}
  function safe(b,s){try{run(b,s)}catch(e){if(!(e instanceof Ret)&&e!==BRK&&e!==CNT)throw e}}
  function step(n,s){
    var r=n.rest;
    switch(n.kw){
      case"set":{
        var m=r.match(/^(\w+)\s*=\s*([\s\S]+)$/);if(!m)throw Error("нужно: set имя = значение");
        var val=ev(m[2],s),o=s;
        while(o&&o!==Object.prototype&&!Object.prototype.hasOwnProperty.call(o,m[1]))o=Object.getPrototypeOf(o);
        ((o&&o!==Object.prototype)?o:s)[m[1]]=val;break;
      }
      case"keep":r.split(/[,\s]+/).forEach(function(k){
        if(!k)return;keeps.push(k);
        try{var v=localStorage.getItem(K+k);if(v!==null)env[k]=JSON.parse(v)}catch(e){}
      });break;
      case"title":document.title=fmt(ev(r,s),s);break;
      case"say":{var sm=fmt(ev(r,s),s);log.appendChild(document.createTextNode(sm+"\n"));clog("out",sm);break}
      case"log":clog("dbg",fmt(ev(r,s),s));break;
      case"h":add("h2",function(el){el.textContent=fmt(ev(r,s),s)});break;
      case"text":add("p",function(el){el.textContent=fmt(ev(r,s),s)});break;
      case"style":if(last)last.style.cssText+=ev(r,s);break;
      case"image":add("img",function(el){el.src=ev(r,s);el.style.maxWidth="100%"});break;
      case"link":{var a=ev("["+r+"]",s);add("a",function(el){el.textContent=fmt(a[0],s);el.href=a[1]});break}
      case"input":{
        var mm=r.match(/^(\w+)\s*(.*)$/),nm=mm[1];
        if(env[nm]===undefined)env[nm]="";
        var ie=add("input",function(el){if(el.value!==String(env[nm]))el.value=env[nm]});
        ie.placeholder=mm[2]?ev(mm[2],s):"";
        ie.oninput=function(){env[nm]=ie.value;refresh()};break;
      }
      case"button":{
        var b=add("button",function(el){el.textContent=fmt(ev(r,s),s)});
        b.onclick=function(){safe(n.body,s);refresh()};break;
      }
      case"row":{
        var d=add("div");d.style.cssText="display:flex;gap:8px;align-items:center;flex-wrap:wrap";
        var pc=cur;cur=d;run(n.body,s);cur=pc;break;
      }
      case"if":run(ev(r,s)?n.body:(n.els||[]),s);break;
      case"repeat":{var c=ev(r,s);for(var i=1;i<=c;i++){s.i=i;try{run(n.body,s)}catch(e){if(e===BRK)break;if(e!==CNT)throw e}}break}
      case"while":{var g=0;while(ev(r,s)&&g++<100000){try{run(n.body,s)}catch(e){if(e===BRK)break;if(e!==CNT)throw e}}break}
      case"each":{
        var em=r.match(/^(\w+)\s+in\s+([\s\S]+)$/);if(!em)throw Error("нужно: each x in список");
        var box=add("div");
        var build=function(){
          box.innerHTML="";var pc2=cur,pr=rebuild;cur=box;rebuild=true;
          try{var ar2=ev(em[2],s)||[];for(var k=0;k<ar2.length;k++){var l=Object.create(s);l[em[1]]=ar2[k];l.i=k+1;try{run(n.body,l)}catch(e){if(e===BRK)break;if(e!==CNT)throw e}}}
          finally{cur=pc2;rebuild=pr}
        };
        build();if(!rebuild)ups.push(build);break;
      }
      case"page":{var pn=r.replace(/^"|"$/g,"");pages[pn]=n;if(!pg){pg=add("div");pgBase=ups.length;showPage(pn)}break}
      case"go":showPage(ev(r,s));break;
      case"every":window._pt.push(setInterval(function(){safe(n.body,s);refresh()},ev(r,s)*1000));break;
      case"load":{
        var lm=r.match(/^([\s\S]+?)\s+into\s+(\w+)$/);if(!lm)throw Error('нужно: load "url" into имя');
        fetch(ev(lm[1],s)).then(function(x){return x.text()}).then(function(t){try{env[lm[2]]=JSON.parse(t)}catch(e){env[lm[2]]=t}refresh()})
          .catch(function(e){log.appendChild(document.createTextNode("Ошибка load: "+e.message+"\n"))});break;
      }
      case"fn":{
        var p=r.split(/\s+/),name=p.shift();
        env[name]=function(){
          var a=arguments,l=Object.create(env);
          p.forEach(function(q,k){l[q]=a[k]});
          try{run(n.body,l)}catch(e){if(e instanceof Ret)return e.v;throw e}
        };break;
      }
      case"return":case"give":throw new Ret(r?ev(r,s):undefined);
      case"stop":throw BRK;
      case"skip":throw CNT;
      case"toggle":assign(s,r,!ev(r,s));break;
      case"add":{
        var am=r.match(/^([\s\S]+?)\s+to\s+(\w+)$/);if(!am)throw Error("нужно: add значение to имя");
        var av=ev(am[1],s),tv=ev(am[2],s);
        if(Array.isArray(tv))tv.push(av);else assign(s,am[2],(tv||0)+av);break;
      }
      case"table":add("table",function(el){
        var rows=ev(r,s)||[],cols=rows.length?Object.keys(rows[0]):[];
        el.innerHTML="";el.style.cssText="border-collapse:collapse;margin:6px 0";
        function cell(tag,txt,tr){var c=document.createElement(tag);c.textContent=txt;c.style.cssText="border:1px solid #888;padding:4px 10px;text-align:left";tr.appendChild(c)}
        var hr=document.createElement("tr");cols.forEach(function(c){cell("th",c,hr)});el.appendChild(hr);
        rows.forEach(function(rw){var tr=document.createElement("tr");cols.forEach(function(c){cell("td",rw[c],tr)});el.appendChild(tr)});
      });break;
      default:
        if(/^\w+\(/.test(n.t)){ev(n.t,s);break}
        var sg=near(n.kw);throw Error("неизвестная команда «"+n.kw+"»"+(sg?". Возможно, вы имели в виду «"+sg+"»":""));
    }
  }
  var ast=parse(src);run(ast,env);clog("info","program started | "+count(ast)+" statements | "+Object.keys(pages).length+" pages | "+(performance.now()-t0).toFixed(1)+" ms");
  root.appendChild(log);
  var sig=document.createElement("div");sig.style.cssText="margin-top:14px;font-size:12px;opacity:.55";
  sig.textContent="⚡ Сделано на Pump Plus "+VER;root.appendChild(sig);
  window.onhashchange=function(){var h=decodeURIComponent(location.hash.slice(1));if(pg&&pages[h]&&h!==curPage)showPage(h)};
}
console.log("%cPUMP PLUS%c v"+VER+"%c  language runtime","background:#6c3df4;color:#fff;font-weight:bold;padding:2px 8px;border-radius:3px","color:#6c3df4;font-weight:bold","color:#8b8b98");
function mount(root,src){
  var re=/^\s*use\s+"([^"]+)"\s*$/gm,fs=[],x;
  while((x=re.exec(src)))fs.push(x[1]);
  return Promise.all(fs.map(function(f){return fetch(f).then(function(r){return r.text()})})).then(function(ts){
    start(root,ts.join("\n")+"\n"+src.replace(/^\s*use\s+"[^"]+"\s*$/gm,"#"));
  }).catch(function(e){root.textContent="Ошибка Pump Plus: "+e.message});
}
document.addEventListener("DOMContentLoaded",function(){
  document.querySelectorAll('script[type="text/pump"]').forEach(function(s){
    var d=document.createElement("div");s.parentNode.insertBefore(d,s);
    if(s.src)fetch(s.src).then(function(r){return r.text()}).then(function(t){mount(d,t)});
    else mount(d,s.textContent);
  });
});
window.Pump={mount:mount,parse:parse,version:VER};
})();
