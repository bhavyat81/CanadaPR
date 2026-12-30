export interface PriaFaqItem {
  id: string;
  topic: string;
  keywords: string[];
  question: Record<'en' | 'hi' | 'pa' | 'fr', string>;
  answer: Record<'en' | 'hi' | 'pa' | 'fr', string>;
  href?: string;
  officialUrl?: string;
}

const CA = {
  ee: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry.html',
  crs: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/check-score.html',
  status: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/application/check-status.html',
  bio: 'https://www.canada.ca/en/immigration-refugees-citizenship/campaigns/biometrics.html',
  medical: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/application/medical-police/medical-exams.html',
  home: 'https://www.canada.ca/en/immigration-refugees-citizenship.html',
  pnp: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/provincial-nominees.html',
};

export const PRIA_FAQ: PriaFaqItem[] = [
  {
    id: 'aor',
    topic: 'AOR',
    keywords: ['aor', 'acknowledgement', 'acknowledgment', 'receipt'],
    officialUrl: CA.status,
    question: {
      en: 'What is an AOR?',
      hi: 'AOR क्या है?',
      pa: 'AOR ਕੀ ਹੈ?',
      fr: 'Qu’est-ce qu’un AOR?',
    },
    answer: {
      en: 'AOR means Acknowledgement of Receipt. IRCC uses it to confirm that an application was received and accepted as complete enough to enter processing. Timing varies. Check your IRCC account and the official status page rather than relying on group timelines.',
      hi: 'AOR का मतलब Acknowledgement of Receipt है। IRCC इससे बताता है कि आवेदन प्राप्त हुआ और प्रोसेसिंग के लिए पूरा माना गया। समय अलग-अलग हो सकता है। ग्रुप की टाइमलाइन पर निर्भर न रहें, IRCC अकाउंट और आधिकारिक स्टेटस पेज देखें।',
      pa: 'AOR ਦਾ ਮਤਲਬ Acknowledgement of Receipt ਹੈ। IRCC ਇਸ ਨਾਲ ਦੱਸਦਾ ਹੈ ਕਿ ਅਰਜ਼ੀ ਮਿਲੀ ਅਤੇ ਪ੍ਰੋਸੈਸਿੰਗ ਲਈ ਪੂਰੀ ਮੰਨੀ ਗਈ। ਸਮਾਂ ਵੱਖ-ਵੱਖ ਹੋ ਸਕਦਾ ਹੈ। ਗਰੁੱਪ ਦੀ ਟਾਈਮਲਾਈਨ ਤੇ ਨਿਰਭਰ ਨਾ ਰਹੋ, IRCC ਖਾਤਾ ਅਤੇ ਅਧਿਕਾਰਤ ਸਟੇਟਸ ਪੇਜ ਵੇਖੋ।',
      fr: 'AOR signifie accusé de réception. IRCC l’utilise pour confirmer qu’une demande a été reçue et jugée assez complète pour entrer en traitement. Les délais varient. Consultez votre compte IRCC et la page officielle plutôt que les délais du groupe.',
    },
  },
  {
    id: 'biometrics',
    topic: 'Biometrics',
    keywords: ['biometrics', 'bil', 'fingerprint', 'fingerprints'],
    officialUrl: CA.bio,
    question: {
      en: 'What are biometrics?',
      hi: 'बायोमेट्रिक्स क्या हैं?',
      pa: 'ਬਾਇਓਮੈਟ੍ਰਿਕਸ ਕੀ ਹਨ?',
      fr: 'Que sont les données biométriques?',
    },
    answer: {
      en: 'IRCC may send a Biometric Instruction Letter asking you to give fingerprints and a photo. Follow the deadline in that letter. Official biometrics information is on canada.ca.',
      hi: 'IRCC बायोमेट्रिक निर्देश पत्र भेज सकता है जिसमें फिंगरप्रिंट और फोटो देने को कहा जाता है। पत्र की समय सीमा का पालन करें। आधिकारिक जानकारी canada.ca पर है।',
      pa: 'IRCC ਬਾਇਓਮੈਟ੍ਰਿਕ ਹਦਾਇਤ ਪੱਤਰ ਭੇਜ ਸਕਦਾ ਹੈ ਜਿਸ ਵਿੱਚ ਉਂਗਲਾਂ ਦੇ ਨਿਸ਼ਾਨ ਅਤੇ ਫੋਟੋ ਦੇਣ ਲਈ ਕਿਹਾ ਜਾਂਦਾ ਹੈ। ਪੱਤਰ ਦੀ ਆਖਰੀ ਤਾਰੀਖ ਮੰਨੋ। ਅਧਿਕਾਰਤ ਜਾਣਕਾਰੀ canada.ca ਤੇ ਹੈ।',
      fr: 'IRCC peut envoyer une lettre d’instruction biométrique pour les empreintes et une photo. Respectez la date limite de cette lettre. L’information officielle est sur canada.ca.',
    },
  },
  {
    id: 'medicals',
    topic: 'Medicals',
    keywords: ['medical', 'medicals', 'ime', 'panel physician', 'emedical'],
    officialUrl: CA.medical,
    question: {
      en: 'What is the immigration medical exam?',
      hi: 'इमिग्रेशन मेडिकल परीक्षा क्या है?',
      pa: 'ਇਮੀਗ੍ਰੇਸ਼ਨ ਮੈਡੀਕਲ ਪ੍ਰੀਖਿਆ ਕੀ ਹੈ?',
      fr: 'Qu’est-ce que l’examen médical d’immigration?',
    },
    answer: {
      en: 'An immigration medical exam is done by an IRCC panel physician. Results are often submitted through eMedical. Complete the exam only when IRCC instructs you, and use the official medical exam page for current rules.',
      hi: 'इमिग्रेशन मेडिकल परीक्षा IRCC पैनल चिकित्सक करता है। परिणाम अक्सर eMedical से जमा होते हैं। परीक्षा तभी करें जब IRCC कहे, और मौजूदा नियम आधिकारिक पेज पर देखें।',
      pa: 'ਇਮੀਗ੍ਰੇਸ਼ਨ ਮੈਡੀਕਲ ਪ੍ਰੀਖਿਆ IRCC ਪੈਨਲ ਡਾਕਟਰ ਕਰਦਾ ਹੈ। ਨਤੀਜੇ ਅਕਸਰ eMedical ਰਾਹੀਂ ਜਮ੍ਹਾਂ ਹੁੰਦੇ ਹਨ। ਪ੍ਰੀਖਿਆ ਤਦ ਹੀ ਕਰੋ ਜਦੋਂ IRCC ਕਹੇ, ਅਤੇ ਮੌਜੂਦਾ ਨਿਯਮ ਅਧਿਕਾਰਤ ਪੇਜ ਤੇ ਵੇਖੋ।',
      fr: 'L’examen médical d’immigration est fait par un médecin désigné d’IRCC. Les résultats passent souvent par eMedical. Faites l’examen seulement lorsqu’IRCC le demande, et consultez la page officielle.',
    },
  },
  {
    id: 'ppr',
    topic: 'PPR',
    keywords: ['ppr', 'passport request', 'portal', 'copr', 'ecopr'],
    officialUrl: CA.status,
    question: {
      en: 'What is PPR?',
      hi: 'PPR क्या है?',
      pa: 'PPR ਕੀ ਹੈ?',
      fr: 'Qu’est-ce que le PPR?',
    },
    answer: {
      en: 'PPR usually means Passport Request: IRCC asks for a passport to place a visa. Inland applicants may instead get a portal request for PR confirmation. Follow the letter exactly and check your IRCC account.',
      hi: 'PPR आमतौर पर Passport Request है: IRCC वीज़ा लगाने के लिए पासपोर्ट माँगता है। इनलैंड आवेदकों को PR पुष्टि के लिए पोर्टल अनुरोध मिल सकता है। पत्र का ठीक से पालन करें और IRCC अकाउंट देखें।',
      pa: 'PPR ਆਮ ਤੌਰ ਤੇ Passport Request ਹੈ: IRCC ਵੀਜ਼ਾ ਲਾਉਣ ਲਈ ਪਾਸਪੋਰਟ ਮੰਗਦਾ ਹੈ। ਇਨਲੈਂਡ ਅਰਜ਼ੀਦਾਰਾਂ ਨੂੰ PR ਪੁਸ਼ਟੀ ਲਈ ਪੋਰਟਲ ਬੇਨਤੀ ਮਿਲ ਸਕਦੀ ਹੈ। ਪੱਤਰ ਦੀ ਪਾਲਣਾ ਕਰੋ ਅਤੇ IRCC ਖਾਤਾ ਵੇਖੋ।',
      fr: 'PPR signifie généralement demande de passeport : IRCC demande le passeport pour y apposer un visa. Les demandeurs au Canada peuvent plutôt recevoir une demande de portail. Suivez la lettre et votre compte IRCC.',
    },
  },
  {
    id: 'crs',
    topic: 'CRS',
    keywords: ['crs', 'score', 'comprehensive ranking'],
    href: '/calculator',
    officialUrl: CA.crs,
    question: {
      en: 'What is CRS?',
      hi: 'CRS क्या है?',
      pa: 'CRS ਕੀ ਹੈ?',
      fr: 'Qu’est-ce que le CRS?',
    },
    answer: {
      en: 'CRS is the Comprehensive Ranking System used to rank Express Entry candidates. Canada Chat has an estimator. The official score tool is on canada.ca. The in-app result is only an estimate.',
      hi: 'CRS, Express Entry उम्मीदवारों की रैंकिंग प्रणाली है। Canada Chat में अनुमानक है। आधिकारिक स्कोर टूल canada.ca पर है। ऐप का परिणाम केवल अनुमान है।',
      pa: 'CRS, Express Entry ਉਮੀਦਵਾਰਾਂ ਦੀ ਰੈਂਕਿੰਗ ਪ੍ਰਣਾਲੀ ਹੈ। Canada Chat ਵਿੱਚ ਅਨੁਮਾਨਕ ਹੈ। ਅਧਿਕਾਰਤ ਸਕੋਰ ਟੂਲ canada.ca ਤੇ ਹੈ। ਐਪ ਦਾ ਨਤੀਜਾ ਸਿਰਫ਼ ਅਨੁਮਾਨ ਹੈ।',
      fr: 'Le CRS classe les candidats d’Entrée express. Canada Chat offre un estimateur. L’outil officiel est sur canada.ca. Le résultat dans l’app n’est qu’une estimation.',
    },
  },
  {
    id: 'ee-vs-non-ee',
    topic: 'Express Entry',
    keywords: ['express entry', 'non-express', 'non ee', 'pnp', 'quebec'],
    officialUrl: CA.ee,
    question: {
      en: 'What is the difference between Express Entry and non-Express Entry?',
      hi: 'Express Entry और non-Express Entry में क्या अंतर है?',
      pa: 'Express Entry ਅਤੇ non-Express Entry ਵਿੱਚ ਕੀ ਫਰਕ ਹੈ?',
      fr: 'Quelle est la différence entre Entrée express et hors Entrée express?',
    },
    answer: {
      en: 'Express Entry is IRCC’s online system for certain skilled-worker programs and uses CRS. Other pathways, such as many Provincial Nominee Program or Quebec cases, follow different steps. Canada Chat groups people by stream and month. Confirm your pathway on canada.ca.',
      hi: 'Express Entry कुछ कुशल-कर्मचारी कार्यक्रमों की IRCC ऑनलाइन प्रणाली है और CRS इस्तेमाल करती है। कई PNP या Quebec मामले अलग चरणों पर चलते हैं। Canada Chat स्ट्रीम और महीने से ग्रुप बनाता है। अपना रास्ता canada.ca पर जाँचें।',
      pa: 'Express Entry ਕੁਝ ਹੁਨਰਮੰਦ ਵਰਕਰ ਪ੍ਰੋਗਰਾਮਾਂ ਦੀ IRCC ਔਨਲਾਈਨ ਪ੍ਰਣਾਲੀ ਹੈ ਅਤੇ CRS ਵਰਤਦੀ ਹੈ। ਕਈ PNP ਜਾਂ Quebec ਮਾਮਲੇ ਵੱਖਰੇ ਕਦਮਾਂ ਤੇ ਚੱਲਦੇ ਹਨ। Canada Chat ਸਟ੍ਰੀਮ ਅਤੇ ਮਹੀਨੇ ਨਾਲ ਗਰੁੱਪ ਬਣਾਉਂਦਾ ਹੈ। ਆਪਣਾ ਰਸਤਾ canada.ca ਤੇ ਜਾਂਚੋ।',
      fr: 'Entrée express est le système en ligne d’IRCC pour certains programmes de travailleurs qualifiés et utilise le CRS. D’autres voies, comme plusieurs cas du Programme des candidats des provinces ou du Québec, suivent d’autres étapes. Vérifiez votre voie sur canada.ca.',
    },
  },
  {
    id: 'groups',
    topic: 'App',
    keywords: ['group', 'join', 'chat', 'month'],
    href: '/groups',
    question: {
      en: 'How do I join my month group?',
      hi: 'मैं अपने महीने के ग्रुप में कैसे जुड़ूँ?',
      pa: 'ਮੈਂ ਆਪਣੇ ਮਹੀਨੇ ਦੇ ਗਰੁੱਪ ਵਿੱਚ ਕਿਵੇਂ ਜੁੜਾਂ?',
      fr: 'Comment rejoindre le groupe de mon mois?',
    },
    answer: {
      en: 'Open Groups, pick your path, year, and month, then tap Join group. Home can open your primary group. You can change the primary group in Settings.',
      hi: 'Groups खोलें, अपना रास्ता, वर्ष और महीना चुनें, फिर Join group दबाएँ। Home आपका मुख्य ग्रुप खोल सकता है। Settings में मुख्य ग्रुप बदल सकते हैं।',
      pa: 'Groups ਖੋਲ੍ਹੋ, ਆਪਣਾ ਰਸਤਾ, ਸਾਲ ਅਤੇ ਮਹੀਨਾ ਚੁਣੋ, ਫਿਰ Join group ਦਬਾਓ। Home ਤੁਹਾਡਾ ਮੁੱਖ ਗਰੁੱਪ ਖੋਲ੍ਹ ਸਕਦਾ ਹੈ। Settings ਵਿੱਚ ਮੁੱਖ ਗਰੁੱਪ ਬਦਲ ਸਕਦੇ ਹੋ।',
      fr: 'Ouvrez Groupes, choisissez votre voie, l’année et le mois, puis touchez Rejoindre. Accueil peut ouvrir votre groupe principal. Vous pouvez le changer dans Réglages.',
    },
  },
  {
    id: 'premium',
    topic: 'App',
    keywords: ['premium', 'subscription', 'paywall', 'restore'],
    href: '/premium',
    question: {
      en: 'What is Canada Chat Premium?',
      hi: 'Canada Chat Premium क्या है?',
      pa: 'Canada Chat Premium ਕੀ ਹੈ?',
      fr: 'Qu’est-ce que Canada Chat Premium?',
    },
    answer: {
      en: 'Premium is an optional $4.99 USD monthly Apple subscription. It unlocks starting direct messages, unlimited messages, and optional PRia AI mode. Restore purchases and manage the subscription from the Premium screen. Group chat stays available without Premium.',
      hi: 'Premium वैकल्पिक $4.99 USD मासिक Apple सदस्यता है। इससे डायरेक्ट मैसेज शुरू करना, असीमित संदेश, और वैकल्पिक PRia AI मोड मिलते हैं। Premium स्क्रीन से खरीदारी बहाल करें और सदस्यता प्रबंधित करें। ग्रुप चैट बिना Premium के भी उपलब्ध रहती है।',
      pa: 'Premium ਵਿਕਲਪਿਕ $4.99 USD ਮਹੀਨਾਵਾਰ Apple ਗਾਹਕੀ ਹੈ। ਇਸ ਨਾਲ ਡਾਇਰੈਕਟ ਸੁਨੇਹੇ ਸ਼ੁਰੂ ਕਰਨਾ, ਅਸੀਮਤ ਸੁਨੇਹੇ, ਅਤੇ ਵਿਕਲਪਿਕ PRia AI ਮੋਡ ਮਿਲਦੇ ਹਨ। Premium ਸਕਰੀਨ ਤੋਂ ਖਰੀਦ ਬਹਾਲ ਕਰੋ ਅਤੇ ਗਾਹਕੀ ਸੰਭਾਲੋ। ਗਰੁੱਪ ਚੈਟ Premium ਤੋਂ ਬਿਨਾਂ ਵੀ ਰਹਿੰਦੀ ਹੈ।',
      fr: 'Premium est un abonnement Apple facultatif de 4,99 $ US par mois. Il permet de commencer des messages privés, d’envoyer sans limite et d’utiliser le mode IA de PRia. Restaurez et gérez l’abonnement depuis l’écran Premium. Le clavardage de groupe reste offert sans Premium.',
    },
  },
  {
    id: 'dms',
    topic: 'App',
    keywords: ['dm', 'direct message', 'private', 'message someone'],
    href: '/messages',
    question: {
      en: 'How do direct messages work?',
      hi: 'डायरेक्ट मैसेज कैसे काम करते हैं?',
      pa: 'ਡਾਇਰੈਕਟ ਸੁਨੇਹੇ ਕਿਵੇਂ ਕੰਮ ਕਰਦੇ ਹਨ?',
      fr: 'Comment fonctionnent les messages privés?',
    },
    answer: {
      en: 'Premium members can start a 1:1 chat by long-pressing a member or opening their profile. Free members can reply in a conversation a Premium member started with them. You can block or report someone from their profile.',
      hi: 'Premium सदस्य किसी सदस्य को देर तक दबाकर या प्रोफ़ाइल खोलकर 1:1 चैट शुरू कर सकते हैं। मुफ़्त सदस्य उस बातचीत में जवाब दे सकते हैं जो Premium सदस्य ने शुरू की हो। प्रोफ़ाइल से ब्लॉक या रिपोर्ट कर सकते हैं।',
      pa: 'Premium ਮੈਂਬਰ ਕਿਸੇ ਮੈਂਬਰ ਨੂੰ ਦੇਰ ਤੱਕ ਦਬਾ ਕੇ ਜਾਂ ਪ੍ਰੋਫਾਈਲ ਖੋਲ੍ਹ ਕੇ 1:1 ਚੈਟ ਸ਼ੁਰੂ ਕਰ ਸਕਦੇ ਹਨ। ਮੁਫ਼ਤ ਮੈਂਬਰ ਉਸ ਗੱਲਬਾਤ ਵਿੱਚ ਜਵਾਬ ਦੇ ਸਕਦੇ ਹਨ ਜੋ Premium ਮੈਂਬਰ ਨੇ ਸ਼ੁਰੂ ਕੀਤੀ ਹੋਵੇ। ਪ੍ਰੋਫਾਈਲ ਤੋਂ ਬਲਾਕ ਜਾਂ ਰਿਪੋਰਟ ਕਰ ਸਕਦੇ ਹੋ।',
      fr: 'Les membres Premium peuvent commencer un clavardage 1:1 en maintenant un membre ou en ouvrant son profil. Les membres gratuits peuvent répondre dans une conversation commencée par un membre Premium. Vous pouvez bloquer ou signaler quelqu’un depuis son profil.',
    },
  },
  {
    id: 'limit',
    topic: 'App',
    keywords: ['limit', '100', 'daily', 'messages left'],
    href: '/premium',
    question: {
      en: 'How many messages can I send?',
      hi: 'मैं कितने संदेश भेज सकता हूँ?',
      pa: 'ਮੈਂ ਕਿੰਨੇ ਸੁਨੇਹੇ ਭੇਜ ਸਕਦਾ ਹਾਂ?',
      fr: 'Combien de messages puis-je envoyer?',
    },
    answer: {
      en: 'On this version of the app, free members can send 100 messages a day across group chats and DMs. Premium is unlimited. The live older app is not capped, so existing users on 1.2.2 keep working.',
      hi: 'ऐप के इस संस्करण में मुफ़्त सदस्य ग्रुप चैट और DM मिलाकर दिन में 100 संदेश भेज सकते हैं। Premium असीमित है। पुराना लाइव ऐप सीमित नहीं है।',
      pa: 'ਐਪ ਦੇ ਇਸ ਵਰਜਨ ਵਿੱਚ ਮੁਫ਼ਤ ਮੈਂਬਰ ਗਰੁੱਪ ਚੈਟ ਅਤੇ DM ਮਿਲਾ ਕੇ ਦਿਨ ਵਿੱਚ 100 ਸੁਨੇਹੇ ਭੇਜ ਸਕਦੇ ਹਨ। Premium ਅਸੀਮਤ ਹੈ। ਪੁਰਾਣੀ ਲਾਈਵ ਐਪ ਸੀਮਤ ਨਹੀਂ ਹੈ।',
      fr: 'Dans cette version, les membres gratuits peuvent envoyer 100 messages par jour, groupes et messages privés compris. Premium est illimité. L’ancienne app en ligne n’est pas plafonnée.',
    },
  },
  {
    id: 'gift',
    topic: 'App',
    keywords: ['gift', 'request premium'],
    href: '/messages',
    question: {
      en: 'How does Gift Premium work?',
      hi: 'Gift Premium कैसे काम करता है?',
      pa: 'Gift Premium ਕਿਵੇਂ ਕੰਮ ਕਰਦਾ ਹੈ?',
      fr: 'Comment fonctionne le cadeau Premium?',
    },
    answer: {
      en: 'A free member can tap Request premium in a DM. A Premium member can buy a 1-month gift through Apple and assign it to that person. Any refund goes to the buyer, not the recipient.',
      hi: 'मुफ़्त सदस्य DM में Request premium दबा सकते हैं। Premium सदस्य Apple से 1 महीने का गिफ्ट खरीदकर उस व्यक्ति को दे सकते हैं। रिफंड खरीदार को जाता है, प्राप्तकर्ता को नहीं।',
      pa: 'ਮੁਫ਼ਤ ਮੈਂਬਰ DM ਵਿੱਚ Request premium ਦਬਾ ਸਕਦੇ ਹਨ। Premium ਮੈਂਬਰ Apple ਤੋਂ 1 ਮਹੀਨੇ ਦਾ ਤੋਹਫ਼ਾ ਖਰੀਦ ਕੇ ਉਸ ਵਿਅਕਤੀ ਨੂੰ ਦੇ ਸਕਦੇ ਹਨ। ਰਿਫੰਡ ਖਰੀਦਦਾਰ ਨੂੰ ਜਾਂਦਾ ਹੈ, ਪ੍ਰਾਪਤਕਰਤਾ ਨੂੰ ਨਹੀਂ।',
      fr: 'Un membre gratuit peut toucher Demander Premium dans un message privé. Un membre Premium peut acheter un cadeau d’un mois via Apple et l’attribuer. Tout remboursement va à l’acheteur.',
    },
  },
  {
    id: 'tips',
    topic: 'App',
    keywords: ['tip', 'support', 'supporter', 'chip in'],
    href: '/support',
    question: {
      en: 'What is Support Canada Chat?',
      hi: 'Support Canada Chat क्या है?',
      pa: 'Support Canada Chat ਕੀ ਹੈ?',
      fr: 'Qu’est-ce que Soutenir Canada Chat?',
    },
    answer: {
      en: 'Support Canada Chat is a voluntary tip through Apple in-app purchase. It unlocks nothing. It is not a charity donation. You can leave a one-time tip or become a monthly supporter.',
      hi: 'Support Canada Chat, Apple इन-ऐप खरीद के ज़रिए स्वैच्छिक टिप है। इससे कुछ अनलॉक नहीं होता। यह चैरिटी दान नहीं है। एक बार टिप दें या मासिक समर्थक बनें।',
      pa: 'Support Canada Chat, Apple ਇਨ-ਐਪ ਖਰੀਦ ਰਾਹੀਂ ਸਵੈਇੱਛਤ ਟਿਪ ਹੈ। ਇਸ ਨਾਲ ਕੁਝ ਅਨਲਾਕ ਨਹੀਂ ਹੁੰਦਾ। ਇਹ ਚੈਰਿਟੀ ਦਾਨ ਨਹੀਂ ਹੈ। ਇੱਕ ਵਾਰ ਟਿਪ ਦਿਓ ਜਾਂ ਮਹੀਨਾਵਾਰ ਸਮਰਥਕ ਬਣੋ।',
      fr: 'Soutenir Canada Chat est un pourboire volontaire via l’achat intégré Apple. Cela ne débloque rien. Ce n’est pas un don de bienfaisance. Vous pouvez laisser un pourboire unique ou devenir soutien mensuel.',
    },
  },
  {
    id: 'language',
    topic: 'App',
    keywords: ['language', 'hindi', 'punjabi', 'french', 'english'],
    href: '/settings',
    question: {
      en: 'How do I change the language?',
      hi: 'भाषा कैसे बदलूँ?',
      pa: 'ਭਾਸ਼ਾ ਕਿਵੇਂ ਬਦਲਾਂ?',
      fr: 'Comment changer la langue?',
    },
    answer: {
      en: 'Open Settings and use the language picker. Canada Chat supports English, Hindi, Punjabi, and French. English is the default.',
      hi: 'Settings खोलें और भाषा चुनें। Canada Chat अंग्रेज़ी, हिन्दी, पंजाबी और फ़्रेंच का समर्थन करता है। डिफ़ॉल्ट अंग्रेज़ी है।',
      pa: 'Settings ਖੋਲ੍ਹੋ ਅਤੇ ਭਾਸ਼ਾ ਚੁਣੋ। Canada Chat ਅੰਗਰੇਜ਼ੀ, ਹਿੰਦੀ, ਪੰਜਾਬੀ ਅਤੇ ਫ਼ਰਾਂਸੀਸੀ ਸਪੋਰਟ ਕਰਦਾ ਹੈ। ਡਿਫਾਲਟ ਅੰਗਰੇਜ਼ੀ ਹੈ।',
      fr: 'Ouvrez Réglages et utilisez le sélecteur de langue. Canada Chat offre l’anglais, l’hindi, le pendjabi et le français. L’anglais est la langue par défaut.',
    },
  },
  {
    id: 'help',
    topic: 'App',
    keywords: ['help', 'how to use', 'guide'],
    href: '/help',
    question: {
      en: 'Where is the how-to guide?',
      hi: 'कैसे इस्तेमाल करें गाइड कहाँ है?',
      pa: 'ਕਿਵੇਂ ਵਰਤੀਏ ਗਾਈਡ ਕਿੱਥੇ ਹੈ?',
      fr: 'Où se trouve le guide d’utilisation?',
    },
    answer: {
      en: 'Open Help from Settings or the Home tile. It explains groups, chat, photos, journeys, Premium, DMs, PRia, tips, and account tools.',
      hi: 'Settings या Home टाइल से Help खोलें। इसमें ग्रुप, चैट, फ़ोटो, यात्रा, Premium, DM, PRia, टिप और अकाउंट टूल समझाए गए हैं।',
      pa: 'Settings ਜਾਂ Home ਟਾਈਲ ਤੋਂ Help ਖੋਲ੍ਹੋ। ਇਸ ਵਿੱਚ ਗਰੁੱਪ, ਚੈਟ, ਫੋਟੋ, ਯਾਤਰਾ, Premium, DM, PRia, ਟਿਪ ਅਤੇ ਖਾਤਾ ਟੂਲ ਸਮਝਾਏ ਗਏ ਹਨ।',
      fr: 'Ouvrez Aide depuis Réglages ou la tuile Accueil. Le guide explique les groupes, le clavardage, les photos, le parcours, Premium, les messages privés, PRia, les pourboires et le compte.',
    },
  },
  {
    id: 'official',
    topic: 'Official',
    keywords: ['canada.ca', 'ircc', 'official', 'legal'],
    officialUrl: CA.home,
    question: {
      en: 'Where should I check official PR information?',
      hi: 'आधिकारिक PR जानकारी कहाँ देखूँ?',
      pa: 'ਅਧਿਕਾਰਤ PR ਜਾਣਕਾਰੀ ਕਿੱਥੇ ਵੇਖਾਂ?',
      fr: 'Où vérifier l’information officielle sur la RP?',
    },
    answer: {
      en: 'Use canada.ca and your IRCC account. Canada Chat is a community app, not a government service, and it does not give legal advice.',
      hi: 'canada.ca और अपना IRCC अकाउंट इस्तेमाल करें। Canada Chat एक सामुदायिक ऐप है, सरकारी सेवा नहीं, और कानूनी सलाह नहीं देता।',
      pa: 'canada.ca ਅਤੇ ਆਪਣਾ IRCC ਖਾਤਾ ਵਰਤੋ। Canada Chat ਇੱਕ ਭਾਈਚਾਰਕ ਐਪ ਹੈ, ਸਰਕਾਰੀ ਸੇਵਾ ਨਹੀਂ, ਅਤੇ ਕਾਨੂੰਨੀ ਸਲਾਹ ਨਹੀਂ ਦਿੰਦਾ।',
      fr: 'Utilisez canada.ca et votre compte IRCC. Canada Chat est une app communautaire, pas un service gouvernemental, et ne donne pas de conseils juridiques.',
    },
  },
];

