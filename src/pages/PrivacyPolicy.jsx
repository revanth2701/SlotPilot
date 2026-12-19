import PageShell from "@/components/site/PageShell";
import sections from "./extensionPrivacyPolicy.json";

export default function PrivacyPolicy() {
  return (
    <PageShell>
    <main className="max-w-3xl mx-auto px-5 py-10 sm:py-14 leading-relaxed">
      <nav className="mb-8 flex gap-5 text-primary underline" aria-label="Privacy navigation">
        <a href="/">SlotPilot home</a>
        <a href="/website-privacy">Website services privacy policy</a>
      </nav>
      {sections.filter(Boolean).map((section, index) => {
        if (index === 0) return <h1 key={index} className="text-3xl font-bold mb-6">{section}</h1>;
        if (/^\d+\. /.test(section)) return <h2 key={index} className="text-xl font-semibold mt-8 mb-3">{section}</h2>;
        return <p key={index} className="mb-4 whitespace-pre-line text-muted-foreground">{section}</p>;
      })}
      <a className="text-primary underline" href="mailto:info@slotpilot.in">Contact SlotPilot</a>
    </main>
    </PageShell>
  );
}
