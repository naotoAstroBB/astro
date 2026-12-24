(() => {
  'use strict';
  const keys = ['base', 'option', 'install', 'months', 'discount', 'ends', 'setup', 'lump', 'mdm', 'hours'];
  const models = {
    10: [[3300, 0, 7000, 12, 0, 0, 0, 0, 0, 0], [2800, 450, 5000, 36, 200, 6, 26000, 84000, 0, 0]],
    '10-keep': [[3300, 0, 7000, 12, 0, 0, 0, 0, 0, 0], [2800, 450, 0, 0, 200, 6, 26000, 84000, 0, 0]],
    '10-keep-no-discount': [[3300, 0, 7000, 12, 0, 0, 0, 0, 0, 0], [2800, 450, 0, 0, 0, 0, 26000, 84000, 0, 0]],
    30: [[3800, 0, 0, 0, 0, 0, 0, 0, 0, 0], [3300, 0, 0, 0, 0, 0, 420000, 0, 1000, 0]],
    50: [[3500, 800, 50000, 8, 0, 0, 0, 0, 10000, 12], [3500, 600, 40000, 36, 300, 12, 150000, 400000, 24000, 3]]
  };
  function totals(lines, term, oldPlan, newPlan, rate) {
    function plan(p) {
      const one = p.setup + p.lump;
      const monthly = Array.from({ length: term }, (_, index) => (
        lines * (p.base + p.option - (index < p.ends ? p.discount : 0)) +
        (index < p.months ? p.install : 0) + p.mdm + (index === 0 ? one : 0)
      ));
      const cash = monthly.reduce((sum, n) => sum + n, 0);
      const remain = Math.max(0, p.months - term) * p.install;
      const time = Math.round(p.hours * 10) * rate * term / 10;
      return { one, monthly, cash, remain, time, all: cash + time };
    }
    const old = plan(oldPlan), next = plan(newPlan);
    let acc = 0;
    const cumulative = old.monthly.map((n, i) => (acc += n - next.monthly[i]));
    const zeroOrPositive = cumulative.every(value => value >= 0);
    const lastBelow = cumulative.reduce((last, value, i) => value < 0 ? i : last, -1);
    const cross = acc >= 0 && lastBelow + 1 < term ? lastBelow + 2 : null;
    const lastNotCheaper = cumulative.reduce((last, x, i) => x <= 0 ? i : last, -1);
    const cheaper = acc > 0 ? lastNotCheaper + 2 : null;
    return { old, next, cumulative, diff: acc, cross, cheaper, zeroOrPositive, exitDiff: acc + old.remain - next.remain };
  }
  function chartData(cumulative) {
    const values = [0, ...cumulative.map(n => -n)];
    const top = Math.max(0, ...values);
    const bottom = Math.min(0, ...values);
    const lo = bottom === top ? -1 : bottom;
    const hi = bottom === top ? 1 : top;
    const x = i => 66 + 268 * i / (values.length - 1);
    const y = n => 22 + 124 * (1 - (n - lo) / (hi - lo));
    return { values, top, bottom, x, y, points: values.map((n,i) => x(i).toFixed(2) + ',' + y(n).toFixed(2)).join(' ') };
  }
  // Module hook for tests only; browsers never create globals for calculator state.
  if (typeof module !== 'undefined' && module.exports) module.exports = { totals, models, keys, chartData };
  if (typeof document === 'undefined') return;
  const get = id => document.getElementById(id);
  const form = get('am-form');
  if (!form) return;
  const fmt = new Intl.NumberFormat('ja-JP', { maximumFractionDigits: 1 });
  const amount = n => fmt.format(n) + '円';
  const storageKey = 'astro-market.corporate-mobile.form.v1';
  const all = [...form.querySelectorAll('input')];
  const termPreset = get('term-preset');
  let dirty = false;
  function syncTerm() { get('am-custom').hidden = termPreset.value !== 'custom'; }
  function formatInput(input) {
    if (!input.value.trim()) return;
    const s = input.value.normalize('NFKC').trim();
    if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(s)) return;
    const n = Number(s.replace(/,/g, ''));
    if (Number.isFinite(n) && n <= Number(input.dataset.max) && (input.dataset.step !== '1' || Number.isInteger(n))) {
      if (input.dataset.step !== '1' && Math.abs(n * 10 - Math.round(n * 10)) > 1e-7) return;
      input.value = fmt.format(n);
    }
  }
  function invalidate(input, message) {
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', 'am-error');
    if (input.closest('details')) input.closest('details').open = true;
    get('am-error').textContent = message;
    get('am-error').hidden = false;
    input.focus();
    throw new Error('invalid input');
  }
  function clearErrors() {
    get('am-error').hidden = true;
    for (const input of all) {
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
    }
  }
  function read(input) {
    const s = input.value.normalize('NFKC').trim();
    const label = input.closest('label').firstChild.textContent;
    const min = Number(input.dataset.min), max = Number(input.dataset.max);
    const isValidNumber = /^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(s);
    const n = Number(s.replace(/,/g, ''));
    if (!isValidNumber || !Number.isFinite(n) || n < min || n > max ||
      (input.dataset.step === '1' ? !Number.isInteger(n) : Math.abs(n * 10 - Math.round(n * 10)) > 1e-7)) {
      invalidate(input, label + 'は' + fmt.format(min) + '〜' + fmt.format(max) + 'の' + (input.dataset.step === '1' ? '整数' : '数値（小数第1位まで）') + 'で入力してください。');
    }
    return n;
  }
  function readPlan(prefix, label) {
    const p = Object.fromEntries(keys.map(k => [k, read(get(prefix + '-' + k))]));
    if (p.discount > p.base + p.option)
      invalidate(get(prefix + '-discount'), label + 'の割引額が、基本料とオプションの合計を超えています。1回線あたりの金額を確認してください。');
    if (p.discount > 0 && !p.ends)
      invalidate(get(prefix + '-ends'), label + 'の割引が適用される月数を入力してください。割引を使わない場合は割引額を0円にします。');
    if (p.install > 0 && !p.months)
      invalidate(get(prefix + '-months'), label + 'の端末の残り回数を入力してください。分割払いがなければ月額を0円にします。');
    return p;
  }
  function row(container, values) {
    const tr = document.createElement('tr');
    values.forEach((v, i) => {
      const cell = document.createElement(i === 0 ? 'th' : 'td');
      if (!i) cell.scope = 'row';
      cell.textContent = v;
      tr.append(cell);
    });
    container.append(tr);
  }
  function drawChart(cumulative) {
    const chart = chartData(cumulative);
    const {values, top, bottom, x, y, points} = chart;
    const marks = get('am-chart-marks');
    if (!marks) return;
    const ns = 'http://www.w3.org/2000/svg';
    const compact = new Intl.NumberFormat('ja-JP', { notation: 'compact', maximumFractionDigits: 1 });
    function svg(name, attrs, label) {
      const el = document.createElementNS(ns,name);
      for (const [k,v] of Object.entries(attrs)) el.setAttribute(k,String(v));
      if (label != null) el.textContent = label;
      marks.append(el);
    }
    marks.replaceChildren();
    for (const n of [top, bottom].filter((n,i,a) => n && a.indexOf(n) === i && Math.abs(y(n)-y(0)) >= 16)) {
      svg('line',{x1:66,x2:334,y1:y(n),y2:y(n),class:'astro-gridline'});
      svg('text',{x:61,y:y(n)+4,'text-anchor':'end'},(n>0?'+':'−')+compact.format(Math.abs(n)));
    }
    svg('line',{x1:66,x2:334,y1:y(0),y2:y(0),class:'astro-zero'});
    svg('text',{x:61,y:y(0)+4,'text-anchor':'end'},'0円');
    svg('polyline',{points,class:'astro-line'});
    const end=values.length-1;
    svg('circle',{cx:x(end),cy:y(values[end]),r:4,class:'astro-point'});
    for(const i of [...new Set([0, ...(end>=4?[Math.round(end/2)]:[]), end])]) {
      svg('text',{x:x(i),y:172,'text-anchor':i===0?'start':i===end?'end':'middle'},i===0?'開始':i+'か月');
    }
    const last = values[end];
    get('am-chart-desc').textContent = end + 'か月時点では、' + (last === 0 ? '累積支払いは同額です。' : '見直し後が' + amount(Math.abs(last)) + (last>0?'高い試算です。':'安い試算です。')) + ' 各月の数値は月別支払額と累積差額の表にもあります。';
    get('am-figure').hidden=false;
  }
  function calculate(scroll = false, sendEvent = false) {
    clearErrors();
    let lines, term, rate, oldPlan, newPlan;
    try {
      lines = read(get('lines'));
      term = termPreset.value === 'custom' ? read(get('term')) : Number(termPreset.value);
      rate = read(get('rate'));
      oldPlan = readPlan('old', '現在の契約');
      newPlan = readPlan('new', '新しい見積もり');
    } catch { return false; }
    const { old, next, cumulative, diff, cross, cheaper, zeroOrPositive, exitDiff } = totals(lines, term, oldPlan, newPlan, rate);
    get('am-summary').textContent = term + 'か月では、' + (diff > 0 ? '見直し後の支払総額が' + amount(diff) + '少ない見込みです。' :
      diff < 0 ? '現在の契約を続ける方が' + amount(-diff) + '少ない見込みです。' : '支払総額は同じです。');
    drawChart(cumulative);
    get('am-compare').replaceChildren();
    for (const [title, k] of [['期間内の現金支払い','cash'],['期間後に残る端末分割','remain'],['初月の支払額','first'],['うち初月の一時費用','one']]) {
      row(get('am-compare'), [title, amount(k === 'first' ? old.monthly[0] : old[k]), amount(k === 'first' ? next.monthly[0] : next[k])]);
    }
    if (rate && (oldPlan.hours || newPlan.hours)) {
      row(get('am-compare'), ['管理工数の参考価値', amount(old.time), amount(next.time)]);
      row(get('am-compare'), ['支払いと管理工数の合計（参考）', amount(old.all), amount(next.all)]);
    }
    get('am-cross').textContent = '累積支払いの比較：' + (cross ? (
      zeroOrPositive ? '期間中、見直し側の累積が継続側を超える月はありません。' :
      cross + 'か月目から期間末まで、見直し側の累積支払いは継続側以下です。'
    ) + (cheaper ? cheaper + 'か月目からは期間末まで見直し側が安くなります。' : '期間末は同額です。') :
      '期間末の累積支払いは継続側の方が少なくなります。');
    get('am-time').textContent = rate && (oldPlan.hours || newPlan.hours) ? '管理工数の価値を足した場合は、' +
      (old.all > next.all ? '見直し側が' + amount(old.all-next.all) + '少なくなります。' : old.all < next.all ? '継続側が' + amount(next.all-old.all) + '少なくなります。' : '同額です。') + 'これは実際の支払いとは別の比較です。' : '';
    get('am-exit').textContent = (old.remain || next.remain) ? '比較期間末に残りの端末代を一括で払うと仮定した場合：' +
      (exitDiff > 0 ? '見直し側が' + amount(exitDiff) + '少なくなります。' : exitDiff < 0 ? '継続側が' + amount(-exitDiff) + '少なくなります。' : '同額です。') + ' 実際の解約・返却条件は見積書をご確認ください。' : '';
    function condition(p) {
      return '基本月額 ' + amount(p.base) + '/回線、通話等 ' + amount(p.option) + '/回線、割引 ' + amount(p.discount) +
        '/回線×' + p.ends + 'か月、分割 ' + amount(p.install) + '/月×' + p.months + '回、管理費 ' + amount(p.mdm) +
        '/月、初期 ' + amount(p.setup) + '、一括 ' + amount(p.lump) + (rate && p.hours ? '、社内作業 ' + p.hours + '時間/月' : '');
    }
    get('am-terms').textContent = '前提：' + lines + '回線、' + term + 'か月。継続：' + condition(oldPlan) + '。見直し：' + condition(newPlan) + '。' +
      (rate && (oldPlan.hours || newPlan.hours) ? '工数の時間単価 ' + amount(rate) + '。' : '') + ' 比較は入力条件に基づく試算です。見積金額や契約条件を保証しません。';
    get('am-rows').replaceChildren();
    cumulative.forEach((n, index) => row(get('am-rows'), [(index+1) + 'か月', amount(old.monthly[index]), amount(next.monthly[index]), (n < 0 ? '+' : '') + amount(n ? -n : 0)]));
    const result = get('am-results');
    result.hidden = false;
    get('am-stale').hidden = true;
    get('am-print').disabled = false;
    dirty = false;
    if (scroll) {
      get('am-result-title').focus({ preventScroll: true });
      result.scrollIntoView({ block: 'start' });
    }
    if (sendEvent) track('corporate_mobile_calculation_complete');
    return true;
  }
  function track(name) {
    // Integrates only with an already configured analytics destination, without sending inputs.
    if (typeof window.astroTrack === 'function') window.astroTrack(name);
  }
  function markDirty() {
    if (!dirty) track('corporate_mobile_calculation_start');
    dirty = true;
    get('am-model').textContent = '現在の入力を編集しています。';
    get('am-stale').hidden = get('am-results').hidden;
    get('am-print').disabled = true;
  }
  form.addEventListener('submit', e => { e.preventDefault(); calculate(true,true); });
  form.addEventListener('input', markDirty);
  termPreset.addEventListener('change', syncTerm);
  all.forEach(input => input.addEventListener('blur', () => formatInput(input)));
  form.querySelectorAll('[data-model]').forEach(button => button.addEventListener('click', () => {
    const num = button.dataset.model;
    get('lines').value = num.startsWith('10-') ? '10' : num;
    get('rate').value = num === '50' ? '5,000' : '0';
    termPreset.value = '24';
    get('term').value = '24';
    syncTerm();
    for (const [index, prefix] of ['old', 'new'].entries()) keys.forEach((k, i) => { get(prefix+'-'+k).value = fmt.format(models[num][index][i]); });
    get('am-model').textContent = '選択中：' + button.textContent.trim() + '（架空の例）';
    calculate();
  }));
  get('am-save').addEventListener('click', () => {
    if (!calculate()) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify({ preset: termPreset.value, values: Object.fromEntries(all.map(el => [el.id, el.value])) }));
      get('am-storage').textContent = '入力をこのブラウザに保存しました。';
      track('corporate_mobile_save');
    } catch { get('am-storage').textContent = 'このブラウザでは入力を保存できませんでした。'; }
  });
  get('am-load').addEventListener('click', () => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) { get('am-storage').textContent = '保存済みの入力がありません。'; return; }
      const data = JSON.parse(raw);
      if (!['24','36','custom'].includes(data.preset) || !data.values || !all.every(el => typeof data.values[el.id] === 'string')) throw new Error();
      all.forEach(el => { el.value = data.values[el.id]; });
      termPreset.value = data.preset;
      syncTerm();
      get('am-model').textContent = '保存した入力を表示しています。';
      get('am-storage').textContent = 'このブラウザの保存内容を復元しました。';
      calculate();
    } catch { get('am-storage').textContent = '保存内容を読み込めませんでした。'; }
  });
  get('am-clear').addEventListener('click', () => {
    try {
      window.localStorage.removeItem(storageKey);
      get('am-storage').textContent = 'このブラウザに保存した入力を削除しました。';
    } catch { get('am-storage').textContent = 'このブラウザの保存内容を削除できませんでした。'; }
  });
  get('am-print').addEventListener('click', () => {
    if (!dirty) { track('corporate_mobile_print'); window.print(); }
  });
  syncTerm();
  calculate();
})();
