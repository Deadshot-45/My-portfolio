'use client';

import React, { useState, useEffect, useRef, ReactNode } from 'react';

interface InViewSectionProps {
  id?: string;
  minHeight?: string | number;
  rootMargin?: string;
  className?: string;
  children: ReactNode;
  fallback?: ReactNode;
}

/**
 * InViewSection renders its children on-demand when the section enters (or nears) the viewport.
 * Uses native IntersectionObserver with rootMargin pre-fetching and supports direct URL hash deep-links.
 */
export const InViewSection: React.FC<InViewSectionProps> = ({
  id,
  minHeight = '300px',
  rootMargin = '250px',
  className = '',
  children,
  fallback,
}) => {
  // Always initialize false on both server and client to prevent SSR hydration mismatches
  const [isInView, setIsInView] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isInView) return;

    const shouldRevealImmediately =
      !('IntersectionObserver' in window) ||
      Boolean(id && window.location.hash === `#${id}`);

    if (shouldRevealImmediately) {
      const frame = window.requestAnimationFrame(() => {
        setIsInView(true);
      });
      return () => window.cancelAnimationFrame(frame);
    }

    const handleHash = () => {
      if (id && window.location.hash === `#${id}`) {
        setIsInView(true);
      }
    };
    window.addEventListener('hashchange', handleHash);

    const el = containerRef.current;
    if (!el) {
      window.removeEventListener('hashchange', handleHash);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting) {
          setIsInView(true);
          observer.disconnect();
          window.removeEventListener('hashchange', handleHash);
        }
      },
      {
        rootMargin, // Pre-loads 250px ahead of viewport edge for smooth rendering without pop-in
        threshold: 0.01,
      }
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
      window.removeEventListener('hashchange', handleHash);
    };
  }, [id, rootMargin, isInView]);

  return (
    <div
      ref={containerRef}
      id={!isInView ? id : undefined}
      className={className ? `relative ${className}` : 'relative'}
      style={!isInView ? { minHeight } : undefined}
    >
      {isInView ? children : fallback || null}
    </div>
  );
};
