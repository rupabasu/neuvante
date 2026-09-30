import React from "react";
import { Plus, Minus, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface ProductInfoProps {
  product: {
    name: string;
    price: string;
    regularPrice: string;
    status: string;
    category: string;
  };
  quantity: number;
  setQuantity: (val: number) => void;
}

export function ProductInfo({
  product,
  quantity,
  setQuantity,
}: ProductInfoProps) {
  return (
    <div className="lg:col-span-7">
      <div className="mb-4">
        <h1 className="text-xl md:text-2xl font-bold text-[#081621] mb-2 leading-tight">
          {product.name}
        </h1>
        <div className="flex flex-wrap gap-2 items-center text-[12px] mb-6">
          <Badge
            variant="secondary"
            className="bg-green-100 text-green-700 rounded-full font-bold hover:bg-green-200 px-3 cursor-default border-none"
          >
            {product.status}
          </Badge>
          <span className="text-gray-400">|</span>
          <span className="text-gray-500 font-medium">
            Regular Price: {product.regularPrice}
          </span>
        </div>

        <div className="text-4xl font-black text-primary mb-8">
          {product.price}
        </div>
      </div>

      <div className="mt-6 mb-8">
        <h2 className="text-sm font-bold text-[#081621] uppercase tracking-wide mb-3">
          Key Features
        </h2>
        <ul className="text-[13px] text-gray-700 space-y-2">
          <li className="flex gap-2 items-baseline">
            <span className="w-1 h-1 rounded-full bg-gray-400 mt-2 shrink-0"></span>
            <span>Category: {product.category}</span>
          </li>
          <li className="flex gap-2 items-baseline">
            <span className="w-1 h-1 rounded-full bg-gray-400 mt-2 shrink-0"></span>
            <span>Hand-selected for premium quality and freshness.</span>
          </li>
          <li className="flex gap-2 items-baseline text-sm text-gray-600">
            <span className="w-1 h-1 rounded-full bg-gray-400 mt-2 shrink-0"></span>
            <span>Antibiotic-free and processed in hygienic conditions.</span>
          </li>
        </ul>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-center pt-4">
        <div className="flex border border-gray-200 rounded-[4px] h-[48px] w-full sm:w-[124px] bg-white">
          <button
            onClick={() => setQuantity(Math.max(1, quantity - 1))}
            className="flex-1 flex items-center justify-center hover:bg-gray-50 transition-colors text-gray-500 border-r border-gray-100"
          >
            <Minus className="w-4 h-4" />
          </button>
          <div className="flex-[1.2] flex items-center justify-center font-bold text-sm select-none">
            {quantity}
          </div>
          <button
            onClick={() => setQuantity(quantity + 1)}
            className="flex-1 flex items-center justify-center hover:bg-gray-50 transition-colors text-gray-500 border-l border-gray-100"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
        <Button className="w-full sm:w-[150px] py-5 cursor-pointer bg-black hover:bg-black/90 text-white font-bold rounded-md tracking-wide uppercase active:scale-[0.98] transition-all">
          BUY NOW
        </Button>
        <Button
          variant="outline"
          className="w-full sm:w-[170px] py-5 cursor-pointer border border-black text-black hover:bg-black/5 font-bold rounded-md tracking-wide uppercase active:scale-[0.98] transition-all flex gap-2"
        >
          <ShoppingCart className="w-4 h-4" />
          ADD TO CART
        </Button>
      </div>
    </div>
  );
}
