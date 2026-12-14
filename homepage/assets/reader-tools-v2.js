(function(){"use strict";
var fmt=new Intl.NumberFormat("ja-JP");
function yen(n){return fmt.format(n)+"円";}
function read(form,name){return form.elements.namedItem(name).valueAsNumber;}
function set(form,key,value){var el=form.querySelector('[data-output="'+key+'"]');if(el)el.textContent=value;}
function calculate(form){var out=form.querySelector(".tool-result");if(!form.checkValidity()){out.hidden=true;return;}out.hidden=false;
var m=read(form,"months"),a,b,al,bl,detail,state,verdict;
if(form.dataset.tool==="mobile"){var am=read(form,"a"),bm=read(form,"b"),ae=read(form,"aextra"),be=read(form,"bextra");a=m*am+ae;b=m*bm+be;al="今の契約";bl="乗り換え後";var monthly=am-bm,extra=be-ae;detail="月々の差額："+(monthly===0?"同額":yen(Math.abs(monthly))+(monthly>0?" 節約":" 増加"))+"。";if(monthly>0&&extra>0){var pay=Math.ceil(extra/monthly);detail+="追加費用を月額差で回収する目安："+fmt.format(pay)+"か月。";}else if(monthly>0&&extra<=0){detail+="追加費用の回収待ちはありません。";}}
else{var monthlyFee=read(form,"monthly"),annualFee=read(form,"yearly"),years=Math.ceil(m/12);a=m*monthlyFee;b=years*annualFee;al="月払い";bl="年払い";detail="月払いは"+m+"回、年払いは"+years+"回分の支払いで比較。年払いの途中返金はないものとして計算しています。";}
var d=a-b;state=d>0?"lower":d<0?"higher":"equal";verdict=d===0?"どちらも同じ総額です。":(d>0?bl:al)+"のほうがお得";
out.querySelector(".tool-summary").dataset.state=state;set(form,"period",m+"か月間の支払総額の差");set(form,"difference",yen(Math.abs(d)));set(form,"verdict",verdict);set(form,"a",yen(a));set(form,"b",yen(b));set(form,"detail",detail);
var max=Math.max(a,b,1);out.querySelector('[data-bar="a"]').max=max;out.querySelector('[data-bar="a"]').value=a;out.querySelector('[data-bar="b"]').max=max;out.querySelector('[data-bar="b"]').value=b;
}
document.querySelectorAll("form[data-tool]").forEach(function(form){var submit=form.querySelector('[data-calculate]'),reset=form.querySelector('[data-reset]');form.addEventListener("submit",function(e){e.preventDefault();calculate(form);});submit.addEventListener("click",function(){if(form.reportValidity())calculate(form);});form.addEventListener("input",function(){calculate(form);});reset.addEventListener("click",function(){form.reset();calculate(form);});submit.disabled=false;reset.disabled=false;calculate(form);});
document.querySelectorAll("[data-check]").forEach(function(box){var items=Array.from(box.querySelectorAll("input[type=checkbox]")),bar=box.querySelector("progress"),status=box.querySelector(".tool-result"),reset=box.querySelector("[data-clear]");function update(){var n=items.filter(function(x){return x.checked;}).length;bar.max=items.length;bar.value=n;status.textContent=n+" / "+items.length+" 項目確認済み"+(n===items.length?" — すべて確認しました":"");}box.addEventListener("change",update);reset.addEventListener("click",function(){items.forEach(function(x){x.checked=false;});update();});reset.disabled=false;update();});
})();