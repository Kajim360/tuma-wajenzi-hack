/* Tuma web app. No framework, no build step. */
(() => {
  'use strict';

  // ---------- icons (24x24 stroke icons) ----------
  const P = {
    send: '<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4 20-7z"/>',
    request: '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
    receive: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    out: '<path d="M7 17 17 7"/><path d="M8 7h9v9"/>',
    in: '<path d="M17 7 7 17"/><path d="M16 17H7V8"/>',
    phone: '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    check: '<path d="M5 12.5 10 17.5 19 7"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    bolt: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v9H5v-9M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
    wallet: '<path d="M20 7H5a2 2 0 0 1 0-4h13v4"/><path d="M3 5v14a2 2 0 0 0 2 2h15V7"/><circle cx="16" cy="14" r="1.5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.3 4.2M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.6 9.6 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
    whatsapp: '<path d="M3 21l1.6-4.7A8.5 8.5 0 1 1 8 19.6L3 21z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1.2-1.4-2-1-1 .9c-1-.4-1.8-1.2-2.2-2.2l.9-1-1-2L9 9.5z"/>',
    swap: '<path d="M7 4 3 8l4 4"/><path d="M3 8h14"/><path d="m17 20 4-4-4-4"/><path d="M21 16H7"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
    arrowRight: '<path d="M5 12h14M13 5l7 7-7 7"/>'
  };
  const icon = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;

  // ---------- state & utils ----------
  const S = { token: localStorage.getItem('tuma_token'), me: null, config: null, hide: localStorage.getItem('tuma_hide') === '1', tab: 'activity' };
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const initials = (n) => esc(String(n || '?').split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase());

  function fmt(amount, currency) {
    const c = S.config && S.config.currencies[currency];
    let v = Number(amount);
    if (Math.abs(v - Math.round(v)) < 0.02) v = Math.round(v); // hide sub-cent conversion noise
    const dec = v % 1 === 0 ? 0 : 2;
    const n = v.toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: 2 });
    return c ? `${c.symbol} ${n}` : `${n} ${currency}`;
  }
  const fromUsd = (usd, cur) => Math.round(usd * S.config.currencies[cur].rate * 100) / 100;
  const convert = (amount, from, to) => {
    const c = S.config.currencies;
    return Math.round((amount / c[from].rate) * c[to].rate * 100) / 100;
  };
  function ago(iso) {
    const s = (Date.now() - new Date(iso)) / 1000;
    if (s < 60) return 'just now';
    if (s < 3600) return Math.floor(s / 60) + 'm ago';
    if (s < 86400) return Math.floor(s / 3600) + 'h ago';
    return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  }
  const shortAddr = (a) => a ? a.slice(0, 6) + '…' + a.slice(-4) : '';

  async function api(path, opts = {}) {
    const res = await fetch(path, {
      method: opts.method || (opts.body ? 'POST' : 'GET'),
      headers: { 'Content-Type': 'application/json', ...(S.token ? { Authorization: 'Bearer ' + S.token } : {}) },
      body: opts.body ? JSON.stringify(opts.body) : undefined
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && S.token && !opts.quiet) { setToken(null); }
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  }

  function setToken(t) {
    S.token = t;
    if (t) localStorage.setItem('tuma_token', t); else { localStorage.removeItem('tuma_token'); S.me = null; }
  }

  function toast(msg, err = false) {
    const el = document.createElement('div');
    el.className = 'toast' + (err ? ' err' : '');
    el.innerHTML = icon(err ? 'info' : 'check') + `<span>${esc(msg)}</span>`;
    $('#toast-root').appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  async function copy(text, label = 'Copied') {
    try { await navigator.clipboard.writeText(text); toast(label); }
    catch { prompt('Copy this:', text); }
  }

  async function share(url, text) {
    if (navigator.share) { try { await navigator.share({ title: 'Tuma', text, url }); return; } catch { /* cancelled */ } }
    copy(url, 'Link copied. Paste it anywhere.');
  }

  function busy(btn, on, label) {
    if (!btn) return;
    if (on) { btn.dataset.label = btn.innerHTML; btn.disabled = true; btn.innerHTML = `<span class="spinner"></span> ${label || 'Working'}`; }
    else { btn.disabled = false; if (btn.dataset.label) btn.innerHTML = btn.dataset.label; }
  }

  function navigate(path) { history.pushState({}, '', path); render(); }
  window.addEventListener('popstate', render);

  // ---------- bottom sheet ----------
  function sheet({ title, sub, ico = 'send', tone = 't-mint', body, onMount, onClose }) {
    closeSheet();
    const root = $('#sheet-root');
    root.innerHTML = `
      <div class="sheet-backdrop" data-close>
        <div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
          <div class="grabber"></div>
          <div class="sheet-head">
            <div class="ico ${tone}">${icon(ico)}</div>
            <div style="flex:1"><h2>${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}</div>
            <button class="close" data-close aria-label="Close">${icon('x')}</button>
          </div>
          <div class="sheet-body">${body}</div>
        </div>
      </div>`;
    const bd = $('.sheet-backdrop', root);
    bd.addEventListener('click', (e) => { if (e.target.hasAttribute('data-close') || e.target.closest('.close')) { closeSheet(); onClose && onClose(); } });
    document.addEventListener('keydown', escClose);
    const sb = $('.sheet-body', root);
    onMount && onMount(sb);
    const first = $('input, select', sb); if (first && window.innerWidth > 640) first.focus();
    return sb;
  }
  function escClose(e) { if (e.key === 'Escape') closeSheet(); }
  function closeSheet() { $('#sheet-root').innerHTML = ''; document.removeEventListener('keydown', escClose); }
  const setBody = (html) => { const b = $('#sheet-root .sheet-body'); if (b) b.innerHTML = html; return b; };

  function successView(title, text, extra = '') {
    return `<div class="result"><div class="check"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5 10 17.5 19 7"/></svg></div>
      <h2>${esc(title)}</h2><p>${text}</p>${extra}<button class="btn btn-primary btn-block" data-close>Done</button></div>`;
  }

  function shareBlock(url, msg) {
    return `
      <div class="qr"><img src="/api/qr?data=${encodeURIComponent(url)}" alt="QR code for the link" /></div>
      <div class="copy-box"><code>${esc(url)}</code><button class="btn btn-soft btn-sm" data-copy="${esc(url)}">${icon('copy')}</button></div>
      <div class="share-row">
        <a class="btn wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg + ' ' + url)}">${icon('whatsapp')}WhatsApp</a>
        <button class="btn btn-soft" data-copy="${esc(url)}">${icon('copy')}Copy</button>
        <button class="btn btn-ghost" data-share="${esc(url)}" data-msg="${esc(msg)}">${icon('share')}Share</button>
      </div>`;
  }
  document.addEventListener('click', (e) => {
    const c = e.target.closest('[data-copy]'); if (c) copy(c.dataset.copy);
    const s = e.target.closest('[data-share]'); if (s) share(s.dataset.share, s.dataset.msg || '');
  });

  // ---------- auth ----------
  function countryOptions(sel = 'KE') {
    return Object.entries(S.config.countries).map(([code, c]) =>
      `<option value="${code}" ${code === sel ? 'selected' : ''}>${S.config.currencies[c.currency].flag} ${esc(c.name)} (+${c.dial})</option>`).join('');
  }

  function openAuth(mode = 'signup', after) {
    const demo = S.config.demo;
    const body = `
      <div class="tabs" role="tablist">
        <button data-mode="signup" class="${mode === 'signup' ? 'on' : ''}">Create wallet</button>
        <button data-mode="login" class="${mode === 'login' ? 'on' : ''}">Sign in</button>
      </div>
      <form id="auth-form" autocomplete="on">
        <div class="field" id="f-name" ${mode === 'login' ? 'hidden' : ''}><label for="a-name">Your name</label><input class="input" id="a-name" name="name" placeholder="e.g. Amina Wanjiru" autocomplete="name" /></div>
        <div class="field"><label for="a-country">Country</label><select class="select" id="a-country" name="country">${countryOptions()}</select></div>
        <div class="field"><label for="a-phone">Phone number</label><input class="input" id="a-phone" name="phone" inputmode="tel" placeholder="0712 345 678" autocomplete="tel" />
          <div class="hint">Your number links your wallet to M-Pesa or Airtel Money.</div></div>
        <div class="field"><label for="a-pin">PIN</label><input class="input pin" id="a-pin" name="pin" type="password" inputmode="numeric" maxlength="6" placeholder="••••" autocomplete="current-password" />
          <div class="hint">4 to 6 digits. You use it to sign in.</div></div>
        <button class="btn btn-primary btn-block" type="submit" id="a-submit">${mode === 'signup' ? 'Create my wallet' : 'Sign in'} ${icon('arrowRight')}</button>
        ${demo ? `<div class="divider">or</div><button class="btn btn-lime btn-block" type="button" id="a-demo">${icon('bolt')} Try the demo wallet</button>` : ''}
      </form>`;
    sheet({
      title: mode === 'signup' ? 'Create your free wallet' : 'Welcome back', sub: 'Takes under a minute',
      ico: 'wallet', tone: 't-ink', body,
      onMount: (b) => {
        let m = mode;
        $$('[data-mode]', b).forEach(t => t.onclick = () => {
          m = t.dataset.mode;
          $$('[data-mode]', b).forEach(x => x.classList.toggle('on', x === t));
          $('#f-name', b).hidden = m === 'login';
          $('#a-submit', b).innerHTML = (m === 'signup' ? 'Create my wallet ' : 'Sign in ') + icon('arrowRight');
        });
        $('#auth-form', b).onsubmit = async (e) => {
          e.preventDefault();
          const f = Object.fromEntries(new FormData(e.target));
          const btn = $('#a-submit', b);
          busy(btn, true, m === 'signup' ? 'Creating wallet' : 'Signing in');
          try {
            const r = await api('/api/auth/' + m, { body: f });
            setToken(r.token);
            closeSheet();
            toast(m === 'signup' ? `Wallet ready. Welcome, ${r.user.name.split(' ')[0]}!` : `Welcome back, ${r.user.name.split(' ')[0]}`);
            await loadMe();
            after ? after() : navigate('/app');
          } catch (err) { toast(err.message, true); busy(btn, false); }
        };
        const d = $('#a-demo', b);
        if (d) d.onclick = async () => {
          busy(d, true, 'Opening demo');
          try {
            const r = await api('/api/auth/login', { body: demo });
            setToken(r.token); closeSheet(); await loadMe();
            toast('You are in the demo wallet (Amina)');
            after ? after() : navigate('/app');
          } catch (err) { toast(err.message, true); busy(d, false); }
        };
      }
    });
  }

  async function loadMe() {
    if (!S.token) return null;
    try { S.me = await api('/api/me'); } catch { S.me = null; }
    return S.me;
  }

  // ---------- landing ----------
  function landing() {
    $('#app').innerHTML = `
      <div class="landing">
        <nav class="nav">
          <a class="brand" href="/" data-nav><img src="/assets/logo.svg" alt="" />Tuma</a>
          <button class="btn btn-ghost btn-sm" id="nav-login">${icon('user')} Sign in</button>
        </nav>
        <section class="hero">
          <div>
            <span class="pill"><b>New</b> Send money inside a link</span>
            <h1>Money that moves <em>like a message.</em></h1>
            <p class="lead">Send, request and receive money with a wallet address, a phone number or a simple link. Cash in and out with M-Pesa and Airtel Money, at home or across borders.</p>
            <div class="hero-cta">
              <button class="btn btn-primary" id="cta-signup">${icon('wallet')} Create free wallet</button>
              <button class="btn btn-lime" id="cta-demo">${icon('bolt')} Try the demo</button>
            </div>
            <div class="trust">
              <span>${icon('shield')} PIN-protected</span>
              <span>${icon('bolt')} Instant transfers</span>
              <span>${icon('globe')} 10 currencies</span>
            </div>
          </div>
          <div class="hero-art"><img src="/assets/hero.svg" alt="A phone sending money to M-Pesa, Airtel Money and abroad" /></div>
        </section>

        <section class="features">
          <div class="feature"><div class="ico t-mint">${icon('send')}</div><h3>Send to anyone</h3><p>Pay a @tag, a phone number or a 0x wallet address. It lands in seconds.</p></div>
          <div class="feature"><div class="ico t-orange">${icon('gift')}</div><h3>Cash links</h3><p>Put money inside a link. Whoever opens it can claim it, even without an account.</p></div>
          <div class="feature"><div class="ico t-mpesa">${icon('phone')}</div><h3>M-Pesa &amp; Airtel</h3><p>Top up with an STK push. Withdraw back to mobile money whenever you want.</p></div>
          <div class="feature"><div class="ico t-blue">${icon('globe')}</div><h3>Across borders</h3><p>Send KES, receive GBP. We show the exchange before you confirm.</p></div>
        </section>

        <h2 class="section-title">How it works</h2>
        <section class="steps">
          <div class="step"><div class="ico">${icon('wallet')}</div><h3>Create a wallet</h3><p>Sign up with your phone. You get a @tag, a pay link and a unique wallet address.</p></div>
          <div class="step"><div class="ico">${icon('phone')}</div><h3>Add money</h3><p>Approve an M-Pesa or Airtel Money prompt on your phone. Your balance updates instantly.</p></div>
          <div class="step"><div class="ico">${icon('link')}</div><h3>Pay or share a link</h3><p>Send, request, or drop money into a link and share it on WhatsApp.</p></div>
        </section>
        <footer class="footer">Built in the open for <b>Wajenzi Hack 2.0</b> · Deployed on <b>PrimeCloud</b> · MIT licensed</footer>
      </div>`;
    $('#nav-login').onclick = () => openAuth('login');
    $('#cta-signup').onclick = () => openAuth('signup');
    $('#cta-demo').onclick = () => demoLogin();
  }

  async function demoLogin(after) {
    if (!S.config.demo) return openAuth('signup', after);
    try {
      const r = await api('/api/auth/login', { body: S.config.demo });
      setToken(r.token); await loadMe();
      toast('You are in the demo wallet (Amina)');
      after ? after() : navigate('/app');
    } catch (err) { toast(err.message, true); }
  }

  // ---------- home ----------
  const TX = {
    send: { ico: 'out', tone: 't-ink', label: (t) => `To ${t.counterparty ? t.counterparty.name : 'someone'}` },
    receive: { ico: 'in', tone: 't-mint', label: (t) => `From ${t.counterparty ? t.counterparty.name : 'someone'}` },
    deposit: { ico: 'plus', tone: 't-mpesa', label: () => 'Money added' },
    withdraw: { ico: 'phone', tone: 't-airtel', label: (t) => 'Withdrawal' },
    refund: { ico: 'refresh', tone: 't-blue', label: (t) => 'Refund' },
    link_create: { ico: 'link', tone: 't-orange', label: () => 'Cash link created' },
    link_claim: { ico: 'gift', tone: 't-lime', label: (t) => `Cash link from ${t.counterparty ? t.counterparty.name : 'someone'}` },
    link_refund: { ico: 'refresh', tone: 't-blue', label: () => 'Cash link returned' }
  };

  async function home() {
    $('#app').innerHTML = `<div class="shell"><div class="skeleton"></div></div>`;
    if (!S.me) await loadMe();
    if (!S.me) return navigate('/');
    const { user, balance, incomingRequests } = S.me;
    const cur = S.config.currencies;
    const curOpts = Object.values(cur).map(c => `<option value="${c.code}" ${c.code === user.currency ? 'selected' : ''}>${c.flag} ${c.code}</option>`).join('');
    const amt = S.hide ? '••••••' : fmt(balance.amount, balance.currency);
    $('#app').innerHTML = `
      <div class="shell">
        <header class="topbar">
          <div class="avatar">${initials(user.name)}</div>
          <div class="hello"><small>Habari,</small><strong>${esc(user.name.split(' ')[0])}</strong></div>
          <label class="chip" title="Display currency">${icon('swap').replace('<svg', '<svg width="15" height="15"')}<select id="cur" aria-label="Display currency">${curOpts}</select></label>
          <button class="icon-btn" id="logout" aria-label="Sign out">${icon('logout')}</button>
        </header>

        <section class="balance-card">
          <div class="label">Your balance <button class="eye" id="eye" aria-label="Show or hide balance">${icon(S.hide ? 'eyeOff' : 'eye')}</button></div>
          <div class="amount">${amt}</div>
          <div class="usd">${S.hide ? '' : '≈ $' + balance.usd.toFixed(2) + ' USD'}</div>
          <div class="addr">
            <button data-copy="@${esc(user.tag)}">${icon('user')} @${esc(user.tag)}</button>
            <button data-copy="${esc(user.address)}">${icon('wallet')} ${shortAddr(user.address)} ${icon('copy')}</button>
          </div>
        </section>

        <section class="actions" aria-label="Actions">
          <button class="action" data-act="send"><div class="ico t-mint">${icon('send')}</div><span>Send</span><small>to anyone</small></button>
          <button class="action" data-act="request"><div class="ico t-lime">${icon('request')}</div><span>Request</span><small>ask to be paid</small></button>
          <button class="action" data-act="receive"><div class="ico t-violet">${icon('receive')}</div><span>Receive</span><small>QR &amp; address</small></button>
          <button class="action" data-act="link"><div class="ico t-orange">${icon('gift')}</div><span>Cash link</span><small>money in a link</small></button>
          <button class="action" data-act="deposit"><div class="ico t-mpesa">${icon('plus')}</div><span>Add money</span><small>M-Pesa · Airtel</small></button>
          <button class="action" data-act="withdraw"><div class="ico t-airtel">${icon('phone')}</div><span>Withdraw</span><small>to mobile money</small></button>
        </section>

        ${incomingRequests ? `<div class="banner" id="req-banner"><div class="ico">${icon('bell')}</div><p><b>${incomingRequests} payment request${incomingRequests > 1 ? 's' : ''}</b> waiting for you</p>${icon('arrowRight').replace('<svg', '<svg width="18" height="18"')}</div>` : ''}

        <div class="tabs" role="tablist">
          <button data-tab="activity">Activity</button>
          <button data-tab="links">My links</button>
          <button data-tab="requests">Requests</button>
        </div>
        <section id="tab-body" class="list"><div class="empty">Loading…</div></section>
      </div>`;

    $('#cur').onchange = async (e) => {
      try { await api('/api/me', { method: 'PATCH', body: { currency: e.target.value } }); S.me = null; home(); }
      catch (err) { toast(err.message, true); }
    };
    $('#eye').onclick = () => { S.hide = !S.hide; localStorage.setItem('tuma_hide', S.hide ? '1' : '0'); home(); };
    $('#logout').onclick = async () => { try { await api('/api/auth/logout', { body: {} , quiet: true }); } catch {} setToken(null); navigate('/'); };
    $$('[data-act]').forEach(b => b.onclick = () => ACTIONS[b.dataset.act]());
    const rb = $('#req-banner'); if (rb) rb.onclick = () => { S.tab = 'requests'; renderTab(); };
    $$('[data-tab]').forEach(b => b.onclick = () => { S.tab = b.dataset.tab; renderTab(); });
    renderTab();
  }

  async function refreshHome() { S.me = null; if (location.pathname.startsWith('/app')) await home(); }

  async function renderTab() {
    $$('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === S.tab));
    const box = $('#tab-body'); if (!box) return;
    const empty = (t) => `<div class="empty"><img src="/assets/empty.svg" alt="" />${t}</div>`;
    try {
      if (S.tab === 'activity') {
        const { items } = await api('/api/activity');
        box.innerHTML = items.length ? items.map(t => {
          const m = TX[t.type] || TX.send;
          const pos = t.amount > 0;
          return `<div class="row"><div class="ico ${m.tone}">${icon(m.ico)}</div>
            <div class="mid"><strong>${esc(m.label(t))}</strong><small>${esc(t.note || '')}${t.note ? ' · ' : ''}${ago(t.createdAt)}${t.status !== 'completed' ? ` · <span class="status ${t.status}">${t.status}</span>` : ''}</small></div>
            <div class="amt ${pos ? 'pos' : ''}">${pos ? '+' : '−'}${S.hide ? '•••' : fmt(t.display.amount, t.display.currency)}</div></div>`;
        }).join('') : empty('No activity yet. Add money to get started.');
      }
      if (S.tab === 'links') {
        const { items } = await api('/api/links');
        box.innerHTML = items.length ? items.map(l => `<div class="row"><div class="ico t-orange">${icon('gift')}</div>
            <div class="mid"><strong>${fmt(l.created.amount, l.created.currency)} ${l.note ? '· ' + esc(l.note) : ''}</strong>
              <small><span class="status ${l.status}">${l.status}</span> · ${l.status === 'active' ? 'expires ' + new Date(l.expiresAt).toLocaleDateString() : ago(l.createdAt)}</small>
              ${l.status === 'active' ? `<div class="row-actions"><button class="btn btn-danger btn-sm" data-cancel-link="${l.id}">${icon('x')} Cancel &amp; refund</button></div>` : ''}</div></div>`).join('')
          : empty('No cash links yet. Create one to send money with a link.');
        $$('[data-cancel-link]', box).forEach(b => b.onclick = async () => {
          if (!confirm('Cancel this link and return the money to your balance?')) return;
          try { await api(`/api/links/id/${b.dataset.cancelLink}/cancel`, { body: {} }); toast('Link cancelled. Money returned.'); refreshHome(); }
          catch (err) { toast(err.message, true); }
        });
      }
      if (S.tab === 'requests') {
        const { incoming, outgoing } = await api('/api/requests');
        const rowIn = (r) => `<div class="row"><div class="avatar sm">${initials(r.requester.name)}</div>
          <div class="mid"><strong>${esc(r.requester.name)} asks ${fmt(r.asked.amount, r.asked.currency)}</strong><small>${esc(r.note || 'No note')} · <span class="status ${r.status}">${r.status}</span></small>
          ${r.status === 'open' ? `<div class="row-actions"><button class="btn btn-brand btn-sm" data-pay-req="${r.id}">${icon('check')} Pay</button><button class="btn btn-ghost btn-sm" data-decline="${r.id}">Decline</button></div>` : ''}</div></div>`;
        const rowOut = (r) => `<div class="row"><div class="ico t-lime">${icon('request')}</div>
          <div class="mid"><strong>${fmt(r.asked.amount, r.asked.currency)} ${r.target ? 'from ' + esc(r.target.name) : 'via link'}</strong><small>${esc(r.note || 'No note')} · <span class="status ${r.status}">${r.status}</span></small>
          ${r.status === 'open' ? `<div class="row-actions"><button class="btn btn-soft btn-sm" data-copy="${location.origin}/r/${r.id}">${icon('copy')} Copy link</button><button class="btn btn-ghost btn-sm" data-decline="${r.id}">Cancel</button></div>` : ''}</div></div>`;
        box.innerHTML = (incoming.length || outgoing.length)
          ? (incoming.length ? `<div class="row muted" style="font-weight:700;font-size:13px">Sent to you</div>${incoming.map(rowIn).join('')}` : '') +
            (outgoing.length ? `<div class="row muted" style="font-weight:700;font-size:13px">You asked</div>${outgoing.map(rowOut).join('')}` : '')
          : empty('No requests yet. Tap Request to ask someone to pay you.');
        $$('[data-pay-req]', box).forEach(b => b.onclick = async () => {
          busy(b, true, 'Paying');
          try { await api(`/api/requests/${b.dataset.payReq}/pay`, { body: {} }); toast('Paid'); refreshHome(); }
          catch (err) { toast(err.message, true); busy(b, false); }
        });
        $$('[data-decline]', box).forEach(b => b.onclick = async () => {
          try { await api(`/api/requests/${b.dataset.decline}/decline`, { body: {} }); renderTab(); }
          catch (err) { toast(err.message, true); }
        });
      }
    } catch (err) { box.innerHTML = `<div class="empty">${esc(err.message)}</div>`; }
  }

  // ---------- actions ----------
  function curSelect(id, sel) {
    return `<select class="select" id="${id}" aria-label="Currency">${Object.values(S.config.currencies).map(c => `<option value="${c.code}" ${c.code === sel ? 'selected' : ''}>${c.flag} ${c.code}</option>`).join('')}</select>`;
  }

  function openSend(prefill = '') {
    const me = S.me.user;
    let rcpt = null, t;
    sheet({
      title: 'Send money', sub: `Balance ${fmt(S.me.balance.amount, S.me.balance.currency)}`, ico: 'send', tone: 't-mint',
      body: `
        <form id="send-form">
          <div class="field"><label for="s-to">To</label>
            <input class="input" id="s-to" placeholder="@tag, phone number or 0x address" value="${esc(prefill)}" autocomplete="off" />
            <div id="s-preview"></div></div>
          <div class="field"><label for="s-amt">Amount</label>
            <div class="input-group"><input class="input" id="s-amt" type="number" min="0" step="any" inputmode="decimal" placeholder="0" />${curSelect('s-cur', me.currency)}</div></div>
          <div id="s-fx"></div>
          <div class="field"><label for="s-note">Note (optional)</label><input class="input" id="s-note" maxlength="80" placeholder="Lunch, rent, school fees…" /></div>
          <button class="btn btn-primary btn-block" id="s-go" type="submit">${icon('send')} Send</button>
          <p class="center muted" style="font-size:12.5px;margin:10px 0 0">Transfers between Tuma wallets are free and instant.</p>
        </form>`,
      onMount: (b) => {
        const to = $('#s-to', b), amt = $('#s-amt', b), cur = $('#s-cur', b), go = $('#s-go', b);
        const updateFx = () => {
          const v = Number(amt.value);
          const label = v > 0 ? fmt(v, cur.value) : 'Send';
          go.innerHTML = `${icon('send')} ${v > 0 ? 'Send ' + label : 'Send'}`;
          if (rcpt && v > 0 && rcpt.currency !== cur.value) {
            $('#s-fx', b).innerHTML = `<div class="fx-note">${icon('globe')} ${esc(rcpt.name.split(' ')[0])} gets about ${fmt(convert(v, cur.value, rcpt.currency), rcpt.currency)}</div>`;
          } else $('#s-fx', b).innerHTML = '';
        };
        const lookup = async () => {
          const q = to.value.trim();
          if (q.length < 3) { $('#s-preview', b).innerHTML = ''; rcpt = null; return updateFx(); }
          try {
            const r = await api('/api/lookup?q=' + encodeURIComponent(q));
            rcpt = r.user;
            $('#s-preview', b).innerHTML = `<div class="preview"><div class="avatar sm">${initials(rcpt.name)}</div><div><strong>${esc(rcpt.name)}</strong><small>@${esc(rcpt.tag)} · ${S.config.currencies[rcpt.currency].flag} ${esc(S.config.countries[rcpt.country].name)}</small></div></div>`;
          } catch (err) {
            rcpt = null;
            $('#s-preview', b).innerHTML = `<div class="preview bad">${icon('info').replace('<svg', '<svg width="18" height="18"')} ${esc(err.message)}</div>`;
          }
          updateFx();
        };
        to.oninput = () => { clearTimeout(t); t = setTimeout(lookup, 350); };
        amt.oninput = updateFx; cur.onchange = updateFx;
        if (prefill) lookup();
        $('#send-form', b).onsubmit = async (e) => {
          e.preventDefault();
          busy(go, true, 'Sending');
          try {
            const r = await api('/api/send', { body: { to: to.value.trim(), amount: amt.value, currency: cur.value, note: $('#s-note', b).value } });
            setBody(successView('Money sent', `${esc(r.tx.counterparty.name)} received ${fmt(r.recipientGets.amount, r.recipientGets.currency)}.`));
            refreshHome();
          } catch (err) { toast(err.message, true); busy(go, false); }
        };
      }
    });
  }

  function openRequest() {
    const me = S.me.user;
    sheet({
      title: 'Request money', sub: 'Get a link anyone can pay', ico: 'request', tone: 't-lime',
      body: `
        <form id="req-form">
          <div class="field"><label for="r-amt">Amount</label>
            <div class="input-group"><input class="input" id="r-amt" type="number" min="0" step="any" inputmode="decimal" placeholder="0" required />${curSelect('r-cur', me.currency)}</div></div>
          <div class="field"><label for="r-note">What is it for?</label><input class="input" id="r-note" maxlength="80" placeholder="e.g. Chama contribution" /></div>
          <div class="field"><label for="r-from">From (optional)</label><input class="input" id="r-from" placeholder="@tag or phone. Leave blank to share a link" />
            <div class="hint">If you add someone, the request appears in their app too.</div></div>
          <button class="btn btn-primary btn-block" id="r-go" type="submit">${icon('request')} Create request</button>
        </form>`,
      onMount: (b) => {
        $('#req-form', b).onsubmit = async (e) => {
          e.preventDefault();
          const go = $('#r-go', b); busy(go, true, 'Creating');
          try {
            const amount = $('#r-amt', b).value, currency = $('#r-cur', b).value;
            const r = await api('/api/requests', { body: { amount, currency, note: $('#r-note', b).value, from: $('#r-from', b).value.trim() || undefined } });
            setBody(`<div class="result"><h2 style="margin-top:0">Request ready</h2><p>Share this link. When they pay, ${fmt(Number(amount), currency)} lands in your wallet.</p></div>
              ${shareBlock(r.url, `Hi! Please pay me ${fmt(Number(amount), currency)} on Tuma${r.request.note ? ' for ' + r.request.note : ''}:`)}`);
            refreshHome();
          } catch (err) { toast(err.message, true); busy(go, false); }
        };
      }
    });
  }

  function openReceive() {
    const { user, payUrl } = S.me;
    sheet({
      title: 'Receive money', sub: 'Share any of these', ico: 'receive', tone: 't-violet',
      body: `
        <div class="tabs"><button class="on" data-rt="link">Pay link</button><button data-rt="addr">Wallet address</button><button data-rt="phone">Phone</button></div>
        <div id="rt-body"></div>`,
      onMount: (b) => {
        const views = {
          link: () => `${shareBlock(payUrl, `Pay me on Tuma (@${user.tag}):`)}<p class="center muted" style="font-size:13px">Anyone with Tuma can scan this to pay @${esc(user.tag)}.</p>`,
          addr: () => `<div class="qr"><img src="/api/qr?data=${encodeURIComponent(user.address)}" alt="QR code of your wallet address" /></div>
            <div class="copy-box"><code>${esc(user.address)}</code><button class="btn btn-soft btn-sm" data-copy="${esc(user.address)}">${icon('copy')}</button></div>
            <div class="info">${icon('info')}<span>This is your unique Tuma wallet address. Use it for payments from other wallets and apps.</span></div>`,
          phone: () => `<div class="result"><div class="pulse t-mpesa" style="background:none">${icon('phone')}</div>
            <h2>+${esc(S.me.user.phone)}</h2><p>People can send to your phone number from Tuma. You can also add money from M-Pesa or Airtel Money using this number.</p></div>
            <button class="btn btn-soft btn-block" data-copy="+${esc(S.me.user.phone)}">${icon('copy')} Copy number</button>`
        };
        const show = (k) => { $$('[data-rt]', b).forEach(x => x.classList.toggle('on', x.dataset.rt === k)); $('#rt-body', b).innerHTML = views[k](); };
        $$('[data-rt]', b).forEach(x => x.onclick = () => show(x.dataset.rt));
        show('link');
      }
    });
  }

  function openLink() {
    const me = S.me.user;
    sheet({
      title: 'Create a cash link', sub: 'Put money inside a link', ico: 'gift', tone: 't-orange',
      body: `
        <form id="link-form">
          <div class="field"><label for="l-amt">Amount</label>
            <div class="input-group"><input class="input" id="l-amt" type="number" min="0" step="any" inputmode="decimal" placeholder="0" required />${curSelect('l-cur', me.currency)}</div></div>
          <div class="field"><label for="l-note">Message (optional)</label><input class="input" id="l-note" maxlength="80" placeholder="Happy birthday! 🎉" /></div>
          <div class="field"><label for="l-exp">Link expires in</label>
            <select class="select" id="l-exp"><option value="24">1 day</option><option value="168" selected>7 days</option><option value="720">30 days</option></select>
            <div class="hint">If nobody claims it in time, the money comes back to you automatically.</div></div>
          <div class="info">${icon('shield')}<span>Anyone who opens the link can claim the money, to a Tuma wallet or straight to M-Pesa or Airtel Money. Share it only with the person you mean.</span></div>
          <button class="btn btn-primary btn-block" id="l-go" type="submit">${icon('link')} Create link</button>
        </form>`,
      onMount: (b) => {
        $('#link-form', b).onsubmit = async (e) => {
          e.preventDefault();
          const go = $('#l-go', b); busy(go, true, 'Creating link');
          try {
            const amount = $('#l-amt', b).value, currency = $('#l-cur', b).value;
            const r = await api('/api/links', { body: { amount, currency, note: $('#l-note', b).value, expiresInHours: $('#l-exp', b).value } });
            setBody(`<div class="result"><div class="check"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5 10 17.5 19 7"/></svg></div>
              <h2>${fmt(Number(amount), currency)} is in the link</h2><p>Send it on WhatsApp, SMS or email. You can cancel it any time before it is claimed.</p></div>
              ${shareBlock(r.url, `I sent you ${fmt(Number(amount), currency)} on Tuma 🎁 Tap to claim:`)}`);
            refreshHome();
          } catch (err) { toast(err.message, true); busy(go, false); }
        };
      }
    });
  }

  function providerPicker(available) {
    const ids = available.length ? available : ['mpesa', 'airtel'];
    return `<div class="providers">${ids.filter(i => S.config.providers[i]).map((id, i) => {
      const p = S.config.providers[id];
      return `<button type="button" class="provider ${i === 0 ? 'on' : ''}" data-prov="${id}"><span class="logo" style="background:${p.color};${id === 'mtn' ? 'color:#0B1F33' : ''}">${p.name[0]}</span><span>${esc(p.name)}<small>${id === 'mpesa' ? 'STK push' : 'Prompt on phone'}</small></span></button>`;
    }).join('')}</div>`;
  }

  function openMomo(kind) {
    const me = S.me.user;
    const country = S.config.countries[me.country];
    const local = country.currency;
    const isDep = kind === 'deposit';
    const quick = local === 'KES' ? [100, 500, 1000, 5000] : local === 'UGX' ? [5000, 20000, 50000] : [5, 20, 50];
    sheet({
      title: isDep ? 'Add money' : 'Withdraw', sub: isDep ? 'From M-Pesa or Airtel Money' : `Available ${fmt(fromUsd(S.me.balance.usd, local), local)}`,
      ico: isDep ? 'plus' : 'phone', tone: isDep ? 't-mpesa' : 't-airtel',
      body: `
        <form id="momo-form">
          ${country.momo.length ? '' : `<div class="info">${icon('info')}<span>Mobile money is not common in ${esc(country.name)}. The demo still lets you try M-Pesa and Airtel Money.</span></div>`}
          ${providerPicker(country.momo)}
          <div class="field"><label for="m-amt">Amount (${local})</label>
            <input class="input amount-input" id="m-amt" type="number" min="1" step="any" inputmode="decimal" placeholder="0" required />
            <div class="quick">${quick.map(q => `<button type="button" data-q="${q}">${fmt(q, local)}</button>`).join('')}</div></div>
          <div class="field"><label for="m-phone">${isDep ? 'Pay from' : 'Send to'} number</label><input class="input" id="m-phone" inputmode="tel" value="+${esc(me.phone)}" /></div>
          <button class="btn btn-primary btn-block" id="m-go" type="submit">${icon(isDep ? 'plus' : 'out')} ${isDep ? 'Send prompt to my phone' : 'Withdraw now'}</button>
          ${S.config.momoMode === 'sandbox' ? `<p class="center muted" style="font-size:12px;margin:10px 0 0">Sandbox mode: the phone prompt is simulated and approves in a few seconds.</p>` : ''}
        </form>`,
      onMount: (b) => {
        let prov = $('[data-prov]', b).dataset.prov;
        $$('[data-prov]', b).forEach(x => x.onclick = () => { prov = x.dataset.prov; $$('[data-prov]', b).forEach(y => y.classList.toggle('on', y === x)); });
        $$('[data-q]', b).forEach(x => x.onclick = () => { $('#m-amt', b).value = x.dataset.q; });
        $('#momo-form', b).onsubmit = async (e) => {
          e.preventDefault();
          const go = $('#m-go', b); busy(go, true, 'Contacting ' + S.config.providers[prov].name);
          try {
            const amount = $('#m-amt', b).value;
            const r = await api('/api/momo/' + kind, { body: { provider: prov, amount, phone: $('#m-phone', b).value } });
            pendingMomo(r.momo.id, prov, isDep, fmt(Number(amount), local));
          } catch (err) { toast(err.message, true); busy(go, false); }
        };
      }
    });
  }

  function pendingMomo(id, prov, isDep, label, onDone) {
    const p = S.config.providers[prov];
    setBody(`<div class="result"><div class="pulse" style="color:${p.color}">${icon('phone')}</div>
      <h2>${isDep ? 'Check your phone' : 'Sending to ' + esc(p.name)}</h2>
      <p>${isDep ? `Enter your ${esc(p.name)} PIN to approve ${label}.` : `${label} is on its way to your ${esc(p.name)}.`}</p>
      <p class="muted" style="font-size:13px"><span class="spinner" style="display:inline-block;vertical-align:middle;border-color:#cfd8d4;border-top-color:${p.color}"></span> Waiting for confirmation…</p></div>`);
    let tries = 0;
    const poll = async () => {
      if (!$('#sheet-root .sheet')) return; // closed
      try {
        const { momo } = await api('/api/momo/' + id);
        if (momo.status === 'completed') {
          setBody(successView(isDep ? 'Money added' : 'Money sent', `${label} ${isDep ? 'is now in your wallet' : 'reached ' + esc(p.name)}.${momo.receipt ? `<br><small>Receipt ${esc(momo.receipt)}</small>` : ''}`));
          onDone ? onDone() : refreshHome();
          return;
        }
        if (momo.status === 'failed') { setBody(`<div class="result"><h2>That did not go through</h2><p>${isDep ? 'The prompt was cancelled or timed out.' : 'Your money has been returned to your balance.'}</p><button class="btn btn-primary btn-block" data-close>Close</button></div>`); refreshHome(); return; }
      } catch { /* keep polling */ }
      if (++tries < 60) setTimeout(poll, 1500);
    };
    setTimeout(poll, 1200);
  }

  const ACTIONS = { send: () => openSend(), request: openRequest, receive: openReceive, link: openLink, deposit: () => openMomo('deposit'), withdraw: () => openMomo('withdraw') };

  // ---------- public pages ----------
  function publicShell(inner) {
    $('#app').innerHTML = `<div class="public"><nav class="nav"><a class="brand" href="/" data-nav><img src="/assets/logo.svg" alt="" />Tuma</a>
      ${S.me ? `<a class="btn btn-ghost btn-sm" href="/app" data-nav>${icon('wallet')} My wallet</a>` : `<button class="btn btn-ghost btn-sm" id="pub-login">${icon('user')} Sign in</button>`}</nav>${inner}</div>`;
    const l = $('#pub-login'); if (l) l.onclick = () => openAuth('login', render);
  }

  async function claimPage(token) {
    publicShell(`<div class="claim-card"><div class="skeleton"></div></div>`);
    let link;
    try { link = (await api('/api/links/' + encodeURIComponent(token))).link; }
    catch (err) { return publicShell(`<div class="claim-card"><img class="art" src="/assets/empty.svg" alt="" /><h2>Link not found</h2><p class="muted">${esc(err.message)}. Check you copied the whole link.</p><a class="btn btn-primary btn-block" href="/" data-nav>Go to Tuma</a></div>`); }
    const amt = fmt(link.created.amount, link.created.currency);
    const sender = esc(link.sender ? link.sender.name : 'Someone');
    if (link.status !== 'active') {
      return publicShell(`<div class="claim-card"><img class="art" src="/assets/gift.svg" alt="" /><p class="from">${sender} sent ${amt}</p>
        <h2>This link was ${esc(link.status)}</h2><p class="muted">${link.status === 'claimed' ? 'Someone has already claimed this money.' : 'The money went back to the sender.'}</p>
        <a class="btn btn-primary btn-block" href="${S.me ? '/app' : '/'}" data-nav>${S.me ? 'Open my wallet' : 'Create your own wallet'}</a></div>`);
    }
    if (link.isMine) {
      return publicShell(`<div class="claim-card"><img class="art" src="/assets/gift.svg" alt="" /><p class="from">Your cash link</p><div class="big">${amt}</div>
        ${link.note ? `<div class="note">${esc(link.note)}</div>` : ''}<p class="muted">Waiting to be claimed. Expires ${new Date(link.expiresAt).toLocaleString()}.</p>
        <div class="stack">${shareBlock(location.href, `I sent you ${amt} on Tuma 🎁 Tap to claim:`)}
        <button class="btn btn-danger btn-block" id="cancel-link">${icon('x')} Cancel and refund</button></div></div>`);
      $('#cancel-link').onclick = async () => {
        try { await api(`/api/links/${encodeURIComponent(token)}/cancel`, { body: {} }); toast('Link cancelled. Money returned.'); claimPage(token); }
        catch (err) { toast(err.message, true); }
      };
      return;
    }
    const country = S.me ? S.me.user.country : 'KE';
    publicShell(`<div class="claim-card">
      <img class="art" src="/assets/gift.svg" alt="" />
      <p class="from">${sender} sent you</p>
      <div class="big">${amt}</div>
      ${link.note ? `<div class="note">“${esc(link.note)}”</div>` : '<div style="height:12px"></div>'}
      <div class="stack">
        <button class="btn btn-primary btn-block" id="claim-wallet">${icon('wallet')} ${S.me ? 'Claim to my Tuma wallet' : 'Claim with a free Tuma wallet'}</button>
        <div class="divider">or cash out directly</div>
        <form id="claim-momo">
          ${providerPicker(['mpesa', 'airtel'])}
          <div class="field"><div class="input-group"><select class="select" id="c-country" aria-label="Country">${countryOptions(country)}</select><input class="input" id="c-phone" inputmode="tel" placeholder="Phone number" required /></div></div>
          <button class="btn btn-lime btn-block" id="c-go" type="submit">${icon('phone')} Send to mobile money</button>
        </form>
        <p class="center muted" style="font-size:12.5px;margin:4px 0 0">${icon('clock').replace('<svg', '<svg width="13" height="13" style="vertical-align:-2px"')} Expires ${new Date(link.expiresAt).toLocaleDateString()}</p>
      </div></div>`);
    const doClaim = async () => {
      const btn = $('#claim-wallet'); busy(btn, true, 'Claiming');
      try {
        const r = await api(`/api/links/${encodeURIComponent(token)}/claim`, { body: {} });
        S.me = null;
        publicShell(`<div class="claim-card">${successView('Money claimed!', `${fmt(r.received.amount, r.received.currency)} is now in your wallet.`, '').replace('data-close', 'id="to-app"')}</div>`);
        $('#to-app').onclick = () => navigate('/app');
      } catch (err) { toast(err.message, true); busy(btn, false); }
    };
    $('#claim-wallet').onclick = () => S.me ? doClaim() : openAuth('signup', async () => { await claimPage(token); doClaim(); });
    let prov = 'mpesa';
    $$('#claim-momo [data-prov]').forEach(x => x.onclick = () => { prov = x.dataset.prov; $$('#claim-momo [data-prov]').forEach(y => y.classList.toggle('on', y === x)); });
    $('#claim-momo').onsubmit = async (e) => {
      e.preventDefault();
      const go = $('#c-go'); busy(go, true, 'Sending');
      try {
        const r = await api(`/api/links/${encodeURIComponent(token)}/claim-momo`, { body: { provider: prov, phone: $('#c-phone').value, country: $('#c-country').value } });
        const p = S.config.providers[prov];
        const loc = fmt(r.payout.local.amount, r.payout.local.currency);
        publicShell(`<div class="claim-card"><div class="pulse" style="color:${p.color}">${icon('phone')}</div><h2>Sending ${loc} to ${esc(p.name)}</h2><p class="muted">+${esc(r.payout.phone)}</p><p class="muted" id="cm-status">Waiting for confirmation…</p></div>`);
        const poll = async (n = 0) => {
          const { momo } = await api('/api/momo/' + r.payout.id).catch(() => ({ momo: {} }));
          if (momo.status === 'completed') {
            publicShell(`<div class="claim-card">${successView('Money is on its way!', `${loc} was sent to your ${esc(p.name)}.${momo.receipt ? `<br><small>Receipt ${esc(momo.receipt)}</small>` : ''}`).replace('data-close', 'id="mk-wallet"').replace('>Done<', '>Get your own Tuma wallet<')}</div>`);
            $('#mk-wallet').onclick = () => S.me ? navigate('/app') : openAuth('signup');
          } else if (momo.status === 'failed') { $('#cm-status').textContent = 'The payout failed. Please contact the sender.'; }
          else if (n < 40) setTimeout(() => poll(n + 1), 1500);
        };
        setTimeout(poll, 1200);
      } catch (err) { toast(err.message, true); busy(go, false); }
    };
  }

  async function requestPage(id) {
    publicShell(`<div class="claim-card"><div class="skeleton"></div></div>`);
    let r;
    try { r = (await api('/api/requests/' + encodeURIComponent(id))).request; }
    catch (err) { return publicShell(`<div class="claim-card"><img class="art" src="/assets/empty.svg" alt="" /><h2>Request not found</h2><p class="muted">${esc(err.message)}</p><a class="btn btn-primary btn-block" href="/" data-nav>Go to Tuma</a></div>`); }
    const who = esc(r.requester.name);
    const amt = fmt(r.asked.amount, r.asked.currency);
    const showLocal = S.me && S.me.user.currency !== r.asked.currency;
    publicShell(`<div class="claim-card">
      <div class="avatar" style="width:72px;height:72px;border-radius:22px;font-size:26px;margin:0 auto 12px">${initials(r.requester.name)}</div>
      <p class="from">${who} (@${esc(r.requester.tag)}) is requesting</p>
      <div class="big">${amt}</div>
      ${showLocal ? `<p class="muted" style="margin-top:-4px">≈ ${fmt(r.display.amount, r.display.currency)}</p>` : ''}
      ${r.note ? `<div class="note">For: ${esc(r.note)}</div>` : '<div style="height:12px"></div>'}
      <div class="stack">${r.status !== 'open' ? `<p class="center"><span class="status ${r.status}">${r.status}</span></p><a class="btn btn-primary btn-block" href="${S.me ? '/app' : '/'}" data-nav>Open Tuma</a>`
        : r.isMine ? shareBlock(location.href, `Please pay me ${amt} on Tuma:`)
        : `<button class="btn btn-primary btn-block" id="pay-req">${icon('send')} ${S.me ? 'Pay ' + amt : 'Sign in to pay'}</button>
           ${S.me ? `<p class="center muted" style="font-size:13px">From your balance: ${fmt(S.me.balance.amount, S.me.balance.currency)}</p>` : `<p class="center muted" style="font-size:13px">New to Tuma? You can create a wallet and top up with M-Pesa or Airtel Money.</p>`}`}
      </div></div>`);
    const b = $('#pay-req');
    if (b) b.onclick = async () => {
      if (!S.me) return openAuth('login', () => requestPage(id));
      busy(b, true, 'Paying');
      try {
        await api(`/api/requests/${encodeURIComponent(id)}/pay`, { body: {} });
        S.me = null;
        publicShell(`<div class="claim-card">${successView('Paid!', `You paid ${who} ${amt}.`).replace('data-close', 'id="to-app"')}</div>`);
        $('#to-app').onclick = () => navigate('/app');
      } catch (err) { toast(err.message, true); busy(b, false); }
    };
  }

  async function payTagPage(tag) {
    let u;
    try { u = (await api('/api/lookup?q=@' + encodeURIComponent(tag))).user; }
    catch { return publicShell(`<div class="claim-card"><img class="art" src="/assets/empty.svg" alt="" /><h2>Wallet not found</h2><p class="muted">No Tuma wallet uses @${esc(tag)}.</p></div>`); }
    publicShell(`<div class="claim-card">
      <div class="avatar" style="width:72px;height:72px;border-radius:22px;font-size:26px;margin:0 auto 12px">${initials(u.name)}</div>
      <p class="from">Pay</p><h2 style="margin:0 0 4px">${esc(u.name)}</h2><p class="muted">@${esc(u.tag)} · ${S.config.currencies[u.currency].flag} ${esc(S.config.countries[u.country].name)}</p>
      <div class="copy-box mt"><code>${esc(u.address)}</code><button class="btn btn-soft btn-sm" data-copy="${esc(u.address)}">${icon('copy')}</button></div>
      <div class="stack"><button class="btn btn-primary btn-block" id="pay-tag">${icon('send')} ${S.me ? 'Send money to ' + esc(u.name.split(' ')[0]) : 'Sign in to pay'}</button></div></div>`);
    $('#pay-tag').onclick = async () => {
      if (!S.me) return openAuth('login', async () => { await payTagPage(tag); openSend('@' + u.tag); });
      if (S.me.user.tag === u.tag) return toast("That's your own pay link", true);
      openSend('@' + u.tag);
    };
  }

  // ---------- router ----------
  async function render() {
    closeSheet();
    const p = location.pathname;
    if (S.token && !S.me) await loadMe();
    let m;
    if ((m = p.match(/^\/c\/([^/]+)/))) return claimPage(decodeURIComponent(m[1]));
    if ((m = p.match(/^\/r\/([^/]+)/))) return requestPage(decodeURIComponent(m[1]));
    if ((m = p.match(/^\/p\/([^/]+)/))) return payTagPage(decodeURIComponent(m[1]));
    if (p.startsWith('/app')) return S.me ? home() : (history.replaceState({}, '', '/'), landing());
    if (S.me) { history.replaceState({}, '', '/app'); return home(); }
    landing();
  }

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-nav]');
    if (a && a.origin === location.origin) { e.preventDefault(); navigate(a.pathname); }
  });

  (async function boot() {
    try { S.config = await (await fetch('/api/config')).json(); }
    catch { $('#app').innerHTML = '<div class="public"><p>Could not reach the server. Refresh to try again.</p></div>'; return; }
    render();
  })();
})();
