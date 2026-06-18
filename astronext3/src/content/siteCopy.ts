/** Site-wide marketing & UI copy for AstroNext.ai */

/** Default site heading — browser title, logo alt, OG */
export const SITE_HEADING = "India's Most Trusted Platform of Astrology";

/** Home page SEO */
export const HOME_PAGE_TITLE = `Astronext.ai | ${SITE_HEADING}`;

export const HOME_PAGE_DESCRIPTION =
  'Generate your AI Kundli Patra online with personalized birth chart analysis, marriage compatibility insights, and trusted Vedic guidance powered by AstroNext.';

export const HOME_PAGE_KEYWORDS = [
  'kundli patra',
  'birth chart analysis',
  'kundali report',
  'marriage compatibility',
  'vedic kundli online',
  'personalized kundali',
  'spiritual guidance',
  'ai kundli',
  'astrology online',
] as const;

/** Hero bottom bar — centered tagline under hero */
export const HERO_TICKER_TEXT =
  'Birth chart analysis, Kundli Patra, and Vedic guidance — trusted across India';

/** Home hero */
export const HOME_HERO_TITLE = 'Jab Life Samajh Na Aaye, Astrology Consultation Try Karo';

/** Home hero — line breaks tuned for mobile and desktop */
export const HOME_HERO_TITLE_LINES = [
  'Jab Life Samajh',
  'Na Aaye,',
  'Astrology Consultation',
  'Try Karo',
] as const;

export const HOME_HERO_SUBTITLE =
  'When life feels confusing, get personalized kundali insights, birth chart analysis, and spiritual guidance made just for you.';

export const HOME_HERO_CTA = 'Generate Kundli Patra';

export const HOME_HERO_WHATSAPP_CTA = 'Chat for Astrology Guidance';

/** Home — Section 2 (devotion / app visual) */
export const HOME_SECTION2_TITLE = 'Life Ka Plot Samajh Nahi Aa Raha? Stars Have Spoilers';

export const HOME_SECTION2_SUBTITLE =
  'Your stars already know the answers — use AI Astrology to instantly check your kundli.';

export const HOME_SECTION2_BODY =
  'Enter your birth details on AstroNext and receive a clear Kundli Patra with planetary positions, dasha timing, and practical guidance — no guesswork.';

/** Home — Section 4 (Kundli / Life Map) */
export const HOME_KUNDLI_TITLE = 'Life Map Kundli';

export const HOME_KUNDLI_LEAD =
  'Your birth details become a Vedic kundli for smarter life moves. Receive a personalized Kundli Patra with accurate birth chart analysis, spiritual guidance, and deep insights based on your exact time and place of birth.';

export const HOME_KUNDLI_FEATURES = [
  'Personalized kundali report and birth chart analysis',
  'Dasha periods and life-path clarity',
  'Spiritual guidance tailored to your chart',
  'Marriage compatibility and relationship themes',
] as const;

export const HOME_KUNDLI_CTA = 'Generate Kundli Patra';

/** Astrologers listing hero */
export const ASTROLOGERS_HERO_DESC =
  'Discover guidance from some of the most trusted and highly experienced astrologers — live sessions tailored to your chart, goals, and spiritual path.';

/** Login / Sign Up page copy */
export const AUTH_HERO_TITLE = 'Step into your guided Vedic journey with AstroNext';

export const AUTH_HERO_SUBTITLE =
  'Sign in with your mobile number to save Kundli reports, track Divine Store orders, and book home pujas — quick and simple.';

export const AUTH_CARD_HINT =
  'Enter your mobile number. We will send a one-time code on WhatsApp to verify you.';

export const AUTH_OTP_HINT = (mobile: string) =>
  `Enter the 4-digit code sent to +91 ${mobile} on WhatsApp.`;

/** Jagannath Store page copy */
export const JG_STORE_HERO_TITLE = 'Sacred blessings from Jagannath Dham, Puri';

export const JG_STORE_HERO_SUBTITLE =
  'Discover mahaprasad, Neem-wood murtis, sandal paste, and temple-blessed articles lovingly sourced from the holy abode of Lord Jagannath.';

export const JG_STORE_TICKER_TEXT =
  'Every item is curated with devotion and shipped with care from Puri — bring the grace of Jagannath into your home.';

export const JG_STORE_GRID_TITLE = 'The Divine Store';

export const JG_STORE_SECTION_TITLE = 'Blessed offerings from Puri';

