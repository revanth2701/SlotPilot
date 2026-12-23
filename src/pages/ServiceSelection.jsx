import { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Globe, Users, TrendingUp, Award, Clock, Star, ArrowRight, MapPinIcon, ChevronLeft, ChevronRight, CheckCircle, FileText, Quote } from 'lucide-react';
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import ServiceCards from "@/components/site/ServiceCards";
import { STARTED_YEAR, yearsOfExperience, VISAS_PROCESSED, fmt, CONTACT_EMAIL } from "@/lib/company";


// constant Earth — realistic 3D rotating globe component (uses an equirectangular world-map image at /public/images/world-map.jpg)
const Earth = () => (
  <div className="globe-wrap" aria-hidden="false">
    <style>{`
      .globe-wrap { width:72px; height:72px; display:flex; align-items:center; justify-content:center; }
      .globe { width:64px; height:64px; position:relative; perspective:800px; }
      .globe__sphere {
        width:100%;
        height:100%;
        border-radius:50%;
        background: var(--gradient-primary);
        background-size: cover;
        background-position: 50% 50%;
        box-shadow: inset -10px -6px 24px rgba(0,0,0,0.45), 0 6px 18px rgba(10,20,40,0.25);
        transform: rotateX(15deg) rotateY(0deg);
        transform-style: preserve-3d;
        animation: globeSpin 10s linear infinite;
        will-change: transform;
      }
      .globe__overlay {
        position:absolute;
        inset:0;
        border-radius:50%;
        background: radial-gradient(60% 50% at 30% 25%, rgba(255,255,255,0.35), rgba(255,255,255,0.05) 20%, rgba(0,0,0,0.25) 70%);
        mix-blend-mode: overlay;
        pointer-events:none;
      }
      .globe__shadow {
        position:absolute;
        left:6%;
        top:74%;
        width:86%;
        height:20%;
        border-radius:50%;
        background: radial-gradient(closest-side, rgba(0,0,0,0.28), transparent 60%);
        filter: blur(6px);
        opacity:0.9;
        transform: translateY(6px);
        pointer-events:none;
      }
      @keyframes globeSpin {
        from { transform: rotateX(15deg) rotateY(0deg); }
        to   { transform: rotateX(15deg) rotateY(360deg); }
      }
    `}</style>

    <div className="globe" role="img" aria-label="Revolving globe logo">
      <div className="globe__sphere" />
      <div className="globe__overlay" />
      <div className="globe__shadow" />
    </div>
  </div>
);

/* NOTE: Place a suitable equirectangular world map image at: public/images/world-map.jpg
   Example: download an open-source equirectangular map and save it there so the globe texture looks realistic. */

// Counts up once when it scrolls into view. Defined outside the page so it does not
// restart every time the page re-renders (e.g. when the testimonials rotate).
const CountUp = ({ end, duration = 2000, suffix = "" }) => {
  const [count, setCount] = useState(0);
  const countRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !isVisible) {
          setIsVisible(true);
        }
      },
      { threshold: 0.5 }
    );

    if (countRef.current) {
      observer.observe(countRef.current);
    }

    return () => {
      if (countRef.current) {
        observer.unobserve(countRef.current);
      }
    };
  }, [isVisible]);

  useEffect(() => {
    if (!isVisible) return;

    let startTime;
    const animate = (currentTime) => {
      if (!startTime) startTime = currentTime;
      const progress = Math.min((currentTime - startTime) / duration, 1);
      setCount(Math.floor(progress * end));
      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };
    requestAnimationFrame(animate);
  }, [isVisible, end, duration]);

  return <span ref={countRef}>{count.toLocaleString("en-IN")}{suffix}</span>;
};

// Section title used across the home page: small gold label, heading, one line of text.
const SectionHeading = ({ eyebrow, title, text }) => (
  <div className="mx-auto mb-10 max-w-2xl text-center sm:mb-12">
    <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-gold-text"><span className="h-px w-6 bg-gold/60" aria-hidden="true" />{eyebrow}<span className="h-px w-6 bg-gold/60" aria-hidden="true" /></p>
    <h2 className="sp-heading mt-3 text-3xl font-bold text-foreground sm:text-4xl">{title}</h2>
    {text && <p className="mt-3 text-base leading-relaxed text-muted-foreground sm:text-lg">{text}</p>}
  </div>
);

