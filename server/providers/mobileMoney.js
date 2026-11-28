// Mobile money rails: M-Pesa and Airtel Money.
//
// MOMO_MODE=sandbox (default) simulates the provider: the "STK push" is
// approved after a short delay so the demo works anywhere, with no keys.
//
// MOMO_MODE=live with Safaricom Daraja credentials sends a real STK push
// (Lipa Na M-Pesa Online) for M-Pesa deposits. Safaricom then calls
// POST /api/momo/mpesa/callback with the result.
// Payouts (B2C) and Airtel Money stay simulated until partner keys are added;
// the functions below are where those calls plug in.

const MODE = (process.env.MOMO_MODE || 'sandbox').toLowerCase();
const DARAJA_BASE = process.env.MPESA_ENV === 'production'
  ? 'https://api.safaricom.co.ke'
  : 'https://sandbox.safaricom.co.ke';

const PROVIDERS = {
  mpesa: { id: 'mpesa', name: 'M-Pesa', color: '#00A651' },
  airtel: { id: 'airtel', name: 'Airtel Money', color: '#E40000' },
  mtn: { id: 'mtn', name: 'MTN MoMo', color: '#FFCB05' }
};

function darajaReady() {
  return MODE === 'live' && ['MPESA_CONSUMER_KEY', 'MPESA_CONSUMER_SECRET', 'MPESA_SHORTCODE', 'MPESA_PASSKEY', 'PUBLIC_URL']
    .every(k => process.env[k]);
}

async function darajaToken() {
  const auth = Buffer.from(`${process.env.MPESA_CONSUMER_KEY}:${process.env.MPESA_CONSUMER_SECRET}`).toString('base64');
  const r = await fetch(`${DARAJA_BASE}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${auth}` }
  });
  if (!r.ok) throw new Error('Daraja auth failed: ' + r.status);
  return (await r.json()).access_token;
}

async function darajaStkPush({ phone, amountKes, reference }) {
  const token = await darajaToken();
  const ts = new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 14);
  const shortcode = process.env.MPESA_SHORTCODE;
  const password = Buffer.from(shortcode + process.env.MPESA_PASSKEY + ts).toString('base64');
  const r = await fetch(`${DARAJA_BASE}/mpesa/stkpush/v1/processrequest`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      BusinessShortCode: shortcode,
      Password: password,
      Timestamp: ts,
      TransactionType: 'CustomerPayBillOnline',
      Amount: Math.max(1, Math.round(amountKes)),
      PartyA: phone,
      PartyB: shortcode,
      PhoneNumber: phone,
      CallBackURL: `${process.env.PUBLIC_URL.replace(/\/$/, '')}/api/momo/mpesa/callback`,
      AccountReference: reference.slice(0, 12),
      TransactionDesc: 'Tuma top up'
    })
  });
  const body = await r.json();
  if (!r.ok || body.ResponseCode !== '0') throw new Error(body.errorMessage || body.ResponseDescription || 'STK push failed');
  return body.CheckoutRequestID;
}

// Simulated provider. Approves after a short delay, like a user entering their PIN.
function simulate(settle, ref) {
  setTimeout(() => settle(ref, true, { receipt: 'SIM' + Math.random().toString(36).slice(2, 10).toUpperCase() }), 2500);
}

/**
 * Start a deposit (cash in). Returns a provider reference.
 * settle(ref, ok, meta) must be called once the provider confirms.
 */
async function startDeposit({ provider, phone, amountLocal, currency, reference }, settle) {
  if (provider === 'mpesa' && currency === 'KES' && darajaReady()) {
    return { ref: await darajaStkPush({ phone, amountKes: amountLocal, reference }), live: true };
  }
  const ref = `${provider}-dep-${reference}`;
  simulate(settle, ref);
  return { ref, live: false };
}

/** Start a payout (cash out) to a mobile money number. */
async function startPayout({ provider, reference }, settle) {
  // Plug M-Pesa B2C / Airtel Money disbursement calls in here.
  const ref = `${provider}-pay-${reference}`;
  simulate(settle, ref);
  return { ref, live: false };
}

module.exports = { PROVIDERS, MODE, darajaReady, startDeposit, startPayout };
