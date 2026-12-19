import test from "node:test";
import assert from "node:assert/strict";
import { loadApprovedDirectory } from "../../src/m4/approved-directory-preview.mjs";
import {
  loadApprovedCollegeFields,
  parseApprovedOfficialWebsite,
  normalizeCanonicalDistrictKey,
} from "../../src/m4/approved-college-fields.ts";
import { COHORT_300_METADATA } from "../../src/m5/cohort-metadata.ts";
import { GOVERNED_PILOT } from "../../src/m4/governed-pilot.ts";
import { renderGovernedPilot } from "../../src/ui/m4-governed-pilot.ts";
import { renderM5GuidancePage } from "../../src/ui/m5-guidance-view.ts";

const approvedDir = loadApprovedDirectory();
const renderColleges = (query: string) =>
  renderGovernedPilot(new URLSearchParams(query), GOVERNED_PILOT, approvedDir, "/colleges");

test("SF-02a census: 300 governed identities reconcile approved districts/websites while strictly keeping 19 district holds", () => {
  const fields = loadApprovedCollegeFields();
  const codes = Object.keys(COHORT_300_METADATA);
  assert.equal(codes.length, 300);

  let approvedDistrictCount = 0;
  let heldDistrictCount = 0;
  let verifiedWebsiteCount = 0;
  let heldWebsiteCount = 0;

  for (const code of codes) {
    const rec = fields.get(code);
    assert.ok(rec, `Missing provenance entry for Cohort 300 college ${code}`);
    if (rec.districtHeld) {
      heldDistrictCount++;
      assert.equal(rec.district, null, `Held district for ${code} must remain null`);
    } else {
      approvedDistrictCount++;
      assert.ok(rec.district && rec.district.length > 0, `Supported district missing for ${code}`);
    }
    if (rec.officialWebsite?.status === "VERIFIED_BOOKLET_URL") {
      verifiedWebsiteCount++;
    } else if (!rec.officialWebsite) {
      heldWebsiteCount++;
    }
  }

  assert.equal(approvedDistrictCount, 281);
  assert.equal(heldDistrictCount, 19);
  assert.equal(heldWebsiteCount, 6); // 1301, 1424, 1510, 1516, 2345, 2776
  assert.ok(verifiedWebsiteCount >= 290);
});

test("SF-02a IFET (1408) reconciles Villupuram across search, district filters, college details, compare, and M5 guidance", () => {
  for (const lang of ["en", "ta"] as const) {
    const expectedDistLabel = lang === "en" ? "District" : "மாவட்டம்";

    // Filter with both official "Viluppuram" and common spelling "Villupuram"
    for (const distParam of ["Viluppuram", "Villupuram"]) {
      const searchHtml = renderColleges(`lang=${lang}&view=colleges&district=${distParam}`);
      assert.match(searchHtml, /IFET College of Engineering/, `1408 missing under district=${distParam}`);
      assert.match(searchHtml, /District: Villupuram|மாவட்டம்: Villupuram/);
    }

    const collegeHtml = renderColleges(`lang=${lang}&view=college&college=1408`);
    assert.match(collegeHtml, new RegExp(`<dt>${expectedDistLabel}</dt><dd>Villupuram</dd>`));
    assert.doesNotMatch(
      collegeHtml,
      lang === "en"
        ? /<dt>District<\/dt><dd>Not known<\/dd>/
        : /<dt>மாவட்டம்<\/dt><dd>தெரியவில்லை<\/dd>/
    );

    const detailHtml = renderColleges(`lang=${lang}&view=detail&college=1408&programme=CS`);
    assert.match(detailHtml, new RegExp(`<dt>${expectedDistLabel}</dt><dd>Villupuram</dd>`));

    const compareHtml = renderColleges(`lang=${lang}&view=compare&pick=1%7ECS&pick=1408%7ECS`);
    assert.match(compareHtml, new RegExp(`<dt>${expectedDistLabel}</dt><dd>Villupuram</dd>`));

    // Zero duplicate Viluppuram/Villupuram in district dropdown
    const m4DistrictMatches = collegeHtml.match(/<option value="Vill?upp?uram"/gi) ?? [];
    assert.equal(m4DistrictMatches.length, 0);
    const collegesPageHtml = renderColleges(`lang=${lang}&view=colleges`);
    const ddMatches = collegesPageHtml.match(/<option value="Vill?upp?uram"/gi) ?? [];
    assert.equal(ddMatches.length, 1, "Colleges dropdown must have exactly one Villupuram entry");

    const m5Html = renderM5GuidancePage(new URLSearchParams({ lang, q: "1408" }));
    assert.match(m5Html, /IFET College of Engineering/);
    assert.match(m5Html, /Villupuram/);
    const m5FormHtml = renderM5GuidancePage(new URLSearchParams({ lang, tab: "comparison" }));
    const m5DistOpts = m5FormHtml.match(/<option value="Vill?upp?uram"/gi) ?? [];
    assert.equal(m5DistOpts.length, 1, "M5 dropdown must have exactly one Villupuram entry");
  }
});

