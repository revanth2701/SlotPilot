export default function ExtensionSection() {
  return (
    <section className="mx-auto max-w-4xl px-6 py-16 text-center">
      <h2 className="text-3xl font-bold">US Visa Slots, Without Refreshing All Day</h2>
      <p className="mt-4 text-base leading-relaxed">
        SlotPilot's free Chrome extension monitors US visa appointment slots for every
        visa type — H1B, H4, B1/B2, F1, F2, L1, L2, J1, O1, TN, E2, K1 and immigrant
        visas — from all countries, and alerts you the moment a slot opens. No
        activation required.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-4">
        <a
          href="https://chromewebstore.google.com/detail/slotpilot/imlemolchemgjgefpfnjgadhoadcklhn"
          target="_blank"
          rel="noreferrer"
          className="rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground"
        >
          Add SlotPilot to Chrome — Free
        </a>
        <a
          href="https://whatsapp.com/channel/0029VbERhZbAjPXJm8EKGP2n"
          target="_blank"
          rel="noreferrer"
          className="rounded-full border px-6 py-3 font-semibold"
        >
          Daily Visa Alerts on WhatsApp
        </a>
      </div>
    </section>
  );
}
