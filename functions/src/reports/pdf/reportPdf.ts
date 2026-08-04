import PDFDocument from 'pdfkit'
import type {
  ReportColumn,
  ReportPreview,
  ReportSection,
  ReportType,
} from '../reportTypes.js'

const colors = {
  navy: '#17324d',
  teal: '#0f766e',
  red: '#a61b1b',
  muted: '#52606d',
  line: '#cbd5e1',
  panel: '#eef6f6',
  white: '#ffffff',
}

const page = {
  left: 36,
  right: 36,
  top: 104,
  bottom: 64,
}

function printableWidth(doc: PDFKit.PDFDocument) {
  return doc.page.width - page.left - page.right
}

function contentBottom(doc: PDFKit.PDFDocument) {
  return doc.page.height - page.bottom
}

function newContentPage(doc: PDFKit.PDFDocument) {
  doc.addPage()
  doc.y = page.top
}

function ensureSpace(doc: PDFKit.PDFDocument, required: number) {
  if (doc.y + required > contentBottom(doc)) newContentPage(doc)
}

function addSummary(doc: PDFKit.PDFDocument, preview: ReportPreview) {
  ensureSpace(doc, 52)
  doc
    .font('Helvetica-Bold')
    .fontSize(13)
    .fillColor(colors.navy)
    .text('Summary', page.left, doc.y)
  doc.moveDown(0.35)
  const width = printableWidth(doc)
  const columnWidth = (width - 12) / 2
  for (let index = 0; index < preview.summary.length; index += 2) {
    const left = preview.summary[index]
    const right = preview.summary[index + 1]
    ensureSpace(doc, 34)
    const y = doc.y
    for (const [offset, item] of [left, right].entries()) {
      if (!item) continue
      const x = page.left + offset * (columnWidth + 12)
      doc
        .roundedRect(x, y, columnWidth, 29, 3)
        .fillAndStroke(colors.panel, colors.line)
      doc
        .font('Helvetica-Bold')
        .fontSize(7)
        .fillColor(colors.muted)
        .text(item.label.toUpperCase(), x + 7, y + 5, {
          width: columnWidth - 14,
          height: 9,
          ellipsis: true,
        })
      doc
        .font('Helvetica')
        .fontSize(8)
        .fillColor(colors.navy)
        .text(String(item.value), x + 7, y + 15, {
          width: columnWidth - 14,
          height: 10,
          ellipsis: true,
        })
    }
    doc.y = y + 35
  }
}

function columnWidths(doc: PDFKit.PDFDocument, columns: ReportColumn[]) {
  const available = printableWidth(doc)
  const requested = columns.reduce(
    (sum, column) => sum + (column.width ?? 1),
    0,
  )
  return columns.map((column) => available * ((column.width ?? 1) / requested))
}

function tableHeader(
  doc: PDFKit.PDFDocument,
  columns: ReportColumn[],
  widths: number[],
) {
  const y = doc.y
  doc.rect(page.left, y, printableWidth(doc), 20).fill(colors.navy)
  let x = page.left
  columns.forEach((column, index) => {
    const width = widths[index] ?? 0
    doc
      .font('Helvetica-Bold')
      .fontSize(6)
      .fillColor(colors.white)
      .text(column.label, x + 3, y + 6, {
        width: Math.max(1, width - 6),
        height: 9,
        ellipsis: true,
      })
    x += width
  })
  doc.y = y + 20
}

function cellText(value: unknown) {
  if (value === null || value === undefined || value === '') return '-'
  return typeof value === 'string' || typeof value === 'number'
    ? String(value)
    : '-'
}

function tableRowHeight(
  doc: PDFKit.PDFDocument,
  section: ReportSection,
  row: Record<string, unknown>,
  widths: number[],
) {
  return Math.max(
    18,
    ...section.columns.map((column, index) =>
      Math.min(
        46,
        doc.heightOfString(cellText(row[column.key]), {
          width: Math.max(1, (widths[index] ?? 0) - 6),
          align: 'left',
        }) + 7,
      ),
    ),
  )
}

