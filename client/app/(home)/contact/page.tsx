"use client";

import { useState, useEffect } from "react";
import { Mail, Phone, MapPin, Clock, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createContactAction } from "@/actions/store";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 300);
    return () => clearTimeout(t);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-background animate-pulse font-sans">
        {/* Header Banner skeleton */}
        <div className="bg-cream py-20 md:py-24 border-b border-border/50">
          <div className="max-w-7xl mx-auto px-5 text-center space-y-3">
            <div className="h-3 w-16 bg-neutral-200 rounded mx-auto" />
            <div className="h-10 w-48 bg-neutral-200 rounded mx-auto" />
            <div className="h-4 w-96 bg-neutral-200 rounded mx-auto" />
          </div>
        </div>

        {/* Main Content skeleton */}
        <div className="max-w-5xl mx-auto px-5 sm:px-6 lg:px-8 py-14 md:py-20">
          <div className="grid md:grid-cols-2 gap-14 md:gap-16">
            {/* Left: form placeholders */}
            <div className="space-y-6">
              <div className="h-6 w-36 bg-neutral-200 rounded" />
              <div className="space-y-4">
                <div className="h-12 bg-neutral-100 rounded-sm" />
                <div className="h-12 bg-neutral-100 rounded-sm" />
                <div className="h-12 bg-neutral-100 rounded-sm" />
                <div className="h-32 bg-neutral-100 rounded-sm" />
                <div className="h-12 w-40 bg-neutral-200 rounded-sm" />
              </div>
            </div>

            {/* Right: info list placeholders */}
            <div className="space-y-6">
              <div className="h-6 w-32 bg-neutral-200 rounded" />
              <div className="space-y-6">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div key={idx} className="flex gap-4">
                    <div className="w-5 h-5 rounded-full bg-neutral-200 shrink-0" />
                    <div className="space-y-2 flex-1">
                      <div className="h-4 w-20 bg-neutral-200 rounded" />
                      <div className="h-3.5 w-48 bg-neutral-200 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error("Please enter your name.");
      return;
    }
    if (!email.trim()) {
      toast.error("Please enter your email.");
      return;
    }
    if (!message.trim()) {
      toast.error("Please enter a message.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await createContactAction({
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim() || "Hello!",
        message: message.trim(),
      });

      if (res.success) {
        toast.success("Message sent! We'll reply soon.");
        setName("");
        setEmail("");
        setSubject("");
        setMessage("");
      } else {
        toast.error(res.error || "Failed to send message. Please try again.");
      }
    } catch (err) {
      console.error(err);
      toast.error("An unexpected error occurred. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header Banner */}
      <div className="bg-cream py-20 md:py-24 border-b border-border/50">
        <div className="max-w-7xl mx-auto px-5 text-center">
          <p className="font-body text-[11px] tracking-[0.3em] uppercase text-muted-foreground mb-3 font-semibold select-none">
            Reach Out
          </p>
          <h1 className="font-serif text-3xl md:text-5xl font-semibold text-primary mb-4">
            Contact Us
          </h1>
          <p className="font-body text-sm text-muted-foreground">
            We'd love to hear from you. We reply within 24 hours.
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-5 sm:px-6 lg:px-8 py-14 md:py-20">
        <div className="grid md:grid-cols-2 gap-14 md:gap-16">
          {/* Contact Form */}
          <div>
            <h2 className="font-serif text-xl font-semibold text-primary mb-7">
              Send a Message
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                type="text"
                placeholder="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={submitting}
                required
                className="w-full border border-border px-4 py-3.5 font-body text-sm bg-card text-primary focus:outline-none focus:border-primary transition-colors rounded-sm"
              />
              <input
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={submitting}
                required
                className="w-full border border-border px-4 py-3.5 font-body text-sm bg-card text-primary focus:outline-none focus:border-primary transition-colors rounded-sm"
              />
              <input
                type="text"
                placeholder="Subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                disabled={submitting}
                className="w-full border border-border px-4 py-3.5 font-body text-sm bg-card text-primary focus:outline-none focus:border-primary transition-colors rounded-sm"
              />
              <textarea
                placeholder="Your message"
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                disabled={submitting}
                required
                className="w-full border border-border px-4 py-3.5 font-body text-sm bg-card text-primary focus:outline-none focus:border-primary resize-none transition-colors rounded-sm"
              />
              <button
                type="submit"
                disabled={submitting}
                className="bg-primary text-primary-foreground px-9 py-4 font-body text-[13px] font-semibold tracking-[0.15em] uppercase hover:bg-navy-light transition-all duration-300 cursor-pointer flex items-center justify-center gap-2 rounded-sm disabled:opacity-80"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin text-primary-foreground" />}
                {submitting ? "Sending Message..." : "Send Message"}
              </button>
            </form>
          </div>

          {/* Contact Details Info */}
          <div className="space-y-8">
            <div>
              <h2 className="font-serif text-xl font-semibold text-primary mb-7">
                Get in Touch
              </h2>
              <div className="space-y-6">
                {[
                  { icon: Mail, label: "Email", value: "hello@neuvante.com" },
                  { icon: Phone, label: "WhatsApp", value: "+880 1995-189877" },
                  { icon: MapPin, label: "Showroom", value: "Banani, Dhaka, Bangladesh" },
                  { icon: Clock, label: "Response Time", value: "Within 24 hours" },
                ].map((item) => (
                  <div key={item.label} className="flex items-start gap-4">
                    <item.icon
                      size={18}
                      strokeWidth={1.5}
                      className="text-primary mt-0.5 flex-shrink-0"
                    />
                    <div>
                      <p className="font-body text-[13px] font-bold text-primary">
                        {item.label}
                      </p>
                      <p className="font-body text-sm text-muted-foreground mt-0.5">
                        {item.value}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
