(() => {
  'use strict';
  const form = document.querySelector('#erp-calculator');
  if (!form) return;
  const result = document.querySelector('#erp-result');
  const ratings = Array.from(document.querySelectorAll('#erp-ratings select'));
  const score = document.querySelector('#erp-score');
  const sheet = document.querySelector('#erp-print-sheet');
  const nf = new Intl.NumberFormat('ja-JP');
  const yen = value => nf.format(value) + '円';
  const h = value => nf.format(value) + '時間';
  const payback = (once, monthly) => once === 0 ? (monthly >= 0 ? '初期費用なし' : '回収できません') : monthly <= 0 ? '回収できません' : nf.format(Math.ceil(once / monthly)) + 'か月';
  const n = name => document.querySelector('#erp-' + name).valueAsNumber;
  const fieldNames = ['users','license','fixed','old','install','migration','training','before','after','admin','rate'];
  function evaluate() {
    const v = Object.fromEntries(fieldNames.map(key => [key,n(key)]));
    const recurring = v.users * v.license + v.fixed;
    const once = v.install + v.migration + v.training;
    const hours = v.before - v.after - v.admin;
    const labor = hours * v.rate;
    const direct = v.old - recurring;
    const total = months => ({gross: once + recurring * months, extra: once - direct * months, valued: once - (direct + labor) * months});
    return {v,recurring,once,hours,labor,direct,total,payCash:payback(once,direct),payValue:payback(once,direct+labor)};
  }
  function render() {
    const m = evaluate();
    const a = m.total(12), b = m.total(36);
    const hourly = m.hours===0 ? '作業時間は変わりません。' : m.hours>0
      ? '作業が月'+h(m.hours)+'減る想定です（'+yen(m.labor)+'相当）。'
      : '作業が月'+h(-m.hours)+'増える想定です（'+yen(-m.labor)+'相当）。';
    result.innerHTML = `
      <div class="tool-summary"><p>今回の試算</p><strong>${hourly}</strong><p>初期費用の回収目安：時間価値込み ${m.payValue} ／ 現金収支のみ ${m.payCash}</p></div>
      <dl class="erp-result-metrics"><div><dt>新たな月額費用</dt><dd>${yen(m.recurring)}</dd></div><div><dt>一時費用</dt><dd>${yen(m.once)}</dd></div></dl>
      <div class="table-scroll"><table class="about-table"><caption>現行の支出と比べた導入後のコスト（負の差額は改善）</caption><thead><tr><th scope="col">項目</th><th scope="col">1年</th><th scope="col">3年</th></tr></thead><tbody>
      <tr><th scope="row">新ツール直接費</th><td>${yen(a.gross)}</td><td>${yen(b.gross)}</td></tr>
      <tr><th scope="row">現金支出の差額</th><td>${yen(a.extra)}</td><td>${yen(b.extra)}</td></tr>
      <tr><th scope="row">時間価値込みの差額</th><td>${yen(a.valued)}</td><td>${yen(b.valued)}</td></tr></tbody></table></div>
      <p class="tool-detail">「時間価値込みの差額」は現金が増減する金額ではありません。残り続ける既存契約は比較両側に同額として計算から除いています。</p>`;
    return m;
  }
  const scoreText = () => `${ratings.filter(el=>el.value!=='').length} / ${ratings.length} 項目評価済み｜${ratings.reduce((sum,el)=>sum+Number(el.value),0)} / ${ratings.length*2} 点`;
  function renderScore() { score.textContent = scoreText(); }
  form.addEventListener('submit',event => { event.preventDefault(); if(form.reportValidity()) render(); });
  form.addEventListener('reset',()=>requestAnimationFrame(render));
  ratings.forEach(select => select.addEventListener('change', renderScore));
  document.querySelector('#erp-score-reset').addEventListener('click', () => {ratings.forEach(el=>{el.value='';});renderScore();});
  document.querySelector('#erp-print').addEventListener('click', () => {
    if (!form.reportValidity()) { form.scrollIntoView({block:'start'}); return; }
    const m = render();
    const a = m.total(12), b = m.total(36);
    const v = m.v;
    sheet.innerHTML = `
      <h1>業務ツール 導入比較・試用シート</h1>
      <p>ASTRO Market ｜ astro-market.jp/erp-guide.html</p>
      <p>候補・担当：____________________　確認日：____________</p>
      <h2>前提条件</h2>
      <p>${nf.format(v.users)}人 × ${yen(v.license)}／人、追加固定費 ${yen(v.fixed)}／月、廃止できる既存費 ${yen(v.old)}／月。</p>
      <p>設定 ${yen(v.install)}・移行 ${yen(v.migration)}・研修 ${yen(v.training)}。現行の作業 ${h(v.before)} → 導入後 現場 ${h(v.after)} ＋ 管理 ${h(v.admin)}／月。時間単価 ${yen(v.rate)}。</p>
      <h2>費用・回収の目安</h2>
      <table><thead><tr><th>項目</th><th>1年</th><th>3年</th></tr></thead><tbody><tr><th>新ツール直接費</th><td>${yen(a.gross)}</td><td>${yen(b.gross)}</td></tr><tr><th>現金支出の差額</th><td>${yen(a.extra)}</td><td>${yen(b.extra)}</td></tr><tr><th>時間価値込みの差額</th><td>${yen(a.valued)}</td><td>${yen(b.valued)}</td></tr></tbody></table>
      <p>回収目安：時間価値込み ${m.payValue} ／ 現金収支のみ ${m.payCash}。負の差額は改善。時間価値は現金収支とは別。</p>
      <h2>試用評価　${scoreText()}</h2>
      <ol>${ratings.map(el=>`<li>${el.closest('.erp-rating').querySelector('h3').textContent.replace(/^\d+\. /,'')}：${el.options[el.selectedIndex].textContent}</li>`).join('')}</ol>
      <p>月額・人数・時間は一定。段階課金、違約金、税、並行運用による二重費用は含みません。</p>`;
    document.body.classList.add('erp-printing');
    window.print();
  });
  window.addEventListener('afterprint',()=>document.body.classList.remove('erp-printing'));
  render();
  renderScore();
  for (const button of document.querySelectorAll('#erp-calculator button, #erp-trial button')) button.disabled = false;
})();