function addTable(doc: PDFKit.PDFDocument, section: ReportSection) {
  ensureSpace(doc, 48)
  doc
    .font('Helvetica-Bold')
    .fontSize(12)
    .fillColor(colors.navy)
    .text(section.title, page.left, doc.y)
  doc.moveDown(0.35)
  if (section.rows.length === 0) {
    doc
      .font('Helvetica-Oblique')
      .fontSize(8)
      .fillColor(colors.muted)
      .text(section.emptyMessage, page.left, doc.y, {
        width: printableWidth(doc),
      })
    doc.moveDown(0.8)
    return
  }
  const widths = columnWidths(doc, section.columns)
  tableHeader(doc, section.columns, widths)
  section.rows.forEach((row, rowIndex) => {
    doc.font('Helvetica').fontSize(section.columns.length > 8 ? 5 : 6.5)
    const height = tableRowHeight(doc, section, row, widths)
    if (doc.y + height > contentBottom(doc)) {
      newContentPage(doc)
      doc
        .font('Helvetica-Bold')
        .fontSize(9)
        .fillColor(colors.navy)
        .text(`${section.title} (continued)`, page.left, doc.y)
      doc.moveDown(0.25)
      tableHeader(doc, section.columns, widths)
    }
    const y = doc.y
    if (rowIndex % 2 === 1) {
      doc.rect(page.left, y, printableWidth(doc), height).fill('#f8fafc')
    }
    doc
      .rect(page.left, y, printableWidth(doc), height)
      .strokeColor(colors.line)
      .stroke()
    let x = page.left
    section.columns.forEach((column, index) => {
      const width = widths[index] ?? 0
      doc
        .font('Helvetica')
        .fillColor(colors.navy)
        .text(cellText(row[column.key]), x + 3, y + 4, {
          width: Math.max(1, width - 6),
          height: Math.max(1, height - 7),
          ellipsis: true,
        })
      x += width
    })
    doc.y = y + height
  })
  doc.moveDown(0.8)
}

function addMetadata(doc: PDFKit.PDFDocument, preview: ReportPreview) {
  const filterText = Object.entries(preview.appliedFilters)
    .map(([key, value]) => `${key}: ${value}`)
    .join(' | ')
  doc
    .font('Helvetica-Bold')
    .fontSize(8)
    .fillColor(colors.navy)
    .text(`Report type: ${preview.reportType}`, page.left, page.top)
  doc
    .font('Helvetica')
    .fillColor(colors.muted)
    .text(`Generated by role: ${preview.generatedByRole}`, page.left, doc.y + 2)
    .text(`Applied filters: ${filterText}`, page.left, doc.y + 2, {
      width: printableWidth(doc),
    })
  if (preview.truncation.truncated) {
    doc
      .font('Helvetica-Bold')
      .fillColor(colors.red)
      .text(
        `TRUNCATED: bounded limits applied (${Object.entries(
          preview.truncation.appliedLimits,
        )
          .map(([key, value]) => `${key}=${value}`)
          .join(', ')}).`,
        page.left,
        doc.y + 3,
      )
  }
  doc.moveDown(0.7)
}

