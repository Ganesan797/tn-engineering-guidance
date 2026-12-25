import type { ActiveGuidanceTrack, LearnerStage } from "./adaptive-orchestration.ts";
import { listTrackPortalCards } from "./evidence-registry.ts";
import type { MentorStructuredPresentation } from "./types.ts";

export interface TamilNaduPathwayOrientation {
  readonly activeTrack: ActiveGuidanceTrack;
  readonly learnerStage: "zero_knowledge";
  readonly reply: string;
  readonly presentation: MentorStructuredPresentation;
}

function awarenessPresentation(track: ActiveGuidanceTrack, stream: "engineering" | "bio" | "commerce" | "all", language: "ta" | "en", summary: string): MentorStructuredPresentation {
  const records = listTrackPortalCards("tn_awareness", stream);
  const selected = track === "tnea" ? records.filter((record) => ["tnea", "naanmudhalvan", "14417", "seven_point_five", "pudhumai_penn", "tamil_pudhalvan"].includes(record.entityId)) : records;
  return {
    kind: "awareness_cards", track, title: language === "ta" ? "எங்கே தொடங்கலாம்?" : "Where to begin",
    summary, caveat: language === "ta" ? "ஆழமான சரிபார்க்கப்பட்ட கல்லூரி/கட்-ஆஃப் தேடல் TNEA பொறியியலுக்கு மட்டுமே; பிற பாதைகளின் தகுதியை அதிகாரப்பூர்வ தளங்களில் சரிபார்க்கவும்." : "Deep verified college/cutoff lookup is available for TNEA Engineering only; verify other tracks on their official portals.",
    nextStep: language === "ta" ? "உங்களுக்கு விருப்பமான பாடம் அல்லது செயலைச் சொல்லுங்கள்." : "Tell me a subject or activity you enjoy.",
    sources: selected.filter((record) => record.officialUrl).map((record) => ({ title: record.label, authority: record.authority, cycle: record.cycle, url: record.officialUrl })),
    cards: selected.map((record) => ({ id: record.entityId, title: record.label, subtitle: record.limitation ?? record.scope, officialUrl: record.officialUrl,
      accessBadge: record.entityId === "tnea" ? "Deep lookup live" as const : record.dimension === "official_portal" ? "Official portal" as const : "Helpline / Scheme" as const })),
  };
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
  const broadPost12 =
    /\b(?:12th|class\s*12|hsc|after\s+school|bio[- ]?maths?|biology|commerce|arts|engineering\s+illama|without\s+engineering|other\s+options|enna\s+padikkalam|enna\s+options)\b|12(?:ம்|ஆம்)?\s*வகுப்பு|உயிரியல்|வணிகவியல்|என்ன\s*படிக்கலாம்/i.test(q);
  const excludesEngineering = /\b(?:without\s+engineering|engineering\s+illama|non[- ]engineering)\b|பொறியியல்\s*வேண்டாம்/i.test(q);
  const explicitEngineering = !excludesEngineering &&
    /\b(?:for\s+engineering|engineering\s+(?:start|admission|path)|b\.?\s*e\.?|b\.?\s*tech\.?|tnea)\b|பொறியியல்\s*(?:படிக்க|சேர|தொடங்க)|இன்ஜினியரிங்\s*(?:படிக்க|சேர)/i.test(q);
  if (input.activeTrack !== "tn_awareness" && !(input.learnerStage === "zero_knowledge" && broadPost12)) return null;

  const commerce = /\b(?:commerce|account(?:s|ing)?|business|வணிகவியல்)\b/i.test(q);
  const bioMaths = /\b(?:bio[- ]?maths?|biology|மருத்துவ|உயிரியல்)\b/i.test(q);
  const ta = input.language === "ta";
  if (explicitEngineering && input.learnerStage === "zero_knowledge") {
    const otherPaths = bioMaths
      ? ta ? "Bio-Maths மாணவர்களுக்கு மருத்துவம், வேளாண்மை, கலை மற்றும் அறிவியல் பாதைகளும் உள்ளன; விரும்பினால் அவற்றையும் பின்னர் பார்க்கலாம்."
        : "Bio-Maths also opens medical, agriculture, and arts and science paths if you want to explore beyond engineering later."
      : "";
    const reply = ta
      ? `பொறியியல் தொடங்க, முதலில் TNEA-வில் உங்கள் பாடத் தகுதியையும் நடப்பு ஆண்டின் அதிகாரப்பூர்வ விதிகளையும் சரிபார்க்கவும். கட்-ஆஃப் (200-க்கு) = கணிதம் + இயற்பியல் ÷ 2 + வேதியியல் ÷ 2. பின்னர் பொறியியல் பாடப்பிரிவுகளைப் புரிந்துகொண்டு, tneaonline.org-ல் பதிவு, சான்றிதழ் சரிபார்ப்பு மற்றும் கலந்தாய்வு அறிவிப்புகளைப் பாருங்கள்.\n\n7.5% அரசுப் பள்ளி ஒதுக்கீடு, புதுமைப் பெண், தமிழ் புதல்வன் திட்டங்களின் தகுதி தனித்தனியாகச் சரிபார்க்கப்பட வேண்டும்; தானாகப் பொருந்தாது. ${otherPaths}\n\nஅடுத்த படி: உங்களுக்கு எந்தப் பொறியியல் பாடம் அல்லது செயல் ஆர்வமாக உள்ளது என்று சொல்லுங்கள்; அதிலிருந்து தொடங்கலாம்.`
      : `To start with engineering, first check your subject eligibility and the current official TNEA rules. The cutoff out of 200 is Maths + Physics ÷ 2 + Chemistry ÷ 2. Then explore engineering branches and use tneaonline.org for registration, certificate verification and counselling notices.\n\nCheck eligibility separately for the 7.5% Government School quota, Pudhumai Penn and Tamil Pudhalvan; none applies automatically. ${otherPaths}\n\nNext step: tell me one engineering subject or activity that interests you, and we can start there.`;
    return { activeTrack: "tnea", learnerStage: "zero_knowledge", reply, presentation: awarenessPresentation("tnea", "engineering", input.language, ta ? "TNEA பொறியியலில் உங்கள் தகுதி, பாடப்பிரிவு, விண்ணப்பப் படிகளைப் பாருங்கள்." : "Start with TNEA eligibility, branches and application steps.") };
  }
  const paths = commerce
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
  const portals = commerce
    ? "tngasa.in · tndalu.ac.in · tnpoly.in"
    : bioMaths
      ? "tneaonline.org · tnmedicalselection.org · tnau.ucanapply.com · tngasa.in · tnpoly.in"
      : "tneaonline.org · tnmedicalselection.org · tnau.ucanapply.com · tngasa.in · tndalu.ac.in · tnpoly.in";

  const reply = ta
    ? `12-ஆம் வகுப்புக்குப் பிறகு பல பாதைகள் உள்ளன; இப்போது ஒன்றை முடிவு செய்ய வேண்டியதில்லை.\n\n${paths}\n\nதொடக்க உதவி: Naan Mudhalvan; வழிகாட்டலுக்கு 14417-ஐ அணுகலாம். அதிகாரப்பூர்வ தொடக்கத் தளங்கள்: ${portals}. 7.5% ஒதுக்கீடு, Pudhumai Penn (புதுமைப் பெண்), Tamil Pudhalvan (தமிழ் புதல்வன்) போன்ற திட்டங்களின் தற்போதைய தகுதி மற்றும் நிபந்தனைகளை அதிகாரப்பூர்வமாகச் சரிபார்க்கவும்; இவை தானாகப் பொருந்தும் என்று கருத வேண்டாம்.\n\nஇங்கு ஆழமான சரிபார்க்கப்பட்ட கட்-ஆஃப் / கல்லூரி ஒப்பீடு TNEA பொறியியல் தரவுக்கே உள்ளது; மற்ற பாதைகளின் தகுதி, விண்ணப்பம் மற்றும் விவரங்களுக்கு அந்தந்த அதிகாரப்பூர்வ தளங்களைப் பார்க்கவும்.\n\nஅடுத்த படி: உங்கள் 12-ஆம் வகுப்பு பாடப்பிரிவையும் உங்களுக்கு பிடித்த 1–2 பாடங்கள் அல்லது செயல்களையும் சொல்லுங்கள்; அதற்கேற்ற பாதைகளைச் சுருக்கமாக ஒப்பிடலாம்.`
    : `After Class 12 there are several paths; you do not have to decide on one now.\n\n${paths}\n\nStarting points: Naan Mudhalvan; you can ask for guidance through 14417. Official portals: ${portals}. Check current eligibility and conditions for schemes such as the 7.5% quota, Pudhumai Penn and Tamil Pudhalvan on their official sources; do not assume that a scheme applies automatically.\n\nDeep, verified cutoff and college comparison is currently available here for TNEA Engineering. For other tracks, verify eligibility, applications and details through the relevant official portals.\n\nNext step: tell me your Class 12 subject group and one or two subjects or activities you enjoy, and I can help compare relevant paths.`;
  return { activeTrack: "tn_awareness", learnerStage: "zero_knowledge", reply, presentation: awarenessPresentation("tn_awareness", commerce ? "commerce" : bioMaths ? "bio" : "all", input.language, ta ? "12-ஆம் வகுப்புக்குப் பிறகு பல பாதைகள் உள்ளன; ஒன்றை இப்போது முடிவு செய்ய வேண்டியதில்லை." : "Several paths are open after Class 12; you need not decide now.") };
}
