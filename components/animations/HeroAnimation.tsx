"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";

export function HeroAnimation({ children }: { children: React.ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Check for prefers-reduced-motion
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.from(".gsap-hero-title", {
        opacity: 0,
        y: 25,
        duration: 0.9,
        ease: "power3.out",
      });

      gsap.from(".gsap-hero-sub", {
        opacity: 0,
        y: 15,
        duration: 0.8,
        delay: 0.2,
        ease: "power2.out",
      });

      gsap.from(".gsap-hero-cta", {
        opacity: 0,
        y: 15,
        duration: 0.7,
        delay: 0.4,
        ease: "power2.out",
      });

      gsap.from(".gsap-trust-item", {
        opacity: 0,
        stagger: 0.1,
        duration: 0.6,
        delay: 0.5,
        ease: "power2.out",
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return <div ref={containerRef}>{children}</div>;
}
