export interface InlineDiffSegment {
  type: 'equal' | 'removed' | 'added';
  text: string;
}

export interface SideBySideDiffRow {
  kind: 'context' | 'change' | 'separator';
  oldLineNumber: number | null;
  newLineNumber: number | null;
  oldSegments: InlineDiffSegment[] | null;
  newSegments: InlineDiffSegment[] | null;
  oldType: 'equal' | 'removed' | 'empty';
  newType: 'equal' | 'added' | 'empty';
  omittedCount?: number;
}

export interface UnifiedDiffRow {
  kind: 'context' | 'removed' | 'added' | 'separator';
  oldLineNumber: number | null;
  newLineNumber: number | null;
  segments: InlineDiffSegment[];
  omittedCount?: number;
}

export interface RevisionDiffResult {
  hasChanges: boolean;
  titleChanged: boolean;
  oldTitleSegments: InlineDiffSegment[];
  newTitleSegments: InlineDiffSegment[];
  addedLines: number;
  removedLines: number;
  charDelta: number;
  sideBySideRows: SideBySideDiffRow[];
  unifiedRows: UnifiedDiffRow[];
  allSideBySideRows: SideBySideDiffRow[];
  allUnifiedRows: UnifiedDiffRow[];
}

interface RawLineOp {
  type: 'equal' | 'removed' | 'added';
  line: string;
  oldLineNumber: number | null;
  newLineNumber: number | null;
}

function normalizeNewlines(text: string): string {
  return text.replace(/\r\n?/g, '\n');
}

function splitLines(text: string): string[] {
  const normalized = normalizeNewlines(text);
  if (normalized.length === 0) return [];
  return normalized.split('\n');
}

function tokenizeInline(text: string): string[] {
  if (!text) return [];
  return text.match(/([A-Za-zÀ-ÿ0-9_]+|\s+|[^\sA-Za-zÀ-ÿ0-9_]+)/g) ?? [text];
}

export function computeInlineDiff(
  oldText: string,
  newText: string
): { oldSegments: InlineDiffSegment[]; newSegments: InlineDiffSegment[] } {
  if (oldText === newText) {
    return {
      oldSegments: oldText ? [{ type: 'equal', text: oldText }] : [],
      newSegments: newText ? [{ type: 'equal', text: newText }] : [],
    };
  }

  const a = tokenizeInline(oldText);
  const b = tokenizeInline(newText);

  // Trim common prefix & suffix
  let prefix = 0;
  while (prefix < a.length && prefix < b.length && a[prefix] === b[prefix]) {
    prefix++;
  }
  let suffix = 0;
  while (
    suffix < a.length - prefix &&
    suffix < b.length - prefix &&
    a[a.length - 1 - suffix] === b[b.length - 1 - suffix]
  ) {
    suffix++;
  }

  const midA = a.slice(prefix, a.length - suffix);
  const midB = b.slice(prefix, b.length - suffix);

  const oldSegs: InlineDiffSegment[] = [];
  const newSegs: InlineDiffSegment[] = [];

  const pushSeg = (
    target: InlineDiffSegment[],
    type: InlineDiffSegment['type'],
    text: string
  ) => {
    if (!text) return;
    const last = target[target.length - 1];
    if (last && last.type === type) {
      last.text += text;
    } else {
      target.push({ type, text });
    }
  };

  if (prefix > 0) {
    const prefixStr = a.slice(0, prefix).join('');
    pushSeg(oldSegs, 'equal', prefixStr);
    pushSeg(newSegs, 'equal', prefixStr);
  }

  if (midA.length * midB.length <= 25_000) {
    const m = midA.length;
    const n = midB.length;
    const dp = new Uint16Array((m + 1) * (n + 1));
    const stride = n + 1;

    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        if (midA[i] === midB[j]) {
          dp[i * stride + j] = dp[(i + 1) * stride + (j + 1)] + 1;
        } else {
          const down = dp[(i + 1) * stride + j];
          const right = dp[i * stride + (j + 1)];
          dp[i * stride + j] = down >= right ? down : right;
        }
      }
    }

    let i = 0;
    let j = 0;
    while (i < m && j < n) {
      if (midA[i] === midB[j]) {
        pushSeg(oldSegs, 'equal', midA[i]);
        pushSeg(newSegs, 'equal', midB[j]);
        i++;
        j++;
      } else if (dp[(i + 1) * stride + j] >= dp[i * stride + (j + 1)]) {
        pushSeg(oldSegs, 'removed', midA[i]);
        i++;
      } else {
        pushSeg(newSegs, 'added', midB[j]);
        j++;
      }
    }
    while (i < m) {
      pushSeg(oldSegs, 'removed', midA[i]);
      i++;
    }
    while (j < n) {
      pushSeg(newSegs, 'added', midB[j]);
      j++;
    }
  } else {
    if (midA.length > 0) pushSeg(oldSegs, 'removed', midA.join(''));
    if (midB.length > 0) pushSeg(newSegs, 'added', midB.join(''));
  }

  if (suffix > 0) {
    const suffixStr = a.slice(a.length - suffix).join('');
    pushSeg(oldSegs, 'equal', suffixStr);
    pushSeg(newSegs, 'equal', suffixStr);
  }

  return { oldSegments: oldSegs, newSegments: newSegs };
}

