import type { PriaNavItem } from './types';

export const PRIA_NAV: PriaNavItem[] = [
  {
    id: 'home',
    route: '/welcome/',
    tags: ['home', 'welcome'],
    title: { en: 'Home', hi: 'होम', pa: 'ਹੋਮ', fr: 'Accueil' },
    summary: {
      en: 'Home shows your primary group, shortcuts, and tools.',
      hi: 'होम आपका मुख्य समूह, शॉर्टकट और टूल दिखाता है।',
      pa: 'ਹੋਮ ਤੁਹਾਡਾ ਮੁੱਖ ਗਰੁੱਪ, ਸ਼ਾਰਟਕੱਟ ਅਤੇ ਟੂਲ ਵਿਖਾਉਂਦਾ ਹੈ।',
      fr: "L'accueil montre votre groupe principal, des raccourcis et des outils.",
    },
  },
  {
    id: 'groups',
    route: '/groups/',
    tags: ['groups', 'join', 'month'],
    title: { en: 'Groups', hi: 'समूह', pa: 'ਗਰੁੱਪ', fr: 'Groupes' },
    summary: {
      en: 'Pick Express Entry or non-Express Entry, then year and month, then join the chat.',
      hi: 'Express Entry या non-Express Entry चुनें, फिर वर्ष और महीना, फिर चैट जॉइन करें।',
      pa: 'Express Entry ਜਾਂ non-Express Entry ਚੁਣੋ, ਫਿਰ ਸਾਲ ਅਤੇ ਮਹੀਨਾ, ਫਿਰ ਚੈਟ ਜੁਆਇਨ ਕਰੋ।',
      fr: "Choisissez Entrée express ou hors Entrée express, puis l'année et le mois, puis rejoignez le clavardage.",
    },
  },
  {
    id: 'messages',
    route: '/messages/',
    tags: ['dm', 'direct', 'message', 'premium'],
    title: { en: 'Direct messages', hi: 'सीधे संदेश', pa: 'ਸਿੱਧੇ ਸੁਨੇਹੇ', fr: 'Messages directs' },
    summary: {
      en: 'Premium members can start a 1:1 chat. Free members can reply when a premium member writes first.',
      hi: 'प्रीमियम सदस्य 1:1 चैट शुरू कर सकते हैं। मुफ़्त सदस्य तब जवाब दे सकते हैं जब प्रीमियम सदस्य पहले लिखे।',
      pa: 'ਪ੍ਰੀਮੀਅਮ ਮੈਂਬਰ 1:1 ਚੈਟ ਸ਼ੁਰੂ ਕਰ ਸਕਦੇ ਹਨ। ਮੁਫ਼ਤ ਮੈਂਬਰ ਉਦੋਂ ਜਵਾਬ ਦੇ ਸਕਦੇ ਹਨ ਜਦੋਂ ਪ੍ਰੀਮੀਅਮ ਮੈਂਬਰ ਪਹਿਲਾਂ ਲਿਖੇ।',
      fr: "Les membres Premium peuvent commencer un clavardage 1:1. Les membres gratuits peuvent répondre si un membre Premium écrit en premier.",
    },
  },
  {
    id: 'premium',
    route: '/premium/',
    tags: ['premium', 'subscribe', 'paywall', 'restore'],
    title: { en: 'Canada Chat Premium', hi: 'कनाडा चैट प्रीमियम', pa: 'ਕੈਨੇਡਾ ਚੈਟ ਪ੍ਰੀਮੀਅਮ', fr: 'Canada Chat Premium' },
    summary: {
      en: 'Premium is $4.99 USD per month, auto-renewing. Restore purchases and manage the subscription from this screen.',
      hi: 'प्रीमियम $4.99 USD प्रति माह है और अपने आप नवीनीकृत होता है। इसी स्क्रीन से खरीदारी बहाल करें और सदस्यता प्रबंधित करें।',
      pa: 'ਪ੍ਰੀਮੀਅਮ $4.99 USD ਪ੍ਰਤੀ ਮਹੀਨਾ ਹੈ ਅਤੇ ਆਪਣੇ ਆਪ ਨਵਿਆਉਂਦਾ ਹੈ। ਇਸ ਸਕਰੀਨ ਤੋਂ ਖਰੀਦ ਬਹਾਲ ਕਰੋ ਅਤੇ ਗਾਹਕੀ ਸੰਭਾਲੋ।',
      fr: "Premium coûte 4,99 $ US par mois et se renouvelle automatiquement. Restaurez les achats et gérez l'abonnement ici.",
    },
  },
  {
    id: 'calculator',
    route: '/calculator/',
    tags: ['crs', 'calculator'],
    title: { en: 'CRS calculator', hi: 'CRS कैलकुलेटर', pa: 'CRS ਕੈਲਕੁਲੇਟਰ', fr: 'Calculateur CRS' },
    summary: {
      en: 'Estimate an Express Entry score. Verify the official grid on canada.ca.',
      hi: 'Express Entry स्कोर का अनुमान लगाएँ। आधिकारिक ग्रिड canada.ca पर जाँचें।',
      pa: 'Express Entry ਸਕੋਰ ਦਾ ਅਨੁਮਾਨ ਲਗਾਓ। ਅਧਿਕਾਰਤ ਗਰਿੱਡ canada.ca ਤੇ ਜਾਂਚੋ।',
      fr: "Estimez un score Entrée express. Vérifiez la grille officielle sur canada.ca.",
    },
  },
  {
    id: 'journey',
    route: '/journey/',
    tags: ['journey', 'aor', 'tracker'],
    title: { en: 'PR journey guide', hi: 'PR यात्रा गाइड', pa: 'PR ਯਾਤਰਾ ਗਾਈਡ', fr: 'Guide du parcours RP' },
    summary: {
      en: 'See common stages such as AOR, biometrics, medicals, and PPR, then mark your own dates in Profile.',
      hi: 'AOR, बायोमेट्रिक्स, मेडिकल और PPR जैसे चरण देखें, फिर प्रोफ़ाइल में अपनी तारीखें लिखें।',
      pa: 'AOR, ਬਾਇਓਮੈਟ੍ਰਿਕਸ, ਮੈਡੀਕਲ ਅਤੇ PPR ਵਰਗੇ ਪੜਾਅ ਵੇਖੋ, ਫਿਰ ਪ੍ਰੋਫਾਈਲ ਵਿੱਚ ਆਪਣੀਆਂ ਤਾਰੀਖਾਂ ਲਿਖੋ।',
      fr: "Voyez des étapes comme AOR, biométrie, médical et PPR, puis notez vos dates dans le profil.",
    },
  },
  {
    id: 'settings',
    route: '/settings/',
    tags: ['settings', 'language', 'theme', 'password'],
    title: { en: 'Settings', hi: 'सेटिंग्स', pa: 'ਸੈਟਿੰਗਾਂ', fr: 'Réglages' },
    summary: {
      en: 'Change language, appearance, avatar, password, notifications, and Premium.',
      hi: 'भाषा, रूप, अवतार, पासवर्ड, सूचनाएँ और प्रीमियम बदलें।',
      pa: 'ਭਾਸ਼ਾ, ਦਿੱਖ, ਅਵਤਾਰ, ਪਾਸਵਰਡ, ਸੂਚਨਾਵਾਂ ਅਤੇ ਪ੍ਰੀਮੀਅਮ ਬਦਲੋ।',
      fr: "Changez la langue, l'apparence, l'avatar, le mot de passe, les notifications et Premium.",
    },
  },
  {
    id: 'help',
    route: '/help/',
    tags: ['help', 'how to'],
    title: { en: 'Help', hi: 'सहायता', pa: 'ਮਦਦ', fr: 'Aide' },
    summary: {
      en: 'Read how to use groups, photos, DMs, Premium, gifts, and PRia.',
      hi: 'समूह, फ़ोटो, DM, प्रीमियम, उपहार और PRia का उपयोग पढ़ें।',
      pa: 'ਗਰੁੱਪ, ਫੋਟੋ, DM, ਪ੍ਰੀਮੀਅਮ, ਤੋਹਫ਼ੇ ਅਤੇ PRia ਦੀ ਵਰਤੋਂ ਪੜ੍ਹੋ।',
      fr: "Lisez comment utiliser les groupes, photos, messages, Premium, cadeaux et PRia.",
    },
  },
  {
    id: 'profile',
    route: '/profile/',
    tags: ['profile', 'avatar', 'stream'],
    title: { en: 'Profile', hi: 'प्रोफ़ाइल', pa: 'ਪ੍ਰੋਫਾਈਲ', fr: 'Profil' },
    summary: {
      en: 'Update your name, stream, month, and journey dates.',
      hi: 'अपना नाम, स्ट्रीम, महीना और यात्रा तिथियाँ अपडेट करें।',
      pa: 'ਆਪਣਾ ਨਾਮ, ਸਟ੍ਰੀਮ, ਮਹੀਨਾ ਅਤੇ ਯਾਤਰਾ ਤਾਰੀਖਾਂ ਅੱਪਡੇਟ ਕਰੋ।',
      fr: 'Mettez à jour votre nom, votre volet, votre mois et vos dates.',
    },
  },
  {
    id: 'updates',
    route: '/updates/',
    tags: ['updates', 'notifications'],
    title: { en: 'Updates', hi: 'अपडेट', pa: 'ਅੱਪਡੇਟ', fr: 'Mises à jour' },
    summary: {
      en: 'See group and message alerts after you turn notifications on in Settings.',
      hi: 'सेटिंग्स में सूचनाएँ चालू करने के बाद समूह और संदेश अलर्ट देखें।',
      pa: 'ਸੈਟਿੰਗਾਂ ਵਿੱਚ ਸੂਚਨਾਵਾਂ ਚਾਲੂ ਕਰਨ ਤੋਂ ਬਾਅਦ ਗਰੁੱਪ ਅਤੇ ਸੁਨੇਹਾ ਅਲਰਟ ਵੇਖੋ।',
      fr: "Voyez les alertes de groupe et de messages après avoir activé les notifications dans Réglages.",
    },
  },
];
