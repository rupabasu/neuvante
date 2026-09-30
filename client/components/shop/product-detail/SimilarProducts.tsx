import React from "react";
import Image from "next/image";
import Link from "next/link";
import { resolveImageUrl } from "@/lib/utils";

interface Product {
  id: number;
  name: string;
  price: string;
  image: string;
}

interface SimilarProductsProps {
  products: Product[];
  currentProductId: number;
}

export function SimilarProducts({ products, currentProductId }: SimilarProductsProps) {
  return (
    <div className="lg:col-span-3">
      <div className="bg-white rounded-[4px] shadow-[0_1px_2px_rgba(0,0,0,0.05)] p-5">
        <h2 className="text-[14px] font-bold text-primary border-b border-gray-100 pb-3 mb-5 uppercase tracking-wide">
          Similar Product
        </h2>
        <div className="space-y-6">
          {products
            .filter((p) => p.id !== currentProductId)
            .map((item) => (
              <div key={item.id} className="group">
                <Link href={`/shop/${item.id}`} className="flex gap-4">
                  <div className="w-16 h-16 border border-gray-100 rounded-[4px] shrink-0 p-1">
                    <Image
                      src={resolveImageUrl(item.image)}
                      alt={item.name}
                      width={60}
                      height={60}
                      className="object-contain"
                    />
                  </div>
                  <div className="flex flex-col justify-center">
                    <h3 className="text-[13px] font-medium text-[#081621] group-hover:text-primary leading-snug transition-colors line-clamp-2">
                      {item.name}
                    </h3>
                    <div className="text-[14px] font-bold text-primary mt-1">
                      {item.price}
                    </div>
                  </div>
                </Link>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
