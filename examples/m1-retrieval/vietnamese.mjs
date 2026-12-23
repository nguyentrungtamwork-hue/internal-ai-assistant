// The second language of this sample. Everything the code needs to know about Vietnamese is in this file, so you can see
// what one more language takes. Vietnamese shows the hard parts: many words differ only by their accents, people often
// type without accents, and one letter (U+0111, "d with stroke") is not an accented "d" for Unicode (see text.mjs).
// Your users write in another language? Fill in the same fields for it.
export const VIETNAMESE = {
  // Words that carry no meaning: "of", "what", "when", "the", "and", "about", "with"... Kept with their accents on
  // purpose: without accents, "about" and "ticket" are spelled the same, and a word that matters would be dropped.
  stopWords: 'ai bao bị các cho có của cùng được gì khi không là làm mấy mới một nào nhiều những ở thế thì tôi trong từ và về với',
  // minutes, hours, days, weeks, months, years, times, copies
  units: ['phút', 'giờ', 'ngày', 'tuần', 'tháng', 'năm', 'lần', 'bản'],
  headings: { part: 'phần', chapter: 'chương', section: 'mục', article: 'điều' },
  codePrefixes: ['QĐ'],   // a decision number, as in "Decision 12"
};
