import React, { useEffect, useState } from 'react';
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
  preferences: CookiePreferences | null;
  isBannerVisible: boolean;
  isPreferencesOpen: boolean;
  activePolicyDoc: PolicyDocType | null;
  hasBottomStickyBar?: boolean;
  onAcceptAll: () => void;
  onEssentialOnly: () => void;
  onSaveCustom: (next: { experience: boolean; analytics: boolean }) => void;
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
        body: `A ${STORE_INFO.name} não exige cadastro para navegar pelo catálogo. As escolhas de personalização, sacola e lista de favoritos permanecem armazenadas apenas no seu navegador.`,
      },
      {
        heading: '2. Atendimento pelo WhatsApp',
        body: 'Ao finalizar um pedido ou clicar em atendimento, você inicia uma conversa voluntária pelo WhatsApp com o resumo do pedido e o nome informado opcionalmente para facilitar a entrega ou retirada.',
      },
      {
        heading: '3. Revisão definitiva',
        body: 'Esta interface apresenta a estrutura visual de privacidade da loja. Os textos jurídicos definitivos serão revisados de acordo com os recursos e fluxos em produção.',
      },
    ],
  },
  cookies: {
    title: 'Política de Cookies',
    subtitle: 'Como utilizamos cookies e armazenamento local',
    sections: [
      {
        heading: '1. Armazenamento essencial',
        body: 'Utilizamos armazenamento local essencial para preservar os itens adicionados à sacola, seus produtos favoritados e sua escolha de consentimento de cookies.',
      },
      {
        heading: '2. Preferências e desempenho',
        body: 'Categorias opcionais de experiência e desempenho ficam desativadas por padrão até a sua autorização explícita e podem ser ajustadas a qualquer momento.',
      },
      {
        heading: '3. Sem rastreadores de terceiros ativos',
        body: 'Nesta etapa, nenhuma ferramenta externa de rastreamento publicitário está carregada no site.',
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
        body: 'Os valores e opções de personalização são exibidos em reais (R$). A retirada ocorre na loja física em Maracanaú e a entrega por Uber Flash é solicitada após confirmação da loja.',
      },
      {
        heading: '3. Revisão definitiva',
        body: 'Este texto serve como estrutura visual preparatória e passará por revisão editorial e jurídica final antes da publicação definitiva.',
      },
    ],
  },
};

