"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CashFlowData } from "@/actions/finance";
import { ArrowDownLeft, ArrowUpRight, Wallet, Info } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  data: CashFlowData | null;
  loading: boolean;
}

export function CashFlowTab({ data, loading }: Props) {
  if (loading) {
    return (
      <div className="space-y-4 font-sans">
        <Card className="border border-neutral-200/80 bg-white rounded-[4px] p-6">
          <div className="space-y-4">
            <Skeleton className="h-5 w-40" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-3">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
              </div>
              <div className="space-y-3">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
              </div>
            </div>
            <Skeleton className="h-10 w-48 ml-auto" />
          </div>
        </Card>
      </div>
    );
  }

  const cashIn = data?.cashIn || {
    partnerCapital: 0,
    borrowed: 0,
    salesCollected: 0,
    totalIn: 0,
  };

  const cashOut = data?.cashOut || {
    inventoryPurchased: 0,
    expenses: 0,
    loanRepayments: 0,
    courierCharges: 0,
    totalOut: 0,
  };

  const cashOnHand = data?.cashOnHand ?? 0;

  return (
    <div className="space-y-6 font-sans">
      <Card className="border border-neutral-200/80 bg-white shadow-xs rounded-[4px] overflow-hidden py-0 gap-0">
        <div className="px-5 py-3.5 border-b border-neutral-200/80 flex flex-row items-center justify-between">
          <div className="space-y-0.5">
            <h3 className="text-base font-bold text-neutral-900 font-sans flex items-center gap-2">
              <span>Cash on hand & Liquidity Statement</span>
            </h3>
            <p className="text-xs text-neutral-500 font-sans">
              Reconciliation of liquid cash inflows against business cash outflows.
            </p>
          </div>
        </div>

        <CardContent className="p-5 font-sans">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 divide-y md:divide-y-0 md:divide-x divide-neutral-200">
            {/* CASH IN */}
            <div className="space-y-3 pr-0 md:pr-6">
              <div className="flex items-center gap-2 text-xs font-bold text-neutral-500 uppercase tracking-wider pb-2 border-b border-neutral-100">
                <ArrowDownLeft className="w-4 h-4 text-emerald-600" />
                <span>CASH IN</span>
              </div>

              <div className="space-y-2.5 pt-1 text-sm font-sans">
                <div className="flex items-center justify-between py-1 border-b border-neutral-50">
                  <span className="text-neutral-600 font-medium text-xs sm:text-sm">
                    Partner capital
                  </span>
                  <span className="font-semibold text-neutral-900 text-xs sm:text-sm">
                    ৳{cashIn.partnerCapital.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>

                <div className="flex items-center justify-between py-1 border-b border-neutral-50">
                  <span className="text-neutral-600 font-medium text-xs sm:text-sm">
                    Borrowed (Loans taken)
                  </span>
                  <span className="font-semibold text-neutral-900 text-xs sm:text-sm">
                    ৳{cashIn.borrowed.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>

                <div className="flex items-center justify-between py-1 border-b border-neutral-50">
                  <span className="text-neutral-600 font-medium text-xs sm:text-sm">
                    Sales collected (Paid orders)
                  </span>
                  <span className="font-semibold text-neutral-900 text-xs sm:text-sm">
                    ৳{cashIn.salesCollected.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-3 text-sm font-bold">
                  <span className="text-neutral-900">Total in</span>
                  <span className="text-base text-emerald-700 font-extrabold">
                    ৳{cashIn.totalIn.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>

            {/* CASH OUT */}
            <div className="space-y-3 pl-0 md:pl-6 pt-6 md:pt-0">
              <div className="flex items-center gap-2 text-xs font-bold text-neutral-500 uppercase tracking-wider pb-2 border-b border-neutral-100">
                <ArrowUpRight className="w-4 h-4 text-red-600" />
                <span>CASH OUT</span>
              </div>

              <div className="space-y-2.5 pt-1 text-sm font-sans">
                <div className="flex items-center justify-between py-1 border-b border-neutral-50">
                  <span className="text-neutral-600 font-medium text-xs sm:text-sm">
                    Inventory purchased
                  </span>
                  <span className="font-semibold text-neutral-900 text-xs sm:text-sm">
                    ৳{cashOut.inventoryPurchased.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>

                <div className="flex items-center justify-between py-1 border-b border-neutral-50">
                  <span className="text-neutral-600 font-medium text-xs sm:text-sm">
                    Operating expenses
                  </span>
                  <span className="font-semibold text-neutral-900 text-xs sm:text-sm">
                    ৳{cashOut.expenses.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>

                <div className="flex items-center justify-between py-1 border-b border-neutral-50">
                  <span className="text-neutral-600 font-medium text-xs sm:text-sm">
                    Loan repayments
                  </span>
                  <span className="font-semibold text-neutral-900 text-xs sm:text-sm">
                    ৳{cashOut.loanRepayments.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>

                <div className="flex items-center justify-between py-1 border-b border-neutral-50">
                  <span className="text-neutral-600 font-medium text-xs sm:text-sm">
                    Delivery charges
                  </span>
                  <span className="font-semibold text-neutral-900 text-xs sm:text-sm">
                    ৳{(cashOut.courierCharges ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-3 text-sm font-bold">
                  <span className="text-neutral-900">Total out</span>
                  <span className="text-base text-red-700 font-extrabold">
                    ৳{cashOut.totalOut.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* NET CASH ON HAND FOOTER BAR */}
          <div className="mt-6 pt-4 border-t border-neutral-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-neutral-500">
              <Info className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
              <span>
                &ldquo;Sales collected&rdquo; only counts sales marked Paid &mdash; unpaid dues aren&apos;t liquid cash yet.
              </span>
            </div>

            <div className="flex items-center gap-3 self-end sm:self-auto bg-neutral-50 px-4 py-2 rounded-lg border border-neutral-200/80">
              <span className="text-xs font-semibold text-neutral-600 uppercase tracking-wider">
                Cash on hand:
              </span>
              <span
                className={cn(
                  "text-lg sm:text-xl font-black font-sans tracking-tight",
                  cashOnHand >= 0 ? "text-emerald-700" : "text-red-700"
                )}
              >
                ৳{cashOnHand.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
