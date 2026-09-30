"use client";

import React, { useState, useEffect, useRef } from "react";
import { Filter, Calendar, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export type DatePeriodType = "ALL" | "TODAY" | "WEEK" | "MONTH" | "YEAR" | "CUSTOM";

export interface DateRangeValue {
  period: DatePeriodType;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
}

interface PeriodDateRangePickerProps {
  value?: DateRangeValue;
  onChange: (value: DateRangeValue) => void;
  className?: string;
  defaultPeriod?: DatePeriodType;
  debounceMs?: number;
}

export function computePresetDates(period: DatePeriodType): { startDate: string; endDate: string } {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const toYMD = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

  if (period === "TODAY") {
    const todayStr = toYMD(now);
    return { startDate: todayStr, endDate: todayStr };
  }
  if (period === "WEEK") {
    const day = now.getDay();
    const diffToMonday = day === 0 ? 6 : day - 1;
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - diffToMonday);
    const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
    return { startDate: toYMD(monday), endDate: toYMD(sunday) };
  }
  if (period === "MONTH") {
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return { startDate: toYMD(firstDay), endDate: toYMD(lastDay) };
  }
  if (period === "YEAR") {
    const firstDay = new Date(now.getFullYear(), 0, 1);
    const lastDay = new Date(now.getFullYear(), 11, 31);
    return { startDate: toYMD(firstDay), endDate: toYMD(lastDay) };
  }
  return { startDate: "", endDate: "" };
}

const PERIOD_LABELS: Record<DatePeriodType, string> = {
  ALL: "All Time",
  TODAY: "Today (Day)",
  WEEK: "This Week (Week)",
  MONTH: "This Month (Month)",
  YEAR: "This Year (Year)",
  CUSTOM: "Custom Date Range",
};

export function PeriodDateRangePicker({
  value,
  onChange,
  className,
  defaultPeriod = "ALL",
  debounceMs = 400,
}: PeriodDateRangePickerProps) {
  const [period, setPeriod] = useState<DatePeriodType>(value?.period || defaultPeriod);
  const [customStart, setCustomStart] = useState<string>(value?.startDate || "");
  const [customEnd, setCustomEnd] = useState<string>(value?.endDate || "");

  const isInitialMount = useRef(true);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  // Track the last emitted value to avoid resetting our own state
  const lastEmittedRef = useRef<DateRangeValue | null>(null);

  const emitChange = (val: DateRangeValue) => {
    lastEmittedRef.current = val;
    onChangeRef.current(val);
  };

  // Sync external value changes ONLY when external changes differ from our emitted value
  useEffect(() => {
    if (!value) return;
    if (
      lastEmittedRef.current &&
      lastEmittedRef.current.period === value.period &&
      lastEmittedRef.current.startDate === value.startDate &&
      lastEmittedRef.current.endDate === value.endDate
    ) {
      return;
    }

    setPeriod(value.period);
    setCustomStart(value.startDate || "");
    setCustomEnd(value.endDate || "");
  }, [value?.period, value?.startDate, value?.endDate]);

  // Debounced auto-apply ONLY when both custom dates are present
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    if (period !== "CUSTOM") return;
    if (!customStart || !customEnd) return;

    const timer = setTimeout(() => {
      let start = customStart;
      let end = customEnd;
      if (start && end && start > end) {
        [start, end] = [end, start];
      }

      emitChange({
        period: "CUSTOM",
        startDate: start,
        endDate: end,
      });
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [customStart, customEnd, period, debounceMs]);

  const handleApplyCustom = () => {
    let start = customStart;
    let end = customEnd;
    if (start && end && start > end) {
      [start, end] = [end, start];
      setCustomStart(start);
      setCustomEnd(end);
    }

    emitChange({
      period: "CUSTOM",
      startDate: start,
      endDate: end,
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleApplyCustom();
    }
  };

  const handlePeriodSelect = (selectedPeriod: DatePeriodType) => {
    setPeriod(selectedPeriod);
    if (selectedPeriod === "CUSTOM") {
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, "0");
      const toYMD = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

      // Pre-fill with a valid date range if empty (1st of month to today)
      const start = customStart || toYMD(new Date(now.getFullYear(), now.getMonth(), 1));
      const end = customEnd || toYMD(now);
      setCustomStart(start);
      setCustomEnd(end);

      emitChange({
        period: "CUSTOM",
        startDate: start,
        endDate: end,
      });
    } else {
      const dates = computePresetDates(selectedPeriod);
      emitChange({
        period: selectedPeriod,
        startDate: dates.startDate,
        endDate: dates.endDate,
      });
    }
  };

  return (
    <div className={cn("flex flex-wrap items-center gap-2 font-sans", className)}>
      {/* Period Dropdown */}
      <div className="flex items-center gap-1.5 bg-white border border-neutral-200 rounded-md px-2.5 h-8 shadow-2xs hover:border-neutral-300 transition-colors">
        <Filter className="h-3.5 w-3.5 text-neutral-500 shrink-0" />
        <span className="text-xs font-semibold text-neutral-500 shrink-0">Period:</span>
        <Select value={period} onValueChange={(val) => handlePeriodSelect(val as DatePeriodType)}>
          <SelectTrigger className="h-7 border-none shadow-none text-xs font-semibold text-neutral-900 focus:ring-0 px-1 py-0 gap-1.5 bg-transparent cursor-pointer">
            <SelectValue placeholder="Select Period">
              {PERIOD_LABELS[period]}
            </SelectValue>
          </SelectTrigger>
          <SelectContent align="start" className="bg-white border border-neutral-200 shadow-md rounded-md font-sans">
            <SelectItem value="ALL" className="text-xs font-medium cursor-pointer">
              All Time
            </SelectItem>
            <SelectItem value="TODAY" className="text-xs font-medium cursor-pointer">
              Today (Day)
            </SelectItem>
            <SelectItem value="WEEK" className="text-xs font-medium cursor-pointer">
              This Week (Week)
            </SelectItem>
            <SelectItem value="MONTH" className="text-xs font-medium cursor-pointer">
              This Month (Month)
            </SelectItem>
            <SelectItem value="YEAR" className="text-xs font-medium cursor-pointer">
              This Year (Year)
            </SelectItem>
            <SelectItem value="CUSTOM" className="text-xs font-medium cursor-pointer">
              Custom Date Range
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Date Pickers for Custom Range */}
      {period === "CUSTOM" && (
        <div className="flex items-center gap-1.5 animate-in fade-in duration-200">
          <div className="relative">
            <Input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              onKeyDown={handleKeyDown}
              className="h-8 text-xs border-neutral-200 bg-white rounded-md w-36 pl-2 pr-2 text-neutral-800 font-mono shadow-2xs focus-visible:border-neutral-900 focus-visible:ring-0 cursor-pointer"
              title="Start Date"
            />
          </div>
          <span className="text-xs text-neutral-400 font-medium">to</span>
          <div className="relative">
            <Input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              onKeyDown={handleKeyDown}
              className="h-8 text-xs border-neutral-200 bg-white rounded-md w-36 pl-2 pr-2 text-neutral-800 font-mono shadow-2xs focus-visible:border-neutral-900 focus-visible:ring-0 cursor-pointer"
              title="End Date"
            />
          </div>
          <Button
            type="button"
            size="sm"
            onClick={handleApplyCustom}
            className="h-8 px-2.5 bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-semibold rounded-md shadow-2xs cursor-pointer gap-1 shrink-0"
            title="Apply Date Range"
          >
            <Check className="size-3 text-white" />
            <span>Apply</span>
          </Button>
        </div>
      )}
    </div>
  );
}
