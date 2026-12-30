export interface JourneyStage {
  id: string;
  title: string;
  milestone: string;
  what: string;
  youDo: string;
  next: string;
  terms: string[];
}

export const JOURNEY_GUIDE: JourneyStage[] = [
  {
    id: 'invitation',
    title: 'ITA or PNP nomination',
    milestone: 'PAL',
    what: 'Express Entry candidates may receive an Invitation to Apply (ITA). Provincial nominees receive a nomination, and many later get a request for a passport or related document.',
    youDo: 'If you are invited or nominated, follow the official instructions and deadlines in your IRCC or provincial account.',
    next: 'Prepare and submit the permanent residence application if you decide to proceed.',
    terms: ['ITA', 'PAL', 'CRS'],
  },
  {
    id: 'submitted',
    title: 'Application submitted',
    milestone: 'Filed PR Application',
    what: 'You submit the permanent residence application. IRCC records an application received date, sometimes called AR.',
    youDo: 'Keep your confirmation, forms, and payment receipt. Mark the filed date in Profile.',
    next: 'IRCC usually sends an Acknowledgement of Receipt after it accepts the application as complete.',
    terms: ['AR'],
  },
  {
    id: 'aor',
    title: 'Acknowledgement of Receipt',
    milestone: 'AOR',
    what: 'AOR means IRCC has received the application and confirmed it is complete enough to enter processing.',
    youDo: 'Save the AOR letter or message and mark the AOR date in Profile.',
    next: 'Biometrics instructions often follow, though the order can vary.',
    terms: ['AOR'],
  },
  {
    id: 'biometrics',
    title: 'Biometrics',
    milestone: 'Biometrics Completed',
    what: 'IRCC may send a Biometric Instruction Letter (BIL) asking you to give fingerprints and a photo.',
    youDo: 'Book the appointment before the deadline in the letter, then mark biometrics completed.',
    next: 'Medical instructions or further review may come next.',
    terms: ['BIL'],
  },
  {
    id: 'medical',
    title: 'Medical exam',
    milestone: 'Medical Completed',
    what: 'An immigration medical exam is done by an IRCC panel physician. Results are often submitted through eMedical.',
    youDo: 'Complete the exam if instructed and mark Medical Completed when you have done so.',
    next: 'IRCC continues eligibility, medical, and background reviews. These can overlap.',
    terms: ['IME'],
  },
  {
    id: 'eligibility',
    title: 'Eligibility review',
    milestone: 'Info Sharing',
    what: 'An officer checks whether you meet the requirements of the program you applied under.',
    youDo: 'Watch your IRCC account for messages and keep documents ready.',
    next: 'Background checks and any document requests may happen around the same time.',
    terms: ['NOC/TEER', 'GCMS notes'],
  },
  {
    id: 'background',
    title: 'Background check',
    milestone: 'Criminality',
    what: 'IRCC reviews criminality, security, and related background information. Status may show as not started, in progress, or complete.',
    youDo: 'Respond quickly if IRCC asks for police certificates or other records.',
    next: 'If nothing else is outstanding, the file can move toward a final decision.',
    terms: ['GCMS notes'],
  },
  {
    id: 'adr',
    title: 'Additional documents',
    milestone: 'ADR (If Any) / Return Date',
    what: 'An Additional Document Request (ADR) asks for more information before processing continues.',
    youDo: 'Upload exactly what was requested, by the deadline.',
    next: 'Processing resumes after IRCC receives the documents.',
    terms: ['ADR'],
  },
  {
    id: 'decision',
    title: 'Final decision, PPR, or portal request',
    milestone: 'Final Decision',
    what: 'IRCC makes a decision. Inland applicants may get a portal request, sometimes discussed as P1 or P2, for the PR confirmation portal. Others may get a Passport Request (PPR).',
    youDo: 'Follow the letter exactly. Portal requests usually ask for a photo, address, and other details.',
    next: 'If approved, IRCC issues confirmation of permanent residence.',
    terms: ['PPR'],
  },
  {
    id: 'copr',
    title: 'COPR or eCOPR',
    milestone: 'ECOPR',
    what: 'Confirmation of Permanent Residence (COPR) is the document that confirms you have been approved. eCOPR is the electronic version used in many inland cases.',
    youDo: 'Check the document carefully and mark ECOPR when you receive it.',
    next: 'Outland applicants usually land in Canada before becoming permanent residents. Inland applicants are often confirmed through the portal.',
    terms: ['COPR', 'eCOPR'],
  },
  {
    id: 'landing',
    title: 'Landing or PR confirmation',
    milestone: 'Final Decision',
    what: 'Landing is when an outland applicant arrives and is confirmed as a permanent resident. Inland applicants are confirmed after the portal steps.',
    youDo: 'Keep your signed confirmation and travel documents.',
    next: 'IRCC mails the PR card to the Canadian address on file.',
    terms: ['COPR'],
  },
  {
    id: 'pr-card',
    title: 'PR card',
    milestone: 'PR Card',
    what: 'The PR card is the wallet-sized card used to show permanent resident status when travelling back to Canada.',
    youDo: 'Mark PR Card when it arrives, and check the expiry date.',
    next: 'Use official IRCC pages if you need to renew or replace the card later.',
    terms: ['COPR'],
  },
];

export const JOURNEY_GLOSSARY: { term: string; meaning: string }[] = [
  { term: 'AOR', meaning: 'Acknowledgement of Receipt. IRCC confirms it has received a complete application.' },
  { term: 'AR', meaning: 'Application received date, the date IRCC records the application as received.' },
  { term: 'BIL', meaning: 'Biometric Instruction Letter. The letter telling you to give biometrics.' },
  { term: 'IME', meaning: 'Immigration Medical Exam, usually submitted through eMedical.' },
  { term: 'ADR', meaning: 'Additional Document Request.' },
  { term: 'PPR', meaning: 'Passport Request, often used when IRCC asks for a passport to place a visa.' },
  { term: 'COPR', meaning: 'Confirmation of Permanent Residence.' },
  { term: 'eCOPR', meaning: 'Electronic Confirmation of Permanent Residence.' },
  { term: 'GCMS notes', meaning: 'Notes from IRCC’s case system. People often request them to see file updates. They are not a decision.' },
  { term: 'ITA', meaning: 'Invitation to Apply, issued to some Express Entry candidates.' },
  { term: 'PAL', meaning: 'A provincial or IRCC request related to nomination or passport documents, depending on the stream.' },
  { term: 'CRS', meaning: 'Comprehensive Ranking System score used to rank Express Entry candidates.' },
  { term: 'NOC/TEER', meaning: 'Canada’s occupation classification and training/education/experience/responsibility categories.' },
];
