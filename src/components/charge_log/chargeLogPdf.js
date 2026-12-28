import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";

const MARGIN = 14;
const LOGO_WIDTH = 40;
const LOGO_HEIGHT = 14;
const LEFT_ALIGNED_FIELDS = [
  "time_begin",
  "time_end",
  "data_power_source",
  "vehicle_name",
  "vehicle_license_plate",
  "vehicle_chargemode",
  "vehicle_prio",
  "vehicle_rfid",
  "chargepoint_name",
  "chargepoint_serial_number",
];

// names of the totals differ from the column names
const TOTALS = {
  time_time_charged: "time_charged",
  data_costs: "costs",
  data_imported_since_mode_switch: "imported_since_mode_switch",
};

export async function createChargeLogPdf({ title, details, columns, rows, totals, formatters, hasFallback }) {
  const logo = await fetch(`${import.meta.env.BASE_URL}img/openWB_logo_light.png`);
  const getText = (field, value) => (formatters[field] ? formatters[field](value) : value || "-");
  const doc = new jsPDF({ orientation: columns.length > 6 ? "landscape" : "portrait" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = { top: MARGIN, right: MARGIN, bottom: 18, left: MARGIN };

  doc.setProperties({ title });
  doc.setFontSize(16);
  doc.text(title, MARGIN, 18);
  doc.addImage(
    new Uint8Array(await logo.arrayBuffer()),
    "PNG",
    pageWidth - MARGIN - LOGO_WIDTH,
    9,
    LOGO_WIDTH,
    LOGO_HEIGHT,
  );
  autoTable(doc, {
    startY: 23,
    margin: { ...margin, right: MARGIN + LOGO_WIDTH + 5 },
    theme: "plain",
    styles: { fontSize: 9, cellPadding: 0.6 },
    columnStyles: { 0: { cellWidth: 28, fontStyle: "bold" } },
    body: details,
  });

  const footer = columns.map(({ field }) => (TOTALS[field] ? getText(field, totals[TOTALS[field]]) : ""));
  footer[0] = `Summe ${footer[0]}`;
  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 5,
    margin,
    styles: {
      fontSize: columns.length > 14 ? 6 : columns.length > 10 ? 7 : 8,
      cellPadding: 1.2,
      overflow: "linebreak",
    },
    headStyles: { fillColor: [52, 58, 64] },
    footStyles: { fillColor: [222, 226, 230], textColor: 20 },
    showFoot: "lastPage",
    rowPageBreak: "avoid",
    head: [columns.map((column) => column.label)],
    body: rows.map((row) => columns.map(({ field }) => getText(field, row[field]))),
    foot: [footer],
    didParseCell: ({ cell, column }) => {
      cell.styles.halign = LEFT_ALIGNED_FIELDS.includes(columns[column.index].field) ? "left" : "right";
    },
  });

  if (hasFallback) {
    autoTable(doc, {
      startY: doc.lastAutoTable.finalY + 4,
      margin,
      theme: "plain",
      styles: { fontSize: 8, cellPadding: 0 },
      body: [
        [
          "Bei einzelnen Ladevorgängen wurden Energieaufteilung und daraus abgeleitete Kosten mit Ersatzwerten berechnet, da Komponentenwerte fehlten oder fehlerhaft waren.",
        ],
      ],
    });
  }

  const pageCount = doc.getNumberOfPages();
  doc.setFontSize(8);
  for (let page = 1; page <= pageCount; page++) {
    doc.setPage(page);
    doc.text(`Erstellt mit openWB am ${new Date().toLocaleDateString()}`, MARGIN, pageHeight - 8);
    doc.text(`Seite ${page} von ${pageCount}`, pageWidth - MARGIN, pageHeight - 8, { align: "right" });
  }
  return doc;
}
