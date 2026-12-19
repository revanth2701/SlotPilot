import { useEffect } from "react";
import { useLocation } from "react-router-dom";

// Browser-tab title and search description for each page.
const PAGES = {
  "/": ["SlotPilot | Study Abroad & Visa Consultancy", "SlotPilot guides students and travellers from choosing a university to filling the DS-160."],
  "/higher-education": ["Study Abroad | SlotPilot", "Masters applications for the USA, UK, Canada, Ireland, Germany and Australia, with SlotPilot's consultants."],
  "/visa-start": ["Visa Services | SlotPilot", "Find the right visa and start your application with SlotPilot."],
  "/visa-services": ["Visa Services | SlotPilot", "Compare visa requirements by country and start your application with SlotPilot."],
  "/visa-application": ["Visa Application | SlotPilot", "Your visa application with SlotPilot."],
  "/colleges": ["Colleges | SlotPilot", "Explore universities and colleges by country."],
  "/communities": ["Communities | SlotPilot", "Questions, tips and experiences from students and travellers."],
  "/ds-160": ["DS-160 Application | SlotPilot", "Fill in your DS-160 answers online. Your SlotPilot advisor prepares the official form."],
  "/slots": ["Recent Slots Availability | SlotPilot", "Recently found US visa appointment dates by country, visa type and visa centre, updated every few minutes."],
  "/website-privacy": ["Privacy Policy | SlotPilot", "How SlotPilot collects, uses and protects your information."],
  "/privacy-policy": ["Extension Privacy Policy | SlotPilot", "Privacy policy for SlotPilot's browser extension."],
  "/terms-of-service": ["Terms of Service | SlotPilot", "The terms for using SlotPilot's website and services."],
  "/student-login": ["Student Login | SlotPilot", "Sign in to your SlotPilot student account."],
  "/employer-login": ["Staff Login | SlotPilot", "Sign in to SlotPilot's staff area."],
  "/reset-password": ["Reset Password | SlotPilot", "Reset your SlotPilot password."],
  "/journey": ["Your Journey | SlotPilot", "Plan your study-abroad journey with SlotPilot."],
  "/student-dashboard-new": ["Student Dashboard | SlotPilot", "Your SlotPilot student dashboard."],
  "/admin/dashboard": ["Admin Dashboard | SlotPilot", "SlotPilot admin dashboard."],
};
const NOT_FOUND = ["Page not found | SlotPilot", "This page doesn't exist on SlotPilot."];

export default function RouteTitle() {
  const { pathname } = useLocation();
  useEffect(() => {
    const [title, description] = PAGES[pathname.replace(/\/+$/, "") || "/"] || NOT_FOUND;
    document.title = title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", description);
  }, [pathname]);
  return null;
}
