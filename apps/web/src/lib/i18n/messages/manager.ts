import type { Messages } from "@/lib/i18n";
import type { BucketPhase } from "@/shared/contract-insights";

type Manager = {
  heading: string;
  offline: string;
  loading: string;
  loadError: string;
  retry: string;
  stats: string;
  coversToday: string;
  coversDetail: (booked: number, walkIns: number) => string;
  seatedNow: string;
  seatedDetail: (totalSeats: number, pct: number) => string;
  toArrive: string;
  toArriveDetail: (late: number, noShows: number, cancelled: number) => string;
  waiting: string;
  waitingDetail: (covers: number, longestMin: number | null) => string;
  nobodyWaiting: string;
  chartTitle: string;
  busiest: (time: string, seats: number, totalSeats: number) => string;
  emptyDay: string;
  legendSoFar: string;
  legendAhead: string;
  seats: (n: number) => string;
  now: string;
  bucket: (from: string, to: string, seats: number, totalSeats: number) => string;
  phase: Record<BucketPhase, string>;
  chartSummary: (open: string, close: string) => string;
  columnTime: string;
  columnSeats: string;
  columnPhase: string;
  tablesTitle: string;
  tablesHint: string;
  tableShare: (label: string, pct: number, minutes: number) => string;
  noTables: string;
};

export const managerMessages: Messages<Manager> = {
  en: {
    heading: "Today at a glance",
    offline: "Offline: showing the numbers from the last update.",
    loading: "Loading today's numbers",
    loadError: "Today's numbers didn't load",
    retry: "Try again",
    stats: "Today's numbers",
    coversToday: "Covers today",
    coversDetail: (booked, walkIns) => `${booked} booked, ${walkIns} walk-in`,
    seatedNow: "Seated now",
    seatedDetail: (totalSeats, pct) => `of ${totalSeats} seats, ${pct}% full`,
    toArrive: "Bookings still to arrive",
    toArriveDetail: (late, noShows, cancelled) => `${late} late now, ${noShows} no-show, ${cancelled} cancelled`,
    waiting: "Parties waiting",
    waitingDetail: (covers, longestMin) =>
      longestMin === null
        ? `${covers} guests, no table frees up tonight`
        : `${covers} guests, longest quote ${longestMin} min`,
    nobodyWaiting: "No one is waiting for a table.",
    chartTitle: "Seats in use through the day",
    busiest: (time, seats, totalSeats) => `Busiest at ${time}: ${seats} of ${totalSeats} seats`,
    emptyDay: "No guests booked or seated today yet.",
    legendSoFar: "Seated so far",
    legendAhead: "Booked ahead",
    seats: (n) => `${n} seats`,
    now: "Now",
    bucket: (from, to, seats, totalSeats) => `${from}–${to}: ${seats} of ${totalSeats} seats`,
    phase: { past: "seated", now: "now", ahead: "expected" },
    chartSummary: (open, close) => `Seats in use every half hour from ${open} to ${close}.`,
    columnTime: "Time",
    columnSeats: "Seats in use",
    columnPhase: "Status",
    tablesTitle: "Table use today",
    tablesHint: "Share of service hours booked or occupied",
    tableShare: (label, pct, minutes) => `${label}: ${pct}% of service, ${minutes} min`,
    noTables: "No tables are set up yet.",
  },
  hi: {
    heading: "आज एक नज़र में",
    offline: "ऑफ़लाइन: पिछले अपडेट के आँकड़े दिख रहे हैं।",
    loading: "आज के आँकड़े लोड हो रहे हैं",
    loadError: "आज के आँकड़े लोड नहीं हुए",
    retry: "फिर से कोशिश करें",
    stats: "आज के आँकड़े",
    coversToday: "आज के मेहमान",
    coversDetail: (booked, walkIns) => `${booked} बुकिंग से, ${walkIns} वॉक-इन`,
    seatedNow: "अभी बैठे हैं",
    seatedDetail: (totalSeats, pct) => `${totalSeats} सीटों में से, ${pct}% भरा`,
    toArrive: "आने वाली बुकिंग",
    toArriveDetail: (late, noShows, cancelled) => `${late} अभी देर से, ${noShows} नहीं आए, ${cancelled} रद्द`,
    waiting: "इंतज़ार में पार्टियाँ",
    waitingDetail: (covers, longestMin) =>
      longestMin === null
        ? `${covers} मेहमान, आज रात कोई टेबल ख़ाली नहीं होगी`
        : `${covers} मेहमान, सबसे लंबा अनुमान ${longestMin} मिनट`,
    nobodyWaiting: "टेबल के लिए कोई इंतज़ार नहीं कर रहा।",
    chartTitle: "दिन भर इस्तेमाल में सीटें",
    busiest: (time, seats, totalSeats) => `सबसे व्यस्त ${time} पर: ${totalSeats} में से ${seats} सीटें`,
    emptyDay: "आज अभी तक न कोई बुकिंग है, न कोई मेहमान बैठा है।",
    legendSoFar: "अब तक बैठे",
    legendAhead: "आगे की बुकिंग",
    seats: (n) => `${n} सीटें`,
    now: "अभी",
    bucket: (from, to, seats, totalSeats) => `${from}–${to}: ${totalSeats} में से ${seats} सीटें`,
    phase: { past: "बैठे", now: "अभी", ahead: "अनुमानित" },
    chartSummary: (open, close) => `${open} से ${close} तक हर आधे घंटे में इस्तेमाल में सीटें।`,
    columnTime: "समय",
    columnSeats: "इस्तेमाल में सीटें",
    columnPhase: "स्थिति",
    tablesTitle: "आज टेबलों का इस्तेमाल",
    tablesHint: "सेवा के घंटों में बुक या भरी रहने का हिस्सा",
    tableShare: (label, pct, minutes) => `${label}: सेवा का ${pct}%, ${minutes} मिनट`,
    noTables: "अभी कोई टेबल सेट नहीं है।",
  },
};
