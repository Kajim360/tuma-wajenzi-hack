// Every balance is held in USD units (a dollar stablecoin, like cUSD/USDC on
// MiniPay). Users see and type amounts in their local currency.
// Rates are demo values (units of currency per 1 USD). Override any of them
// with an env var such as FX_KES=129.5
const BASE = {
  USD: { rate: 1, symbol: '$', name: 'US Dollar', flag: '🇺🇸' },
  KES: { rate: 129, symbol: 'KSh', name: 'Kenyan Shilling', flag: '🇰🇪' },
  UGX: { rate: 3680, symbol: 'USh', name: 'Ugandan Shilling', flag: '🇺🇬' },
  TZS: { rate: 2650, symbol: 'TSh', name: 'Tanzanian Shilling', flag: '🇹🇿' },
  RWF: { rate: 1420, symbol: 'FRw', name: 'Rwandan Franc', flag: '🇷🇼' },
  NGN: { rate: 1550, symbol: '₦', name: 'Nigerian Naira', flag: '🇳🇬' },
  GHS: { rate: 15.2, symbol: 'GH₵', name: 'Ghanaian Cedi', flag: '🇬🇭' },
  ZAR: { rate: 18.1, symbol: 'R', name: 'South African Rand', flag: '🇿🇦' },
  EUR: { rate: 0.92, symbol: '€', name: 'Euro', flag: '🇪🇺' },
  GBP: { rate: 0.79, symbol: '£', name: 'British Pound', flag: '🇬🇧' }
};

// Internal integer unit: 1 USD = 1,000,000 units (micro-dollars), so local amounts round-trip cleanly.
const UNIT = 1000000;

const COUNTRIES = {
  KE: { name: 'Kenya', currency: 'KES', dial: '254', momo: ['mpesa', 'airtel'] },
  UG: { name: 'Uganda', currency: 'UGX', dial: '256', momo: ['airtel', 'mtn'] },
  TZ: { name: 'Tanzania', currency: 'TZS', dial: '255', momo: ['mpesa', 'airtel'] },
  RW: { name: 'Rwanda', currency: 'RWF', dial: '250', momo: ['airtel', 'mtn'] },
  NG: { name: 'Nigeria', currency: 'NGN', dial: '234', momo: ['airtel'] },
  GH: { name: 'Ghana', currency: 'GHS', dial: '233', momo: ['airtel', 'mtn'] },
  ZA: { name: 'South Africa', currency: 'ZAR', dial: '27', momo: [] },
  US: { name: 'United States', currency: 'USD', dial: '1', momo: [] },
  GB: { name: 'United Kingdom', currency: 'GBP', dial: '44', momo: [] },
  DE: { name: 'Germany', currency: 'EUR', dial: '49', momo: [] }
};

const CURRENCIES = {};
for (const [code, c] of Object.entries(BASE)) {
  const override = parseFloat(process.env['FX_' + code]);
  CURRENCIES[code] = { ...c, code, rate: Number.isFinite(override) && override > 0 ? override : c.rate };
}

// local amount (e.g. 500 KES) -> USD units
function toCents(amount, currency) {
  const c = CURRENCIES[currency];
  if (!c) throw new Error('Unsupported currency ' + currency);
  return Math.round((Number(amount) / c.rate) * UNIT);
}

// USD units -> local amount, rounded to 2dp
function fromCents(cents, currency) {
  const c = CURRENCIES[currency];
  return Math.round((cents / UNIT) * c.rate * 100) / 100;
}

module.exports = { CURRENCIES, COUNTRIES, UNIT, toCents, fromCents };
