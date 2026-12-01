import * as React from "react";
import Image from "next/image";

export function GemstoneEmblem({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <span className={`relative inline-block ${className} shrink-0`} aria-hidden="true">
      <Image
        src="/images/branding/real-gem-icon.png?v=6"
        alt="LibraGems Natural Asscher-Cut Emerald Emblem"
        fill
        sizes="(max-width: 640px) 32px, 40px"
        className="object-contain drop-shadow-[0_1px_2px_rgba(23,61,48,0.18)]"
        priority
      />
    </span>
  );
}
