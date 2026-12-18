/**
 * What a field name can tell us. A name may suggest a display label, an identifier, a
 * likely-sensitive value or a time meaning. It never establishes additivity, period
 * completeness or sensitivity clearance.
 */

const RE_CAMEL = /([\p{Ll}\p{N}])(\p{Lu})/gu;
const RE_ACRONYM_RUN = /(\p{Lu}+)(\p{Lu}\p{Ll})/gu;
const RE_SEPARATORS = /[^\p{L}\p{N}]+/u;
const RE_HAS_LOWER = /\p{Ll}/u;
const RE_HAS_UPPER = /\p{Lu}/u;

/** "net_revenue" → ["net", "revenue"]; "openTickets" → ["open", "Tickets"]; "orderID" → ["order", "ID"]. */
export function nameTokens(name: string): string[] {
  return name
    .replace(RE_CAMEL, '$1 $2')
    .replace(RE_ACRONYM_RUN, '$1 $2')
    .split(RE_SEPARATORS)
    .filter((token) => token.length > 0);
}

const ACRONYMS = new Map<string, string>([
  ['id', 'ID'], ['uuid', 'UUID'], ['guid', 'GUID'], ['url', 'URL'], ['sku', 'SKU'],
]);

/** The field name in sentence case: "net_revenue" → "Net revenue", "openTickets" → "Open tickets". */
export function sentenceCase(name: string): string {
  const tokens = nameTokens(name);
  if (tokens.length === 0) return name;
  const mixedCase = RE_HAS_LOWER.test(name);
  const words = tokens.map((token) => {
    const lower = token.toLowerCase();
    const acronym = ACRONYMS.get(lower);
    if (acronym !== undefined) return acronym;
    const shouting = token.length > 1 && token === token.toUpperCase() && RE_HAS_UPPER.test(token);
    // Keep "MRR" and the "MRR" in "totalMRR"; "NET_REVENUE" is just a naming convention.
    if (shouting && (mixedCase || (tokens.length === 1 && token.length <= 4))) return token;
    return lower;
  });
  const first = words[0] as string;
  words[0] = first.charAt(0).toUpperCase() + first.slice(1);
  return words.join(' ');
}

export interface NameSignals {
  /** Why the name reads as an identifier whatever it holds, as a full sentence. null when it does not. */
  identifier: string | null;
  /**
   * The name reads as a code or reference number ("customer_no", "employee_code", "sku").
   * That makes a column of numbers an identifier and never a measure. A text column with
   * such a name is whatever its values make it: "country_code" holding "US" is a category.
   */
  numericIdentifier: boolean;
  /** The name says the field holds a currency ("currency", "ccy"). */
  currency: boolean;
  /** Why the name reads as personal or secret data, as a full sentence. null when it does not. */
  sensitive: string | null;
  /** A person's or account's name ("customer_name"): sensitive only when high-cardinality. */
  personalName: boolean;
  /** The name suggests a point in time ("created_at", "timestamp"). */
  timeLike: boolean;
}

const ID_LAST_TOKENS = new Set(['id', 'uuid', 'guid', 'identifier']);
/** Identifiers only after another word: "account_key". Alone they are ordinary names. */
const ID_SUFFIX_TOKENS = new Set(['key']);
/** Reference-number endings, after another word: "customer_no", "invoiceNum", "order_nr", "ticket_number". */
const NUMBER_SUFFIX_TOKENS = new Set(['no', 'num', 'nr', 'number']);
/** The same endings written into one word: "ticketnumber", "employeecode". */
const RE_JOINED_NUMBER = /^[a-z]{2,}(?:number|code)$/;
const CURRENCY_TOKENS = new Set(['currency', 'currencies', 'ccy', 'curr']);
const POSTAL_TOKENS = new Set(['zip', 'zipcode', 'postcode']);
const RE_JOINED_ID =
  /^(?:user|order|customer|product|account|session|item|client|employee|transaction|invoice|record|row|device|store|ticket|member|tenant|org|project)(?:id|uuid|guid)$/;
const RE_JOINED_UNIQUE = /^[a-z]*(?:uuid|guid)$/;

const SENSITIVE_TOKENS = new Set([
  'email', 'emails', 'phone', 'telephone', 'fax', 'ssn', 'password', 'passwd', 'pwd', 'secret', 'token',
  'dob', 'birthday', 'birthdate', 'iban', 'passport', 'address', 'surname', 'firstname', 'lastname', 'fullname',
]);
const RE_SENSITIVE_PHRASE =
  /(?:^| )(?:e mail|(?:first|last|full|middle|given|family) name|date of birth|social security|(?:credit|debit) card|card number|api key|(?:tax|national) id)(?: |$)/;
const RE_PERSONAL_NAME =
  /(?:^| )(?:(?:user|customer|client|contact|employee|person|patient|member|owner) name|username)(?: |$)/;

const TIME_TOKENS = new Set(['date', 'datetime', 'time', 'timestamp', 'ts', 'epoch', 'created', 'updated', 'modified']);

export function nameSignals(name: string): NameSignals {
  const tokens = nameTokens(name).map((token) => token.toLowerCase());
  const phrase = tokens.join(' ');
  const last = tokens[tokens.length - 1] ?? '';

  const sensitive = tokens.some((token) => SENSITIVE_TOKENS.has(token)) || RE_SENSITIVE_PHRASE.test(phrase)
    ? 'The field name suggests personal or secret data.'
    : null;

  let identifier: string | null = null;
  if (tokens.some((token) => POSTAL_TOKENS.has(token) || token.startsWith('postal'))) {
    identifier = 'The field name reads as a postal code, which is an identifier and not a quantity.';
  } else if (
    ID_LAST_TOKENS.has(last) || RE_JOINED_ID.test(last) || RE_JOINED_UNIQUE.test(last) ||
    (ID_SUFFIX_TOKENS.has(last) && tokens.length > 1)
  ) {
    identifier = 'The field name reads as an identifier.';
  }

  // "number_of_orders", "count" and "amount" end in something else and stay quantities.
  const numericIdentifier =
    (NUMBER_SUFFIX_TOKENS.has(last) && tokens.length > 1) ||
    last === 'code' || last === 'sku' || RE_JOINED_NUMBER.test(last);

  return {
    identifier,
    numericIdentifier,
    currency: tokens.some((token) => CURRENCY_TOKENS.has(token)),
    sensitive,
    personalName: RE_PERSONAL_NAME.test(phrase),
    timeLike: tokens.some((token) => TIME_TOKENS.has(token)) || (last === 'at' && tokens.length > 1),
  };
}
