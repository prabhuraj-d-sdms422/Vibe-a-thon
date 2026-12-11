import { errorMessage, RequestError } from "@/lib/api";
import type { Locale } from "@/lib/i18n";

/**
 * Hindi wording for the API's error codes. English keeps the server's own message,
 * which is more specific (it names the time or table involved).
 */
const HINDI: Record<string, string> = {
  network: "Floorbook से जुड़ नहीं पा रहे। इंटरनेट जाँचें और दोबारा कोशिश करें।",
  validation: "कुछ जानकारी सही नहीं है। जाँचकर दोबारा भेजें।",
  malformed: "कुछ जानकारी सही नहीं है। जाँचकर दोबारा भेजें।",
  slot_taken: "यह समय अभी-अभी बुक हो गया। कोई दूसरा समय चुनें।",
  table_taken: "यह टेबल अभी-अभी बुक हो गई। दूसरी टेबल चुनें या हमें चुनने दें।",
  table_unsuitable: "यह टेबल आपके मेहमानों की संख्या के हिसाब से ठीक नहीं है। दूसरी टेबल चुनें।",
  duplicate: "इस समय पर आपकी बुकिंग पहले से है।",
  too_many_bookings: "इस फ़ोन नंबर पर उस दिन पहले से 2 बुकिंग हैं। और बुकिंग के लिए हमें फ़ोन करें।",
  rate_limited: "बहुत सारी कोशिशें हो गईं। एक मिनट बाद दोबारा कोशिश करें।",
  invalid_transition: "यह बुकिंग पहले ही बदल चुकी है।",
  too_early: "नो-शो बुकिंग के समय के 15 मिनट बाद ही दर्ज कर सकते हैं।",
  table_busy: "यह टेबल अभी खाली नहीं है। दूसरी टेबल चुनें।",
  too_small: "यह टेबल इस पार्टी के लिए छोटी है।",
  upcoming_booking: "इस टेबल पर जल्द ही दूसरी बुकिंग है।",
  already_left: "यह पार्टी पहले ही जा चुकी है।",
  not_needing_reset: "यह टेबल पहले से तैयार है।",
  waitlist_full: "वेटलिस्ट अभी भरी है। कुछ पार्टियों के बैठने के बाद कोशिश करें।",
  already_waiting: "यह फ़ोन नंबर पहले से वेटलिस्ट में है।",
  not_found: "यह जानकारी अब मौजूद नहीं है। पेज दोबारा खोलें।",
  ai_not_configured: "सहायक अभी बंद है।",
  ai_unavailable: "सहायक अभी जवाब नहीं दे पा रहा। थोड़ी देर बाद कोशिश करें।",
};

const HINDI_FALLBACK = "कुछ गड़बड़ हो गई। दोबारा कोशिश करें।";

/** A request failure as a sentence for the person, in their language. */
export function localizedError(error: unknown, locale: Locale): string {
  if (locale === "en") return errorMessage(error);
  const code = error instanceof RequestError ? error.code : "network";
  return HINDI[code] ?? HINDI_FALLBACK;
}
