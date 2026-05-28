import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { EmployeePayrollSummary, PayrollReport } from "@/types";

const COMPANY = "New Ideas Demolition & Construction";
const ACCENT  = [37, 99, 235]   as [number, number, number];
const DARK    = [24, 24, 27]    as [number, number, number];
const MUTED   = [113, 113, 122] as [number, number, number];
const LIGHT_BG = [244, 244, 245] as [number, number, number];
const GREEN   = [22, 163, 74]   as [number, number, number];
const ORANGE  = [234, 88, 12]   as [number, number, number];
const BLUE_50 = [239, 246, 255] as [number, number, number];

function fmtMoney(n: number) {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD" });
}
function fmtDate(iso: string) {
  return new Date(iso + "T00:00:00").toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: "numeric",
  });
}
function fmtDay(iso: string) {
  return new Date(iso + "T00:00:00").toLocaleDateString("en-US", {
    weekday: "short", month: "short", day: "numeric",
  });
}

function drawPageHeader(doc: jsPDF, periodStart: string, periodEnd: string) {
  const pw = doc.internal.pageSize.getWidth();
  doc.setFillColor(...ACCENT);
  doc.rect(0, 0, pw, 28, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.setTextColor(255, 255, 255);
  doc.text(COMPANY, 14, 11);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(190, 210, 255);
  doc.text("PAYROLL REPORT", 14, 19);

  const generated = `Generated ${new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;
  doc.text(generated, pw - 14, 12, { align: "right" });
  doc.text(`${fmtDate(periodStart)} — ${fmtDate(periodEnd)}`, pw - 14, 20, { align: "right" });
}

function getLastTableY(doc: jsPDF): number {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (doc as any).lastAutoTable?.finalY ?? 0;
}

function drawEmployeeSection(
  doc: jsPDF,
  emp: EmployeePayrollSummary,
  startY: number,
  payRate: number,
): number {
  const pw = doc.internal.pageSize.getWidth();
  let y = startY;

  // Name banner
  doc.setFillColor(...DARK);
  doc.roundedRect(14, y, pw - 28, 13, 2, 2, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(255, 255, 255);
  doc.text(emp.employee_name, 20, y + 9);
  const role = emp.role.charAt(0).toUpperCase() + emp.role.slice(1);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...MUTED);
  doc.text(role, pw - 20, y + 9, { align: "right" });
  y += 17;

  // 4-stat boxes
  const stats = [
    { label: "TOTAL HOURS",   value: `${emp.total_hours.toFixed(2)} hrs`,   color: DARK },
    { label: "REGULAR HOURS", value: `${emp.regular_hours.toFixed(2)} hrs`, color: DARK },
    { label: "OT HOURS",      value: emp.overtime_hours > 0 ? `${emp.overtime_hours.toFixed(2)} hrs` : "—", color: emp.overtime_hours > 0 ? ORANGE : MUTED },
    { label: "GROSS PAY",     value: fmtMoney(emp.gross_pay),               color: GREEN },
  ];
  const boxW = (pw - 28) / stats.length;
  stats.forEach((s, i) => {
    const bx = 14 + i * boxW;
    doc.setFillColor(...LIGHT_BG);
    doc.roundedRect(bx, y, boxW - 2, 17, 1.5, 1.5, "F");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(...MUTED);
    doc.text(s.label, bx + (boxW - 2) / 2, y + 6, { align: "center" });
    doc.setFont("helvetica", "bold");
    doc.setFontSize(s.label === "GROSS PAY" ? 10 : 9.5);
    doc.setTextColor(...s.color);
    doc.text(s.value, bx + (boxW - 2) / 2, y + 13, { align: "center" });
  });
  y += 20;

  // Pay calc note
  const otRate = (payRate * 1.5).toFixed(2);
  let calcLine = `Regular: ${emp.regular_hours.toFixed(2)}h × $${payRate}/hr = ${fmtMoney(emp.regular_pay)}`;
  if (emp.overtime_hours > 0) {
    calcLine += `     Overtime: ${emp.overtime_hours.toFixed(2)}h × $${otRate}/hr = ${fmtMoney(emp.overtime_pay)}`;
  }
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...MUTED);
  doc.text(calcLine, 14, y);
  y += 6;

  // Daily breakdown table
  autoTable(doc, {
    startY: y,
    head: [["Date", "Hours Worked"]],
    body: emp.days.map((d) => [fmtDay(d.date), `${d.hours.toFixed(2)} hrs`]),
    margin: { left: 14, right: 14 },
    tableWidth: pw - 28,
    styles: { fontSize: 8.5, cellPadding: 3 },
    headStyles: { fillColor: ACCENT, textColor: [255, 255, 255], fontStyle: "bold", fontSize: 8 },
    alternateRowStyles: { fillColor: [250, 250, 250] },
    columnStyles: { 1: { halign: "right", fontStyle: "bold" } },
  });

  return getLastTableY(doc) + 10;
}

export function exportEmployeePdf(emp: EmployeePayrollSummary, report: PayrollReport) {
  const doc = new jsPDF({ unit: "mm", format: "letter", orientation: "portrait" });
  drawPageHeader(doc, report.period_start, report.period_end);
  drawEmployeeSection(doc, emp, 34, report.pay_rate);

  const safeName = emp.employee_name.replace(/\s+/g, "_");
  doc.save(`payroll_${safeName}_${report.period_start}_to_${report.period_end}.pdf`);
}

export function exportFullReportPdf(report: PayrollReport) {
  const doc = new jsPDF({ unit: "mm", format: "letter", orientation: "portrait" });
  const pw  = doc.internal.pageSize.getWidth();
  const ph  = doc.internal.pageSize.getHeight();

  drawPageHeader(doc, report.period_start, report.period_end);
  let y = 34;

  // Summary banner
  const totalOT = report.employees.reduce((s, e) => s + e.overtime_hours, 0);
  const summaryStats = [
    { label: "EMPLOYEES",     value: String(report.employees.length), color: DARK },
    { label: "TOTAL HOURS",   value: `${report.total_hours.toFixed(2)} hrs`, color: DARK },
    { label: "TOTAL OT HRS",  value: `${totalOT.toFixed(2)} hrs`, color: totalOT > 0 ? ORANGE : MUTED },
    { label: "TOTAL PAYROLL", value: fmtMoney(report.total_payroll), color: GREEN },
  ];
  const sw = (pw - 28) / summaryStats.length;
  doc.setFillColor(...BLUE_50);
  doc.roundedRect(14, y, pw - 28, 17, 2, 2, "F");
  summaryStats.forEach((s, i) => {
    const cx = 14 + i * sw + sw / 2;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(...MUTED);
    doc.text(s.label, cx, y + 6, { align: "center" });
    doc.setFont("helvetica", "bold");
    doc.setFontSize(s.label === "TOTAL PAYROLL" ? 10 : 9.5);
    doc.setTextColor(...s.color);
    doc.text(s.value, cx, y + 14, { align: "center" });
  });
  y += 22;

  report.employees.forEach((emp, idx) => {
    if (y > ph - 60 && idx > 0) {
      doc.addPage();
      drawPageHeader(doc, report.period_start, report.period_end);
      y = 34;
    }
    y = drawEmployeeSection(doc, emp, y, report.pay_rate);
    if (idx < report.employees.length - 1) y += 2;
  });

  doc.save(`payroll_report_${report.period_start}_to_${report.period_end}.pdf`);
}
