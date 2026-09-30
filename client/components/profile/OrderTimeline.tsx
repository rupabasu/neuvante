import { Check } from "lucide-react";
import { statusSteps, type OrderStatus } from "@/data/orders";
import { cn } from "@/lib/utils";

export function OrderTimeline({ status }: { status: OrderStatus }) {
  const currentIdx = statusSteps.findIndex((s) => s.key === status);
  return (
    <ol className="relative grid gap-6 sm:grid-cols-5 sm:gap-0">
      {statusSteps.map((s, i) => {
        const done = i <= currentIdx;
        return (
          <li key={s.key} className="relative flex sm:flex-col items-center gap-3 sm:gap-2 text-center">
            <div
              className={cn(
                "h-9 w-9 shrink-0 rounded-sm grid place-items-center border transition z-10 relative text-xs font-bold",
                done ? "bg-[#1F0A38] border-[#1F0A38] text-white" : "bg-white border-neutral-200 text-neutral-400"
              )}
            >
              {done ? <Check className="h-4 w-4" /> : i + 1}
            </div>
            <div className="text-left sm:text-center sm:mt-1">
              <div className={cn("text-xs font-sans uppercase tracking-wider", done ? "text-[#1F0A38] font-bold" : "text-neutral-400 font-medium")}>
                {s.label}
              </div>
            </div>
            {i < statusSteps.length - 1 && (
              <span
                className={cn(
                  "hidden sm:block absolute top-4.5 left-[60%] right-[-40%] h-[2px]",
                  i < currentIdx ? "bg-[#1F0A38]" : "bg-neutral-200"
                )}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
