import React from 'react';
import { ArrowRight, FileText, MapPin, Pencil, Truck } from 'lucide-react';
import { STORE_INFO } from '../data/catalog';

interface HeroProps {
  onExploreCatalog: () => void;
  onSelectBestsellers: () => void;
}

const HIGHLIGHTS = [
  {
    icon: Pencil,
    title: 'Personalize na hora',
    description: 'Escolha cores, quantidade de rosas e chocolates.',
  },
  {
    icon: FileText,
    title: 'Cartão dedicatória',
    description: 'Envie uma mensagem personalizada gratuita junto ao seu presente.',
  },
  {
    icon: Truck,
    title: 'Retirada ou Uber Flash',
    description: 'Entrega expressa em Maracanaú, Fortaleza e região.',
  },
  {
    icon: MapPin,
    title: 'Loja física',
    description: `${STORE_INFO.address} · Seg–Sáb 08:00 às 20:20 · Dom 08:00 às 13:00`,
  },
];

export const Hero: React.FC<HeroProps> = ({
  onExploreCatalog,
  onSelectBestsellers,
}) => {
  return (
    <section
      id="topo"
      className="border-b border-[#344C42]/10 bg-[#FAF8F5] py-3 sm:py-4"
    >
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="hero-split-grid grid grid-cols-1 items-center gap-4 sm:grid-cols-[60fr_40fr] sm:gap-6 lg:gap-10">
          {/* Left Column (60% width): Title, Description & Secondary CTAs */}
          <div className="min-w-0">
            <p className="text-xs font-medium tracking-[0.04em] text-[#2E5545]">
              {STORE_INFO.name}{' '}
              <span className="text-[#8A6838]" aria-hidden="true">
                ·
              </span>{' '}
              Maracanaú, CE
            </p>

            <h1
              className="hero-headline font-display text-balance mt-1 font-semibold tracking-[-0.02em] text-[#22332B]"
              style={{ fontSize: 'clamp(1.35rem, 2.1vw, 1.95rem)', lineHeight: 1.16 }}
            >
              Da nossa loja para marcar a história de quem você ama
            </h1>

            <p className="mt-1.5 max-w-2xl text-sm font-normal leading-[1.55] text-[#4A5B52]">
              Cada buquê e cesta é preparado artesanalmente, com amor, carinho e dedicação de
              quem ama o que faz. Entregamos em Maracanaú, Fortaleza e toda a região metropolitana.
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onExploreCatalog}
                className="cursor-pointer inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#2E5545] bg-white px-4.5 py-2 text-sm font-medium text-[#2E5545] transition-colors duration-150 hover:bg-[#2E5545]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E5545] focus-visible:ring-offset-2 whitespace-nowrap shrink-0"
              >
                <span>Ver coleção</span>
                <ArrowRight className="h-4 w-4 text-[#8A6838]" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onSelectBestsellers}
                className="cursor-pointer inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#344C42]/30 bg-transparent px-4.5 py-2 text-sm font-medium text-[#2E5545] transition-colors duration-150 hover:border-[#2E5545] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E5545] focus-visible:ring-offset-2 whitespace-nowrap shrink-0"
              >
                Mais vendidos
              </button>
            </div>
          </div>

          {/* Right Column (40% width): Highlighted Store Differentials Panel */}
          <div
            id="como-pedir"
            className="hero-highlights-list grid min-w-0 grid-cols-1 divide-y divide-[#8A6838]/12 rounded-2xl border border-[#8A6838]/30 bg-white px-4 py-2.5 shadow-xs sm:px-5 sm:py-3"
          >
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3 py-2 first:pt-0.5 last:pb-0.5"
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#8A6838]/30 bg-[#DFC5A0]/30 text-[#8A6838]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-display text-[13.5px] font-semibold leading-snug text-[#22332B]">
                      {item.title}
                    </h2>
                    <p className="mt-0.5 text-xs leading-[1.45] text-[#43544B]">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
