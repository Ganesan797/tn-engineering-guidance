import type { ActiveGuidanceTrack, LearnerStage } from "./adaptive-orchestration.ts";
import { detectTrackBPathwayDomainIds, listTrackPortalCardsForDomains } from "./evidence-registry.ts";
import type { MentorStructuredPresentation } from "./types.ts";

export interface TamilNaduPathwayOrientation {
  readonly activeTrack: ActiveGuidanceTrack;
  readonly learnerStage: "zero_knowledge";
  readonly reply: string;
  readonly presentation: MentorStructuredPresentation;
}

function awarenessPresentation(track: ActiveGuidanceTrack, stream: "engineering" | "bio" | "bio_no_math" | "commerce" | "all", language: "ta" | "en", summary: string, explicitDomainIds: readonly string[] = []): MentorStructuredPresentation {
  const records = listTrackPortalCardsForDomains("tn_awareness", explicitDomainIds, stream, false);
  const selected = track === "tnea" ? records.filter((record) => ["tnea", "naanmudhalvan", "14417", "seven_point_five", "pudhumai_penn", "tamil_pudhalvan"].includes(record.entityId)) : records;
  return {
    kind: "awareness_cards", track, title: language === "ta" ? "எங்கே தொடங்கலாம்?" : "Where to begin",
    summary, caveat: language === "ta" ? "ஆழமான சரிபார்க்கப்பட்ட கல்லூரி/கட்-ஆஃப் தேடல் TNEA பொறியியலுக்கு மட்டுமே; பிற பாதைகளின் தகுதியை அதிகாரப்பூர்வ தளங்களில் சரிபார்க்கவும்." : "Deep verified college/cutoff lookup is available for TNEA Engineering only; verify other tracks on their official portals.",
    nextStep: language === "ta" ? "உங்களுக்கு விருப்பமான பாடம் அல்லது செயலைச் சொல்லுங்கள்." : "Tell me a subject or activity you enjoy.",
    sources: selected.filter((record) => record.officialUrl).map((record) => ({ title: record.label, authority: record.authority, cycle: record.cycle, url: record.officialUrl })),
    cards: selected.map((record) => ({ id: record.entityId, title: record.label, subtitle: record.limitation ?? record.scope, officialUrl: record.officialUrl,
      accessBadge: record.entityId === "tnea" && stream !== "bio_no_math" ? "Deep lookup live" as const : record.dimension === "official_portal" ? "Official portal" as const : "Helpline / Scheme" as const })),
  };
}

/** Detects Biology-without-Mathematics (Pure Science) queries across English, Tamil, and Tanglish. */
export function isBiologyWithoutMathsQuestion(question: string): boolean {
  const q = question.toLowerCase();
  const biology = /\b(?:bio(?:logy)?|bio[- ]?science|pure\s+science)\b|உயிரியல்/i.test(q);
  return biology && /\b(?:without\s+(?:maths?|mathematics)|no\s+(?:maths?|mathematics)|did(?:n.t| not)\s+(?:study|take)\s+(?:maths?|mathematics)|not\s+(?:taken|studied)\s+(?:maths?|mathematics)|maths?\s+illa|maths?\s+illai|maths?\s+illama|maths?\s+padikkala)\b|(?:கணிதம்|maths?|mathematics)\s*(?:இல்லாமல்|இல்லை|இல்லாம|படிக்கவில்லை|படிக்கல|எடுக்கவில்லை)/i.test(q);
}

/**
 * A short reviewed orientation for broad post-Class-12 questions. It names
 * official starting points only; it does not make individual eligibility,
 * admission, scholarship or programme-availability decisions.
 */
