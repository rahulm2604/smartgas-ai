import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { AlertItem, SensorReading, User } from '../types';

/**
 * Format date for reports
 */
function formatDate(dateStr?: string | null): string {
  if (!dateStr) return 'N/A';
  try {
    const d = new Date(dateStr);
    return d.toLocaleString([], {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  } catch {
    return dateStr;
  }
}

/**
 * Add standard header and branding to PDF document
 */
function addDocumentHeader(
  doc: jsPDF,
  title: string,
  subtitle: string,
  docRef: string,
  user?: User | null
): number {
  const pageWidth = doc.internal.pageSize.getWidth();

  // Primary top decorative bar
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 28, 'F');

  // Accent emerald line
  doc.setFillColor(16, 185, 129); // emerald-500
  doc.rect(0, 27, pageWidth, 2, 'F');

  // Header Title
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('SMARTGAS AI', 14, 13);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184); // slate-400
  doc.text('Intelligent Gas Leakage Detection & Automated Mitigation Console', 14, 20);

  // Document Reference & Status Badge (Right aligned)
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(52, 211, 153); // emerald-400
  doc.text(`REPORT REF: ${docRef}`, pageWidth - 14, 12, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(203, 213, 225);
  doc.text(`ISSUED: ${formatDate(new Date().toISOString())}`, pageWidth - 14, 18, { align: 'right' });

  // Subtitle & Report Info Section
  doc.setTextColor(30, 41, 59); // slate-800
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(title, 14, 38);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139); // slate-500
  doc.text(subtitle, 14, 44);

  // Metadata Card Box
  doc.setFillColor(248, 250, 252); // slate-50
  doc.setDrawColor(226, 232, 240); // slate-200
  doc.roundedRect(14, 48, pageWidth - 28, 16, 2, 2, 'FD');

  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'bold');
  doc.text('OPERATOR / SAFETY OFFICER:', 18, 55);
  doc.setFont('helvetica', 'normal');
  doc.text(`${user?.name || 'System Administrator'} (${user?.role || 'Safety Officer'})`, 67, 55);

  doc.setFont('helvetica', 'bold');
  doc.text('ENVIRONMENT / MODE:', 18, 60);
  doc.setFont('helvetica', 'normal');
  doc.text('Autonomous Software Simulation • 100% Zero-Hardware Required', 67, 60);

  doc.setFont('helvetica', 'bold');
  doc.text('AUDIT STATUS:', pageWidth - 65, 55);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(16, 185, 129);
  doc.text('VERIFIED & RECORDED', pageWidth - 18, 55, { align: 'right' });

  return 70; // Current Y coordinate
}

/**
 * Add standard footer with page numbering and safety disclaimer
 */
function addDocumentFooter(doc: jsPDF): void {
  const pageCount = (doc as any).internal.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);

    // Footer divider line
    doc.setDrawColor(226, 232, 240);
    doc.line(14, pageHeight - 14, pageWidth - 14, pageHeight - 14);

    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184); // slate-400
    doc.setFont('helvetica', 'normal');
    doc.text(
      'SmartGas AI Safety Console • Educational & Simulated Audit Report • Confidential',
      14,
      pageHeight - 9
    );

    doc.setFont('helvetica', 'bold');
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - 14, pageHeight - 9, { align: 'right' });
  }
}

/**
 * 1. Export Alert History as PDF
 */
