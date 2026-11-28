// Demo accounts so judges can try Tuma in one click.
// Disable with DEMO_SEED=false.
const crypto = require('crypto');

function hashPin(pin) {
  const salt = crypto.randomBytes(16).toString('hex');
  return `${salt}:${crypto.scryptSync(String(pin), salt, 32).toString('hex')}`;
}

const DEMO = [
  { name: 'Amina Wanjiru', phone: '254712345678', country: 'KE', currency: 'KES', tag: 'amina', balance: 125000000 },
  { name: 'Daniel Okello', phone: '256772345678', country: 'UG', currency: 'UGX', tag: 'daniel', balance: 40000000 },
  { name: 'Sarah Mensah', phone: '447700900123', country: 'GB', currency: 'GBP', tag: 'sarah', balance: 250000000 }
];

function seedIfEmpty(store) {
  if (process.env.DEMO_SEED === 'false') return;
  const db = store.db;
  if (db.users.length) return;
  const t = new Date().toISOString();
  for (const d of DEMO) {
    const user = {
      id: 'usr_' + crypto.randomBytes(6).toString('hex'),
      ...d,
      address: '0x' + crypto.randomBytes(20).toString('hex'),
      pinHash: hashPin('1234'),
      createdAt: t
    };
    db.users.push(user);
    db.txs.push({ id: 'tx_' + crypto.randomBytes(6).toString('hex'), userId: user.id, type: 'deposit',
      amount: d.balance, status: 'completed', note: 'Welcome balance (demo)', createdAt: t });
  }
  store.save();
  store.flush();
  console.log('[seed] demo wallets created: amina, daniel, sarah (PIN 1234)');
}

module.exports = { seedIfEmpty };

if (require.main === module) {
  const store = require('./db');
  store.load();
  seedIfEmpty(store);
}
