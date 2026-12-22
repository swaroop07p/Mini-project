/**
 * Custom MIT/open-source Tiptap v2 extensions for Smart Question Paper Studio:
 * - FontSize (extends TextStyle to emit font-size: Xpt CSS)
 * - PageBreak (atomic block div[data-page-break="true"] for A4 multi-page PDF breaks)
 * - Attribute-preserving Table / TableCell / TableHeader / Paragraph / Heading so
 *   university template classes (qp-vtu-table, qp-code-boxes, qp-or-cell, etc.) survive editing and PDF export.
 */
import { Extension, Node, mergeAttributes } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import TextStyle from '@tiptap/extension-text-style';
import Table, { TableView } from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableHeader from '@tiptap/extension-table-header';
import TableCell from '@tiptap/extension-table-cell';

export const FontSize = Extension.create({
  name: 'fontSize',

  addOptions() {
    return {
      types: ['textStyle'],
    };
  },

  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          fontSize: {
            default: null,
            parseHTML: (element) => element.style?.fontSize?.replace(/['"]+/g, '') || null,
            renderHTML: (attributes) => {
              if (!attributes.fontSize) return {};
              return { style: `font-size: ${attributes.fontSize}` };
            },
          },
        },
      },
    ];
  },

  addCommands() {
    return {
      setFontSize:
        (fontSize) =>
        ({ chain }) =>
          chain().setMark('textStyle', { fontSize }).run(),
      unsetFontSize:
        () =>
        ({ chain }) =>
          chain().setMark('textStyle', { fontSize: null }).removeEmptyTextStyle().run(),
    };
  },
});

export const PreserveBlockClass = Extension.create({
  name: 'preserveBlockClass',

  addGlobalAttributes() {
    return [
      {
        types: ['paragraph', 'heading'],
        attributes: {
          class: {
            default: null,
            parseHTML: (element) => element.getAttribute('class'),
            renderHTML: (attributes) => (attributes.class ? { class: attributes.class } : {}),
          },
        },
      },
    ];
  },
});

/**
 * Custom TableView ensuring template CSS classes (qp-meta-grid, qp-code-boxes, qp-vtu-table, etc.)
 * are synced onto the live DOM <table> element whenever resizable tables are mounted or updated.
 */
class StudioTableView extends TableView {
  constructor(node, cellMinWidth) {
    super(node, cellMinWidth);
    this._syncTableAttrs(node);
  }

  _syncTableAttrs(node) {
    const cls = node?.attrs?.class || '';
    this.table.className = cls.includes('qp-data-table')
      ? cls
      : ['qp-data-table', cls].filter(Boolean).join(' ');
  }

  update(node) {
    const ok = super.update(node);
    if (ok) {
      this._syncTableAttrs(node);
    }
    return ok;
  }
}

export const StudioTable = Table.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      class: {
        default: null,
        parseHTML: (element) => element.getAttribute('class'),
        renderHTML: (attributes) => (attributes.class ? { class: attributes.class } : {}),
      },
    };
  },
});

export const StudioTableRow = TableRow.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      style: {
        default: null,
        parseHTML: (element) => element.getAttribute('style'),
        renderHTML: (attributes) => (attributes.style ? { style: attributes.style } : {}),
      },
    };
  },
});

export const StudioTableCell = TableCell.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      class: {
        default: null,
        parseHTML: (element) => element.getAttribute('class'),
        renderHTML: (attributes) => (attributes.class ? { class: attributes.class } : {}),
      },
    };
  },
});

export const StudioTableHeader = TableHeader.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      class: {
        default: null,
        parseHTML: (element) => element.getAttribute('class'),
        renderHTML: (attributes) => (attributes.class ? { class: attributes.class } : {}),
      },
    };
  },
});

export const PageBreak = Node.create({
  name: 'pageBreak',
  group: 'block',
  atom: true,
  selectable: true,
  draggable: true,

  parseHTML() {
    return [{ tag: 'div[data-page-break]' }, { tag: 'div.qp-page-break' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-page-break': 'true',
        class: 'qp-page-break',
        contenteditable: 'false',
      }),
      ['span', { class: 'qp-page-break-label' }, 'A4 Page Break'],
    ];
  },

  addCommands() {
    return {
      setPageBreak:
        () =>
        ({ chain }) =>
          chain()
            .insertContent([{ type: 'pageBreak' }, { type: 'paragraph' }])
            .run(),
    };
  },
});

export function buildStudioExtensions() {
  return [
    StarterKit.configure({
      heading: { levels: [1, 2, 3] },
    }),
    Underline,
    TextStyle,
    FontSize,
    PreserveBlockClass,
    TextAlign.configure({
      types: ['heading', 'paragraph'],
    }),
    StudioTable.configure({
      resizable: true,
      handleWidth: 6,
      cellMinWidth: 22,
      lastColumnResizable: true,
      allowTableNodeSelection: true,
      View: StudioTableView,
      HTMLAttributes: {
        class: 'qp-data-table',
      },
    }),
    StudioTableRow,
    StudioTableHeader,
    StudioTableCell,
    PageBreak,
  ];
}
