"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

export function ScrollReveal() {
  const pathname = usePathname();

  useEffect(() => {
    const elements = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));

    if (!("IntersectionObserver" in window)) {
      elements.forEach((element) => element.classList.add("is-in"));
      return;
    }

    document.documentElement.classList.add("reveal-ready");

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.08 },
    );

    const revealInView = () => {
      for (const element of elements) {
        if (element.classList.contains("is-in")) continue;
        const rect = element.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.92 && rect.bottom > 0) {
          element.classList.add("is-in");
          observer.unobserve(element);
        }
      }
    };

    elements.forEach((element) => observer.observe(element));
    revealInView();
    window.addEventListener("scroll", revealInView, { passive: true });

    return () => {
      window.removeEventListener("scroll", revealInView);
      observer.disconnect();
    };
  }, [pathname]);

  return null;
}
