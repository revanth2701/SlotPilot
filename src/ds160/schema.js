// The DS-160 (Online Nonimmigrant Visa Application) as data: pages, questions,
// show/hide rules and "Add Another" lists. Field ids follow the DS-160's own
// field names where possible so saved answers can be mapped back to the real form.
//
// Field types:
//   text, textarea, select, yesno, date, phone, email
//   list    – repeatable group ("Add Another"), value is an array of objects
//   heading – a sub-heading with optional help text
// Common options:
//   req      – required (default true for inputs)
//   na       – label of a "Does Not Apply" / "Do Not Know" checkbox
//   showIf   – (answers, item) => boolean
//   help     – small help text under the question
import {
  COUNTRIES, INDIAN_STATES, US_STATES, MARITAL_STATUS, US_STATUS, ADDRESS_TYPE, PASSPORT_TYPE,
  WHO_IS_PAYING, PAYER_RELATIONSHIP, STAY_UNITS, POC_RELATIONSHIP, OCCUPATIONS, SOCIAL_MEDIA,
} from "./options";

export const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

export const LOCATIONS = [
  "INDIA, CHENNAI", "INDIA, HYDERABAD", "INDIA, KOLKATA", "INDIA, MUMBAI", "INDIA, NEW DELHI",
  "OTHER (I WILL TELL MY AGENT)",
];

export const SECURITY_QUESTIONS = [
  "WHAT IS THE GIVEN NAME OF YOUR MOTHER'S MOTHER?",
  "WHAT IS THE GIVEN NAME OF YOUR FATHER'S FATHER?",
  "WHAT IS YOUR MOTHER'S MAIDEN NAME?",
  "WHAT WAS YOUR CHILDHOOD NICKNAME?",
  "IN WHAT CITY DID YOU MEET YOUR SPOUSE/SIGNIFICANT OTHER?",
  "WHAT IS THE NAME OF YOUR FAVORITE CHILDHOOD FRIEND?",
  "WHAT STREET DID YOU LIVE ON IN THIRD GRADE?",
  "WHAT IS YOUR OLDEST SIBLING'S BIRTHDAY MONTH AND YEAR?",
  "WHAT IS THE MIDDLE NAME OF YOUR YOUNGEST CHILD?",
  "WHAT IS YOUR OLDEST SIBLING'S MIDDLE NAME?",
  "WHAT SCHOOL DID YOU ATTEND FOR SIXTH GRADE?",
  "WHAT WAS THE NAME OF YOUR FIRST STUFFED ANIMAL?",
  "IN WHAT CITY OR TOWN DID YOUR MOTHER AND FATHER MEET?",
  "WHAT WAS THE LAST NAME OF YOUR THIRD GRADE TEACHER?",
  "IN WHAT CITY OR TOWN WAS YOUR FIRST JOB?",
  "WHAT IS THE NAME OF THE PLACE YOUR WEDDING RECEPTION WAS HELD?",
  "WHAT IS THE NAME OF A COLLEGE YOU APPLIED TO BUT DIDN'T ATTEND?",
];