function computeLineOps(oldLines: string[], newLines: string[]): RawLineOp[] {
  let prefix = 0;
  while (
    prefix < oldLines.length &&
    prefix < newLines.length &&
    oldLines[prefix] === newLines[prefix]
  ) {
    prefix++;
  }

  let suffix = 0;
  while (
    suffix < oldLines.length - prefix &&
    suffix < newLines.length - prefix &&
    oldLines[oldLines.length - 1 - suffix] ===
      newLines[newLines.length - 1 - suffix]
  ) {
    suffix++;
  }

  const ops: RawLineOp[] = [];
  for (let i = 0; i < prefix; i++) {
    ops.push({
      type: 'equal',
      line: oldLines[i],
      oldLineNumber: i + 1,
      newLineNumber: i + 1,
    });
  }

  const midOld = oldLines.slice(prefix, oldLines.length - suffix);
  const midNew = newLines.slice(prefix, newLines.length - suffix);
  const m = midOld.length;
  const n = midNew.length;

  if (m === 0 && n === 0) {
    // Nothing in middle
  } else if (m * n <= 1_000_000) {
    const stride = n + 1;
    const dp = new Int32Array((m + 1) * stride);
    for (let i = m - 1; i >= 0; i--) {
      const rowOffset = i * stride;
      const nextRowOffset = (i + 1) * stride;
      const lineOld = midOld[i];
      for (let j = n - 1; j >= 0; j--) {
        if (lineOld === midNew[j]) {
          dp[rowOffset + j] = dp[nextRowOffset + j + 1] + 1;
        } else {
          const down = dp[nextRowOffset + j];
          const right = dp[rowOffset + j + 1];
          dp[rowOffset + j] = down >= right ? down : right;
        }
      }
    }

    let i = 0;
    let j = 0;
    while (i < m && j < n) {
      if (midOld[i] === midNew[j]) {
        ops.push({
          type: 'equal',
          line: midOld[i],
          oldLineNumber: prefix + i + 1,
          newLineNumber: prefix + j + 1,
        });
        i++;
        j++;
      } else if (dp[(i + 1) * stride + j] >= dp[i * stride + (j + 1)]) {
        ops.push({
          type: 'removed',
          line: midOld[i],
          oldLineNumber: prefix + i + 1,
          newLineNumber: null,
        });
        i++;
      } else {
        ops.push({
          type: 'added',
          line: midNew[j],
          oldLineNumber: null,
          newLineNumber: prefix + j + 1,
        });
        j++;
      }
    }
    while (i < m) {
      ops.push({
        type: 'removed',
        line: midOld[i],
        oldLineNumber: prefix + i + 1,
        newLineNumber: null,
      });
      i++;
    }
    while (j < n) {
      ops.push({
        type: 'added',
        line: midNew[j],
        oldLineNumber: null,
        newLineNumber: prefix + j + 1,
      });
      j++;
    }
  } else {
    // Fallback for huge articles
    for (let i = 0; i < m; i++) {
      ops.push({
        type: 'removed',
        line: midOld[i],
        oldLineNumber: prefix + i + 1,
        newLineNumber: null,
      });
    }
    for (let j = 0; j < n; j++) {
      ops.push({
        type: 'added',
        line: midNew[j],
        oldLineNumber: null,
        newLineNumber: prefix + j + 1,
      });
    }
  }

  for (let k = 0; k < suffix; k++) {
    const oldIdx = oldLines.length - suffix + k;
    const newIdx = newLines.length - suffix + k;
    ops.push({
      type: 'equal',
      line: oldLines[oldIdx],
      oldLineNumber: oldIdx + 1,
      newLineNumber: newIdx + 1,
    });
  }

  return ops;
}

