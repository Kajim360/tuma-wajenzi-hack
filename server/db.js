// Tiny JSON-file database. Good enough for a hackathon demo and it keeps the
// container free of native dependencies. Point DATA_DIR at a PrimeCloud
// persistent disk so data survives restarts and redeploys.
const fs = require('fs');
const path = require('path');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const FILE = path.join(DATA_DIR, 'tuma-db.json');

const empty = () => ({
  users: [],      // { id, name, phone, country, currency, tag, address, pinHash, balance (USD micro-units, 1 USD = 1,000,000), createdAt }
  sessions: [],   // { token, userId, createdAt }
  txs: [],        // ledger entries
  links: [],      // cash links
  requests: [],   // payment requests
  momo: []        // mobile money deposits/withdrawals
});

let state = empty();
let dirty = false;

function load() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(FILE)) {
    try {
      state = { ...empty(), ...JSON.parse(fs.readFileSync(FILE, 'utf8')) };
    } catch (e) {
      console.error('[db] could not parse database, starting fresh:', e.message);
      state = empty();
    }
  }
  return state;
}

function save() { dirty = true; }

function flush() {
  if (!dirty) return;
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(state));
  fs.renameSync(tmp, FILE); // atomic replace
  dirty = false;
}

setInterval(flush, 500).unref();

module.exports = { load, save, flush, get db() { return state; }, DATA_DIR };
