// Text handling shared by indexing and search. Both sides must use the same functions.
import { CONFIG } from './config.mjs';
import { VIETNAMESE } from './vietnamese.mjs';

// Stored passage text. Hidden characters go: controls, every "format" character (zero-width, bidirectional,
// soft hyphen, invisible tags) and variation selectors. An opening angle bracket that could start a tag is
// replaced, so a document cannot close or fake the <passage> label. "> 5,000" and "a < 5" stay as they are.
export function sanitize(s) {
  return s.toWellFormed().normalize('NFC')
    .replace(/\r\n?|[\u2028\u2029]/g, '\n')
    .replace(/(?![\n\t])[\p{Cc}\p{Cf}\uFE00-\uFE0F\u{E0100}-\u{E01EF}]/gu, '')
    .replace(/[<＜﹤](?=\s*[\p{L}/!?])/gu, '‹');
}

// Mask labels are not words to search for.
const MASKS = /\[(?:email|phone|id)\]/g;

// Search form: lower case, no diacritics, letters and digits only; "FORM07", "FORM-07" and "form 07" become equal.
// The Vietnamese "d with stroke" (U+0111) is a letter of its own in Unicode, so removing diacritics leaves it untouched: map it by hand.
export function searchForm(s) {
  return s.replace(MASKS, ' ').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/\u0111/g, 'd')
    .replace(/(\p{L})(\p{N})/gu, '$1 $2')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

// Words that carry no meaning. Compared before diacritics are removed: in Vietnamese, "about" is one, and "ticket"
// is the same word with another accent.
const STOP = new Set(('a an and any are as at be by can do does for from get how i in is it me much must my of on or '
  + 'our should that the their there to up us we what when where which who will with you your '
  + VIETNAMESE.stopWords).split(' '));

// A declared prefix, with or without diacritics, any usual separator, then a number: "FORM-07", "form 07",
// "FORM.7". Anything written in another way is not seen as a code. Questions and passages use the same pattern, on the text
// as written: two table cells "FORM | 08" are not the code FORM-08.
const CODE = new RegExp(`(?<![\\p{L}\\p{N}])(?:${CONFIG.codePrefixes.flatMap(p => [p, searchForm(p)]).join('|')})[-\u2010-\u2015_./ ]?\\p{N}+(?![\\p{L}\\p{N}])`, 'giu');

// Some prefixes are ordinary words too. After such a word and a space, written another way than the project declared it,
// "form 07" is a code (it starts with a zero) and "form 3 days" is not (a unit follows); anything else, such as
// "form 12", is one only if `exists` finds a passage with it.
const UNIT = new RegExp(`^\\s*(?:minutes?|hours?|days?|weeks?|months?|years?|times?|copy|copies|${VIETNAMESE.units.join('|')})(?!\\p{L})`, 'iu');
const isWord = m => !/ 0/.test(m) && CONFIG.wordPrefixes.some(p => !m.startsWith(p) && searchForm(m.split(' ')[0]) === searchForm(p));

function splitCodes(s, exists = () => true) {
  const codes = new Set();
  const rest = s.normalize('NFC').replace(/[^\S\n]+/g, ' ').replace(CODE, (m, at, all) => {
    if (isWord(m) && (UNIT.test(all.slice(at + m.length)) || !exists(searchForm(m)))) return m;
    codes.add(searchForm(m));
    return ' ';
  });
  return { codes: [...codes], rest };
}
export const codesOf = s => splitCodes(s).codes;

// What to look for: `codes` are form or reference numbers (some passage the asker may read must contain one of them);
// `words` are all meaningful terms, codes included; `others` are the terms without the codes.
export function terms(question, exists) {
  const { codes, rest } = splitCodes(question.replace(MASKS, ' '), exists);
  const others = [...new Set(rest.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w => w && !STOP.has(w))
    .flatMap(w => searchForm(w).split(' ')).filter(Boolean))];
  return { codes, others, words: [...new Set([...codes, ...others])] };
}

// Identifier patterns are masked in everything that leaves the server: the question, document titles and
// document text (the document itself keeps them, the asker opens it on its own screen). Sample patterns only: emails,
// 10-digit phone numbers, 12-digit IDs. Landlines and old 9-digit IDs are not covered: write your own list.
// Dates and ordinary amounts of money come through. A number that looks exactly like an identifier is masked, even
// when it is a tax code or an amount: the word after it proves nothing (a currency word can also begin the name of a place).
const DATE = '(?<!\\d)\\d{1,2}[./-]\\d{1,2}[./-](?:19|20)\\d\\d(?!\\d)';
const SEP = '(?:\\) ?|[ .-])?';   // also "(090) 123 4567" and "(+84) 901 234 567"; "0-200 000 000" is a range, not a phone number
const PHONE = new RegExp(`(${DATE})|(?<!\\d)(?:(?:\\+|00)?84${SEP}|0(?:[ .]?|-(?=\\d{3}-)))[2-9](?:${SEP}\\d){8}(?!\\d)`, 'g');
export function mask(s) {
  return s.normalize('NFC')
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email]')
    .replace(PHONE, (m, date) => date ?? '[phone]')
    .replace(/(?<!\d)\d{12}(?!\d)/g, '[id]');
}
