import type { Messages } from "@/lib/i18n";

type Common = {
  hostStand: string;
  manager: string;
  guestPage: string;
  language: string;
  staffNav: string;
};

export const commonMessages: Messages<Common> = {
  en: {
    hostStand: "Host stand",
    manager: "Manager",
    guestPage: "Guest booking page",
    language: "Language",
    staffNav: "Staff screens",
  },
  hi: {
    hostStand: "होस्ट स्टैंड",
    manager: "मैनेजर",
    guestPage: "मेहमानों का बुकिंग पेज",
    language: "भाषा",
    staffNav: "स्टाफ़ स्क्रीन",
  },
};