export const CookieConsent: React.FC<CookieConsentProps> = ({
  preferences,
  isBannerVisible,
  isPreferencesOpen,
  activePolicyDoc,
  hasBottomStickyBar = false,
  onAcceptAll,
  onEssentialOnly,
  onSaveCustom,
  onOpenPreferences,
  onClosePreferences,
  onClosePolicyDoc,
}) => {
  const [experienceEnabled, setExperienceEnabled] = useState<boolean>(
    preferences?.experience ?? false
  );
  const [analyticsEnabled, setAnalyticsEnabled] = useState<boolean>(
    preferences?.analytics ?? false
  );

  useEffect(() => {
    setExperienceEnabled(preferences?.experience ?? false);
    setAnalyticsEnabled(preferences?.analytics ?? false);
  }, [preferences, isPreferencesOpen]);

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
                    Utilizamos recursos essenciais para manter sua sacola e seus favoritos
                    funcionando. Você pode aceitar todos, manter somente os essenciais ou
                    personalizar suas preferências a qualquer momento.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onAcceptAll}
                  className="cursor-pointer inline-flex min-h-[38px] flex-1 items-center justify-center rounded-xl bg-[#DFC5A0] px-3.5 text-xs font-semibold text-[#22332B] transition-colors hover:bg-[#E7D3B5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:flex-initial whitespace-nowrap"
                >
                  Aceitar todos
                </button>

                <button
                  type="button"
                  onClick={onEssentialOnly}
                  className="cursor-pointer inline-flex min-h-[38px] flex-1 items-center justify-center rounded-xl border border-[#DFC5A0]/50 bg-[#2B4037] px-3.5 text-xs font-medium text-[#FAF8F5] transition-colors hover:border-[#DFC5A0] hover:bg-[#2E5545] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFC5A0] sm:flex-initial whitespace-nowrap"
                >
                  Somente essenciais
                </button>

                <button
                  type="button"
                  onClick={onOpenPreferences}
                  className="cursor-pointer inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-transparent px-3.5 text-xs font-medium text-[#DFC5A0] transition-colors hover:border-[#DFC5A0] hover:bg-[#2B4037] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFC5A0] sm:w-auto whitespace-nowrap"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Personalizar preferências</span>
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
                    Escolha o que deseja permitir na sua navegação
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
                      Cookies e recursos essenciais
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

              {/* Experience */}
              <div className="rounded-xl border border-[#8A6838]/20 bg-white p-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <label
                      htmlFor="cookie-toggle-experience"
                      className="cursor-pointer font-display text-sm font-semibold text-[#22332B]"
                    >
                      Preferências e experiência
                    </label>
                    <p className="mt-1 text-xs leading-relaxed text-[#4A5B52]">
                      Ajudam a lembrar suas preferências de exibição e tornar a escolha de
                      presentes mais prática em visitas futuras.
                    </p>
                  </div>

                  <button
                    id="cookie-toggle-experience"
                    type="button"
                    role="switch"
                    aria-checked={experienceEnabled}
                    onClick={() => setExperienceEnabled((prev) => !prev)}
                    className={`cursor-pointer relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E5545] ${
                      experienceEnabled
                        ? 'border-[#2E5545] bg-[#2E5545]'
                        : 'border-[#344C42]/25 bg-[#E7E3DB]'
                    }`}
                  >
                    <span
                      className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition-transform ${
                        experienceEnabled ? 'translate-x-5.5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Analytics */}
              <div className="rounded-xl border border-[#8A6838]/20 bg-white p-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <label
                      htmlFor="cookie-toggle-analytics"
                      className="cursor-pointer font-display text-sm font-semibold text-[#22332B]"
                    >
                      Desempenho e estatísticas
                    </label>
                    <p className="mt-1 text-xs leading-relaxed text-[#4A5B52]">
                      Reservado para métricas agregadas de melhoria do catálogo. Nenhuma
                      ferramenta externa de rastreamento está ativa nesta etapa.
                    </p>
                  </div>

                  <button
                    id="cookie-toggle-analytics"
                    type="button"
                    role="switch"
                    aria-checked={analyticsEnabled}
                    onClick={() => setAnalyticsEnabled((prev) => !prev)}
                    className={`cursor-pointer relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E5545] ${
                      analyticsEnabled
                        ? 'border-[#2E5545] bg-[#2E5545]'
                        : 'border-[#344C42]/25 bg-[#E7E3DB]'
                    }`}
                  >
                    <span
                      className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition-transform ${
                        analyticsEnabled ? 'translate-x-5.5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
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
                Somente essenciais
              </button>

              <button
                type="button"
                onClick={() =>
                  onSaveCustom({
                    experience: experienceEnabled,
                    analytics: analyticsEnabled,
                  })
                }
                className="cursor-pointer inline-flex min-h-[40px] flex-1 items-center justify-center rounded-xl border border-[#8A6838]/45 bg-[#FAF8F5] px-4 text-xs font-medium text-[#22332B] transition-colors hover:border-[#8A6838] hover:bg-[#DFC5A0]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E5545] sm:flex-initial whitespace-nowrap"
              >
                Salvar preferências
              </button>

              <button
                type="button"
                onClick={onAcceptAll}
                className="cursor-pointer inline-flex min-h-[40px] w-full items-center justify-center rounded-xl bg-[#2E5545] px-4 text-xs font-medium text-white transition-colors hover:bg-[#234336] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E5545] sm:w-auto whitespace-nowrap"
              >
                Aceitar todos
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