export const JG_STORE_SECTION_DESC =
  'Explore mahaprasad, sacred idols, sandal paste, and temple-blessed keepsakes from Jagannath Dham — each piece chosen for authenticity and devotion.';

export const TICKER_MESSAGES = [
  'Generate your AI-powered Kundli Patra in minutes',
  'Book authentic home puja ceremonies with experienced pandits',
  'Shop blessed Rudraksha, yantras & spiritual remedies',
  "India's Most Trusted Platform of Astrology",
] as const;

export const TESTIMONIALS = [
  {
    initial: 'R',
    name: 'Rahul Sharma, Mumbai',
    text: 'The Kundli Patra report was detailed and easy to follow. Dasha timing finally made sense for my career move.',
    textHi: 'कुंडली रिपोर्ट बहुत साफ थी। करियर के लिए दशा समय समझ आ गया — बहुत भरोसेमंद अनुभव रहा।',
    avatar: '/testimonials/rahul.jpg',
    rating: 5,
    date: 'on 14 Mar, 2025',
  },
  {
    initial: 'P',
    name: 'Priya Mehta, Delhi',
    text: 'Our Griha Pravesh puja was conducted with care. Pandits were punctual and explained every step clearly.',
    textHi: 'गृह प्रवेश पूजा बहुत अच्छे से हुई। पंडित जी समय पर आए और हर रीति समझाई — पूरा परिवार खुश रहा।',
    avatar: '/testimonials/priya.jpg',
    rating: 5,
    date: 'on 2 Feb, 2025',
  },
  {
    initial: 'A',
    name: 'Arjun Nair, Bengaluru',
    text: 'Birth chart analysis matched what elders told us, but with modern clarity. I use AstroNext for family kundlis now.',
    textHi: 'जन्म कुंडली विश्लेषण पारंपरिक बातों से मेल खाता था, लेकिन आधुनिक भाषा में। अब परिवार की कुंडली यहीं बनाते हैं।',
    avatar: '/testimonials/arjun.jpg',
    rating: 5,
    date: 'on 18 Jan, 2025',
  },
  {
    initial: 'M',
    name: 'Meera Kapoor, Pune',
    text: 'The remedial suggestions after my chart reading were practical — gemstone and mantra guidance felt rooted in tradition, not generic advice.',
    textHi: 'कुंडली पढ़ने के बाद उपाय सुझाव बहुत व्यावहारिक थे — रत्न और मंत्र मार्गदर्शन पारंपरिक लगा, सामान्य सलाह नहीं।',
    avatar: '/testimonials/meera.jpg',
    rating: 5,
    date: 'on 6 Dec, 2024',
  },
  {
    initial: 'V',
    name: 'Vikram Singh, Jaipur',
    text: 'Booked an online consultation on short notice. The astrologer was patient, accurate on marriage timing, and follow-up notes were very helpful.',
    textHi: 'छोटे नोटिस पर ऑनलाइन परामर्श लिया। ज्योतिषी धैर्यवान थे, विवाह समय सटीक बताया और फॉलो-अप नोट्स बहुत उपयोगी रहे।',
    avatar: '/testimonials/vikram.jpg',
    rating: 5,
    date: 'on 22 Nov, 2024',
  },
  {
    initial: 'K',
    name: 'Kavita Reddy, Hyderabad',
    text: 'The marriage compatibility report was thorough and honest. It helped our families discuss concerns calmly before finalising the match.',
    textHi: 'विवाह अनुकूलता रिपोर्ट गहन और ईमानदार थी। इससे हमारे परिवारों को मिलान अंतिम करने से पहले शांतिपूर्वक चर्चा करने में मदद मिली।',
    avatar: '/testimonials/kavita.jpg',
    rating: 5,
    date: 'on 9 Oct, 2024',
  },
] as const;

export const WHY_ASTRONEXT_FEATURES = [
  'AI-assisted Kundli Patra with authentic Vedic calculations',
  '24/7 spiritual guidance via WhatsApp with Pandit Jee',
  'Verified pandits for home puja, havan & life-event rituals',
  'Curated divine products—Rudraksha, yantras & energized remedies',
] as const;