test("SF-02a fixes swapped TNEA college code identities (2603, 2615, 3465, 3018, 4023, 4024, 5017, 5022, 5911, 4967)", () => {
  assert.equal(COHORT_300_METADATA["2603"].district, "Krishnagiri");
  assert.match(COHORT_300_METADATA["2603"].name, /Bargur/i);
  assert.equal(COHORT_300_METADATA["2615"].district, "Salem");
  assert.match(COHORT_300_METADATA["2615"].name, /Karuppur/i);
  assert.equal(COHORT_300_METADATA["3465"].district, "Tiruchirappalli");
  assert.match(COHORT_300_METADATA["3465"].name, /Srirangam/i);
  assert.equal(COHORT_300_METADATA["3018"].district, "Nagapattinam");
  assert.match(COHORT_300_METADATA["3018"].name, /Thirukkuvalai/i);
  assert.equal(COHORT_300_METADATA["4023"].district, "Kanniyakumari");
  assert.match(COHORT_300_METADATA["4023"].name, /Nagercoil/i);
  assert.equal(COHORT_300_METADATA["4024"].district, "Thoothukudi");
  assert.match(COHORT_300_METADATA["4024"].name, /V\.O\.C\./i);
  assert.equal(COHORT_300_METADATA["5017"].district, "Ramanathapuram");
  assert.match(COHORT_300_METADATA["5017"].name, /Ramanathapuram/i);
  assert.equal(COHORT_300_METADATA["5022"].district, "Dindigul");
  assert.match(COHORT_300_METADATA["5022"].name, /Dindigul/i);
  assert.equal(COHORT_300_METADATA["5911"].district, "Madurai");
  assert.match(COHORT_300_METADATA["5911"].name, /P\.T\.R\./i);
  assert.equal(COHORT_300_METADATA["4967"].districtHeld, true);
  assert.match(COHORT_300_METADATA["4967"].name, /Veerasamy Chettiar/i);
  assert.equal(normalizeCanonicalDistrictKey("Sivaganga"), normalizeCanonicalDistrictKey("Sivagangai"));
});

test("SF-02a preserves holds on conflicting and previous-year records (1303, 4967, 1510, 1516, 1102)", () => {
  for (const code of ["1303", "4967", "1510", "1516", "1102"]) {
    const collegeEn = renderColleges(`lang=en&view=college&college=${code}`);
    assert.match(collegeEn, /<dt>District<\/dt><dd>Not known<\/dd>/, `Held college ${code} must keep District: Not known`);
    assert.match(collegeEn, /under review|Not known/i);
  }
  const m5_1303 = renderM5GuidancePage(new URLSearchParams({ lang: "en", q: "1303" }));
  assert.match(m5_1303, /District: Under review/);
  const m5CglFilter = renderM5GuidancePage(new URLSearchParams({ lang: "en", district: "Chengalpattu" }));
  assert.doesNotMatch(m5CglFilter, /college-card-1303/);
});

test("SF-02b official URLs normalize valid booklet sites, refuse guessing malformed/multi URLs, and guide independent checks", () => {
  assert.equal(parseApprovedOfficialWebsite("www.ifet.ac.in")?.href, "https://www.ifet.ac.in/");
  assert.equal(parseApprovedOfficialWebsite("https://ceg.annauniv.edu/")?.href, "https://ceg.annauniv.edu/");
  assert.equal(parseApprovedOfficialWebsite("www.annauniv.edu/www.mitindia.edu")?.status, "MULTI_URL_UNSPLIT");
  assert.equal(parseApprovedOfficialWebsite("www.annauniv.edu/www.mitindia.edu")?.href, null);
  assert.equal(parseApprovedOfficialWebsite("www:ganapathyeng.edu.in")?.status, "MALFORMED_SOURCE_STRING");
  assert.equal(parseApprovedOfficialWebsite("www:ganapathyeng.edu.in")?.href, null);

  for (const lang of ["en", "ta"] as const) {
    const ifetCollege = renderColleges(`lang=${lang}&view=college&college=1408`);
    assert.match(ifetCollege, /href="https:\/\/www\.ifet\.ac\.in\/"/);
    assert.match(ifetCollege, /80 \/ 121/);
    assert.match(ifetCollege, /Mandatory Disclosure|NIRF|Placements|வேலைவாய்ப்பு/i);
    assert.match(ifetCollege, /Laboratories|ஆய்வகங்கள்/i);
    assert.match(ifetCollege, /Internships|இண்டர்ன்ஷிப்/i);
    assert.match(ifetCollege, /Hostel|விடுதி/i);

    const ifetDetail = renderColleges(`lang=${lang}&view=detail&college=1408&programme=CS`);
    assert.match(ifetDetail, /href="https:\/\/www\.ifet\.ac\.in\/"/);
    assert.match(ifetDetail, /Verified facts|சரிபார்க்கப்பட்ட/);

    // Held profile dead-end replaced cleanly with official portal verification guidance
    const held1102 = renderColleges(`lang=${lang}&view=college&college=1102`);
    assert.doesNotMatch(held1102, /Additional college details are not yet available here|கூடுதல் கல்லூரி விவரங்கள் இங்கு இன்னும் கிடைக்கவில்லை/);
    assert.match(held1102, /https:\/\/www\.tneaonline\.org\//);
    assert.match(held1102, /1102/);

    const m5_1408 = renderM5GuidancePage(new URLSearchParams({ lang, q: "1408" }));
    assert.match(m5_1408, /href="https:\/\/www\.ifet\.ac\.in\/"/);
    assert.match(m5_1408, /\/colleges\?view=college(?:&amp;|&)college=1408/);
  }
});
