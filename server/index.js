// Tuma API + web app server.
// PrimeCloud runs this container and routes traffic to $PORT on 0.0.0.0.
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const QRCode = require('qrcode');

const store = require('./db');
const { CURRENCIES, COUNTRIES, UNIT, toCents, fromCents } = require('./fx');
const momo = require('./providers/mobileMoney');
const { seedIfEmpty } = require('./seed');

store.load();
const db = () => store.db;
seedIfEmpty(store);

const app = express();
app.set('trust proxy', true); // behind PrimeCloud's Caddy edge
app.use(express.json({ limit: '50kb' }));

const MAX_CENTS = 1000 * UNIT; // $1,000 per action in the demo
const LINK_TTL_HOURS = 24 * 7;

// ---------- helpers ----------
const id = (p) => `${p}_${crypto.randomBytes(6).toString('hex')}`;
const now = () => new Date().toISOString();
const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

function baseUrl(req) {
  return (process.env.PUBLIC_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
}

class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const fail = (status, msg) => { throw new ApiError(status, msg); };
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function normalizePhone(input, country = 'KE') {
  let d = String(input || '').replace(/[^\d+]/g, '');
  const dial = (COUNTRIES[country] || COUNTRIES.KE).dial;
  if (d.startsWith('+')) d = d.slice(1);
  else if (d.startsWith('00')) d = d.slice(2);
  else if (d.startsWith('0')) d = dial + d.slice(1);
  else if (d.length <= 10 && !d.startsWith(dial)) d = dial + d;
  if (!/^\d{9,15}$/.test(d)) fail(400, 'Enter a valid phone number');
  return d;
}

function hashPin(pin, salt = crypto.randomBytes(16).toString('hex')) {
  return `${salt}:${crypto.scryptSync(String(pin), salt, 32).toString('hex')}`;
}
function checkPin(pin, stored) {
  const [salt, hash] = stored.split(':');
  const test = crypto.scryptSync(String(pin), salt, 32);
  return crypto.timingSafeEqual(test, Buffer.from(hash, 'hex'));
}

function makeTag(name) {
  const base = (String(name).toLowerCase().replace(/[^a-z0-9]/g, '') || 'user').slice(0, 12);
  let tag = base;
  while (db().users.some(u => u.tag === tag)) tag = base + Math.floor(100 + Math.random() * 900);
  return tag;
}

const newAddress = () => '0x' + crypto.randomBytes(20).toString('hex');

function publicUser(u) {
  return u && { id: u.id, name: u.name, tag: u.tag, address: u.address, country: u.country, currency: u.currency };
}

function money(cents, currency) {
  return { usd: cents / UNIT, amount: fromCents(cents, currency), currency };
}

function parseAmount(amount, currency) {
  const n = Number(amount);
  if (!Number.isFinite(n) || n <= 0) fail(400, 'Enter an amount above zero');
  if (!CURRENCIES[currency]) fail(400, 'Unsupported currency');
  const cents = toCents(n, currency);
  if (cents < 1) fail(400, 'Amount is too small');
  if (cents > MAX_CENTS) fail(400, `Demo limit is ${fromCents(MAX_CENTS, currency).toLocaleString()} ${currency} per payment`);
  return cents;
}

function ledger(user, entry) {
  const tx = { id: id('tx'), userId: user.id, status: 'completed', createdAt: now(), ...entry };
  db().txs.push(tx);
  return tx;
}

function findRecipient(q, country) {
  const s = String(q || '').trim();
  if (!s) return null;
  if (/^0x[0-9a-f]{40}$/i.test(s)) return db().users.find(u => u.address.toLowerCase() === s.toLowerCase());
  if (s.startsWith('@') || /^[a-z][a-z0-9]*$/i.test(s)) {
    const tag = s.replace(/^@/, '').toLowerCase();
    return db().users.find(u => u.tag === tag);
  }
  try {
    const phone = normalizePhone(s, country);
    return db().users.find(u => u.phone === phone);
  } catch { return null; }
}

// very small in-memory rate limiter
const hits = new Map();
function limit(key, max, windowMs) {
  const t = Date.now();
  const arr = (hits.get(key) || []).filter(x => t - x < windowMs);
  arr.push(t);
  hits.set(key, arr);
  if (arr.length > max) fail(429, 'Too many attempts. Wait a minute and try again.');
}

// ---------- auth ----------
function auth(required = true) {
  return (req, _res, next) => {
    const token = (req.get('authorization') || '').replace(/^Bearer\s+/i, '');
    const s = token && db().sessions.find(x => x.token === sha256(token));
    req.user = s ? db().users.find(u => u.id === s.userId) : null;
    if (required && !req.user) return next(new ApiError(401, 'Please sign in'));
    next();
  };
}

function startSession(user) {
  const token = crypto.randomBytes(32).toString('base64url');
  db().sessions.push({ token: sha256(token), userId: user.id, createdAt: now() });
  store.save();
  return token;
}

// ---------- link expiry ----------
function sweepLinks() {
  const t = Date.now();
  for (const l of db().links) {
    if (l.status === 'active' && new Date(l.expiresAt).getTime() < t) {
      l.status = 'expired';
      const owner = db().users.find(u => u.id === l.userId);
      if (owner) {
        owner.balance += l.amount;
        ledger(owner, { type: 'link_refund', amount: l.amount, note: 'Cash link expired, refunded', meta: { linkId: l.id } });
      }
      store.save();
    }
  }
}
setInterval(sweepLinks, 60_000).unref();

// ---------- mobile money settlement ----------
function settleMomo(ref, ok, meta = {}) {
  const m = db().momo.find(x => x.providerRef === ref);
  if (!m || m.status !== 'pending') return;
  m.status = ok ? 'completed' : 'failed';
  m.receipt = meta.receipt || null;
  m.settledAt = now();
  const user = m.userId && db().users.find(u => u.id === m.userId);
  if (m.kind === 'deposit' && ok && user) {
    user.balance += m.amount;
    ledger(user, { type: 'deposit', amount: m.amount, note: `Added from ${momo.PROVIDERS[m.provider].name}`, meta: { momoId: m.id, receipt: m.receipt } });
  }
  if (m.kind === 'withdraw' && user) {
    const tx = db().txs.find(t => t.meta && t.meta.momoId === m.id);
    if (tx) tx.status = ok ? 'completed' : 'failed';
    if (!ok) {
      user.balance += m.amount;
      ledger(user, { type: 'refund', amount: m.amount, note: 'Withdrawal failed, refunded', meta: { momoId: m.id } });
    }
  }
  store.save();
}

// ================= ROUTES =================
app.get('/healthz', (_req, res) => res.json({ ok: true, service: 'tuma', time: now() }));

app.get('/api/config', (_req, res) => {
  res.json({
    currencies: CURRENCIES,
    countries: COUNTRIES,
    providers: momo.PROVIDERS,
    momoMode: momo.darajaReady() ? 'live' : 'sandbox',
    demo: process.env.DEMO_SEED !== 'false' ? { phone: '0712345678', country: 'KE', pin: '1234' } : null
  });
});

// --- auth ---
app.post('/api/auth/signup', wrap(async (req, res) => {
  limit('signup:' + req.ip, 10, 60_000);
  const { name, phone, country = 'KE', pin } = req.body || {};
  if (!name || String(name).trim().length < 2) fail(400, 'Tell us your name');
  if (!COUNTRIES[country]) fail(400, 'Pick your country');
  if (!/^\d{4,6}$/.test(String(pin || ''))) fail(400, 'PIN must be 4 to 6 digits');
  const p = normalizePhone(phone, country);
  if (db().users.some(u => u.phone === p)) fail(409, 'That number already has a Tuma wallet. Sign in instead.');
  const user = {
    id: id('usr'), name: String(name).trim().slice(0, 40), phone: p, country,
    currency: COUNTRIES[country].currency, tag: makeTag(name), address: newAddress(),
    pinHash: hashPin(pin), balance: 0, createdAt: now()
  };
  db().users.push(user);
  res.status(201).json({ token: startSession(user), user: publicUser(user) });
}));

app.post('/api/auth/login', wrap(async (req, res) => {
  limit('login:' + req.ip, 10, 60_000);
  const { phone, country = 'KE', pin } = req.body || {};
  const p = normalizePhone(phone, country);
  const user = db().users.find(u => u.phone === p);
  if (!user || !checkPin(pin, user.pinHash)) fail(401, 'Phone number or PIN is wrong');
  res.json({ token: startSession(user), user: publicUser(user) });
}));

app.post('/api/auth/logout', auth(), (req, res) => {
  const token = (req.get('authorization') || '').replace(/^Bearer\s+/i, '');
  db().sessions = db().sessions.filter(s => s.token !== sha256(token));
  store.save();
  res.json({ ok: true });
});

// --- me ---
app.get('/api/me', auth(), (req, res) => {
  const u = req.user;
  const incoming = db().requests.filter(r => r.targetId === u.id && r.status === 'open').length;
  res.json({
    user: { ...publicUser(u), phone: u.phone },
    balance: money(u.balance, u.currency),
    payUrl: `${baseUrl(req)}/p/${u.tag}`,
    incomingRequests: incoming
  });
});

app.patch('/api/me', auth(), (req, res) => {
  const { currency } = req.body || {};
  if (currency) {
    if (!CURRENCIES[currency]) fail(400, 'Unsupported currency');
    req.user.currency = currency;
    store.save();
  }
  res.json({ user: publicUser(req.user) });
});

// --- lookup a recipient before sending ---
app.get('/api/lookup', auth(false), (req, res) => {
  const u = findRecipient(req.query.q, (req.user && req.user.country) || 'KE');
  if (!u) return res.status(404).json({ error: 'No Tuma wallet found for that address, @tag or phone' });
  res.json({ user: { name: u.name, tag: u.tag, address: u.address, currency: u.currency, country: u.country } });
});

// --- send ---
app.post('/api/send', auth(), wrap(async (req, res) => {
  const me = req.user;
  const { to, amount, currency = me.currency, note = '' } = req.body || {};
  const cents = parseAmount(amount, currency);
  const rcpt = findRecipient(to, me.country);
  if (!rcpt) fail(404, 'No Tuma wallet found for that address, @tag or phone');
  if (rcpt.id === me.id) fail(400, "You can't send money to yourself");
  if (me.balance < cents) fail(400, 'Not enough balance. Add money first.');
  me.balance -= cents;
  rcpt.balance += cents;
  const cleanNote = String(note).slice(0, 80);
  const tx = ledger(me, { type: 'send', amount: -cents, note: cleanNote, counterparty: publicUser(rcpt),
    meta: { sentAs: { amount: Number(amount), currency }, receivedAs: money(cents, rcpt.currency) } });
  ledger(rcpt, { type: 'receive', amount: cents, note: cleanNote, counterparty: publicUser(me),
    meta: { sentAs: { amount: Number(amount), currency } } });
  store.save();
  res.json({ tx, balance: money(me.balance, me.currency), recipientGets: money(cents, rcpt.currency) });
}));

// --- activity ---
app.get('/api/activity', auth(), (req, res) => {
  const me = req.user;
  const items = db().txs.filter(t => t.userId === me.id).slice(-100).reverse()
    .map(t => ({ ...t, display: money(Math.abs(t.amount), me.currency) }));
  res.json({ items });
});

// --- payment requests ---
app.post('/api/requests', auth(), wrap(async (req, res) => {
  const me = req.user;
  const { amount, currency = me.currency, note = '', from } = req.body || {};
  const cents = parseAmount(amount, currency);
  let target = null;
  if (from) {
    target = findRecipient(from, me.country);
    if (!target) fail(404, 'No Tuma wallet found for that person. Leave it blank to share a link instead.');
    if (target.id === me.id) fail(400, "You can't request money from yourself");
  }
  const r = {
    id: id('req'), userId: me.id, targetId: target ? target.id : null, amount: cents,
    asked: { amount: Number(amount), currency }, note: String(note).slice(0, 80),
    status: 'open', createdAt: now()
  };
  db().requests.push(r);
  store.save();
  res.status(201).json({ request: r, url: `${baseUrl(req)}/r/${r.id}` });
}));

app.get('/api/requests', auth(), (req, res) => {
  const me = req.user;
  const view = (r) => ({
    ...r,
    requester: publicUser(db().users.find(u => u.id === r.userId)),
    target: publicUser(db().users.find(u => u.id === r.targetId)),
    display: money(r.amount, me.currency)
  });
  res.json({
    incoming: db().requests.filter(r => r.targetId === me.id).reverse().map(view),
    outgoing: db().requests.filter(r => r.userId === me.id).reverse().map(view)
  });
});

app.get('/api/requests/:id', auth(false), (req, res) => {
  const r = db().requests.find(x => x.id === req.params.id);
  if (!r) return res.status(404).json({ error: 'This payment request does not exist' });
  const cur = req.user ? req.user.currency : r.asked.currency;
  res.json({
    request: { id: r.id, status: r.status, note: r.note, asked: r.asked, createdAt: r.createdAt,
      requester: publicUser(db().users.find(u => u.id === r.userId)), display: money(r.amount, cur),
      isMine: !!(req.user && req.user.id === r.userId) }
  });
});

app.post('/api/requests/:id/pay', auth(), wrap(async (req, res) => {
  const me = req.user;
  const r = db().requests.find(x => x.id === req.params.id);
  if (!r) fail(404, 'Request not found');
  if (r.status !== 'open') fail(400, `This request is already ${r.status}`);
  if (r.userId === me.id) fail(400, "You can't pay your own request");
  if (r.targetId && r.targetId !== me.id) fail(403, 'This request was sent to someone else');
  if (me.balance < r.amount) fail(400, 'Not enough balance. Add money first.');
  const requester = db().users.find(u => u.id === r.userId);
  me.balance -= r.amount;
  requester.balance += r.amount;
  r.status = 'paid'; r.paidBy = me.id; r.paidAt = now();
  ledger(me, { type: 'send', amount: -r.amount, note: r.note || 'Paid request', counterparty: publicUser(requester), meta: { requestId: r.id } });
  ledger(requester, { type: 'receive', amount: r.amount, note: r.note || 'Request paid', counterparty: publicUser(me), meta: { requestId: r.id } });
  store.save();
  res.json({ ok: true, balance: money(me.balance, me.currency) });
}));

app.post('/api/requests/:id/decline', auth(), (req, res) => {
  const r = db().requests.find(x => x.id === req.params.id);
  if (!r) fail(404, 'Request not found');
  if (r.status !== 'open') fail(400, `This request is already ${r.status}`);
  if (r.userId === req.user.id) r.status = 'cancelled';
  else if (r.targetId === req.user.id) r.status = 'declined';
  else fail(403, 'Not your request');
  store.save();
  res.json({ ok: true, status: r.status });
});

// --- cash links: money inside a link ---
app.post('/api/links', auth(), wrap(async (req, res) => {
  const me = req.user;
  const { amount, currency = me.currency, note = '', expiresInHours = LINK_TTL_HOURS } = req.body || {};
  const cents = parseAmount(amount, currency);
  if (me.balance < cents) fail(400, 'Not enough balance. Add money first.');
  const hours = Math.min(Math.max(Number(expiresInHours) || LINK_TTL_HOURS, 1), 24 * 30);
  const token = crypto.randomBytes(18).toString('base64url');
  me.balance -= cents; // locked until claimed, cancelled or expired
  const link = {
    id: id('lnk'), tokenHash: sha256(token), userId: me.id, amount: cents,
    created: { amount: Number(amount), currency }, note: String(note).slice(0, 80),
    status: 'active', createdAt: now(), expiresAt: new Date(Date.now() + hours * 3600e3).toISOString()
  };
  db().links.push(link);
  ledger(me, { type: 'link_create', amount: -cents, note: link.note || 'Created a cash link', meta: { linkId: link.id } });
  store.save();
  const { tokenHash, ...safe } = link;
  res.status(201).json({ link: safe, url: `${baseUrl(req)}/c/${token}`, balance: money(me.balance, me.currency) });
}));

app.get('/api/links', auth(), (req, res) => {
  sweepLinks();
  const items = db().links.filter(l => l.userId === req.user.id).reverse()
    .map(({ tokenHash, ...l }) => ({ ...l, display: money(l.amount, req.user.currency) }));
  res.json({ items });
});

function linkByToken(token) {
  sweepLinks();
  const l = db().links.find(x => x.tokenHash === sha256(String(token)));
  if (!l) fail(404, 'This link is not valid');
  return l;
}

app.get('/api/links/:token', auth(false), (req, res) => {
  const l = linkByToken(req.params.token);
  const cur = req.user ? req.user.currency : l.created.currency;
  res.json({
    link: { id: l.id, status: l.status, note: l.note, created: l.created, expiresAt: l.expiresAt,
      sender: publicUser(db().users.find(u => u.id === l.userId)), display: money(l.amount, cur),
      isMine: !!(req.user && req.user.id === l.userId) }
  });
});

function markClaimed(l, how) {
  if (l.status !== 'active') fail(400, `This link has already been ${l.status}`);
  l.status = 'claimed'; l.claimedAt = now(); l.claimedVia = how;
}

app.post('/api/links/:token/claim', auth(), wrap(async (req, res) => {
  limit('claim:' + req.ip, 20, 60_000);
  const me = req.user;
  const l = linkByToken(req.params.token);
  if (l.userId === me.id) fail(400, 'This is your own link. Cancel it to get the money back.');
  markClaimed(l, 'wallet');
  l.claimedBy = me.id;
  me.balance += l.amount;
  const sender = db().users.find(u => u.id === l.userId);
  ledger(me, { type: 'link_claim', amount: l.amount, note: l.note || 'Claimed a cash link', counterparty: publicUser(sender), meta: { linkId: l.id } });
  store.save();
  res.json({ ok: true, received: money(l.amount, me.currency), balance: money(me.balance, me.currency) });
}));

// Claim straight to M-Pesa / Airtel Money, no account needed.
app.post('/api/links/:token/claim-momo', wrap(async (req, res) => {
  limit('claim:' + req.ip, 20, 60_000);
  const { provider, phone, country = 'KE' } = req.body || {};
  if (!momo.PROVIDERS[provider]) fail(400, 'Pick M-Pesa or Airtel Money');
  const p = normalizePhone(phone, country);
  const l = linkByToken(req.params.token);
  markClaimed(l, provider);
  const currency = COUNTRIES[country] ? COUNTRIES[country].currency : 'KES';
  const m = { id: id('momo'), kind: 'payout', userId: null, provider, phone: p, amount: l.amount,
    local: money(l.amount, currency), status: 'pending', createdAt: now(), linkId: l.id };
  db().momo.push(m);
  store.save();
  const out = await momo.startPayout({ provider, phone: p, amountLocal: m.local.amount, currency, reference: m.id }, settleMomo);
  m.providerRef = out.ref;
  store.save();
  res.json({ ok: true, payout: { id: m.id, status: m.status, provider, phone: p, local: m.local } });
}));

app.post('/api/links/:token/cancel', auth(), (req, res) => {
  const l = linkByToken(req.params.token);
  if (l.userId !== req.user.id) fail(403, 'Only the sender can cancel this link');
  if (l.status !== 'active') fail(400, `This link has already been ${l.status}`);
  l.status = 'cancelled';
  req.user.balance += l.amount;
  ledger(req.user, { type: 'link_refund', amount: l.amount, note: 'Cash link cancelled', meta: { linkId: l.id } });
  store.save();
  res.json({ ok: true, balance: money(req.user.balance, req.user.currency) });
});

// cancel by id from the "My links" list (token is never stored in plain text)
app.post('/api/links/id/:id/cancel', auth(), (req, res) => {
  const l = db().links.find(x => x.id === req.params.id && x.userId === req.user.id);
  if (!l) fail(404, 'Link not found');
  if (l.status !== 'active') fail(400, `This link has already been ${l.status}`);
  l.status = 'cancelled';
  req.user.balance += l.amount;
  ledger(req.user, { type: 'link_refund', amount: l.amount, note: 'Cash link cancelled', meta: { linkId: l.id } });
  store.save();
  res.json({ ok: true, balance: money(req.user.balance, req.user.currency) });
});

// --- mobile money cash in / cash out ---
app.post('/api/momo/deposit', auth(), wrap(async (req, res) => {
  const me = req.user;
  const { provider, phone, amount } = req.body || {};
  if (!momo.PROVIDERS[provider]) fail(400, 'Pick M-Pesa or Airtel Money');
  const localCurrency = COUNTRIES[me.country].currency;
  const cents = parseAmount(amount, localCurrency);
  const p = normalizePhone(phone || me.phone, me.country);
  const m = { id: id('momo'), kind: 'deposit', userId: me.id, provider, phone: p, amount: cents,
    local: { amount: Number(amount), currency: localCurrency }, status: 'pending', createdAt: now() };
  db().momo.push(m);
  const out = await momo.startDeposit({ provider, phone: p, amountLocal: Number(amount), currency: localCurrency, reference: m.id }, settleMomo);
  m.providerRef = out.ref; m.live = out.live;
  store.save();
  res.status(202).json({ momo: m, message: `Check your phone and enter your ${momo.PROVIDERS[provider].name} PIN to approve.` });
}));

app.post('/api/momo/withdraw', auth(), wrap(async (req, res) => {
  const me = req.user;
  const { provider, phone, amount } = req.body || {};
  if (!momo.PROVIDERS[provider]) fail(400, 'Pick M-Pesa or Airtel Money');
  const localCurrency = COUNTRIES[me.country].currency;
  const cents = parseAmount(amount, localCurrency);
  if (me.balance < cents) fail(400, 'Not enough balance');
  const p = normalizePhone(phone || me.phone, me.country);
  me.balance -= cents;
  const m = { id: id('momo'), kind: 'withdraw', userId: me.id, provider, phone: p, amount: cents,
    local: { amount: Number(amount), currency: localCurrency }, status: 'pending', createdAt: now() };
  db().momo.push(m);
  ledger(me, { type: 'withdraw', amount: -cents, status: 'pending', note: `To ${momo.PROVIDERS[provider].name} ${p}`, meta: { momoId: m.id } });
  const out = await momo.startPayout({ provider, phone: p, amountLocal: Number(amount), currency: localCurrency, reference: m.id }, settleMomo);
  m.providerRef = out.ref;
  store.save();
  res.status(202).json({ momo: m, balance: money(me.balance, me.currency) });
}));

app.get('/api/momo/:id', (req, res) => {
  const m = db().momo.find(x => x.id === req.params.id);
  if (!m) return res.status(404).json({ error: 'Not found' });
  res.json({ momo: { id: m.id, kind: m.kind, status: m.status, provider: m.provider, local: m.local, receipt: m.receipt } });
});

// Safaricom Daraja STK push result
app.post('/api/momo/mpesa/callback', (req, res) => {
  const cb = req.body && req.body.Body && req.body.Body.stkCallback;
  if (cb) {
    const items = (cb.CallbackMetadata && cb.CallbackMetadata.Item) || [];
    const receipt = (items.find(i => i.Name === 'MpesaReceiptNumber') || {}).Value;
    settleMomo(cb.CheckoutRequestID, cb.ResultCode === 0, { receipt });
  }
  res.json({ ResultCode: 0, ResultDesc: 'Accepted' });
});

// --- QR codes for addresses and links ---
app.get('/api/qr', wrap(async (req, res) => {
  const data = String(req.query.data || '').slice(0, 500);
  if (!data) fail(400, 'Missing data');
  const svg = await QRCode.toString(data, { type: 'svg', margin: 1, color: { dark: '#0B1F33', light: '#FFFFFF' } });
  res.type('image/svg+xml').set('Cache-Control', 'public, max-age=86400').send(svg);
}));

// ---------- web app ----------
const PUBLIC = path.join(__dirname, '..', 'public');
app.use(express.static(PUBLIC, { maxAge: '1h', index: false }));
app.get(['/', '/app', '/app/*', '/c/:token', '/r/:id', '/p/:tag'], (_req, res) => res.sendFile(path.join(PUBLIC, 'index.html')));

app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Something went wrong on our side' : err.message });
});

if (require.main === module) {
  const PORT = Number(process.env.PORT) || 8080;
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Tuma running on http://0.0.0.0:${PORT} (mobile money: ${momo.darajaReady() ? 'live' : 'sandbox'}, data: ${store.DATA_DIR})`);
  });

  // PrimeCloud sends SIGTERM with a 10s grace period on stop or rolling restart.
  function shutdown(sig) {
    console.log(`${sig} received, saving data and shutting down`);
    store.flush();
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 8000).unref();
  }
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

module.exports = app;
