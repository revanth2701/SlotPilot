import { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { GraduationCap, Plane, Building2, Globe, Users, TrendingUp, Award, Clock, Star, ArrowRight, MapPinIcon, ChevronLeft, ChevronRight, CheckCircle, FileText, Puzzle, Download } from 'lucide-react';
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import { STARTED_YEAR, yearsOfExperience, VISAS_PROCESSED, fmt, EXTENSION_URL } from "@/lib/company";
import { trackClick, CLICK } from "@/lib/track";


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
              <CheckCircle className="h-4 w-4 text-amber-300" aria-hidden="true" />
              {fmt(VISAS_PROCESSED)}+ visas processed since {STARTED_YEAR}
            </p>
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              Study abroad and visa guidance, done right
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-white/85 sm:text-xl">
              From choosing a university to filling your DS-160, SlotPilot&apos;s consultants guide you through every step.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button size="lg" onClick={() => navigate('/visa-start')} className="h-12 bg-amber-400 px-6 text-base font-semibold text-[#0a2f63] hover:bg-amber-300">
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

      {/* Main Content */}
      <main className="relative z-10 flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-12">
          <Badge className="mb-4 px-4 py-2 bg-primary/10 border-primary/20" variant="outline">
            <Building2 className="w-4 h-4 mr-2 text-primary" />
            Our Services
          </Badge>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-4 text-primary dark:text-white">
            Select Your Service
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Expert consultants ready to guide you through every step of your journey
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-8 max-w-7xl mx-auto mb-16">
          {[
            {
              title: "Higher Education",
              desc: "Get guidance for studying abroad, university applications, and academic programs",
              icon: <GraduationCap className="w-8 h-8 text-primary-foreground" />,
              items: ["University Selection", "Document Prep", "Scholarship Guidance", "Application Guidance", "Visa Assistance"],
              buttonText: "Apply for Higher Education",
              buttonIcon: <Building2 className="w-5 h-5 mr-2" />,
              route: "/higher-education"
            },
            {
              title: "Visa Services",
              desc: "Expert assistance for all types of visa applications worldwide",
              icon: <Plane className="w-8 h-8 text-primary-foreground" />,
              items: ["Tourist & Business Visas", "Work & Employment", "Family & Immigration", "Document Review","Visa Assistance"],
              buttonText: "Apply for Visa",
              buttonIcon: <Globe className="w-5 h-5 mr-2" />,
              route: "/visa-start"
            },
            {
              title: "Explore Communities",
              desc: "Connect with students and professionals, ask questions, and learn from experiences",
              icon: <Users className="w-8 h-8 text-primary-foreground" />,
              items: ["Student Networks", "University Groups", "Accommodation", "Tips & Resources","Travel Companion"],
              buttonText: "Explore Communities",
              buttonIcon: <Users className="w-5 h-5 mr-2" />,
              route: "/communities"
            },
            {
              title: "Slot Booking Extension",
              desc: "Monitor & auto-book visa slots with the SlotPilot Chrome extension",
              icon: <Puzzle className="w-8 h-8 text-primary-foreground" />,
              items: ["Monitors visa slots", "Auto-books open slots", "Alerts for new dates", "No extra account needed", "Uses your own sign-in"],
              buttonText: "Add to Chrome",
              buttonIcon: <Download className="w-5 h-5 mr-2" />,
              href: EXTENSION_URL,
              track: [CLICK.EXTENSION, "home_card"],
              note: { text: "Extension privacy policy", route: "/privacy-policy" }
            }
          ].map((service, index) => (
            <Card
              key={index}
              className="group relative overflow-hidden transition-all duration-500 flex flex-col h-full
                   bg-slate-100 dark:bg-[#0f1117] 
                   border-slate-200 dark:border-white/10 
                   hover:border-primary/50 
                   hover:-translate-y-3 shadow-xl hover:shadow-[0_20px_40px_-15px_rgba(0,0,0,0.1)] dark:hover:shadow-[0_0_50px_-12px_rgba(99,102,241,0.5)]"
            >
              {/* Glow Overlay - subtle Indigo for both modes */}
              <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

              <CardHeader className="text-center pb-4 relative z-10">
                <div className="mx-auto w-20 h-20 bg-primary rounded-2xl flex items-center justify-center mb-6 
                          shadow-lg group-hover:rotate-3 transition-all duration-500">
                  {service.icon}
                </div>
                <CardTitle className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
                  {service.title}
                </CardTitle>
                <CardDescription className="text-slate-600 dark:text-slate-400 font-medium">
                  {service.desc}
                </CardDescription>
              </CardHeader>

              <CardContent className="flex flex-col flex-grow relative z-10">
                <div className="space-y-3 text-sm flex-grow">
                  {service.items.map((item, i) => (
                    <div key={i} className="flex items-start gap-3 text-slate-700 dark:text-slate-300">
                      <div className="mt-1.5 w-1.5 h-1.5 flex-none bg-primary rounded-full shadow-[0_0_10px_rgba(99,102,241,0.6)]" />
                      <span>{item}</span>
                    </div>
                  ))}
                  {service.note && (
                    <button type="button" onClick={() => navigate(service.note.route)}
                      className="pt-1 text-left text-xs font-medium text-slate-500 underline underline-offset-4 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white">
                      {service.note.text}
                    </button>
                  )}
                </div>

                <div className="mt-6">
                  {service.href ? (
                    <Button asChild className="w-full h-16 whitespace-normal px-4 py-0 leading-tight text-center bg-primary hover:bg-primary/90 text-primary-foreground font-bold rounded-xl shadow-lg transform active:scale-95 transition-all [&_svg]:flex-none">
                      <a href={service.href} target="_blank" rel="noopener noreferrer" onClick={() => service.track && trackClick(...service.track)} aria-label={`${service.buttonText} (opens the Chrome Web Store)`}>
                        {service.buttonIcon}
                        {service.buttonText}
                      </a>
                    </Button>
                  ) : (
                    <Button
                      onClick={() => navigate(service.route)}
                      className="w-full h-16 whitespace-normal px-4 py-0 leading-tight text-center bg-primary hover:bg-primary/90 text-primary-foreground font-bold rounded-xl shadow-lg transform active:scale-95 transition-all [&_svg]:flex-none"
                    >
                      {service.buttonIcon}
                      {service.buttonText}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>

      {/* Statistics Section */}
      <section className="py-16 sm:py-20 bg-gradient-primary text-primary-foreground relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-96 h-96 bg-background rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-muted rounded-full blur-3xl" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">Our Track Record</h2>
            <p className="text-lg opacity-90 max-w-2xl mx-auto">
              Numbers that speak for our commitment to excellence
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            {statistics.map((stat, index) => {
              const StatIcon = stat.icon;
              return (
                <div key={index} className="text-center transform hover:scale-110 transition-all duration-300">
                  <div className="mb-3 flex justify-center">
                    <div className="p-3 bg-white/20 backdrop-blur-sm rounded-full">
                      <StatIcon className="w-6 h-6 sm:w-8 sm:h-8" />
                    </div>
                  </div>
                  <div className="text-3xl sm:text-5xl font-bold mb-2">
                    <CountUp end={stat.value} suffix={stat.suffix} />
                  </div>
                  <div className="text-sm sm:text-base opacity-90">{stat.label}</div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Benefits Section */}

      <section className="py-20 bg-gradient-to-br from-primary/10 to-background overflow-hidden">

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

          <div className="text-center mb-16">

            <Badge className="mb-4 px-4 py-2" variant="outline">

              <CheckCircle className="w-4 h-4 mr-2" />

              Why Choose Us

            </Badge>

            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-4 text-primary dark:text-white">

              Our Advantages

            </h2>

            <p className="text-lg sm:text-xl text-muted-foreground max-w-3xl mx-auto">

              Experience the difference with our comprehensive service approach

            </p>

          </div>



          <div ref={benefitsRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">

            {benefits.map((benefit, index) => {

              const BenefitIcon = benefit.icon;

              return (

                <div

                  key={index}

                  style={{

                    // This creates the staggered "one-by-one" slide effect

                    transitionDelay: `${index * 150}ms`

                  }}

                  className={`h-full transform transition-all duration-700 ease-out ${benefitsVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'}`}

                >

                  <Card

                    className="group h-full flex flex-col shadow-card hover:shadow-2xl transition-all duration-500 text-center border-2 hover:border-primary transform hover:-translate-y-2 bg-card"

                  >

                    <CardHeader className="pb-4">

                      <div className="mx-auto mb-4 p-3 bg-gradient-primary rounded-full w-12 h-12 sm:w-16 sm:h-16 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">

                        <BenefitIcon className="h-6 w-6 sm:h-8 sm:w-8 text-primary-foreground" />

                      </div>

                      <CardTitle className="text-lg font-bold">{benefit.title}</CardTitle>

                    </CardHeader>

                    <CardContent className="flex-grow">

                      {/* flex-grow ensures the third card stretches to match the tallest card */}

                      <CardDescription className="text-sm">

                        {benefit.description}

                      </CardDescription>

                    </CardContent>

                  </Card>

                </div>

              );

            })}

          </div>

        </div>

      </section>



      {/* Testimonials Section */}

      <section className="py-20 bg-background">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <Badge className="mb-4 px-4 py-2" variant="outline">
              <Star className="w-4 h-4 mr-2 fill-primary text-primary" />
              Client Success Stories
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-4 text-primary dark:text-white">
              What Our Clients Say
            </h2>
            <p className="text-lg sm:text-xl text-muted-foreground max-w-3xl mx-auto">
              Real experiences from clients who achieved their goals with SlotPilot
            </p>
          </div>

          <div className="relative">
            <Card className="shadow-2xl border-2">
              <CardContent className="p-8 sm:p-12">
                <div className="flex flex-col items-center text-center">
                  <div className="w-20 h-20 rounded-full bg-gradient-primary flex items-center justify-center text-primary-foreground text-2xl font-bold mb-6">
                    {testimonials[currentTestimonial].image}
                  </div>

                  <div className="flex gap-1 mb-6">
                    {[...Array(testimonials[currentTestimonial].rating)].map((_, i) => (
                      <Star key={i} className="w-5 h-5 fill-primary text-primary" />
                    ))}
                  </div>

                  <p className="text-lg sm:text-xl text-muted-foreground mb-6 italic leading-relaxed max-w-2xl">
                    "{testimonials[currentTestimonial].text}"
                  </p>

                  <div>
                    <h4 className="text-xl font-bold">{testimonials[currentTestimonial].name}</h4>
                    <p className="text-muted-foreground">{testimonials[currentTestimonial].service}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-center gap-4 mt-8">
              <Button
                variant="outline"
                size="icon"
                onClick={prevTestimonial}
                className="rounded-full hover:bg-primary hover:text-primary-foreground transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center p-0"
              >
                <ChevronLeft className="w-5 h-5" />
              </Button>

              <div className="flex items-center gap-2">
                {testimonials.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentTestimonial(index)}
                    aria-label={`Go to slide ${index + 1}`}
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center"
                  >
                    <span
                      className={`w-2 h-2 rounded-full transition-all duration-300 ${index === currentTestimonial ? 'bg-primary w-8' : 'bg-muted-foreground/30'
                        }`}
                    />
                  </button>
                ))}
              </div>

              <Button
                variant="outline"
                size="icon"
                onClick={nextTestimonial}
                className="rounded-full hover:bg-primary hover:text-primary-foreground transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center p-0"
              >
                <ChevronRight className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </section>
      {/* FAQ Section */}
      <section className="py-20 bg-gradient-to-br from-primary/10 to-background">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <Badge className="mb-4 px-4 py-2" variant="outline">
              <CheckCircle className="w-4 h-4 mr-2" />
              Got Questions?
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-4 text-primary dark:text-white">
              Frequently Asked Questions
            </h2>
            <p className="text-lg sm:text-xl text-muted-foreground max-w-3xl mx-auto">
              Find answers to common questions about our services
            </p>
          </div>

          <Accordion type="single" collapsible className="space-y-4">
            {faqs.map((faq, index) => (
              <AccordionItem key={index} value={`item-${index}`} className="border rounded-lg px-6 bg-card shadow-md hover:shadow-lg transition-shadow">
                <AccordionTrigger className="text-left font-semibold hover:text-primary transition-colors py-4">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground pb-4">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      <SiteFooter />

    </div>
  );
};

export default ServiceSelection;