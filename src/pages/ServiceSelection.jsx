import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  ArrowRight,
  Globe2,
  GraduationCap,
  Plane,
  Users,
  Check,
  Plus,
  Menu,
  X,
  Sun,
  Moon,
  Compass,
} from "lucide-react";
import "./ServiceSelection.css";

const services = [
  {
    number: "01",
    icon: GraduationCap,
    title: "Study somewhere extraordinary.",
    label: "Higher education",
    description:
      "Find your direction with university discovery, application guidance, and support for your next academic chapter.",
    tags: ["University discovery", "Application guidance"],
    path: "/higher-education",
    action: "Explore education",
    className: "education",
  },
  {
    number: "02",
    icon: Plane,
    title: "Make your next move.",
    label: "Visa services",
    description:
      "Navigate your options and prepare for the application process with guidance tailored to your travel plans.",
    tags: ["Travel & study", "Work & family"],
    path: "/visa-start",
    action: "Explore visa services",
    className: "visa",
  },
  {
    number: "03",
    icon: Users,
    title: "Find your people, everywhere.",
    label: "Communities",
    description:
      "Meet people on a similar journey. Share experiences, ask questions, and feel a little more at home.",
    tags: ["Student networks", "Shared experiences"],
    path: "/communities",
    action: "Find your community",
    className: "community",
  },
];
const faqs = [
  [
    "Where should I start?",
    "Choose higher education if you are exploring universities, visa services for help with your travel plans, or communities to connect with others. If you are unsure, email info@slotpilot.in and tell us what you have in mind.",
  ],
  [
    "Can I explore universities before applying?",
    "Yes. Start with higher education to explore destinations and universities before deciding on your next step.",
  ],
  [
    "How do I find out about fees and timelines?",
    "Contact our team with your destination and the service you need. Fees and timelines depend on your circumstances. Request the relevant details before committing to a service.",
  ],
  [
    "Is a visa or university admission guaranteed?",
    "No. Admissions and visa decisions are made by the relevant universities and authorities. Guidance and application support cannot guarantee an outcome.",
  ],
  [
    "Does the SlotPilot extension require activation?",
    "No. SlotPilot extension version 3.0.1 does not require an activation code or a separate SlotPilot account. Its Chrome Web Store submission is currently under review. You can read its dedicated privacy policy using the link in the footer.",
  ],
];

