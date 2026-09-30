"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { OwedByCustomerItem } from "@/actions/dues";
import { Users, Phone, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface Props {
  customers: OwedByCustomerItem[];
  selectedCustomer: string | null;
  onSelectCustomer: (customerName: string | null) => void;
  loading: boolean;
}

export function OwedByCustomerTable({
  customers,
  selectedCustomer,
  onSelectCustomer,
  loading,
}: Props) {
  return (
    <Card className="border border-neutral-200/80 bg-white shadow-xs rounded-[4px] font-sans overflow-hidden py-0 gap-0">
      <div className="px-5 py-3 border-b border-neutral-200/80 flex flex-row items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="text-base font-bold text-neutral-900 font-sans">
            Owed by customer
          </h3>
          {selectedCustomer && (
            <div className="flex items-center gap-1.5 bg-neutral-100 text-neutral-800 text-[11px] font-medium px-2 py-0.5 rounded-full border border-neutral-200">
              <span>Filter: {selectedCustomer}</span>
              <button
                onClick={() => onSelectCustomer(null)}
                className="hover:text-red-600 transition-colors cursor-pointer"
                title="Clear filter"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>

        {selectedCustomer && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onSelectCustomer(null)}
            className="h-7 px-2 text-xs text-neutral-500 hover:text-neutral-900 cursor-pointer"
          >
            Show All Customers
          </Button>
        )}
      </div>

      <CardContent className="p-0 font-sans">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-sans">
            <thead>
              <tr className="border-b border-neutral-200/80 bg-neutral-50/50 text-neutral-500 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-5">Customer</th>
                <th className="py-3 px-5 text-center">Unpaid Sales</th>
                <th className="py-3 px-5 text-right">Total Owed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 font-sans">
              {loading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="py-3.5 px-5">
                      <Skeleton className="h-4 w-36" />
                    </td>
                    <td className="py-3.5 px-5 text-center">
                      <Skeleton className="h-4 w-10 mx-auto" />
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <Skeleton className="h-4 w-20 ml-auto" />
                    </td>
                  </tr>
                ))
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-8 text-center text-neutral-400">
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <Users className="w-6 h-6 text-neutral-300" />
                      <p className="text-xs font-medium text-neutral-500">
                        No outstanding customer dues.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                customers.map((c, idx) => {
                  const isSelected = selectedCustomer === c.customerName;
                  return (
                    <tr
                      key={idx}
                      onClick={() =>
                        onSelectCustomer(isSelected ? null : c.customerName)
                      }
                      className={cn(
                        "hover:bg-neutral-50/80 transition-colors cursor-pointer group",
                        isSelected && "bg-neutral-100/70 font-semibold"
                      )}
                    >
                      {/* Customer info */}
                      <td className="py-3.5 px-5">
                        <div className="flex flex-col">
                          <span
                            className={cn(
                              "text-xs font-medium text-neutral-900 group-hover:text-neutral-950",
                              isSelected && "font-bold text-neutral-950"
                            )}
                          >
                            {c.customerName}
                          </span>
                          {c.customerPhone && (
                            <span className="text-[11px] text-neutral-400 flex items-center gap-1">
                              <Phone className="w-2.5 h-2.5" />
                              {c.customerPhone}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Unpaid sales count */}
                      <td className="py-3.5 px-5 text-center">
                        <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-neutral-100 text-neutral-700">
                          {c.unpaidSales}
                        </span>
                      </td>

                      {/* Total owed */}
                      <td className="py-3.5 px-5 text-right">
                        <span className="text-xs font-bold font-sans text-red-600">
                          ৳{c.totalOwed.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
