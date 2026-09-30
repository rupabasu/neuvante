"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronDown, HelpCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { getStoreFaqsAction, type FaqItem } from "@/actions/faqs";

const fallbackFaqs: FaqItem[] = [
  {
    id: "fb-1",
    question: "Are all perfumes authentic?",
    answer: "Yes — every fragrance sold by Neuvante is 100% authentic. We source directly from authorized distributors.",
    displayOrder: 1,
    isActive: true,
    createdAt: "",
    updatedAt: "",
  },
  {
    id: "fb-2",
    question: "What is a decant?",
    answer: "A decant is a smaller portion of an original perfume, carefully transferred into a travel-friendly atomizer bottle.",
    displayOrder: 2,
    isActive: true,
    createdAt: "",
    updatedAt: "",
  },
  {
    id: "fb-3",
    question: "How should I store my decants?",
    answer: "Store in a cool, dry place away from direct sunlight to preserve the fragrance quality.",
    displayOrder: 3,
    isActive: true,
    createdAt: "",
    updatedAt: "",
  },
];

export default function FAQPreview() {
  const [faqs, setFaqs] = useState<FaqItem[]>(fallbackFaqs);
  const [openId, setOpenId] = useState<string | null>(fallbackFaqs[0].id);

  useEffect(() => {
    async function loadFaqs() {
      try {
        const res = await getStoreFaqsAction();
        if (res.success && res.data && res.data.length > 0) {
          const list = res.data.slice(0, 4);
          setFaqs(list);
          setOpenId(list[0].id);
        }
      } catch (err) {
        console.error("Failed to load FAQs:", err);
      }
    }
    loadFaqs();
  }, []);

  const toggleFaq = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <section className="py-24 md:py-32 bg-cream border-t border-border/40 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left Column: Heading and Context (Sticky on desktop) */}
          <div className="lg:col-span-5 lg:sticky lg:top-32 space-y-6">
            <div>
              <p className="font-sans text-[11px] tracking-[0.3em] uppercase text-muted-foreground mb-3 font-semibold flex items-center gap-2">
                <HelpCircle className="w-3.5 h-3.5 text-gold" />
                Concierge & Guidance
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl font-normal text-primary tracking-tight">
                Frequently Asked Inquiries
              </h2>
            </div>
            <p className="font-sans text-sm md:text-base text-muted-foreground leading-relaxed">
              Find clarity on our decanting techniques, authenticity assurances, bottle preservation guidelines, and shipping care.
            </p>
            <div className="pt-2">
              <Link
                href="/faq"
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full border border-border/60 bg-card hover:bg-gold-light/40 hover:border-gold/50 font-sans text-xs font-semibold tracking-[0.15em] uppercase text-primary transition-all duration-300 shadow-soft group"
              >
                <span>View Full Knowledge Base</span>
                <ArrowUpRight className="w-4 h-4 text-gold transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            </div>
          </div>

          {/* Right Column: Accordion List with Scroll-in Animation */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="lg:col-span-7 space-y-4"
          >
            {faqs.map((faq, index) => {
              const isOpen = openId === faq.id;
              return (
                <div
                  key={faq.id}
                  className="border border-border/40 hover:border-gold/30 rounded-[4px] overflow-hidden transition-all duration-300 bg-card shadow-soft hover:shadow-hover"
                >
                  <button
                    type="button"
                    onClick={() => toggleFaq(faq.id)}
                    className="w-full text-left p-6 md:p-7 flex justify-between items-center gap-4 cursor-pointer focus:outline-none group"
                    aria-expanded={isOpen}
                  >
                    <span className="font-serif text-base md:text-lg font-normal text-primary leading-snug group-hover:text-gold transition-colors duration-200">
                      {faq.question}
                    </span>
                    <span className="shrink-0 flex items-center justify-center w-8 h-8 rounded-full border border-border/40 bg-muted/30 group-hover:border-gold/40 group-hover:bg-gold-light/50 transition-colors duration-300">
                      <ChevronDown
                        className={`w-4 h-4 text-gold transition-transform duration-300 ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.28, ease: "easeInOut" }}
                      >
                        <div className="px-6 pb-6 md:px-7 md:pb-7 border-t border-border/20 pt-4 bg-muted/10">
                          <p className="font-sans text-sm md:text-base text-muted-foreground leading-relaxed">
                            {faq.answer}
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