export function matchPriaFaq(
  query: string,
  language: 'en' | 'hi' | 'pa' | 'fr' = 'en',
  catalog: PriaFaqItem[] = PRIA_FAQ
): PriaFaqItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return catalog.slice(0, 6);
  const scored = catalog.map((item) => {
    const hay = `${item.topic} ${item.keywords.join(' ')} ${item.question[language]} ${item.question.en}`.toLowerCase();
    const score = item.keywords.reduce((sum, word) => sum + (q.includes(word) ? 3 : 0), 0)
      + (hay.includes(q) ? 4 : 0)
      + q.split(/\s+/).reduce((sum, word) => sum + (word.length > 2 && hay.includes(word) ? 1 : 0), 0);
    return { item, score };
  }).filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score);
  return (scored.length ? scored.map((row) => row.item) : catalog.slice(0, 4));
}

export function mergeFaqOverrides(
  rows: Array<{
    id: string;
    topic?: string | null;
    keywords?: string[] | null;
    question_en: string;
    answer_en: string;
    question_hi?: string | null;
    answer_hi?: string | null;
    question_pa?: string | null;
    answer_pa?: string | null;
    question_fr?: string | null;
    answer_fr?: string | null;
    href?: string | null;
    official_url?: string | null;
  }>
): PriaFaqItem[] {
  const map = new Map(PRIA_FAQ.map((item) => [item.id, item]));
  rows.forEach((row) => {
    const existing = map.get(row.id);
    map.set(row.id, {
      id: row.id,
      topic: row.topic || existing?.topic || 'FAQ',
      keywords: row.keywords?.length ? row.keywords : existing?.keywords || [],
      href: row.href || existing?.href,
      officialUrl: row.official_url || existing?.officialUrl,
      question: {
        en: row.question_en,
        hi: row.question_hi || existing?.question.hi || row.question_en,
        pa: row.question_pa || existing?.question.pa || row.question_en,
        fr: row.question_fr || existing?.question.fr || row.question_en,
      },
      answer: {
        en: row.answer_en,
        hi: row.answer_hi || existing?.answer.hi || row.answer_en,
        pa: row.answer_pa || existing?.answer.pa || row.answer_en,
        fr: row.answer_fr || existing?.answer.fr || row.answer_en,
      },
    });
  });
  return Array.from(map.values());
}
