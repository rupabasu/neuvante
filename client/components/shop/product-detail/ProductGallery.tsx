import React from "react";
import Image from "next/image";
import { resolveImageUrl } from "@/lib/utils";

interface ProductGalleryProps {
  image: string;
  name: string;
}

export function ProductGallery({ image, name }: ProductGalleryProps) {
  const resolvedImage = resolveImageUrl(image);
  return (
    <div className="lg:col-span-5">
      <div className="flex flex-col gap-4">
        <div className="aspect-4/3 relative overflow-hidden rounded-[4px] bg-gray-50 shadow-sm">
          <Image
            src={resolvedImage}
            alt={name}
            fill
            className="object-cover"
          />
        </div>
        <div className="flex gap-2 justify-center">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="w-16 h-16 border border-gray-200 rounded-[4px] p-1 cursor-pointer hover:border-primary"
            >
              <Image
                src={resolvedImage}
                alt="thumb"
                width={60}
                height={60}
                className="object-contain"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
