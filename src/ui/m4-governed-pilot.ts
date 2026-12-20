import { buildGovernedPilotView, GOVERNED_PILOT, type PilotInput } from "../m4/governed-pilot.ts";
import { APPROVED_FAMILY_MAPPINGS, buildReleasedFamilies, type ReviewedFamilyMapping } from "../m4/family-mapping.ts";
import { APPROVED_BRANCH_COPY, DELIVERY_VARIANT_HELD_CODES, KNOWN_OWNER_APPROVED_CODES, isReleasedBranchCopy, type ReviewedBranchCopy } from "../m4/branch-copy.ts";
import { getBatch2AGeneralReference, type Batch2AGeneralReference } from "../m4/batch2a-references.ts";

export type DeliveryVariantKind = "SS" | "TAMIL" | "SANDWICH_SS";

export const DELIVERY_VARIANT_PARENT_MAP: Readonly<Record<string, { readonly parent: string; readonly variantKind: DeliveryVariantKind }>> = Object.freeze({
  CM: { parent: "CS", variantKind: "SS" },
  XS: { parent: "CS", variantKind: "TAMIL" },
  IM: { parent: "IT", variantKind: "SS" },
  AT: { parent: "AD", variantKind: "SS" },
  EM: { parent: "EC", variantKind: "SS" },
  EL: { parent: "EV", variantKind: "SS" },
  EY: { parent: "EE", variantKind: "SS" },
  EU: { parent: "EF", variantKind: "SS" },
  IY: { parent: "IC", variantKind: "SS" },
  XM: { parent: "ME", variantKind: "TAMIL" },
  XC: { parent: "CE", variantKind: "TAMIL" },
  MF: { parent: "ME", variantKind: "SS" },
  CN: { parent: "CE", variantKind: "SS" },
  MS: { parent: "ME", variantKind: "SANDWICH_SS" },
  AS: { parent: "AU", variantKind: "SS" },
  RA: { parent: "RM", variantKind: "SS" },
  BY: { parent: "BM", variantKind: "SS" },
  CL: { parent: "CH", variantKind: "SS" },
  FY: { parent: "FT", variantKind: "SS" },
  BS: { parent: "BT", variantKind: "SS" },
  FS: { parent: "FD", variantKind: "SS" },
  PM: { parent: "PH", variantKind: "SS" },
  TT: { parent: "TX", variantKind: "SS" },
});

export function getApprovedParentReuseForHeldVariant(
  branchCode: string,
  useApprovedDir: boolean,
): { readonly parent: string; readonly variantKind: DeliveryVariantKind; readonly parentCopy: ReviewedBranchCopy } | null {
  if (!useApprovedDir || !DELIVERY_VARIANT_HELD_CODES.has(branchCode)) return null;
  const mapping = DELIVERY_VARIANT_PARENT_MAP[branchCode];
  if (!mapping || !KNOWN_OWNER_APPROVED_CODES.has(mapping.parent)) return null;
  const parentCopy = APPROVED_BRANCH_COPY.find((profile) => profile.id === mapping.parent && isReleasedBranchCopy(profile));
  if (!parentCopy) return null;
  return { parent: mapping.parent, variantKind: mapping.variantKind, parentCopy };
}
import { renderSiteHeader, renderSiteBottomNav, renderIndependenceFooter, SITE_SHELL_CSS, GOOGLE_FONTS_HTML, SHARED_FONT_FAMILY } from "./site-shell.ts";
import {
  loadApprovedCollegeFields,
  parseApprovedOfficialWebsite,
  normalizeCanonicalDistrictKey,
  formatCanonicalDistrictDisplay,
  type ApprovedCollegeFields,
} from "../m4/approved-college-fields.ts";
import {
  COHORT_300_METADATA,
  matchesCollegeDistrictFilter,
  matchesCollegeTypeFilter,
} from "../m5/cohort-metadata.ts";
import { getCollegeDoteCategory } from "./m5-guidance-view.ts";


const SEARCH_ALIASES: Record<string, string> = {
  govt: "government",
  tech: "technology",
  engg: "engineering",
  eng: "engineering",
  inst: "institute",
  univ: "university",
  dept: "department",
  col: "college",
  cse: "computer science",
  ece: "electronics and communication",
  eee: "electrical and electronics",
  mech: "mechanical",
  civil: "civil",
  aids: "artificial intelligence",
  aiml: "machine learning",
  ai: "artificial intelligence",
  ml: "machine learning",
  ds: "data science",
  it: "information technology",
  biotech: "biotechnology",
  bme: "biomedical",
  aero: "aeronautical",
  auto: "automobile",
};

function matchesSearch(text: string, entityName: string, query: string): boolean {
  if (!query) return true;
  const q = query.toLowerCase();
  if (text.includes(q)) return true;
  const rawTokens = q.split(/[\s,+/]+/).filter(Boolean);
  const normalizedTokens = rawTokens.map(tok => SEARCH_ALIASES[tok] || tok);
  if (normalizedTokens.every(tok => text.includes(tok))) return true;
  if (q.length >= 2 && !q.includes(" ")) {
    const cleanName = entityName.replace(/[^a-zA-Z0-9\s]/g, " ");
    const words = cleanName.split(/\s+/).filter(Boolean);
    const stopWords = new Set(["of", "and", "the", "for", "in", "autonomous"]);
    const meaningfulWords = words.filter(w => !stopWords.has(w.toLowerCase()));
    const meaningfulAcronym = meaningfulWords.map(w => w[0].toLowerCase()).join("");
    if (meaningfulAcronym === q || meaningfulAcronym.startsWith(q)) return true;
    const fullAcronym = words.map(w => w[0].toLowerCase()).join("");
    if (fullAcronym === q || fullAcronym.startsWith(q)) return true;
  }
  return false;
}

const esc = (v: string) => v.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
// Base route resolved dynamically per request context
const types: Record<string,readonly [string,string]> = {
 GOVERNMENT:["அரசுப் பொறியியல் கல்லூரி","Government Engineering College"],
 AIDED:["அரசு உதவிபெறும் பொறியியல் கல்லூரி","Government Aided Engineering College"],
 PRIVATE:["சுயநிதிப் பொறியியல் கல்லூரி","Self Financing Engineering College"],
 UNIVERSITY:["பல்கலைக்கழகத் துறை / உறுப்புக் கல்லூரி","University Department / Constituent College"],
 ANNA_UNIV_DEPT:["அண்ணா பல்கலைக்கழகத் துறைக் கல்லூரி","Anna University Department College"],
 ANNAMALAI:["அண்ணாமலைப் பல்கலைக்கழகம்","Annamalai University"],
 CONSTITUENT:["அண்ணா பல்கலைக்கழக உறுப்புக் கல்லூரி","Anna University Constituent College"],
 CENTRAL_GOVT:["மத்திய அரசு பொறியியல் கல்லூரி","Central Government College"],
 SFC:["சுயநிதிப் பொறியியல் கல்லூரி","Self Financing Engineering College"],
};

function getDoteCategoryForItem(i: { college: string; type: string | null }): {
  key: string;
  nameEn: string;
  nameTa: string;
  badgeClass: string;
} {
  const meta = COHORT_300_METADATA[i.college];
  if (meta) {
    return getCollegeDoteCategory(meta);
  }
  if (i.college === "5") {
    return {
      key: "ANNAMALAI",
      nameEn: "Annamalai University",
      nameTa: "அண்ணாமலைப் பல்கலைக்கழகம்",
      badgeClass: "type-annamalai",
    };
  }
  if (["1", "2", "3", "4"].includes(i.college)) {
    return {
      key: "ANNA_UNIV_DEPT",
      nameEn: "Anna University Department College",
      nameTa: "அண்ணா பல்கலைக்கழகத் துறைக் கல்லூரி",
      badgeClass: "type-univ",
    };
  }
  if (i.type === "GOVERNMENT") {
    return {
      key: "GOVERNMENT",
      nameEn: "Government Engineering College",
      nameTa: "அரசுப் பொறியியல் கல்லூரி",
      badgeClass: "type-gov",
    };
  }
  if (i.type === "AIDED") {
    return {
      key: "AIDED",
      nameEn: "Government Aided Engineering College",
      nameTa: "அரசு உதவிபெறும் பொறியியல் கல்லூரி",
      badgeClass: "type-aided",
    };
  }
  if (i.type === "CONSTITUENT") {
    return {
      key: "CONSTITUENT",
      nameEn: "Anna University Constituent College",
      nameTa: "அண்ணா பல்கலைக்கழக உறுப்புக் கல்லூரி",
      badgeClass: "type-constituent",
    };
  }
  if (i.type === "PRIVATE" || i.type === "SFC") {
    return {
      key: "SFC",
      nameEn: "Self Financing Engineering College",
      nameTa: "சுயநிதிப் பொறியியல் கல்லூரி",
      badgeClass: "type-sfc",
    };
  }
  if (i.type === "UNIVERSITY") {
    return {
      key: "CONSTITUENT",
      nameEn: "Anna University Constituent College",
      nameTa: "அண்ணா பல்கலைக்கழக உறுப்புக் கல்லூரி",
      badgeClass: "type-constituent",
    };
  }
  return {
    key: "SFC",
    nameEn: "Self Financing Engineering College",
    nameTa: "சுயநிதிப் பொறியியல் கல்லூரி",
    badgeClass: "type-sfc",
  };
}

function formatCollegeDropdownLabel(code: string, rawName: string): string {
  if (code === "1") return "CEG (Anna University, Guindy)";
  if (code === "2") return "ACTech (Anna University, Chennai)";
  if (code === "3") return "SAP (Anna University, Chennai)";
  if (code === "4") return "MIT (Anna University, Chromepet)";
  if (code === "5") return "FEAT (Annamalai University, Chidambaram)";
  if (code === "5901") return "ACGCET (Govt. Engg. College, Karaikudi)";
  if (code === "2005") return "GCT (Govt. College of Technology, Coimbatore)";
  if (code === "2006") return "PSG Tech, Coimbatore";
  if (code === "2007") return "CIT, Coimbatore";
  if (code === "5008") return "TCE, Madurai";
  const meta = COHORT_300_METADATA[code];
  if (meta) return meta.name.replace(/\bGovernment\b/g, "Govt.");
  return rawName.replace(/\bGovernment\b/g, "Govt.");
}
type PilotView = ReturnType<typeof buildGovernedPilotView>;
type OwnerDirectoryView = Omit<PilotView, "items"> & { items: (Omit<PilotView["items"][number], "profileId"> & { profileId: string | null; metadata?: {field:string;value:string;year:string;url:string;printedPage:string;pdfPage:string}[]; fieldEvidence?: {field:string;url:string;year:string;printedPage:string;pdfPage:string}[] })[] };

