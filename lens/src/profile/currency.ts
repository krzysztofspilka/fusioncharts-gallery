/** ISO 4217 currency codes. A validated code can label a currency; a symbol cannot. */

/** Active ISO 4217 codes, used only where Intl.supportedValuesOf is unavailable. */
const FALLBACK_CODES =
  'AED AFN ALL AMD ANG AOA ARS AUD AWG AZN BAM BBD BDT BGN BHD BIF BMD BND BOB BRL BSD BTN BWP BYN BZD ' +
  'CAD CDF CHF CLP CNY COP CRC CUP CVE CZK DJF DKK DOP DZD EGP ERN ETB EUR FJD FKP GBP GEL GHS GIP GMD ' +
  'GNF GTQ GYD HKD HNL HTG HUF IDR ILS INR IQD IRR ISK JMD JOD JPY KES KGS KHR KMF KPW KRW KWD KYD KZT ' +
  'LAK LBP LKR LRD LSL LYD MAD MDL MGA MKD MMK MNT MOP MRU MUR MVR MWK MXN MYR MZN NAD NGN NIO NOK NPR ' +
  'NZD OMR PAB PEN PGK PHP PKR PLN PYG QAR RON RSD RUB RWF SAR SBD SCR SDG SEK SGD SHP SLE SOS SRD SSP ' +
  'STN SVC SYP SZL THB TJS TMT TND TOP TRY TTD TWD TZS UAH UGX USD UYU UZS VES VND VUV WST XAF XCD XOF ' +
  'XPF YER ZAR ZMW ZWL';

const RE_CODE_SHAPE = /^[A-Z]{3}$/;

let codes: ReadonlySet<string> | null = null;

function loadCodes(): ReadonlySet<string> {
  try {
    if (typeof Intl !== 'undefined' && typeof Intl.supportedValuesOf === 'function') {
      const supported = Intl.supportedValuesOf('currency');
      if (supported.length > 0) return new Set(supported);
    }
  } catch {
    // Fall through to the built-in list.
  }
  return new Set(FALLBACK_CODES.split(' '));
}

/** True for an upper-case ISO 4217 code such as "USD". "usd", "$" and "US$" are not codes. */
export function isCurrencyCode(value: unknown): value is string {
  if (typeof value !== 'string' || !RE_CODE_SHAPE.test(value)) return false;
  if (codes === null) codes = loadCodes();
  return codes.has(value);
}