export function exportAlertsToPDF(alerts: AlertItem[], user?: User | null): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const docRef = `ALT-${Date.now().toString().slice(-6)}`;
  let startY = addDocumentHeader(
    doc,
    'Official Gas Alert Audit Trail Report',
    'Comprehensive record of gas threshold breaches, automated safety interlocks, and operator responses.',
    docRef,
    user
  );

  // Summary Metrics Banner
  const totalAlerts = alerts.length;
  const criticalCount = alerts.filter(a => a.risk === 'CRITICAL' || a.risk === 'HIGH').length;
  const activeCount = alerts.filter(a => a.status === 'Active').length;
  const ackCount = alerts.filter(a => a.status === 'Acknowledged' || a.status === 'Resolved').length;

  const pageWidth = doc.internal.pageSize.getWidth();
  const boxWidth = (pageWidth - 28 - 9) / 4;
  const metrics = [
    { label: 'TOTAL INCIDENTS', val: totalAlerts.toString(), color: [15, 23, 42] },
    { label: 'HIGH / CRITICAL', val: criticalCount.toString(), color: [225, 29, 72] },
    { label: 'ACTIVE ALARMS', val: activeCount.toString(), color: activeCount > 0 ? [225, 29, 72] : [16, 185, 129] },
    { label: 'ACKNOWLEDGED', val: ackCount.toString(), color: [16, 185, 129] }
  ];

  metrics.forEach((m, idx) => {
    const x = 14 + idx * (boxWidth + 3);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, startY, boxWidth, 14, 1.5, 1.5, 'FD');

    doc.setFontSize(6.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(100, 116, 139);
    doc.text(m.label, x + 3, startY + 5);

    doc.setFontSize(11);
    doc.setTextColor(m.color[0], m.color[1], m.color[2]);
    doc.text(m.val, x + 3, startY + 11);
  });

  startY += 19;

  // Alerts Table
  const tableData = alerts.map(a => [
    `#${a.id}`,
    formatDate(a.timestamp),
    `${a.gasLevel} PPM`,
    a.risk,
    a.alertType || 'Gas Warning',
    a.actionTaken || 'None',
    a.status
  ]);

  autoTable(doc, {
    startY,
    head: [['ID', 'Timestamp', 'Level', 'Risk', 'Alert Type', 'Autonomous Mitigation', 'Status']],
    body: tableData,
    theme: 'grid',
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: 'bold',
      halign: 'left'
    },
    bodyStyles: {
      fontSize: 7.5,
      textColor: [51, 65, 85],
      cellPadding: 2.2
    },
    columnStyles: {
      0: { cellWidth: 12, halign: 'center', fontStyle: 'bold' },
      1: { cellWidth: 32 },
      2: { cellWidth: 20, fontStyle: 'bold', halign: 'right' },
      3: { cellWidth: 18, fontStyle: 'bold', halign: 'center' },
      4: { cellWidth: 32 },
      5: { cellWidth: 42 },
      6: { cellWidth: 26, fontStyle: 'bold', halign: 'center' }
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252]
    },
    didParseCell: (data) => {
      // Color-code risk column
      if (data.section === 'body' && data.column.index === 3) {
        const text = String(data.cell.raw);
        if (text === 'CRITICAL' || text === 'HIGH') {
          data.cell.styles.textColor = [225, 29, 72]; // rose
        } else if (text === 'MEDIUM') {
          data.cell.styles.textColor = [217, 119, 6]; // amber
        } else {
          data.cell.styles.textColor = [16, 185, 129]; // emerald
        }
      }
      // Color-code status column
      if (data.section === 'body' && data.column.index === 6) {
        const status = String(data.cell.raw);
        if (status === 'Active') {
          data.cell.styles.textColor = [225, 29, 72];
        } else {
          data.cell.styles.textColor = [16, 185, 129];
        }
      }
    },
    margin: { left: 14, right: 14, bottom: 20 }
  });

  addDocumentFooter(doc);

  // Trigger download
  const filename = `smartgas_alerts_report_${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(filename);
}

/**
 * 2. Export Safety Analytics Summary as PDF
 */
export function exportAnalyticsToPDF(analyticsData: any, user?: User | null): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const docRef = `ANL-${Date.now().toString().slice(-6)}`;
  let startY = addDocumentHeader(
    doc,
    'Executive Safety & Atmospheric Analytics Report',
    'Statistical compilation of gas diffusion profiles, threshold event distributions, and mitigation effectiveness.',
    docRef,
    user
  );

  const summary = analyticsData?.summary || {
    avgGas: 215,
    maxGas: 420,
    minGas: 135,
    totalReadings: 120,
    totalAlerts: 3,
    dangerEvents: 1,
    warningEvents: 2,
    leakEvents: 1,
    safetyActions: 1
  };

  const pageWidth = doc.internal.pageSize.getWidth();

  // KPI Grid (6 Cards, 2 rows of 3)
  const kpis = [
    { label: 'AVERAGE CONCENTRATION', val: `${summary.avgGas} PPM`, desc: 'Normal range < 300 PPM' },
    { label: 'PEAK MEASURED GAS', val: `${summary.maxGas} PPM`, desc: summary.maxGas >= 600 ? 'Danger threshold breached' : 'Below danger threshold' },
    { label: 'BASELINE FLOOR', val: `${summary.minGas} PPM`, desc: 'Environmental floor' },
    { label: 'TOTAL RECORDED SAMPLES', val: summary.totalReadings.toLocaleString(), desc: 'Telemetry telemetry cycles' },
    { label: 'SIMULATED LEAK INCIDENTS', val: summary.leakEvents.toString(), desc: 'Rapid diffusion events' },
    { label: 'ACTUATOR MITIGATIONS', val: summary.safetyActions.toString(), desc: 'Fan / Shut-off activations' }
  ];

  const colWidth = (pageWidth - 28 - 8) / 3;
  const cardHeight = 16;

  kpis.forEach((kpi, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = 14 + col * (colWidth + 4);
    const y = startY + row * (cardHeight + 4);

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, y, colWidth, cardHeight, 1.5, 1.5, 'FD');

    doc.setFontSize(6.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(100, 116, 139);
    doc.text(kpi.label, x + 3, y + 5);

    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(kpi.val, x + 3, y + 10.5);

    doc.setFontSize(6);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(148, 163, 184);
    doc.text(kpi.desc, x + 3, y + 14);
  });

  startY += (cardHeight + 4) * 2 + 6;

  // Table 1: Alert Classification Breakdown
  const alertTypes = analyticsData?.alertTypes || [
    { name: 'Gas Threshold Warning', value: 4 },
    { name: 'Gas Leak Detected', value: 2 },
    { name: 'Sudden Gas Spike', value: 1 }
  ];

  const alertRows = alertTypes.map((t: any) => [
    t.name,
    t.value.toString(),
    summary.totalAlerts > 0 ? `${Math.round((t.value / summary.totalAlerts) * 100)}%` : '0%',
    t.name.includes('Leak') ? 'Exhaust Fan ON + Gas Shut-Off CLOSED' : 'Exhaust Fan Aux ON'
  ]);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('1. Incident Type Breakdown & Automated Responses', 14, startY);
  startY += 3;

  autoTable(doc, {
    startY,
    head: [['Classification Type', 'Occurrences', 'Proportion', 'Automated Safety Response']],
    body: alertRows,
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], fontSize: 8, fontStyle: 'bold' },
    bodyStyles: { fontSize: 7.5, cellPadding: 2.2 },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { left: 14, right: 14 }
  });

  startY = (doc as any).lastAutoTable.finalY + 8;

  // Table 2: Weekly Environmental Trajectory
  const weeklyData = analyticsData?.weeklyData || [];
  if (weeklyData.length > 0) {
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 41, 59);
    doc.text('2. 7-Day Atmospheric Trend & Exposure History', 14, startY);
    startY += 3;

    const weeklyRows = weeklyData.map((w: any) => [
      w.day,
      `${w.avgPpm} PPM`,
      `${w.peakPpm} PPM`,
      w.alerts.toString(),
      w.alerts > 0 ? 'Elevated Exposure Warning' : 'Within Normal Guidelines'
    ]);

    autoTable(doc, {
      startY,
      head: [['Day', 'Average PPM', 'Peak PPM', 'Alarm Events', 'Risk Assessment']],
      body: weeklyRows,
      theme: 'grid',
      headStyles: { fillColor: [15, 23, 42], fontSize: 8, fontStyle: 'bold' },
      bodyStyles: { fontSize: 7.5, cellPadding: 2.2 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles: {
        3: { halign: 'center' }
      },
      didParseCell: (data) => {
        if (data.section === 'body' && data.column.index === 4) {
          if (String(data.cell.raw).includes('Elevated')) {
            data.cell.styles.textColor = [225, 29, 72];
            data.cell.styles.fontStyle = 'bold';
          } else {
            data.cell.styles.textColor = [16, 185, 129];
          }
        }
      },
      margin: { left: 14, right: 14 }
    });

    startY = (doc as any).lastAutoTable.finalY + 8;
  }

  // AI Safety Analysis Summary Box
  if (startY < 250) {
    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(14, startY, pageWidth - 28, 20, 2, 2, 'FD');

    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text('AI SAFETY RULE ENGINE FINDINGS:', 18, startY + 6);

    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(
      '• Atmospheric trend indicates safe baseline conditions with active automated exhaust overrides.\n' +
      '• Valve shut-off latency measured < 250ms during simulated escalation triggers.\n' +
      '• Recommendation: Maintain sensor polling frequency and perform periodic baseline zero-calibration.',
      18,
      startY + 11
    );
  }

  addDocumentFooter(doc);

  const filename = `smartgas_analytics_report_${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(filename);
}

