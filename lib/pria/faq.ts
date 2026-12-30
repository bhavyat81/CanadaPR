import type { PriaFaqItem } from './types';

const IRCC = 'https://www.canada.ca/en/immigration-refugees-citizenship.html';
const EE = 'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry.html';
const CRS = 'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/eligibility/criteria-comprehensive-ranking-system/grid.html';
const BIO = 'https://www.canada.ca/en/immigration-refugees-citizenship/campaigns/biometrics.html';
const MED = 'https://www.canada.ca/en/immigration-refugees-citizenship/services/application/medical-police/medical-exams.html';
const AFTER = 'https://www.canada.ca/en/immigration-refugees-citizenship/services/application/account.html';
const PNP = 'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/provincial-nominees.html';

export const PRIA_FAQ: PriaFaqItem[] = [
  {
    id: 'disclaimer',
    tags: ['disclaimer', 'legal', 'advice'],
    question: {
      en: 'Does Canada Chat give immigration advice?',
      hi: 'क्या कनाडा चैट इमिग्रेशन सलाह देता है?',
      pa: 'ਕੀ ਕੈਨੇਡਾ ਚੈਟ ਇਮੀਗ੍ਰੇਸ਼ਨ ਸਲਾਹ ਦਿੰਦਾ ਹੈ?',
      fr: 'Canada Chat donne-t-il des conseils en immigration?',
    },
    answer: {
      en: "We don't provide legal advice, we just make groups so people can share their updates. Always confirm details on canada.ca or with a licensed professional.",
      hi: 'हम कानूनी सलाह नहीं देते, हम सिर्फ़ समूह बनाते हैं ताकि लोग अपने अपडेट साझा कर सकें। आधिकारिक जानकारी canada.ca पर देखें।',
      pa: 'ਅਸੀਂ ਕਾਨੂੰਨੀ ਸਲਾਹ ਨਹੀਂ ਦਿੰਦੇ, ਅਸੀਂ ਸਿਰਫ਼ ਗਰੁੱਪ ਬਣਾਉਂਦੇ ਹਾਂ ਤਾਂ ਜੋ ਲੋਕ ਆਪਣੇ ਅੱਪਡੇਟ ਸਾਂਝੇ ਕਰ ਸਕਣ। ਅਧਿਕਾਰਤ ਜਾਣਕਾਰੀ canada.ca ਤੇ ਵੇਖੋ।',
      fr: "Nous ne donnons pas de conseils juridiques, nous créons seulement des groupes pour que les gens partagent leurs mises à jour. Vérifiez toujours canada.ca.",
    },
    links: [{ href: IRCC, label: { en: 'IRCC on canada.ca', hi: 'canada.ca पर IRCC', pa: 'canada.ca ਤੇ IRCC', fr: 'IRCC sur canada.ca' } }],
  },
  {
    id: 'aor',
    tags: ['aor', 'acknowledgement', 'receipt'],
    question: {
      en: 'What is AOR?',
      hi: 'AOR क्या है?',
      pa: 'AOR ਕੀ ਹੈ?',
      fr: "Qu'est-ce que l'AOR?",
    },
    answer: {
      en: 'AOR means Acknowledgement of Receipt. People use it when IRCC confirms it has received a complete application. Timing and wording can vary by stream, so check your IRCC account and the official pages.',
      hi: 'AOR का मतलब Acknowledgement of Receipt है। जब IRCC पूरा आवेदन मिलने की पुष्टि करता है, लोग इसे AOR कहते हैं। अपने IRCC खाते और आधिकारिक पेज देखें।',
      pa: 'AOR ਦਾ ਮਤਲਬ Acknowledgement of Receipt ਹੈ। ਜਦੋਂ IRCC ਪੂਰੀ ਅਰਜ਼ੀ ਮਿਲਣ ਦੀ ਪੁਸ਼ਟੀ ਕਰਦਾ ਹੈ, ਲੋਕ ਇਸਨੂੰ AOR ਕਹਿੰਦੇ ਹਨ। ਆਪਣਾ IRCC ਖਾਤਾ ਅਤੇ ਅਧਿਕਾਰਤ ਪੰਨੇ ਵੇਖੋ।',
      fr: "AOR signifie Acknowledgement of Receipt. Les gens l'utilisent quand IRCC confirme avoir reçu une demande complète. Vérifiez votre compte IRCC et les pages officielles.",
    },
    links: [{ href: AFTER, label: { en: 'IRCC account', hi: 'IRCC खाता', pa: 'IRCC ਖਾਤਾ', fr: 'Compte IRCC' } }],
    route: '/journey/',
  },
  {
    id: 'biometrics',
    tags: ['biometrics', 'bil', 'fingerprints'],
    question: {
      en: 'What are biometrics?',
      hi: 'बायोमेट्रिक्स क्या हैं?',
      pa: 'ਬਾਇਓਮੈਟ੍ਰਿਕਸ ਕੀ ਹਨ?',
      fr: 'Que sont les biométries?',
    },
    answer: {
      en: 'IRCC may send a Biometric Instruction Letter asking you to give fingerprints and a photo. Follow the deadline in that letter and use the official biometrics page for locations and rules.',
      hi: 'IRCC बायोमेट्रिक निर्देश पत्र भेज सकता है जिसमें फिंगरप्रिंट और फोटो देने को कहा जाता है। पत्र की समय सीमा मानें और आधिकारिक पेज देखें।',
      pa: 'IRCC ਬਾਇਓਮੈਟ੍ਰਿਕ ਹਦਾਇਤ ਪੱਤਰ ਭੇਜ ਸਕਦਾ ਹੈ ਜਿਸ ਵਿੱਚ ਉਂਗਲਾਂ ਦੇ ਨਿਸ਼ਾਨ ਅਤੇ ਫੋਟੋ ਦੇਣ ਲਈ ਕਿਹਾ ਜਾਂਦਾ ਹੈ। ਪੱਤਰ ਦੀ ਆਖਰੀ ਮਿਤੀ ਮੰਨੋ ਅਤੇ ਅਧਿਕਾਰਤ ਪੰਨਾ ਵੇਖੋ।',
      fr: "IRCC peut envoyer une lettre d'instruction biométrique pour les empreintes et une photo. Respectez la date limite et consultez la page officielle.",
    },
    links: [{ href: BIO, label: { en: 'Biometrics on canada.ca', hi: 'canada.ca पर बायोमेट्रिक्स', pa: 'canada.ca ਤੇ ਬਾਇਓਮੈਟ੍ਰਿਕਸ', fr: 'Biométrie sur canada.ca' } }],
    route: '/journey/',
  },
  {
    id: 'medicals',
    tags: ['medical', 'ime', 'medicals', 'emedical'],
    question: {
      en: 'What is the immigration medical exam?',
      hi: 'इमिग्रेशन मेडिकल परीक्षा क्या है?',
      pa: 'ਇਮੀਗ੍ਰੇਸ਼ਨ ਮੈਡੀਕਲ ਇਮਤਿਹਾਨ ਕੀ ਹੈ?',
      fr: "Qu'est-ce que l'examen médical d'immigration?",
    },
    answer: {
      en: 'An immigration medical exam is done by an IRCC panel physician. IRCC explains who needs one and how results are submitted. Follow the instructions in your account.',
      hi: 'इमिग्रेशन मेडिकल परीक्षा IRCC पैनल चिकित्सक करते हैं। किसे इसकी ज़रूरत है, यह आधिकारिक पेज पर देखें और अपने खाते के निर्देश मानें।',
      pa: 'ਇਮੀਗ੍ਰੇਸ਼ਨ ਮੈਡੀਕਲ ਇਮਤਿਹਾਨ IRCC ਪੈਨਲ ਡਾਕਟਰ ਕਰਦੇ ਹਨ। ਕਿਸਨੂੰ ਇਸਦੀ ਲੋੜ ਹੈ, ਇਹ ਅਧਿਕਾਰਤ ਪੰਨੇ ਤੇ ਵੇਖੋ ਅਤੇ ਆਪਣੇ ਖਾਤੇ ਦੀਆਂ ਹਦਾਇਤਾਂ ਮੰਨੋ।',
      fr: "L'examen médical d'immigration est fait par un médecin désigné d'IRCC. Consultez la page officielle et suivez les instructions de votre compte.",
    },
    links: [{ href: MED, label: { en: 'Medical exams on canada.ca', hi: 'canada.ca पर मेडिकल', pa: 'canada.ca ਤੇ ਮੈਡੀਕਲ', fr: 'Examens médicaux sur canada.ca' } }],
    route: '/journey/',
  },
  {
    id: 'ppr',
    tags: ['ppr', 'passport', 'portal', 'copr'],
    question: {
      en: 'What is PPR?',
      hi: 'PPR क्या है?',
      pa: 'PPR ਕੀ ਹੈ?',
      fr: "Qu'est-ce que le PPR?",
    },
    answer: {
      en: 'PPR is often used for Passport Request, when IRCC asks for a passport to place a visa. Inland applicants may instead get a portal request for PR confirmation. Follow the letter you receive and the official IRCC pages.',
      hi: 'PPR अक्सर Passport Request के लिए इस्तेमाल होता है, जब IRCC वीज़ा लगाने के लिए पासपोर्ट माँगता है। इनलैंड आवेदकों को पोर्टल अनुरोध मिल सकता है। अपना पत्र और आधिकारिक पेज देखें।',
      pa: 'PPR ਅਕਸਰ Passport Request ਲਈ ਵਰਤਿਆ ਜਾਂਦਾ ਹੈ, ਜਦੋਂ IRCC ਵੀਜ਼ਾ ਲਾਉਣ ਲਈ ਪਾਸਪੋਰਟ ਮੰਗਦਾ ਹੈ। ਇਨਲੈਂਡ ਬਿਨੈਕਾਰਾਂ ਨੂੰ ਪੋਰਟਲ ਬੇਨਤੀ ਮਿਲ ਸਕਦੀ ਹੈ। ਆਪਣਾ ਪੱਤਰ ਅਤੇ ਅਧਿਕਾਰਤ ਪੰਨੇ ਵੇਖੋ।',
      fr: "PPR désigne souvent Passport Request, quand IRCC demande le passeport pour y apposer un visa. Les demandeurs au Canada peuvent plutôt recevoir une demande de portail. Suivez votre lettre et les pages officielles.",
    },
    links: [{ href: AFTER, label: { en: 'IRCC account help', hi: 'IRCC खाता सहायता', pa: 'IRCC ਖਾਤਾ ਮਦਦ', fr: 'Aide compte IRCC' } }],
    route: '/journey/',
  },
  {
    id: 'crs',
    tags: ['crs', 'score', 'points', 'express entry'],
    question: {
      en: 'What is CRS?',
      hi: 'CRS क्या है?',
      pa: 'CRS ਕੀ ਹੈ?',
      fr: "Qu'est-ce que le CRS?",
    },
    answer: {
      en: 'CRS is the Comprehensive Ranking System used to rank Express Entry candidates. Canada Chat has an estimator. The official grid on canada.ca is the source of truth.',
      hi: 'CRS, Comprehensive Ranking System है जिससे Express Entry उम्मीदवारों को रैंक किया जाता है। ऐप में अनुमानक है। आधिकारिक ग्रिड canada.ca पर है।',
      pa: 'CRS, Comprehensive Ranking System ਹੈ ਜਿਸ ਨਾਲ Express Entry ਉਮੀਦਵਾਰਾਂ ਨੂੰ ਦਰਜਾ ਦਿੱਤਾ ਜਾਂਦਾ ਹੈ। ਐਪ ਵਿੱਚ ਅਨੁਮਾਨਕ ਹੈ। ਅਧਿਕਾਰਤ ਗਰਿੱਡ canada.ca ਤੇ ਹੈ।',
      fr: "Le CRS est le Système de classement global qui classe les candidats d'Entrée express. L'app a un estimateur. La grille officielle est sur canada.ca.",
    },
    links: [{ href: CRS, label: { en: 'Official CRS grid', hi: 'आधिकारिक CRS ग्रिड', pa: 'ਅਧਿਕਾਰਤ CRS ਗਰਿੱਡ', fr: 'Grille CRS officielle' } }],
    route: '/calculator/',
  },
  {
    id: 'ee-vs-non-ee',
    tags: ['express entry', 'non-ee', 'pnp', 'stream'],
    question: {
      en: 'What is the difference between Express Entry and non-Express Entry?',
      hi: 'Express Entry और non-Express Entry में क्या अंतर है?',
      pa: 'Express Entry ਅਤੇ non-Express Entry ਵਿੱਚ ਕੀ ਫ਼ਰਕ ਹੈ?',
      fr: "Quelle est la différence entre Entrée express et hors Entrée express?",
    },
    answer: {
      en: 'Express Entry is IRCC’s online system for some skilled-worker programs and uses CRS. Other pathways, such as many PNP or family cases, sit outside Express Entry. Canada Chat groups people by the path and month they choose. Confirm your program on canada.ca.',
      hi: 'Express Entry कुछ कुशल-कर्मचारी कार्यक्रमों की ऑनलाइन प्रणाली है और CRS इस्तेमाल करती है। कई PNP या परिवार मामले इसके बाहर होते हैं। अपना कार्यक्रम canada.ca पर जाँचें।',
      pa: 'Express Entry ਕੁਝ ਹੁਨਰਮੰਦ ਵਰਕਰ ਪ੍ਰੋਗਰਾਮਾਂ ਦੀ ਔਨਲਾਈਨ ਪ੍ਰਣਾਲੀ ਹੈ ਅਤੇ CRS ਵਰਤਦੀ ਹੈ। ਕਈ PNP ਜਾਂ ਪਰਿਵਾਰਕ ਕੇਸ ਇਸ ਤੋਂ ਬਾਹਰ ਹੁੰਦੇ ਹਨ। ਆਪਣਾ ਪ੍ਰੋਗਰਾਮ canada.ca ਤੇ ਜਾਂਚੋ।',
      fr: "Entrée express est le système en ligne d'IRCC pour certains programmes de travailleurs qualifiés et utilise le CRS. D'autres voies, comme plusieurs cas PNP ou familiaux, sont hors Entrée express. Confirmez votre programme sur canada.ca.",
    },
    links: [
      { href: EE, label: { en: 'Express Entry', hi: 'Express Entry', pa: 'Express Entry', fr: 'Entrée express' } },
      { href: PNP, label: { en: 'Provincial nominees', hi: 'प्रांतीय नामांकन', pa: 'ਸੂਬਾਈ ਨਾਮਜ਼ਦਗੀ', fr: 'Candidats des provinces' } },
    ],
    route: '/groups/',
  },
  {
    id: 'ita',
    tags: ['ita', 'invitation'],
    question: {
      en: 'What is an ITA?',
      hi: 'ITA क्या है?',
      pa: 'ITA ਕੀ ਹੈ?',
      fr: "Qu'est-ce qu'une ITA?",
    },
    answer: {
      en: 'ITA means Invitation to Apply. Some Express Entry candidates receive one after a round of invitations. Draws and cut-offs are published by IRCC.',
      hi: 'ITA का मतलब Invitation to Apply है। कुछ Express Entry उम्मीदवारों को राउंड के बाद यह मिलता है। ड्रॉ IRCC प्रकाशित करता है।',
      pa: 'ITA ਦਾ ਮਤਲਬ Invitation to Apply ਹੈ। ਕੁਝ Express Entry ਉਮੀਦਵਾਰਾਂ ਨੂੰ ਰਾਊਂਡ ਤੋਂ ਬਾਅਦ ਇਹ ਮਿਲਦਾ ਹੈ। ਡਰਾਅ IRCC ਪ੍ਰਕਾਸ਼ਿਤ ਕਰਦਾ ਹੈ।',
      fr: "ITA signifie Invitation to Apply. Certains candidats d'Entrée express en reçoivent une après une ronde. IRCC publie les rondes.",
    },
    links: [{ href: EE, label: { en: 'Express Entry rounds', hi: 'Express Entry राउंड', pa: 'Express Entry ਰਾਊਂਡ', fr: 'Rondes Entrée express' } }],
    route: '/draws/',
  },
  {
    id: 'gcms',
    tags: ['gcms', 'notes', 'atip'],
    question: {
      en: 'What are GCMS notes?',
      hi: 'GCMS नोट्स क्या हैं?',
      pa: 'GCMS ਨੋਟਸ ਕੀ ਹਨ?',
      fr: 'Que sont les notes GCMS?',
    },
    answer: {
      en: 'GCMS notes are records from IRCC’s case system. People sometimes request them to see file updates. They are not a decision. Use official ATIP or IRCC channels for requests.',
      hi: 'GCMS नोट्स IRCC की केस प्रणाली के रिकॉर्ड हैं। लोग कभी फ़ाइल अपडेट देखने के लिए इन्हें माँगते हैं। यह निर्णय नहीं हैं। आधिकारिक चैनल इस्तेमाल करें।',
      pa: 'GCMS ਨੋਟਸ IRCC ਦੀ ਕੇਸ ਪ੍ਰਣਾਲੀ ਦੇ ਰਿਕਾਰਡ ਹਨ। ਲੋਕ ਕਈ ਵਾਰ ਫਾਈਲ ਅੱਪਡੇਟ ਵੇਖਣ ਲਈ ਇਹ ਮੰਗਦੇ ਹਨ। ਇਹ ਫ਼ੈਸਲਾ ਨਹੀਂ ਹਨ। ਅਧਿਕਾਰਤ ਚੈਨਲ ਵਰਤੋ।',
      fr: "Les notes GCMS sont des dossiers du système d'IRCC. Certaines personnes les demandent pour voir l'avancement. Ce n'est pas une décision. Utilisez les canaux officiels.",
    },
    links: [{ href: IRCC, label: { en: 'IRCC home', hi: 'IRCC होम', pa: 'IRCC ਹੋਮ', fr: 'Accueil IRCC' } }],
  },
];
