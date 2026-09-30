"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Wallet,
  Users,
  Landmark,
  RotateCw,
  TrendingUp,
  Scale,
  DollarSign,
  AlertCircle,
  Calendar,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

import {
  getCashFlowAction,
  getPartnerContributionsAction,
  getProfitSplitAction,
  getLoansAction,
  getLoanRepaymentsAction,
  CashFlowData,
  PartnerContributionItem,
  ProfitSplitData,
  LoanItem,
  LoanRepaymentItem,
} from "@/actions/finance";

import { CashFlowTab } from "./CashFlowTab";
import { PartnerCapitalTab } from "./PartnerCapitalTab";
import { LoansTab } from "./LoansTab";

interface FinanceInitialData {
  cashFlow: CashFlowData | null;
  contributions: PartnerContributionItem[];
  totalCapital: number;
  profitSplit: ProfitSplitData | null;
  loans: LoanItem[];
  totalOutstanding: number;
  repayments: LoanRepaymentItem[];
}

interface Props {
  initialData?: FinanceInitialData | null;
}

export function FinanceClient({ initialData }: Props) {
  const [activeTab, setActiveTab] = useState("cash-flow");
  const [period, setPeriod] = useState<"all" | "monthly" | "yearly">("all");

  const [cashFlow, setCashFlow] = useState<CashFlowData | null>(initialData?.cashFlow ?? null);
  const [contributions, setContributions] = useState<PartnerContributionItem[]>(
    initialData?.contributions ?? []
  );
  const [totalCapital, setTotalCapital] = useState(initialData?.totalCapital ?? 0);
  const [profitSplit, setProfitSplit] = useState<ProfitSplitData | null>(
    initialData?.profitSplit ?? null
  );
  const [loans, setLoans] = useState<LoanItem[]>(initialData?.loans ?? []);
  const [totalOutstanding, setTotalOutstanding] = useState(
    initialData?.totalOutstanding ?? 0
  );
  const [repayments, setRepayments] = useState<LoanRepaymentItem[]>(
    initialData?.repayments ?? []
  );

  const [loading, setLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadAllData = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) setIsRefreshing(true);
    else setLoading(true);

    try {
      const [cfRes, capRes, psRes, loanRes, repRes] = await Promise.all([
        getCashFlowAction(period),
        getPartnerContributionsAction(),
        getProfitSplitAction(period),
        getLoansAction(),
        getLoanRepaymentsAction(),
      ]);

      if (cfRes.success && cfRes.data) setCashFlow(cfRes.data);
      if (capRes.success && capRes.data) {
        setContributions(capRes.data.contributions);
        setTotalCapital(capRes.data.totalCapital);
      }
      if (psRes.success && psRes.data) setProfitSplit(psRes.data);
      if (loanRes.success && loanRes.data) {
        setLoans(loanRes.data.loans);
        setTotalOutstanding(loanRes.data.totalOutstanding);
      }
      if (repRes.success && repRes.data) setRepayments(repRes.data.repayments);

      if (isManualRefresh) {
        toast.success("Refreshed latest financial data");
      }
    } catch (err) {
      console.error("Finance data load error:", err);
      toast.error("Failed to load financial records");
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [period]);

  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      if (!initialData) {
        toast.error("Failed to load financial records");
      }
      return;
    }
    loadAllData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadAllData]);

  const cashOnHand = cashFlow?.cashOnHand ?? 0;
  const netProfitToDate = profitSplit?.netProfitToDate ?? 0;

  return (
    <div className="flex-1 flex flex-col gap-6 font-sans">
      {/* 1. Page Header & Actions Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 font-sans">
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight text-neutral-900 font-sans flex items-center gap-2">
            <span>Finance & Capital</span>
          </h1>
          <p className="text-xs sm:text-sm font-sans text-neutral-500">
            Treasury management, partner equity contributions, dynamic profit splits, and loan tracking.
          </p>
        </div>

        <div className="flex items-center gap-2 font-sans shrink-0">
          {/* Top-Right Refresh Button with spinning state */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadAllData(true)}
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

          {/* Period Selector dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="h-8 px-3 gap-1.5 border-neutral-300 hover:bg-neutral-50 text-neutral-700 text-xs font-semibold rounded-md cursor-pointer capitalize"
              >
                <Calendar className="w-3.5 h-3.5 text-neutral-500" />
                <span>{period === "all" ? "All Time" : period}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-36 text-xs font-sans">
              <DropdownMenuItem onClick={() => setPeriod("all")} className="cursor-pointer">
                All Time
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setPeriod("monthly")} className="cursor-pointer">
                This Month
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setPeriod("yearly")} className="cursor-pointer">
                This Year
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* 2. Top Executive 4 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-sans">
        {/* Card 1: Cash on Hand */}
        <Card className="border border-neutral-200/80 bg-white shadow-xs rounded-[4px] py-3.5 px-4 flex flex-col justify-between min-h-[96px] group hover:shadow-md transition-shadow gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
              Cash on Hand
            </span>
            <Wallet className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="space-y-0.5">
            {loading ? (
              <Skeleton className="h-6 w-24" />
            ) : (
              <p
                className={cn(
                  "text-xl font-bold font-sans tracking-tight leading-tight",
                  cashOnHand >= 0 ? "text-emerald-700" : "text-red-700"
                )}
              >
                ৳{cashOnHand.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
            )}
            <p className="text-[11px] text-neutral-400 font-medium">Liquid available cash</p>
          </div>
        </Card>

        {/* Card 2: Partner Capital */}
        <Card className="border border-neutral-200/80 bg-white shadow-xs rounded-[4px] py-3.5 px-4 flex flex-col justify-between min-h-[96px] group hover:shadow-md transition-shadow gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
              Partner Capital
            </span>
            <Users className="w-4 h-4 text-neutral-500" />
          </div>
          <div className="space-y-0.5">
            {loading ? (
              <Skeleton className="h-6 w-24" />
            ) : (
              <p className="text-xl font-bold font-sans tracking-tight leading-tight text-neutral-900">
                ৳{totalCapital.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
            )}
            <p className="text-[11px] text-neutral-400 font-medium">Total equity invested</p>
          </div>
        </Card>

        {/* Card 3: Loans Outstanding */}
        <Card className="border border-neutral-200/80 bg-white shadow-xs rounded-[4px] py-3.5 px-4 flex flex-col justify-between min-h-[96px] group hover:shadow-md transition-shadow gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
              Loans Outstanding
            </span>
            <Landmark className="w-4 h-4 text-neutral-500" />
          </div>
          <div className="space-y-0.5">
            {loading ? (
              <Skeleton className="h-6 w-24" />
            ) : (
              <p
                className={cn(
                  "text-xl font-bold font-sans tracking-tight leading-tight",
                  totalOutstanding > 0 ? "text-red-700 font-black" : "text-emerald-700"
                )}
              >
                ৳{totalOutstanding.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
            )}
            <p className="text-[11px] text-neutral-400 font-medium">
              {totalOutstanding > 0 ? "Pending liabilities" : "All loans settled"}
            </p>
          </div>
        </Card>

        {/* Card 4: Net Profit to Date */}
        <Card className="border border-neutral-200/80 bg-white shadow-xs rounded-[4px] py-3.5 px-4 flex flex-col justify-between min-h-[96px] group hover:shadow-md transition-shadow gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
              Net Profit to Date
            </span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="space-y-0.5">
            {loading ? (
              <Skeleton className="h-6 w-24" />
            ) : (
              <p
                className={cn(
                  "text-xl font-bold font-sans tracking-tight leading-tight",
                  netProfitToDate >= 0 ? "text-emerald-700" : "text-red-700"
                )}
              >
                ৳{netProfitToDate.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
            )}
            <p className="text-[11px] text-neutral-400 font-medium">Distributable profit</p>
          </div>
        </Card>
      </div>

      {/* 3. Core Tabs Navigation */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6 font-sans">
        <TabsList className="border border-neutral-200 bg-neutral-50 p-1 w-full sm:w-fit rounded-lg font-sans flex gap-1 h-10">
          <TabsTrigger
            value="cash-flow"
            className="data-[state=active]:bg-neutral-900 data-[state=active]:text-white text-neutral-700 cursor-pointer rounded-md text-xs py-1.5 px-3.5 font-semibold font-sans flex items-center gap-1.5"
          >
            <Wallet className="w-3.5 h-3.5" />
            <span>Cash Flow & Liquidity</span>
          </TabsTrigger>

          <TabsTrigger
            value="partner-capital"
            className="data-[state=active]:bg-neutral-900 data-[state=active]:text-white text-neutral-700 cursor-pointer rounded-md text-xs py-1.5 px-3.5 font-semibold font-sans flex items-center gap-1.5"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Partner Capital & Profit Split</span>
          </TabsTrigger>

          <TabsTrigger
            value="loans"
            className="data-[state=active]:bg-neutral-900 data-[state=active]:text-white text-neutral-700 cursor-pointer rounded-md text-xs py-1.5 px-3.5 font-semibold font-sans flex items-center gap-1.5"
          >
            <Landmark className="w-3.5 h-3.5" />
            <span>Loans & Repayments</span>
          </TabsTrigger>
        </TabsList>

        {/* Tab 1 Content: Cash Flow */}
        <TabsContent value="cash-flow" className="focus-visible:outline-none">
          <CashFlowTab data={cashFlow} loading={loading} />
        </TabsContent>

        {/* Tab 2 Content: Partner Capital & Profit Split */}
        <TabsContent value="partner-capital" className="focus-visible:outline-none">
          <PartnerCapitalTab
            contributions={contributions}
            profitSplit={profitSplit}
            loading={loading}
            onRefresh={() => loadAllData(false)}
          />
        </TabsContent>

        {/* Tab 3 Content: Loans & Repayments */}
        <TabsContent value="loans" className="focus-visible:outline-none">
          <LoansTab
            loans={loans}
            repayments={repayments}
            loading={loading}
            onRefresh={() => loadAllData(false)}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
