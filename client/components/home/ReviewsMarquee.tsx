import { Star } from "lucide-react";

interface ReviewItem {
  id: string | number;
  name: string;
  initials: string;
  rating: number;
  text: string;
  product: string;
}

interface ReviewsMarqueeProps {
  reviews: ReviewItem[];
}

export default function ReviewsMarquee({ reviews }: ReviewsMarqueeProps) {
  // Duplicate reviews to make sure marquee flows continuously without gaps
  const marqueeReviews = [...reviews, ...reviews, ...reviews];

  return (
    <section className="bg-[#FAF7FD] mt-20 py-20 border-y border-border/40">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-xl mx-auto">
          <p className="text-xs uppercase tracking-[0.2em] text-[#6D28D9] font-bold">
            Kind words
          </p>
          <h2 className="mt-2 font-serif text-4xl text-[#1F0A38]">
            Loved by our community
          </h2>
        </div>

        <div className="relative mt-12 w-full overflow-hidden [mask-image:linear-gradient(to_right,transparent,white_10%,white_90%,transparent)]">
          <div className="flex w-max gap-6 animate-marquee-reverse py-4 whitespace-nowrap">
            {marqueeReviews.map((r, index) => (
              <div
                key={`${r.id}-${index}`}
                className="w-[380px] shrink-0 rounded-[4px] bg-card p-7 border border-border shadow-soft whitespace-normal flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-1 text-[#6D28D9]">
                    {Array.from({ length: r.rating }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-[#6D28D9] text-[#6D28D9]" />
                    ))}
                  </div>
                  <p className="mt-4 font-serif italic text-lg text-[#1F0A38] leading-snug">
                    &ldquo;{r.text}&rdquo;
                  </p>
                </div>
                <div className="mt-6 flex items-center gap-3 pt-5 border-t border-border/60">
                  <div className="h-10 w-10 rounded-full bg-[#F5F0FB] border border-[#E9DCFC] grid place-items-center font-display text-sm text-[#1F0A38] font-bold shrink-0">
                    {r.initials}
                  </div>
                  <div>
                    <div className="font-display text-sm text-[#1F0A38] font-semibold">{r.name}</div>
                    <div className="text-xs text-muted-foreground">
                      on {r.product}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