export const FAQ_ITEMS = [
  {
    q: 'What is a Kundli Patra and how can it help me?',
    a: 'A Kundli Patra is your Vedic birth chart with planetary positions, dasha periods, and life themes — helping you understand relationships, career, health, and timing for important decisions.',
  },
  {
    q: 'How can I get my Personalized Kundali online?',
    a: 'You can instantly generate your personalized kundali by entering your birth details. AstroNext creates a detailed kundali report with accurate astrology insights and predictions.',
  },
  {
    q: 'What does a Birth Chart Analysis include?',
    a: 'A detailed birth chart analysis includes planetary positions, personality traits, strengths, challenges, relationship patterns, and future guidance based on classical Vedic principles.',
  },
  {
    q: 'Can I book a home Puja on AstroNext?',
    a: 'Yes. Choose a ritual, share your gotra and family details, and our team coordinates licensed pandits for live or home ceremonies with clear inclusions before you confirm.',
  },
  {
    q: 'How does Kundli matching work for marriage compatibility?',
    a: 'Kundli matching uses guna milan and planetary analysis to understand emotional connection, life alignment, and long-term harmony between two individuals.',
  },
  {
    q: 'Why choose AstroNext for astrology online?',
    a: 'AstroNext combines AI technology with authentic Vedic rules to deliver accurate Kundli Patra reports, birth chart analysis, blessed products, and puja booking in one trusted place.',
  },
] as const;

export const FOOTER_ABOUT =
  'AstroNext.ai empowers seekers with Vedic astrology, AI-generated Kundli Patra, home puja services, and blessed spiritual products—all in one trusted place.';

export const FOOTER_CONTACT_INTRO =
  'Reach us for Kundli reports, Divine Store orders, or partnership enquiries.';

export const FOOTER_CONTACT_INTRO_2 =
  'Our team typically responds within one business day on weekdays.';

export const SUPPORT_EMAIL = 'support@astronext.ai';

/** Founding astrologer registration — callback form (join page floating CTA) */
export const ASTROLOGER_CALLBACK_FORM_URL = 'https://forms.gle/AAWRWjJaUsMTTMSbA';

export const FACEBOOK_URL = 'https://www.facebook.com/share/1ahJd4RaQo/?mibextid=wwXIfr';
export const INSTAGRAM_URL = 'https://www.instagram.com/astronext.ai?igsh=aW0zY3NydjQ1MG5w';

/** WhatsApp — support chat (hero CTA, footer, floating widget, QR section) */
export const WHATSAPP_NUMBER = '7325802343';
export const WHATSAPP_DEFAULT_MESSAGE = 'Namaskar';
export const WHATSAPP_CHAT_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_DEFAULT_MESSAGE)}`;

export const WHATSAPP_QR_URL = WHATSAPP_CHAT_URL;
export const WHATSAPP_QR_IMAGE = '/whatsapp/whatsapp-qr.png';

/** Round purple brand mark — favicon + brand assets */
export const BRAND_PROFILE_IMAGE = '/brand/astronext-profile.png';

/** Square crop optimized for WhatsApp header avatar (36px UI) */
export const BRAND_WHATSAPP_AVATAR = '/brand/whatsapp-avatar.png';

export const WHATSAPP_PANDIT_NAME = 'Pandit DurgaShankar Ji';
export const WHATSAPP_PANDIT_STATUS = 'online';
export const WHATSAPP_INTRO_MESSAGE = 'Aap Apna Bhavishya Janna Chahte Hai?';

/** Devotion-section WhatsApp mockup — Hindi astrology chat (reference) */
export const WHATSAPP_MOCKUP = {
  contactName: 'Astronext',
  messages: [
    {
      id: 'user-question',
      direction: 'out' as const,
      text: 'मेरे जीवन में आगे क्या होने वाला है? 2025 में मेरे लिए क्या भविष्यवाणियाँ हैं?',
      time: '1:40 PM',
      read: true,
    },
    {
      id: 'astro-intro',
      direction: 'in' as const,
      text: 'प्रियंका, आपकी सूर्य राशि वृश्चिक है और चंद्र राशि मेष है, इसलिए वर्ष 2025 में, आपकी रिपोर्ट से निर्धारित आपकी व्यक्तिगत कुंडली के आधार पर, कई ज्योतिषीय कारक हैं जिनका आप अनुभव कर सकते हैं:',
      time: '1:41 PM',
    },
    {
      id: 'astro-career',
      direction: 'in' as const,
      text: '1. करियर और कार्य: ग्रहों की स्थिति आपके करियर में विकास और अवसरों की अवधि का संकेत देती है। आपको नए प्रोजेक्ट से सम्मानित किया जाएगा जो आपके कौशल और ज्ञान के साथ अच्छी तरह से मेल खाता है जो आपके पेशेवर स्तर को महत्वपूर्ण रूप से आगे बढ़ाएगा।',
      time: '1:41 PM',
    },
  ],
} as const;
