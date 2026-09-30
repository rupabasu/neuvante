const fs = require('fs');
let code = fs.readFileSync('page.temp.tsx', 'utf8');

// 1. Add imports
code = code.replace(
  'import { useState } from "react";',
  'import { useState, useEffect } from "react";\nimport { getFinancialStatsAction, FinancialStats } from "@/actions/dashboard";'
);
code = code.replace(
  'import { cn } from "@/lib/utils";',
  'import { cn } from "@/lib/utils";\nimport { Skeleton } from "@/components/ui/skeleton";'
);
code = code.replace('Package,', 'Package,\n  Receipt,');

// 2. Add period type and stats state inside AnalysisPage
const periodStateRegex = /const \[period, setPeriod\] = useState<Period>\("30d"\);/;
code = code.replace(periodStateRegex, ''); // remove the old period state

const startRegex = /export default function AnalysisPage\(\) \{/;
code = code.replace(
  startRegex,
  export default function AnalysisPage() {\n  const [activeRange, setActiveRange] = useState<"daily" | "weekly" | "monthly" | "yearly">("monthly");\n  const [stats, setStats] = useState<FinancialStats | null>(null);\n  const [loading, setLoading] = useState(true);\n\n  useEffect(() => {\n    const fetchStats = async () => {\n      setLoading(true);\n      const res = await getFinancialStatsAction(activeRange);\n      if (res.success && res.data) {\n        setStats(res.data);\n      }\n      setLoading(false);\n    };\n    fetchStats();\n  }, [activeRange]);
);

// remove the old activeRange
code = code.replace(/const \[activeRange, setActiveRange\] =[\s\S]*?\("monthly"\);/, '');


// 3. Update the filter dropdown
const filterRegex = /<DropdownMenu>[\s\S]*?<\/DropdownMenu>/;
const newFilter = 
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 px-3 gap-2 border-neutral-300 hover:bg-neutral-50 text-neutral-700 font-sans cursor-pointer rounded-md text-xs font-semibold"
                >
                  <Calendar className="w-3.5 h-3.5 text-neutral-500" />
                  <span className="capitalize">{activeRange}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40 bg-white font-sans text-neutral-800 border border-neutral-200">
                <DropdownMenuLabel className="font-semibold text-neutral-900 font-sans">Filter Period</DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-neutral-100" />
                <DropdownMenuItem onClick={() => setActiveRange('daily')} className="font-sans cursor-pointer text-xs">Daily</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setActiveRange('weekly')} className="font-sans cursor-pointer text-xs">Weekly</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setActiveRange('monthly')} className="font-sans cursor-pointer text-xs">Monthly</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setActiveRange('yearly')} className="font-sans cursor-pointer text-xs">Yearly</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
;
code = code.replace(/<Button[\s\S]*?Apr 1, 2024 - Apr 30, 2024[\s\S]*?<\/Button>/, ''); // remove the calendar button
code = code.replace(filterRegex, newFilter);


// 4. Update the Stats Overview section
const statsOverviewRegex = /{\/\* Stats Overview \*\/}?<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-sans">[\s\S]*?<\/div>\s*<div className="grid grid-cols-1 gap-6 font-sans">/;

const newStatsOverview = 
      {/* Stats Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-sans">
        {loading ? (
          Array(4).fill(0).map((_, i) => (
            <Card key={i} className="overflow-hidden border border-neutral-200 bg-white shadow-xs rounded-xl">
              <CardContent className="p-6 space-y-4">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-8 w-32" />
                <Skeleton className="h-4 w-20" />
              </CardContent>
            </Card>
          ))
        ) : stats ? (
          <>
            <StatCard
              title="Total Revenue"
              value={\?\\}
              icon={DollarSign}
              colorClass="bg-neutral-50 text-neutral-800 border-neutral-200"
            />
            <StatCard
              title="Profit"
              value={\?\\}
              icon={TrendingUp}
              colorClass="bg-neutral-50 text-neutral-800 border-neutral-200"
            />
            <StatCard
              title="Expenses"
              value={\?\\}
              icon={Receipt}
              description={\Lifetime: ?\\}
              colorClass="bg-neutral-50 text-neutral-800 border-neutral-200"
            />
            <StatCard
              title="Overall Profit"
              value={\?\\}
              icon={Package}
              description="Lifetime total"
              trend={stats.overallProfit >= 0 ? "up" : "down"}
              colorClass={stats.overallProfit >= 0 ? "bg-emerald-50 text-emerald-800 border-emerald-200" : "bg-red-50 text-red-800 border-red-200"}
            />
          </>
        ) : (
          <div className="col-span-4 text-center text-sm text-neutral-500 py-4">Failed to load stats</div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 font-sans">
;

code = code.replace(statsOverviewRegex, newStatsOverview);

fs.writeFileSync('page.tsx', code, 'utf8');
console.log('Successfully updated page.tsx');
