import React, { useState } from 'react';
import { Plus, Trash2, Upload, X } from 'lucide-react';
import { ChocolateAddon } from '../types';
import { formatBRL } from '../data/catalog';

interface ChocolateManagerModalProps {
  isOpen: boolean;
  chocolates: ChocolateAddon[];
  defaultIds: string[];
  onClose: () => void;
  onAddChocolateOption: (newAddon: ChocolateAddon) => void;
  onRemoveChocolateOption: (id: string) => void;
}

export const ChocolateManagerModal: React.FC<ChocolateManagerModalProps> = ({
  isOpen,
  chocolates,
  defaultIds,
  onClose,
  onAddChocolateOption,
  onRemoveChocolateOption,
}) => {
  const [name, setName] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [priceText, setPriceText] = useState('');
  const [imagePreview, setImagePreview] = useState<string>('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImagePreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const parsedPrice = Number(priceText.replace(',', '.'));

    if (!trimmedName) {
      setError('Informe o nome do chocolate.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError('Informe um preço válido maior que zero.');
      return;
    }

    onAddChocolateOption({
      id: `custom-choc-${Date.now()}`,
      name: trimmedName,
      subtitle: subtitle.trim() || 'Bombom selecionado para acompanhar seu presente',
      price: parsedPrice,
      image: imagePreview || '/src/assets/images/choc_viermon_leite_hd_1796958547985.jpg',
    });

    setName('');
    setSubtitle('');
    setPriceText('');
    setImagePreview('');
    setError('');
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="manage-chocolates-title"
    >
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#18241E]/70 backdrop-blur-[2px]"
      />

      <div className="relative z-10 flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#344C42]/20 bg-[#FAF8F5] text-[#22332B] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#DFC5A0]/25 bg-[#344C42] px-6 py-4">
          <div>
            <h2
              id="manage-chocolates-title"
              className="font-display text-lg font-semibold text-white"
            >
              Chocolates da Barra
            </h2>
            <p className="text-xs text-[#DFC5A0]">
              Adicione os chocolates que aparecem perto do carrinho
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar gerenciador de chocolates"
            className="cursor-pointer flex h-9 w-9 items-center justify-center rounded-xl border border-[#DFC5A0]/40 bg-[#2B4037] text-[#DFC5A0] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Add Chocolate Form */}
          <form onSubmit={handleSubmit} className="space-y-3 rounded-xl border border-[#344C42]/15 bg-white p-4">
            <p className="text-xs font-semibold text-[#22332B]">
              Novo chocolate na barra
            </p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label htmlFor="choc-name" className="block text-xs font-medium text-[#4A5B52]">
                  Nome
                </label>
                <input
                  id="choc-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex.: Ferrero Rocher 8 unid."
                  className="mt-1 h-10 w-full rounded-xl border border-[#344C42]/20 bg-[#FAF8F5] px-3 text-xs text-[#22332B] focus:border-[#2E5545] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="choc-price" className="block text-xs font-medium text-[#4A5B52]">
                  Preço (R$)
                </label>
                <input
                  id="choc-price"
                  type="text"
                  inputMode="decimal"
                  value={priceText}
                  onChange={(e) => setPriceText(e.target.value)}
                  placeholder="45,90"
                  className="mt-1 h-10 w-full rounded-xl border border-[#344C42]/20 bg-[#FAF8F5] px-3 text-xs text-[#22332B] focus:border-[#2E5545] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="choc-sub" className="block text-xs font-medium text-[#4A5B52]">
                Descrição curta (opcional)
              </label>
              <input
                id="choc-sub"
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Ex.: Bombons crocantes de avelã"
                className="mt-1 h-10 w-full rounded-xl border border-[#344C42]/20 bg-[#FAF8F5] px-3 text-xs text-[#22332B] focus:border-[#2E5545] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="cursor-pointer inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#344C42]/20 bg-[#FAF8F5] px-3.5 py-2 text-xs font-medium text-[#22332B] hover:border-[#2E5545]">
                <Upload className="h-3.5 w-3.5 text-[#2E5545]" aria-hidden="true" />
                <span>{imagePreview ? 'Foto selecionada' : 'Enviar foto (opcional)'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>

              <button
                type="submit"
                className="cursor-pointer inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#2E5545] px-5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#234336]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Adicionar à barra</span>
              </button>
            </div>

            {error && <p className="text-xs font-medium text-[#9E2430]">{error}</p>}
          </form>

          {/* Existing Chocolates List */}
          <div>
            <p className="text-xs font-semibold text-[#22332B]">
              Chocolates visíveis na barra ({chocolates.length})
            </p>

            <ul className="mt-2.5 space-y-2">
              {chocolates.map((item) => {
                const isDefault = defaultIds.includes(item.id);
                return (
                  <li
                    key={item.id}
                    className="flex items-center gap-3 rounded-xl border border-[#344C42]/14 bg-white p-2.5"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-10 w-10 shrink-0 rounded-lg bg-[#FAF8F5] object-contain p-0.5"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-[#22332B]">
                        {item.name}
                      </p>
                      <p className="tabular-nums text-xs font-semibold text-[#2E5545]">
                        {formatBRL(item.price)}
                      </p>
                    </div>
                    {!isDefault && (
                      <button
                        type="button"
                        onClick={() => onRemoveChocolateOption(item.id)}
                        aria-label={`Remover ${item.name}`}
                        className="cursor-pointer rounded-lg p-1.5 text-[#5A6B62] hover:text-[#9E2430]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
