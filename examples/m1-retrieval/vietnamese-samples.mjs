// Vietnamese test data, each with its English meaning. Used by fixtures.mjs and checks.mjs only.

// "Booking rooms and getting around. Article 1. Room booking form: send the hotel booking form to the Administration
// office at least 5 days before the trip. Article 2. Company car: to use a company car, sign up before 4 p.m. the day before."
export const BOOKING = {
  id: 'hotel-booking',
  title: 'Quy định đặt phòng và đi lại',
  content: `# Đặt phòng và đi lại
## Điều 1. Đơn đặt phòng
Gửi đơn đặt phòng khách sạn cho phòng Hành chính trước chuyến đi ít nhất 5 ngày.

## Điều 2. Xe công ty
Muốn dùng xe công ty thì đăng ký trước 16 giờ ngày hôm trước.
`,
  question: 'don dat phong gui cho ai',   // "who do I send the booking form to", typed without accents
  anchor: 'phòng Hành chính',             // "Administration office"
};

// "booking form", with and without accents: both must find the same passages.
export const SAME_QUESTION = { accents: 'Đơn đặt phòng', plain: 'don dat phong' };

// Meaningful words that look like stop words once the accents are gone.
export const WORDS = [
  { text: 'Quy định về vé máy bay', words: ['quy', 'dinh', 've', 'may', 'bay'] },   // "rules about plane tickets": "about" goes, "ticket" stays
  { text: 'may bay', words: ['may', 'bay'] },                                       // "plane", typed without accents
  { text: 'Bộ đồ và cửa kho', words: ['bo', 'do', 'cua', 'kho'] },                  // "the outfit and the warehouse door": only "and" goes
];

// "Part I, Chapter II, Section 2. Holidays, ARTICLE 3 Sick leave: three days. Article 3 of this policy applies to everyone."
// The last line starts like a heading and is a sentence.
export const HEADINGS = {
  text: 'Phần I\nChương II\nMục 2. Nghỉ lễ\nĐIỀU 3 Nghỉ ốm\nBa ngày.\nĐiều 3 của quy định này áp dụng cho mọi người.',
  passage: 'Doc > Phần I > Chương II > Mục 2. Nghỉ lễ > ĐIỀU 3 Nghỉ ốm\nBa ngày.\nĐiều 3 của quy định này áp dụng cho mọi người.',
};

// The currency, and three words that begin with the same letters: "to agree", a province, "colleague".
export const CURRENCY = 'đồng';
export const LIKE_CURRENCY = ['đồng ý', 'Đồng Nai', 'đồng nghiệp'];

// "Decision 12 on hotel rates"; the questions ask about decision 13, which does not exist.
export const DECISION = {
  text: 'Quy định QĐ-12 về mức chi khách sạn.',
  otherCode: ['quy định QĐ-13 mức chi khách sạn', 'quy dinh qd 13 muc chi khach san'],
};

// Word groups for the toy embedding: car; room, hotel; to book, form.
export const TOY_GROUPS = ['xe oto car', 'phong hotel khach san', 'dat book booking don'];