// Purpose of trip → "Specify" options, as on the DS-160.
export const PURPOSES = {
  "FOREIGN GOVERNMENT OFFICIAL (A)": ["AMBASSADOR OR PUBLIC MINISTER (A1)", "CAREER DIPLOMAT/CONSULAR OFFICER (A1)", "SPOUSE OF AN A1 (A1)", "CHILD OF AN A1 (A1)", "FOREIGN OFFICIAL/EMPLOYEE (A2)", "SPOUSE OF AN A2 (A2)", "CHILD OF AN A2 (A2)", "PERSONAL EMP. OF AN A1 OR A2 (A3)"],
  "TEMP. BUSINESS PLEASURE VISITOR (B)": ["BUSINESS & TOURISM (TEMPORARY VISITOR) (B1/B2)", "BUSINESS/CONFERENCE (B1)", "TOURISM/MEDICAL TREATMENT (B2)"],
  "ALIEN IN TRANSIT (C)": ["CREWMEMBER IN TRANSIT (C1/D)", "TRANSIT (C1)", "TRANSIT TO UN HEADQUARTERS (C2)", "FOREIGN GOVERNMENT OFFICIAL IN TRANSIT (C3)"],
  "CREWMEMBER (D)": ["CREWMEMBER (D)"],
  "TREATY TRADER OR INVESTOR (E)": ["TREATY TRADER (E1)", "TREATY INVESTOR (E2)", "SPOUSE OF AN E1 (E1)", "CHILD OF AN E1 (E1)", "SPOUSE OF AN E2 (E2)", "CHILD OF AN E2 (E2)"],
  "ACADEMIC OR LANGUAGE STUDENT (F)": ["STUDENT (F1)", "SPOUSE OF AN F1 (F2)", "CHILD OF AN F1 (F2)"],
  "INTERNATIONAL ORGANIZATION REP./EMP. (G)": ["PRINCIPAL REPRESENTATIVE (G1)", "OTHER REPRESENTATIVE (G2)", "INTERNATIONAL ORG. EMPLOYEE (G4)", "PERSONAL EMP. OF A G1-G4 (G5)"],
  "TEMPORARY WORKER (H)": ["SPECIALTY OCCUPATION (H1B)", "AGRICULTURAL WORKER (H2A)", "NONAGRICULTURAL WORKER (H2B)", "TRAINEE (H3)", "SPOUSE OF AN H1B (H4)", "CHILD OF AN H1B (H4)"],
  "FOREIGN MEDIA REPRESENTATIVE (I)": ["FOREIGN MEDIA REPRESENTATIVE (I)", "SPOUSE OF AN I (I)", "CHILD OF AN I (I)"],
  "EXCHANGE VISITOR (J)": ["EXCHANGE VISITOR (J1)", "SPOUSE OF A J1 (J2)", "CHILD OF A J1 (J2)"],
  "INTRACOMPANY TRANSFEREE (L)": ["INTRACOMPANY TRANSFEREE (L1)", "SPOUSE OF AN L1 (L2)", "CHILD OF AN L1 (L2)"],
  "VOCATIONAL/NONACADEMIC STUDENT (M)": ["STUDENT (M1)", "SPOUSE OF AN M1 (M2)", "CHILD OF AN M1 (M2)"],
  "ALIEN WITH EXTRAORDINARY ABILITY (O)": ["EXTRAORDINARY ABILITY (O1)", "ALIEN ACCOMPANYING/ASSISTING (O2)", "SPOUSE OF AN O1 (O3)", "CHILD OF AN O1 (O3)"],
  "INTERNATIONALLY RECOGNIZED ALIEN (P)": ["INTERNATIONALLY RECOGNIZED ALIEN (P1)", "ARTIST/ENTERTAINER EXCHANGE (P2)", "ARTIST/ENTERTAINER (P3)", "SPOUSE OF A P (P4)", "CHILD OF A P (P4)"],
  "CULTURAL EXCHANGE VISITOR (Q)": ["CULTURAL EXCHANGE VISITOR (Q1)"],
  "RELIGIOUS WORKER (R)": ["RELIGIOUS WORKER (R1)", "SPOUSE OF AN R1 (R2)", "CHILD OF AN R1 (R2)"],
  "NAFTA/USMCA PROFESSIONAL (TD/TN)": ["CANADIAN/MEXICAN PROFESSIONAL (TN)", "SPOUSE OF A TN (TD)", "CHILD OF A TN (TD)"],
  "OTHER": ["OTHER"],
};

// ---- small builders -------------------------------------------------------
const f = (type) => (id, label, o = {}) => ({ type, id, label, req: true, ...o });
const text = f("text");
const area = f("textarea");
const date = f("date");
const phone = f("phone");
const email = f("email");
const yesno = f("yesno");
const sel = (id, label, options, o = {}) => ({ type: "select", id, label, options, req: true, ...o });
const list = (id, label, fields, o = {}) => ({ type: "list", id, label, fields, addLabel: "Add Another", ...o });
const head = (text, help) => ({ type: "heading", text, help });
const opt = { req: false };
const yes = (id) => (a) => a[id] === "Yes";
const no = (id) => (a) => a[id] === "No";
const itemYes = (id) => (a, item) => item?.[id] === "Yes";

// An address block. `us` = U.S. address (state list + ZIP); otherwise state/postal code + country.
const address = (p, { us = false, showIf, country = !us } = {}) => [
  text(p + "_LN1", "Street Address (Line 1)", { showIf }),
  text(p + "_LN2", "Street Address (Line 2)", { ...opt, showIf, help: "Optional" }),
  text(p + "_CITY", "City", { showIf }),
  us
    ? sel(p + "_STATE", "State", US_STATES, { showIf })
    : text(p + "_STATE", "State/Province", { na: "Does Not Apply", showIf, suggest: INDIAN_STATES }),
  text(p + "_POSTAL_CD", us ? "ZIP Code" : "Postal Zone/ZIP Code", { na: "Does Not Apply", showIf, pattern: us ? "zip" : undefined }),
  ...(country ? [sel(p + "_CNTRY", "Country/Region", COUNTRIES, { showIf })] : []),
];

const explain = (id, showIf) => area(id + "_EXPL", "Explain", { showIf });
const sbQ = (id, label) => [yesno(id, label), explain(id, yes(id))];

const married = (a) => ["MARRIED", "COMMON LAW MARRIAGE", "CIVIL UNION/DOMESTIC PARTNERSHIP", "LEGALLY SEPARATED"].includes(a.APP_MARITAL_STATUS);
const notWorking = (a) => ["HOMEMAKER", "NOT EMPLOYED", "RETIRED", ""].includes(a.PRESENT_OCCUPATION || "");

