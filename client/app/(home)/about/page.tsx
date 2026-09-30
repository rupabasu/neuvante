"use client";

import { ShieldCheck, Heart, Droplets } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="bg-cream py-20 md:py-24 border-b border-border/40">
        <div className="max-w-7xl mx-auto px-5 text-center">
          <p className="font-sans text-[11px] tracking-[0.3em] uppercase text-muted-foreground mb-3">Our Story</p>
          <h1 className="font-sans text-3xl md:text-5xl font-bold text-primary mb-4">About Neuvante</h1>
          <p className="font-sans text-muted-foreground max-w-lg mx-auto">A passion for authentic fragrance, refined for the modern connoisseur.</p>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-5 sm:px-6 lg:px-8 py-16 md:py-20 space-y-14">
        <div>
          <h2 className="font-sans text-2xl font-bold text-primary mb-5">Our Story</h2>
          <p className="font-sans text-muted-foreground leading-relaxed">
            Neuvante was born from a simple belief: everyone deserves access to the world's finest fragrances. Based in Bangladesh, we curate authentic perfumes from the most prestigious houses and offer them in both full presentations and precision decants — making luxury fragrance accessible without compromise.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          {[
            { icon: ShieldCheck, title: "100% Authentic", desc: "Every fragrance is sourced directly from authorized distributors." },
            { icon: Droplets, title: "Precision Decants", desc: "Carefully portioned and sealed in premium atomizer bottles." },
            { icon: Heart, title: "Curated Selection", desc: "Every fragrance in our collection is handpicked for quality and appeal." },
          ].map(item => (
            <div key={item.title} className="text-center p-8 md:p-10 bg-cream border border-border/30 rounded-2xl">
              <item.icon size={28} strokeWidth={1.5} className="mx-auto text-gold mb-4" />
              <h3 className="font-sans text-base font-bold text-primary mb-2">{item.title}</h3>
              <p className="font-sans text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-8 pt-4">
          <div>
            <h2 className="font-sans text-2xl font-bold text-primary mb-5">Our Promise</h2>
            <p className="font-sans text-muted-foreground leading-relaxed">
              We never sell imitations, clones, or inspired fragrances. When you purchase from Neuvante, you receive the genuine product — carefully handled and beautifully presented. That's our commitment to you.
            </p>
          </div>
          <div>
            <h2 className="font-sans text-2xl font-bold text-primary mb-5">Based in Bangladesh</h2>
            <p className="font-sans text-muted-foreground leading-relaxed">
              Neuvante is proudly based in Bangladesh, serving fragrance enthusiasts across the country. We believe premium fragrance experiences should be accessible locally, with the quality and trust of international standards.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
