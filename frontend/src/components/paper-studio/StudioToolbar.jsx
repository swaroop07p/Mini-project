import React from 'react';
import {
  Bold,
  Italic,
  Underline,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  List,
  ListOrdered,
  Table as TableIcon,
  PlusSquare,
  Trash2,
  Columns,
  Scissors,
  Hash,
  GitBranchPlus,
  Layers,
  Undo2,
  Redo2,
  Square,
  Merge,
  Split,
  ArrowLeftRight,
  RotateCcw,
  PanelLeft,
  PanelTop,
  FilePlus2,
  FileMinus2,
} from 'lucide-react';

function ToolbarBtn({ active, disabled, onClick, title, children, className = '' }) {
  return (
    <button
      type="button"
      onMouseDown={(e) => {
        // Preserve editor text/cell selection while clicking toolbar controls
        e.preventDefault();
      }}
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={title}
      aria-pressed={active ? 'true' : undefined}
      className={`inline-flex items-center justify-center gap-1 min-w-[32px] h-8 px-2 rounded-lg text-xs font-medium transition-colors select-none touch-manipulation ${
        active
          ? 'bg-brand-600 text-white shadow-sm'
          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-slate-700'
      } disabled:opacity-35 disabled:pointer-events-none ${className}`}
    >
      {children}
    </button>
  );
}

function Divider() {
  return <span className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-0.5 shrink-0" aria-hidden="true" />;
}