// ---- pages ------------------------------------------------------------------
export const SECTIONS = [
  {
    id: "personal1", nav: "Personal", title: "Personal Information 1",
    fields: [
      text("APP_SURNAME", "Surnames", { help: "Enter all surnames (last names) exactly as in your passport.", name: true }),
      text("APP_GIVEN_NAME", "Given Names", { help: "If your passport doesn't include a given name, enter FNU.", name: true }),
      text("APP_FULL_NAME_NATIVE", "Full Name in Native Alphabet", { na: "Does Not Apply/Technology Not Available", upper: false }),
      yesno("OtherNames", "Have you ever used other names (i.e., maiden, religious, professional, alias, etc.)?"),
      list("DListAlias", "Other names", [text("SURNAME", "Other Surnames Used", { name: true }), text("GIVEN_NAME", "Other Given Names Used", { name: true })], { showIf: yes("OtherNames") }),
      yesno("TelecodeQuestion", "Do you have a telecode that represents your name?"),
      text("APP_TelecodeSURNAME", "Telecode Surnames", { showIf: yes("TelecodeQuestion"), pattern: "digits" }),
      text("APP_TelecodeGIVEN_NAME", "Telecode Given Names", { showIf: yes("TelecodeQuestion"), pattern: "digits" }),
      sel("APP_GENDER", "Sex", ["MALE", "FEMALE"]),
      sel("APP_MARITAL_STATUS", "Marital Status", MARITAL_STATUS),
      area("APP_OTHER_MARITAL_STATUS", "Explain", { showIf: (a) => a.APP_MARITAL_STATUS === "OTHER" }),
      head("Date and Place of Birth"),
      date("APP_DOB", "Date of Birth", { past: true }),
      text("APP_POB_CITY", "City"),
      text("APP_POB_ST_PROVINCE", "State/Province", { na: "Does Not Apply" }),
      sel("APP_POB_CNTRY", "Country/Region", COUNTRIES),
    ],
  },
  {
    id: "personal2", nav: "Personal", title: "Personal Information 2",
    fields: [
      sel("APP_NATL", "Country/Region of Origin (Nationality)", COUNTRIES),
      yesno("APP_OTH_NATL_IND", "Do you hold or have you held any nationality other than the one indicated above on nationality?"),
      list("dtlOTHER_NATL", "Other nationality", [
        sel("OTHER_NATL", "Other Country/Region of Origin (Nationality)", COUNTRIES),
        yesno("OTHER_PPT_IND", "Do you hold a passport for the other country/region of origin (nationality) above?"),
        text("OTHER_PPT_NUM", "Passport Number", { showIf: itemYes("OTHER_PPT_IND") }),
      ], { showIf: yes("APP_OTH_NATL_IND") }),
      yesno("PermResOtherCntryInd", "Are you a permanent resident of a country/region other than your country/region of origin (nationality) indicated above?"),
      list("dtlOthPermResCntry", "Permanent resident country", [sel("OthPermResCntry", "Other Permanent Resident Country/Region", COUNTRIES)], { showIf: yes("PermResOtherCntryInd") }),
      text("APP_NATIONAL_ID", "National Identification Number", { na: "Does Not Apply" }),
      text("APP_SSN", "U.S. Social Security Number", { na: "Does Not Apply", pattern: "ssn", placeholder: "123-45-6789" }),
      text("APP_TAX_ID", "U.S. Taxpayer ID Number", { na: "Does Not Apply" }),
    ],
  },
  {
    id: "travel", nav: "Travel", title: "Travel Information",
    fields: [
      head("Purpose of Trip to the U.S."),
      sel("PurposeOfTrip", "Purpose of Trip to the U.S.", Object.keys(PURPOSES)),
      { type: "select", id: "PurposeOfTripSpecify", label: "Specify", req: true, options: (a) => PURPOSES[a.PurposeOfTrip] || [], showIf: (a) => !!a.PurposeOfTrip },
      yesno("SpecificTravel", "Have you made specific travel plans?"),
      date("ARRIVAL_US_DATE", "Date of Arrival in U.S.", { showIf: yes("SpecificTravel") }),
      text("ArriveFlight", "Arrival Flight", { ...opt, showIf: yes("SpecificTravel"), help: "If known" }),
      text("ArriveCity", "Arrival City", { showIf: yes("SpecificTravel") }),
      date("DEPARTURE_US_DATE", "Date of Departure from U.S.", { showIf: yes("SpecificTravel"), after: "ARRIVAL_US_DATE" }),
      text("DepartFlight", "Departure Flight", { ...opt, showIf: yes("SpecificTravel"), help: "If known" }),
      text("DepartCity", "Departure City", { showIf: yes("SpecificTravel") }),
      list("dtlTravelLoc", "Locations you plan to visit in the U.S.", [text("SPECTRAVEL_LOCATION", "Location")], { showIf: yes("SpecificTravel") }),
      date("TRAVEL_DTE", "Intended Date of Arrival", { showIf: no("SpecificTravel"), future: true }),
      text("TRAVEL_LOS", "Intended Length of Stay in U.S.", { showIf: (a) => a.SpecificTravel === "No" && a.TRAVEL_LOS_CD !== "LESS THAN 24 HOURS", pattern: "digits", short: true }),
      sel("TRAVEL_LOS_CD", "Unit", STAY_UNITS, { showIf: no("SpecificTravel") }),
      head("Address Where You Will Stay in the U.S."),
      ...address("StreetAddress", { us: true }).map((x) => ({ ...x, id: x.id.replace("StreetAddress_", "Travel_") })),
      head("Person/Entity Paying for Your Trip"),
      sel("WhoIsPaying", "Person/Entity Paying for Your Trip", WHO_IS_PAYING),
      text("PayerSurname", "Surnames of Person Paying for Trip", { showIf: (a) => a.WhoIsPaying === "OTHER PERSON", name: true }),
      text("PayerGIVEN_NAME", "Given Names of Person Paying for Trip", { showIf: (a) => a.WhoIsPaying === "OTHER PERSON", name: true }),
      phone("PayerPhone", "Telephone Number", { showIf: (a) => a.WhoIsPaying === "OTHER PERSON" }),
      email("PAYER_EMAIL_ADDR", "Email Address", { showIf: (a) => a.WhoIsPaying === "OTHER PERSON", na: "Does Not Apply" }),
      sel("PayerRelationship", "Relationship to You", PAYER_RELATIONSHIP, { showIf: (a) => a.WhoIsPaying === "OTHER PERSON" }),
      yesno("PayerAddrSameAsInd", "Is the address of the party paying for your trip the same as your Home or Mailing Address?", { showIf: (a) => a.WhoIsPaying === "OTHER PERSON" }),
      text("PayingCompany", "Name of Company/Organization Paying for Trip", { showIf: (a) => a.WhoIsPaying === "OTHER COMPANY/ORGANIZATION" }),
      phone("PayerPhoneCo", "Telephone Number", { showIf: (a) => a.WhoIsPaying === "OTHER COMPANY/ORGANIZATION" }),
      text("CompanyRelation", "Relationship to You", { showIf: (a) => a.WhoIsPaying === "OTHER COMPANY/ORGANIZATION" }),
      ...address("Payer", {
        showIf: (a) => (a.WhoIsPaying === "OTHER PERSON" && a.PayerAddrSameAsInd === "No") || a.WhoIsPaying === "OTHER COMPANY/ORGANIZATION",
      }),
    ],
  },
  {
    id: "companions", nav: "Travel Companions", title: "Travel Companions Information",
    fields: [
      yesno("OtherPersonsTravelingWithYou", "Are there other persons traveling with you?"),
      yesno("GroupTravel", "Are you traveling as part of a group or organization?", { showIf: yes("OtherPersonsTravelingWithYou") }),
      text("GroupName", "Group Name", { showIf: (a) => a.OtherPersonsTravelingWithYou === "Yes" && a.GroupTravel === "Yes" }),
      list("dlTravelCompanions", "Person traveling with you", [
        text("Surname", "Surnames of Person Traveling With You", { name: true }),
        text("GivenName", "Given Names of Person Traveling With You", { name: true }),
        sel("TCRelationship", "Relationship with Person", ["PARENT", "SPOUSE", "CHILD", "OTHER RELATIVE", "FRIEND", "BUSINESS ASSOCIATE", "OTHER"]),
      ], { showIf: (a) => a.OtherPersonsTravelingWithYou === "Yes" && a.GroupTravel === "No" }),
    ],
  },
  {
    id: "prevtravel", nav: "Previous U.S. Travel", title: "Previous U.S. Travel Information",
    fields: [
      yesno("PREV_US_TRAVEL_IND", "Have you ever been in the U.S.?"),
      list("dtlPREV_US_VISIT", "Previous U.S. visit", [
        date("PREV_US_VISIT_DTE", "Date Arrived", { past: true }),
        text("PREV_US_VISIT_LOS", "Length of Stay", { pattern: "digits", short: true }),
        sel("PREV_US_VISIT_LOS_CD", "Unit", STAY_UNITS),
      ], { showIf: yes("PREV_US_TRAVEL_IND"), help: "Provide information on your last five U.S. visits." }),
      yesno("PREV_US_DRIVER_LIC_IND", "Do you or did you ever hold a U.S. Driver's License?", { showIf: yes("PREV_US_TRAVEL_IND") }),
      list("dtlUS_DRIVER_LICENSE", "U.S. driver's license", [
        text("US_DRIVER_LICENSE", "Driver's License Number", { na: "Do Not Know" }),
        sel("US_DRIVER_LICENSE_STATE", "State of Driver's License", US_STATES),
      ], { showIf: (a) => a.PREV_US_TRAVEL_IND === "Yes" && a.PREV_US_DRIVER_LIC_IND === "Yes" }),
      yesno("PREV_VISA_IND", "Have you ever been issued a U.S. Visa?"),
      date("PREV_VISA_ISSUED_DTE", "Date Last Visa Was Issued", { showIf: yes("PREV_VISA_IND"), past: true }),
      text("PREV_VISA_FOIL_NUMBER", "Visa Number", { showIf: yes("PREV_VISA_IND"), na: "Do Not Know", help: "The 8-digit red number on the bottom right of the visa." }),
      yesno("PREV_VISA_SAME_TYPE_IND", "Are you applying for the same type of visa?", { showIf: yes("PREV_VISA_IND") }),
      yesno("PREV_VISA_SAME_CNTRY_IND", "Are you applying in the same country or location where the visa above was issued, and is this country or location your place of principal residence?", { showIf: yes("PREV_VISA_IND") }),
      yesno("PREV_VISA_TEN_PRINT_IND", "Have you been ten-printed?", { showIf: yes("PREV_VISA_IND") }),
      yesno("PREV_VISA_LOST_IND", "Has your U.S. Visa ever been lost or stolen?", { showIf: yes("PREV_VISA_IND") }),
      text("PREV_VISA_LOST_YEAR", "Enter year visa was lost or stolen", { showIf: (a) => a.PREV_VISA_IND === "Yes" && a.PREV_VISA_LOST_IND === "Yes", pattern: "year", short: true }),
      explain("PREV_VISA_LOST", (a) => a.PREV_VISA_IND === "Yes" && a.PREV_VISA_LOST_IND === "Yes"),
      yesno("PREV_VISA_CANCELLED_IND", "Has your U.S. Visa ever been cancelled or revoked?", { showIf: yes("PREV_VISA_IND") }),
      explain("PREV_VISA_CANCELLED", (a) => a.PREV_VISA_IND === "Yes" && a.PREV_VISA_CANCELLED_IND === "Yes"),
      ...sbQ("PREV_VISA_REFUSED_IND", "Have you ever been refused a U.S. Visa, or been refused admission to the United States, or withdrawn your application for admission at the port of entry?"),
      ...sbQ("IV_PETITION_IND", "Has anyone ever filed an immigrant petition on your behalf with the United States Citizenship and Immigration Services?"),
    ],
  },
  {
    id: "address", nav: "Address and Phone", title: "Address and Phone Information",
    fields: [
      head("Home Address"),
      ...address("APP_ADDR"),
      yesno("MailingAddrSame", "Is your Mailing Address the same as your Home Address?"),
      ...address("MAILING_ADDR", { showIf: no("MailingAddrSame") }),
      head("Phone"),
      phone("APP_HOME_TEL", "Primary Phone Number"),
      phone("APP_MOBILE_TEL", "Secondary Phone Number", { na: "Does Not Apply" }),
      phone("APP_BUS_TEL", "Work Phone Number", { na: "Does Not Apply" }),
      yesno("AddPhone", "Have you used any other phone numbers in the last five years?"),
      list("dtlAddPhone", "Additional phone number", [phone("AddPhoneInfo", "Additional Phone Number")], { showIf: yes("AddPhone") }),
      head("Email Address"),
      email("APP_EMAIL_ADDR", "Email Address"),
      yesno("AddEmail", "Have you used any other email addresses in the last five years?"),
      list("dtlAddEmail", "Additional email address", [email("AddEmailInfo", "Additional Email Address")], { showIf: yes("AddEmail") }),
      head("Social Media", "Select each social media platform you have used within the last five years and enter your username or handle. Choose NONE if you have not used social media."),
      list("dtlSocial", "Social media", [
        sel("SocialMediaPlatform", "Social Media Provider/Platform", SOCIAL_MEDIA),
        text("SocialMediaIdent", "Social Media Identifier", { upper: false, showIf: (a, item) => item?.SocialMediaPlatform !== "NONE" }),
      ], { min: 1 }),
      yesno("UsedOtherSocialMedia", "Do you wish to provide information about your presence on any other websites or applications you have used within the last five years to create or share content (photos, videos, status updates, etc.)?"),
      list("dtlAddSocial", "Other website or application", [
        text("AddSocialPlatform", "Additional Social Media Platform"),
        text("AddSocialHandle", "Additional Social Media Handle", { upper: false }),
      ], { showIf: yes("UsedOtherSocialMedia") }),
    ],
  },
  {
    id: "passport", nav: "Passport", title: "Passport Information",
    fields: [
      sel("PPT_TYPE", "Passport/Travel Document Type", PASSPORT_TYPE),
      area("PptOtherExpl", "Explain", { showIf: (a) => a.PPT_TYPE === "OTHER" }),
      text("PPT_NUM", "Passport/Travel Document Number", { pattern: "passport" }),
      text("PPT_BOOK_NUM", "Passport Book Number", { na: "Does Not Apply" }),
      sel("PPT_ISSUED_CNTRY", "Country/Authority that Issued Passport/Travel Document", COUNTRIES),
      head("Where was the Passport/Travel Document Issued?"),
      text("PPT_ISSUED_IN_CITY", "City"),
      text("PPT_ISSUED_IN_STATE", "State/Province", { ...opt, help: "If shown on passport" }),
      sel("PPT_ISSUED_IN_CNTRY", "Country/Region", COUNTRIES),
      date("PPT_ISSUED_DTE", "Issuance Date", { past: true }),
      date("PPT_EXPIRE_DTE", "Expiration Date", { na: "No Expiration", after: "PPT_ISSUED_DTE" }),
      yesno("LOST_PPT_IND", "Have you ever lost a passport or had one stolen?"),
      list("dtlLostPPT", "Lost or stolen passport", [
        text("LOST_PPT_NUM", "Passport/Travel Document Number", { na: "Do Not Know" }),
        sel("LOST_PPT_NATL", "Country/Authority that Issued Passport/Travel Document", COUNTRIES),
        area("LOST_PPT_EXPL", "Explain"),
      ], { showIf: yes("LOST_PPT_IND") }),
    ],
  },
  {
    id: "uscontact", nav: "U.S. Contact", title: "U.S. Point of Contact Information",
    fields: [
      head("Contact Person or Organization in the United States", "Provide a contact person or an organization (at least one)."),
      text("US_POC_SURNAME", "Surnames", { na: "Do Not Know", name: true }),
      text("US_POC_GIVEN_NAME", "Given Names", { na: "Do Not Know", name: true }),
      text("US_POC_ORGANIZATION", "Organization Name", { na: "Do Not Know" }),
      sel("US_POC_REL_TO_APP", "Relationship to You", POC_RELATIONSHIP),
      head("U.S. Point of Contact Address and Phone Number"),
      ...address("US_POC_ADDR", { us: true }),
      phone("US_POC_HOME_TEL", "Phone Number"),
      email("US_POC_EMAIL_ADDR", "Email Address", { na: "Does Not Apply" }),
    ],
  },
  {
    id: "relatives", nav: "Family", title: "Family Information: Relatives",
    fields: [
      head("Father's Full Name and Date of Birth"),
      text("FATHER_SURNAME", "Surnames", { na: "Do Not Know", name: true }),
      text("FATHER_GIVEN_NAME", "Given Names", { na: "Do Not Know", name: true }),
      date("FATHER_DOB", "Date of Birth", { na: "Do Not Know", past: true }),
      yesno("FATHER_LIVE_IN_US_IND", "Is your father in the U.S.?"),
      sel("FATHER_US_STATUS", "Father's Status", US_STATUS, { showIf: yes("FATHER_LIVE_IN_US_IND") }),
      head("Mother's Full Name and Date of Birth"),
      text("MOTHER_SURNAME", "Surnames", { na: "Do Not Know", name: true }),
      text("MOTHER_GIVEN_NAME", "Given Names", { na: "Do Not Know", name: true }),
      date("MOTHER_DOB", "Date of Birth", { na: "Do Not Know", past: true }),
      yesno("MOTHER_LIVE_IN_US_IND", "Is your mother in the U.S.?"),
      sel("MOTHER_US_STATUS", "Mother's Status", US_STATUS, { showIf: yes("MOTHER_LIVE_IN_US_IND") }),
      head("Relatives in the U.S."),
      yesno("US_IMMED_RELATIVE_IND", "Do you have any immediate relatives, not including parents, in the United States?", { help: "Immediate relatives means fiancé/fiancée, spouse, children or siblings." }),
      list("dlUSRelatives", "Immediate relative", [
        text("US_REL_SURNAME", "Surnames", { name: true }),
        text("US_REL_GIVEN_NAME", "Given Names", { name: true }),
        sel("US_REL_TYPE", "Relationship to You", ["SPOUSE", "FIANCÉ/FIANCÉE", "CHILD", "SIBLING"]),
        sel("US_REL_STATUS", "Relative's Status", US_STATUS.filter((s) => !/DON'T KNOW/.test(s)).concat(["OTHER/I DON'T KNOW"])),
      ], { showIf: yes("US_IMMED_RELATIVE_IND") }),
      yesno("US_OTHER_RELATIVE_IND", "Do you have any other relatives in the United States?", { showIf: no("US_IMMED_RELATIVE_IND") }),
    ],
  },
  {
    id: "spouse", nav: "Family", title: "Family Information: Spouse", showIf: married,
    fields: [
      text("SpouseSurname", "Spouse's Surnames (as in Spouse's Passport)", { name: true }),
      text("SpouseGivenName", "Spouse's Given Names (as in Spouse's Passport)", { name: true }),
      date("SpouseDOB", "Spouse's Date of Birth", { past: true }),
      sel("SpouseNatDropDownList", "Spouse's Country/Region of Origin (Nationality)", COUNTRIES),
      text("SpousePOBCity", "Spouse's Place of Birth: City", { na: "Do Not Know" }),
      sel("SpousePOBCountry", "Spouse's Place of Birth: Country/Region", COUNTRIES),
      sel("SpouseAddressType", "Spouse's Address", ADDRESS_TYPE),
      ...address("SPOUSE_ADDR", { showIf: (a) => a.SpouseAddressType === "OTHER (SPECIFY ADDRESS)" }),
    ],
  },
  {
    id: "deceased", nav: "Family", title: "Family Information: Deceased Spouse", showIf: (a) => a.APP_MARITAL_STATUS === "WIDOWED",
    fields: [
      text("DSurname", "Surnames", { name: true }),
      text("DGivenName", "Given Names", { name: true }),
      date("DDOB", "Date of Birth", { past: true }),
      sel("DNat", "Country/Region of Origin (Nationality)", COUNTRIES),
      text("DPOBCity", "Place of Birth: City", { na: "Do Not Know" }),
      sel("DPOBCountry", "Place of Birth: Country/Region", COUNTRIES),
    ],
  },
  {
    id: "former", nav: "Family", title: "Family Information: Former Spouse", showIf: (a) => a.APP_MARITAL_STATUS === "DIVORCED",
    fields: [
      text("NumberOfPrevSpouses", "Number of Former Spouses", { pattern: "digits", short: true }),
      list("DListSpouse", "Former spouse", [
        text("SURNAME", "Surnames", { name: true }),
        text("GIVEN_NAME", "Given Names", { name: true }),
        date("DOB", "Date of Birth", { past: true }),
        sel("SpouseNat", "Country/Region of Origin (Nationality)", COUNTRIES),
        text("SpousePOBCity", "Place of Birth: City", { na: "Do Not Know" }),
        sel("SpousePOBCountry", "Place of Birth: Country/Region", COUNTRIES),
        date("Dom", "Date of Marriage", { past: true }),
        date("DomEnd", "Date Marriage Ended", { past: true, after: "Dom" }),
        area("HowMarriageEnded", "How the Marriage Ended"),
        sel("MarriageEnded_CNTRY", "Country/Region Marriage was Terminated", COUNTRIES),
      ], { min: 1 }),
    ],
  },
  {
    id: "work1", nav: "Work / Education / Training", title: "Present Work/Education/Training Information",
    fields: [
      sel("PRESENT_OCCUPATION", "Primary Occupation", OCCUPATIONS),
      text("ExplainOtherPresentOccupation", "Specify Other", { showIf: (a) => a.PRESENT_OCCUPATION === "OTHER" }),
      area("PRESENT_OCCUPATION_EXPL", "Explain", { showIf: (a) => a.PRESENT_OCCUPATION === "NOT EMPLOYED" }),
      text("EmpSchName", "Present Employer or School Name", { showIf: (a) => !notWorking(a) }),
      ...address("WORK_EDUC_ADDR", { showIf: (a) => !notWorking(a) }),
      phone("WORK_EDUC_TEL", "Phone Number", { showIf: (a) => !notWorking(a) }),
      date("EMP_DATE_FROM", "Start Date", { showIf: (a) => !notWorking(a), past: true }),
      text("CURR_MONTHLY_SALARY", "Monthly Income in Local Currency (if employed)", { showIf: (a) => !notWorking(a), na: "Does Not Apply", pattern: "digits" }),
      area("DESCRIBE_DUTIES", "Briefly describe your duties", { showIf: (a) => !notWorking(a) }),
    ],
  },
  {
    id: "work2", nav: "Work / Education / Training", title: "Previous Work/Education/Training Information",
    fields: [
      yesno("PreviouslyEmployed", "Were you previously employed?"),
      list("dtlPrevEmpl", "Previous employer", [
        text("EmployerName", "Employer Name"),
        ...address("EmployerStreetAddress").map((x) => ({ ...x, id: x.id.replace("EmployerStreetAddress_", "Employer_") })),
        phone("EmployerPhone", "Telephone Number"),
        text("JobTitle", "Job Title"),
        text("SupervisorSurname", "Supervisor's Surname", { na: "Do Not Know", name: true }),
        text("SupervisorGivenName", "Supervisor's Given Names", { na: "Do Not Know", name: true }),
        date("EmpDateFrom", "Employment Date From", { past: true }),
        date("EmpDateTo", "Employment Date To", { past: true, after: "EmpDateFrom" }),
        area("DescribeDuties", "Briefly describe your duties"),
      ], { showIf: yes("PreviouslyEmployed") }),
      yesno("OtherEduc", "Have you attended any educational institutions at a secondary level or above?"),
      list("dtlPrevEduc", "Educational institution", [
        text("SchoolName", "Name of Institution"),
        ...address("School"),
        text("SchoolCourseOfStudy", "Course of Study"),
        date("SchoolFromDate", "Date of Attendance From", { past: true }),
        date("SchoolToDate", "Date of Attendance To", { after: "SchoolFromDate" }),
      ], { showIf: yes("OtherEduc") }),
    ],
  },
  {
    id: "work3", nav: "Work / Education / Training", title: "Additional Work/Education/Training Information",
    fields: [
      yesno("CLAN_TRIBE_IND", "Do you belong to a clan or tribe?"),
      text("CLAN_TRIBE_NAME", "Clan or Tribe Name", { showIf: yes("CLAN_TRIBE_IND") }),
      list("dtlLANGUAGES", "Language", [text("LANGUAGE_NAME", "Language Name")], { min: 1, help: "Provide a list of languages you speak." }),
      yesno("COUNTRIES_VISITED_IND", "Have you traveled to any countries/regions within the last five years?"),
      list("dtlCountriesVisited", "Country visited", [sel("COUNTRIES_VISITED", "Country/Region", COUNTRIES)], { showIf: yes("COUNTRIES_VISITED_IND") }),
      yesno("ORGANIZATION_IND", "Have you belonged to, contributed to, or worked for any professional, social, or charitable organization?"),
      list("dtlORGANIZATIONS", "Organization", [text("ORGANIZATION_NAME", "Organization Name")], { showIf: yes("ORGANIZATION_IND") }),
      ...sbQ("SPECIALIZED_SKILLS_IND", "Do you have any specialized skills or training, such as firearms, explosives, nuclear, biological, or chemical experience?"),
      yesno("MILITARY_SERVICE_IND", "Have you ever served in the military?"),
      list("dtlMILITARY_SERVICE", "Military service", [
        sel("MILITARY_SVC_CNTRY", "Name of Country/Region", COUNTRIES),
        text("MILITARY_SVC_BRANCH", "Branch of Service"),
        text("MILITARY_SVC_RANK", "Rank/Position"),
        text("MILITARY_SVC_SPECIALTY", "Military Specialty"),
        date("MILITARY_SVC_FROM", "Date of Service From", { past: true }),
        date("MILITARY_SVC_TO", "Date of Service To", { past: true, after: "MILITARY_SVC_FROM" }),
      ], { showIf: yes("MILITARY_SERVICE_IND") }),
      ...sbQ("INSURGENT_ORG_IND", "Have you ever served in, been a member of, or been involved with a paramilitary unit, vigilante unit, rebel group, guerrilla group, or insurgent organization?"),
    ],
  },
  {
    id: "security1", nav: "Security and Background", title: "Security and Background: Part 1",
    fields: [
      ...sbQ("Disease", "Do you have a communicable disease of public health significance? (Communicable diseases of public significance include chancroid, gonorrhea, granuloma inguinale, infectious leprosy, lymphogranuloma venereum, infectious stage syphilis, active tuberculosis, and other diseases as determined by the Department of Health and Human Services.)"),
      ...sbQ("Disorder", "Do you have a mental or physical disorder that poses or is likely to pose a threat to the safety or welfare of yourself or others?"),
      ...sbQ("Druguser", "Are you or have you ever been a drug abuser or addict?"),
    ],
  },
  {
    id: "security2", nav: "Security and Background", title: "Security and Background: Part 2",
    fields: [
      ...sbQ("Arrested", "Have you ever been arrested or convicted for any offense or crime, even though subject of a pardon, amnesty, or other similar action?"),
      ...sbQ("ControlledSubstances", "Have you ever violated, or engaged in a conspiracy to violate, any law relating to controlled substances?"),
      ...sbQ("Prostitution", "Are you coming to the United States to engage in prostitution or unlawful commercialized vice or have you been engaged in prostitution or procuring prostitutes within the past 10 years?"),
      ...sbQ("MoneyLaundering", "Have you ever been involved in, or do you seek to engage in, money laundering?"),
      ...sbQ("HumanTrafficking", "Have you ever committed or conspired to commit a human trafficking offense in the United States or outside the United States?"),
      ...sbQ("AssistedSevereTrafficking", "Have you ever knowingly aided, abetted, assisted or colluded with an individual who has committed, or conspired to commit a severe human trafficking offense in the United States or outside the United States?"),
      ...sbQ("HumanTraffickingRelated", "Are you the spouse, son, or daughter of an individual who has committed or conspired to commit a human trafficking offense in the United States or outside the United States and have you, within the last five years, knowingly benefited from the trafficking activities?"),
    ],
  },
  {
    id: "security3", nav: "Security and Background", title: "Security and Background: Part 3",
    fields: [
      ...sbQ("IllegalActivity", "Do you seek to engage in espionage, sabotage, export control violations, or any other illegal activity while in the United States?"),
      ...sbQ("TerroristActivity", "Do you seek to engage in terrorist activities while in the United States or have you ever engaged in terrorist activities?"),
      ...sbQ("TerroristSupport", "Have you ever or do you intend to provide financial assistance or other support to terrorists or terrorist organizations?"),
      ...sbQ("TerroristOrg", "Are you a member or representative of a terrorist organization?"),
      ...sbQ("TerroristRel", "Are you the spouse, son, or daughter of an individual who has engaged in terrorist activity, including providing financial assistance or other support to terrorists or terrorist organizations, in the last five years?"),
      ...sbQ("Genocide", "Have you ever ordered, incited, committed, assisted, or otherwise participated in genocide?"),
      ...sbQ("Torture", "Have you ever committed, ordered, incited, assisted, or otherwise participated in torture?"),
      ...sbQ("ExViolence", "Have you committed, ordered, incited, assisted, or otherwise participated in extrajudicial killings, political killings, or other acts of violence?"),
      ...sbQ("ChildSoldier", "Have you ever engaged in the recruitment or the use of child soldiers?"),
      ...sbQ("ReligiousFreedom", "Have you, while serving as a government official, been responsible for or directly carried out, at any time, particularly severe violations of religious freedom?"),
      ...sbQ("PopulationControls", "Have you ever been directly involved in the establishment or enforcement of population controls forcing a woman to undergo an abortion against her free choice or a man or a woman to undergo sterilization against his or her free will?"),
      ...sbQ("Transplant", "Have you ever been directly involved in the coercive transplantation of human organs or bodily tissue?"),
    ],
  },
  {
    id: "security4", nav: "Security and Background", title: "Security and Background: Part 4",
    fields: [
      ...sbQ("ImmigrationFraud", "Have you ever sought to obtain or assist others to obtain a visa, entry into the United States, or any other United States immigration benefit by fraud or willful misrepresentation or other unlawful means?"),
      ...sbQ("Deport", "Have you ever been removed or deported from any country?"),
    ],
  },
  {
    id: "security5", nav: "Security and Background", title: "Security and Background: Part 5",
    fields: [
      ...sbQ("ChildCustody", "Have you ever withheld custody of a U.S. citizen child outside the United States from a person granted legal custody by a U.S. court?"),
      ...sbQ("VotingViolation", "Have you voted in the United States in violation of any law or regulation?"),
      ...sbQ("RenounceExp", "Have you ever renounced United States citizenship for the purposes of avoiding taxation?"),
      ...sbQ("AttWoReimb", "Have you attended a public elementary school on student (F) status or a public secondary school after November 30, 1996 without reimbursing the school?"),
    ],
  },
];

export const visibleSections = (answers) => SECTIONS.filter((s) => !s.showIf || s.showIf(answers));
