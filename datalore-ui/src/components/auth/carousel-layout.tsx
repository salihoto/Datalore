import { Sparkles } from 'lucide-react';
import { ReactNode, useEffect, useState } from 'react';

import { cn } from '@/lib/utils';

interface Slide {
  body: string;
  title: string;
}

const SLIDES: Slide[] = [
  {
    title: 'Governance',
    body:
      'Gain a competitive edge in the data-driven world with the right approach to data governance. Secure your data and empower your business to fuel innovation and growth.',
  },
  {
    title: 'Data Collaboration',
    body:
      'Get the producers and consumers of data in a single platform and accelerate productivity. Collaboration just gets better with people and data from multiple tools in a centralized location.',
  },
  {
    title: 'Data Observability',
    body:
      'Things got easier with no-code data quality. Simple steps to test, deploy, and gather results, with instant test failure notifications. Stay up-to-date with reliable data that you can trust.',
  },
  {
    title: 'Data Discovery',
    body:
      'Discover all your data assets in a single place. Gain crucial insights with the right data at your fingertips. Now, unlock your data potential and make informed business decisions!',
  },
];

const ROTATE_MS = 5000;

export function CarouselLayout({ children }: { children: ReactNode }) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setActive((i) => (i + 1) % SLIDES.length);
    }, ROTATE_MS);

    return () => window.clearInterval(id);
  }, []);

  const slide = SLIDES[active];

  return (
    <div
      className="bg-background grid min-h-screen grid-cols-1 lg:grid-cols-2"
      data-testid="content-wrapper">
      <main className="flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-sm">{children}</div>
      </main>

      <aside className="from-primary to-primary/80 relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br p-10 text-white lg:flex">
        <div className="flex items-center gap-2 text-sm font-medium opacity-80">
          <Sparkles className="size-4" />
          Datalore
        </div>

        <div
          className="flex flex-col gap-3"
          data-testid="slider-container"
          key={slide.title}>
          <h2 className="text-2xl font-semibold tracking-tight">
            {slide.title}
          </h2>
          <p
            className="max-w-md text-sm leading-relaxed opacity-85"
            data-testid="carousel-slide-description">
            {slide.body}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {SLIDES.map((s, i) => (
            <button
              aria-label={`Slide ${i + 1}: ${s.title}`}
              className={cn(
                'h-1.5 rounded-full transition-all',
                i === active ? 'bg-white w-6' : 'bg-white/40 w-1.5'
              )}
              key={s.title}
              onClick={() => setActive(i)}
              type="button"
            />
          ))}
        </div>
      </aside>
    </div>
  );
}
