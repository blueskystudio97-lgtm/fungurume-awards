export interface TicketData {
  ticket_code: string;
  qr_secret: string;
  buyer_name: string;
  buyer_phone: string;
  tier: 'STANDARD' | 'VIP' | 'CORPORATE';
  seats_count: number;
  amount_usd: number;
}

export async function downloadGalaTicketPDF(ticket: TicketData) {
  const [{ default: jsPDF }, { default: QRCode }] = await Promise.all([import('jspdf'), import('qrcode')]);
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [210, 99] });

  doc.setFillColor(12, 12, 15);
  doc.rect(0, 0, 210, 99, 'F');

  doc.setDrawColor(212, 175, 55);
  doc.setLineWidth(0.8);
  doc.rect(5, 5, 200, 89);

  doc.setFillColor(22, 22, 28);
  doc.rect(145, 5.4, 59.6, 88.2, 'F');

  doc.setTextColor(212, 175, 55);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('FUNGURUME AWARDS 2026', 14, 20);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text('GRANDE SOIRÉE DE GALA & REMISE DES TROPHÉES • LUALABA, RDC', 14, 26);

  doc.setFillColor(212, 175, 55);
  doc.roundedRect(14, 33, 55, 8, 2, 2, 'F');
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(`PASS ${ticket.tier}`, 18, 38.5);

  doc.setTextColor(180, 180, 180);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text('INVITÉ(E) OFFICIEL(LE) :', 14, 52);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(ticket.buyer_name.toUpperCase(), 14, 58);

  doc.setTextColor(180, 180, 180);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text(`N° BILLET : ${ticket.ticket_code}   |   PLACES : ${ticket.seats_count}   |   TÉL : ${ticket.buyer_phone}`, 14, 68);

  doc.setTextColor(212, 175, 55);
  doc.setFontSize(8);
  doc.text('Tenue de soirée exigée • Ouverture du Tapis Rouge à 18h00', 14, 84);

  const qrDataUrl = await QRCode.toDataURL(ticket.qr_secret, {
    width: 300,
    margin: 1,
    color: { dark: '#000000', light: '#FFFFFF' },
  });

  doc.setFillColor(255, 255, 255);
  doc.roundedRect(154, 18, 42, 42, 2, 2, 'F');
  doc.addImage(qrDataUrl, 'PNG', 156, 20, 38, 38);

  doc.setTextColor(212, 175, 55);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text('CONTRÔLE D’ACCÈS', 175, 68, { align: 'center' });

  doc.setTextColor(180, 180, 180);
  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.text('Présentez ce QR Code', 175, 73, { align: 'center' });
  doc.text('à l’entrée de la salle', 175, 77, { align: 'center' });

  doc.save(`Billet_Gala_${ticket.ticket_code}.pdf`);
}
