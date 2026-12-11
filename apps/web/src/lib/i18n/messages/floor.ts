import type { Messages } from "@/lib/i18n";
import type { TableState } from "@/shared/contract";

type Floor = {
  seatsFilled: (seated: number, total: number) => string;
  offline: string;
  guestPage: string;
  newBooking: string;
  seatWalkIn: string;
  view: string;
  floor: string;
  timeline: string;
  legend: string;
  bookingTag: string;
  swipeHint: string;
  rail: string;
  today: string;
  waitlist: string;
  loadingFloor: string;
  loadError: string;
  retry: string;
  state: Record<TableState, string>;
  seatedToast: (name: string, table: string) => string;
  theWalkIn: string;
  readyToReset: (table: string) => string;
  tableFree: (table: string) => string;
  cancelledToast: (name: string, time: string) => string;
  noShowToast: (name: string, table: string) => string;
  addedToWaitlist: (name: string) => string;
  addedDetail: (quote: string, position: number) => string;
  removedFromWaitlist: (name: string) => string;
  noBookings: string;
  noMoreBookings: string;
  seat: string;
  moreFor: (name: string) => string;
  markNoShow: string;
  cancelBooking: string;
  late: (duration: string) => string;
  statusSeated: string;
  statusFinished: string;
  statusCancelled: string;
  statusNoShow: string;
  position: (n: number) => string;
  quoteNone: string;
  quoteNow: string;
  quoteAbout: (duration: string) => string;
  waitingFor: (duration: string) => string;
  name: string;
  phone: string;
  partySize: string;
  walkInPartySize: string;
  addToWaitlist: string;
  checkDetails: string;
  nobodyWaiting: string;
  removeFromWaitlist: (name: string) => string;
  seatWalkInTitle: (size: number) => string;
  seatPartyTitle: (name: string, size: number) => string;
  back: string;
  finding: string;
  bestTable: (table: string) => string;
  noTableFits: (size: number) => string;
  addThemToWaitlist: string;
  noneForWholeMeal: string;
  orTapAnother: string;
  seatAnywayAt: (table: string) => string;
  seatThemAt: (table: string) => string;
  seatNameAt: (name: string, table: string) => string;
  tableAria: (table: string) => string;
  seats: (n: number) => string;
  closeTable: string;
  seatedFor: (name: string, size: number, elapsed: string, expected: string) => string;
  over: (duration: string) => string;
  needsResetText: string;
  nextBooking: (time: string, name: string, size: number) => string;
  partyLeft: string;
  markReset: string;
  seatWalkInHere: string;
  floorPlan: string;
  windows: string;
  kitchen: string;
  entrance: string;
  exit: string;
  reception: string;
  washrooms: string;
  minLeft: (n: number) => string;
  minOver: (n: number) => string;
  shortLeft: (n: number) => string;
  shortOver: (n: number) => string;
  resetShort: string;
  describeTable: (table: string, seats: number, state: string) => string;
  describeParty: (name: string, size: number, elapsed: number, expected: number) => string;
  describeNext: (time: string, name: string, size: number) => string;
  available: string;
  notAvailable: string;
  ourPick: string;
  timelineAria: (booked: number) => string;
  seatBar: (label: string) => string;
  resetBar: string;
};