function collapseSideBySideContext(
  rows: SideBySideDiffRow[],
  contextRadius: number
): SideBySideDiffRow[] {
  const keep = new Array<boolean>(rows.length).fill(false);
  for (let i = 0; i < rows.length; i++) {
    if (rows[i].kind === 'change') {
      const start = Math.max(0, i - contextRadius);
      const end = Math.min(rows.length - 1, i + contextRadius);
      for (let k = start; k <= end; k++) {
        keep[k] = true;
      }
    }
  }

  const result: SideBySideDiffRow[] = [];
  let i = 0;
  while (i < rows.length) {
    if (keep[i]) {
      result.push(rows[i]);
      i++;
    } else {
      let skipped = 0;
      while (i < rows.length && !keep[i]) {
        skipped++;
        i++;
      }
      result.push({
        kind: 'separator',
        oldLineNumber: null,
        newLineNumber: null,
        oldSegments: null,
        newSegments: null,
        oldType: 'empty',
        newType: 'empty',
        omittedCount: skipped,
      });
    }
  }
  return result;
}

function collapseUnifiedContext(
  rows: UnifiedDiffRow[],
  contextRadius: number
): UnifiedDiffRow[] {
  const keep = new Array<boolean>(rows.length).fill(false);
  for (let i = 0; i < rows.length; i++) {
    if (rows[i].kind === 'removed' || rows[i].kind === 'added') {
      const start = Math.max(0, i - contextRadius);
      const end = Math.min(rows.length - 1, i + contextRadius);
      for (let k = start; k <= end; k++) {
        keep[k] = true;
      }
    }
  }

  const result: UnifiedDiffRow[] = [];
  let i = 0;
  while (i < rows.length) {
    if (keep[i]) {
      result.push(rows[i]);
      i++;
    } else {
      let skipped = 0;
      while (i < rows.length && !keep[i]) {
        skipped++;
        i++;
      }
      result.push({
        kind: 'separator',
        oldLineNumber: null,
        newLineNumber: null,
        segments: [],
        omittedCount: skipped,
      });
    }
  }
  return result;
}

