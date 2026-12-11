import type { Messages } from "@/lib/i18n";

export type AssistantErrorReason = "busy" | "unavailable" | "network";

type AssistantStrings = {
  open: string;
  title: string;
  introGuest: string;
  introManager: string;
  conversation: string;
  suggestionsLabel: string;
  guestSuggestions: [string, string, string];
  managerSuggestions: [string, string, string];
  you: string;
  thinking: string;
  inputLabel: string;
  placeholderGuest: string;
  placeholderManager: string;
  send: string;
  startOver: string;
  close: string;
  proposalLine: (party: number, day: string, time: string) => string;
  useTime: string;
  offTitle: string;
  offBody: string;
  errors: Record<AssistantErrorReason, string>;
  retry: string;
};

export const assistantMessages: Messages<AssistantStrings> = {
  en: {
    open: "Ask Floorbook",
    title: "Ask Floorbook",
    introGuest: "Ask about open tables. I check the live book, and you confirm on the form.",
    introManager: "Ask about tonight's floor, late bookings and waits. I can look, not change.",
    conversation: "Conversation with Floorbook",
    suggestionsLabel: "Try asking",
    guestSuggestions: ["Table for 2 tonight at 8", "Is Saturday free for 6?", "What's the earliest table for 4 tomorrow?"],
    managerSuggestions: ["How full are we right now?", "Who is late?", "When can a party of 6 sit?"],
    you: "You",
    thinking: "Thinking…",
    inputLabel: "Your question",
    placeholderGuest: "Ask about a table…",
    placeholderManager: "Ask about the floor…",
    send: "Send",
    startOver: "Start over",
    close: "Close",
    proposalLine: (party, day, time) => `Table for ${party}, ${day} at ${time}`,
    useTime: "Use this time",
    offTitle: "The assistant is off",
    offBody: "Add OPENROUTER_API_KEY to the .env file and restart the app to turn it on. Everything else works without it.",
    errors: {
      busy: "That's a lot of questions at once. Wait a few seconds, then try again.",
      unavailable: "The assistant can't answer right now. Try again in a moment.",
      network: "Can't reach Floorbook. Check the connection and try again.",
    },
    retry: "Try again",
  },
  hi: {
    open: "Floorbook से पूछें",
    title: "Floorbook से पूछें",
    introGuest: "खाली टेबल के बारे में पूछें। मैं लाइव बुकिंग देखकर बताऊँगा, और आप फ़ॉर्म पर पक्का करें।",
    introManager: "आज के फ़्लोर, देर से आने वाली बुकिंग और वेटलिस्ट के बारे में पूछें। मैं सिर्फ़ देख सकता हूँ, बदल नहीं सकता।",
    conversation: "Floorbook के साथ बातचीत",
    suggestionsLabel: "ऐसे पूछकर देखें",
    guestSuggestions: ["आज रात 8 बजे 2 लोगों के लिए टेबल", "क्या शनिवार को 6 लोगों के लिए जगह है?", "कल 4 लोगों के लिए सबसे जल्दी टेबल कब है?"],
    managerSuggestions: ["अभी कितना भरा हुआ है?", "कौन देर से है?", "6 लोगों की पार्टी कब बैठ सकती है?"],
    you: "आप",
    thinking: "सोच रहा हूँ…",
    inputLabel: "आपका सवाल",
    placeholderGuest: "टेबल के बारे में पूछें…",
    placeholderManager: "फ़्लोर के बारे में पूछें…",
    send: "भेजें",
    startOver: "फिर से शुरू करें",
    close: "बंद करें",
    proposalLine: (party, day, time) => `${party} लोगों के लिए टेबल, ${day} को ${time} बजे`,
    useTime: "यही समय चुनें",
    offTitle: "असिस्टेंट अभी बंद है",
    offBody: "इसे चालू करने के लिए .env फ़ाइल में OPENROUTER_API_KEY जोड़ें और ऐप दोबारा चलाएँ। बाकी सब इसके बिना भी चलता है।",
    errors: {
      busy: "एक साथ बहुत सारे सवाल आ गए। कुछ सेकंड रुककर फिर कोशिश करें।",
      unavailable: "असिस्टेंट अभी जवाब नहीं दे पा रहा। थोड़ी देर में फिर कोशिश करें।",
      network: "Floorbook तक नहीं पहुँच पा रहे। कनेक्शन देखकर फिर कोशिश करें।",
    },
    retry: "फिर कोशिश करें",
  },
};