export const floorMessages: Messages<Floor> = {
  en: {
    seatsFilled: (seated, total) => `${seated} of ${total} seats filled`,
    offline: "Offline: showing the floor from the last update.",
    guestPage: "Guest booking page",
    newBooking: "New booking",
    seatWalkIn: "Seat a walk-in",
    view: "View",
    floor: "Floor",
    timeline: "Timeline",
    legend: "Legend",
    bookingTag: "Booking tag",
    swipeHint: "Swipe the floor sideways for the booths.",
    rail: "Bookings and waitlist",
    today: "Today",
    waitlist: "Waitlist",
    loadingFloor: "Loading the floor",
    loadError: "The floor didn't load",
    retry: "Try again",
    state: {
      free: "Free",
      reserved_soon: "Reserved soon",
      seated: "Seated",
      running_long: "Running long",
      needs_reset: "Needs reset",
    },
    seatedToast: (name, table) => `Seated ${name} at ${table}`,
    theWalkIn: "the walk-in",
    readyToReset: (table) => `${table} is ready to reset`,
    tableFree: (table) => `${table} is free`,
    cancelledToast: (name, time) => `Cancelled ${name} at ${time}`,
    noShowToast: (name, table) => `${name} marked as no-show; ${table} is released`,
    addedToWaitlist: (name) => `${name} added to the waitlist`,
    addedDetail: (quote, position) => `${quote}. Position ${position} in line.`,
    removedFromWaitlist: (name) => `${name} removed from the waitlist`,
    noBookings: "No bookings today. Walk-ins can go straight to a free table.",
    noMoreBookings: "No more bookings today. Walk-ins can go straight to a free table.",
    seat: "Seat",
    moreFor: (name) => `More for ${name}`,
    markNoShow: "Mark as no-show",
    cancelBooking: "Cancel booking",
    late: (duration) => `${duration} late`,
    statusSeated: "Seated",
    statusFinished: "Finished",
    statusCancelled: "Cancelled",
    statusNoShow: "No-show",
    position: (n) => {
      const suffix =
        n % 10 === 1 && n % 100 !== 11 ? "st" : n % 10 === 2 && n % 100 !== 12 ? "nd" : n % 10 === 3 && n % 100 !== 13 ? "rd" : "th";
      return `${n}${suffix}`;
    },
    quoteNone: "No table before close",
    quoteNow: "Table free now",
    quoteAbout: (duration) => `About ${duration}`,
    waitingFor: (duration) => `waiting ${duration}`,
    name: "Name",
    phone: "Phone",
    partySize: "Party size",
    walkInPartySize: "Walk-in party size",
    addToWaitlist: "Add to waitlist",
    checkDetails: "Check the details.",
    nobodyWaiting: "Nobody is waiting. Add walk-in parties here to quote them a wait.",
    removeFromWaitlist: (name) => `Remove ${name} from the waitlist`,
    seatWalkInTitle: (size) => `Seat a walk-in party of ${size}`,
    seatPartyTitle: (name, size) => `Seat ${name}, ${size}`,
    back: "Back",
    finding: "Finding the best table…",
    bestTable: (table) => `Best table: ${table}`,
    noTableFits: (size) => `No table fits a party of ${size} right now.`,
    addThemToWaitlist: "Add them to the waitlist",
    noneForWholeMeal: "No table is free for their whole meal. Pick one below; each shows what it would clash with.",
    orTapAnother: "Or tap another table on the floor",
    seatAnywayAt: (table) => `Seat anyway at ${table}`,
    seatThemAt: (table) => `Seat them at ${table}`,
    seatNameAt: (name, table) => `Seat ${name} at ${table}`,
    tableAria: (table) => `Table ${table}`,
    seats: (n) => `${n} seats`,
    closeTable: "Close table details",
    seatedFor: (name, size, elapsed, expected) => `${name}, ${size}. Seated ${elapsed} of an expected ${expected}`,
    over: (duration) => `${duration} over`,
    needsResetText: "The last party has left. Reset the table to seat the next one.",
    nextBooking: (time, name, size) => `Next booking ${time}: ${name}, ${size}`,
    partyLeft: "Party left",
    markReset: "Mark as reset",
    seatWalkInHere: "Seat a walk-in here",
    floorPlan: "Dining room floor plan",
    windows: "Windows",
    kitchen: "Kitchen",
    entrance: "Entry",
    exit: "Exit",
    reception: "Reception",
    washrooms: "Washrooms",
    minLeft: (n) => `${n} min left`,
    minOver: (n) => `${n} min over`,
    shortLeft: (n) => `${n} left`,
    shortOver: (n) => `${n} over`,
    resetShort: "reset",
    describeTable: (table, seats, state) => `Table ${table}, ${seats} seats, ${state}`,
    describeParty: (name, size, elapsed, expected) => `${name}, party of ${size}, ${elapsed} of ${expected} minutes`,
    describeNext: (time, name, size) => `next booking ${time} ${name}, ${size}`,
    available: "available",
    notAvailable: "not available",
    ourPick: "our pick",
    timelineAria: (booked) => `Timeline of today by table from now to closing: ${booked} bookings still to arrive`,
    seatBar: (label) => `Seat ${label}`,
    resetBar: "Reset",
  },
  hi: {
    seatsFilled: (seated, total) => `${total} में से ${seated} सीटें भरी हैं`,
    offline: "ऑफ़लाइन: पिछली अपडेट वाला फ़्लोर दिख रहा है।",
    guestPage: "मेहमानों का बुकिंग पेज",
    newBooking: "नई बुकिंग",
    seatWalkIn: "वॉक-इन बिठाएँ",
    view: "व्यू",
    floor: "फ़्लोर",
    timeline: "टाइमलाइन",
    legend: "रंगों का मतलब",
    bookingTag: "बुकिंग टैग",
    swipeHint: "बूथ देखने के लिए फ़्लोर को साइड में स्वाइप करें।",
    rail: "बुकिंग और वेटलिस्ट",
    today: "आज",
    waitlist: "वेटलिस्ट",
    loadingFloor: "फ़्लोर लोड हो रहा है",
    loadError: "फ़्लोर लोड नहीं हुआ",
    retry: "दोबारा कोशिश करें",
    state: {
      free: "खाली",
      reserved_soon: "जल्द बुकिंग",
      seated: "बैठे हैं",
      running_long: "देर हो रही है",
      needs_reset: "रीसेट करना है",
    },
    seatedToast: (name, table) => `${name} को ${table} पर बिठाया`,
    theWalkIn: "वॉक-इन",
    readyToReset: (table) => `${table} रीसेट के लिए तैयार है`,
    tableFree: (table) => `${table} खाली है`,
    cancelledToast: (name, time) => `${name} की ${time} वाली बुकिंग कैंसल की`,
    noShowToast: (name, table) => `${name} नो-शो दर्ज; ${table} खाली हो गई`,
    addedToWaitlist: (name) => `${name} वेटलिस्ट में जुड़ गए`,
    addedDetail: (quote, position) => `${quote}। लाइन में नंबर ${position}।`,
    removedFromWaitlist: (name) => `${name} को वेटलिस्ट से हटाया`,
    noBookings: "आज कोई बुकिंग नहीं है। वॉक-इन सीधे खाली टेबल पर बैठ सकते हैं।",
    noMoreBookings: "आज और बुकिंग नहीं हैं। वॉक-इन सीधे खाली टेबल पर बैठ सकते हैं।",
    seat: "बिठाएँ",
    moreFor: (name) => `${name} के लिए और विकल्प`,
    markNoShow: "नो-शो दर्ज करें",
    cancelBooking: "बुकिंग कैंसल करें",
    late: (duration) => `${duration} लेट`,
    statusSeated: "बैठ गए",
    statusFinished: "खाना हो गया",
    statusCancelled: "कैंसल",
    statusNoShow: "नो-शो",
    position: (n) => `नं. ${n}`,
    quoteNone: "बंद होने तक टेबल नहीं",
    quoteNow: "टेबल अभी खाली है",
    quoteAbout: (duration) => `लगभग ${duration}`,
    waitingFor: (duration) => `${duration} से इंतज़ार`,
    name: "नाम",
    phone: "फ़ोन",
    partySize: "कितने लोग",
    walkInPartySize: "वॉक-इन में कितने लोग",
    addToWaitlist: "वेटलिस्ट में जोड़ें",
    checkDetails: "नाम और फ़ोन नंबर जाँचें।",
    nobodyWaiting: "कोई इंतज़ार नहीं कर रहा। वॉक-इन पार्टियों को यहाँ जोड़कर इंतज़ार का समय बताएँ।",
    removeFromWaitlist: (name) => `${name} को वेटलिस्ट से हटाएँ`,
    seatWalkInTitle: (size) => `${size} लोगों की वॉक-इन पार्टी बिठाएँ`,
    seatPartyTitle: (name, size) => `${name}, ${size} को बिठाएँ`,
    back: "वापस",
    finding: "सबसे अच्छी टेबल ढूँढ रहे हैं…",
    bestTable: (table) => `सबसे अच्छी टेबल: ${table}`,
    noTableFits: (size) => `अभी ${size} लोगों के लिए कोई टेबल नहीं है।`,
    addThemToWaitlist: "इन्हें वेटलिस्ट में जोड़ें",
    noneForWholeMeal: "पूरे खाने के समय के लिए कोई टेबल खाली नहीं है। नीचे से एक चुनें; हर टेबल पर दिखेगा कि किस बुकिंग से टकराएगी।",
    orTapAnother: "या फ़्लोर पर कोई दूसरी टेबल चुनें",
    seatAnywayAt: (table) => `फिर भी ${table} पर बिठाएँ`,
    seatThemAt: (table) => `इन्हें ${table} पर बिठाएँ`,
    seatNameAt: (name, table) => `${name} को ${table} पर बिठाएँ`,
    tableAria: (table) => `टेबल ${table}`,
    seats: (n) => `${n} सीटें`,
    closeTable: "टेबल की जानकारी बंद करें",
    seatedFor: (name, size, elapsed, expected) => `${name}, ${size}। ${expected} में से ${elapsed} से बैठे हैं`,
    over: (duration) => `${duration} ज़्यादा`,
    needsResetText: "पिछली पार्टी जा चुकी है। अगली पार्टी के लिए टेबल रीसेट करें।",
    nextBooking: (time, name, size) => `अगली बुकिंग ${time}: ${name}, ${size}`,
    partyLeft: "पार्टी चली गई",
    markReset: "रीसेट हो गई",
    seatWalkInHere: "यहाँ वॉक-इन बिठाएँ",
    floorPlan: "डाइनिंग हॉल का फ़्लोर प्लान",
    windows: "खिड़कियाँ",
    kitchen: "रसोई",
    entrance: "प्रवेश",
    exit: "निकास",
    reception: "रिसेप्शन",
    washrooms: "वॉशरूम",
    minLeft: (n) => `${n} मिनट बाकी`,
    minOver: (n) => `${n} मिनट ऊपर`,
    shortLeft: (n) => `${n} बाकी`,
    shortOver: (n) => `${n} ऊपर`,
    resetShort: "रीसेट",
    describeTable: (table, seats, state) => `टेबल ${table}, ${seats} सीटें, ${state}`,
    describeParty: (name, size, elapsed, expected) => `${name}, ${size} लोग, ${expected} में से ${elapsed} मिनट`,
    describeNext: (time, name, size) => `अगली बुकिंग ${time} ${name}, ${size}`,
    available: "उपलब्ध",
    notAvailable: "उपलब्ध नहीं",
    ourPick: "हमारी पसंद",
    timelineAria: (booked) => `आज की टाइमलाइन, टेबल के हिसाब से, अभी से बंद होने तक: ${booked} बुकिंग अभी आनी हैं`,
    seatBar: (label) => `${label} को बिठाएँ`,
    resetBar: "रीसेट",
  },
};