const ServiceSelection = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [scrollY, setScrollY] = useState(0);
  const [currentTestimonial, setCurrentTestimonial] = useState(0);


  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [location.key]);

  const statistics = [
    { value: VISAS_PROCESSED, suffix: "+", label: "Visas Processed", icon: Globe },
    { value: 98, suffix: "%", label: "Success Rate", icon: TrendingUp },
    { value: 50, suffix: "+", label: "Countries Covered", icon: MapPinIcon },
    { value: yearsOfExperience(), suffix: "+", label: "Years Experience", icon: Award }
  ];

  const testimonials = [
    {
      name: "Priya Sharma",
      service: "Student Visa - USA",
      text: "SlotPilot made my F1 visa process incredibly smooth. Their expertise and guidance helped me get approval on my first attempt!",
      rating: 5,
      image: "PS"
    },
    {
      name: "David Martinez",
      service: "Work Visa - Canada",
      text: "Professional and efficient service. They handled all my documentation and I received my work permit faster than expected.",
      rating: 5,
      image: "DM"
    },
    {
      name: "Aisha Khan",
      service: "Higher Education - UK",
      text: "From university selection to visa approval, SlotPilot supported me at every step. Now I'm studying at my dream university!",
      rating: 5,
      image: "AK"
    },
    {
      name: "James Wilson",
      service: "Tourist Visa - Australia",
      text: "Quick, reliable, and hassle-free. Got my tourist visa approved without any complications. Highly recommended!",
      rating: 5,
      image: "JW"
    }
  ];

  const benefits = [
    { icon: CheckCircle, title: "End-to-End Support", description: "Complete assistance from documentation to approval" },
    { icon: Clock, title: "Fast Processing", description: "Quick turnaround times for all visa types" },
    { icon: Users, title: "Expert Consultants", description: "Experienced team with in-depth knowledge" },
    { icon: Award, title: "High Success Rate", description: "98% approval rate across all services" }
  ];

  const faqs = [
    {
      question: "What documents do I need for a student visa?",
      answer: "Required documents typically include a valid passport, admission letter from university, proof of financial support, academic transcripts, language proficiency test scores, and visa application forms. Our consultants will provide a comprehensive checklist based on your destination country."
    },
    {
      question: "How long does the visa process take?",
      answer: "Processing times vary by country and visa type. Student visas typically take 2-8 weeks, tourist visas 1-4 weeks, and work visas 4-12 weeks. We'll provide accurate timelines based on your specific case."
    },
    {
      question: "What is your success rate?",
      answer: "We maintain a 98% success rate across all our services. Our experienced consultants thoroughly review applications before submission to ensure the highest chances of approval."
    },
    {
      question: "Do you provide post-visa services?",
      answer: "Yes! We offer pre-departure guidance, accommodation assistance, airport pickup arrangements, and ongoing support after you reach your destination."
    },
    {
      question: "How much do your services cost?",
      answer: "Our fees vary based on the service and destination country. We offer transparent pricing with no hidden costs. Contact us for a detailed quote tailored to your needs."
    },
    {
      question: "Can you help with visa rejections?",
      answer: "Absolutely! We specialize in reapplication cases and have successfully helped many clients who faced initial rejections. We'll analyze your case and develop a strong reapplication strategy."
    }
  ];

  useEffect(() => {
    const handleScroll = () => setScrollY(window.scrollY);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const [benefitsVisible, setBenefitsVisible] = useState(false);
  const benefitsRef = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setBenefitsVisible(true);
        }
      },
      { threshold: 0.1 }
    );
    if (benefitsRef.current) {
      observer.observe(benefitsRef.current);
    }
    return () => {
      if (benefitsRef.current) {
        observer.unobserve(benefitsRef.current);
      }
    };
  }, []);

  const nextTestimonial = () => {
    setCurrentTestimonial((prev) => (prev + 1) % testimonials.length);
  };

  const prevTestimonial = () => {
    setCurrentTestimonial((prev) => (prev - 1 + testimonials.length) % testimonials.length);
  };


  return (
    <div className="min-h-screen bg-background relative overflow-hidden flex flex-col overflow-x-hidden">
      <SiteHeader />

      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-[#0a2f63]">
        {/* Light 720p loop (1.4 MB) with a still image; the still alone for people who prefer reduced motion */}
        <video autoPlay loop muted playsInline preload="metadata" poster="/home-hero.jpg" aria-hidden="true"
          className="absolute inset-0 -z-10 h-full w-full object-cover motion-reduce:hidden">
          <source src="/home-hero.mp4" type="video/mp4" />
        </video>
        <img src="/home-hero.jpg" alt="" aria-hidden="true" className="absolute inset-0 -z-10 hidden h-full w-full object-cover motion-reduce:block" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0a2f63]/95 via-[#0a2f63]/80 to-[#0a2f63]/40" />

        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div className="max-w-2xl text-white">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-sm font-medium backdrop-blur">
              <CheckCircle className="h-4 w-4 text-gold" aria-hidden="true" />
              {fmt(VISAS_PROCESSED)}+ visas processed since {STARTED_YEAR}
            </p>
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              Study abroad and visa guidance, <span className="sp-gold-text">done right</span>
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-white/85 sm:text-xl">
              From choosing a university to filling your DS-160, SlotPilot&apos;s consultants guide you through every step.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button size="lg" onClick={() => navigate('/visa-start')} className="h-12 rounded-lg bg-gold px-6 text-base font-semibold text-gold-foreground shadow-glow hover:bg-gold/90">
                Get visa help <ArrowRight className="ml-2 h-5 w-5" aria-hidden="true" />
              </Button>
              <Button size="lg" variant="outline" onClick={() => navigate('/higher-education')} className="h-12 border-white/40 bg-transparent px-6 text-base font-semibold text-white hover:bg-white hover:text-[#0a2f63]">
                Study abroad
              </Button>
            </div>
            <button type="button" onClick={() => navigate('/ds-160')} className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-white/80 underline-offset-4 hover:text-white hover:underline">
              <FileText className="h-4 w-4" aria-hidden="true" /> Already applying? Fill your DS-160 online
            </button>
          </div>
        </div>
      </section>

      {/* Services */}
      <main className="sp-glow-top relative z-10 flex-1 bg-background">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <SectionHeading eyebrow="Our services" title="How we can help"
            text="Experienced consultants guide you through every step, from your first question to your visa appointment." />
          <ServiceCards />
        </div>
      </main>

      {/* Track record */}
      <section aria-labelledby="track-record" className="sp-band border-y border-white/10 bg-[#0a2f63] text-white dark:text-foreground dark:border-white/[0.07]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <h2 id="track-record" className="sr-only">Our track record</h2>
          <dl className="grid grid-cols-2 gap-y-10 lg:grid-cols-4 lg:divide-x lg:divide-white/15 dark:lg:divide-border">
            {statistics.map((stat) => {
              const StatIcon = stat.icon;
              return (
                <div key={stat.label} className="flex flex-col items-center text-center lg:px-6">
                  <StatIcon className="mb-3 h-6 w-6 text-gold" strokeWidth={1.75} aria-hidden="true" />
                  <dd className="sp-stat text-3xl font-bold tabular-nums tracking-tight sm:text-4xl">
                    <CountUp end={stat.value} suffix={stat.suffix} />
                  </dd>
                  <dt className="mt-1 text-sm text-white/70 dark:text-muted-foreground">{stat.label}</dt>
                </div>
              );
            })}
          </dl>
        </div>
      </section>

      {/* Why choose us */}
      <section className="sp-glow-soft bg-muted/50 dark:bg-background">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <SectionHeading eyebrow="Why SlotPilot" title="Our advantages"
            text="A complete, careful approach to every application." />
          <div ref={benefitsRef} className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {benefits.map((benefit, index) => {
              const BenefitIcon = benefit.icon;
              return (
                <div
                  key={benefit.title}
                  style={{ transitionDelay: `${index * 80}ms` }}
                  className={`sp-surface sp-surface-hover rounded-2xl border bg-card p-6 shadow-card transition-all duration-500 ease-out motion-reduce:transition-none ${benefitsVisible ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0 motion-reduce:translate-y-0 motion-reduce:opacity-100"}`}
                >
                  <div className="sp-tile mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-primary/[0.07] text-primary ring-1 ring-inset ring-primary/15 dark:ring-0">
                    <BenefitIcon className="h-[22px] w-[22px]" strokeWidth={1.75} aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-semibold text-foreground">{benefit.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{benefit.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="sp-glow-top bg-background">
        <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <SectionHeading eyebrow="Client stories" title="What our clients say"
            text="Experiences from clients who reached their goals with SlotPilot." />
          <figure className="sp-surface relative overflow-hidden rounded-2xl border bg-card px-6 py-10 text-center shadow-card sm:px-12 sm:py-12" aria-live="polite">
            <span className="pointer-events-none absolute inset-x-16 top-0 hidden h-px bg-gradient-to-r from-transparent via-gold/70 to-transparent dark:block" aria-hidden="true" />
            <Quote className="mx-auto h-8 w-8 text-gold" strokeWidth={1.5} aria-hidden="true" />
            <div className="mt-4 flex justify-center gap-0.5" aria-label={`${testimonials[currentTestimonial].rating} out of 5 stars`}>
              {[...Array(testimonials[currentTestimonial].rating)].map((_, i) => (
                <Star key={i} className="h-4 w-4 fill-gold text-gold" aria-hidden="true" />
              ))}
            </div>
            <blockquote className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-foreground sm:text-xl">
              “{testimonials[currentTestimonial].text}”
            </blockquote>
            <figcaption className="mt-8 flex items-center justify-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground" aria-hidden="true">
                {testimonials[currentTestimonial].image}
              </span>
              <span className="text-left">
                <span className="block font-semibold text-foreground">{testimonials[currentTestimonial].name}</span>
                <span className="block text-sm text-muted-foreground">{testimonials[currentTestimonial].service}</span>
              </span>
            </figcaption>
          </figure>

          <div className="mt-6 flex items-center justify-center gap-2">
            <Button variant="outline" size="icon" onClick={prevTestimonial} aria-label="Previous story" className="h-11 w-11 rounded-full">
              <ChevronLeft className="h-5 w-5" />
            </Button>
            <div className="flex items-center">
              {testimonials.map((t, index) => (
                <button key={t.name} onClick={() => setCurrentTestimonial(index)} aria-label={`Show story ${index + 1}`} aria-current={index === currentTestimonial}
                  className="flex h-11 w-7 items-center justify-center">
                  <span className={`h-1.5 rounded-full transition-all duration-300 ${index === currentTestimonial ? "w-6 bg-primary" : "w-1.5 bg-muted-foreground/30"}`} />
                </button>
              ))}
            </div>
            <Button variant="outline" size="icon" onClick={nextTestimonial} aria-label="Next story" className="h-11 w-11 rounded-full">
              <ChevronRight className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="sp-glow-soft border-t bg-muted/50 dark:border-white/[0.06] dark:bg-background">
        <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <SectionHeading eyebrow="Questions" title="Frequently asked questions"
            text="Answers to common questions about our services." />
          <Accordion type="single" collapsible className="space-y-3">
            {faqs.map((faq, index) => (
              <AccordionItem key={faq.question} value={`item-${index}`} className="sp-surface rounded-xl border border-l-2 bg-card px-5 shadow-sm transition-colors data-[state=open]:border-l-gold">
                <AccordionTrigger className="py-4 text-left text-[15px] font-semibold hover:no-underline">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="pb-4 text-sm leading-relaxed text-muted-foreground">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
          <p className="mt-8 text-center text-sm text-muted-foreground">
            Still have a question?{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-primary underline-offset-4 hover:underline">Email our team</a>
          </p>
        </div>
      </section>

      <SiteFooter />

    </div>
  );
};

export default ServiceSelection;