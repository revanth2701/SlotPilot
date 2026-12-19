// Company facts used across the site. Change them here only.
export const STARTED_YEAR = 2021;      // started helping clients (registered as a company in 2024)
export const REGISTERED_YEAR = 2024;

// Full years since we started, e.g. 5 in 2026.
export const yearsOfExperience = () => new Date().getFullYear() - STARTED_YEAR;
export const currentYear = () => new Date().getFullYear();
