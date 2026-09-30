import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export function OrderDetailSkeleton() {
  return (
    <div className="space-y-6 font-sans relative animate-pulse">
      {/* Top Control Bar Skeleton */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-neutral-200 pb-5">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="size-7 bg-neutral-200 rounded-md shrink-0" />
            <div className="h-6 w-56 bg-neutral-200 rounded-md" />
          </div>
          <div className="flex items-center gap-2 mt-1 pl-9">
            <div className="h-4 w-32 bg-neutral-200 rounded" />
            <div className="h-4 w-4 bg-neutral-250 rounded" />
            <div className="h-4 w-40 bg-neutral-200 rounded" />
          </div>
        </div>
        <div className="flex items-center gap-2 pl-9 md:pl-0">
          <div className="h-8 w-36 bg-neutral-200 rounded-md" />
          <div className="h-8 w-28 bg-neutral-200 rounded-md" />
        </div>
      </div>

      {/* Detailed Grid Layout Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Columns - Items Table & Financials (Span 2) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Card 1: Order Items Skeleton */}
          <Card className="border border-neutral-200 shadow-none bg-white rounded-lg py-0 overflow-hidden">
            <CardHeader className="border-b border-neutral-200 bg-neutral-50/50 py-3.5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="space-y-2">
                  <div className="h-4 w-32 bg-neutral-200 rounded" />
                  <div className="h-3 w-64 bg-neutral-200 rounded" />
                </div>
                <div className="h-8 w-28 bg-neutral-200 rounded-md" />
              </div>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              {/* Items table skeleton (editable: Item Details / Qty / Price / Total / Remove) */}
              <div className="border border-neutral-200 rounded-md overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-neutral-50 border-b border-neutral-200">
                    <tr>
                      <th className="px-3 py-2 text-left">
                        <div className="h-3.5 w-20 bg-neutral-200 rounded" />
                      </th>
                      <th className="px-3 py-2 text-center w-24">
                        <div className="h-3.5 w-8 bg-neutral-200 rounded mx-auto" />
                      </th>
                      <th className="px-3 py-2 text-right w-28">
                        <div className="h-3.5 w-16 bg-neutral-200 rounded ml-auto" />
                      </th>
                      <th className="px-3 py-2 text-right w-24">
                        <div className="h-3.5 w-10 bg-neutral-200 rounded ml-auto" />
                      </th>
                      <th className="px-3 py-2 text-center w-12" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200 bg-white">
                    {[1, 2].map((i) => (
                      <tr key={i}>
                        <td className="px-3 py-3.5">
                          <div className="space-y-2">
                            <div className="h-4 w-40 bg-neutral-200 rounded" />
                            <div className="h-3 w-24 bg-neutral-200 rounded" />
                          </div>
                        </td>
                        <td className="px-3 py-3.5 text-center">
                          <div className="h-7 w-14 bg-neutral-200 rounded-md mx-auto" />
                        </td>
                        <td className="px-3 py-3.5 text-right">
                          <div className="h-7 w-20 bg-neutral-200 rounded-md ml-auto" />
                        </td>
                        <td className="px-3 py-3.5 text-right">
                          <div className="h-4 w-16 bg-neutral-200 rounded ml-auto" />
                        </td>
                        <td className="px-3 py-3.5 text-center">
                          <div className="size-6 bg-neutral-200 rounded-md mx-auto" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Financial breakdown block skeleton */}
              <div className="flex justify-end pt-3">
                <div className="w-80 border border-neutral-200 rounded-md p-4 bg-neutral-50/50 space-y-4">
                  <div className="h-3 w-32 bg-neutral-200 rounded" />
                  <div className="space-y-3.5">
                    <div className="flex justify-between">
                      <div className="h-3.5 w-24 bg-neutral-200 rounded" />
                      <div className="h-3.5 w-14 bg-neutral-200 rounded" />
                    </div>
                    <div className="flex justify-between">
                      <div className="h-3.5 w-28 bg-neutral-200 rounded" />
                      <div className="h-3.5 w-14 bg-neutral-200 rounded" />
                    </div>
                    <div className="flex justify-between">
                      <div className="h-3.5 w-32 bg-neutral-200 rounded" />
                      <div className="h-3.5 w-14 bg-neutral-200 rounded" />
                    </div>
                    <Separator className="bg-neutral-200 my-1" />
                    <div className="flex justify-between">
                      <div className="h-4 w-28 bg-neutral-200 rounded" />
                      <div className="h-4 w-16 bg-neutral-200 rounded" />
                    </div>
                    <div className="flex justify-between">
                      <div className="h-3.5 w-24 bg-neutral-200 rounded" />
                      <div className="h-3.5 w-14 bg-neutral-200 rounded" />
                    </div>
                    <Separator className="bg-neutral-200 my-1" />
                    <div className="flex justify-between items-center">
                      <div className="h-3.5 w-20 bg-neutral-200 rounded" />
                      <div className="h-5 w-20 bg-neutral-200 rounded-full" />
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Card 2: Payment & Fulfillment Skeleton */}
          <Card className="border border-neutral-200 shadow-none bg-white rounded-lg overflow-hidden py-0">
            <CardHeader className="border-b border-neutral-200 bg-neutral-50/50 py-3.5">
              <div className="space-y-2">
                <div className="h-4 w-40 bg-neutral-200 rounded" />
                <div className="h-3 w-72 bg-neutral-200 rounded" />
              </div>
            </CardHeader>
            <CardContent className="p-4 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <div className="h-3.5 w-24 bg-neutral-200 rounded" />
                  <div className="h-8 w-full bg-neutral-200 rounded-md" />
                </div>
                <div className="space-y-2">
                  <div className="h-3.5 w-24 bg-neutral-200 rounded" />
                  <div className="h-8 w-full bg-neutral-200 rounded-md" />
                </div>
                <div className="space-y-2">
                  <div className="h-3.5 w-36 bg-neutral-200 rounded" />
                  <div className="h-8 w-full bg-neutral-200 rounded-md" />
                </div>
              </div>
              <Separator className="bg-neutral-200" />
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="h-3.5 w-36 bg-neutral-200 rounded" />
                  <div className="h-8 w-40 bg-neutral-200 rounded-md" />
                </div>
                {/* Timeline stepper tracker skeleton */}
                <div className="relative pt-4 pb-2 px-1">
                  <div className="absolute top-[28px] left-4 right-4 h-0.5 bg-neutral-200 -z-10" />
                  <div className="flex justify-between items-center text-center">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <div key={i} className="flex flex-col items-center flex-1">
                        <div className="size-6 rounded-full bg-neutral-200 border-2 border-neutral-200" />
                        <div className="h-3 w-12 bg-neutral-200 rounded mt-2" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Customer Contact Profiling & Delivery Logistics (Span 1) */}
        <div className="space-y-6">
          {/* Card 3: Customer Information Profile Skeleton */}
          <Card className="border border-neutral-200 shadow-none bg-white rounded-lg overflow-hidden py-0">
            <CardHeader className="border-b border-neutral-200 bg-neutral-50/50 py-3.5">
              <div className="space-y-2">
                <div className="h-4 w-32 bg-neutral-200 rounded" />
                <div className="h-3 w-56 bg-neutral-200 rounded" />
              </div>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              <div className="space-y-2">
                <div className="h-3.5 w-24 bg-neutral-200 rounded" />
                <div className="h-8 w-full bg-neutral-200 rounded-md" />
              </div>
              <div className="space-y-2">
                <div className="h-3.5 w-24 bg-neutral-200 rounded" />
                <div className="h-8 w-full bg-neutral-200 rounded-md" />
              </div>
              <div className="space-y-2">
                <div className="h-3.5 w-24 bg-neutral-200 rounded" />
                <div className="h-8 w-full bg-neutral-200 rounded-md" />
              </div>
            </CardContent>
          </Card>

          {/* Card 4: Shipping Logistics Address details Skeleton */}
          <Card className="border border-neutral-200 shadow-none bg-white rounded-lg overflow-hidden py-0">
            <CardHeader className="border-b border-neutral-200 bg-neutral-50/50 py-3.5">
              <div className="space-y-2">
                <div className="h-4 w-32 bg-neutral-200 rounded" />
                <div className="h-3 w-56 bg-neutral-200 rounded" />
              </div>
            </CardHeader>
            <CardContent className="p-4 space-y-3.5">
              <div className="space-y-2">
                <div className="h-3.5 w-36 bg-neutral-200 rounded" />
                <div className="h-24 w-full bg-neutral-200 rounded-md" />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