export default function StudioToolbar({
  editor,
  formatting,
  onFormattingChange,
  onAddSpecialRow,
  onAutoNumber,
  onWidenCol,
  onNarrowCol,
  onResetTableCols,
  onAddPageBottom,
  onDeleteCurrentPage,
  pageStats,
  layout = 'horizontal', // 'vertical' | 'horizontal'
  onToggleLayout,
}) {
  if (!editor) return null;

  const isInTable = editor.isActive('table');
  const currentFontSize = editor.getAttributes('textStyle')?.fontSize || `${formatting.base_font_size}pt`;

  const applyHeadingOrNormal = (val) => {
    if (val === 'p') editor.chain().focus().setParagraph().run();
    else editor.chain().focus().toggleHeading({ level: Number(val) }).run();
  };

  const currentBlockType = editor.isActive('heading', { level: 1 })
    ? '1'
    : editor.isActive('heading', { level: 2 })
    ? '2'
    : editor.isActive('heading', { level: 3 })
    ? '3'
    : 'p';

  const isVertical = layout === 'vertical';

  if (isVertical) {
    return (
      <aside
        role="toolbar"
        aria-label="Vertical question paper editor tools"
        aria-orientation="vertical"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 shadow-sm space-y-3"
      >
        {/* Dock Switch + Undo/Redo */}
        <div className="flex items-center justify-between gap-1 pb-2 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-1">
            <ToolbarBtn
              onClick={() => editor.chain().focus().undo().run()}
              disabled={!editor.can().undo()}
              title="Undo (Ctrl+Z)"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </ToolbarBtn>
            <ToolbarBtn
              onClick={() => editor.chain().focus().redo().run()}
              disabled={!editor.can().redo()}
              title="Redo (Ctrl+Y)"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </ToolbarBtn>
          </div>
          {onToggleLayout && (
            <ToolbarBtn
              onClick={onToggleLayout}
              title="Switch toolbar to horizontal top bar"
              className="border border-slate-200 dark:border-slate-700 text-[11px] px-2"
            >
              <PanelTop className="w-3.5 h-3.5" />
              <span>Dock Top</span>
            </ToolbarBtn>
          )}
        </div>

        {/* Typography */}
        <div className="space-y-1.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Text & Formatting
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            <select
              aria-label="Text block style"
              value={currentBlockType}
              onChange={(e) => applyHeadingOrNormal(e.target.value)}
              className="h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="p">Normal</option>
              <option value="1">H1</option>
              <option value="2">H2</option>
              <option value="3">H3</option>
            </select>
            <select
              aria-label="Selection font size"
              value={currentFontSize}
              onChange={(e) => editor.chain().focus().setFontSize(e.target.value).run()}
              className="h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              {['9pt', '10pt', '11pt', '12pt', '14pt', '16pt', '18pt'].map((sz) => (
                <option key={sz} value={sz}>
                  {sz}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center flex-wrap gap-1">
            <ToolbarBtn
              active={editor.isActive('bold')}
              onClick={() => editor.chain().focus().toggleBold().run()}
              title="Bold"
            >
              <Bold className="w-3.5 h-3.5" />
            </ToolbarBtn>
            <ToolbarBtn
              active={editor.isActive('italic')}
              onClick={() => editor.chain().focus().toggleItalic().run()}
              title="Italic"
            >
              <Italic className="w-3.5 h-3.5" />
            </ToolbarBtn>
            <ToolbarBtn
              active={editor.isActive('underline')}
              onClick={() => editor.chain().focus().toggleUnderline().run()}
              title="Underline"
            >
              <Underline className="w-3.5 h-3.5" />
            </ToolbarBtn>
            <ToolbarBtn
              active={editor.isActive('bulletList')}
              onClick={() => editor.chain().focus().toggleBulletList().run()}
              title="Bullet List"
            >
              <List className="w-3.5 h-3.5" />
            </ToolbarBtn>
            <ToolbarBtn
              active={editor.isActive('orderedList')}
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
              title="Numbered List"
            >
              <ListOrdered className="w-3.5 h-3.5" />
            </ToolbarBtn>
          </div>
          <div className="flex items-center gap-1">
            <ToolbarBtn
              active={editor.isActive({ textAlign: 'left' })}
              onClick={() => editor.chain().focus().setTextAlign('left').run()}
              title="Align Left"
            >
              <AlignLeft className="w-3.5 h-3.5" />
            </ToolbarBtn>
            <ToolbarBtn
              active={editor.isActive({ textAlign: 'center' })}
              onClick={() => editor.chain().focus().setTextAlign('center').run()}
              title="Align Center"
            >
              <AlignCenter className="w-3.5 h-3.5" />
            </ToolbarBtn>
            <ToolbarBtn
              active={editor.isActive({ textAlign: 'right' })}
              onClick={() => editor.chain().focus().setTextAlign('right').run()}
              title="Align Right"
            >
              <AlignRight className="w-3.5 h-3.5" />
            </ToolbarBtn>
            <ToolbarBtn
              active={editor.isActive({ textAlign: 'justify' })}
              onClick={() => editor.chain().focus().setTextAlign('justify').run()}
              title="Justify"
            >
              <AlignJustify className="w-3.5 h-3.5" />
            </ToolbarBtn>
          </div>
        </div>

        {/* Canva-like Resizable Table & Box Controls */}
        <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Boxes & Table
            </p>
            <span className="text-[10px] text-brand-600 dark:text-brand-400 font-medium">
              Drag edges ↔
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1">
            <ToolbarBtn
              onClick={() =>
                editor.chain().focus().insertTable({ rows: 3, cols: 4, withHeaderRow: true }).run()
              }
              title="Insert 4-column editable table"
              className="border border-slate-200 dark:border-slate-700 justify-start"
            >
              <TableIcon className="w-3.5 h-3.5" />
              <span>+Table</span>
            </ToolbarBtn>
            <ToolbarBtn
              onClick={() => editor.chain().focus().deleteTable().run()}
              disabled={!isInTable}
              title="Delete active table"
              className="border border-slate-200 dark:border-slate-700 justify-start text-rose-600 dark:text-rose-400"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Del Table</span>
            </ToolbarBtn>
            <ToolbarBtn
              onClick={() => editor.chain().focus().addRowAfter().run()}
              disabled={!isInTable}
              title="Add Row Below"
              className="border border-slate-200 dark:border-slate-700 justify-start"
            >
              <PlusSquare className="w-3.5 h-3.5 text-emerald-600" />
              <span>+Row</span>
            </ToolbarBtn>
            <ToolbarBtn
              onClick={() => editor.chain().focus().deleteRow().run()}
              disabled={!isInTable}
              title="Delete Current Row"
              className="border border-slate-200 dark:border-slate-700 justify-start"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-500" />
              <span>-Row</span>
            </ToolbarBtn>
            <ToolbarBtn
              onClick={() => editor.chain().focus().addColumnAfter().run()}
              disabled={!isInTable}
              title="Add Column / Box After"
              className="border border-slate-200 dark:border-slate-700 justify-start"
            >
              <Columns className="w-3.5 h-3.5 text-emerald-600" />
              <span>+Col</span>
            </ToolbarBtn>
            <ToolbarBtn
              onClick={() => editor.chain().focus().deleteColumn().run()}
              disabled={!isInTable}
              title="Delete Active Column"
              className="border border-slate-200 dark:border-slate-700 justify-start"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-500" />
              <span>-Col</span>
            </ToolbarBtn>
            <ToolbarBtn
              onClick={onWidenCol}
              disabled={!isInTable}
              title="Increase active column / box width (+25px)"
              className="border border-slate-200 dark:border-slate-700 justify-start"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-brand-600" />
              <span>Wider +</span>
            </ToolbarBtn>
            <ToolbarBtn
              onClick={onNarrowCol}
              disabled={!isInTable}
              title="Decrease active column / box width (-25px)"
              className="border border-slate-200 dark:border-slate-700 justify-start"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Narrow -</span>
            </ToolbarBtn>
            <ToolbarBtn
              onClick={() => editor.chain().focus().mergeCells().run()}
              disabled={!isInTable || !editor.can().mergeCells()}
              title="Merge Selected Cells"
              className="border border-slate-200 dark:border-slate-700 justify-start"
            >
              <Merge className="w-3.5 h-3.5" />
              <span>Merge</span>
            </ToolbarBtn>
            <ToolbarBtn
              onClick={() => editor.chain().focus().splitCell().run()}
              disabled={!isInTable || !editor.can().splitCell()}
              title="Split Merged Cell"
              className="border border-slate-200 dark:border-slate-700 justify-start"
            >
              <Split className="w-3.5 h-3.5" />
              <span>Split</span>
            </ToolbarBtn>
          </div>
          {isInTable && (
            <ToolbarBtn
              onClick={onResetTableCols}
              title="Reset column widths in current table to balanced fit"
              className="w-full border border-slate-200 dark:border-slate-700 text-[11px]"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Column Widths</span>
            </ToolbarBtn>
          )}
        </div>

        {/* Question Building & A4 Pages */}
        <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Paper & Pages ({pageStats?.currentPage || 1}/{pageStats?.totalPages || 1})
          </p>
          <div className="grid grid-cols-2 gap-1">
            <ToolbarBtn
              onClick={() => onAddSpecialRow('question')}
              title="Append numbered question row"
              className="bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800 justify-start"
            >
              <PlusSquare className="w-3.5 h-3.5" />
              <span>+Question</span>
            </ToolbarBtn>
            <ToolbarBtn
              onClick={() => onAddSpecialRow('subquestion')}
              title="Add sub-question row"
              className="border border-slate-200 dark:border-slate-700 justify-start"
            >
              <GitBranchPlus className="w-3.5 h-3.5" />
              <span>+Sub-Q</span>
            </ToolbarBtn>
            <ToolbarBtn
              onClick={() => onAddSpecialRow('or')}
              title="Insert OR separator row"
              className="border border-slate-200 dark:border-slate-700 justify-start"
            >
              <span className="font-bold text-[11px]">OR</span>
              <span>Row</span>
            </ToolbarBtn>
            <ToolbarBtn
              onClick={() => onAddSpecialRow('module')}
              title="Insert Module divider row"
              className="border border-slate-200 dark:border-slate-700 justify-start"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>+Module</span>
            </ToolbarBtn>
            <ToolbarBtn
              onClick={onAutoNumber}
              title="Renumber all questions cleanly"
              className="border border-slate-200 dark:border-slate-700 justify-start"
            >
              <Hash className="w-3.5 h-3.5" />
              <span>Number Qs</span>
            </ToolbarBtn>
            <ToolbarBtn
              active={formatting.page_border}
              onClick={() =>
                onFormattingChange({
                  ...formatting,
                  page_border: !formatting.page_border,
                  border_style: !formatting.page_border ? 'single' : formatting.border_style,
                })
              }
              title="Toggle A4 outer paper border"
              className="border border-slate-200 dark:border-slate-700 justify-start"
            >
              <Square className="w-3.5 h-3.5" />
              <span>Border</span>
            </ToolbarBtn>
            <ToolbarBtn
              onClick={onAddPageBottom}
              title="Add new A4 page at bottom"
              className="border border-slate-200 dark:border-slate-700 justify-start"
            >
              <FilePlus2 className="w-3.5 h-3.5 text-brand-600" />
              <span>+Page</span>
            </ToolbarBtn>
            <ToolbarBtn
              onClick={onDeleteCurrentPage}
              disabled={(pageStats?.totalPages || 1) <= 1}
              title="Delete current active A4 page"
              className="border border-slate-200 dark:border-slate-700 justify-start text-rose-600 dark:text-rose-400"
            >
              <FileMinus2 className="w-3.5 h-3.5" />
              <span>Del Page</span>
            </ToolbarBtn>
          </div>
          <ToolbarBtn
            onClick={() => editor.chain().focus().setPageBreak().run()}
            title="Insert Page Break at cursor"
            className="w-full border border-slate-200 dark:border-slate-700"
          >
            <Scissors className="w-3.5 h-3.5" />
            <span>Break at Cursor</span>
          </ToolbarBtn>
        </div>
      </aside>
    );
  }

  return (
    <div
      role="toolbar"
      aria-label="Question paper formatting toolbar"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 flex items-center flex-wrap gap-1 shadow-sm"
    >
      {/* Undo / Redo */}
      <div className="flex items-center gap-0.5">
        <ToolbarBtn
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.can().undo()}
          title="Undo (Ctrl+Z)"
        >
          <Undo2 className="w-3.5 h-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.can().redo()}
          title="Redo (Ctrl+Y)"
        >
          <Redo2 className="w-3.5 h-3.5" />
        </ToolbarBtn>
      </div>

      <Divider />

      {/* Block Style & Font Size */}
      <div className="flex items-center gap-1">
        <select
          aria-label="Text block style"
          value={currentBlockType}
          onChange={(e) => applyHeadingOrNormal(e.target.value)}
          className="h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          <option value="p">Normal Text</option>
          <option value="1">Heading 1</option>
          <option value="2">Heading 2</option>
          <option value="3">Heading 3</option>
        </select>

        <select
          aria-label="Selection font size"
          value={currentFontSize}
          onChange={(e) => editor.chain().focus().setFontSize(e.target.value).run()}
          className="h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          {['9pt', '10pt', '11pt', '12pt', '14pt', '16pt', '18pt'].map((sz) => (
            <option key={sz} value={sz}>
              {sz}
            </option>
          ))}
        </select>
      </div>

      <Divider />

      {/* Inline Marks */}
      <div className="flex items-center gap-0.5">
        <ToolbarBtn
          active={editor.isActive('bold')}
          onClick={() => editor.chain().focus().toggleBold().run()}
          title="Bold (Ctrl+B)"
        >
          <Bold className="w-3.5 h-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive('italic')}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          title="Italic (Ctrl+I)"
        >
          <Italic className="w-3.5 h-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive('underline')}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          title="Underline (Ctrl+U)"
        >
          <Underline className="w-3.5 h-3.5" />
        </ToolbarBtn>
      </div>

      <Divider />

      {/* Alignment */}
      <div className="flex items-center gap-0.5">
        <ToolbarBtn
          active={editor.isActive({ textAlign: 'left' })}
          onClick={() => editor.chain().focus().setTextAlign('left').run()}
          title="Align Left"
        >
          <AlignLeft className="w-3.5 h-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive({ textAlign: 'center' })}
          onClick={() => editor.chain().focus().setTextAlign('center').run()}
          title="Align Center"
        >
          <AlignCenter className="w-3.5 h-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive({ textAlign: 'right' })}
          onClick={() => editor.chain().focus().setTextAlign('right').run()}
          title="Align Right"
        >
          <AlignRight className="w-3.5 h-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive({ textAlign: 'justify' })}
          onClick={() => editor.chain().focus().setTextAlign('justify').run()}
          title="Justify"
        >
          <AlignJustify className="w-3.5 h-3.5" />
        </ToolbarBtn>
      </div>

      <Divider />

      {/* Lists */}
      <div className="flex items-center gap-0.5">
        <ToolbarBtn
          active={editor.isActive('bulletList')}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          title="Bullet List"
        >
          <List className="w-3.5 h-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive('orderedList')}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          title="Numbered List"
        >
          <ListOrdered className="w-3.5 h-3.5" />
        </ToolbarBtn>
      </div>

      <Divider />

      {/* Table & Box Controls */}
      <div className="flex items-center gap-0.5 flex-wrap">
        <ToolbarBtn
          onClick={() =>
            editor.chain().focus().insertTable({ rows: 3, cols: 4, withHeaderRow: true }).run()
          }
          title="Insert 4-Column Question Table"
        >
          <TableIcon className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">+Table</span>
        </ToolbarBtn>

        <ToolbarBtn
          onClick={() => editor.chain().focus().addRowAfter().run()}
          disabled={!isInTable}
          title="Add Row Below"
        >
          <PlusSquare className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>+Row</span>
        </ToolbarBtn>
        <ToolbarBtn
          onClick={() => editor.chain().focus().deleteRow().run()}
          disabled={!isInTable}
          title="Delete Current Row"
        >
          <Trash2 className="w-3.5 h-3.5 text-rose-500" />
        </ToolbarBtn>
        <ToolbarBtn
          onClick={() => editor.chain().focus().addColumnAfter().run()}
          disabled={!isInTable}
          title="Add Column After"
        >
          <Columns className="w-3.5 h-3.5 text-emerald-600" />
          <span>+Col</span>
        </ToolbarBtn>
        <ToolbarBtn
          onClick={() => editor.chain().focus().deleteColumn().run()}
          disabled={!isInTable}
          title="Delete Active Column"
        >
          <span className="text-[11px] font-bold text-rose-500">-Col</span>
        </ToolbarBtn>
        <ToolbarBtn
          onClick={onWidenCol}
          disabled={!isInTable}
          title="Widen active box/column (+25px) — or drag any border directly"
        >
          <ArrowLeftRight className="w-3.5 h-3.5 text-brand-600" />
          <span>W+</span>
        </ToolbarBtn>
        <ToolbarBtn
          onClick={onNarrowCol}
          disabled={!isInTable}
          title="Narrow active box/column (-25px)"
        >
          <span className="text-[11px] font-bold">W-</span>
        </ToolbarBtn>
        <ToolbarBtn
          onClick={() => editor.chain().focus().mergeCells().run()}
          disabled={!isInTable || !editor.can().mergeCells()}
          title="Merge Selected Cells"
        >
          <Merge className="w-3.5 h-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          onClick={() => editor.chain().focus().splitCell().run()}
          disabled={!isInTable || !editor.can().splitCell()}
          title="Split Merged Cell"
        >
          <Split className="w-3.5 h-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          onClick={() => editor.chain().focus().deleteTable().run()}
          disabled={!isInTable}
          title="Delete Entire Table"
        >
          <span className="text-[11px] font-semibold text-rose-600">Del Tbl</span>
        </ToolbarBtn>
      </div>

      <Divider />

      {/* Question Paper Building Shortcuts */}
      <div className="flex items-center gap-1 flex-wrap">
        <ToolbarBtn
          onClick={() => onAddSpecialRow('question')}
          title="Append numbered question row to paper"
          className="bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800"
        >
          <PlusSquare className="w-3.5 h-3.5" />
          <span>+Question</span>
        </ToolbarBtn>
        <ToolbarBtn
          onClick={() => onAddSpecialRow('subquestion')}
          title="Add sub-question row (a / b / c)"
        >
          <GitBranchPlus className="w-3.5 h-3.5" />
          <span>+Sub-Q</span>
        </ToolbarBtn>
        <ToolbarBtn
          onClick={() => onAddSpecialRow('or')}
          title="Insert OR separator row"
        >
          <span className="font-bold text-[11px]">OR</span>
        </ToolbarBtn>
        <ToolbarBtn
          onClick={() => onAddSpecialRow('module')}
          title="Insert Module / Unit section divider"
        >
          <Layers className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">+Module</span>
        </ToolbarBtn>
        <ToolbarBtn
          onClick={onAutoNumber}
          title="Automatically renumber all questions cleanly"
        >
          <Hash className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Auto-Number</span>
        </ToolbarBtn>
        <ToolbarBtn
          onClick={() => editor.chain().focus().setPageBreak().run()}
          title="Insert A4 Page Break at cursor"
        >
          <Scissors className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Page Break</span>
        </ToolbarBtn>
      </div>

      <Divider />

      {/* Border + Dock Left Switch */}
      <div className="flex items-center gap-1">
        <ToolbarBtn
          active={formatting.page_border}
          onClick={() =>
            onFormattingChange({
              ...formatting,
              page_border: !formatting.page_border,
              border_style: !formatting.page_border ? 'single' : formatting.border_style,
            })
          }
          title="Toggle Outer A4 Page Border"
        >
          <Square className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">Border</span>
        </ToolbarBtn>
        {onToggleLayout && (
          <ToolbarBtn
            onClick={onToggleLayout}
            title="Dock editor tools vertically on the left side"
            className="hidden lg:inline-flex border border-slate-200 dark:border-slate-700"
          >
            <PanelLeft className="w-3.5 h-3.5" />
            <span>Dock Left</span>
          </ToolbarBtn>
        )}
      </div>
    </div>
  );
}
