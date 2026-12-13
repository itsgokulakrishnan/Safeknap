"use client";

import { useRef, type ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

export function HomeRecentCarousel({ children }: { children: ReactNode }) {
  const trackRef = useRef<HTMLDivElement>(null);

  function scroll(direction: -1 | 1) {
    const track = trackRef.current;
    if (!track) return;

    track.scrollBy({
      left: direction * (track.clientWidth * 0.8),
      behavior: "smooth",
    });
  }

  return (
    <div className="stitch-recent-carousel">
      <div className="stitch-recent-controls">
        <button
          aria-label="Show previous stays"
          onClick={() => scroll(-1)}
          type="button"
        >
          <ArrowLeft size={17} aria-hidden="true" />
        </button>
        <button
          aria-label="Show more stays"
          onClick={() => scroll(1)}
          type="button"
        >
          <ArrowRight size={17} aria-hidden="true" />
        </button>
      </div>
      <div className="stitch-recent-track" ref={trackRef}>
        {children}
      </div>
    </div>
  );
}
