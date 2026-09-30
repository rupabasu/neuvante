import { ShieldCheck } from "lucide-react";

export default function TrustStrip() {
  return (
    <section className="bg-primary text-primary-foreground py-4">
      <div className="max-w-7xl mx-auto px-5 flex items-center justify-center gap-3">
        <ShieldCheck size={18} className="opacity-70 text-gold" />
        <p className="font-sans text-[13px] tracking-[0.1em] font-medium">100% Authentic Fragrances — Guaranteed</p>
      </div>
    </section>
  );
}