export function buildTamilNaduPathwayOrientation(input: {
  readonly question: string;
  readonly language: "ta" | "en";
  readonly activeTrack: ActiveGuidanceTrack;
  readonly learnerStage: LearnerStage;
}): TamilNaduPathwayOrientation | null {
  const q = input.question.toLowerCase();
  const commerce = /\b(?:commerce|account(?:s|ing)?|business|வணிகவியல்)\b/i.test(q);
  const bioMaths = /\b(?:bio[- ]?maths?|biology\s+(?:with\s+)?maths?)\b|உயிரியல்.{0,12}கணிதம்/i.test(q);
  const biologyWithoutMaths = isBiologyWithoutMathsQuestion(q);
  const broadPost12 =
    /\b(?:12th|class\s*12|hsc|after\s+school|bio[- ]?maths?|biology|commerce|arts|engineering\s+illama|without\s+engineering|other\s+options|enna\s+padikkalam|enna\s+options)\b|12(?:ம்|ஆம்)?\s*வகுப்பு|உயிரியல்|வணிகவியல்/i.test(q);
  const excludesEngineering = /\b(?:without\s+engineering|engineering\s+illama|non[- ]engineering)\b|பொறியியல்\s*வேண்டாம்/i.test(q);
  const explicitEngineering = !excludesEngineering &&
    /\b(?:for\s+engineering|engineering\s+(?:start|admission|path)|b\.?\s*e\.?|b\.?\s*tech\.?|tnea)\b|பொறியியல்\s*(?:படிக்க|சேர|தொடங்க)|இன்ஜினியரிங்\s*(?:படிக்க|சேர)/i.test(q);
  const specificBranchOrWorkStyleAsk =
    /\b(?:which\s+branch|branch\s+suits|suits?\s+me|before\s+selecting\s+colleges|coding|computer|desk\s+job|hardware|machines|circuits|field\s+work)\b|கணினி\s*முன்னாடி|computer\s*முன்னாடி|எந்தப்?\s*பிரிவு|பிரிவு\s*பொருந்தும்/i.test(q);
  if (!biologyWithoutMaths && specificBranchOrWorkStyleAsk && !broadPost12 && !commerce && !excludesEngineering) {
    return null;
  }
  if (!biologyWithoutMaths && !(input.learnerStage === "zero_knowledge" && broadPost12) && !(input.activeTrack === "tn_awareness" && (broadPost12 || commerce || excludesEngineering))) {
    return null;
  }
  const ta = input.language === "ta";
  if (explicitEngineering && input.learnerStage === "zero_knowledge") {
    if (biologyWithoutMaths) {
      const reply = ta
        ? `கணிதம் படிக்கவில்லை என்றால், TNEA-வின் வழக்கமான HSC Academic தகுதி (கணிதம், இயற்பியல், வேதியியல்) பொருந்தாமல் இருக்கலாம்; நடப்பு TNEA தகவல் சிற்றேட்டில் உறுதிப்படுத்துங்கள். அதனால் பொறியியல் சேர்க்கை இப்போது தானாகப் பொருந்தும் என்று கருத வேண்டாம்.\n\nமருத்துவம் / Allied Health, வேளாண்மை, கலை & அறிவியல், பாலிடெக்னிக் அல்லது திறன் பயிற்சி போன்ற பாதைகளின் தனித்தனி தகுதியையும் பார்க்கலாம். Naan Mudhalvan, 14417 மற்றும் அதிகாரப்பூர்வ தளங்கள் தொடங்க உதவும்.\n\nஅடுத்த படி: உங்கள் பாடப்பிரிவு மற்றும் ஆர்வமான பாடங்களைச் சொல்லுங்கள்; பொருந்தக்கூடிய வழிகளை விளக்குகிறேன்.`
        : `If you did not study Mathematics, the usual TNEA HSC Academic subject requirement (Mathematics, Physics and Chemistry) may not apply; confirm it in the current TNEA brochure. Do not assume that engineering admission is immediately available.\n\nYou can also explore medicine / allied health, agriculture, arts and science, polytechnic or skills pathways, each with separate eligibility rules. Naan Mudhalvan, 14417 and the official portals are useful starting points.\n\nNext step: tell me your subject group and what interests you; I can explain relevant routes.`;
      return { activeTrack: "tn_awareness", learnerStage: "zero_knowledge", reply, presentation: awarenessPresentation("tn_awareness", "bio_no_math", input.language, ta ? "முதலில் தகுதியை அதிகாரப்பூர்வமாகச் சரிபார்த்து, பிற பாதைகளையும் பார்க்கலாம்." : "Check eligibility officially first, and explore other pathways too.") };
    }
    const otherPaths = bioMaths
      ? ta ? "Bio-Maths மாணவர்களுக்கு மருத்துவம், வேளாண்மை, கலை மற்றும் அறிவியல் பாதைகளும் உள்ளன; விரும்பினால் அவற்றையும் பின்னர் பார்க்கலாம்."
        : "Bio-Maths also opens medical, agriculture, and arts and science paths if you want to explore beyond engineering later."
      : "";
    const reply = ta
      ? `பொறியியல் தொடங்க, முதலில் TNEA-வில் உங்கள் பாடத் தகுதியையும் நடப்பு ஆண்டின் அதிகாரப்பூர்வ விதிகளையும் சரிபார்க்கவும். கட்-ஆஃப் (200-க்கு) = கணிதம் + இயற்பியல் ÷ 2 + வேதியியல் ÷ 2. பின்னர் பொறியியல் பாடப்பிரிவுகளைப் புரிந்துகொண்டு, tneaonline.org-ல் பதிவு, சான்றிதழ் சரிபார்ப்பு மற்றும் கலந்தாய்வு அறிவிப்புகளைப் பாருங்கள்.\n\n7.5% அரசுப் பள்ளி ஒதுக்கீடு, புதுமைப் பெண், தமிழ் புதல்வன் திட்டங்களின் தகுதி தனித்தனியாகச் சரிபார்க்கப்பட வேண்டும்; தானாகப் பொருந்தாது. ${otherPaths}\n\nஅடுத்த படி: உங்களுக்கு எந்தப் பொறியியல் பாடம் அல்லது செயல் ஆர்வமாக உள்ளது என்று சொல்லுங்கள்; அதிலிருந்து தொடங்கலாம்.`
      : `To start with engineering, first check your subject eligibility and the current official TNEA rules. The cutoff out of 200 is Maths + Physics ÷ 2 + Chemistry ÷ 2. Then explore engineering branches and use tneaonline.org for registration, certificate verification and counselling notices.\n\nCheck eligibility separately for the 7.5% Government School quota, Pudhumai Penn and Tamil Pudhalvan; none applies automatically. ${otherPaths}\n\nNext step: tell me one engineering subject or activity that interests you, and we can start there.`;
    return { activeTrack: "tnea", learnerStage: "zero_knowledge", reply, presentation: awarenessPresentation("tnea", "engineering", input.language, ta ? "TNEA பொறியியலில் உங்கள் தகுதி, பாடப்பிரிவு, விண்ணப்பப் படிகளைப் பாருங்கள்." : "Start with TNEA eligibility, branches and application steps.") };
  }
  const paths = biologyWithoutMaths
    ? ta
      ? "• மருத்துவம் மற்றும் Allied Health / Paramedical படிப்புகள் — ஒவ்வொன்றுக்கும் தற்போதைய பாடத் தகுதியைச் சரிபார்க்கவும்\n• வேளாண்மை மற்றும் தொடர்புடைய அறிவியல் பாதைகள் — TNAU-வின் நடப்பு தகுதியைச் சரிபார்க்கவும்\n• கலை & அறிவியல் பட்டப்படிப்புகள் (TNGASA)\n• பாலிடெக்னிக், திறன் பயிற்சி அல்லது ITI"
      : "• Medicine and allied-health / paramedical courses — verify each course's current subject requirements\n• Agriculture and related science pathways — check current TNAU eligibility\n• Arts and science degrees (TNGASA)\n• Polytechnic, skills training or ITI"
    : commerce
    ? ta
      ? "• கலை & வணிகவியல் படிப்புகள் (TNGASA)\n• சட்டம் (TNDALU)\n• CA / CMA / CS போன்ற தொழில்முறை கணக்கியல் பாதைகள்\n• பாலிடெக்னிக், திறன் பயிற்சி அல்லது ITI"
      : "• Arts and Commerce degrees (TNGASA)\n• Law (TNDALU)\n• Professional accounting pathways such as CA, CMA and CS\n• Polytechnic, skills training or ITI"
    : bioMaths
      ? ta
        ? "• மருத்துவம் மற்றும் Allied Health / Paramedical பாதைகள்\n• பொறியியல் (TNEA)\n• வேளாண்மை (TNAU)\n• தூய / பயன்பாட்டு அறிவியல் படிப்புகள் (TNGASA)\n• பாலிடெக்னிக் மற்றும் பின்னர் lateral-entry வாய்ப்புகள்"
        : "• Medicine and allied-health / paramedical pathways\n• Engineering (TNEA)\n• Agriculture (TNAU)\n• Pure and applied science degrees (TNGASA)\n• Polytechnic and later lateral-entry pathways"
      : ta
        ? "• அறிவியல், கலை, வணிகவியல் மற்றும் தொழில்முறை பட்டப்படிப்புகள்\n• பொறியியல் (TNEA), மருத்துவ / Allied Health, வேளாண்மை அல்லது சட்டம் — உங்கள் பாடப்பிரிவுக்கு பொருந்துமா என அதிகாரப்பூர்வமாகச் சரிபார்க்கவும்\n• பாலிடெக்னிக், திறன் பயிற்சி அல்லது ITI"
        : "• Science, Arts, Commerce and professional degree pathways\n• Engineering (TNEA), medicine / allied health, agriculture or law — check official subject eligibility for each\n• Polytechnic, skills training or ITI";
  const portals = biologyWithoutMaths
    ? "tnmedicalselection.org · tnau.ucanapply.com · tngasa.in · tnpoly.in"
    : commerce
    ? "tngasa.in · tndalu.ac.in · tnpoly.in"
    : bioMaths
      ? "tneaonline.org · tnmedicalselection.org · tnau.ucanapply.com · tngasa.in · tnpoly.in"
      : "tneaonline.org · tnmedicalselection.org · tnau.ucanapply.com · tngasa.in · tndalu.ac.in · tnpoly.in";

  const reply = biologyWithoutMaths
    ? ta
      ? `கணிதம் படிக்கவில்லை என்றால், TNEA-வின் வழக்கமான HSC Academic தகுதி (கணிதம், இயற்பியல், வேதியியல்) பொருந்தாமல் இருக்கலாம்; இதை நடப்பு TNEA தகவல் சிற்றேட்டில் உறுதிப்படுத்துங்கள். இது மற்ற படிப்புகளுக்கான தகுதி முடிவல்ல.\n\n${paths}\n\nNaan Mudhalvan மற்றும் 14417 வழிகாட்டல் உதவியாக இருக்கலாம். அதிகாரப்பூர்வ தொடக்கத் தளங்கள்: ${portals}. ஒவ்வொரு பாடத்தின் தற்போதைய தகுதி, விண்ணப்ப நடைமுறை மற்றும் உதவித்தொகை நிபந்தனைகளை அந்தந்த அதிகாரப்பூர்வ தளத்தில் சரிபார்க்கவும்.\n\nஅடுத்த படி: உங்கள் பாடப்பிரிவு மற்றும் விருப்பமான பாடங்களைச் சொல்லுங்கள்; பொருந்தக்கூடிய பாதைகளை ஒப்பிட உதவுகிறேன்.`
      : `If you did not study Mathematics, the usual TNEA HSC Academic subject requirement (Mathematics, Physics and Chemistry) may not apply; confirm this in the current TNEA brochure. This does not decide eligibility for other courses.\n\n${paths}\n\nNaan Mudhalvan and 14417 may help with guidance. Official starting points: ${portals}. Check current subject requirements, application steps and scholarship conditions on each official source.\n\nNext step: tell me your subject group and subjects you enjoy, and I can help compare relevant paths.`
    : ta
    ? `12-ஆம் வகுப்புக்குப் பிறகு பல பாதைகள் உள்ளன; இப்போது ஒன்றை முடிவு செய்ய வேண்டியதில்லை.\n\n${paths}\n\nதொடக்க உதவி: Naan Mudhalvan; வழிகாட்டலுக்கு 14417-ஐ அணுகலாம். அதிகாரப்பூர்வ தொடக்கத் தளங்கள்: ${portals}. 7.5% ஒதுக்கீடு, Pudhumai Penn (புதுமைப் பெண்), Tamil Pudhalvan (தமிழ் புதல்வன்) போன்ற திட்டங்களின் தற்போதைய தகுதி மற்றும் நிபந்தனைகளை அதிகாரப்பூர்வமாகச் சரிபார்க்கவும்; இவை தானாகப் பொருந்தும் என்று கருத வேண்டாம்.\n\nஇங்கு ஆழமான சரிபார்க்கப்பட்ட கட்-ஆஃப் / கல்லூரி ஒப்பீடு TNEA பொறியியல் தரவுக்கே உள்ளது; மற்ற பாதைகளின் தகுதி, விண்ணப்பம் மற்றும் விவரங்களுக்கு அந்தந்த அதிகாரப்பூர்வ தளங்களைப் பார்க்கவும்.\n\nஅடுத்த படி: உங்கள் 12-ஆம் வகுப்பு பாடப்பிரிவையும் உங்களுக்கு பிடித்த 1–2 பாடங்கள் அல்லது செயல்களையும் சொல்லுங்கள்; அதற்கேற்ற பாதைகளைச் சுருக்கமாக ஒப்பிடலாம்.`
    : `After Class 12 there are several paths; you do not have to decide on one now.\n\n${paths}\n\nStarting points: Naan Mudhalvan; you can ask for guidance through 14417. Official portals: ${portals}. Check current eligibility and conditions for schemes such as the 7.5% quota, Pudhumai Penn and Tamil Pudhalvan on their official sources; do not assume that a scheme applies automatically.\n\nDeep, verified cutoff and college comparison is currently available here for TNEA Engineering. For other tracks, verify eligibility, applications and details through the relevant official portals.\n\nNext step: tell me your Class 12 subject group and one or two subjects or activities you enjoy, and I can help compare relevant paths.`;
  return { activeTrack: "tn_awareness", learnerStage: "zero_knowledge", reply, presentation: awarenessPresentation("tn_awareness", commerce ? "commerce" : biologyWithoutMaths ? "bio_no_math" : bioMaths ? "bio" : "all", input.language, ta ? "12-ஆம் வகுப்புக்குப் பிறகு பல பாதைகள் உள்ளன; ஒன்றை இப்போது முடிவு செய்ய வேண்டியதில்லை." : "Several paths are open after Class 12; you need not decide now.", detectTrackBPathwayDomainIds(input.question)) };
}
