import { jsPDF } from 'jspdf';
import { OPERATOR_LABELS, type TontineSummary } from '../types';
import { formatCiPhone, formatDateFr, formatFcfa } from './format';

export function exportTontinePdf(tontine: TontineSummary): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });

  doc.setFillColor(255, 122, 0);
  doc.rect(0, 0, 210, 24, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('Tontine Pro — Releve de tontine', 14, 15);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(15);
  doc.text(tontine.name, 14, 36);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  const cycleLabel = tontine.cycle === 'weekly' ? 'Hebdomadaire' : 'Mensuel';
  doc.text(
    `Cotisation : ${formatFcfa(tontine.amount)} | Cycle : ${cycleLabel} | Tour actuel : #${tontine.currentTurn}`,
    14,
    43,
  );
  doc.text(
    `Prochaine echeance : ${formatDateFr(tontine.nextPaymentDate)} | Total collecte : ${formatFcfa(tontine.totalCollectedAllTime)}`,
    14,
    49,
  );
  doc.text(
    `Beneficiaire actuel : ${tontine.currentReceiver ? tontine.currentReceiver.name : 'Aucun'} | Prochain : ${tontine.nextReceiver ? tontine.nextReceiver.name : 'Aucun'}`,
    14,
    55,
  );

  let y = 68;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(`Membres (${tontine.members.length}/${tontine.maxMembers})`, 14, y);
  y += 7;

  doc.setFillColor(248, 250, 252);
  doc.rect(14, y - 4, 182, 8, 'F');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text('Tour', 16, y + 1);
  doc.text('Nom complet', 34, y + 1);
  doc.text('Telephone', 100, y + 1);
  doc.text('Statut tour actuel', 148, y + 1);
  y += 9;

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  for (const m of tontine.members) {
    if (y > 270) {
      doc.addPage();
      y = 20;
    }
    doc.text(`#${m.turnOrder}`, 16, y);
    doc.text(m.name.slice(0, 30), 34, y);
    doc.text(formatCiPhone(m.phone), 100, y);
    doc.setTextColor(m.hasPaidCurrentTurn ? 0 : 217, m.hasPaidCurrentTurn ? 166 : 119, m.hasPaidCurrentTurn ? 81 : 6);
    const opLabel = m.lastPaymentOperator ? ` (${OPERATOR_LABELS[m.lastPaymentOperator]})` : '';
    doc.text(m.hasPaidCurrentTurn ? `Paye${opLabel}` : 'En attente', 148, y);
    doc.setTextColor(15, 23, 42);
    y += 7;
  }

  y += 8;
  if (y > 250) {
    doc.addPage();
    y = 20;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Historique recent', 14, y);
  y += 7;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  for (const entry of tontine.history.slice(0, 12)) {
    if (y > 275) {
      doc.addPage();
      y = 20;
    }
    const amtText = entry.amount > 0 ? ` (${formatFcfa(entry.amount)})` : '';
    doc.text(`Tour ${entry.turn} - ${entry.note}${amtText}`, 14, y);
    y += 6;
  }

  const slug = tontine.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  doc.save(`tontine-pro-${slug || 'releve'}.pdf`);
}
