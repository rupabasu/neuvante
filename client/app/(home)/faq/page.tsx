"use client";

import { useState, useEffect } from "react";
import { ChevronDown, Loader2, Search, HelpCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { getStoreFaqsAction, type FaqItem } from "@/actions/faqs";
import { Input } from "@/components/ui/input";

export default function FAQPage() {
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    async function loadFaqs() {
      try {
        const res = await getStoreFaqsAction();
        if (res.success && res.data) {
          setFaqs(res.data);
          if (res.data.length > 0) {
            setOpenId(res.data[0].id);
          }
        }
      } catch (err) {
        console.error("Failed to load FAQs:", err);
      } finally {
        setLoading(false);
      }
    }
    loadFaqs();
  }, []);

  const filteredFaqs = faqs.filter(
    (faq) =>
      faq.question.toLowerCase().includes(search.toLowerCase()) ||
      faq.answer.toLowerCase().includes(search.toLowerCase())
  );

  const toggleFaq = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header Banner */}
      <div className="bg-cream/40 py-20 md:py-24 border-b border-border/40 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,var(--color-cream-dark)/30%,transparent)] pointer-events-none" />
        <div className="max-w-7xl mx-auto px-5 text-center relative z-10">
          <p className="font-sans text-[11px] tracking-[0.3em] uppercase text-gold font-semibold mb-3">Support & Help</p>
          <h1 className="font-serif text-4xl md:text-5xl font-bold text-primary mb-4 tracking-tight">Frequently Asked Questions</h1>
          <p className="font-sans text-muted-foreground max-w-lg mx-auto text-sm md:text-base">
            Everything you need to know about Neuvante authentic perfumes, custom decants, and shipping details.
          </p>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-5 sm:px-6 lg:px-8 py-10">
        {/* Search Bar */}
        <div className="relative mb-10 max-w-md mx-auto">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="Search questions or keywords..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 h-11 text-sm bg-white font-sans text-foreground border-border/40 focus-visible:border-gold focus-visible:ring-0 rounded-full shadow-xs transition duration-300"
          />
        </div>

        {/* FAQ Accordion List */}
        {loading ? (
          <div className="space-y-4 animate-pulse font-sans">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="border border-border/40 rounded-2xl p-6 md:p-8 bg-white space-y-3">
                <div className="flex justify-between items-center gap-4">
                  <div className="h-6 bg-neutral-200 rounded w-3/4" />
                  <div className="w-8 h-8 rounded-full bg-neutral-200 shrink-0" />
                </div>
                {idx === 0 && (
                  <div className="space-y-2 pt-4 border-t border-border/10">
                    <div className="h-4 bg-neutral-200 rounded w-full" />
                    <div className="h-4 bg-neutral-200 rounded w-5/6" />
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : filteredFaqs.length === 0 ? (
          <div className="text-center py-20 bg-white border border-border/30 rounded-2xl p-8 shadow-xs">
            <HelpCircle className="size-12 mx-auto text-gold/40 mb-3" />
            <h3 className="font-serif text-lg font-semibold text-primary">No matching questions found</h3>
            <p className="font-sans text-sm text-muted-foreground mt-1">Try checking different keywords or contact support.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredFaqs.map((faq) => {
              const isOpen = openId === faq.id;
              return (
                <div
                  key={faq.id}
                  className="border border-border/40 hover:border-gold/40 hover:shadow-soft rounded-2xl overflow-hidden transition-all duration-300 bg-white"
                >
                  <button
                    onClick={() => toggleFaq(faq.id)}
                    className="w-full text-left p-6 md:p-8 flex justify-between items-center gap-4 cursor-pointer focus:outline-none group"
                  >
                    <span className="font-serif text-base md:text-lg font-semibold text-primary leading-snug group-hover:text-gold transition duration-200">
                      {faq.question}
                    </span>
                    <span className="shrink-0 flex items-center justify-center w-8 h-8 rounded-full bg-cream group-hover:bg-gold-light/40 transition duration-300">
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
                        transition={{ duration: 0.25, ease: "easeInOut" }}
                      >
                        <div className="px-6 pb-6 md:px-8 md:pb-8 border-t border-border/10 bg-cream/5">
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
          </div>
        )}
      </div>
    </div>
  );
}
