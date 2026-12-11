import type { Messages } from "@/lib/i18n";

export type PhotoId = "dining" | "oven" | "prawns" | "bar";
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
      dining: "The dining room, window tables at dusk",
      oven: "The wood-fired oven",
      prawns: "Tandoori prawns, off the fire",
      bar: "The bar counter after dark",
    },
    photoAlt: {
      dining: "Illustration of the dining room with tables set by three tall windows and brass pendant lamps",
      oven: "Illustration of the domed wood-fired oven with a fire burning inside",
      prawns: "Illustration of a white plate of tandoori prawns with a lemon wedge",
      bar: "Illustration of the bar counter at night with bottles on lit shelves",
    },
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
      dining: "डाइनिंग रूम, शाम को खिड़की वाली टेबलें",
      oven: "लकड़ी की आँच वाला ओवन",
      prawns: "तंदूरी झींगे, सीधे आँच से",
      bar: "रात में बार काउंटर",
    },
    photoAlt: {
      dining: "डाइनिंग रूम का चित्र, तीन ऊँची खिड़कियों के पास सजी टेबलें और पीतल के लैंप",
      oven: "गुंबद वाले लकड़ी के ओवन का चित्र, जिसके अंदर आग जल रही है",
      prawns: "सफ़ेद प्लेट में तंदूरी झींगों और नींबू के टुकड़े का चित्र",
      bar: "रात में बार काउंटर का चित्र, रोशन शेल्फ़ पर बोतलें",
    },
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