/** Internal renderer; request parameters never supply approved records. */
export function renderGovernedPilot(params: URLSearchParams, input: PilotInput = GOVERNED_PILOT, approvedView?: OwnerDirectoryView, familyRegistry: readonly ReviewedFamilyMapping[] = APPROVED_FAMILY_MAPPINGS, baseRoute = "/colleges", options?: { fromAi?: boolean; m9Enabled?: boolean }): string {
 const fromAi = Boolean(options?.fromAi && options?.m9Enabled);
 const route = baseRoute;
 const isColleges = route === "/colleges";
 const usesApprovedDirectory = approvedView !== undefined;
 const data:OwnerDirectoryView = approvedView ?? buildGovernedPilotView(input), items = data.items;
 const approvedFieldsRegistry = usesApprovedDirectory ? loadApprovedCollegeFields() : null;
 const approvedRecord = (collegeCode: string): ApprovedCollegeFields | null => approvedFieldsRegistry?.get(collegeCode) ?? null;
 const en = params.get("lang") === "en", lang = en ? "en" : "ta";
 const t = (ta:string,english:string) => en ? english : ta;
 const requestedView=params.get("view") ?? "home";
 const validViews=new Set(["home","families","family","branches","branch","colleges","college","detail","compare"]);
 const page=validViews.has(requestedView) ? requestedView : "home", family=params.get("family") ?? "", branch=params.get("branch") ?? "", college=params.get("college") ?? "", programme=params.get("programme") ?? "";
 const district=params.get("district") ?? "", type=params.get("type") ?? "", search=(params.get("q") ?? "").trim(), branchSearch=(params.get("bq") ?? "").trim();
 const requestedPicks=params.getAll("pick"), uniquePicks=[...new Set(requestedPicks)];
 const validPicks=uniquePicks.filter(key=>items.some(i=>i.key===key)).slice(0,3);
 const context:Record<string,string>={};
 for(const key of ["family","branch","district","type","q","page"]) { const value=params.get(key); if(value) context[key]=value; }
 const query=(values:Record<string,string>, keepContext=true, picks=validPicks)=>{
  const q=new URLSearchParams({lang,...(fromAi?{from:"ai"}:{}),...(keepContext?context:{}),...values});
  for(const pick of picks)q.append("pick",pick);
  return `${route}?${q.toString()}`;
 };
 const link=(values:Record<string,string>,label:string,keepContext=true,picks=validPicks)=>`<a class="action" href="${esc(query(values,keepContext,picks))}">${esc(label)}</a>`;
 const unknown=t("தெரியவில்லை","Not known");
 const typeName=(value:string|null) => value && types[value] ? t(...types[value]) : unknown;
 const sourceText=(i:(typeof items)[number])=>t(`${i.source.year} பொதுக் கல்விப் பிரிவு; சிறப்புப் பிரிவு கலந்தாய்வுக்கு முந்தைய நிலை.`,`${i.source.year} General Academic; before special-reservation counselling.`);
 const limit=t("இந்தப் பட்டியல் அந்த ஆண்டின் ஒரு நிலையை மட்டும் காட்டுகிறது; இன்றைய கிடைப்பையோ சேர்க்கையையோ உறுதிப்படுத்தாது.","This listing records a stage in the stated year; it does not confirm current availability or admission.");
 const blank=`<p role="status">${isColleges ? t("இந்தத் தேர்வுக்குப் பொருந்தும் கல்லூரிகள் அல்லது படிப்புகள் இல்லை. அனைத்தையும் பார்க்கவும் அல்லது அதிகாரப்பூர்வத் தகவலைச் சரிபார்க்கவும்.","No colleges or programmes match this selection. Show all or check official TNEA information.") : t("இந்த வரையறுக்கப்பட்ட ஆய்வில் காட்ட ஒப்புதல் பெற்ற பதிவு இல்லை. அனைத்தையும் பாருங்கள் அல்லது அதிகாரப்பூர்வத் தகவலைச் சரிபார்க்கவும்.","No display-approved records for this selection in the bounded pilot. Show all or check official information.")}</p>`;
 const resolvedDistrict = (i: (typeof items)[number]): string | null => i.district ?? approvedRecord(i.college)?.district ?? null;
 const resolvedMetadata = (i: (typeof items)[number]) => (i.metadata?.length ? i.metadata : usesApprovedDirectory ? (approvedRecord(i.college)?.metadata ?? []) : []);
 const resolvedFieldEvidence = (i: (typeof items)[number]) => {
  if ("fieldEvidence" in i && i.fieldEvidence?.length) return i.fieldEvidence;
  return usesApprovedDirectory ? (approvedRecord(i.college)?.fieldEvidence ?? []) : [];
 };
 const resolvedOfficialWebsite = (i: (typeof items)[number]) => {
  const rows = resolvedMetadata(i);
  const webRow = rows.find(row => row.field === "website");
  if (!webRow) return null;
  const parsed = parseApprovedOfficialWebsite(webRow.value);
  if (!parsed) return null;
  return { ...parsed, year: webRow.year, url: webRow.url, printedPage: webRow.printedPage, pdfPage: webRow.pdfPage };
 };
 const matching=items.filter(i => {
  if (branch && i.programme !== branch) return false;
  if (college && college !== "all" && i.college !== college) return false;
  const distVal = resolvedDistrict(i);
  if (district && !matchesCollegeDistrictFilter({ code: i.college, district: distVal }, district, type)) {
   return false;
  }
  if (type) {
   const cat = getDoteCategoryForItem(i).key;
   const approvedType = usesApprovedDirectory ? approvedRecord(i.college)?.type ?? null : null;
   const hasVerifiedType = (usesApprovedDirectory && (!!COHORT_300_METADATA[i.college] || !!approvedType)) || !!i.type;
   if (!hasVerifiedType) return false;
   if (!matchesCollegeTypeFilter({ code: i.college, type: i.type ?? approvedType }, cat, type, district)) return false;
  }
  const meta = usesApprovedDirectory ? COHORT_300_METADATA[i.college] : undefined;
  const distText = distVal ?? "";
  const aliasText = (meta?.aliases ?? []).join(" ");
  return matchesSearch((i.collegeName+" "+i.college+" "+i.programmeName+" "+i.programme+(distText?" "+distText:"")+(aliasText?" "+aliasText:"")).toLowerCase(), i.collegeName, search);
 });
 const grouped = new Map<string,typeof items>();
 for(const i of matching) { const group=grouped.get(i.college); if(group)group.push(i);else grouped.set(i.college,[i]); }
 const groups=[...grouped.values()], pageSize=10, requestedPage=Number(params.get("page") ?? "1");
 const pageCount=Math.max(1,Math.ceil(groups.length/pageSize)), pageNumber=Number.isInteger(requestedPage) && requestedPage>0 ? Math.min(requestedPage,pageCount) : 1;
 const visible=groups.slice((pageNumber-1)*pageSize,pageNumber*pageSize);
 const hidden=(name:string,value:string)=>`<input type="hidden" name="${esc(name)}" value="${esc(value)}">`;
 const programmeLabels = [...new Map(items.map(i=>[i.programme,i.programmeName])).entries()];
 const releasedFamilies=buildReleasedFamilies(items,familyRegistry);
 const branchMatches=programmeLabels.filter(([code,name])=>matchesSearch((`${code} ${name}`).toLowerCase(), name, branchSearch));
 const rawDistrictCandidates = items.map(i=>resolvedDistrict(i)).filter((v):v is string=>!!v);
 const districtMap = new Map<string, string>();
 for (const d of rawDistrictCandidates) {
  const key = normalizeCanonicalDistrictKey(d);
  if (!key) continue;
  const normalized = formatCanonicalDistrictDisplay(d);
  if (!districtMap.has(key)) {
   districtMap.set(key, normalized);
  }
 }
 const districtLabels = [...districtMap.values()].sort((a,b)=>a.localeCompare(b));
 const doteCategoryKeys = ["GOVERNMENT", "AIDED", "ANNA_UNIV_DEPT", "ANNAMALAI", "CONSTITUENT", "CENTRAL_GOVT", "SFC"];
 const typeLabels = [
  ...new Set([
   ...items.map(i=>i.type).filter((v):v is string=>!!v && !!types[v]),
   ...doteCategoryKeys,
   "PRIVATE",
   "UNIVERSITY",
  ]),
 ];
 const renderDirectoryCollegeOptions = () => {
  const doteCategories = [
   { key: "GOVERNMENT", ta: "அரசுப் பொறியியல் கல்லூரிகள்", en: "Government Engineering Colleges" },
   { key: "AIDED", ta: "அரசு உதவிபெறும் பொறியியல் கல்லூரிகள்", en: "Government Aided Engineering Colleges" },
   { key: "ANNA_UNIV_DEPT", ta: "அண்ணா பல்கலைக்கழகத் துறைக் கல்லூரிகள்", en: "Anna University Department Colleges" },
   { key: "ANNAMALAI", ta: "அண்ணாமலைப் பல்கலைக்கழகம்", en: "Annamalai University" },
   { key: "CONSTITUENT", ta: "அண்ணா பல்கலைக்கழக உறுப்புக் கல்லூரிகள்", en: "Anna University Constituent Colleges" },
   { key: "CENTRAL_GOVT", ta: "மத்திய அரசு பொறியியல் கல்லூரிகள்", en: "Central Government Colleges" },
   { key: "SFC", ta: "சுயநிதிப் பொறியியல் கல்லூரிகள்", en: "Self Financing Engineering Colleges" },
  ];
  const uniqueCols = new Map<string, { code: string; name: string; district: string; catKey: string }>();
  for (const i of items) {
   if (!uniqueCols.has(i.college)) {
    const dist = resolvedDistrict(i) ?? "";
    const cat = getDoteCategoryForItem(i).key;
    uniqueCols.set(i.college, {
     code: i.college,
     name: formatCollegeDropdownLabel(i.college, i.collegeName),
     district: dist,
     catKey: cat,
    });
   }
  }
  const collegesList = [...uniqueCols.values()].filter(c => {
   if (district && !matchesCollegeDistrictFilter(c, district, type)) return false;
   if (type && !matchesCollegeTypeFilter({ code: c.code, type: c.catKey }, c.catKey, type, district)) return false;
   return true;
  });
  let html = `<option value="">${t("அனைத்துக் கல்லூரிகள் / குறிப்பிட்ட கல்லூரியைத் தேர்வு செய்க", "All Colleges / Select a College")}</option>`;
  for (const cat of doteCategories) {
   const list = collegesList.filter(c => c.catKey === cat.key);
   if (list.length === 0) continue;
   html += `<optgroup label="${esc(t(cat.ta, cat.en))} (${list.length})">`;
   for (const c of list) {
    html += `<option value="${esc(c.code)}"${college === c.code ? " selected" : ""}>[${esc(c.code)}] ${esc(c.name)}${c.district ? ` — ${esc(c.district)}` : ""}</option>`;
   }
   html += `</optgroup>`;
  }
  const otherList = collegesList.filter(c => !doteCategories.some(cat => cat.key === c.catKey));
  if (otherList.length > 0) {
   html += `<optgroup label="${esc(t("இதர கல்லூரிகள்", "Other Listed Colleges"))} (${otherList.length})">`;
   for (const c of otherList) {
    html += `<option value="${esc(c.code)}"${college === c.code ? " selected" : ""}>[${esc(c.code)}] ${esc(c.name)}${c.district ? ` — ${esc(c.district)}` : ""}</option>`;
   }
   html += `</optgroup>`;
  }
  return html;
 };
 const facts=(i:(typeof items)[number])=>`<p>${[[t("கல்லூரிக் குறியீடு","College code"),i.college],...(resolvedDistrict(i)?[[t("மாவட்டம்","District"),resolvedDistrict(i)]]:[]),...(i.type&&types[i.type]?[[t("வகை","Type"),typeName(i.type)]]:[])].map(([label,value])=>`${esc(label!)}: ${esc(value!)}`).join(" · ")}</p>`;
 // Detail pages reuse the eligible projection without enriching records.
 const textLink=(values:Record<string,string>,label:string,keepContext=true)=>`<a class="text-link" href="${esc(query(values,keepContext))}">${esc(label)}</a>`;
 const primary=(values:Record<string,string>,label:string)=>`<a class="action primary" href="${esc(query(values))}">${esc(label)}</a>`;
 const guidance=(label:string,emphasized=false)=>`<a class="${emphasized?"action primary":"text-link"}" href="/journey?step=awareness&amp;lang=${lang}">${esc(label)}</a>`;
 const resolvedTypeName = (i: (typeof items)[number]): string => {
  if (i.type && types[i.type]) return typeName(i.type);
  const approvedType = usesApprovedDirectory ? approvedRecord(i.college)?.type ?? null : null;
  if (approvedType && types[approvedType]) return typeName(approvedType);
  if (usesApprovedDirectory && COHORT_300_METADATA[i.college]) {
   const cat = getDoteCategoryForItem(i);
   return t(cat.nameTa, cat.nameEn);
  }
  return unknown;
 };
 const detailFacts=(i:(typeof items)[number])=>`<dl class="fact-grid"><div><dt>${t("கல்லூரிக் குறியீடு","College code")}</dt><dd>${esc(i.college)}</dd></div><div><dt>${t("மாவட்டம்","District")}</dt><dd>${esc(resolvedDistrict(i) ?? unknown)}</dd></div><div><dt>${t("கல்லூரி வகை","Institution type")}</dt><dd>${esc(resolvedTypeName(i))}</dd></div></dl>`;
 const datedNotice=(i:(typeof items)[number])=>`<p class="source-notice"><strong>${i.source.year} ${t("பட்டியல் பதிவு.","source listing.")}</strong> ${t("தற்போதைய கிடைப்பையோ சேர்க்கையையோ இது உறுதிப்படுத்தாது.","This does not confirm current availability or admission.")}</p>`;
 const evidence=(item:(typeof items)[number], related:typeof items=[item], exact=related.length===1, includeDated=false)=>{
  const colleges=new Set(related.map(row=>row.college)).size, programmes=new Set(related.map(row=>row.programme)).size;
  const scope=exact
   ? `<p>${t("அச்சுப் பக்கம் / PDF பக்கம்","Printed / PDF page")}: ${esc(String(item.source.printed_page ?? unknown))} / ${esc(String(item.source.pdf_page ?? unknown))} · ${item.source.location_status === "VERIFIED" ? t("சரிபார்க்கப்பட்டது","verified") : t("பதிவு செய்யப்பட்டது","recorded")}</p>`
   : `<p>${t("இந்தக் காட்சியின் நிர்வகிக்கப்பட்ட வரம்பு","Governed scope in this view")}: ${related.length} ${t("படிப்புப் பதிவுகள்","offering records")} · ${colleges} ${t(colleges===1?"கல்லூரி":"கல்லூரிகள்",colleges===1?"college":"colleges")} · ${programmes} ${t(programmes===1?"படிப்புக் குறியீடு":"படிப்புக் குறியீடுகள்",programmes===1?"programme code":"programme codes")}.</p><p class="supporting">${t("ஒவ்வொரு படிப்பு விவரப் பக்கத்திலும் அதன் சரியான மூலப் பக்கம் உள்ளது.","Each programme detail page retains its exact source page.")}</p>`;
  const fieldSources=exact ? resolvedFieldEvidence(item).map(f=>`<p>${f.field==="district"?t("மாவட்ட ஆதாரம்","District source"):t("வகை ஆதாரம்","Institution type source")}: ${esc(f.year)} · ${t("அச்சுப் பக்கம் / PDF பக்கம்","Printed / PDF page")} ${esc(f.printedPage || unknown)} / ${esc(f.pdfPage || unknown)} · <a href="${esc(f.url)}">${t("கல்லூரி விவர ஆவணம்","College information booklet")}</a></p>`).join("") : "";
  return `<details class="card evidence"><summary>${exact?t("ஆதாரம் மற்றும் சரியான மூல இடம்","Evidence and exact source location"):t("மூலச் சுருக்கமும் வரம்பும்","Source summary and limits")}</summary>${includeDated?datedNotice(item):""}<p>${esc(sourceText(item))}</p>${scope}<a href="${esc(item.source.url)}">${t("மூல ஆவணத்தைத் திற","Open source document")}</a>${fieldSources}</details>`;
 };
 const metadataLabels:Record<string,readonly [string,string]>={address:["முகவரி","Address"],taluk:["வட்டம்","Taluk"],pincode:["அஞ்சல் குறியீடு","PIN code"],website:["இணையதளம் — ஆவணத்தில் உள்ளபடி","Website — as published"],phone_fax:["தொலைபேசி / தொலைநகல்","Phone / fax"],email:["மின்னஞ்சல்","Email"],autonomous_status:["தன்னாட்சி நிலை","Autonomous status"],minority_status:["சிறுபான்மை நிலை","Minority status"]};
 const renderOfficialSiteBadge = (i:(typeof items)[number]) => {
  const site = resolvedOfficialWebsite(i);
  if (!site) return "";
  if (site.status === "VERIFIED_BOOKLET_URL" && site.href) {
   return `<p class="official-site-row"><a class="official-site-pill" href="${esc(site.href)}" target="_blank" rel="noopener noreferrer">🌐 ${t("கல்லூரி இணையதளம்","Institution website")}: ${esc(site.display)} ↗</a> <span class="supporting">(${t("2026 TNEA ஆவணத்தில் பதிவு","Recorded in 2026 TNEA booklet")})</span></p>`;
  }
  return "";
 };
 const renderDistrictHoldNotice = (i:(typeof items)[number]) => {
  const rec = usesApprovedDirectory ? approvedRecord(i.college) : null;
  if (!rec || !rec.districtHeld || resolvedDistrict(i)) return "";
  return `<p class="verification-gap-note"><strong>${t("மாவட்டம் / சில விவரங்கள் மதிப்பாய்வில் உள்ளன:","District / select profile fields remain under review:")}</strong> ${t("2026 மூல ஆவணங்களில் முரண்பாடு அல்லது முந்தைய ஆண்டுத் தகவல் உள்ளதால் உறுதிப்படுத்தப்படாத தகவல் ஊகிக்கப்படாமல் 'தெரியவில்லை' என வைக்கப்பட்டுள்ளது. அதிகாரப்பூர்வ TNEA ஆவணத்தில் சரிபார்க்கவும்.","Because source documents conflict or reference previous-year records, unconfirmed fields stay marked \"Not known\" rather than guessed. Verify against official TNEA notices.")}</p>`;
 };
 const renderMetadataWebsiteValue = (value: string | undefined) => {
  if (value === undefined) return esc(unknown);
  const parsed = parseApprovedOfficialWebsite(value);
  if (parsed?.status === "VERIFIED_BOOKLET_URL" && parsed.href) {
   return `<a class="official-site-link" href="${esc(parsed.href)}" target="_blank" rel="noopener noreferrer">${esc(parsed.display)} ↗</a>`;
  }
  if (parsed?.status === "MULTI_URL_UNSPLIT") {
   return `${esc(value)} <span class="supporting">(${t("பட்டியலில் இரு முகவரிகள் சேர்ந்துள்ளன — தனித்தனியே சரிபார்க்கவும்","Multiple addresses listed together — verify directly")})</span>`;
  }
  if (parsed?.status === "MALFORMED_SOURCE_STRING") {
   return `${esc(value)} <span class="supporting">(${t("ஆவண முகவரி வடிவமைப்பில் பிழை — TNEA இணையதளத்தில் சரிபார்க்கவும்","Source string formatting issue — verify on TNEA portal")})</span>`;
  }
  return esc(value);
 };
 const metadataPanel=(i:(typeof items)[number])=>{
  const rows=resolvedMetadata(i);
  if(!rows.length){
   return `<section class="card verification-gap-box" aria-labelledby="profile-held-heading"><h2 id="profile-held-heading">${t("கல்லூரி சுயவிவர விவரங்கள் மதிப்பாய்வில் உள்ளன","Additional directory profile under review")}</h2><p>${t("2026 TNEA கல்லூரி விவரப் புத்தகத்தின் முகவரி மற்றும் தொடர்புத் தகவல்கள் இக்கல்லூரிக்கு இன்னும் மதிப்பாய்வில் (Held) உள்ளதால் உறுதிப்படுத்தப்படாத விவரங்கள் இங்கு காட்டப்படவில்லை.","Address and contact fields from the 2026 TNEA college booklet remain under review (held) for this institution, so unconfirmed profile details are withheld rather than guessed.")}</p><p class="supporting">${t(`உங்கள் 4 இலக்க TNEA குறியீட்டை (${esc(i.college)}) அதிகாரப்பூர்வ TNEA தளத்தில் சரிபார்க்கவும்:`,`Check your 4-digit TNEA code (${esc(i.college)}) on the official TNEA portal:`)} <a href="https://www.tneaonline.org/" target="_blank" rel="noopener noreferrer">tneaonline.org ↗</a></p></section>`;
  }
  const fieldGrid=Object.entries(metadataLabels).map(([field,label])=>{
   const f=rows.find(row=>row.field===field);
   const value=f?.value;
   const formatted=field==="website" ? renderMetadataWebsiteValue(value) : esc(value===undefined ? unknown : ["autonomous_status","minority_status"].includes(field) ? value==="Yes"?t("ஆம்","Yes"):value==="No"?t("இல்லை","No"):value : value);
   const spanCls=field==="address" ? " meta-item-full" : "";
   return `<div class="meta-compact-item${spanCls}"><dt>${t(...label)}</dt><dd>${formatted}</dd></div>`;
  }).join("");
  return `<section class="card college-metadata" id="college-metadata" aria-labelledby="college-meta-heading"><div class="college-meta-head"><h2 id="college-meta-heading">${t("முகவரி & கல்லூரி விவரங்கள்","Address & college details")}</h2></div><dl class="meta-compact-grid">${fieldGrid}</dl><details class="meta-sources-drawer"><summary>${t("இந்த விவரங்களின் ஆதாரம்","Sources for these details")}</summary><div class="data-notes-body"><p class="supporting">${t("2026 கல்லூரி விவர ஆவணத்தில் உள்ள தகவல்; தற்போதைய நிலையைச் சரிபார்க்கவும்.","As recorded in the 2026 college booklet; check the current details.")}</p>${rows.map(f=>`<p>${t(...metadataLabels[f.field])}: ${esc(f.year)} · ${t("அச்சுப் பக்கம் / PDF பக்கம்","Printed / PDF page")} ${esc(f.printedPage)} / ${esc(f.pdfPage)} · <a href="${esc(f.url)}#page=${esc(f.pdfPage)}">${t("ஆவணம்","Source")}</a></p>`).join("")}</div></details></section>`;
 };
 const renderStudentVerificationGuide=(i:(typeof items)[number], opts?:{readonly includeBranchHint?: boolean})=>{
  const site = resolvedOfficialWebsite(i);
  const hasVerifiedSite = site?.status === "VERIFIED_BOOKLET_URL" && !!site.href;
  const knownSummary = t(
   `இங்கு சரிபார்க்கப்பட்டது: TNEA குறியீடு ${esc(i.college)}, 2026 பட்டியல் படிப்புகள்${resolvedDistrict(i) ? `, மாவட்டம் (${esc(resolvedDistrict(i)!)})` : ""}${hasVerifiedSite ? ", மற்றும் 2026 ஆவண இணையதளம்" : ""}.`,
   `Verified here: TNEA code ${esc(i.college)}, 2026 matrix programmes${resolvedDistrict(i) ? `, district (${esc(resolvedDistrict(i)!)})` : ""}${hasVerifiedSite ? ", and 2026 booklet website" : ""}.`
  );
  const unknownNotice = t(
   "இங்கு தெரியாதவை / உறுதிப்படுத்தப்படாதவை: வேலைவாய்ப்பு (Placements), ஆய்வகத் தரம் (Labs), இண்டர்ன்ஷிப், விடுதி வசதி மற்றும் கட்டணம் ஆகியவை TNEA பட்டியல் தரவில் இல்லை — கீழே உள்ள வழிகளில் நீங்களே சரிபாருங்கள்:",
   "Not included or confirmed here: Placements, lab equipment, internships, hostel rules, and current fee totals are not part of TNEA listing records — verify them directly using these checks:"
  );
  const webCheckLi = hasVerifiedSite
   ? `<li><strong>${t("கல்லூரி குறியீடு & துறைப் பக்கங்கள்:","College code & department pages:")}</strong> ${t(`TNEA-வில் குறியீடு ${esc(i.college)}-ஐ உறுதிப்படுத்தி,`,`Confirm code ${esc(i.college)} in TNEA, then open`)} <a href="${esc(site!.href!)}" target="_blank" rel="noopener noreferrer">${esc(site!.display)} ↗</a> ${t("தளத்தில் Academics / Departments மற்றும் Mandatory Disclosure பகுதிகளைப் பார்க்கவும்.","for Academics / Departments and Mandatory Disclosure.")}</li>`
   : `<li><strong>${t("கல்லூரி குறியீடு & அதிகாரப்பூர்வ தளம்:","College code & official portal:")}</strong> ${t(`சரியான 4 இலக்க குறியீடு (${esc(i.college)}) கொண்டு `,`Match the exact 4-digit code (${esc(i.college)}) on `)}<a href="https://www.tneaonline.org/" target="_blank" rel="noopener noreferrer">tneaonline.org ↗</a> ${t("வழியாகச் சரிபார்க்கவும் (ஒரே பெயர் கொண்ட கல்லூரிகளைக் குழப்ப வேண்டாம்).","(to avoid look-alike institution mix-ups).")}</li>`;
  const branchCheckNote = opts?.includeBranchHint && i.profile
   ? `<li><strong>${t("பாடப்பிரிவு விவரம்:","Branch exploration:")}</strong> <a class="text-link" href="${esc(query({view:"branch",branch:i.programme}))}">${t("பொதுப் பாடப்பிரிவுத் தகவலைப் பார்","Inspect general branch overview")}</a></li>`
   : "";
  return `<section class="card verification-guide" aria-labelledby="verify-guide-heading"><h2 id="verify-guide-heading">${t("சரிபார்க்கப்பட்ட தகவலும் நீங்களே பார்க்க வேண்டியவையும்","Verified facts vs. what to verify directly")}</h2><p class="verify-known-summary">${knownSummary}</p><p class="supporting">${unknownNotice}</p><ul class="check-prompts">${webCheckLi}${branchCheckNote}<li><strong>${t("ஆய்வகங்கள் & பாடத்திட்டம் (Labs & Syllabus):","Laboratories & syllabus:")}</strong> ${t("தேர்வு செய்த பிரிவுக்கு தனி ஆய்வகங்கள், கணினி/செய்முறை வசதிகள், NBA நிலை மற்றும் தற்போதைய அண்ணா பல்கலை / தன்னாட்சி பாடத்திட்டம் உள்ளதா எனப் பார்க்கவும்.","Check department lab lists, computing/workshop equipment, NBA status, and current Anna University / autonomous syllabus.")}</li><li><strong>${t("இண்டர்ன்ஷிப் & திட்டப் பயிற்சி (Internships):","Internships & practical projects:")}</strong> ${t("இறுதியாண்டுகளுக்கு முன் தொழிற்சாலைப் பயிற்சி, திட்டப் பணிகள் மற்றும் திறன் பயிற்சிகளுக்குத் துறை ஆதரவு உள்ளதா எனக் கேட்கவும்.","Ask if credit-bearing internships, industry workshops, and semester projects are supported.")}</li><li><strong>${t("வேலைவாய்ப்பு — சரியான கேள்விகள் (Placements):","Placements — year & branch specifics:")}</strong> ${t("சுவரொட்டிகள் அல்லது பொது % நம்பாமல், அந்தக் குறிப்பிட்ட பிரிவின் (Branch & Year) தகுதி பெற்றோர் எத்தனை பேர், வேலை கிடைத்தோர் எத்தனை பேர் மற்றும் சராசரி சம்பளம் (Median salary) விவரத்தைக் கேட்கவும்.","Look beyond posters or overall percentages; ask for the year-wise & branch-wise eligible count, placed count, median pay, and role types.")}</li><li><strong>${t("விடுதி, பேருந்து & மொத்தக் கட்டணம் (Hostel & Fees):","Hostel, transport & total cost:")}</strong> ${t("கல்விக் கட்டணம், விடுதி/உணவுக் கட்டணம், பேருந்து வசதி மற்றும் 7.5% / முதல் பட்டதாரி / தமிழ் புதல்வன் / புதுமைப் பெண் / PMSS சலுகைகள் பொருந்துமா என அதிகாரப்பூர்வ அறிவிப்பில் உறுதி செய்யவும்.","Confirm tuition + special fees, hostel/mess rules, bus routes, and TN govt fee support (7.5%, First Graduate, Tamil Pudhalvan / Pudhumai Penn, PMSS) in official notices.")}</li></ul></section>`;
 };
 const clearFilters=()=>link({view:"colleges",...(branch?{branch}:{})},t("தேடல் மற்றும் வடிகட்டிகளை நீக்கு","Clear search and filters"),false,validPicks);
 const totalCollegesCount = new Set(items.map(i=>i.college)).size;
 const verifiedDistrictColleges = new Set(items.filter(i=>!!resolvedDistrict(i)).map(i=>i.college)).size;
 const sparseMeta = isColleges && totalCollegesCount > 20 && verifiedDistrictColleges < totalCollegesCount / 2;
 const filterSummary = sparseMeta
  ? t("மாவட்டம் / வகை வடிகட்டிகள் (குறைந்த அளவு தரவு)","District / type filters (limited verified coverage)")
  : t("மாவட்டம் / வகை வடிகட்டிகள்","District / type filters");
 const sparseMetaNote = sparseMeta
  ? `<p class="supporting filter-note">${filterSummary} · ${t("தற்போது சில கல்லூரிகளுக்கு மட்டுமே மாவட்டம் மற்றும் வகை அதிகாரப்பூர்வமாகச் சரிபார்க்கப்பட்டுள்ளன. பெயர் அல்லது குறியீடு தேடலையும் பயன்படுத்தலாம்.","District and college type are currently verified for a subset of colleges. You can also search by name or code.")}</p>`
  : "";
 const collegeDropdown = usesApprovedDirectory
  ? `<details class="filter-full filter-college-drawer"${college && college !== "all" ? " open" : ""} style="margin-top:.25rem;"><summary style="font-size:.86rem;font-weight:650;color:#0f766e;cursor:pointer;min-height:36px;display:inline-flex;align-items:center;">${t("குறிப்பிட்ட கல்லூரியைத் தேர்வு செய்ய (விருப்பம்)","Pick a specific college (optional)")}</summary><div style="margin-top:.35rem;"><label for="college-select">${t("குறிப்பிட்ட கல்லூரி","Specific college")}</label><select id="college-select" name="college" class="light-select" style="width:100%;" onchange="this.form.submit()" aria-label="${t("குறிப்பிட்ட கல்லூரி","Specific college")}">${renderDirectoryCollegeOptions()}</select></div></details>`
  : "";
 const filterForm=(showInlineClear=true)=>`<form method="get" action="${route}" class="card filters filter-form-light">${hidden("lang",lang)}${hidden("view","colleges")}${hidden("searched","1")}${branch?hidden("branch",branch):""}${validPicks.map(p=>hidden("pick",p)).join("")}<div class="filter-search"><label for="college-search">${t("கல்லூரி அல்லது படிப்பு தேடல்","Search college or programme")}</label><div class="search-row"><input id="college-search" name="q" type="search" aria-label="${t("கல்லூரி அல்லது படிப்பு தேடல்","Search college or programme")}" value="${esc(search)}" placeholder="${t("எ.கா. CEG, PSG, GCT, CSE","e.g. CEG, PSG, GCT, CSE")}"><button type="submit" class="search-submit" aria-label="${t("கல்லூரிகளைத் தேடு","Search colleges")}">${t("தேடு","Search")}</button></div></div><div class="filter-grid" style="margin: 0.5rem 0;"><div><label for="type-filter">${t("கல்லூரி வகை","College type")}</label><select id="type-filter" name="type" class="light-select" onchange="this.form.submit()" aria-label="${t("கல்லூரி வகை","College type")}"><option value="">${t("அனைத்து வகைகள்","All types")}</option><option value="GOVERNMENT"${type==="GOVERNMENT"?" selected":""}>${t("அரசு","Government")}</option><option value="AIDED"${type==="AIDED"?" selected":""}>${t("அரசு உதவிபெறும்","Govt Aided")}</option><option value="ANNA_UNIV_DEPT"${type==="ANNA_UNIV_DEPT"?" selected":""}>${t("அண்ணா பல்கலை.","Anna Univ Dept")}</option><option value="ANNAMALAI"${type==="ANNAMALAI"?" selected":""}>${t("அண்ணாமலைப் பல்கலை","Annamalai Univ")}</option><option value="CONSTITUENT"${type==="CONSTITUENT"?" selected":""}>${t("உறுப்புக் கல்லூரி","Constituent")}</option><option value="CENTRAL_GOVT"${type==="CENTRAL_GOVT"?" selected":""}>${t("மத்திய அரசு","Central Govt")}</option><option value="SFC"${type==="SFC"||type==="PRIVATE"?" selected":""}>${t("தனியார் / சுயநிதி","Private / Self-Financing")}</option>${type==="UNIVERSITY"?`<option value="UNIVERSITY" selected>${t("பல்கலைக்கழக வளாகம்","University")}</option>`:""}${type==="PRIVATE"?`<option value="PRIVATE" selected>${t("தனியார் / சுயநிதி","Private / Self-Financing")}</option>`:""}</select></div><div><label for="district-filter">${t("மாவட்டம்","District")}</label><select id="district-filter" name="district" class="light-select" onchange="this.form.submit()" aria-label="${t("மாவட்டம்","District")}"><option value="">${t("அனைத்து மாவட்டங்கள்","All districts")}</option>${districtLabels.map(d=>`<option value="${esc(d)}"${normalizeCanonicalDistrictKey(d)===normalizeCanonicalDistrictKey(district)?" selected":""}>${esc(d)}</option>`).join("")}</select></div>${collegeDropdown}</div>${showInlineClear&&(search||district||type||college)?`<div class="filter-actions">${clearFilters()}</div>`:""}</form>`;
 const releasedProfileIds = new Set([
  ...items.filter(i=>i.profile).map(i=>i.programme),
  ...(usesApprovedDirectory ? APPROVED_BRANCH_COPY.filter(isReleasedBranchCopy).map(p=>p.id) : []),
 ]);
 const getBranchIcon = (code: string, name: string): string => {
  const n = name.toUpperCase();
  const c = code.toUpperCase();
  if (c === "CS" || c === "IT" || c === "AD" || c === "AM" || c === "AI" || /COMPUTER|INFORMATION|DATA|SOFTWARE|ARTIFICIAL|CYBER/i.test(n)) {
   return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`;
  }
  if (c === "EC" || c === "EE" || c === "EI" || /ELECTRONIC|ELECTRICAL|INSTRUMENT|COMMUNICATION/i.test(n)) {
   return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`;
  }
  if (c === "ME" || c === "AU" || c === "PR" || c === "MF" || c === "MN" || /MECHANICAL|AUTOMOBILE|MANUFACTURING|PRODUCTION|MECHATRONIC|ROBOTIC/i.test(n)) {
   return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`;
  }
  if (c === "CE" || c === "AR" || /CIVIL|ARCHITECT|STRUCTUR|ENVIRONMENT|CONSTRUCTION/i.test(n)) {
   return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2" ry="2"/><line x1="9" y1="22" x2="9" y2="2"/><line x1="15" y1="22" x2="15" y2="2"/><line x1="4" y1="12" x2="20" y2="12"/></svg>`;
  }
  if (c === "CH" || c === "BT" || c === "FT" || /CHEMIC|BIOTECH|BIO MEDICAL|BIO|FOOD|PHARM|POLYMER|TEXTILE|PLASTIC/i.test(n)) {
   return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2v7.31L4.1 19.46A2 2 0 0 0 5.76 22h12.48a2 2 0 0 0 1.66-2.54L14 9.31V2h-4z"/><line x1="8.5" y1="2" x2="15.5" y2="2"/></svg>`;
  }
  return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>`;
 };
 const formatBranchItem = (code: string, name: string) => {
  const tags: string[] = [];
  if (/\(SS\)/i.test(name)) tags.push(`<span class="branch-tag">${t("சுயநிதிப் பிரிவு (SS)","Self-Supporting (SS)")}</span>`);
  if (/\(TAMIL(?:\s+MEDIUM)?\)/i.test(name)) tags.push(`<span class="branch-tag">${t("தமிழ் வழி","Tamil Medium")}</span>`);
  if (releasedProfileIds.has(code)) tags.push(`<span class="branch-tag branch-tag-explained">${t("விளக்கம் உள்ளது","Explained")}</span>`);
  const typoHint = /BUSSINESS|ENGINEEIRNG|STRUCTUTURAL/i.test(name)
   ? ` <span class="supporting typo-hint">(${t("தெளிவான பெயர்","Readable name")}: ${esc(name.replaceAll("BUSSINESS","BUSINESS").replaceAll("ENGINEEIRNG","ENGINEERING ").replaceAll("STRUCTUTURAL","STRUCTURAL"))})</span>`
   : "";
  return `<a class="branch-card-row" href="${esc(query({view:"branch",branch:code}))}"><div class="branch-card-icon">${getBranchIcon(code, name)}</div><div class="branch-card-content"><div class="branch-card-top"><strong class="branch-card-name">${esc(name)} (${esc(code)})</strong></div>${tags.length ? `<div class="branch-card-tags">${tags.join(" ")}</div>` : ""}${typoHint}</div><span class="branch-card-arrow">→</span></a>`;
 };
 const scopeBanner = `<div class="card scope-banner"><p><strong>${t("மதிப்பெண்கள் இன்றி கல்லூரிகளை ஆராயலாம்:","Explore colleges without cutoff marks:")}</strong> ${t("2026 TNEA மூலப் பட்டியல் அடிப்படையில் கல்லூரிகளையும் படிப்புகளையும் இங்கு பெயர், குறியீடு, மாவட்டம் அல்லது வகையால் தேடலாம் (இப்போதே கல்லூரியையோ படிப்பையோ தேர்ந்தெடுக்க வேண்டியதில்லை). கடந்த ஆண்டு கட்-ஆஃப் ஒப்பீட்டுடன் திட்டமிட விரும்பினால், ","Search 2026 listed colleges and programmes here by name, code, district or type without cutoff marks (no need to choose yet). If you wish to compare with historical cutoffs, visit the ")}<a href="/m5-guidance?lang=${lang}">${t("விருப்பப் பட்டியல் பக்கத்தைப்","Choice Planner")}</a>${t(" பயன்படுத்தலாம்."," page.")}</p></div>`;
 const doteOfficialGuide = `<details class="card beginner-guide dote-guide"><summary>${t("தமிழ்நாடு தொழில்நுட்பக் கல்வி இயக்ககம் (DOTE) கல்லூரி வகைப்பாடு — அதிகாரப்பூர்வ வழிகாட்டி","Directorate of Technical Education (DOTE) College Categories — Official Guide")}</summary><p class="supporting">${t("தமிழ்நாடு தொழில்நுட்பக் கல்வி இயக்ககத்தின் (DOTE) அதிகாரப்பூர்வ வகைப்பாட்டின்படி கல்லூரிகள் கீழ்க்கண்ட பிரிவுகளாகப் பிரிக்கப்பட்டுள்ளன (ஆதாரம்: <a href=\"https://dte.tn.gov.in/\" target=\"_blank\" rel=\"noreferrer\">dte.tn.gov.in</a>):","As classified by the Directorate of Technical Education (DOTE), Government of Tamil Nadu (Source: <a href=\"https://dte.tn.gov.in/\" target=\"_blank\" rel=\"noreferrer\">dte.tn.gov.in</a>):")}</p><ul class="guide-list"><li><strong>${t("அரசுப் பொறியியல் கல்லூரிகள் (Government Engineering Colleges):","Government Engineering Colleges:")}</strong> ${t("தமிழக அரசால் நேரடியாக நடத்தப்படும் 11 பொறியியல் கல்லூரிகள் (எ.கா. GCT 2005, Bargur 2603, ACGCET 5901). குறைந்த கல்விக் கட்டணம்.","11 institutions run directly by the Government of Tamil Nadu (e.g. GCT 2005, Bargur 2603, ACGCET 5901). Lowest tuition fees.")}</li><li><strong>${t("அரசு உதவிபெறும் பொறியியல் கல்லூரிகள் (Government Aided Engineering Colleges):","Government Aided Engineering Colleges:")}</strong> ${t("தமிழக அரசின் மானியம் பெறும் 3 பொறியியல் கல்லூரிகள் (PSG Tech 2006, CIT 2007, TCE 5008). இவற்றில் அரசு உதவிபெறும் இடங்களும் சுயநிதிப் (SS) பிரிவுகளும் உள்ளன.","3 state grant-in-aid engineering institutions (PSG Tech 2006, CIT 2007, TCE 5008) offering both aided and self-supporting (SS) seats.")}</li><li><strong>${t("அண்ணா பல்கலைக்கழகத் துறைக் கல்லூரிகள் (Anna University Department Colleges):","Anna University Department Colleges:")}</strong> ${t("அண்ணா பல்கலைக்கழகத்தின் நேரடி 4 வளாகக் கல்லூரிகள் (CEG 1, ACTech 2, SAP 3, MIT 4).","4 direct university department campuses of Anna University (CEG 1, ACTech 2, SAP 3, MIT 4).")}</li><li><strong>${t("அண்ணாமலைப் பல்கலைக்கழகம் (Annamalai University):","Annamalai University:")}</strong> ${t("சிதம்பரத்தில் உள்ள அண்ணாமலைப் பல்கலைக்கழகப் பொறியியல் மற்றும் தொழில்நுட்பப் புலம் (FEAT 5).","Faculty of Engineering & Technology, Annamalai University, Chidambaram (FEAT 5).")}</li><li><strong>${t("அண்ணா பல்கலைக்கழக உறுப்புக் கல்லூரிகள் (Anna University Constituent Colleges):","Anna University Constituent Colleges:")}</strong> ${t("தமிழகத்தின் பல்வேறு மாவட்டங்களில் இயங்கும் அண்ணா பல்கலைக்கழகத்தின் 16 உறுப்புக் கல்லூரிகள் (UCE ஆரணி, திண்டிவனம், திருச்சி, திருக்குவளை, நாகர்கோவில் போன்றவை).","16 constituent engineering campuses of Anna University located across districts (UCE Arni, Tindivanam, Trichy, Thirukkuvalai, Nagercoil, etc.).")}</li><li><strong>${t("மத்திய அரசு பொறியியல் கல்லூரிகள் (Central Government Colleges):","Central Government Colleges:")}</strong> ${t("மத்திய அரசால் நிர்வகிக்கப்படும் நிறுவனங்கள் (CIPET, IIHT போன்றவை).","Centrally administered institutions (CIPET, IIHT, etc.).")}</li><li><strong>${t("சுயநிதிப் பொறியியல் கல்லூரிகள் (Self Financing Engineering Colleges):","Self Financing Engineering Colleges:")}</strong> ${t("தனியார் அறக்கட்டளைகளால் நிர்வகிக்கப்பட்டு அண்ணா பல்கலைக்கழகத்துடன் இணைக்கப்பட்ட கல்லூரிகள் (தன்னாட்சி / தன்னாட்சி அல்லாதவை). இவற்றில் TNEA அரசு ஒதுக்கீட்டு இடங்கள் உண்டு.","Colleges managed by private trusts affiliated with Anna University (Autonomous and Non-Autonomous), offering TNEA government quota seats.")}</li></ul><p class="supporting">${t("அனைத்து வகைப்பாடுகளும் மாணவர்களின் வெளிப்படையான புரிதலுக்காக மட்டுமே; எந்தக் கல்லூரியும் தானாகத் தரவரிசைப்படுத்தப்படவில்லை.","Classifications are for student informational clarity only; no college is ranked or recommended.")}</p></details>`;
 const beginnerGuides = doteOfficialGuide + `<details class="card beginner-guide"><summary>${t("கல்லூரி வகைகள்: அரசு, உதவி பெறும், சுயநிதி, தன்னாட்சி, (SS) — எளிய விளக்கம்","College types: Government, Aided, Self-Financing, Autonomous, and (SS) explained")}</summary><ul class="guide-list"><li><strong>${t("அரசு கல்லூரிகள் (Government):","Government colleges:")}</strong> ${t("தமிழ்நாடு அரசால் நடத்தப்படும் பொறியியல் கல்லூரிகள்.","Engineering colleges run directly by the Government of Tamil Nadu.")}</li><li><strong>${t("அரசு உதவி பெறும் கல்லூரிகள் (Government-aided):","Government-aided colleges:")}</strong> ${t("அரசு நிதியுதவி பெறும் சில படிப்புகளைக் கொண்ட நிறுவனங்கள். ஒரே கல்லூரியில் அரசு உதவி பெறும் படிப்புகளும் சுயநிதிப் (SS) படிப்புகளும் தனித்தனியாக இருக்கலாம்.","Institutions receiving government grant-in-aid for specific programmes. The same campus may offer aided and Self-Supporting (SS) programmes separately.")}</li><li><strong>${t("தனியார் / சுயநிதி கல்லூரிகள் (Private / Self-financing):","Private / self-financing colleges:")}</strong> ${t("தனியார் அறக்கட்டளைகளால் நடத்தப்படும் கல்லூரிகள்; இவற்றில் TNEA அரசு ஒதுக்கீடு இடங்களும் நிர்வாக ஒதுக்கீடு இடங்களும் இருக்கும்.","Colleges run by private trusts, offering both TNEA government-quota seats and management-quota seats.")}</li><li><strong>${t("பல்கலைக்கழக / உறுப்புக் கல்லூரிகள் (University / Constituent):","University / constituent colleges:")}</strong> ${t("அண்ணா பல்கலைக்கழக வளாகங்கள் மற்றும் உறுப்புப் பொறியியல் கல்லூரிகள்.","Anna University campuses and constituent engineering colleges.")}</li><li><strong>${t("தன்னாட்சி (Autonomous) vs இணைப்பு (Affiliated):","Autonomous vs. Affiliated:")}</strong> ${t("தன்னாட்சி கல்லூரிகள் தங்கள் பாடத்திட்டத்தையும் தேர்வுகளையும் பல்கலைக்கழக விதிகளுக்குள் அமைக்கும்; இணைப்பு கல்லூரிகள் அண்ணா பல்கலைக்கழகத்தின் பொதுப் பாடத்திட்டத்தையும் தேர்வுகளையும் பின்பற்றும்.","Autonomous colleges design their own curriculum and exams under university regulations; affiliated colleges follow Anna University's common curriculum and exams.")}</li><li><strong>${t("சுயநிதிப் பிரிவு (SS — Self-Supporting):","Self-Supporting (SS) programmes:")}</strong> ${t("அரசு / உதவி பெறும் / பல்கலைக்கழக வளாகங்களில் சுயநிதி முறையில் நடத்தப்படும் பாடப்பிரிவுகள். இவற்றின் கட்டணம் வழக்கமான அரசு உதவி பெறும் பிரிவிலிருந்து மாறுபடலாம்.","Programmes run on a self-supporting fee basis within government, aided, or university campuses. Fees may differ from regular aided programmes.")}</li></ul><p class="supporting">${t("கட்டணம், விடுதி மற்றும் வசதிகள் கல்லூரிக்கு கல்லூரி மாறுபடும் — அதிகாரப்பூர்வ TNEA மற்றும் கல்லூரி அறிவிப்பில் சரிபார்க்கவும். இங்கு எந்த வகையும் \"சிறந்தது\" என்று தரவரிசைப்படுத்தப்படவில்லை.","Fees, hostel, and facilities vary by institution — check official TNEA and college notices. No college type is ranked as \"best\" here.")}</p></details><details class="card beginner-guide"><summary>${t("கல்லூரி, பாடப்பிரிவு, இடம் — எப்படி ஒப்பிட்டு யோசிப்பது?","College, branch, or location — how to think through trade-offs")}</summary><p>${t("பல மாணவர்களும் பெற்றோர்களும் கேட்கும் கேள்வி: \"நல்ல கல்லூரியா, பிடித்த பாடப்பிரிவா, ஊருக்கு அருகிலா?\" இதற்கு ஒரே சரியான விடை இல்லை. கீழே உள்ளவற்றை குடும்பத்துடன் சேர்ந்து யோசியுங்கள்:","Many students and parents ask: \"Should I prioritize the college, the branch, or the location?\" There is no single right answer. Reflect together on:")}</p><ul class="guide-list"><li><strong>${t("ஆர்வமும் பாடப்பிரிவும்:","Interest & branch:")}</strong> ${t("அடுத்த 4 ஆண்டுகள் எந்தப் பாடங்களை ஆர்வத்துடன் படிக்க முடியும்?","Which subjects can you stay engaged with for the next 4 years?")}</li><li><strong>${t("கல்லூரியும் கற்றல் சூழலும்:","College & learning environment:")}</strong> ${t("பாடத்திட்டம், ஆய்வக வசதி, கற்றல் ஆதரவு ஆகியவற்றை அதிகாரப்பூர்வத் தகவல்களில் சரிபாருங்கள்.","Check official information on curriculum, labs, and learning support.")}</li><li><strong>${t("இடம், பயண தூரம் மற்றும் விடுதி:","Location, travel & hostel:")}</strong> ${t("தினசரி பயணம் செய்ய முடியுமா அல்லது விடுதியில் தங்க முடியுமா?","Is daily commute practical, or is hostel stay manageable?")}</li><li><strong>${t("கட்டணமும் குடும்பச் சூழலும்:","Fees & family constraints:")}</strong> ${t("கல்விக் கட்டணம், விடுதிக் கட்டணம், அரசு உதவித்தொகை (முதல் பட்டதாரி, PMSS, 7.5% போன்றவை) ஆகியவற்றைக் கணக்கில் கொள்ளுங்கள்.","Factor in tuition, hostel costs, and eligible government fee support (First Graduate, PMSS, 7.5%, etc.).")}</li><li><strong>${t("எதிர்காலத் திசை:","Future direction:")}</strong> ${t("வேலைவாய்ப்பு, மேற்படிப்பு அல்லது திறன் மேம்பாட்டுக்கு இந்தப் பிரிவு எப்படி உதவும்?","How does this field support your post-college work or further-study plans?")}</li></ul><p class="supporting">${t("இந்த வழிகாட்டி எந்தக் கல்லூரியையும் தானாகத் தேர்ந்தெடுக்காது; இறுதி முடிவும் விருப்ப வரிசையும் முழுமையாக உங்களுடையதே.","This guide never auto-ranks colleges; the final decision and preference order remain entirely yours.")}</p></details>`;
 const groupCard=(group:typeof items)=>{
   const first=group[0];
   const doteCat = getDoteCategoryForItem(first);
   const hasVerifiedCat = !!COHORT_300_METADATA[first.college] || !!first.type;
   const doteBadge = hasVerifiedCat ? `<span class="badge ${doteCat.badgeClass}">${esc(t(doteCat.nameTa, doteCat.nameEn))}</span>` : "";
   const codeChip = `<span class="meta-chip chip-code"><span>${t("குறியீடு: ","Code: ")}<strong>${esc(first.college)}</strong></span></span>`;
   const distVal = resolvedDistrict(first);
   const districtChip = distVal ? `<span class="meta-chip chip-district"><span>${t("மாவட்டம்: ","District: ")}${esc(distVal)}</span></span>` : "";
   const sortedGroup = search && !branch
    ? [...group].sort((a,b) => {
       const am = matchesSearch(`${a.programme} ${a.programmeName}`.toLowerCase(), a.programmeName, search) ? 0 : 1;
       const bm = matchesSearch(`${b.programme} ${b.programmeName}`.toLowerCase(), b.programmeName, search) ? 0 : 1;
       return am - bm;
      })
    : group;
   const options=sortedGroup.map(i=>`<li><span class="pick-prog-name">${esc(i.programmeName)} (${esc(i.programme)})</span> ${validPicks.includes(i.key)?`<a class="pick-toggle is-selected" href="${esc(query({view:"colleges"},true,validPicks.filter(p=>p!==i.key)))}">✓ ${t("தேர்ந்தெடுத்தது · நீக்கு","Selected · Remove")}</a>`:validPicks.length<3?`<a class="pick-toggle" href="${esc(query({view:"colleges"},true,[...validPicks,i.key]))}">+ ${t("ஒப்பீட்டில் சேர்","Add to compare")}</a>`:""}</li>`).join("");
   const compareChoice=sortedGroup.length===1 ? validPicks.includes(first.key)
    ? `<a class="pick-toggle is-selected" href="${esc(query({view:"colleges"},true,validPicks.filter(p=>p!==first.key)))}">✓ ${t("ஒப்பீட்டில் உள்ளது · நீக்கு","In comparison · Remove")}</a>`
    : validPicks.length<3 ? `<a class="pick-toggle" href="${esc(query({view:"colleges"},true,[...validPicks,first.key]))}">+ ${t("ஒப்பீட்டில் சேர்","Add to comparison")}</a>` : ""
    : `<details class="card-compare-picker"><summary>${t("ஒப்பீட்டுக்குப் படிப்பைத் தேர்ந்தெடு","Select a programme to compare")}</summary><ul class="pick-prog-list">${options}</ul></details>`;
   const matchInfo = branch ? `<p class="result-card-branch">${t("தேர்ந்தெடுத்த படிப்பு:","Matching programme:")} <strong>${esc(first.programmeName)} (${esc(first.programme)})</strong></p>` : "";
   const collegeLinkUrl = query({view:"college",college:first.college});
   const compareBlock = compareChoice ? `<div class="result-actions">${compareChoice}</div>` : "";
   return `<article class="card result-card"><div class="result-card-top"><div class="result-card-chips">${codeChip}${districtChip}</div>${doteBadge}</div><h2 class="result-card-title"><a class="college-title-link" href="${esc(collegeLinkUrl)}">${esc(first.collegeName)}</a></h2>${matchInfo}<div class="result-card-footer"><span class="offerings-count-pill">${group.length} ${t(group.length===1?"படிப்பு":"படிப்புகள்",group.length===1?"programme":"programmes")}</span><a class="view-programmes-link" href="${esc(collegeLinkUrl)}">${t("படிப்புகளைப் பார் →","View courses →")}</a></div>${compareBlock}</article>`;
 };
 let body="";
 if(page==="home") {
   body=`<h1>${t("கல்லூரிகளையும் படிப்புகளையும் ஆராயலாம்","Explore colleges and programmes")}</h1><p class="supporting search-subtitle">${t("மதிப்பெண் தேவையில்லை — தமிழ்நாடு பொறியியல் கல்லூரிகளையும் படிப்புகளையும் எளிதாக ஆராயுங்கள்.","No marks needed — explore Tamil Nadu engineering colleges and branches at your own pace.")}</p><div class="entry-grid"><section class="card entry-card"><h3>${t("கல்லூரியிலிருந்து படிப்புக்கு","From a college to its programmes")}</h3><p>${t("மாவட்டம், வகை அல்லது பெயரால் கல்லூரியைத் தேடி, அதன் படிப்புகளைப் பாருங்கள்.","Find a college by district, type, or name and explore its programmes.")}</p>${primary({view:"colleges"},t("கல்லூரியைத் தேடு","Find a college"))}</section><section class="card entry-card"><h3>${t("படிப்புப் பிரிவுகளை அறிய","Explore engineering branches")}</h3><p>${t("எல்லாப் பொறியியல் படிப்புகளையும் பெயர் அல்லது குறியீட்டால் தேடி, அவற்றைப் புரிந்துகொள்ளுங்கள்.","Browse every engineering branch by name or code and understand what you will learn.")}</p>${primary({view:"branches"},t("எல்லாப் படிப்புகளையும் பார்","Browse all programmes"))}</section></div>${beginnerGuides}<details class="card unsure"><summary>${t("இன்னும் உறுதியாகத் தெரியவில்லையா?","Still unsure? Explore without choosing")}</summary><p>${guidance(t("பொறியியல் வழிகாட்டலைத் தொடங்கு","Start with engineering basics"),false)} <a class="action" href="/beginner?lang=${lang}&amp;section=engineering">${t("பெரிய துறைகளைப் புரிந்துகொள்","Explore study areas")}</a></p></details><details class="data-notes-drawer"><summary>${t("தரவு & வழிகாட்டல் குறிப்புகள்","Data & source notes")}</summary><div class="data-notes-body">${scopeBanner}<p class="supporting">${t("மதிப்பெண்கள் தேவையில்லை. தனிப்பட்ட விவரங்களும் தேவையில்லை.","No marks are required. No personal details are needed.")}</p></div></details>`;
  } else if(page==="families") {
  body=`<nav class="back-nav">${textLink({},t("ஆராயும் முகப்புக்குத் திரும்பு","Back to exploration"))}</nav><h1>${t("பெரிய துறையிலிருந்து தொடங்குங்கள்","Start with a study area")}</h1>${releasedFamilies.length?`<p>${t("கீழே ஒப்புதல் பெற்ற இணைப்புகள் மட்டுமே உள்ளன. எந்தப் படிப்பும் இந்தக் குழுவாக்கத்தால் மறைக்கப்படாது; எல்லாப் படிப்புகளையும் தனியாகப் பார்க்கலாம்.","Only approved links appear below. Grouping never removes a programme; the complete programme list remains available separately.")}</p><div class="entry-grid">${releasedFamilies.map(item=>`<section class="card entry-card"><h2>${esc(t(item.label.ta,item.label.en))}</h2><p>${item.mappings.length} ${t("ஒப்புதல் பெற்ற படிப்பு இணைப்புகள்","approved programme links")}</p>${link({view:"family",family:item.id},t("படிப்புகளைப் பார்","View programmes"),false)}</section>`).join("")}</div>`:`<div class="card" role="status"><p>${t("பெரிய துறை–படிப்பு இணைப்புகள் இன்னும் சரிபார்ப்பில் உள்ளன. இப்போது அதிகாரப்பூர்வப் பெயர் அல்லது குறியீட்டால் எல்லாப் படிப்புகளையும் பார்க்கலாம்.","Study-area-to-programme links are still in owner review. For now, browse every programme by its official name or code.")}</p></div>`}${link({view:"branches"},t("எல்லாப் படிப்புகளையும் பார்","Browse all programmes"),false)}`;
 } else if(page==="family") {
  const selectedFamily=releasedFamilies.find(item=>item.id===family);
  const codes=selectedFamily?[...new Set(selectedFamily.mappings.map(mapping=>mapping.programmeCode))]:[];
  body=selectedFamily?`<nav class="back-nav">${textLink({view:"families"},t("பெரிய துறைகளுக்குத் திரும்பு","Back to study areas"),false)}</nav><h1>${esc(t(selectedFamily.label.ta,selectedFamily.label.en))}</h1><p>${t("ஒப்புதல் பெற்ற இணைப்புகள் மட்டும். ஒவ்வொரு படிப்பின் விளக்கம், கல்லூரிகள் மற்றும் ஆதாரத்தைத் தொடர்ந்து பார்க்கலாம்.","Approved links only. Continue to each programme’s explanation, colleges and evidence.")}</p><div class="branch-list-container">${codes.map(code=>{const name=programmeLabels.find(([candidate])=>candidate===code)?.[1]??code;return formatBranchItem(code,name);}).join("")}</div>${link({view:"branches"},t("எல்லாப் படிப்புகளையும் பார்","Browse all programmes"),false)}`:`<div class="card" role="status"><p>${t("இந்தப் பெரிய துறைக்கான ஒப்புதல் பெற்ற இணைப்பு இல்லை.","No approved links are available for this study area.")}</p></div>${link({view:"branches"},t("எல்லாப் படிப்புகளையும் பார்","Browse all programmes"),false)}`;
 } else if(page==="branches") {
  const useGroups = !branchSearch && branchMatches.length > 20;
  let branchListingHtml = "";
  if (!branchMatches.length) {
   branchListingHtml = `<div class="card" role="status"><p>${t("இந்தத் தேடலுக்குப் பொருத்தம் இல்லை. வேறொரு பெயர் அல்லது குறியீட்டை முயற்சிக்கவும்.","No programme name matches this search. Try another name or code.")}</p>${link({view:"branches"},t("எல்லாப் பெயர்களையும் பார்","Show all names"),false)}</div>`;
  } else if (useGroups) {
   const explainedBranches = branchMatches.filter(([code]) => releasedProfileIds.has(code));
   const variantBranches = branchMatches.filter(([code, name]) => !releasedProfileIds.has(code) && /\(SS\)|\(TAMIL(?:\s+MEDIUM)?\)/i.test(name));
   const otherBranches = branchMatches.filter(([code, name]) => !releasedProfileIds.has(code) && !/\(SS\)|\(TAMIL(?:\s+MEDIUM)?\)/i.test(name));
   const sections: string[] = [];
   if (explainedBranches.length) {
    sections.push(`<details class="card branch-group" open><summary>${t(`விளக்கம் உள்ள பாடப்பிரிவுகள் (${explainedBranches.length})`,`Programmes with explanations (${explainedBranches.length})`)}</summary><p class="supporting">${t("இந்தப் பாடப்பிரிவுகளுக்கு எளிய தமிழ் மற்றும் ஆங்கில கல்வி விளக்கங்கள் தயாராக உள்ளன.","These programmes include reviewed beginner explanations in Tamil and English.")}</p><div class="branch-list-container">${explainedBranches.map(([code,name])=>formatBranchItem(code,name)).join("")}</div></details>`);
   }
   if (variantBranches.length) {
    sections.push(`<details class="card branch-group"><summary>${t(`சுயநிதிப் பிரிவு (SS) & தமிழ் வழிப் பிரிவுகள் (${variantBranches.length})`,`Self-Supporting (SS) & Tamil Medium variants (${variantBranches.length})`)}</summary><p class="supporting">${t("(SS) என்பது அரசு/உதவி பெறும்/பல்கலைக்கழக வளாகங்களில் சுயநிதி முறையில் நடத்தப்படும் பிரிவு. தமிழ் வழி (Tamil Medium) பிரிவுகளில் பாடங்கள் தமிழில் கற்பிக்கப்படுகின்றன. இவற்றின் தனி விளக்கங்கள் இன்னும் மதிப்பாய்வில் உள்ளன.","(SS) indicates a Self-Supporting fee-basis programme within a government, aided, or university campus. Tamil Medium indicates Tamil-language instruction. Separate explanations for these variants remain under review.")}</p><div class="branch-list-container">${variantBranches.map(([code,name])=>formatBranchItem(code,name)).join("")}</div></details>`);
   }
   if (otherBranches.length) {
    sections.push(`<details class="card branch-group"><summary>${t(`மற்ற 2026 பாடப்பிரிவுகள் — விளக்கம் மதிப்பாய்வில் உள்ளது (${otherBranches.length})`,`Other 2026 listed programmes — explanation under review (${otherBranches.length})`)}</summary><p class="supporting">${t("இவை 2026 TNEA மூலப் பட்டியலில் உள்ள அதிகாரப்பூர்வப் பெயர்கள். இவற்றின் விரிவான கல்வி விளக்கங்கள் இன்னும் மதிப்பாய்வில் உள்ளன; இவற்றை வழங்கும் கல்லூரிகளைப் பார்க்கலாம்.","Official names from the 2026 TNEA listing. Detailed educational explanations are still under review, and you can inspect which colleges list them.")}</p><div class="branch-list-container">${otherBranches.map(([code,name])=>formatBranchItem(code,name)).join("")}</div></details>`);
   }
   branchListingHtml = sections.join("");
  } else {
   branchListingHtml = `<div class="branch-list-container">${branchMatches.map(([code,name])=>formatBranchItem(code,name)).join("")}</div>`;
  }
  const branchBackNav = `<nav class="back-nav">${textLink({},t("← ஆராய்வு","← Back to exploration"))}</nav>`;
  const branchesNotesDrawer = `<details class="data-notes-drawer"><summary>${t("தரவு & ஆதாரக் குறிப்புகள்","Data & source notes")}</summary><div class="data-notes-body"><p class="supporting">${t("இவை 2026 மூலப் பட்டியலில் உள்ள பெயர்கள். கல்வி விளக்கங்கள் இன்னும் மதிப்பாய்வில் உள்ளன.","These are names in the 2026 source listing. Educational explanations are still under review.")}</p></div></details>`;
  body=`${branchBackNav}<h1>${t("படிப்புப் பிரிவுகளைத் தேடுங்கள்","Explore engineering branches")}</h1><p class="supporting search-subtitle">${t("பெயர் அல்லது குறியீட்டால் தேடுங்கள், அல்லது கீழே உள்ள பிரிவுகளைப் பாருங்கள்.","Search by name or code, or browse the list below.")}</p><form method="get" action="${route}" class="card branch-search">${hidden("lang",lang)}${hidden("view","branches")}<label for="branch-search">${t("பாடப்பிரிவு பெயர் அல்லது குறியீடு","Programme name or code")}</label><div class="search-row"><input id="branch-search" type="search" name="bq" aria-label="${t("பாடப்பிரிவு பெயர் அல்லது குறியீடு","Programme name or code")}" value="${esc(branchSearch)}" placeholder="${t("எ.கா. CSE, ECE, Mechanical, AI","e.g. CSE, ECE, Mechanical, AI")}"><button type="submit" class="search-submit" aria-label="${t("பாடப்பிரிவைத் தேடு","Search programme")}">${t("தேடு","Search")}</button></div></form><p role="status">${branchMatches.length} ${t(branchMatches.length===1?"பொருந்தும் பாடப்பிரிவு":"பொருந்தும் பாடப்பிரிவுகள்",branchMatches.length===1?"matching programme":"matching programmes")}</p>${branchListingHtml}${branchSearch&&branchMatches.length?link({view:"branches"},t("தேடலை நீக்கு","Clear search"),false):""}<div class="branch-bottom-actions">${link({view:"colleges"},t("கல்லூரிகளைப் பார்","Browse colleges"),false)}</div>${branchesNotesDrawer}`;
 } else if(page==="branch") {
  const rows=items.filter(i=>i.programme===branch), exemplar=rows[0];
  const associatedReleased=[...new Map(rows.filter(i=>i.profile).map(i=>[JSON.stringify(i.profile),i.profile])).values()];
  // Programme-code/profile identity is explicitly accepted by the Option A
  // profile decisions. This does not attach the profile to any college
  // offering; detail pages retain their independent L01-L09 association gate.
  const directlyApproved=associatedReleased.length || !usesApprovedDirectory ? [] : APPROVED_BRANCH_COPY.filter(profile=>profile.id===branch&&isReleasedBranchCopy(profile));
  const released=associatedReleased.length ? associatedReleased : directlyApproved;
  const p=released.length===1 ? released[0] : null;
  const variantReuse = !p ? getApprovedParentReuseForHeldVariant(branch, usesApprovedDirectory) : null;
  const batch2ARef = !p && !variantReuse ? getBatch2AGeneralReference(branch, usesApprovedDirectory) : null;
  const collegeCount=new Set(rows.map(i=>i.college)).size;
  const formatApprovedCopy = (copyObj: NonNullable<typeof p>) => {
   const headings=[t("எளிய விளக்கம்","Simple explanation"),t("பாடங்கள்","Typical subjects"),t("செய்முறையும் பயன்பாடும்","Practical learning and applications"),t("கவனிக்க வேண்டியது","Important considerations"),t("அடுத்து என்ன பார்க்கலாம்?","What to explore next?")];
   const rawLines = copyObj.copy[lang].split("\n");
   const leadHtml = rawLines[0] ? `<section class="branch-section-card branch-lead-card"><h3>${esc(headings[0])}</h3><p>${esc(rawLines[0]).replaceAll("\u2028","</p><p>")}</p></section>` : "";
   const subjectsHtml = rawLines[1] ? `<section class="branch-section-card branch-subjects-card"><h3>${esc(headings[1])}</h3><p>${esc(rawLines[1]).replaceAll("\u2028","</p><p>")}</p></section>` : "";
   const deepDiveBlocks = rawLines.slice(2).map((line,idx)=>`<div class="branch-deep-block"><h3>${esc(headings[idx+2] ?? "")}</h3><p>${esc(line).replaceAll("\u2028","</p><p>")}</p></div>`).join("");
   const deepDiveHtml = deepDiveBlocks ? `<details class="branch-learning-more"><summary>${t("செய்முறை, வேறுபாடுகள் & அடுத்த படிகள்","Practical work, differences & next steps")}</summary><div class="branch-deep-body">${deepDiveBlocks}</div></details>` : "";
   const followupHtml = `<section class="branch-cta-card"><div class="branch-cta-primary">${primary({view:"colleges",branch},t(`${collegeCount} கல்லூரிகளைப் பார் →`,`See ${collegeCount} listed colleges →`))}</div><div class="branch-cta-secondary"><a class="action" href="/internal/m9-auth?lang=${lang}">${t("AI வழிகாட்டியிடம் கேள் →","Ask AI Mentor →")}</a><a class="action" href="/journey/questions?lang=${lang}">${t("பொதுவான கேள்விகள்","Common Q&A")}</a></div><details class="branch-questions-drawer"><summary>${t("அடுத்து என்ன கேள்விகள் கேட்கலாம்?","Helpful questions to ask next")}</summary><ul class="branch-q-list"><li>${t("இந்தப் பிரிவில் எந்தச் செய்முறைப் பாடங்கள் உள்ளன?","What practical subjects does this field include?")}</li><li>${t("தொடர்புடைய பிரிவுடன் என்ன வேறுபாடு?","How does it differ from a related branch?")}</li><li>${t("குறிப்பிட்ட கல்லூரியின் பாடத்திட்டம், ஆய்வகம், திட்டப் பயிற்சியை எங்கே சரிபார்ப்பது?","Where can I verify a particular college’s syllabus, labs and projects?")}</li></ul></details></section>`;
   const sourceDrawer = `<details class="source-note"><summary>${t("பாடத்திட்ட ஆதாரம் & வரம்பு","Educational source & scope")}</summary><div class="data-notes-body"><p class="supporting">${t("இது பொதுவான கல்வி விளக்கம்; தேர்ந்தெடுத்த கல்லூரியின் பாடத்திட்டத்தை உறுதிப்படுத்தாது.","This general educational explanation does not establish any selected college’s curriculum.")}</p><p class="supporting">${t("2026 பட்டியலில் இந்தப் படிப்பு எந்தக் கல்லூரிகளில் இடம்பெற்றது என்பதைப் பார்க்கலாம். தற்போதைய கிடைப்பையோ சேர்க்கையையோ இது உறுதிப்படுத்தாது.","You can see which colleges listed this programme in 2026. This does not confirm current availability or admission.")}</p><p class="supporting">${esc(copyObj.evidence.scope)} · ${esc(copyObj.evidence.locator)}</p><p><a href="${esc(copyObj.evidence.url)}">${t("பாடத்திட்ட ஆதாரம்","Educational source")}</a></p></div></details>`;
   return leadHtml + subjectsHtml + deepDiveHtml + followupHtml + sourceDrawer;
  };
  const renderVariantReuseCard = (reuse: NonNullable<typeof variantReuse>) => {
   const holdNoteTa = reuse.variantKind === "TAMIL"
    ? `${esc(branch)} பிரிவிற்கான தமிழ் வழிப் பாடநூல், தேர்வு மொழி, ஆய்வக வளங்கள், கட்டணம் மற்றும் கல்லூரி விதிகள் இன்னும் மதிப்பாய்வில் உள்ளன; இவை மூலப் பிரிவு (${esc(reuse.parent)}) உடன் ஒரே மாதிரியானவை எனக் கூறப்படவில்லை.`
    : reuse.variantKind === "SANDWICH_SS"
    ? `${esc(branch)} பிரிவிற்கான Sandwich கால அளவு, தொழிற்சாலைப் பயிற்சி, (SS) கட்டணம், இருக்கை விதிகள் மற்றும் பாடத்திட்ட வேறுபாடுகள் இன்னும் மதிப்பாய்வில் உள்ளன; இவை ${esc(reuse.parent)} உடன் ஒரே மாதிரியானவை எனக் கூறப்படவில்லை.`
    : `${esc(branch)} பிரிவிற்கான (SS) கட்டணம், கட்டணச் சலுகைகள், இருக்கை விதிகள், பாடத்திட்ட வேறுபாடுகள் மற்றும் கல்லூரி விதிகள் இன்னும் மதிப்பாய்வில் உள்ளன; இவை ${esc(reuse.parent)} உடன் ஒரே மாதிரியானவை எனக் கூறப்படவில்லை.`;
   const holdNoteEn = reuse.variantKind === "TAMIL"
    ? `Variant-specific details for ${esc(branch)} — including Tamil-medium textbooks, exam language policy, lab resources, seats, fees, and syllabus differences — remain under review. No equivalence with ${esc(reuse.parent)} is claimed.`
    : reuse.variantKind === "SANDWICH_SS"
    ? `Variant-specific details for ${esc(branch)} — including Sandwich programme duration, industrial training schedule, (SS) fees, seats, concessions, and syllabus differences — remain under review. No equivalence with ${esc(reuse.parent)} is claimed.`
    : `Variant-specific details for ${esc(branch)} — including (SS) fee structures, fee concessions, seat rules, syllabus differences, and college terms — remain under review. No equivalence with ${esc(reuse.parent)} is claimed.`;
   const reusedParagraphs = reuse.parentCopy.copy[lang]
    .split("\n")
    .map((line) => `<p>${esc(line).replaceAll("\u2028", "</p><p>")}</p>`)
    .join("");
   return `<div class="card variant-general-reuse" style="background:#FAF6EE;border-color:#E7E2D8;margin:0.85rem 0 0;"><h4 style="margin:0 0 0.45rem;color:#0f2c59;">${t(`பொதுவான துறைக் கற்றல் அறிமுகம் (மதிப்பாய்வு செய்யப்பட்ட ${esc(reuse.parent)} குறிப்பு)`,`General field reference (from reviewed ${esc(reuse.parent)} branch overview)`)}</h4><p class="supporting" style="margin:0 0 0.65rem;color:#92400e;"><strong>${t("பிரிவு-குறிப்பிட்ட விவரங்கள் மதிப்பாய்வில் உள்ளன:","Variant-specific conditions remain under review:")}</strong> ${t(holdNoteTa, holdNoteEn)}</p>${reusedParagraphs}<details class="source-note"><summary>${t("மூலப் பிரிவுப் பாடத்திட்ட ஆதாரம் & வரம்பு","Parent branch educational source & scope")}</summary><p class="supporting">${esc(reuse.parentCopy.evidence.scope)} · ${esc(reuse.parentCopy.evidence.locator)}</p><p><a href="${esc(reuse.parentCopy.evidence.url)}">${t("பாடத்திட்ட ஆதாரம்","Educational source")}</a></p></details><p style="margin:0.65rem 0 0;"><a class="text-link" href="${esc(query({view:"branch",branch:reuse.parent}))}">${t(`முழு ${esc(reuse.parent)} பிரிவுப் பக்கத்தைப் பார்க்க →`,`Open reviewed ${esc(reuse.parent)} branch page →`)}</a></p></div>`;
  };
  const renderBatch2AReferenceCard = (ref: Batch2AGeneralReference) => {
   const paragraphs = ref.copy[lang]
    .split("\n")
    .map((line) => `<p>${esc(line).replaceAll("\u2028", "</p><p>")}</p>`)
    .join("");
   return `<div class="card batch2a-general-reference" style="background:#FAF6EE;border-color:#E7E2D8;margin:0.85rem 0 0;"><h4 style="margin:0 0 0.45rem;color:#0f2c59;">${t("பொதுவான துறைக் கற்றல் அறிமுகம் (Anna University R2025 குறிப்பு)","General field learning reference (Anna University R2025 reference)")}</h4><p class="supporting" style="margin:0 0 0.65rem;color:#92400e;"><strong>${t("கல்வி வரம்பு & நிலை:","Educational scope & status:")}</strong> ${esc(ref.scopeCaveat[lang])}</p>${paragraphs}<details class="source-note"><summary>${t("பாடத்திட்ட ஆதாரம் & வரம்பு","Educational source & scope")}</summary><p class="supporting">${esc(ref.evidence.scope)} · ${esc(ref.evidence.locator)}</p><p><a href="${esc(ref.evidence.url)}">${t("பாடத்திட்ட ஆதாரம்","Educational source")}</a></p></details></div>`;
  };
  const branchExplanationBody = p
   ? formatApprovedCopy(p)
   : `<p>${t("இந்தப் பாடப்பிரிவின் கல்வி விளக்கம் இன்னும் மதிப்பாய்வில் உள்ளது. பெயரை வைத்து மட்டும் என்ன படிப்பீர்கள் என்று முடிவு செய்ய வேண்டாம்.","The educational explanation for this programme is still under review. Its name alone does not explain what you would study.")}</p>` +
     (variantReuse ? renderVariantReuseCard(variantReuse) : batch2ARef ? renderBatch2AReferenceCard(batch2ARef) : "");
  const branchHero = exemplar ? `<nav class="branch-top-nav"><a class="branch-back-pill" href="${esc(query({view:"branches"}))}">← ${t("எல்லாப் படிப்புகளும்","All branches")}</a></nav><header class="branch-hero-header"><div class="branch-hero-icon">${getBranchIcon(branch, exemplar.programmeName)}</div><div class="branch-hero-text"><span class="branch-code-badge">${esc(branch)}</span><h1>${esc(exemplar.programmeName)}</h1></div></header>` : "";
  const unapprovedNextStep = !p && exemplar ? `<section class="branch-cta-card"><div class="branch-cta-primary">${primary({view:"colleges",branch},t(`${collegeCount} கல்லூரிகளைப் பார் →`,`See ${collegeCount} listed colleges →`))}</div><div class="branch-cta-secondary"><a class="action" href="/internal/m9-auth?lang=${lang}">${t("AI வழிகாட்டியிடம் கேள் →","Ask AI Mentor →")}</a></div></section>` : "";
  body=exemplar ? `${branchHero}${p ? branchExplanationBody : `<section class="card explanation">${branchExplanationBody}</section>${unapprovedNextStep}`}${evidence(exemplar,rows)}` : blank+link({view:"branches"},t("படிப்புப் பெயர்களுக்குத் திரும்பு","Back to programme names"),false);
 } else if(page==="colleges") {
  const selection=validPicks.length>=2 && validPicks.length<=3?link({view:"compare"},t("தேர்வுகளை ஒப்பிடு","Compare selected")):"";
  const selectedList=validPicks.length ? `<details class="selected-list"><summary>${t("தேர்வுகளைப் பார் / நீக்கு","Review or remove selections")}</summary><ul>${validPicks.map(key=>{const i=items.find(row=>row.key===key)!;return `<li>${esc(i.collegeName)} — ${esc(i.programmeName)} (${esc(i.programme)}) ${link({view:"colleges"},t("நீக்கு","Remove"),true,validPicks.filter(p=>p!==key))}</li>`;}).join("")}</ul>${link({view:"colleges"},t("ஒப்பீட்டுத் தேர்வுகளை மட்டும் நீக்கு","Clear comparison selections"),true,[])}</details>` : "";
  const paging=(n:number)=>link({view:"colleges",page:String(n)},n<pageNumber?t("முந்தைய பக்கம்","Previous page"):t("அடுத்த பக்கம்","Next page"));
  const isExplicitAll = params.get("all") === "1";
  const hasFilter = Boolean(search || district || type || college || branch || validPicks.length > 0 || params.has("page"));
  const hasSelection = hasFilter || isExplicitAll || !isColleges || !usesApprovedDirectory;
  const count = `${groups.length} ${t(groups.length===1?"கல்லூரி":"கல்லூரிகள்",groups.length===1?"college":"colleges")} · ${matching.length} ${t(matching.length===1?"பொருந்தும் படிப்பு":"பொருந்தும் படிப்புகள்",matching.length===1?"matching programme":"matching programmes")}`;
  const knownDistricts=groups.filter(group=>!!resolvedDistrict(group[0])).length, knownTypes=groups.filter(group=>(!!group[0].type&&!!types[group[0].type!])||(usesApprovedDirectory&&(!!COHORT_300_METADATA[group[0].college]||!!approvedRecord(group[0].college)?.type))).length;
  const coverage=groups.length?`<p class="supporting metadata-coverage">${isColleges ? t(`இந்த முடிவுகளில் மாவட்டம் ${knownDistricts}/${groups.length} கல்லூரிகளுக்கும், வகை ${knownTypes}/${groups.length} கல்லூரிகளுக்கும் காட்டப்படுகிறது. கிடைக்காத அல்லது உறுதிப்படுத்தப்படாத விவரங்கள் ஊகிக்கப்படாமல் விடப்பட்டுள்ளன.`,`In these results, district is shown for ${knownDistricts}/${groups.length} colleges and type for ${knownTypes}/${groups.length}. Unavailable or unverified details are omitted rather than inferred.`) : t(`இந்த முடிவுகளில் மாவட்டம் ${knownDistricts}/${groups.length} கல்லூரிகளுக்கும், வகை ${knownTypes}/${groups.length} கல்லூரிகளுக்கும் காட்டப்படுகிறது. கிடைக்காத அல்லது ஒப்புதல் பெறாத விவரங்கள் ஊகிக்கப்படாமல் விடப்பட்டுள்ளன.`,`In these results, district is shown for ${knownDistricts}/${groups.length} colleges and type for ${knownTypes}/${groups.length}. Unavailable or unapproved details are omitted rather than inferred.`)}</p>`:"";
  const resultsContent = groups.length
   ? `<div class="results">${visible.map(groupCard).join("")}</div><nav class="paging" aria-label="${t("முடிவுப் பக்கங்கள்","Result pages")}">${pageNumber>1?paging(pageNumber-1):""}${pageNumber<pageCount?paging(pageNumber+1):""}</nav>`
   : `<div class="card no-results-recovery" role="status"><h2>${t("பொருந்தும் கல்லூரிகள் எதுவும் இல்லை","No matching colleges found")}</h2><p>${isColleges ? t("இந்தத் தேடல் மற்றும் வடிகட்டிகளுக்குப் பொருந்தும் கல்லூரி பட்டியலில் இல்லை. தேடலை மாற்றுங்கள் அல்லது வடிகட்டிகளை நீக்குங்கள்.","No colleges match your search and filters. Change the search or clear filters.") : t("இந்தத் தேடல் மற்றும் வடிகட்டிகளுக்குப் பொருந்தும் கல்லூரி இந்த ஆய்வில் இல்லை. தேடலை மாற்றுங்கள் அல்லது வடிகட்டிகளை நீக்குங்கள்.","No colleges in this review set match your search and filters. Change the search or clear filters.")}</p><p class="supporting">${t("உங்கள் தேடல் சொல் (Search), மாவட்டம் (District), கல்லூரி வகை (Category) அல்லது குறிப்பிட்ட கல்லூரித் தேர்வை மாற்றி முயற்சிக்கலாம்; உலாவியின் 'Back' பொத்தானை அழுத்தாமல் கீழே உள்ள மீட்டமைப்புப் பொத்தானைப் பயன்படுத்தலாம்.","You can adjust your search keyword, district, college category, or specific college filter above, or use the reset button below without pressing browser Back.")}</p>${clearFilters()}</div>`;
  const emptySearchSubmitted = params.get("searched") === "1" && !hasFilter && !isExplicitAll;
  const searchPrompt = emptySearchSubmitted
   ? `<div class="card search-prompt-light" role="region" aria-label="${t("கல்லூரிகளைத் தேடுங்கள்","Search for colleges")}"><p class="supporting search-prompt-text" style="margin:0;font-size:0.92rem;"><span aria-hidden="true">🔍</span> <strong>${t("தேடல் விவரங்கள் எதுவும் உள்ளிடப்படவில்லை: ","No search criteria entered: ")}</strong>${t("கல்லூரி பெயர், குறியீடு அல்லது மாவட்டத்தைத் தேர்வு செய்து தேடவும்.","Please enter a college name, code, or select a category or district above.")}</p></div>`
   : "";
  const resultCountHeader = hasSelection
    ? `<p class="result-count" role="status">${groups.length} ${t(groups.length===1?"கல்லூரி":"கல்லூரிகள்",groups.length===1?"college":"colleges")}${groups.length && pageCount > 1 ? ` · ${t("பக்கம்","Page")} ${pageNumber} / ${pageCount}` : ""}</p>`
    : `<p class="result-count" role="status">${totalCollegesCount} ${t("கல்லூரிகள்","colleges")} · ${items.length} ${t("படிப்புகள்","programmes")}</p>`;
  const activeFilterPills: string[] = [];
  const activeSummaryParts: string[] = [];
  if (search) { activeFilterPills.push(`<a class="active-filter-chip" href="${esc(query({view:"colleges",q:"",page:"1"}))}">${t("தேடல்","Search")}: "${esc(search)}" ✕</a>`); activeSummaryParts.push(`"${search}"`); }
  if (district) { activeFilterPills.push(`<a class="active-filter-chip" href="${esc(query({view:"colleges",district:"",page:"1"}))}">${t("மாவட்டம்","District")}: ${esc(district)} ✕</a>`); activeSummaryParts.push(district); }
  if (type) { activeFilterPills.push(`<a class="active-filter-chip" href="${esc(query({view:"colleges",type:"",page:"1"}))}">${t("வகை","Type")}: ${esc(typeName(type))} ✕</a>`); activeSummaryParts.push(typeName(type)); }
  if (college && college !== "all") { activeFilterPills.push(`<a class="active-filter-chip" href="${esc(query({view:"colleges",college:"",page:"1"}))}">${t("கல்லூரி","College")}: ${esc(college)} ✕</a>`); activeSummaryParts.push(college); }
  const hasActiveSearchCriteria = activeFilterPills.length > 0;
  const activeFiltersBar = hasActiveSearchCriteria ? `<div class="active-filters-bar" aria-label="${t("செயலில் உள்ள வடிகட்டிகள்","Active filters")}">${activeFilterPills.join("")}${clearFilters()}</div>` : "";
  const searchFormSection = hasActiveSearchCriteria
    ? `<details class="filter-collapse-bar"><summary class="filter-collapse-summary"><span aria-hidden="true">🔍</span> <span>${t("தேடல் & வடிகட்டிகளை மாற்று","Edit search & filters")}</span><span class="filter-collapse-meta">${esc(activeSummaryParts.join(" · "))}</span></summary><div class="filter-collapse-body">${filterForm(false)}</div></details>`
    : filterForm(true);
  const collegesDataNotesParts = [
    `<p class="supporting">${t("மதிப்பெண்கள் இன்றி 2026 TNEA கல்லூரிகளையும் படிப்புகளையும் தேடுங்கள் (தற்போதைய இடங்கள் உறுதியல்ல).","Search 2026 listed colleges and programmes without cutoff marks (current availability is not confirmed).")}</p>`,
    `<p class="supporting">${count}</p>`,
    district||type ? `<p class="supporting">${t("தெரியாத மாவட்டம் / வகை மதிப்புகள் இந்த வடிகட்டியில் வராது.","Unknown district / type values are excluded by these filters.")}</p>` : "",
    coverage,
    sparseMetaNote,
  ].filter(Boolean).join("");
  const collegesDataNotes = `<details class="data-notes-drawer"><summary>${t("தரவு & ஆதாரக் குறிப்புகள்","Data & source notes")}</summary><div class="data-notes-body">${collegesDataNotesParts}</div></details>`;
  body=`<h1>${t("கல்லூரிகளைத் தேடுங்கள்","Find colleges")}</h1>${!hasActiveSearchCriteria ? `<p class="supporting search-subtitle">${t("மாவட்டம், கல்லூரி வகை அல்லது பெயரால் தேடுங்கள்.","Search by district, college type, or name.")}</p>` : ""}${branch?`<p class="active-branch">${t("தேர்ந்தெடுத்த பாடப்பிரிவு","Selected programme")}: <strong>${esc(programmeLabels.find(([code])=>code===branch)?.[1] ?? branch)} (${esc(branch)})</strong> ${link({view:"branches"},t("மாற்று","Change"),false)}</p>`:""}${searchFormSection}${activeFiltersBar}${resultCountHeader}${hasSelection ? `${validPicks.length?`<div class="selection-bar"><strong>${validPicks.length} / 3 ${t(validPicks.length===1?"ஒப்பிடத் தேர்ந்தெடுத்தது":"ஒப்பிடத் தேர்ந்தெடுத்தவை","selected to compare")}</strong> ${selection}<span class="supporting">${t("இந்தப் பக்கத்தில் மட்டும்; சேமிக்கப்படாது.","Only in this visit; not saved.")}</span>${selectedList}</div>`:""}${resultsContent}` : searchPrompt}<div class="branch-bottom-actions"><a class="text-link" href="${esc(query({view:"branches"},false))}">${t("படிப்புப் பிரிவுகளைப் பார் →","Explore branches →")}</a></div>${collegesDataNotes}`;
 } else if(page==="college") {
  const rows=items.filter(i=>i.college===college), first=rows[0];
  const selected=branch?rows.find(i=>i.programme===branch):undefined;
  const doteCat = first ? getDoteCategoryForItem(first) : null;
  const hasVerifiedCat = first && (!!COHORT_300_METADATA[first.college] || !!first.type);
  const doteBadge = hasVerifiedCat && doteCat ? `<div class="card-badge-row"><span class="badge ${doteCat.badgeClass}">${esc(t(doteCat.nameTa, doteCat.nameEn))}</span></div>` : "";
  const compactCourseRow = (i:(typeof items)[number]) => `<a class="compact-course-row" href="${esc(query({view:"detail",college:i.college,programme:i.programme}))}"><div class="compact-course-left"><strong class="compact-course-name">${esc(i.programmeName)} (${esc(i.programme)})</strong></div><span class="compact-course-arrow">→</span></a>`;
  const selectedSection = selected ? `<section class="compact-courses-section" aria-labelledby="matching-programme"><h2 id="matching-programme">${t("நீங்கள் தேர்ந்தெடுத்த பாடப்பிரிவு","Your matching programme")}</h2><div class="compact-course-list">${compactCourseRow(selected)}</div></section>` : "";
  const otherCourses = selected ? rows.filter(i=>i!==selected) : rows;
  const otherSection = `<section class="compact-courses-section" aria-labelledby="programme-list"><h2 id="programme-list">${selected ? t("மற்ற பட்டியலிடப்பட்ட படிப்புகள்","Other listed programmes") : t("பட்டியலிடப்பட்ட படிப்புகள்","Listed programmes")} (${otherCourses.length})</h2><div class="compact-course-list">${otherCourses.map(compactCourseRow).join("")}</div></section>`;
  const hasMetaAnchor = resolvedMetadata(first!).length > 0;
  const metaJumpLink = hasMetaAnchor ? `<a class="meta-jump-pill" href="#college-metadata">📍 ${t("முகவரி & தொடர்பு","Address & contact")}</a>` : "";
  body=first ? `<header class="card identity"><p class="eyebrow">${t("கல்லூரி விவரம்","College details")}</p><h1>${esc(first.collegeName)}</h1>${doteBadge}${detailFacts(first)}<div class="identity-quick-links">${renderOfficialSiteBadge(first)}${metaJumpLink}</div>${renderDistrictHoldNotice(first)}</header>${metadataPanel(first)}${selectedSection}${otherSection}${renderStudentVerificationGuide(first)}${evidence(first,rows,false,true)}<nav class="back-nav">${textLink({view:"colleges"},t("முடிவுகளுக்குத் திரும்பு","Back to results"))}</nav>` : blank+link({view:"colleges"},t("முடிவுகளுக்குத் திரும்பு","Back to results"));
 } else if(page==="detail") {
  const item=items.find(i=>i.college===college&&i.programme===programme);
  body=item ? `<nav class="back-nav">${textLink({view:"college",college:item.college},t("கல்லூரிக்குத் திரும்பு","Back to college"))}</nav><header class="card identity"><p class="eyebrow">${t("கல்லூரி + படிப்பு","College + programme")}</p><h1>${esc(item.programmeName)}</h1><p class="programme-code">${t("பாடப்பிரிவுக் குறியீடு","Programme code")}: <strong>${esc(item.programme)}</strong></p><p class="programme-college">${esc(item.collegeName)}</p></header>${datedNotice(item)}<section class="card explanation next-step"><h2>${t("இந்தப் படிப்பைப் பற்றி","About this programme")}</h2>${item.profile ? `<p>${t("இந்தப் பாடப்பிரிவின் பொதுவான கல்வி விளக்கத்தைப் படிக்கலாம். அது இந்தக் கல்லூரியின் பாடத்திட்டத்தை உறுதிப்படுத்தாது.","Read the general educational explanation for this branch. It does not establish this college’s curriculum.")}</p>` : `<p>${t("இந்தப் பாடப்பிரிவின் கல்வி விளக்கம் இன்னும் மதிப்பாய்வில் உள்ளது. இங்குள்ள பட்டியல் பெயர் இந்தக் கல்லூரியின் பாடத்திட்டத்தை விளக்காது.","The educational explanation for this programme is still under review. This listing name does not describe this college’s curriculum.")}</p>`}${item.profile ? primary({view:"branch",branch:item.programme},t("பாடப்பிரிவு விளக்கம்","Programme explanation")) : primary({view:"colleges",branch:item.programme,page:"1"},t("இந்தப் படிப்பு பட்டியலிடப்பட்ட கல்லூரிகளைப் பார்","See colleges listing this programme"))}<p>${item.profile?textLink({view:"colleges",branch:item.programme,page:"1"},t("இந்தப் படிப்பு பட்டியலிடப்பட்ட கல்லூரிகளைப் பார்","See colleges listing this programme")):textLink({view:"college",college:item.college},t("இந்தக் கல்லூரியின் மற்ற படிப்புகளைப் பார்","See this college’s other programmes"))}</p></section><section class="card college-glance"><h2>${t("கல்லூரி ஒரு பார்வை","College at a glance")}</h2>${detailFacts(item)}${renderOfficialSiteBadge(item)}${renderDistrictHoldNotice(item)}</section>${renderStudentVerificationGuide(item,{includeBranchHint:true})}${evidence(item)}<nav class="back-nav" aria-label="${t("திரும்பிச் செல்ல","Back navigation")}">${textLink({view:"college",college:item.college},t("கல்லூரிக்குத் திரும்பு","Back to college"))}${textLink({view:"colleges"},t("முடிவுகளுக்குத் திரும்பு","Back to results"))}</nav>` : blank+link({view:"colleges"},t("முடிவுகளுக்குத் திரும்பு","Back to results"));
 } else if(page==="compare") {
  const chosen=uniquePicks.map(k=>items.find(i=>i.key===k));
  const compareCard=(i:(typeof items)[number])=>`<article class="compare-field"><div class="compare-field-head"><h2>${esc(i.collegeName)}</h2><p class="compare-programme">${esc(i.programmeName)} (${esc(i.programme)})</p></div><dl><div><dt>${t("கல்லூரிக் குறியீடு","College code")}</dt><dd>${esc(i.college)}</dd></div><div><dt>${t("மாவட்டம்","District")}</dt><dd>${esc(resolvedDistrict(i) ?? unknown)}</dd></div><div><dt>${t("கல்லூரி வகை","Institution type")}</dt><dd>${esc(resolvedTypeName(i))}</dd></div><div><dt>${t("மூல ஆண்டு & வரம்பு","Source year &amp; scope")}</dt><dd>${esc(String(i.source.year))} · <span class="supporting">${esc(limit)}</span></dd></div></dl><div class="compare-card-actions">${textLink({view:"detail",college:i.college,programme:i.programme},t("படிப்பு விவரம் →","Programme details →"))}<a class="pick-toggle is-selected" href="${esc(query({view:validPicks.length>2?"compare":"colleges"},true,validPicks.filter(p=>p!==i.key)))}">✕ ${t("நீக்கு","Remove")}</a></div><details class="compare-more"><summary>${t("மேலும் விவரங்களும் ஆதாரமும்","More details and evidence")}</summary><p>${esc(sourceText(i))}</p>${evidence(i)}</details></article>`;
  body=uniquePicks.length>=2 && uniquePicks.length<=3 && requestedPicks.length===uniquePicks.length && chosen.every(Boolean) ? `<h1>${t("தேர்ந்தெடுத்தவற்றை ஒப்பிடுங்கள்","Compare your selected options")}</h1><p>${t("இது தரவரிசை அல்ல; தேர்வுகள் சேமிக்கப்படாது.","This is not a ranking; choices are not saved.")} ${esc(sourceText(chosen[0]!))} ${esc(limit)}</p><div class="compare-grid" data-count="${chosen.length}">${chosen.map(i=>compareCard(i!)).join("")}</div><section class="card reflection"><h2>${t("அடுத்து என்ன பார்க்கலாம்?","What should you check next?")}</h2><p>${t("எந்தப் படிப்பைப் பற்றி மேலும் அறிய விரும்புகிறீர்கள்? கல்லூரியின் தற்போதைய பாடத்திட்டத்தையும் கலந்தாய்வு அறிவிப்பையும் சரிபார்க்கவும்.","Which programme would you like to understand better? Check the college’s current curriculum and counselling notice.")}</p></section>` : `<h1>${t("ஒப்பிடத் தேர்ந்தெடுங்கள்","Choose options to compare")}</h1><p role="status">${t("இரண்டு அல்லது மூன்று வேறுபட்ட கல்லூரி–படிப்பு பதிவுகளைத் தேர்ந்தெடுத்து ஒப்பிடவும்.","Choose two or three distinct college–programme records to compare.")}</p>`;
  body+=link({view:"colleges"},t("முடிவுகளுக்குத் திரும்பு","Back to results"));
 } else body=blank+link({},t("முகப்பு","Home"),false);
 if(page==="home" && releasedFamilies.length) body=body.replace("<details class=\"card unsure\">",`<section class="card"><h2>${t("ஒப்புதல் பெற்ற பெரிய துறை இணைப்புகள்","Approved study-area links")}</h2><p>${t("ஒப்புதல் பெற்ற படிப்புகளுக்கு மட்டும் பெரிய துறையிலிருந்து விளக்கம் மற்றும் கல்லூரிகளுக்குச் செல்லலாம்.","For approved programmes only, continue from a study area to its explanation and listed colleges.")}</p>${link({view:"families"},t("பெரிய துறைகளிலிருந்து ஆராய்","Explore by study area"),false)}</section><details class="card unsure">`);
 body=body.replace("இந்த ஆய்வில் கல்வி விளக்கங்கள் இன்னும் ஒப்புதல் பெறவில்லை; பெயரை மட்டும் வைத்து ஒரு படிப்பைத் தீர்மானிக்க வேண்டாம்.","சில கல்வி விளக்கங்கள் ஒப்புதல் பெற்றுள்ளன; மற்றவை இன்னும் மதிப்பாய்வில் உள்ளன. விளக்கம் இல்லாத பெயரை மட்டும் வைத்து முடிவு செய்ய வேண்டாம்.")
  .replace("Educational explanations are still awaiting approval, so a name alone is not enough to decide on a programme.","Some educational explanations are approved; others remain under review. Do not decide from a listing name alone when its explanation is unavailable.")
  .replace("கல்வி விளக்கங்கள் இன்னும் மதிப்பாய்வில் உள்ளன.","சில கல்வி விளக்கங்கள் ஒப்புதல் பெற்றுள்ளன; மற்றவை மதிப்பாய்வில் உள்ளன.")
  .replace("Educational explanations are still under review.","Some educational explanations are approved; others remain under review.");
 const crumbLink=(values:Record<string,string>,label:string,keepContext=true)=>`<a href="${esc(query(values,keepContext))}">${esc(label)}</a>`;
 const parent=page==="family" ? crumbLink({view:"families"},t("பெரிய துறைகள்","Study areas"),false)
  : page==="branch" ? crumbLink({view:"branches"},t("எல்லாப் படிப்புகள்","All programmes"),false)
  : page==="colleges" && branch && items.some(item=>item.programme===branch) ? crumbLink({view:"branch",branch},t("தேர்ந்தெடுத்த படிப்பு","Selected programme"))
  : page==="college" || page==="compare" ? crumbLink({view:"colleges"},t("கல்லூரி முடிவுகள்","College results"))
  : page==="detail" ? crumbLink({view:"college",college},t("கல்லூரி விவரம்","College details")) : "";
 const current:Record<string,readonly [string,string]>={families:["பெரிய துறைகள்","Study areas"],family:["துறைப் படிப்புகள்","Area programmes"],branches:["எல்லாப் படிப்புகள்","All programmes"],branch:["படிப்பு விவரம்","Programme details"],colleges:["கல்லூரிகள்","Colleges"],college:["கல்லூரி விவரம்","College details"],detail:["படிப்பு விவரம்","Programme details"],compare:["ஒப்பீடு","Comparison"]};
 const breadcrumbs=page==="home"||page==="branch" ? "" : `<nav class="breadcrumbs" aria-label="${t("நீங்கள் இருக்கும் வழி","Breadcrumb")}"><a href="/?lang=${lang}">${t("முகப்பு","Home")}</a><span aria-hidden="true">/</span>${crumbLink({view:"home"},t("ஆராய்வு","Explore"),false)}${parent?`<span aria-hidden="true">/</span>${parent}`:""}<span aria-hidden="true">/</span><span aria-current="page">${t(...(current[page]??["ஆராய்வு","Explore"]))}</span></nav>`;
 const swapped=new URLSearchParams({lang:en?"ta":"en",view:page});
 const validBranch=programmeLabels.some(([code])=>code===branch), validCollege=items.some(item=>item.college===college), validProgramme=items.some(item=>item.programme===programme&&(!college||item.college===college));
 if(releasedFamilies.some(item=>item.id===family))swapped.set("family",family);if(validBranch)swapped.set("branch",branch);if(validCollege)swapped.set("college",college);if(validProgramme)swapped.set("programme",programme);
 if(search)swapped.set("q",search);if(branchSearch)swapped.set("bq",branchSearch);if(district&&districtLabels.some(d=>normalizeCanonicalDistrictKey(d)===normalizeCanonicalDistrictKey(district)))swapped.set("district",district);if(typeLabels.includes(type))swapped.set("type",type);
 if(params.has("page")&&Number.isInteger(requestedPage)&&requestedPage>0)swapped.set("page",String(requestedPage));for(const pick of validPicks)swapped.append("pick",pick);if(fromAi)swapped.set("from","ai");
 const aiReturnBanner = fromAi ? `<p style="margin:0 0 .85rem"><a class="action" href="/m5-guidance?tab=ai&amp;lang=${lang}" style="background:#f0fdfa">← ${t("AI வழிகாட்டலுக்குத் திரும்ப","Back to AI Guidance")}</a></p>` : "";
 const notice=input.classification==="TEST_FIXTURE" ? t("செயற்கைச் சோதனை எடுத்துக்காட்டு.","Synthetic test example.") : isColleges ? t("2026 TNEA அதிகாரப்பூர்வ மூலப் பட்டியல் அடிப்படையில் சரிபார்க்கப்பட்டது. தற்போதைய காலி இடங்கள் (Vacancies) கலந்தாய்வின் போது அதிகாரப்பூர்வமாக வெளியிடப்படும்.","Verified against official 2026 TNEA listings. Actual vacancies will be officially published during counselling.") : t("உள்நிலை உரிமையாளர் ஆய்வு மட்டும். மாணவர் வெளியீடு அல்ல.","Internal owner review only. Not a student release.");
 const pageTitle=isColleges ? t("கல்லூரி மற்றும் பாடப்பிரிவு பட்டியல்","Colleges and Programmes Directory") : t("ஆய்வு","Pilot review");
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${GOOGLE_FONTS_HTML}<title>${pageTitle}</title><style>${SITE_SHELL_CSS}*{box-sizing:border-box}body{font:16px/1.65 ${SHARED_FONT_FAMILY};color:#0f172a;background:#FCFBF8;margin:0}main{max-width:1120px;margin:auto;padding:20px;overflow-wrap:anywhere}main>h1,main>p,main>.start-guidance,main>.unsure,main>.source-notice,main>.back-nav,main>.identity,main>.explanation,main>.college-glance,main>.reflection{max-width:76ch}.card,.compare-field{background:white;border:1px solid #e2e8f0;border-radius:14px;margin:1rem 0;padding:1rem}label{display:block;margin:.5rem 0 .25rem}input,select{max-width:100%;font:inherit;padding:.45rem .65rem}h1{font-size:1.55rem;color:#0f2c59}h2{font-size:1.15rem;color:#0f2c59}h3{font-size:1.05rem}.action,button{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:.55rem 1rem;border:1.5px solid #0f766e;border-radius:10px;background:#fff;color:#0f766e;font-weight:700;margin:.3rem .3rem .3rem 0;text-decoration:none;cursor:pointer}a:focus-visible,button:focus-visible,input:focus-visible,select:focus-visible,summary:focus-visible{outline:3px solid #0f766e;outline-offset:3px}.primary{background:#0f766e;color:#fff;border-color:#0f766e;font-weight:700}.text-link{display:inline-block;min-height:44px;padding:.5rem 0;color:#0f766e;text-underline-offset:3px}.notice{background:#fff6e7;padding:1rem}.scope-banner{border-left:4px solid #174ea6;background:#f4f8ff}.scope-banner p{margin:0;font-size:.94rem}.beginner-guide summary,.branch-group summary,.source-note summary{min-height:44px;padding:.35rem 0;font-weight:700;cursor:pointer}.guide-list{padding-left:1.35rem;margin:.5rem 0}.guide-list li{margin:.45rem 0}.branch-tag{display:inline-block;font-size:.78rem;padding:2px 7px;border-radius:999px;background:#edf3fa;color:#174ea6;border:1px solid #c9d9ee;margin-left:.3rem;vertical-align:middle}.branch-tag-explained{background:#f0f6ec;color:#27532e;border-color:#c6dfc0}.typo-hint{font-size:.86rem;display:inline-block;margin-left:.3rem}.source-note{margin-top:1rem;padding-top:.6rem;border-top:1px solid #e4e8f0}.filter-note{font-size:.9rem;margin:.35rem 0 .6rem}.programmes{padding-left:1.4rem}.programmes li{padding:.6rem 0;border-bottom:1px solid #d8dde6}.compare-field h2{margin:0}.compare-field ol{margin:.4rem 0}.choice{margin:.7rem 0}summary{cursor:pointer}.identity h1{margin:.3rem 0 1rem;line-height:1.45}.eyebrow{color:#4a5870;font-size:.9rem;margin:0}.fact-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1rem;margin:1.25rem 0 0;padding-top:1rem;border-top:1px solid #d8dde6}.fact-grid dt{font-size:.9rem;color:#4a5870}.fact-grid dd{margin:.25rem 0 0;font-weight:600}.programme-code{margin:.7rem 0}.source-notice{padding:.8rem 1rem;border-left:3px solid #597495;background:#edf3fa}.programme-cards{list-style:none;padding:0}.programme-cards h3{margin:0;line-height:1.6}.text-link{display:inline-block;min-height:44px;padding:.5rem 0;color:#174ea6;text-underline-offset:3px}.back-nav{display:flex;flex-wrap:wrap;gap:.3rem 1.25rem}.breadcrumbs{display:flex;flex-wrap:wrap;align-items:center;gap:.2rem .5rem;margin:.35rem 0 1rem;font-size:.9rem;color:#4a5870}.breadcrumbs a{display:inline-flex;align-items:center;min-height:44px}.primary{background:#174ea6;color:#fff;font-weight:600;text-align:center}.next-step{margin:1.5rem 0}.supporting{color:#4a5870}.check-prompts{padding-left:1.4rem}.check-prompts li{margin:.8rem 0}.evidence summary{min-height:44px;padding:.35rem 0}html[lang=ta] body{line-height:1.85}html[lang=ta] h1{line-height:1.6}@media(max-width:480px){.fact-grid{grid-template-columns:1fr;gap:.8rem}.primary{display:block;width:100%;margin:.5rem 0}.identity h1{font-size:1.35rem}.back-nav{flex-direction:column;align-items:flex-start}main{overflow-wrap:break-word}}.college-metadata dt{color:#4a5870;font-size:.9rem}.college-metadata dd{margin:.2rem 0 1rem;overflow-wrap:anywhere}.college-metadata summary{min-height:44px}.official-site-row{margin:.85rem 0 0;display:flex;flex-wrap:wrap;align-items:center;gap:.45rem .65rem}.official-site-pill{display:inline-flex;align-items:center;min-height:40px;padding:4px 12px;border-radius:9999px;background:#f0fdfa;border:1.5px solid #0f766e;color:#0f766e;font-weight:700;font-size:.88rem;text-decoration:none;overflow-wrap:anywhere}.official-site-pill:hover{background:#ccfbf1}.official-site-link{color:#0f766e;font-weight:700;text-underline-offset:3px;overflow-wrap:anywhere}.verification-gap-note{margin:.85rem 0 0;padding:.6rem .8rem;background:#fffbeb;border-left:3px solid #d97706;border-radius:6px;font-size:.88rem;color:#78350f}.verification-gap-box{border-left:4px solid #d97706;background:#fffdf7}.verification-guide{border-left:4px solid #0f766e}.verify-known-summary{font-weight:600;color:#0f2c59;margin:.35rem 0 .5rem}.journey-return{margin-top:2rem;padding-top:1rem;border-top:1px solid #d8dde6}</style><style>.filters{padding:.8rem 1rem}.filters label,.branch-search label{font-weight:600;margin:.2rem 0 .35rem}.search-row{display:flex;gap:.5rem;align-items:stretch}.search-row input{flex:1;min-width:0}.search-row button{margin:0;white-space:nowrap}.filters input,.filters select,.branch-search input,.filters button,.branch-search button{min-height:44px}.more-filters{margin-top:.6rem}.more-filters summary,.selected-list summary,.result-card summary{min-height:44px;padding:.4rem 0;cursor:pointer}.filter-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem;margin:.5rem 0}.filter-grid select{width:100%}.filter-full{grid-column:1 / -1}.filter-actions{display:flex;align-items:center;gap:.75rem;margin-top:.85rem;flex-wrap:wrap}.filter-actions button{margin:0;min-height:44px;padding:.6rem 1.25rem;font-weight:700;cursor:pointer;background:#174ea6;color:#fff}.filter-actions a.action{margin:0}.card-badge-row{margin:4px 0 8px}.badge{display:inline-flex;align-items:center;font-size:.78rem;font-weight:700;padding:3px 8px;border-radius:6px;letter-spacing:.02em}.type-gov{background:#ecfdf5;color:#047857;border:1px solid #a7f3d0}.type-aided{background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe}.type-univ{background:#faf5ff;color:#6d28d9;border:1px solid #ddd6fe}.type-annamalai{background:#fdf4ff;color:#86198f;border:1px solid #f0abfc}.type-constituent{background:#f0fdfa;color:#0f766e;border:1px solid #99f6e4}.type-sfc{background:#f8fafc;color:#475569;border:1px solid #cbd5e1}.result-count{font-weight:700;margin:.5rem 0}.selection-bar{background:#edf3fa;border-radius:10px;padding:.6rem .8rem;margin:.6rem 0}.selection-bar .action{margin-left:.6rem}.selection-bar .supporting{display:block;font-size:.9rem}.selected-list ul{padding-left:1.2rem}.result-card{background:#ffffff;border:1.5px solid #e2e8f0;border-radius:14px;padding:1.15rem 1.25rem;margin:.75rem 0;box-shadow:0 1px 3px rgba(15,23,42,.05);transition:all .2s ease-in-out;display:flex;flex-direction:column;gap:.45rem}.result-card:hover{border-color:#0f766e;box-shadow:0 8px 20px -4px rgba(15,23,42,.1);transform:translateY(-2px)}.result-card-top{display:flex;align-items:center;justify-content:space-between;gap:.5rem;flex-wrap:wrap;margin-bottom:2px}.result-card-chips{display:flex;align-items:center;gap:.4rem;flex-wrap:wrap}.meta-chip{display:inline-flex;align-items:center;gap:4px;font-size:.78rem;font-weight:600;padding:2px 8px;border-radius:6px;line-height:1.4}.chip-code{background:#f1f5f9;color:#334155;border:1px solid #e2e8f0}.chip-code strong{color:#0f172a;font-weight:750}.chip-district{background:#f0fdf4;color:#166534;border:1px solid #bbf7d0}.result-card-title{font-size:1.08rem;font-weight:750;line-height:1.45;margin:.25rem 0 .2rem}.offerings-count-pill{font-size:.78rem;font-weight:600;color:#64748b;background:#f8fafc;border:1px solid #e2e8f0;padding:2px 8px;border-radius:9999px;display:inline-block}.prompt-icon{font-size:2rem;margin-bottom:.35rem}.result-card h2{margin:.1rem 0}.result-card p{margin:.4rem 0}.result-card .action{margin:.35rem .35rem .35rem 0}.result-card ul,.branch-list{padding-left:1.35rem}.result-card li{padding:.3rem 0}.active-branch{background:#edf3fa;padding:.6rem .8rem;border-radius:10px}.active-branch .action{display:inline-flex;align-items:center;min-height:44px;padding:.3rem .6rem;margin:0}.paging{display:flex;flex-wrap:wrap;gap:.5rem}.branch-list li{margin:.3rem 0}.branch-list .action{margin:.1rem 0}.notice{font-size:.92rem;margin:.4rem 0 1rem;padding:.65rem .8rem}.source-notice{margin:.7rem 0}.filters>a.action{font-size:.92rem}@media(max-width:480px){.filter-grid{grid-template-columns:1fr;gap:.4rem}.search-row input{width:100%}.search-row button{padding:.55rem}.filters{margin:.65rem 0}.result-card{margin:.5rem 0}.result-card .action{display:block;text-align:center}.selection-bar .action{display:block;margin:.35rem 0}.active-branch .action{display:inline-flex}.active-branch{font-size:.9rem;line-height:1.5}.result-count{font-size:.95rem}main{padding:12px}.card{padding:.8rem}}
.filter-form-light{background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:1.15rem 1.25rem;box-shadow:0 1px 3px rgba(15,23,42,.04)}
.filter-label{font-size:.88rem;font-weight:600;color:#334155;margin-bottom:4px;display:block}
.light-select{background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;font-size:.9rem;padding:.5rem .7rem;color:#1e293b;transition:border-color .15s ease}
.light-select:focus{border-color:#2563eb;outline:none}
.btn-filter-apply,.search-submit{background:#0f766e!important;color:#ffffff!important;border:1.5px solid #0f766e!important;border-radius:10px;padding:.55rem 1.25rem;font-weight:700;font-size:.92rem;cursor:pointer}
.btn-filter-apply:hover,.search-submit:hover{background:#0d655e!important}
.active-filters-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:.65rem 0}
.active-filter-chip{display:inline-flex;align-items:center;min-height:36px;padding:4px 11px;border-radius:9999px;background:#FAF6EE;border:1px solid #D5CEC0;color:#0f2c59;font-size:.82rem;font-weight:650;text-decoration:none}
.active-filter-chip:hover{border-color:#0f766e;background:#f0fdfa}
.selection-bar{background:#f0fdfa;border:1.5px solid #99e2da;border-radius:12px;padding:.75rem 1rem;margin:.75rem 0}
.pick-toggle{display:inline-flex;align-items:center;min-height:40px;padding:4px 12px;border-radius:9999px;border:1px solid #0f766e;color:#0f766e;background:#fff;font-size:.82rem;font-weight:700;text-decoration:none}
.pick-toggle.is-selected{background:#0f766e;color:#fff}
.card-compare-picker summary{font-size:.84rem;font-weight:700;color:#0f766e;min-height:40px;display:flex;align-items:center}
.pick-prog-list{list-style:none;padding:0;margin:.4rem 0 0;display:flex;flex-direction:column;gap:8px}
.pick-prog-list li{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;padding:6px 0;border-top:1px solid #f1f5f9;font-size:.86rem}
.compare-card-actions{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin:.65rem 0}
.search-prompt-light{background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:.9rem 1.15rem;margin:.75rem 0}
.search-prompt-text{color:#334155;line-height:1.55}
.search-subtitle{margin:0 0 .75rem;font-size:.92rem;color:#475569;line-height:1.55}
.browse-all-link{margin-left:.35rem;white-space:nowrap}
.filter-collapse-bar{background:#ffffff;border:1.5px solid #cbd5e1;border-radius:12px;margin:.5rem 0 .75rem;overflow:hidden}
.filter-collapse-bar[open]{border-color:#0f766e}
.filter-collapse-summary{cursor:pointer;list-style:none;padding:11px 14px;min-height:46px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:.9rem;font-weight:700;color:#0f2c59}
.filter-collapse-summary::-webkit-details-marker{display:none}
.filter-collapse-summary::after{content:"▾";margin-left:auto;color:#0f766e;font-weight:800}
.filter-collapse-bar[open] .filter-collapse-summary::after{content:"▴"}
.filter-collapse-meta{font-size:.82rem;font-weight:600;color:#0f766e;background:#f0fdfa;padding:2px 9px;border-radius:999px;border:1px solid #99f6e4}
.filter-collapse-body{padding:0 10px 10px;border-top:1px solid #f1f5f9}
.filter-collapse-body .filters{margin:.5rem 0 0;border:none;box-shadow:none;padding:.5rem .25rem}
.data-notes-drawer,.source-note{margin:1.5rem 0 .75rem;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc;overflow:hidden;padding-top:0}
.data-notes-drawer>summary,.source-note>summary{cursor:pointer;list-style:none;padding:10px 14px;min-height:44px;display:flex;align-items:center;justify-content:space-between;font-size:.84rem;font-weight:650;color:#64748b}
.data-notes-drawer>summary::-webkit-details-marker,.source-note>summary::-webkit-details-marker{display:none}
.data-notes-drawer>summary::after,.source-note>summary::after{content:"▾";color:#64748b}
.data-notes-drawer[open]>summary::after,.source-note[open]>summary::after{content:"▴"}
.data-notes-body{padding:10px 14px 12px;border-top:1px solid #e2e8f0;background:#ffffff;font-size:.85rem;color:#475569;line-height:1.6}
.data-notes-body p{margin:.35rem 0}
.branch-top-nav{margin:0 0 .75rem}
.branch-back-pill{display:inline-flex;align-items:center;gap:5px;min-height:40px;padding:6px 13px;border-radius:999px;background:#f1f5f9;color:#0f2c59;font-size:.86rem;font-weight:650;text-decoration:none}
.branch-back-pill:hover{background:#e2e8f0;color:#0f766e}
.branch-hero-header{display:flex;align-items:flex-start;gap:14px;margin:0 0 1rem;padding:16px 18px;background:#ffffff;border:1.5px solid #e2e8f0;border-radius:14px;box-shadow:0 1px 3px rgba(15,23,42,.04)}
.branch-hero-icon{display:flex;align-items:center;justify-content:center;width:46px;height:46px;border-radius:12px;background:#f0fdfa;color:#0f766e;flex-shrink:0;border:1px solid #ccfbf1}
.branch-hero-text{flex:1;min-width:0}
.branch-hero-text h1{margin:.35rem 0 0;font-size:1.4rem;line-height:1.35;color:#0f2c59}
.branch-code-badge{display:inline-block;font-size:.78rem;font-weight:750;padding:2px 9px;border-radius:999px;background:#0f766e;color:#ffffff;letter-spacing:.03em}
.branch-section-card{background:#ffffff;border:1.5px solid #e2e8f0;border-radius:14px;padding:16px 18px;margin:.85rem 0;box-shadow:0 1px 3px rgba(15,23,42,.03)}
.branch-lead-card{border-left:4px solid #0f766e;background:#fcfffe}
.branch-subjects-card{border-left:4px solid #2563eb}
.branch-section-card h3{margin:0 0 .55rem;font-size:1.04rem;font-weight:750;color:#0f2c59}
.branch-search + p[role="status"]{font-weight:700;margin:.5rem 0;color:#0f2c59}
.branch-section-card p{margin:.35rem 0 0;color:#1e293b;line-height:1.68}
.branch-learning-more{background:#ffffff;border:1.5px solid #e2e8f0;border-radius:14px;margin:.85rem 0;overflow:hidden}
.branch-learning-more[open]{border-color:#0f766e}
.branch-learning-more>summary{cursor:pointer;list-style:none;padding:14px 18px;min-height:48px;display:flex;align-items:center;justify-content:space-between;font-weight:700;font-size:.96rem;color:#0f2c59}
.branch-learning-more>summary::-webkit-details-marker{display:none}
.branch-learning-more>summary::after{content:"＋";color:#0f766e;font-weight:800}
.branch-learning-more[open]>summary::after{content:"−"}
.branch-deep-body{padding:0 18px 16px;border-top:1px solid #f1f5f9}
.branch-deep-block{margin-top:.85rem}
.branch-deep-block h3{margin:0 0 .3rem;font-size:.95rem;color:#0f766e}
.branch-deep-block p{margin:0;color:#334155;line-height:1.65}
.branch-cta-card{background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:14px;padding:16px 18px;margin:1rem 0}
.branch-cta-primary .primary{width:100%;justify-content:center;padding:.7rem 1.15rem;font-size:.96rem}
.branch-cta-secondary{display:flex;flex-wrap:wrap;gap:8px;margin-top:.65rem}
.branch-cta-secondary .action{flex:1;min-width:140px;margin:0;justify-content:center;font-size:.88rem}
.branch-questions-drawer{margin-top:.85rem;padding-top:.65rem;border-top:1px solid #e2e8f0}
.branch-questions-drawer>summary{cursor:pointer;font-size:.86rem;font-weight:650;color:#475569;min-height:36px;display:flex;align-items:center}
.branch-q-list{margin:.5rem 0 0;padding-left:1.2rem;font-size:.88rem;color:#334155;line-height:1.6}
.branch-q-list li{margin:.3rem 0}
.branch-bottom-actions{margin:.75rem 0}
.identity-quick-links{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:.85rem}
.identity-quick-links .official-site-row{margin:0}
.meta-jump-pill{display:inline-flex;align-items:center;gap:4px;min-height:38px;padding:4px 12px;border-radius:9999px;background:#f8fafc;border:1px solid #cbd5e1;color:#0f2c59;font-size:.84rem;font-weight:650;text-decoration:none}
.meta-jump-pill:hover{border-color:#0f766e;color:#0f766e;background:#f0fdfa}
.college-metadata{padding:1rem 1.15rem}
.college-meta-head h2{margin:0 0 .75rem;font-size:1.05rem;color:#0f2c59}
.meta-compact-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 14px;margin:0}
.meta-compact-item{background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:8px 11px;min-width:0}
.meta-item-full{grid-column:1 / -1}
.meta-compact-item dt{font-size:.76rem;font-weight:700;color:#64748b;margin:0 0 2px;display:flex;align-items:center;gap:4px}
.meta-compact-item dd{margin:0;font-size:.9rem;font-weight:600;color:#0f172a;line-height:1.45;overflow-wrap:anywhere}
.meta-sources-drawer{margin-top:.85rem;border-top:1px solid #f1f5f9;padding-top:.45rem}
.meta-sources-drawer>summary{cursor:pointer;font-size:.82rem;font-weight:650;color:#64748b;min-height:36px;display:flex;align-items:center}
@media(max-width:520px){.meta-compact-grid{grid-template-columns:1fr}}
</style><style>.entry-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.75rem}.entry-card{margin:.4rem 0;display:flex;flex-direction:column}.entry-card h3{margin:.1rem 0}.entry-card p{margin:.35rem 0 auto}.entry-card .action{align-self:flex-start}.start-guidance{margin:1rem 0 1.5rem}.unsure summary{min-height:44px;padding:.4rem 0;font-weight:700}.unsure p{margin:.65rem 0}.compare-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.75rem;align-items:start}.compare-field{margin:.4rem 0;min-width:0}.compare-field h2{line-height:1.4;overflow-wrap:anywhere}.compare-programme{font-weight:700}.compare-field dl{margin:.5rem 0;border-top:1px solid #d8dde6}.compare-field dl div{padding:.55rem 0;border-bottom:1px solid #d8dde6}.compare-field dt{font-size:.9rem;color:#4a5870}.compare-field dd{margin:.1rem 0 0}.compare-field .evidence{margin:.5rem 0;padding:.5rem}.programme-college{font-weight:600;margin:.7rem 0}.college-glance h2{margin-top:0}.evidence a{display:inline-flex;align-items:center;min-height:44px}.reflection h2{margin-top:0}.next-step .primary{margin-bottom:.2rem}.explanation h2{margin:.1rem 0 .4rem}.explanation p{margin:.4rem 0}.explanation.next-step{margin:.75rem 0}@media(max-width:480px){.source-notice{font-size:.9rem;line-height:1.55;padding:.5rem .7rem}}@media(max-width:600px){.entry-grid,.compare-grid{grid-template-columns:1fr}.entry-card{margin:.2rem 0}.entry-card .action{align-self:stretch;text-align:center}.start-guidance .primary{display:block;width:100%}.compare-field{margin:.2rem 0}}@media(min-width:768px){.results{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.75rem}.result-card{margin:0}.filter-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.filters{max-width:none}.compare-grid{gap:1rem}}@media(min-width:1080px){.results,.compare-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.filter-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(max-width:480px){main{padding:16px}}</style><style>.compact-courses-section{margin:1.25rem 0}.compact-courses-section h2{font-size:1.15rem;margin:0 0 .75rem;color:#172033}.compact-course-list{display:flex;flex-direction:column;gap:.5rem}.compact-course-row{display:flex;align-items:center;justify-content:space-between;padding:.75rem 1rem;background:#ffffff;border:1px solid #d8dde6;border-radius:8px;text-decoration:none;color:#172033;transition:border-color .15s ease,background-color .15s ease;min-height:48px}.compact-course-row:hover{border-color:#0f766e;background:#f0fdfa}.compact-course-left{display:flex;align-items:center;gap:.6rem;flex-wrap:wrap}.compact-course-name{font-size:.95rem;font-weight:600;color:#134e4a}.compact-course-arrow{font-size:1.1rem;font-weight:700;color:#0f766e;margin-left:.5rem}.branch-list-container{display:flex;flex-direction:column;gap:.5rem;margin:.75rem 0}.branch-card-row{display:flex;align-items:center;gap:.75rem;padding:.75rem 1rem;background:#ffffff;border:1px solid #d8dde6;border-radius:8px;text-decoration:none;color:#172033;transition:border-color .15s ease,background-color .15s ease;min-height:52px}.branch-card-row:hover{border-color:#0f766e;background:#f0fdfa}.branch-card-icon{display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:8px;background:#f0fdfa;color:#0f766e;flex-shrink:0}.branch-card-content{flex:1;min-width:0}.branch-card-top{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap}.branch-card-name{font-size:.95rem;font-weight:600;color:#134e4a}.branch-code-pill{font-size:.75rem;font-weight:700;padding:2px 7px;border-radius:6px;background:#e2e8f0;color:#334155;letter-spacing:.02em}.branch-card-tags{margin-top:.25rem;display:flex;flex-wrap:wrap;gap:.3rem}.branch-card-arrow{font-size:1.1rem;font-weight:700;color:#0f766e;margin-left:.5rem}.result-card-meta{font-size:.88rem;color:#475569;margin:.35rem 0 .6rem}.result-actions{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;margin-top:.6rem}.college-title-link{color:#0f4c81;text-decoration:underline;text-decoration-color:#0d9488;text-underline-offset:4px;font-weight:700;display:inline-block;transition:color .15s ease,text-decoration-color .15s ease}.college-title-link:hover,.college-title-link:focus{color:#0f766e;text-decoration-color:#0f766e}.search-prompt-card{padding:1.5rem;text-align:center;background:#ffffff;border:1px solid #d8dde6;border-radius:12px;margin:1.25rem 0}.search-prompt-card h3{margin:0 0 .5rem;color:#172033;font-size:1.15rem}.search-prompt-card p{margin:0 0 1rem;color:#475569}.search-prompt-card .prompt-actions{display:flex;justify-content:center;gap:.75rem;flex-wrap:wrap}.card-accent-teal{border-left:4px solid #0f766e!important}.card-accent-blue{border-left:4px solid #2563eb!important}.card-accent-slate{border-left:4px solid #64748b!important}.result-card{background:#ffffff;border:1.5px solid #e2e8f0;border-radius:14px;padding:1.15rem 1.25rem;margin:.85rem 0;box-shadow:0 1px 3px rgba(0,0,0,.04);transition:transform .15s ease,box-shadow .15s ease,border-color .15s ease}.result-card:hover{transform:translateY(-2px);box-shadow:0 4px 14px rgba(0,0,0,.07)}.result-card-top{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.4rem;margin-bottom:.55rem}.result-card-chips{display:flex;align-items:center;gap:.4rem;flex-wrap:wrap}.meta-chip{display:inline-flex;align-items:center;gap:.35rem;font-size:.8rem;padding:3px 9px;border-radius:6px;background:#f8fafc;border:1px solid #e2e8f0;color:#334155}.chip-code{font-weight:700;color:#0f766e;background:#f0fdfa;border-color:#ccfbf1}.chip-district{color:#475569}.result-card-title{font-size:1.1rem;margin:.35rem 0 .65rem;line-height:1.45}.college-title-link{color:#0f2c59;text-decoration:none;font-weight:750;transition:color .15s ease}.college-title-link:hover,.college-title-link:focus{color:#0f766e;text-decoration:underline}.result-card-footer{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.5rem;margin-top:.6rem;padding-top:.6rem;border-top:1px solid #f1f5f9}.offerings-count-pill{display:inline-flex;align-items:center;gap:.35rem;font-size:.82rem;font-weight:600;color:#475569;background:#f1f5f9;padding:3px 9px;border-radius:9999px}.view-programmes-link{font-size:.85rem;font-weight:700;color:#0f766e;text-decoration:none}.view-programmes-link:hover{text-decoration:underline}.journey-return{margin-top:2.5rem;padding-top:1.25rem;border-top:1px solid #e2e8f0;text-align:center}.journey-return-link{display:inline-flex;align-items:center;gap:.4rem;font-size:.88rem;font-weight:600;color:#64748b;text-decoration:none;padding:.4rem .9rem;border-radius:8px;background:#f8fafc;border:1px solid #e2e8f0;transition:all .15s ease}.journey-return-link:hover{color:#0f766e;background:#f0fdfa;border-color:#99f6e4}@media(max-width:767px){.notice{display:none !important}.breadcrumbs{font-size:.82rem;gap:.15rem .35rem}}</style></head><body>${renderSiteHeader(lang, isColleges ? "colleges" : "review", en ? `<a lang="ta" href="${route}?${esc(swapped.toString())}">தமிழ்</a><span lang="en" aria-current="page"><span class="lang-long">English</span><span class="lang-short">EN</span></span>` : `<span lang="ta" aria-current="page">தமிழ்</span><a lang="en" href="${route}?${esc(swapped.toString())}"><span class="lang-long">English</span><span class="lang-short">EN</span></a>`, isColleges ? undefined : "owner")}<main>${aiReturnBanner}<p class="notice">${notice}</p>${breadcrumbs}${body}<footer class="journey-return"><a class="text-link journey-return-link" href="/journey?step=awareness&amp;lang=${lang}"><span aria-hidden="true">←</span> ${t("வழிகாட்டலை முதலில் இருந்து தொடங்கு","Start the guided journey")}</a></footer></main>${renderIndependenceFooter(lang)}${renderSiteBottomNav(lang, "colleges")}</body></html>`;
}
