"use client";

import React, { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Bell, ShoppingCart, Tag, Info } from "lucide-react";

const mockNotifications = [
  { id: 1, title: "Order Shipped!", desc: "Your order #ORD-8819 has been handed over to the courier.", time: "2 hours ago", type: "order", icon: ShoppingCart, color: "text-blue-500 bg-blue-50" },
  { id: 2, title: "Flash Sale Alert", desc: "Get 20% off on all organic products this weekend only!", time: "5 hours ago", type: "promo", icon: Tag, color: "text-orange-500 bg-orange-50" },
  { id: 3, title: "Security Update", desc: "Your password was successfully changed.", time: "1 day ago", type: "system", icon: Info, color: "text-emerald-500 bg-emerald-50" },
];

const NotificationsPage = () => {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 300);
    return () => clearTimeout(t);
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col gap-6 animate-pulse font-sans">
        <Card className="bg-white border-neutral-100 shadow-sm rounded-xl overflow-hidden">
          <CardHeader className="pb-4 border-b border-neutral-50 px-8 py-6 space-y-2">
            <div className="h-7 w-36 bg-neutral-200 rounded" />
            <div className="h-4 w-60 bg-neutral-200 rounded" />
          </CardHeader>
          <CardContent className="px-0">
            <div className="divide-y divide-neutral-50">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div key={idx} className="px-8 py-6 flex gap-4">
                  <div className="w-11 h-11 rounded-full bg-neutral-200 shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="flex justify-between items-start">
                      <div className="h-4 w-32 bg-neutral-200 rounded" />
                      <div className="h-3 w-16 bg-neutral-200 rounded" />
                    </div>
                    <div className="h-3.5 w-3/4 bg-neutral-200 rounded" />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Card className="bg-white border-neutral-100 shadow-sm rounded-xl overflow-hidden">
        <CardHeader className="pb-4 border-b border-neutral-50 px-8 py-6">
          <CardTitle className="text-2xl font-bold text-neutral-800">Notifications</CardTitle>
          <CardDescription className="text-neutral-500 mt-1">
            Stay updated with your latest alerts.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-0">
          <div className="divide-y divide-neutral-50">
             {mockNotifications.map((notif) => (
                <div key={notif.id} className="px-8 py-6 flex gap-4 hover:bg-neutral-50 transition-colors cursor-pointer group">
                   <div className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${notif.color}`}>
                      <notif.icon className="w-5 h-5" />
                   </div>
                   <div className="flex-1">
                      <div className="flex justify-between items-start">
                         <h4 className="font-bold text-neutral-800 group-hover:text-primary transition-colors">{notif.title}</h4>
                         <span className="text-[11px] text-neutral-400 font-medium uppercase tracking-wider">{notif.time}</span>
                      </div>
                      <p className="text-sm text-neutral-500 mt-1 leading-relaxed">{notif.desc}</p>
                   </div>
                </div>
             ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default NotificationsPage;
