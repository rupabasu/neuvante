"use client";

import { useState } from "react";
import { Pencil, Trash2, Copy, Check, Calendar, CircleDollarSign, Percent, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { Coupon } from "@/actions/coupons";

interface CouponTableProps {
  rows: Coupon[];
  onEdit: (row: Coupon) => void;
  onDelete: (row: Coupon) => void;
}

export function CouponTable({ rows, onEdit, onDelete }: CouponTableProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const isExpired = (expiresAtStr: string) => {
    return new Date(expiresAtStr) < new Date();
  };

  const formatCurrency = (val: number | string) => {
    const num = typeof val === "string" ? parseFloat(val) : val;
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(num);
  };

  return (
    <div className="rounded-lg border border-neutral-200 overflow-hidden shadow-xs bg-white">
      <div className="overflow-x-auto">
        <table className="w-full text-sm font-sans text-neutral-800 min-w-[900px]">
          <thead>
            <tr className="border-b border-neutral-200 bg-neutral-50/50">
              <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase">
                Coupon Code
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase">
                Discount
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase">
                Requirements
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase">
                Validity
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase">
                Usage
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 font-sans tracking-wider uppercase">
                Status
              </th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200 font-sans">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-neutral-400 font-sans">
                  No coupons found. Create one to get started.
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const expired = isExpired(row.expiresAt);
                const discountValueNum = typeof row.discountValue === "string" ? parseFloat(row.discountValue) : row.discountValue;
                const minOrderNum = typeof row.minOrderAmount === "string" ? parseFloat(row.minOrderAmount) : row.minOrderAmount;
                const maxDiscountNum = row.maxDiscountAmount !== null && row.maxDiscountAmount !== undefined
                  ? (typeof row.maxDiscountAmount === "string" ? parseFloat(row.maxDiscountAmount) : row.maxDiscountAmount)
                  : null;

                return (
                  <tr key={row.id} className="hover:bg-neutral-50/40 transition-colors group">
                    {/* Coupon Code Column */}
                    <td className="px-4 py-3 font-sans">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold tracking-wider text-xs bg-neutral-100 text-neutral-900 border border-neutral-200 px-2 py-1 rounded select-all uppercase">
                          {row.code}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleCopy(row.code, row.id)}
                          className="h-6 w-6 p-0 text-neutral-400 hover:text-neutral-900 cursor-pointer rounded"
                          title="Copy Code"
                        >
                          {copiedId === row.id ? (
                            <Check className="size-3.5 text-emerald-600 animate-scale" />
                          ) : (
                            <Copy className="size-3.5" />
                          )}
                        </Button>
                      </div>
                    </td>

                    {/* Discount Value and Type */}
                    <td className="px-4 py-3 font-sans">
                      <div className="flex items-center gap-2">
                        {row.discountType === "PERCENTAGE" ? (
                          <Badge className="bg-indigo-50 hover:bg-indigo-100/75 text-indigo-700 border border-indigo-200 font-sans font-semibold text-xs px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-none">
                            <Percent className="size-3" />
                            {discountValueNum}% Off
                          </Badge>
                        ) : (
                          <Badge className="bg-emerald-50 hover:bg-emerald-100/75 text-emerald-700 border border-emerald-200 font-sans font-semibold text-xs px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-none">
                            <CircleDollarSign className="size-3" />
                            {formatCurrency(discountValueNum)} Off
                          </Badge>
                        )}
                      </div>
                    </td>

                    {/* Minimum Order / Max Cap requirements */}
                    <td className="px-4 py-3 font-sans">
                      <div className="flex flex-col text-xs text-neutral-600 gap-0.5">
                        <span className="flex items-center gap-1">
                          <span className="text-neutral-400 font-medium">Min Order:</span>
                          <span className="font-semibold text-neutral-800">
                            {minOrderNum > 0 ? formatCurrency(minOrderNum) : "None"}
                          </span>
                        </span>
                        {row.discountType === "PERCENTAGE" && (
                          <span className="flex items-center gap-1">
                            <span className="text-neutral-400 font-medium">Max Cap:</span>
                            <span className="font-semibold text-neutral-800">
                              {maxDiscountNum !== null ? formatCurrency(maxDiscountNum) : "No Limit"}
                            </span>
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Validity range */}
                    <td className="px-4 py-3 font-sans">
                      <div className="flex items-center gap-2">
                        <Calendar className="size-3.5 text-neutral-400 flex-shrink-0" />
                        <div className="flex flex-col text-xs">
                          <span className="text-neutral-500 font-medium">
                            Start: <span className="text-neutral-850 font-semibold">{formatDate(row.startsAt)}</span>
                          </span>
                          <span className={cn(
                            "font-medium mt-0.5",
                            expired ? "text-red-500" : "text-neutral-500"
                          )}>
                            End: <span className="font-semibold">{formatDate(row.expiresAt)}</span>
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Usage Progress */}
                    <td className="px-4 py-3 font-sans">
                      <div className="flex flex-col gap-1 w-28">
                        <div className="flex justify-between items-center text-xs font-semibold">
                          <span className="text-neutral-800">{row.usedCount} used</span>
                          <span className="text-neutral-400">
                            {row.usageLimitTotal ? `/ ${row.usageLimitTotal}` : "no limit"}
                          </span>
                        </div>
                        {row.usageLimitTotal ? (
                          <div className="w-full bg-neutral-100 rounded-full h-1.5 overflow-hidden">
                            <div
                              className={cn(
                                "h-full rounded-full transition-all duration-500",
                                row.usedCount >= row.usageLimitTotal ? "bg-red-500" : "bg-neutral-900"
                              )}
                              style={{
                                width: `${Math.min((row.usedCount / row.usageLimitTotal) * 100, 100)}%`,
                              }}
                            />
                          </div>
                        ) : null}
                      </div>
                    </td>

                    {/* Status Badge */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        {expired ? (
                          <Badge className="bg-red-50 text-red-700 border border-red-200 font-sans font-semibold px-2 py-0.5 text-[11px] rounded-full shadow-none flex items-center gap-1">
                            <AlertCircle className="size-3" />
                            Expired
                          </Badge>
                        ) : row.isActive ? (
                          <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-250 font-sans font-semibold px-2.5 py-0.5 text-[11px] rounded-full shadow-none">
                            Active
                          </Badge>
                        ) : (
                          <Badge className="bg-neutral-100 text-neutral-600 border border-neutral-250 font-sans font-semibold px-2.5 py-0.5 text-[11px] rounded-full shadow-none">
                            Inactive
                          </Badge>
                        )}
                      </div>
                    </td>

                    {/* Actions Column */}
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onEdit(row)}
                          className="text-neutral-400 hover:text-neutral-900 cursor-pointer h-7 w-7 p-0 hover:bg-neutral-100 rounded-md"
                          title="Edit"
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onDelete(row)}
                          className="text-neutral-400 hover:text-red-650 cursor-pointer h-7 w-7 p-0 hover:bg-red-50 hover:text-red-600 rounded-md"
                          title="Delete"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