export function computeRevisionDiff(
  oldTitle: string,
  oldContent: string,
  newTitle: string,
  newContent: string,
  contextRadius = 3
): RevisionDiffResult {
  const titleChanged = oldTitle !== newTitle;
  const titleInline = computeInlineDiff(oldTitle, newTitle);

  const oldLines = splitLines(oldContent);
  const newLines = splitLines(newContent);
  const ops = computeLineOps(oldLines, newLines);

  let addedLines = 0;
  let removedLines = 0;

  const allSideBySideRows: SideBySideDiffRow[] = [];
  const allUnifiedRows: UnifiedDiffRow[] = [];

  let idx = 0;
  while (idx < ops.length) {
    const op = ops[idx];
    if (op.type === 'equal') {
      const segs: InlineDiffSegment[] = [{ type: 'equal', text: op.line }];
      allSideBySideRows.push({
        kind: 'context',
        oldLineNumber: op.oldLineNumber,
        newLineNumber: op.newLineNumber,
        oldSegments: segs,
        newSegments: segs,
        oldType: 'equal',
        newType: 'equal',
      });
      allUnifiedRows.push({
        kind: 'context',
        oldLineNumber: op.oldLineNumber,
        newLineNumber: op.newLineNumber,
        segments: segs,
      });
      idx++;
      continue;
    }

    // Collect contiguous block of removed + added lines to pair them for inline diff
    const removedBatch: RawLineOp[] = [];
    const addedBatch: RawLineOp[] = [];
    while (idx < ops.length && ops[idx].type !== 'equal') {
      if (ops[idx].type === 'removed') {
        removedBatch.push(ops[idx]);
      } else {
        addedBatch.push(ops[idx]);
      }
      idx++;
    }

    removedLines += removedBatch.length;
    addedLines += addedBatch.length;

    const pairedCount = Math.min(removedBatch.length, addedBatch.length);
    const maxCount = Math.max(removedBatch.length, addedBatch.length);

    // Pair lines for side-by-side and store inline segments
    const inlinePairs: Array<{
      oldSegments: InlineDiffSegment[];
      newSegments: InlineDiffSegment[];
    }> = [];

    for (let k = 0; k < pairedCount; k++) {
      inlinePairs.push(
        computeInlineDiff(removedBatch[k].line, addedBatch[k].line)
      );
    }

    for (let k = 0; k < maxCount; k++) {
      const rem = removedBatch[k];
      const add = addedBatch[k];
      const inline = k < pairedCount ? inlinePairs[k] : null;

      allSideBySideRows.push({
        kind: 'change',
        oldLineNumber: rem ? rem.oldLineNumber : null,
        newLineNumber: add ? add.newLineNumber : null,
        oldSegments: rem
          ? inline
            ? inline.oldSegments
            : [{ type: 'removed', text: rem.line }]
          : null,
        newSegments: add
          ? inline
            ? inline.newSegments
            : [{ type: 'added', text: add.line }]
          : null,
        oldType: rem ? 'removed' : 'empty',
        newType: add ? 'added' : 'empty',
      });
    }

    // Unified view: emit removed batch then added batch (preserving inline highlights for paired lines)
    for (let k = 0; k < removedBatch.length; k++) {
      const rem = removedBatch[k];
      const inline = k < pairedCount ? inlinePairs[k] : null;
      allUnifiedRows.push({
        kind: 'removed',
        oldLineNumber: rem.oldLineNumber,
        newLineNumber: null,
        segments: inline
          ? inline.oldSegments
          : [{ type: 'removed', text: rem.line }],
      });
    }
    for (let k = 0; k < addedBatch.length; k++) {
      const add = addedBatch[k];
      const inline = k < pairedCount ? inlinePairs[k] : null;
      allUnifiedRows.push({
        kind: 'added',
        oldLineNumber: null,
        newLineNumber: add.newLineNumber,
        segments: inline
          ? inline.newSegments
          : [{ type: 'added', text: add.line }],
      });
    }
  }

  const hasContentChanges = addedLines > 0 || removedLines > 0;
  const hasChanges = titleChanged || hasContentChanges;
  const charDelta =
    normalizeNewlines(newContent).length - normalizeNewlines(oldContent).length;

  const sideBySideRows = hasContentChanges
    ? collapseSideBySideContext(allSideBySideRows, contextRadius)
    : [];
  const unifiedRows = hasContentChanges
    ? collapseUnifiedContext(allUnifiedRows, contextRadius)
    : [];

  return {
    hasChanges,
    titleChanged,
    oldTitleSegments: titleInline.oldSegments,
    newTitleSegments: titleInline.newSegments,
    addedLines,
    removedLines,
    charDelta,
    sideBySideRows,
    unifiedRows,
    allSideBySideRows,
    allUnifiedRows,
  };
}
