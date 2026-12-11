import type { Messages } from "@/lib/i18n";
import type { TableZone } from "@/shared/contract";

type BookMessages = {
  blurb: string;
  open: string;
  openHours: string;
  phone: string;
  address: string;
  addressValue: string;
  byline: string;
  title: string;
  guestsQuestion: string;
  guestsAria: (n: number) => string;
  bigParty: string;
  dayQuestion: string;
  timeQuestion: string;
  checking: (n: number) => string;
  tryAgain: string;
  noTables: (n: number, date: string) => string;
  lunch: string;
  afternoon: string;
  dinner: string;
  fullyBooked: (time: string) => string;
  seatQuestion: string;
  bestTable: string;
  bestTableHint: string;
  chooseOnMap: string;
  chooseOnMapHint: string;
  loadingMap: string;
  mapHelp: string;
  swipeHint: string;
  noFreeTables: string;
  zone: Record<TableZone, string>;
  seatsCount: (n: number) => string;
  ourPick: string;
  yourTable: (label: string, zone: string, seats: number) => string;
  detailsTitle: string;
  name: string;
  phoneField: string;
  notes: string;
  optional: string;
  notesPlaceholder: string;
  pickTimeFirst: string;
  pickTableFirst: string;
  nameInvalid: string;
  phoneInvalid: string;
  notesInvalid: string;
  checkDetails: string;
  bookButton: (party: number, time: string) => string;
  bookTableButton: (party: number, time: string, table: string) => string;
  pickTimeButton: string;
  booked: string;
  showCode: string;
  nameLabel: string;
  partyLabel: string;
  whenLabel: string;
  tableLabel: string;
  guests: (n: number) => string;
  dateAt: (date: string, time: string) => string;
  holdPolicy: string;
  bookAnother: string;
  stepOf: (n: number, total: number) => string;
  changeAria: (what: string) => string;
  moreDates: string;
  back: string;
  next: string;
  addNote: string;
  otherDay: string;
  bestTableShort: string;
  tableShort: (label: string) => string;
  downloadReceipt: string;
  receiptTitle: string;
  receiptFailed: string;
  confirmedLabel: string;
  dateLabel: string;
  timeLabel: string;
  receiptFooter: string;
};

