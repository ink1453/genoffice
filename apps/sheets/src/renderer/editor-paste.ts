import {
  DOCS_FORMULA_BAR_EDITOR_UNIT_ID_KEY,
  DOCS_NORMAL_EDITOR_UNIT_ID_KEY,
  IUniverInstanceService,
} from '@univerjs/core'
import { DocSelectionManagerService } from '@univerjs/docs'
import { IDocClipboardService } from '@univerjs/docs-ui'
import type { UniverRuntime } from './univer-state'

export function installEditorPaste(runtime: UniverRuntime) {
  const injector = runtime.univer.__getInjector()
  const instances = injector.get(IUniverInstanceService)
  const selection = injector.get(DocSelectionManagerService)
  return injector.get(IDocClipboardService).addClipboardHook({
    onBeforePaste(body) {
      const doc = instances.getCurrentUniverDocInstance()
      const id = doc?.getUnitId()
      if (id !== DOCS_FORMULA_BAR_EDITOR_UNIT_ID_KEY && id !== DOCS_NORMAL_EDITOR_UNIT_ID_KEY) {
        return body
      }
      const range = selection.getActiveTextRange()
      if (!range || body.tables?.length || body.customBlocks?.length) return body
      // A caret takes its left neighbour's style. At the start of the cell,
      // or when replacing a selection, use the first character to the right.
      const index = range.collapsed ? Math.max(0, range.startOffset - 1) : range.startOffset
      const style = doc?.getBody()?.textRuns?.find((run) => run.st <= index && index < run.ed)?.ts
      return {
        ...body,
        textRuns: style ? [{ st: 0, ed: body.dataStream.length, ts: { ...style } }] : [],
        paragraphs: (body.paragraphs ?? []).filter((p) => body.dataStream[p.startIndex] === '\r'),
      }
    },
  })
}
