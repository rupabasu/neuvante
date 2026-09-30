"use client";

import React, { useState, useEffect, useCallback, useRef, useTransition } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DuesKpi,
  OwedByCustomerItem,
  UnpaidSaleItem,
  DuesOverviewResponse,
  getDuesDataAction,
} from "@/actions/dues";
import { OwedByCustomerTable } from "./OwedByCustomerTable";
import { UnpaidSalesTable } from "./UnpaidSalesTable";
import { CollectPaymentModal } from "./CollectPaymentModal";
import {
  RotateCw,
  Download,
  AlertCircle,
  Receipt,
  Users,
  HandCoins,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface Props {
  initialData?: DuesOverviewResponse | null;
}

export function DuesClient({ initialData }: Props) {
  const [kpi, setKpi] = useState<DuesKpi>(
    initialData?.kpi ?? {
      totalOutstanding: 0,
      unpaidSalesCount: 0,
      customersOwingCount: 0,
    }
  );
  const [owedByCustomer, setOwedByCustomer] = useState<OwedByCustomerItem[]>(
    initialData?.owedByCustomer ?? []
  );
  const [unpaidSales, setUnpaidSales] = useState<UnpaidSaleItem[]>(
    initialData?.unpaidSales ?? []
  );

  const [loading, setLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<string | null>(null);

  // Active sale for payment collection modal
  const [activeCollectSale, setActiveCollectSale] = useState<UnpaidSaleItem | null>(null);

  // Debounce search by 300ms
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => clearTimeout(handler);
  }, [search]);

  const loadData = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) setIsRefreshing(true);
    else setLoading(true);

    try {
      const res = await getDuesDataAction(
        debouncedSearch || undefined,
        selectedCustomer || undefined
      );

      if (res.success && res.data) {
        setKpi(res.data.kpi);
        setOwedByCustomer(res.data.owedByCustomer);
        setUnpaidSales(res.data.unpaidSales);

        if (isManualRefresh) {
          toast.success("Refreshed latest dues records");
        }
      } else {
        toast.error(res.error || "Failed to load dues");
      }
    } catch (err) {
      console.error("Dues load error:", err);
      toast.error("Failed to connect to database");
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [debouncedSearch, selectedCustomer]);

  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      if (!initialData) {
        toast.error("Failed to load dues");
      }
      return;
    }
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadData]);

  // Export to CSV
  const handleExportCsv = () => {
    if (unpaidSales.length === 0) {
      toast.error("No unpaid sales to export");
      return;
    }

    const headers = [
      "Order Date",
      "Customer Name",
      "Customer Phone",
      "Perfume Items",
      "Amount Payable (BDT)",
      "Amount Paid (BDT)",
      "Due Amount (BDT)",
      "Payment Type",
    ];

    const rows = unpaidSales.map((sale) => [
      `"${new Date(sale.date).toLocaleDateString("en-US")}"`,
      `"${(sale.customerName || "").replace(/"/g, '""')}"`,
      `"${sale.customerPhone || ""}"`,
      `"${sale.items.map((i) => `${i.productName} (${i.variantLabel || `${i.quantity}x`})`).join("; ")}"`,
      sale.amountPayable.toFixed(2),
      sale.amountPaid.toFixed(2),
      sale.dueAmount.toFixed(2),
      `"${sale.paymentType}"`,
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `dues_report_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Downloaded dues report CSV");
  };

  return (
    <div className="flex-1 flex flex-col gap-6 font-sans">
      {/* 1. Header & Actions Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 font-sans">
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight text-neutral-900 font-sans flex items-center gap-2">
            <span>Dues</span>
          </h1>
          <p className="text-xs sm:text-sm font-sans text-neutral-500">
            Who still owes you money &mdash; unpaid and partially paid customer sales.
          </p>
        </div>

        <div className="flex items-center gap-2 font-sans shrink-0">
          {/* Refresh Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadData(true)}
            disabled={loading || isRefreshing}
            className="h-8 px-3 gap-1.5 border-neutral-300 hover:bg-neutral-50 text-neutral-700 text-xs font-semibold cursor-pointer rounded-md"
            title="Refresh latest data"
          >
            <RotateCw
              className={cn(
                "w-3.5 h-3.5 text-neutral-600 transition-transform",
                isRefreshing && "animate-spin text-neutral-900"
              )}
            />
            <span>Refresh</span>
          </Button>

          {/* Export to Excel / CSV */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            className="h-8 px-3 gap-1.5 border-neutral-300 hover:bg-neutral-50 text-neutral-700 text-xs font-semibold rounded-md cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-neutral-500" />
            <span>Export to CSV</span>
          </Button>
        </div>
      </div>

      {/* 2. Top 3 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-sans">
        {/* Card 1: Total Outstanding */}
        <Card className="border border-neutral-200/80 bg-white shadow-xs rounded-[4px] py-3.5 px-4 flex flex-col justify-between min-h-[96px] group hover:shadow-md transition-shadow gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
              Total Outstanding
            </span>
            <AlertCircle className="w-4 h-4 text-red-600" />
          </div>
          <div className="space-y-0.5">
            {loading ? (
              <Skeleton className="h-6 w-24" />
            ) : (
              <p className="text-xl font-bold font-sans tracking-tight leading-tight text-red-600">
                ৳{kpi.totalOutstanding.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
            )}
            <p className="text-[11px] text-neutral-400 font-medium">
              Total unpaid customer debt
            </p>
          </div>
        </Card>

        {/* Card 2: Unpaid Sales */}
        <Card className="border border-neutral-200/80 bg-white shadow-xs rounded-[4px] py-3.5 px-4 flex flex-col justify-between min-h-[96px] group hover:shadow-md transition-shadow gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
              Unpaid Sales
            </span>
            <Receipt className="w-4 h-4 text-neutral-500" />
          </div>
          <div className="space-y-0.5">
            {loading ? (
              <Skeleton className="h-6 w-16" />
            ) : (
              <p className="text-xl font-bold font-sans tracking-tight leading-tight text-neutral-900">
                {kpi.unpaidSalesCount}
              </p>
            )}
            <p className="text-[11px] text-neutral-400 font-medium">
              Transactions awaiting payment
            </p>
          </div>
        </Card>

        {/* Card 3: Customers Owing */}
        <Card className="border border-neutral-200/80 bg-white shadow-xs rounded-[4px] py-3.5 px-4 flex flex-col justify-between min-h-[96px] group hover:shadow-md transition-shadow gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
              Customers Owing
            </span>
            <Users className="w-4 h-4 text-neutral-500" />
          </div>
          <div className="space-y-0.5">
            {loading ? (
              <Skeleton className="h-6 w-16" />
            ) : (
              <p className="text-xl font-bold font-sans tracking-tight leading-tight text-neutral-900">
                {kpi.customersOwingCount}
              </p>
            )}
            <p className="text-[11px] text-neutral-400 font-medium">
              Distinct customer debtors
            </p>
          </div>
        </Card>
      </div>

      {/* 3. Tables Layout */}
      <div className="space-y-6">
        {/* Table 1: Owed by Customer */}
        <OwedByCustomerTable
          customers={owedByCustomer}
          selectedCustomer={selectedCustomer}
          onSelectCustomer={setSelectedCustomer}
          loading={loading}
        />

        {/* Table 2: Unpaid Sales */}
        <UnpaidSalesTable
          sales={unpaidSales}
          search={search}
          onSearchChange={setSearch}
          onMarkPaid={(sale) => setActiveCollectSale(sale)}
          loading={loading}
        />
      </div>

      {/* 4. Payment Collection Modal */}
      <CollectPaymentModal
        sale={activeCollectSale}
        isOpen={!!activeCollectSale}
        onClose={() => setActiveCollectSale(null)}
        onSuccess={() => loadData(true)}
      />
    </div>
  );
}
