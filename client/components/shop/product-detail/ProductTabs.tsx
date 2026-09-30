import React from "react";
import { MessageSquare, ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ProductTabsProps {
  productName: string;
}

export function ProductTabs({ productName }: ProductTabsProps) {
  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      const offset = 100;
      const bodyRect = document.body.getBoundingClientRect().top;
      const elementRect = el.getBoundingClientRect().top;
      const elementPosition = elementRect - bodyRect;
      const offsetPosition = elementPosition - offset;

      window.scrollTo({
        top: offsetPosition,
        behavior: "smooth",
      });
    }
  };

  return (
    <div className="lg:col-span-9 space-y-6">
      {/* Tabs Header */}
      <div className="bg-white rounded-[4px] shadow-[0_1px_2px_rgba(0,0,0,0.05)] p-1 overflow-x-auto no-scrollbar flex items-center gap-2 sticky top-20 z-10">
        {[
          { label: "Description", id: "description" },
          { label: "Questions (0)", id: "questions" },
          { label: "Reviews (0)", id: "reviews" },
        ].map((tab, i) => (
          <Button
            key={tab.id}
            variant="ghost"
            onClick={() => scrollTo(tab.id)}
            className={`h-9 cursor-pointer px-6 text-[13px] font-bold rounded-[3px] transition-all hover:bg-primary/5 ${
              i === 0
                ? "bg-[#ef4444] text-white hover:bg-[#ef4444]"
                : "text-[#081621] hover:text-primary"
            }`}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {/* Description Section */}
      <div
        id="description"
        className="bg-white rounded-[4px] shadow-[0_1px_2px_rgba(0,0,0,0.05)] p-6 md:p-8"
      >
        <h2 className="text-[18px] font-bold text-[#081621] mb-6">
          Description
        </h2>
        <div className="text-[14px] text-gray-700 leading-relaxed font-bold mb-4">
          {productName}
        </div>
        <p className="text-[13.5px] text-gray-600 leading-relaxed">
          Our {productName} is sourced directly from sustainable local farms
          that prioritize natural growth and ethical farming practices. Each
          product undergoes rigorous quality checks to ensure you receive only
          the freshest poultry available.
          <br />
          <br />
          Perfect for health-conscious families looking for clean,
          chemical-free protein sources. Processed in state-of-the-art
          hygienic facilities and delivered in climate-controlled packaging.
        </p>
      </div>

      {/* Questions Section */}
      <div
        id="questions"
        className="bg-white rounded-[4px] shadow-[0_1px_2px_rgba(0,0,0,0.05)] p-6 md:p-8"
      >
        <div className="flex justify-between items-center mb-10">
          <h2 className="text-[18px] font-bold text-[#081621]">
            Questions (0)
          </h2>
          <Button
            variant="outline"
            className="border-primary text-primary hover:bg-primary/5 rounded-[4px] text-[13px] font-bold px-5 h-9"
          >
            Ask Question
          </Button>
        </div>
        <div className="flex flex-col items-center justify-center py-10 opacity-60">
          <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-4">
            <MessageSquare className="w-6 h-6 text-primary" />
          </div>
          <p className="text-sm text-gray-500">
            There are no questions asked yet. Be the first one to ask a
            question.
          </p>
        </div>
      </div>

      {/* Reviews Section */}
      <div
        id="reviews"
        className="bg-white rounded-[4px] shadow-[0_1px_2px_rgba(0,0,0,0.05)] p-6 md:p-8"
      >
        <div className="flex justify-between items-center mb-10">
          <h2 className="text-[18px] font-bold text-[#081621]">Reviews (0)</h2>
          <Button
            variant="outline"
            className="border-primary text-primary hover:bg-primary/5 rounded-[4px] text-[13px] font-bold px-5 h-9"
          >
            Write a Review
          </Button>
        </div>
        <div className="flex flex-col items-center justify-center py-10 opacity-60">
          <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-4">
            <ClipboardList className="w-6 h-6 text-primary" />
          </div>
          <p className="text-sm text-gray-500">
            This product has no reviews yet. Be the first one to write a review.
          </p>
        </div>
      </div>
    </div>
  );
}