export default function ServiceSelection() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [dark, setDark] = useState(() =>
    document.documentElement.classList.contains("dark"),
  );
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    try {
      localStorage.setItem("theme", dark ? "dark" : "light");
    } catch {
      /* Storage may be unavailable. */
    }
  }, [dark]);
  const closeMenu = () => setMenuOpen(false);
  return (
    <div className={`sp-home ${dark ? "sp-dark" : ""}`}>
      <a className="sp-skip" href="#main">
        Skip to content
      </a>
      <header className="sp-header">
        <div className="sp-shell sp-nav">
          <Link to="/" className="sp-brand" aria-label="SlotPilot home">
            <span className="sp-brandmark">
              <Compass size={25} strokeWidth={1.7} />
            </span>
            slotpilot<span className="sp-brand-dot">.</span>
          </Link>
          <nav className="sp-desktop-nav" aria-label="Main navigation">
            <a href="#services">Our services</a>
            <a href="#approach">How it works</a>
            <Link to="/communities">Community</Link>
          </nav>
          <div className="sp-nav-actions">
            <button
              className="sp-icon-button"
              onClick={() => setDark(!dark)}
              aria-label={`Switch to ${dark ? "light" : "dark"} mode`}
            >
              {dark ? <Sun size={19} /> : <Moon size={19} />}
            </button>
            <a className="sp-contact" href="mailto:info@slotpilot.in">
              Let’s talk <ArrowUpRight size={17} />
            </a>
            <button
              className="sp-icon-button sp-menu-toggle"
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
              aria-label={menuOpen ? "Close navigation" : "Open navigation"}
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {menuOpen ? <X /> : <Menu />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav
            id="mobile-navigation"
            className="sp-mobile-nav"
            aria-label="Mobile navigation"
          >
            <a href="#services" onClick={closeMenu}>
              Our services
            </a>
            <a href="#approach" onClick={closeMenu}>
              How it works
            </a>
            <Link to="/communities" onClick={closeMenu}>
              Community
            </Link>
            <a href="mailto:info@slotpilot.in">Contact us</a>
          </nav>
        )}
      </header>
      <main id="main">
        <section className="sp-shell sp-hero">
          <div className="sp-hero-copy">
            <div className="sp-eyebrow">
              <span /> YOUR NEXT CHAPTER STARTS HERE
            </div>
            <h1>
              A world of
              <br />
              possibilities.
              <br />
              <em>A clearer path.</em>
            </h1>
            <p>
              Big plans deserve a little direction. From studying abroad to your
              next visa, we help you take the next step with confidence.
            </p>
            <div className="sp-hero-actions">
              <a className="sp-button sp-button-primary" href="#services">
                Find your path <ArrowUpRight size={20} />
              </a>
              <a className="sp-text-link" href="#approach">
                Meet your next step <ArrowRight size={17} />
              </a>
            </div>
            <div className="sp-hero-note">
              <Globe2 size={18} />
              <span>Education. Visas. A community beyond borders.</span>
            </div>
          </div>
          <div className="sp-hero-art">
            <img
              className="sp-hero-photo"
              src="/images/countries/United%20States.jpg"
              alt="Sunlit coastline and city skyline in the United States"
              fetchPriority="high"
              width="1080"
              height="624"
            />
            <div className="sp-photo-shade" />
            <div className="sp-photo-top">
              <span>
                <Globe2 size={15} /> GO BEYOND THE FAMILIAR
              </span>
              <ArrowUpRight size={24} />
            </div>
            <div className="sp-photo-caption">
              <span>New places. New perspectives.</span>
              <strong>
                Your future
                <br />
                has no borders.
              </strong>
            </div>
            <div className="sp-boarding">
              <span className="sp-boarding-icon">
                <Plane size={22} />
              </span>
              <div>
                <small>YOUR NEXT DESTINATION</small>
                <strong>Something extraordinary.</strong>
              </div>
              <ArrowUpRight size={22} />
            </div>
          </div>
        </section>
        <div className="sp-principles">
          <div className="sp-shell">
            <span>A little clarity goes a long way.</span>
            <span>
              <Check size={17} /> Guidance for your goals
            </span>
            <span>
              <Check size={17} /> One step at a time
            </span>
            <span>
              <Check size={17} /> Connections that matter
            </span>
          </div>
        </div>
        <section id="services" className="sp-shell sp-section">
          <div className="sp-section-heading">
            <div>
              <div className="sp-eyebrow">01 / FIND YOUR DIRECTION</div>
              <h2>
                Different dreams.
                <br />
                One place to start.
              </h2>
            </div>
            <p>
              Wherever you’re headed, choose the support that fits your journey.
            </p>
          </div>
          <div className="sp-service-grid">
            {services.map(({ icon: Icon, ...service }) => (
              <article
                className={`sp-service ${service.className}`}
                key={service.number}
              >
                <div className="sp-service-top">
                  <span className="sp-service-icon">
                    <Icon size={26} strokeWidth={1.6} />
                  </span>
                  <span>{service.number}</span>
                </div>
                <p className="sp-service-label">{service.label}</p>
                <h3>{service.title}</h3>
                <p className="sp-service-description">{service.description}</p>
                <div className="sp-tags">
                  {service.tags.map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>
                <Link to={service.path}>
                  {service.action}
                  <ArrowUpRight size={22} />
                </Link>
              </article>
            ))}
          </div>
        </section>
        <section className="sp-destination-section">
          <div className="sp-shell">
            <div className="sp-section-heading">
              <div>
                <div className="sp-eyebrow">A BIGGER WORLD IS WAITING</div>
                <h2>Picture your next chapter.</h2>
              </div>
              <Link className="sp-text-link" to="/higher-education">
                Explore study destinations <ArrowUpRight size={18} />
              </Link>
            </div>
            <div className="sp-destinations">
              {[
                {
                  name: "United Kingdom",
                  tag: "A fresh perspective",
                  image: "United Kingdom.jpg",
                },
                { name: "Canada", tag: "Room to grow", image: "Canada.jpg" },
                {
                  name: "Australia",
                  tag: "A new horizon",
                  image: "Australia.jpg",
                },
              ].map((item) => (
                <Link
                  to="/higher-education"
                  className="sp-destination"
                  key={item.name}
                  aria-label={`Explore education destinations including ${item.name}`}
                >
                  <img
                    loading="lazy"
                    src={`/images/countries/${encodeURIComponent(item.image)}`}
                    alt={`A view of ${item.name}`}
                    width="600"
                    height="450"
                  />
                  <div>
                    <span>{item.tag}</span>
                    <h3>{item.name}</h3>
                  </div>
                  <span className="sp-destination-arrow">
                    <ArrowUpRight size={22} />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
        <section id="approach" className="sp-shell sp-section sp-approach">
          <div>
            <div className="sp-eyebrow">
              02 / LESS GUESSWORK. MORE DIRECTION.
            </div>
            <h2>
              Big moves.
              <br />
              Manageable steps.
            </h2>
            <p className="sp-approach-intro">
              You don’t need every answer today.
              <br />
              Just a good place to begin.
            </p>
            <a className="sp-text-link" href="mailto:info@slotpilot.in">
              Let’s work out your next step <ArrowUpRight size={18} />
            </a>
          </div>
          <ol className="sp-steps">
            {[
              [
                "Tell us where you want to go",
                "Start with your goals, destination, and the kind of support you’re looking for.",
              ],
              [
                "Understand your options",
                "Explore the relevant services and discuss what your journey could involve.",
              ],
              [
                "Take the next step, prepared",
                "Move forward with a clearer idea of the documents, decisions, and actions ahead.",
              ],
            ].map(([title, body], index) => (
              <li key={title}>
                <span>0{index + 1}</span>
                <div>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
        <section className="sp-shell sp-community-banner">
          <div className="sp-community-symbol" aria-hidden="true">
            <Globe2 strokeWidth={0.7} />
          </div>
          <div>
            <div className="sp-eyebrow">YOU DON’T HAVE TO GO IT ALONE</div>
            <h2>
              New country.
              <br />
              Shared experiences.
            </h2>
            <p>
              Find conversations, connections, and people who understand the
              journey.
            </p>
            <Link className="sp-button sp-button-light" to="/communities">
              Explore the community <ArrowUpRight size={19} />
            </Link>
          </div>
          <div className="sp-community-aside">
            <Users size={34} strokeWidth={1.3} />
            <span>
              A world away.
              <br />A little closer together.
            </span>
          </div>
        </section>
        <section className="sp-shell sp-section sp-faq">
          <div>
            <div className="sp-eyebrow">A LITTLE MORE CLARITY</div>
            <h2>
              Good questions.
              <br />
              Straight answers.
            </h2>
            <p>
              Something else on your mind?
              <br />
              <a href="mailto:info@slotpilot.in">
                We’re a message away <ArrowUpRight size={15} />
              </a>
            </p>
          </div>
          <div className="sp-faq-list">
            {faqs.map(([question, answer]) => (
              <details key={question}>
                <summary>
                  {question}
                  <Plus size={20} />
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>
        <section className="sp-final-cta">
          <div className="sp-shell">
            <div>
              <div className="sp-eyebrow">YOUR NEXT CHAPTER</div>
              <h2>Let’s get you there.</h2>
            </div>
            <a
              className="sp-button sp-button-primary"
              href="mailto:info@slotpilot.in"
            >
              Start a conversation <ArrowUpRight size={21} />
            </a>
          </div>
        </section>
      </main>
      <footer className="sp-footer sp-shell">
        <div className="sp-footer-top">
          <div>
            <Link to="/" className="sp-brand">
              <span className="sp-brandmark">
                <Compass size={25} />
              </span>
              slotpilot<span className="sp-brand-dot">.</span>
            </Link>
            <p>A clearer path to your global ambitions.</p>
            <a href="mailto:info@slotpilot.in">
              info@slotpilot.in <ArrowUpRight size={14} />
            </a>
          </div>
          <div>
            <h3>Explore</h3>
            <Link to="/higher-education">Higher education</Link>
            <Link to="/visa-start">Visa services</Link>
            <Link to="/communities">Communities</Link>
          </div>
          <div>
            <h3>Support</h3>
            <a
              href="https://www.instagram.com/slotpilot99/"
              target="_blank"
              rel="noreferrer"
            >
              Instagram <ArrowUpRight size={14} />
            </a>
            <a href="mailto:info@slotpilot.in">Contact the team</a>
            <a href="/privacy-policy">Extension Privacy Policy</a>
            <Link to="/website-privacy">Website Privacy Policy</Link>
            <Link to="/terms-of-service">Terms of Service</Link>
          </div>
        </div>
        <div className="sp-footer-bottom">
          <span>
            © {new Date().getFullYear()} SlotPilot. All rights reserved.
          </span>
          <div>
            <Link to="/website-privacy">Website privacy</Link>
            <Link to="/terms-of-service">Terms of service</Link>
          </div>
          <span>
            Made for what’s next <ArrowUpRight size={14} />
          </span>
        </div>
      </footer>
    </div>
  );
}
