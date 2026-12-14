(function () {"use strict";
var fmt = new Intl.NumberFormat("ja-JP");
function yen(n){return fmt.format(n)+"円";}
function result(a,b,al,bl){var d=Math.abs(a-b);return al+"："+yen(a)+"\n"+bl+"："+yen(b)+"\n"+(d===0?"両方の費用は同額です。":(a<b?al:bl)+"のほうが"+yen(d)+"安くなります。");}
function read(form,name){var el=form.elements.namedItem(name);return el.valueAsNumber;}
document.querySelectorAll("form[data-tool]").forEach(function(form){function calculate(){if(!form.checkValidity())return;var m=read(form,"months"),a,b;
if(form.dataset.tool==="mobile"){a=m*read(form,"a")+read(form,"aextra");b=m*read(form,"b")+read(form,"bextra");form.querySelector(".tool-result").textContent=result(a,b,"現在の契約","変更後の契約");}
if(form.dataset.tool==="subscription"){a=m*read(form,"monthly");b=Math.ceil(m/12)*read(form,"yearly");form.querySelector(".tool-result").textContent=result(a,b,"月払い","年払い");}}
form.addEventListener("submit",function(e){e.preventDefault();calculate();});});
document.querySelectorAll("[data-check]").forEach(function(box){var items=Array.from(box.querySelectorAll("input[type=checkbox]"));function update(){box.querySelector(".tool-result").textContent=items.filter(function(x){return x.checked;}).length+" / "+items.length+" 項目確認済み";}box.addEventListener("change",update);update();});
})();