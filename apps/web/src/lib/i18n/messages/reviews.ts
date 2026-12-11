import type { Messages } from "@/lib/i18n";

type ReviewsMessages = {
  title: string;
  fromReviews: (n: number) => string;
  starsAria: (n: number) => string;
  averageAria: (average: string) => string;
  loading: string;
  empty: string;
  retry: string;
  writeTitle: string;
  ratingLabel: string;
  nameLabel: string;
  commentLabel: string;
  commentHint: (left: number) => string;
  submit: string;
  submitting: string;
  thanks: string;
  pickRating: string;
};

export const reviewsMessages: Messages<ReviewsMessages> = {
  en: {
    title: "What guests say",
    fromReviews: (n) => (n === 1 ? "from 1 review" : `from ${n} reviews`),
    starsAria: (n) => (n === 1 ? "1 star" : `${n} stars`),
    averageAria: (average) => `Average rating ${average} out of 5`,
    loading: "Loading reviews",
    empty: "No reviews yet. Be the first to tell others how your evening went.",
    retry: "Try again",
    writeTitle: "Write a review",
    ratingLabel: "Your rating",
    nameLabel: "Your name",
    commentLabel: "Your review (optional)",
    commentHint: (left) => `${left} characters left`,
    submit: "Post review",
    submitting: "Posting",
    thanks: "Thank you. Your review is now at the top of the list.",
    pickRating: "Choose a rating from 1 to 5 stars.",
  },
  hi: {
    title: "मेहमानों की राय",
    fromReviews: (n) => `${n} समीक्षाओं के आधार पर`,
    starsAria: (n) => `${n} स्टार`,
    averageAria: (average) => `औसत रेटिंग 5 में से ${average}`,
    loading: "समीक्षाएँ लोड हो रही हैं",
    empty: "अभी कोई समीक्षा नहीं है। सबसे पहले अपना अनुभव बताइए।",
    retry: "दोबारा कोशिश करें",
    writeTitle: "समीक्षा लिखें",
    ratingLabel: "आपकी रेटिंग",
    nameLabel: "आपका नाम",
    commentLabel: "आपकी समीक्षा (वैकल्पिक)",
    commentHint: (left) => `${left} अक्षर बाकी`,
    submit: "समीक्षा भेजें",
    submitting: "भेज रहे हैं",
    thanks: "धन्यवाद। आपकी समीक्षा सूची में सबसे ऊपर है।",
    pickRating: "1 से 5 स्टार में से रेटिंग चुनें।",
  },
};
