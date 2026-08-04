import { afterEach, describe, expect, it, vi } from 'vitest'
import { downloadPdf, type PdfReportResponse } from './reports'

describe('report download cleanup', () => {
  afterEach(() => vi.restoreAllMocks())

  it('uses a temporary object URL and revokes it after download', () => {
    const createObjectURL = vi.fn(() => 'blob:synthetic-report')
    const revokeObjectURL = vi.fn()
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: createObjectURL,
    })
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: revokeObjectURL,
    })
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined)
    const response: PdfReportResponse = {
      filename: 'alerts-report-2026-07-19.pdf',
      mimeType: 'application/pdf',
      base64Data: window.btoa('%PDF-1.7 synthetic'),
      byteLength: 18,
      reportType: 'alerts_report',
      generatedAt: '2026-07-19T12:00:00.000Z',
      truncated: false,
      checksum: 'a'.repeat(64),
    }
    downloadPdf(response)
    expect(createObjectURL).toHaveBeenCalledTimes(1)
    expect(click).toHaveBeenCalledTimes(1)
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:synthetic-report')
  })

  it('rejects unsafe filenames before creating a blob URL', () => {
    expect(() =>
      downloadPdf({
        filename: '../unsafe.pdf',
        mimeType: 'application/pdf',
        base64Data: 'JVBERi0=',
        byteLength: 5,
        reportType: 'alerts_report',
        generatedAt: '2026-07-19T12:00:00.000Z',
        truncated: false,
        checksum: 'a'.repeat(64),
      }),
    ).toThrow('REPORT_UNSAFE_DOWNLOAD')
  })
})
