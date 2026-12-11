import React, { useEffect } from 'react';
import { Cookie, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import { STORE_INFO } from '../data/catalog';

export type PolicyDocType = 'privacy' | 'cookies' | 'terms';

export interface CookiePreferences {
  essential: true;
  experience: boolean;
  analytics: boolean;
  updatedAt: string;
}

interface CookieConsentProps {
  isBannerVisible: boolean;
  isPreferencesOpen: boolean;
  activePolicyDoc: PolicyDocType | null;
  hasBottomStickyBar?: boolean;
  onEssentialOnly: () => void;
  onOpenPreferences: () => void;
  onClosePreferences: () => void;
  onClosePolicyDoc: () => void;
}

const POLICY_COPY: Record<
  PolicyDocType,
  { title: string; subtitle: string; sections: { heading: string; body: string }[] }
> = {
  privacy: {
    title: 'Política de Privacidade',
    subtitle: 'Transparência no cuidado com os seus dados',
    sections: [
      {
        heading: '1. Dados utilizados no site',
        body: `A ${STORE_INFO.name} não exige cadastro para consultar o catálogo. A sacola, incluindo personalizações e mensagens de cartão, os identificadores dos favoritos e o registro de que o aviso de privacidade foi fechado são salvos no navegador.`,
      },
      {
        heading: '2. Atendimento pelo WhatsApp',
        body: 'Ao abrir a finalização, o WhatsApp recebe o resumo do pedido, incluindo a forma de recebimento, o nome opcional e as mensagens de cartão preenchidas. Revise o conteúdo antes de enviar. O botão geral de atendimento abre uma conversa sem os dados da sacola.',
      },
      {
        heading: '3. Serviços utilizados',
        body: 'A hospedagem atende às visitas, o Supabase fornece o catálogo e pode servir algumas fotos, e o Google Fonts fornece as fontes. Esses serviços recebem dados técnicos da solicitação, como o endereço IP. Links de atendimento e compartilhamento levam a serviços externos quando abertos.',
      },
    ],
  },
  cookies: {
    title: 'Política de Cookies',
    subtitle: 'Como utilizamos cookies e armazenamento local',
    sections: [
      {
        heading: '1. Armazenamento essencial',
        body: 'A loja usa o armazenamento local do navegador para preservar a sacola, os favoritos e o registro de fechamento deste aviso. Você pode limpar a sacola e os favoritos na loja ou apagar todos esses dados nas configurações do navegador.',
      },
      {
        heading: '2. Armazenamento e métricas',
        body: 'O código da loja não grava cookies nem usa ferramentas de análise de navegação ou publicidade. O navegador pode guardar arquivos, como imagens e fontes, no cache para reduzir transferências repetidas.',
      },
      {
        heading: '3. Ao abrir outros serviços',
        body: 'O WhatsApp e as redes sociais abertas pelos links de compartilhamento têm suas próprias regras de privacidade e cookies.',
      },
    ],
  },
  terms: {
    title: 'Termos de Uso',
    subtitle: 'Condições gerais de navegação e encomendas',
    sections: [
      {
        heading: '1. Catálogo e disponibilidade',
        body: 'Os arranjos, buquês, cestas, pelúcias e chocolates exibidos estão sujeitos à disponibilidade sazonal das flores e confirmação pela equipe no atendimento.',
      },
      {
        heading: '2. Valores, retirada e entrega',
        body: 'Os valores e opções de personalização são exibidos em reais (R$). A retirada ocorre na loja física em Maracanaú. O cliente solicita e paga o Uber Flash após a confirmação da loja.',
      },
      {
        heading: '3. Pedido',
        body: 'A sacola prepara um resumo para o WhatsApp. A disponibilidade e o pagamento são confirmados no atendimento.',
      },
    ],
  },
};

export const CookieConsent: React.FC<CookieConsentProps> = ({
  isBannerVisible,
  isPreferencesOpen,
  activePolicyDoc,
  hasBottomStickyBar = false,
  onEssentialOnly,
  onOpenPreferences,
  onClosePreferences,
  onClosePolicyDoc,
}) => {
  useEffect(() => {
    if (!isPreferencesOpen && !activePolicyDoc) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (isPreferencesOpen) onClosePreferences();
        if (activePolicyDoc) onClosePolicyDoc();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isPreferencesOpen, activePolicyDoc, onClosePreferences, onClosePolicyDoc]);

  const policyContent = activePolicyDoc ? POLICY_COPY[activePolicyDoc] : null;

  return (
    <>
      {/* Discreet Bottom Cookie Notice Banner (non-blocking) */}
      {isBannerVisible && !isPreferencesOpen && (
        <aside
          aria-label="Aviso de privacidade e cookies"
          className={`pointer-events-none fixed inset-x-0 z-30 px-3 sm:px-5 ${
            hasBottomStickyBar ? 'bottom-20 sm:bottom-4' : 'bottom-3 sm:bottom-4'
          }`}
        >
          <div
            className={`pointer-events-auto rounded-2xl border border-[#DFC5A0]/45 bg-[#344C42] p-3.5 text-[#FAF8F5] shadow-xl sm:max-w-[780px] sm:p-4 ${
              hasBottomStickyBar ? 'mr-0' : 'mr-15 sm:mr-18'
            }`}
          >
            <div className="flex flex-col gap-3">
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#DFC5A0]/35 bg-[#2B4037] text-[#DFC5A0]">
                  <Cookie className="h-4 w-4" aria-hidden="true" />
                </span>

                <div className="min-w-0 flex-1">
                  <p className="font-display text-sm font-semibold text-white">
                    Sua privacidade na {STORE_INFO.name}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#FAF8F5]/85">
                    Usamos o armazenamento do navegador para manter a sacola e os favoritos.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">

                <button
                  type="button"
                  onClick={onEssentialOnly}
                  className="cursor-pointer inline-flex min-h-[38px] flex-1 items-center justify-center rounded-xl border border-[#DFC5A0]/50 bg-[#2B4037] px-3.5 text-xs font-medium text-[#FAF8F5] transition-colors hover:border-[#DFC5A0] hover:bg-[#2E5545] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFC5A0] sm:flex-initial whitespace-nowrap"
                >
                  Entendi
                </button>

                <button
                  type="button"
                  onClick={onOpenPreferences}
                  className="cursor-pointer inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-transparent px-3.5 text-xs font-medium text-[#DFC5A0] transition-colors hover:border-[#DFC5A0] hover:bg-[#2B4037] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFC5A0] sm:w-auto whitespace-nowrap"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Ver detalhes</span>
                </button>
              </div>
            </div>
          </div>
        </aside>
      )}

      {/* Cookie Preferences Customization Modal */}
      {isPreferencesOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cookie-prefs-title"
        >
          <div
            onClick={onClosePreferences}
            className="fixed inset-0 bg-[#18241E]/60 backdrop-blur-[2px]"
          />

          <div className="relative z-10 flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#8A6838]/30 bg-[#FAF8F5] text-[#22332B] shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between gap-3 border-b border-[#DFC5A0]/25 bg-[#344C42] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#DFC5A0]/35 bg-[#2B4037] text-[#DFC5A0]">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2
                    id="cookie-prefs-title"
                    className="font-display text-lg font-semibold leading-tight text-white"
                  >
                    Preferências de cookies
                  </h2>
                  <p className="mt-0.5 text-xs text-[#DFC5A0]">
                    Dados salvos neste navegador
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClosePreferences}
                aria-label="Fechar preferências de cookies"
                className="cursor-pointer flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#DFC5A0]/40 bg-[#2B4037] text-[#DFC5A0] transition-colors hover:bg-[#2E5545] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFC5A0]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
              {/* Essential */}
              <div className="rounded-xl border border-[#8A6838]/20 bg-white p-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-display text-sm font-semibold text-[#22332B]">
                      Armazenamento essencial
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#4A5B52]">
                      Indispensáveis para o funcionamento da loja, mantendo os itens da sua
                      sacola, os produtos favoritos e a escolha de privacidade.
                    </p>
                  </div>
                  <span className="shrink-0 rounded-lg border border-[#8A6838]/30 bg-[#DFC5A0]/25 px-2.5 py-1 text-[11px] font-semibold text-[#22332B]">
                    Sempre ativo
                  </span>
                </div>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#8A6838]/20 bg-white px-5 py-3.5">
              <button
                type="button"
                onClick={onEssentialOnly}
                className="cursor-pointer inline-flex min-h-[40px] flex-1 items-center justify-center rounded-xl border border-[#2E5545] bg-white px-4 text-xs font-medium text-[#2E5545] transition-colors hover:bg-[#2E5545]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E5545] sm:flex-initial whitespace-nowrap"
              >
                Entendi
              </button>


            </div>
          </div>
        </div>
      )}

      {/* Policy Preview Modal (Privacy / Cookies / Terms) */}
      {policyContent && activePolicyDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="policy-modal-title"
        >
          <div
            onClick={onClosePolicyDoc}
            className="fixed inset-0 bg-[#18241E]/60 backdrop-blur-[2px]"
          />

          <div className="relative z-10 flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#8A6838]/30 bg-[#FAF8F5] text-[#22332B] shadow-2xl">
            <div className="flex items-center justify-between gap-3 border-b border-[#DFC5A0]/25 bg-[#344C42] px-5 py-4">
              <div>
                <h2
                  id="policy-modal-title"
                  className="font-display text-lg font-semibold text-white"
                >
                  {policyContent.title}
                </h2>
                <p className="mt-0.5 text-xs text-[#DFC5A0]">{policyContent.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={onClosePolicyDoc}
                aria-label={`Fechar ${policyContent.title}`}
                className="cursor-pointer flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#DFC5A0]/40 bg-[#2B4037] text-[#DFC5A0] transition-colors hover:bg-[#2E5545] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFC5A0]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
              {policyContent.sections.map((section) => (
                <div
                  key={section.heading}
                  className="rounded-xl border border-[#8A6838]/20 bg-white p-3.5"
                >
                  <h3 className="font-display text-sm font-semibold text-[#22332B]">
                    {section.heading}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#4A5B52]">
                    {section.body}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#8A6838]/20 bg-white px-5 py-3.5">
              {activePolicyDoc === 'cookies' ? (
                <button
                  type="button"
                  onClick={() => {
                    onClosePolicyDoc();
                    onOpenPreferences();
                  }}
                  className="cursor-pointer inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#2E5545] bg-white px-4 text-xs font-medium text-[#2E5545] transition-colors hover:bg-[#2E5545]/5"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Preferências de cookies</span>
                </button>
              ) : (
                <span className="text-[11px] text-[#5A6B62]">{STORE_INFO.name}</span>
              )}

              <button
                type="button"
                onClick={onClosePolicyDoc}
                className="cursor-pointer inline-flex min-h-[40px] items-center justify-center rounded-xl bg-[#2E5545] px-5 text-xs font-medium text-white transition-colors hover:bg-[#234336]"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
