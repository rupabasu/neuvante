"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { UnpaidSaleItem } from "@/actions/dues";
import { Search, CheckCircle2, ShoppingBag, Calendar, Phone } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  sales: UnpaidSaleItem[];
  search: string;
  onSearchChange: (val: string) => void;
  onMarkPaid: (sale: UnpaidSaleItem) => void;
  loading: boolean;
}

export function UnpaidSalesTable({
  sales,
  search,
  onSearchChange,
  onMarkPaid,
  loading,
}: Props) {
  const formatDate = (iso: string) => {
    try {
      const d = new Date(iso);
      return d.toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
      });
    } catch {
      return iso;
    }
  };

  return (
    <Card className="border border-neutral-200/80 bg-white shadow-xs rounded-[4px] font-sans overflow-hidden py-0 gap-0">
      <div className="px-5 py-3 border-b border-neutral-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h3 className="text-base font-bold text-neutral-900 font-sans">
            Unpaid sales
          </h3>
          <p className="text-xs text-neutral-500">
            Individual sales transactions pending collection.
          </p>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-neutral-400" />
          <Input
            placeholder="Search perfume or customer..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-8 h-8 text-xs bg-neutral-50 border-neutral-200 focus:bg-white"
          />
        </div>
      </div>

      <CardContent className="p-0 font-sans">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-sans">
            <thead>
              <tr className="border-b border-neutral-200/80 bg-neutral-50/50 text-neutral-500 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-5">Date</th>
                <th className="py-3 px-5">Perfume</th>
                <th className="py-3 px-5 text-right">Amount</th>
                <th className="py-3 px-5">Customer</th>
                <th className="py-3 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 font-sans">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="py-3.5 px-5">
                      <Skeleton className="h-4 w-20" />
                    </td>
                    <td className="py-3.5 px-5">
                      <div className="space-y-1">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-3 w-16" />
                      </div>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <Skeleton className="h-4 w-16 ml-auto" />
                    </td>
                    <td className="py-3.5 px-5">
                      <Skeleton className="h-4 w-28" />
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <Skeleton className="h-7 w-20 ml-auto" />
                    </td>
                  </tr>
                ))
              ) : sales.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-neutral-400">
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <ShoppingBag className="w-6 h-6 text-neutral-300" />
                      <p className="text-xs font-medium text-neutral-500">
                        {search ? "No matching unpaid sales found." : "All sales have been paid!"}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                sales.map((sale) => (
                  <tr
                    key={sale.id}
                    className="hover:bg-neutral-50/60 transition-colors"
                  >
                    {/* Date */}
                    <td className="py-3.5 px-5 whitespace-nowrap text-neutral-600 font-medium">
                      {formatDate(sale.date)}
                    </td>

                    {/* Perfume & Brand */}
                    <td className="py-3.5 px-5">
                      <div className="flex flex-col">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-neutral-900">
                            {sale.perfumeName}
                          </span>
                          {sale.additionalItemsCount > 0 && (
                            <span className="text-[10px] bg-neutral-100 text-neutral-600 px-1.5 py-0.2 rounded font-medium">
                              +{sale.additionalItemsCount} more
                            </span>
                          )}
                        </div>
                        {sale.brandName ? (
                          <span className="text-[11px] text-neutral-400 font-medium">
                            {sale.brandName}
                          </span>
                        ) : (
                          <span className="text-[11px] text-neutral-400 italic">
                            Decant / Bottle
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Due Amount */}
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="flex flex-col items-end">
                        <span className="text-xs font-bold font-sans text-red-600">
                          ৳{sale.dueAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </span>
                        {sale.amountPaid > 0 && (
                          <span className="text-[10px] text-neutral-400">
                            Paid: ৳{sale.amountPaid.toFixed(2)}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Customer */}
                    <td className="py-3.5 px-5">
                      <div className="flex flex-col">
                        <span className="text-xs font-medium text-neutral-900">
                          {sale.customerName}
                        </span>
                        {sale.customerPhone && (
                          <span className="text-[11px] text-neutral-400 flex items-center gap-1">
                            <Phone className="w-2.5 h-2.5" />
                            {sale.customerPhone}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Action: Mark paid */}
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onMarkPaid(sale)}
                        className="h-7 px-3 text-xs font-semibold border-neutral-300 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-300 text-neutral-700 rounded-md cursor-pointer transition-colors gap-1.5"
                      >
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        <span>Mark paid</span>
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
