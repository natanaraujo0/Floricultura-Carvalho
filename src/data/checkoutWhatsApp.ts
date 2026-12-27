import type { CartItem, DeliveryMethod } from '../types';
import { formatCents, lineCents, totalCents, wellFormed } from './catalogCart';
import { staticProductPhoto } from './staticProductPhoto';

export function checkoutWhatsAppMessage(items: CartItem[], customerName: string,
  deliveryMethod: DeliveryMethod, store: {name: string; address: string}) {
  const subtotal = totalCents(items);
  const lines: string[] = [
    `Olá, *${store.name}*! Gostaria de fazer um pedido:`,
    '',
  ];

  const name = customerName.replace(/[\s\u0000-\u001f\u007f]+/g, ' ').trim();
  if (name) {
    lines.push(`*Cliente:* ${name}`);
    lines.push('');
  }

  items.forEach((item, index) => {
    lines.push(`${index + 1}. *${item.productName}* (x${item.quantity})`);
    if (item.selectedColor) {
      lines.push(`   • Cor das rosas: ${item.selectedColor}`);
    }
    if (item.selectedStems) {
      lines.push(`   • Quantidade de rosas: ${item.selectedStems}`);
    }
    if (item.addons.length > 0) {
      lines.push(
        `   • Adicionais: ${item.addons.map((a) => a.name).join(', ')}`
      );
    }
    if (item.cardMessage?.trim()) {
      const card = item.cardMessage.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
        .replace(/\r\n?|\u2028|\u2029/g, '\n')
        .replace(/\n/g, '\n> ');
      lines.push(`   • Cartão: "${card}"`);
    }
    lines.push(`   • Preço unitário: ${formatCents(item.unitPriceCents)}`);
    lines.push(`   • Total do item: ${formatCents(lineCents(item))}`);
    const photo = staticProductPhoto(item.originalImage) ?? staticProductPhoto(item.image);
    if (photo) lines.push('   • Foto: ' + photo);
    for (const addon of item.addons) {
      const addonPhoto = staticProductPhoto(addon.originalImage);
      if (addonPhoto) lines.push(`   • Foto (${addon.name}): ${addonPhoto}`);
    }
    lines.push('');
  });

  lines.push(
    `*Recebimento:* ${
      deliveryMethod === 'pickup'
        ? `Retirar na loja (${store.address})`
        : 'Uber Flash solicitado e pago pelo cliente após confirmação da loja'
    }`
  );
  lines.push(`*Subtotal do pedido:* ${formatCents(subtotal)}`);
  lines.push('');
  lines.push('Aguardo confirmação de disponibilidade e pagamento!');

  return wellFormed(lines.join('\n'));
}

export function checkoutWhatsAppUrl(number: string, message: string) {
  const encoded = encodeURIComponent(message).replace(/[!'()*]/g, character =>
    '%' + character.charCodeAt(0).toString(16).toUpperCase());
  return `https://wa.me/${number}?text=${encoded}`;
}