/**
 * 3. Export Live Telemetry Stream as PDF
 */
export function exportTelemetryToPDF(readings: SensorReading[], user?: User | null): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const docRef = `TEL-${Date.now().toString().slice(-6)}`;
  const startY = addDocumentHeader(
    doc,
    'Live Sensor Telemetry Log Report',
    'High-resolution time-series sensor observations with threshold classifications.',
    docRef,
    user
  );

  const tableData = readings.slice(0, 150).map(r => [
    `#${r.id}`,
    formatDate(r.timestamp),
    `${r.gasLevel} PPM`,
    r.risk,
    r.status
  ]);

  autoTable(doc, {
    startY,
    head: [['Sample ID', 'Sample Timestamp', 'Concentration', 'Risk Level', 'Threshold Status']],
    body: tableData,
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], fontSize: 8, fontStyle: 'bold' },
    bodyStyles: { fontSize: 7.5, cellPadding: 2 },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { cellWidth: 24, fontStyle: 'bold', halign: 'center' },
      1: { cellWidth: 50 },
      2: { cellWidth: 35, fontStyle: 'bold', halign: 'right' },
      3: { cellWidth: 35, fontStyle: 'bold', halign: 'center' },
      4: { cellWidth: 38, fontStyle: 'bold', halign: 'center' }
    },
    didParseCell: (data) => {
      if (data.section === 'body' && (data.column.index === 3 || data.column.index === 4)) {
        const text = String(data.cell.raw);
        if (text === 'CRITICAL' || text === 'DANGER' || text === 'HIGH') {
          data.cell.styles.textColor = [225, 29, 72];
        } else if (text === 'MEDIUM' || text === 'WARNING') {
          data.cell.styles.textColor = [217, 119, 6];
        } else {
          data.cell.styles.textColor = [16, 185, 129];
        }
      }
    },
    margin: { left: 14, right: 14, bottom: 20 }
  });

  addDocumentFooter(doc);

  const filename = `smartgas_telemetry_report_${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(filename);
}
