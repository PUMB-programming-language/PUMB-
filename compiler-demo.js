// Мини-компилятор формул Pump Plus -> JavaScript
function lex(s){var t=[],re=/\s*(\d+\.?\d*|"[^"]*"|[A-Za-z_\u0400-\u04FF][\w\u0400-\u04FF]*|==|!=|<=|>=|[-+*\/%()<>!,])/y,m;
  while(re.lastIndex<s.length&&(m=re.exec(s)))t.push(m[1]);return t}
var P={or:1,and:2,"==":3,"!=":3,"<":4,">":4,"<=":4,">=":4,"+":5,"-":5,"*":6,"/":6,"%":6};
function parse(tok){var i=0;
  function prim(){var t=tok[i++];
    if(t==="("){var e=expr(0);i++;return e}
    if(t==="-"||t==="not"||t==="!")return{op:"u"+t,a:prim()};
    if(/^\d/.test(t))return{num:+t};
    if(t[0]==='"')return{str:t.slice(1,-1)};
    var n={id:t};
    while(tok[i]==="("){i++;var a=[];while(tok[i]!==")"){a.push(expr(0));if(tok[i]===",")i++}i++;n={call:n,args:a}}
    return n}
  function expr(min){var l=prim();
    while(typeof P[tok[i]]==="number"&&P[tok[i]]>=min){var op=tok[i++];l={op:op,a:l,b:expr(P[op]+1)}}
    return l}
  return expr(0)}
var M={and:"&&",or:"||","==":"===","!=":"!=="};
function gen(n){
  if(n.num!==undefined)return String(n.num);
  if(n.str!==undefined)return JSON.stringify(n.str);
  if(n.id)return "v."+n.id;
  if(n.call)return gen(n.call)+"("+n.args.map(gen).join(",")+")";
  if(n.op[0]==="u")return "("+(n.op==="u-"?"-":"!")+gen(n.a)+")";
  return "("+gen(n.a)+" "+(M[n.op]||n.op)+" "+gen(n.b)+")"}
function compile(src){return new Function("v","return "+gen(parse(lex(src))))}
if(typeof module!=="undefined"&&require.main===module){
  var f=compile("score + 1 * 2 > 4 and not done");
  console.log(gen(parse(lex("score + 1 * 2 > 4 and not done"))));
  console.log(f({score:3,done:false}));
}
module.exports={compile:compile};
