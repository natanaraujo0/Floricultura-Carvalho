import React from 'react';
import { Clock, MapPin } from 'lucide-react';
import { STORE_INFO } from '../data/catalog';
import { PolicyDocType } from './CookieConsent';

interface AtelierInfoProps {
  onOpenPolicyDoc: (doc: PolicyDocType) => void;
  onOpenCookiePreferences: () => void;
}

export const AtelierInfo: React.FC<AtelierInfoProps> = ({
  onOpenPolicyDoc,
  onOpenCookiePreferences,
}) => {
  const whatsappUrl = `https://wa.me/${STORE_INFO.whatsappNumber}?text=${encodeURIComponent(
    `Olá, ${STORE_INFO.name}! Gostaria de falar com a loja.`
  )}`;

  return (
    <footer
      id="rodape"
      className="border-t border-[#DFC5A0]/25 bg-[#344C42] text-[#FAF8F5]"
    >
      <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-12 md:items-center">
          {/* Brand Identity */}
          <div className="min-w-0 md:col-span-4">
            <p className="font-display text-base font-semibold text-white">
              {STORE_INFO.name}
            </p>
            <p className="mt-0.5 text-xs text-[#DFC5A0]">{STORE_INFO.tagline}</p>
          </div>

          {/* Address & Hours */}
          <div className="grid min-w-0 grid-cols-1 gap-2.5 text-xs text-[#FAF8F5]/90 sm:grid-cols-2 md:col-span-5">
            <div className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#DFC5A0]" aria-hidden="true" />
              <span>{STORE_INFO.address}</span>
            </div>
            <div className="flex items-start gap-2">
              <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#DFC5A0]" aria-hidden="true" />
              <span>{STORE_INFO.hours}</span>
            </div>
          </div>

          {/* Official Store WhatsApp Link */}
          <div className="flex flex-wrap items-center gap-3 md:col-span-3 md:justify-end">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#16803D] px-4 text-xs font-medium text-white transition-colors hover:bg-[#126831] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <svg
                className="h-4 w-4 shrink-0 fill-current"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5.1-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1-.2.2-.7.8-.8 1-.2.2-.3.2-.5.1a6.7 6.7 0 0 1-2-1.2 7.5 7.5 0 0 1-1.4-1.7c-.1-.2 0-.4.1-.5l.4-.4.3-.4v-.4c0-.1-.6-1.4-.8-1.9-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1.1 2.7c.1.2 1.8 2.8 4.4 3.9.6.3 1.1.4 1.5.6.6.2 1.2.2 1.6.1.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2-.1-.1-.2-.2-.4-.3Z" />
              </svg>
              <span>Atendimento pelo WhatsApp</span>
            </a>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2.5 border-t border-[#DFC5A0]/15 pt-3 text-[11px] text-[#DFC5A0]/90 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {STORE_INFO.name}. Todos os direitos reservados.
          </p>

          <nav
            aria-label="Links institucionais e privacidade"
            className="flex flex-wrap items-center gap-x-4 gap-y-1.5"
          >
            <button
              type="button"
              onClick={() => onOpenPolicyDoc('privacy')}
              className="cursor-pointer py-0.5 text-left text-[#DFC5A0] underline-offset-4 transition-colors hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFC5A0] rounded"
            >
              Política de Privacidade
            </button>
            <button
              type="button"
              onClick={() => onOpenPolicyDoc('cookies')}
              className="cursor-pointer py-0.5 text-left text-[#DFC5A0] underline-offset-4 transition-colors hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFC5A0] rounded"
            >
              Política de Cookies
            </button>
            <button
              type="button"
              onClick={() => onOpenPolicyDoc('terms')}
              className="cursor-pointer py-0.5 text-left text-[#DFC5A0] underline-offset-4 transition-colors hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFC5A0] rounded"
            >
              Termos de Uso
            </button>
            <button
              type="button"
              onClick={onOpenCookiePreferences}
              className="cursor-pointer py-0.5 text-left font-medium text-[#DFC5A0] underline-offset-4 transition-colors hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFC5A0] rounded"
            >
              Preferências de cookies
            </button>
          </nav>
        </div>
      </div>
    </footer>
  );
};