function addPageOverlay(
  doc: PDFKit.PDFDocument,
  preview: ReportPreview,
  pageNumber: number,
  totalPages: number,
) {
  const width = printableWidth(doc)
  doc.save()
  doc
    .font('Helvetica-Bold')
    .fontSize(12)
    .fillColor(colors.navy)
    .text('Smart Hospital Monitoring System', page.left, 27, {
      width: width * 0.6,
    })
  doc
    .font('Helvetica-Bold')
    .fontSize(9)
    .fillColor(colors.red)
    .text('SYNTHETIC DATA', page.left + width * 0.62, 27, {
      width: width * 0.38,
      align: 'right',
    })
  doc
    .font('Helvetica')
    .fontSize(8)
    .fillColor(colors.muted)
    .text(preview.title, page.left, 45, { width: width * 0.65 })
    .text(`Generated ${preview.generatedAt}`, page.left + width * 0.55, 45, {
      width: width * 0.45,
      align: 'right',
    })
  doc
    .moveTo(page.left, 66)
    .lineTo(page.left + width, 66)
    .strokeColor(colors.teal)
    .lineWidth(1)
    .stroke()
  doc
    .opacity(0.06)
    .font('Helvetica-Bold')
    .fontSize(28)
    .fillColor(colors.red)
    .rotate(-18, { origin: [doc.page.width / 2, doc.page.height / 2] })
    .text(
      'SYNTHETIC DATA - NOT FOR CLINICAL USE',
      page.left + 80,
      doc.page.height / 2,
      { width: width - 160, align: 'center' },
    )
  doc.restore()
  doc.save()
  doc
    .moveTo(page.left, doc.page.height - 49)
    .lineTo(page.left + width, doc.page.height - 49)
    .strokeColor(colors.line)
    .lineWidth(0.5)
    .stroke()
  doc
    .font('Helvetica')
    .fontSize(5.25)
    .fillColor(colors.muted)
    .text(
      'Smart Hospital Monitoring System | Synthetic only | University project demonstration | Not medical advice | Not for real clinical decision-making',
      page.left,
      doc.page.height - 37,
      { width: width - 80, height: 7, lineBreak: false, ellipsis: true },
    )
    .text(
      `Page ${pageNumber} of ${totalPages}`,
      page.left + width - 78,
      doc.page.height - 37,
      {
        width: 78,
        height: 7,
        align: 'right',
        lineBreak: false,
      },
    )
  doc.restore()
}

export function sanitizeFilenameSegment(value: string) {
  const safe = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
  return safe || 'synthetic'
}

export function reportFilename(
  reportType: ReportType,
  generatedAt: string,
  patientNumber?: string,
) {
  const date = generatedAt.slice(0, 10)
  const patient = patientNumber
    ? `-${sanitizeFilenameSegment(patientNumber)}`
    : ''
  const prefix: Record<ReportType, string> = {
    patient_monitoring_summary: 'patient-monitoring',
    vital_signs_history: 'vital-signs',
    alerts_report: 'alerts-report',
    operational_monitoring_summary: 'operational-summary',
  }
  return `${prefix[reportType]}${patient}-${date}.pdf`.slice(0, 100)
}

export async function createReportPdf(preview: ReportPreview) {
  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'LETTER',
      layout: 'landscape',
      margins: { top: 36, bottom: 36, left: 36, right: 36 },
      bufferPages: true,
      compress: false,
      info: {
        Title: preview.title,
        Author: 'Smart Hospital Monitoring System',
        Subject:
          'SYNTHETIC DATA - NOT FOR CLINICAL USE. University project demonstration.',
        Keywords:
          'Synthetic data only. Not medical advice. Not for real clinical decision-making.',
      },
    })
    const chunks: Buffer[] = []
    doc.on('data', (chunk: Buffer) => chunks.push(chunk))
    doc.on('error', reject)
    doc.on('end', () => resolve(Buffer.concat(chunks)))

    doc.y = page.top
    addMetadata(doc, preview)
    addSummary(doc, preview)
    for (const section of preview.sections) addTable(doc, section)
    ensureSpace(doc, 54)
    doc
      .font('Helvetica-Bold')
      .fontSize(9)
      .fillColor(colors.red)
      .text('Required disclaimer', page.left, doc.y)
    doc
      .font('Helvetica')
      .fontSize(8)
      .fillColor(colors.muted)
      .text(preview.disclaimers.join(' '), page.left, doc.y + 3, {
        width: printableWidth(doc),
      })

    const range = doc.bufferedPageRange()
    for (
      let index = range.start;
      index < range.start + range.count;
      index += 1
    ) {
      doc.switchToPage(index)
      addPageOverlay(doc, preview, index + 1, range.count)
    }
    doc.end()
  })
}
