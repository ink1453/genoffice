/** Render a macOS Copy as Picture selection using the print layout. */
import { formatAddress } from '@genoffice/xlsx-gateway/domain/cell-address'

import { layoutSheetPrint, printTableCss, type PrintWorksheet } from './print-html'
import type { EffectivePageSetup } from './print-settings'
import type { UniverRuntime } from './univer-state'

/// The same order of magnitude as the EMF copy: past this, the fitted table
/// would be too small to read and the hidden render too large to be useful.
const COPY_PNG_MAX_CELLS = 20_000

function clipboardPageSetup(): EffectivePageSetup {
  return {
    orientation: 'portrait',
    paperSize: 9,
    scale: 100,
    fitToWidth: 1,
    fitToHeight: 1,
    fitToPage: true,
    margins: { left: 0.25, right: 0.25, top: 0.25, bottom: 0.25, header: 0, footer: 0 },
    printGridlines: true,
    printHeadings: false,
    printAreas: [],
    printTitles: null,
    printTitleColumns: null,
    header: null,
    footer: null,
    firstPage: null,
    evenPages: null,
    headerFooterScaleWithDoc: true,
    headerFooterPictures: [],
  }
}

/// One unpaginated table for the active selection, or null when there is
/// nothing to render (no selection, too many cells, or a layout that still
/// spans more than one page).
export function buildCopyPngHtml(runtime: UniverRuntime): string | null {
  const workbook = runtime.univerAPI.getActiveWorkbook()
  const worksheet = workbook?.getActiveSheet()
  const range = workbook?.getActiveRange()
  if (!workbook || !worksheet || !range) return null
  const rows = range.getHeight()
  const columns = range.getWidth()
  if (rows <= 0 || columns <= 0 || rows * columns > COPY_PNG_MAX_CELLS) return null
  const selection = `${formatAddress(range.getRow(), range.getColumn())}:${formatAddress(
    range.getRow() + rows - 1,
    range.getColumn() + columns - 1,
  )}`
  const document = layoutSheetPrint(
    worksheet as unknown as PrintWorksheet,
    clipboardPageSetup(),
    'Sheet',
    worksheet.getSheetName(),
    new Map(),
    { visuals: [], css: '' },
    { breaks: null, selection, now: new Date() },
  )
  const page = document.pages[0]
  if (!page || document.pages.length !== 1) return null
  return (
    '<!doctype html><html><head><meta charset="utf-8"><style>' +
    `${printTableCss()}${document.css}</style></head><body>` +
    `<div style="display:inline-block;zoom:${document.scale};transform-origin:top left">` +
    `${page.body}</div></body></html>`
  )
}

export function emitCopyPng(runtime: UniverRuntime): void {
  if (!/Mac/.test(navigator.platform)) return
  const html = buildCopyPngHtml(runtime)
  if (!html) return
  void window.desktopApi
    .appendCopyPng({ html, imageOnly: true })
    .catch(() => undefined)
}