export const bookMessages: Messages<BookMessages> = {
  en: {
    blurb:
      "Coastal small plates and wood-fired breads on Chapel Road, Bandra. Book online and we hold a table that fits your party.",
    open: "Open",
    openHours: "Every day, 11:00 to 23:00",
    phone: "Phone",
    address: "Address",
    addressValue: "14 Chapel Road, Bandra West, Mumbai",
    byline: "Reservations by Floorbook",
    title: "Book a table",
    guestsQuestion: "How many guests?",
    guestsAria: (n) => `${n} ${n === 1 ? "guest" : "guests"}`,
    bigParty: "For 9 or more guests, call us on",
    dayQuestion: "Which day?",
    timeQuestion: "What time?",
    checking: (n) => `Checking tables for ${n}…`,
    tryAgain: "Try again",
    noTables: (n, date) => `No tables for ${n} left on ${date}. Try another day, or a smaller party.`,
    lunch: "Lunch",
    afternoon: "Afternoon",
    dinner: "Dinner",
    fullyBooked: (time) => `${time}, fully booked`,
    seatQuestion: "Where would you like to sit?",
    bestTable: "Best table for you",
    bestTableHint: "We pick the table that fits your party",
    chooseOnMap: "Choose on the map",
    chooseOnMapHint: "See the room and pick your table",
    loadingMap: "Loading the room…",
    mapHelp: "Green tables are free at this time. Tap one to choose it.",
    swipeHint: "Swipe the room sideways to see every table.",
    noFreeTables: "No table is free for your party at this time. Pick another time.",
    zone: { window: "By the window", main: "Main room", booth: "Booth" },
    seatsCount: (n) => `${n} seats`,
    ourPick: "Our pick",
    yourTable: (label, zone, seats) => `Table ${label}, ${zone.toLowerCase()}, ${seats} seats`,
    detailsTitle: "Your details",
    name: "Name",
    phoneField: "Phone",
    notes: "Anything we should know?",
    optional: "Optional",
    notesPlaceholder: "Allergies, a high chair, a birthday",
    pickTimeFirst: "Pick a time first.",
    pickTableFirst: "Tap a free table on the map, or let us choose.",
    nameInvalid: "Use letters, spaces, apostrophes or hyphens in the name",
    phoneInvalid: "Enter a phone number with 7 to 15 digits",
    notesInvalid: "Keep notes under 280 characters",
    checkDetails: "Check the details and try again.",
    bookButton: (party, time) => `Book a table for ${party} at ${time}`,
    bookTableButton: (party, time, table) => `Book table ${table} for ${party} at ${time}`,
    pickTimeButton: "Pick a time to book",
    booked: "Your table is booked",
    showCode: "Show this code at the host stand.",
    nameLabel: "Name",
    partyLabel: "Party",
    whenLabel: "When",
    tableLabel: "Table",
    guests: (n) => `${n} ${n === 1 ? "guest" : "guests"}`,
    dateAt: (date, time) => `${date} at ${time}`,
    holdPolicy:
      "We hold tables for 15 minutes after the booking time. To change or cancel, call +91 22 4000 1234 with your code.",
    bookAnother: "Book another table",
    stepOf: (n, total) => `Step ${n} of ${total}`,
    changeAria: (what) => `Change: ${what}`,
    moreDates: "Show more dates",
    back: "Back",
    next: "Next",
    addNote: "Add a note (allergies, a birthday…)",
    otherDay: "Choose another day",
    bestTableShort: "Best table",
    tableShort: (label) => `Table ${label}`,
    downloadReceipt: "Download receipt",
    receiptTitle: "Booking receipt",
    receiptFailed: "Couldn't create the receipt. Take a screenshot of this page instead.",
    confirmedLabel: "Booking confirmed",
    dateLabel: "Date",
    timeLabel: "Time",
    receiptFooter: "Show this receipt at the reception.",
  },
  hi: {
    blurb:
      "बांद्रा के चैपल रोड पर समुद्री स्वाद वाले छोटे व्यंजन और तंदूरी ब्रेड। ऑनलाइन बुक करें, हम आपके मेहमानों के हिसाब से टेबल रखेंगे।",
    open: "खुला",
    openHours: "हर दिन, 11:00 से 23:00",
    phone: "फ़ोन",
    address: "पता",
    addressValue: "14 चैपल रोड, बांद्रा वेस्ट, मुंबई",
    byline: "Floorbook द्वारा बुकिंग",
    title: "टेबल बुक करें",
    guestsQuestion: "कितने मेहमान?",
    guestsAria: (n) => `${n} मेहमान`,
    bigParty: "9 या ज़्यादा मेहमानों के लिए हमें फ़ोन करें:",
    dayQuestion: "कौन सा दिन?",
    timeQuestion: "कितने बजे?",
    checking: (n) => `${n} लोगों के लिए टेबल देख रहे हैं…`,
    tryAgain: "दोबारा कोशिश करें",
    noTables: (n, date) => `${date} को ${n} लोगों के लिए कोई टेबल नहीं बची। दूसरा दिन या कम मेहमान चुनें।`,
    lunch: "दोपहर का खाना",
    afternoon: "दोपहर बाद",
    dinner: "रात का खाना",
    fullyBooked: (time) => `${time}, पूरी तरह बुक`,
    seatQuestion: "आप कहाँ बैठना चाहेंगे?",
    bestTable: "आपके लिए सबसे अच्छी टेबल",
    bestTableHint: "हम आपके मेहमानों के हिसाब से टेबल चुनेंगे",
    chooseOnMap: "नक्शे पर चुनें",
    chooseOnMapHint: "कमरा देखें और अपनी टेबल चुनें",
    loadingMap: "कमरा दिखा रहे हैं…",
    mapHelp: "हरी टेबल इस समय खाली हैं। चुनने के लिए किसी एक पर टैप करें।",
    swipeHint: "सारी टेबल देखने के लिए कमरे को बगल में खिसकाएँ।",
    noFreeTables: "इस समय आपके मेहमानों के लिए कोई टेबल खाली नहीं है। दूसरा समय चुनें।",
    zone: { window: "खिड़की के पास", main: "मुख्य हॉल", booth: "बूथ" },
    seatsCount: (n) => `${n} सीटें`,
    ourPick: "हमारी पसंद",
    yourTable: (label, zone, seats) => `टेबल ${label}, ${zone}, ${seats} सीटें`,
    detailsTitle: "आपकी जानकारी",
    name: "नाम",
    phoneField: "फ़ोन",
    notes: "कुछ और बताना चाहेंगे?",
    optional: "ज़रूरी नहीं",
    notesPlaceholder: "एलर्जी, बच्चों की कुर्सी, जन्मदिन",
    pickTimeFirst: "पहले समय चुनें।",
    pickTableFirst: "नक्शे पर कोई खाली टेबल चुनें, या हमें चुनने दें।",
    nameInvalid: "नाम में सिर्फ़ अक्षर, स्पेस, ' या - लिखें",
    phoneInvalid: "7 से 15 अंकों का फ़ोन नंबर लिखें",
    notesInvalid: "नोट 280 अक्षरों से कम रखें",
    checkDetails: "जानकारी जाँचकर दोबारा कोशिश करें।",
    bookButton: (party, time) => `${party} लोगों के लिए ${time} बजे टेबल बुक करें`,
    bookTableButton: (party, time, table) => `${party} लोगों के लिए ${time} बजे टेबल ${table} बुक करें`,
    pickTimeButton: "बुक करने के लिए समय चुनें",
    booked: "आपकी टेबल बुक हो गई",
    showCode: "होस्ट स्टैंड पर यह कोड दिखाएँ।",
    nameLabel: "नाम",
    partyLabel: "मेहमान",
    whenLabel: "कब",
    tableLabel: "टेबल",
    guests: (n) => `${n} मेहमान`,
    dateAt: (date, time) => `${date}, ${time} बजे`,
    holdPolicy:
      "बुकिंग के समय के बाद हम 15 मिनट तक टेबल रखते हैं। बदलने या रद्द करने के लिए अपने कोड के साथ +91 22 4000 1234 पर फ़ोन करें।",
    bookAnother: "एक और टेबल बुक करें",
    stepOf: (n, total) => `चरण ${n} / ${total}`,
    changeAria: (what) => `बदलें: ${what}`,
    moreDates: "और तारीखें दिखाएँ",
    back: "पीछे",
    next: "आगे",
    addNote: "नोट जोड़ें (एलर्जी, जन्मदिन…)",
    otherDay: "दूसरा दिन चुनें",
    bestTableShort: "सबसे अच्छी टेबल",
    tableShort: (label) => `टेबल ${label}`,
    downloadReceipt: "रसीद डाउनलोड करें",
    receiptTitle: "बुकिंग रसीद",
    receiptFailed: "रसीद नहीं बन पाई। इस पेज का स्क्रीनशॉट ले लें।",
    confirmedLabel: "बुकिंग पक्की",
    dateLabel: "तारीख",
    timeLabel: "समय",
    receiptFooter: "रिसेप्शन पर यह रसीद दिखाएँ।",
  },
};
