// Company facts used across the site. Change them here only.
export const STARTED_YEAR = 2021;      // started helping clients (registered as a company in 2024)
export const REGISTERED_YEAR = 2024;

// Contact details already published on the site.
export const CONTACT_EMAIL = "info@slotpilot.in";
export const INSTAGRAM_URL = "https://www.instagram.com/slotpilot99/";
export const EXTENSION_URL = "https://chromewebstore.google.com/detail/imlemolchemgjgefpfnjgadhoadcklhn"; // SlotPilot slot-booking extension (monitor & auto-book visa slots) on the Chrome Web Store
export const WHATSAPP_CHANNEL_URL = "https://whatsapp.com/channel/0029VbERhZbAjPXJm8EKGP2n"; // free slot alerts channel

// Track record (confirmed by SlotPilot, December 2026).
export const VISAS_PROCESSED = 10000;  // shown as 10,000+
export const STUDENTS_PLACED = 100;    // students who got university admission, shown as 100+
export const fmt = (n) => n.toLocaleString("en-IN");

// Full years since we started, e.g. 5 in 2026.
export const yearsOfExperience = () => new Date().getFullYear() - STARTED_YEAR;
export const currentYear = () => new Date().getFullYear();
