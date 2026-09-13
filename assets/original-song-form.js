(() => {
  'use strict';
  const form = document.querySelector('[data-original-song-form]');
  if (!form) return;
  const config = window.NEKO_SITE_CONFIG?.reception || {};
  const find = selector => document.querySelector(selector);
  const confirmation = find('[data-request-confirmation]'), summary = find('[data-summary-list]');
  const status = find('[data-form-status]'), message = find('[data-confirmation-message]');
  const sendButton = find('[data-send-submission]'), editButton = find('[data-edit-submission]');
  const paused = find('[data-reception-paused]'), closed = find('[data-monitor-closed]');
  let reception = 'preparing', started = false, viewed = false, busy = false, draft = null, attemptId = '', accepted = false;
  const fields = {
    ownerName: 'お名前・ニックネーム', email: 'メールアドレス', catName: '猫ちゃんのお名前', age: '年齢', sex: '性別', breed: '猫種',
    personality: '性格', memory: '思い出', favoriteFood: '好きな食べ物', favoritePlace: 'お気に入りの場所', messageToCat: '伝えたい言葉',
    wordsForSong: '曲に入れたい言葉', mood: '曲の雰囲気', plan: 'プラン', otherRequests: 'その他の希望', publishPermission: '作品の紹介可否', termsAgreement: '注意事項への同意'
  };
  const track = (name, params) => window.NekoAnalytics?.track(name, params);
  const planCode = () => draft?.plan.startsWith('オリジナルソング＋') ? 'song_video' : draft?.plan.startsWith('オリジナルソング制作') ? 'song' : 'consult';
  const disable = value => form.querySelectorAll('fieldset,input,textarea,select,button').forEach(field => { field.disabled = value; });
  disable(true);
  // An approved receiver must confirm persistence, notification readiness, and shared capacity.
  function configured() {
    try {
      if (![config.enabled, config.receiverVerified, config.policyApproved, config.commerceHostingApproved].every(v => v === true)) return false;
      const urls = [new URL(config.endpoint), new URL(config.statusEndpoint)];
      const privacy = new URL(config.privacyUrl, location.href);
      return urls.every(url => url.protocol === 'https:' && url.origin === config.approvedOrigin && !url.username && !url.password && !url.hash)
        && privacy.protocol === 'https:' && !privacy.username && !privacy.password && config.monitorLimit === 3;
    } catch { return false; }
  }
  function render(next, remaining = null) {
    reception = next;
    form.hidden = next !== 'ready' || Boolean(draft);
    disable(next !== 'ready' || busy || accepted);
    paused.hidden = next === 'ready' || next === 'closed'; closed.hidden = next !== 'closed';
    const titles = { preparing: '受付準備中', unavailable: '受付状況を確認できません', closed: '今回の受付は終了しました', ready: 'お申し込み内容を受付中' };
    find('[data-monitor-status-title]').textContent = titles[next];
    find('[data-monitor-status-text]').textContent = next === 'ready'
      ? (Number.isInteger(remaining) ? '受付状況の確認時点で、残り' + remaining + '件です。送信時にあらためて確認します。' : '受付状況を確認しました。送信時にあらためて確認します。')
      : next === 'closed' ? '受信先で受付終了を確認しました。次回のご案内をお待ちください。'
      : next === 'unavailable' ? '時間をおいて、このページを再読み込みしてください。現在は入力・送信できません。'
      : '受付開始前のご案内です。現在、入力や送信はできません。';
    const copy = next === 'ready' ? '受付内容を確認後、制作の進め方をご連絡します。申込みだけで制作・決済は確定しません。'
      : next === 'closed' ? '今回の受付は終了しました。次回のご案内は、このページでお知らせします。'
      : '現在は受付準備中です。モニターは先着3名様を予定しています。受付件数・残り枠はまだ確定していません。';
    document.querySelectorAll('[data-reception-copy]').forEach(el => { el.textContent = copy; });
    if (!viewed) { viewed = true; track('original_song_form_view', { status: next }); }
  }
  async function request(url, options = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), config.timeoutMs || 12000);
    try {
      const response = await fetch(url, { ...options, signal: controller.signal, credentials: 'omit', redirect: 'error', cache: 'no-store', referrerPolicy: 'no-referrer' });
      if (!response.ok) {
        const error = new Error('request'); error.code = response.status === 409 ? 'full' : 'error'; throw error;
      }
      if (!response.headers.get('content-type')?.includes('application/json')) { const error = new Error('json'); error.code = 'invalid_response'; throw error; }
      return await response.json();
    } catch (error) {
      if (error.name === 'AbortError') error.code = 'timeout';
      if (error instanceof SyntaxError) error.code = 'invalid_response';
      throw error;
    } finally { clearTimeout(timer); }
  }
  async function checkReception() {
    if (!configured()) { render('preparing'); return; }
    try {
      const availability = await request(config.statusEndpoint);
      if (availability.receiverReady !== true || availability.capacityManaged !== true || typeof availability.accepting !== 'boolean'
        || !Number.isInteger(availability.remaining) || availability.remaining < 0 || availability.remaining > config.monitorLimit) throw new Error('unverified');
      render(availability.accepting && availability.remaining > 0 ? 'ready' : 'closed', availability.remaining);
      const policy = find('[data-privacy-link]'); policy.href = config.privacyUrl; policy.hidden = false;
    } catch { render('unavailable'); }
  }
  form.addEventListener('focusin', event => {
    if (!started && reception === 'ready' && event.target.matches('input,textarea,select')) { started = true; track('original_song_form_start'); }
  });
  function renderSummary() {
    summary.replaceChildren();
    for (const [key, label] of Object.entries(fields)) if (draft[key]) {
      const term = document.createElement('dt'), detail = document.createElement('dd');
      term.textContent = label; detail.textContent = draft[key]; summary.append(term, detail);
    }
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (reception !== 'ready' || busy || accepted || !configured()) return;
    if (!form.reportValidity()) { status.textContent = '必須項目と入力内容をご確認ください。'; return; }
    const data = new FormData(form), next = Object.fromEntries(Object.keys(fields).map(key => [key, String(data.get(key) || '').trim()]));
    if (!draft || JSON.stringify(next) !== JSON.stringify(draft)) attemptId = crypto.randomUUID();
    draft = next; renderSummary();form.hidden = true;confirmation.hidden = false;
    find('#confirmation-title').textContent = '入力内容の確認';message.textContent = 'まだ送信していません。内容をご確認のうえ、送信してください。';
    sendButton.hidden = false; editButton.hidden = false;status.textContent = '';find('[data-confirmation-status]').textContent = '';
    confirmation.focus({ preventScroll: true });confirmation.scrollIntoView({ block: 'start', behavior: 'smooth' });
  });
  editButton.addEventListener('click', () => {
    if (busy || accepted) return;
    confirmation.hidden = true;form.hidden = false;form.querySelector('input')?.focus();
  });
  sendButton.addEventListener('click', async () => {
    if (!draft || busy || accepted || reception !== 'ready' || !configured()) return;
    busy = true;sendButton.disabled = true;editButton.disabled = true;sendButton.textContent = '送信しています…';
    const feedback = find('[data-confirmation-status]');feedback.textContent = '';
    track('original_song_submit_attempt', { plan: planCode() });
    try {
      const result = await request(config.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ submissionId: attemptId, ...draft }) });
      if (result.accepted !== true || typeof result.requestId !== 'string' || !/^[A-Za-z0-9-]{6,80}$/.test(result.requestId)) { const error = new Error('unconfirmed'); error.code = 'invalid_response'; throw error; }
      accepted = true;disable(true);sendButton.hidden = true;editButton.hidden = true;
      find('#confirmation-title').textContent = 'お申し込み内容を受け付けました';
      message.textContent = '受付番号：' + result.requestId + '。内容の確認後にご連絡します。制作・決済の確定ではありません。';
      track('original_song_submit_result', { plan: planCode(), result: 'success' });
    } catch (error) {
      const code = ['full','timeout','invalid_response'].includes(error.code) ? error.code : 'error';
      track('original_song_submit_result', { plan: planCode(), result: code });
      feedback.textContent = code === 'full' ? '送信時点で受付終了を確認しました。今回のお申し込みは受け付けられていません。'
        : '送信結果を確認できませんでした。内容を残したまま、時間をおいて再度お試しください。';
      if (code === 'full') { reception = 'closed';sendButton.hidden = true;editButton.hidden = true;find('[data-monitor-status-title]').textContent = '今回の受付は終了しました'; }
    } finally { busy = false;sendButton.disabled = false;editButton.disabled = false;sendButton.textContent = 'この内容で送信する'; }
  });
  const draftText = () => Object.entries(fields).filter(([key]) => draft?.[key]).map(([key,label]) => label + ': ' + draft[key]).join('\n');
  find('[data-copy-submission]').addEventListener('click', async () => {
    if (!draft) return;
    try { await navigator.clipboard.writeText(draftText());find('[data-confirmation-status]').textContent = '内容をコピーしました。'; }
    catch { find('[data-confirmation-status]').textContent = 'コピーできませんでした。「控えを保存」をお使いください。'; }
  });
  find('[data-download-submission]').addEventListener('click', () => {
    if (!draft) return;
    const url = URL.createObjectURL(new Blob([draftText()], { type: 'text/plain;charset=utf-8' })), link = document.createElement('a');
    link.href = url;link.download = 'neko-song-request.txt';link.click();setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  checkReception();
})();
