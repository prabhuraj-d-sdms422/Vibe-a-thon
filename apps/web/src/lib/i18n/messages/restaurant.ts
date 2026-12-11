import type { Messages } from "@/lib/i18n";

export type PhotoId = "dining" | "thali" | "prawns" | "bar";
export type SpecialId = "bombil" | "prawns" | "jackfruit";
export type MenuSectionId = "small" | "fire" | "sweet";
export type MenuItemId =
  | "koliwada"
  | "paneer"
  | "crabToast"
  | "cornBhel"
  | "gheeRoast"
  | "kulcha"
  | "pomfret"
  | "garlicNaan"
  | "pannaCotta"
  | "solKadhi"
  | "kokumSoda"
  | "tiramisu";

type RestaurantMessages = {
  galleryTitle: string;
  photoCaption: Record<PhotoId, string>;
  photoAlt: Record<PhotoId, string>;
  photoCredit: string;
  specialsTitle: string;
  specialsNote: string;
  specials: Record<SpecialId, { name: string; note: string }>;
  menuTitle: string;
  menuNote: string;
  sections: Record<MenuSectionId, string>;
  items: Record<MenuItemId, string>;
  veg: string;
  nonVeg: string;
};

export const restaurantMessages: Messages<RestaurantMessages> = {
  en: {
    galleryTitle: "A look inside",
    photoCaption: {
      dining: "The dining room, set for lunch",
      thali: "The lunch thali",
      prawns: "Prawns off the grill, with lime",
      bar: "The bar after dark",
    },
    photoAlt: {
      dining: "A dining room with dark wood panels, round tables, black chairs and booth seats",
      thali: "A steel thali with curries in its sections and a stack of flatbreads, seen from above",
      prawns: "A plate of cooked prawns with lime slices and basil",
      bar: "Bottles lined up on wooden shelves behind the bar",
    },
    photoCredit: "Photos from Unsplash",
    specialsTitle: "Chef's specials",
    specialsNote: "This week, from the morning catch at Khar Danda.",
    specials: {
      bombil: {
        name: "Rava-fried bombil",
        note: "Bombay duck in a semolina crust, kokum chutney",
      },
      prawns: {
        name: "Tandoori prawns",
        note: "Tiger prawns, ajwain and hung curd, charred in the wood oven",
      },
      jackfruit: {
        name: "Smoked jackfruit sukka",
        note: "Raw jackfruit, Mangalorean spices, neer dosa on the side",
      },
    },
    menuTitle: "Menu",
    menuNote: "Prices include GST. Tell us about allergies when you book.",
    sections: {
      small: "Small plates",
      fire: "From the wood fire",
      sweet: "Desserts and drinks",
    },
    items: {
      koliwada: "Prawn koliwada",
      paneer: "Kokum paneer tikka",
      crabToast: "Crab butter-garlic toast",
      cornBhel: "Masala corn bhel",
      gheeRoast: "Chicken ghee roast, Kerala parotta",
      kulcha: "Cheese chilli kulcha",
      pomfret: "Whole pomfret recheado",
      garlicNaan: "Garlic naan",
      pannaCotta: "Coconut panna cotta, jaggery caramel",
      solKadhi: "Sol kadhi",
      kokumSoda: "Kokum soda",
      tiramisu: "Filter coffee tiramisu",
    },
    veg: "Vegetarian",
    nonVeg: "Non-vegetarian",
  },
  hi: {
    galleryTitle: "अंदर की एक झलक",
    photoCaption: {
      dining: "डाइनिंग रूम, दोपहर के खाने के लिए तैयार",
      thali: "दोपहर की थाली",
      prawns: "ग्रिल से उतरे झींगे, नींबू के साथ",
      bar: "रात में बार",
    },
    photoAlt: {
      dining: "गहरे रंग की लकड़ी, गोल टेबलों, काली कुर्सियों और बूथ सीटों वाला डाइनिंग रूम",
      thali: "ऊपर से दिखती स्टील की थाली, खानों में करी और साथ में रोटियों का ढेर",
      prawns: "प्लेट में पके हुए झींगे, नींबू के टुकड़े और तुलसी",
      bar: "बार के पीछे लकड़ी की शेल्फ़ों पर कतार में रखी बोतलें",
    },
    photoCredit: "तस्वीरें: Unsplash",
    specialsTitle: "शेफ़ की ख़ास पेशकश",
    specialsNote: "इस हफ़्ते, खार डांडा की सुबह की पकड़ से।",
    specials: {
      bombil: {
        name: "रवा फ्राइड बोंबील",
        note: "सूजी की परत में बोंबील, कोकम चटनी",
      },
      prawns: {
        name: "तंदूरी झींगे",
        note: "टाइगर झींगे, अजवाइन और गाढ़ा दही, लकड़ी के ओवन में सिंके",
      },
      jackfruit: {
        name: "स्मोक्ड कटहल सुक्का",
        note: "कच्चा कटहल, मंगलोरी मसाले, साथ में नीर डोसा",
      },
    },
    menuTitle: "मेन्यू",
    menuNote: "क़ीमतों में GST शामिल है। बुकिंग के समय एलर्जी के बारे में बताएँ।",
    sections: {
      small: "छोटी प्लेटें",
      fire: "लकड़ी की आँच से",
      sweet: "मिठाई और पेय",
    },
    items: {
      koliwada: "झींगा कोलीवाड़ा",
      paneer: "कोकम पनीर टिक्का",
      crabToast: "केकड़ा बटर-गार्लिक टोस्ट",
      cornBhel: "मसाला कॉर्न भेल",
      gheeRoast: "चिकन घी रोस्ट, केरल पराठा",
      kulcha: "चीज़ चिली कुलचा",
      pomfret: "साबुत पापलेट रेशाद",
      garlicNaan: "गार्लिक नान",
      pannaCotta: "नारियल पन्ना कोटा, गुड़ कैरेमल",
      solKadhi: "सोल कढ़ी",
      kokumSoda: "कोकम सोडा",
      tiramisu: "फ़िल्टर कॉफ़ी तिरामिसु",
    },
    veg: "शाकाहारी",
    nonVeg: "मांसाहारी",
  },
};
