(() => {
  'use strict';
  const form = document.getElementById('contact-form');
  if (!form) return;
  const topic = document.getElementById('form-topic');
  const group = document.getElementById('form-business');
  const article = document.getElementById('form-article');
  const hint = document.getElementById('form-topic-hint');
  const labels = {
    mobile: ['回線数', '回線数、今の契約、更新時期のうち、分かる項目だけで大丈夫です。'],
    erp: ['利用予定人数', '見直したい業務と利用予定人数を教えてください。製品が決まっていなくてもご相談いただけます。'],
    ec: ['', 'ご注文済みの場合は購入先もお知らせください。注文番号や住所はここには入力不要です。'],
    editorial: ['', '対象URLと、どの箇所がどう異なるかをお知らせください。'],
    other: ['', 'お困りのことと、ご希望の対応をお知らせください。']
  };
  const params = new URLSearchParams(location.search);
  if (Object.hasOwn(labels, params.get('topic'))) topic.value = params.get('topic');
  function update() {
    const key = topic.value;
    const isBusiness = key === 'mobile' || key === 'erp';
    group.hidden = !isBusiness; group.disabled = !isBusiness;
    article.closest('.form-row').hidden = key !== 'editorial'; article.disabled = key !== 'editorial';
    if (isBusiness) document.getElementById('form-size-label').textContent = labels[key][0];
    hint.textContent = labels[key]?.[1] || '詳しい見積書がなくても、まず現在の課題をお知らせいただけます。';
    form.elements.subject.value = 'ASTRO Market お問い合わせ' + (key ? '｜' + topic.selectedOptions[0].textContent : '');
  }
  topic.addEventListener('change', update);
  form.addEventListener('reset', () => setTimeout(update, 0));
  const cameFrom = {
    '/corporate-mobile.html':'法人携帯・回線',
    '/corporate-mobile-simulator.html':'法人携帯の総額シミュレーター',
    '/corporate-mobile-guide.html':'法人携帯の見積もりガイド',
    '/erp-service.html':'ERP・業務ツールの事業ページ',
    '/erp-guide.html':'業務ツールの選び方',
    '/guides.html':'実務ガイド一覧'
  };
  try {
    const previous = new URL(document.referrer);
    if (previous.origin === location.origin && Object.hasOwn(cameFrom, previous.pathname)) {
      const source = document.createElement('input');
      source.type = 'hidden'; source.name = 'reference_page'; source.value = cameFrom[previous.pathname];
      form.append(source);
    }
  } catch {}
  update();
})();
