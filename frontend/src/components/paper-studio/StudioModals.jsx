import React, { useEffect, useRef, useState } from 'react';
import { X, FolderOpen, Trash2, Plus, LayoutTemplate, Check, SlidersHorizontal } from 'lucide-react';
import { TEMPLATE_DEFINITIONS } from '../../utils/paperTemplates';
import AuroraButton from '../AuroraButton';

/**
 * Reusable accessible native <dialog> wrapper following modern-web-guidance:
 * - showModal() for focus management, inert background, top layer & Esc handling
 * - closedby="any" + pointer fallback for older Safari browsers
 */
function NativeDialog({ open, onClose, labelledBy, maxWidth = 'max-w-3xl', children }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };
    dialog.addEventListener('close', handleClose);

    // Fallback for browsers without <dialog closedby="any">
    let pressedOutside = false;
    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const onPointerDown = (e) => {
      if (!('closedBy' in HTMLDialogElement.prototype)) {
        pressedOutside = isOutside(e);
      }
    };
    const onPointerUp = (e) => {
      if (!('closedBy' in HTMLDialogElement.prototype) && pressedOutside && isOutside(e)) {
        dialog.close();
      }
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, [onClose]);

  return (
    <dialog
      ref={ref}
      closedby="any"
      aria-labelledby={labelledBy}
      className={`w-[calc(100%-2rem)] ${maxWidth} rounded-2xl bg-white dark:bg-[#252b37] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-600/80 shadow-2xl p-0 backdrop:bg-slate-900/65`}
    >
      {open ? children : null}
    </dialog>
  );
}

export function SavedPapersModal({
  open,
  onClose,
  documents,
  activeDocId,
  onSelectDoc,
  onCreateNew,
  onDeleteDoc,
}) {
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  return (
    <NativeDialog open={open} onClose={onClose} labelledBy="saved-papers-title" maxWidth="max-w-2xl">
      <div className="flex flex-col max-h-[85vh]">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FolderOpen className="w-5 h-5 text-brand-600 dark:text-brand-400" />
            <h1 id="saved-papers-title" className="text-base font-bold">
              Saved Question Papers
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <AuroraButton
              type="button"
              onClick={() => {
                onClose();
                onCreateNew();
              }}
              size="xs"
              hueOffset={2}
            >
              <Plus className="w-3.5 h-3.5" />
              New Paper
            </AuroraButton>
            <button
              type="button"
              onClick={onClose}
              autoFocus
              aria-label="Close saved papers dialog"
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 overflow-y-auto space-y-2.5">
          {(!documents || documents.length === 0) ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-8">
              No saved question papers yet. Create one using any university template!
            </p>
          ) : (
            documents.map((doc) => {
              const isCurrent = doc.id === activeDocId;
              const tmpl = TEMPLATE_DEFINITIONS.find((t) => t.id === doc.template_id);
              return (
                <div
                  key={doc.id}
                  className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 transition-colors ${
                    isCurrent
                      ? 'border-brand-500 bg-brand-50/40 dark:bg-brand-900/20'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {doc.title}
                      </p>
                      {isCurrent && (
                        <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-brand-600 text-white">
                          Active
                        </span>
                      )}
                      <span className="px-2 py-0.5 text-[10px] font-semibold rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {tmpl?.name || doc.template_id}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {[doc.subject_code, doc.subject_name].filter(Boolean).join(' • ') || 'No course details'}
                      {' • '}Updated {new Date(doc.updated_at).toLocaleString()}
                      {' • '}v{doc.version}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {!isCurrent && (
                      <AuroraButton
                        type="button"
                        size="xs"
                        hueOffset={3}
                        onClick={() => {
                          onSelectDoc(doc.id);
                          onClose();
                        }}
                      >
                        Open
                      </AuroraButton>
                    )}

                    {confirmDeleteId === doc.id ? (
                      <div className="flex items-center gap-1.5">
                        <AuroraButton
                          type="button"
                          variant="secondary"
                          tone="rose"
                          size="xs"
                          hueOffset={5}
                          onClick={() => {
                            onDeleteDoc(doc.id);
                            setConfirmDeleteId(null);
                          }}
                        >
                          Confirm
                        </AuroraButton>
                        <AuroraButton
                          type="button"
                          variant="secondary"
                          size="xs"
                          hueOffset={0}
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          Cancel
                        </AuroraButton>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(doc.id)}
                        title="Delete question paper"
                        aria-label={`Delete ${doc.title}`}
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </NativeDialog>
  );
}

export function TemplatePickerModal({
  open,
  onClose,
  currentTemplateId,
  currentMetadata,
  onApplyTemplate,
  mode = 'replace', // 'replace' | 'new'
}) {
  const [selectedId, setSelectedId] = useState(currentTemplateId || 'vtu_cbcs');
  const [customMeta, setCustomMeta] = useState(() => ({
    ...TEMPLATE_DEFINITIONS[0].defaultMetadata,
    ...(currentMetadata || {}),
  }));

  useEffect(() => {
    if (open) {
      const tmpl =
        TEMPLATE_DEFINITIONS.find((t) => t.id === (currentTemplateId || 'vtu_cbcs')) ||
        TEMPLATE_DEFINITIONS[0];
      setSelectedId(tmpl.id);
      setCustomMeta({ ...tmpl.defaultMetadata, ...(currentMetadata || {}) });
    }
  }, [open, currentTemplateId, currentMetadata]);

  const handleChooseCard = (tmpl) => {
    setSelectedId(tmpl.id);
    setCustomMeta((prev) => ({
      ...tmpl.defaultMetadata,
      subject_code: prev.subject_code || tmpl.defaultMetadata.subject_code,
      subject_name: prev.subject_name || tmpl.defaultMetadata.subject_name,
      college_name: prev.college_name || tmpl.defaultMetadata.college_name,
      department: prev.department || tmpl.defaultMetadata.department,
      semester: prev.semester || tmpl.defaultMetadata.semester,
      academic_year: prev.academic_year || tmpl.defaultMetadata.academic_year,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onApplyTemplate(selectedId, customMeta, mode);
    onClose();
  };

  return (
    <NativeDialog open={open} onClose={onClose} labelledBy="template-picker-title" maxWidth="max-w-4xl">
      <form onSubmit={handleSubmit} className="flex flex-col max-h-[88vh]">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <LayoutTemplate className="w-5 h-5 text-brand-600 dark:text-brand-400" />
            <div>
              <h1 id="template-picker-title" className="text-base font-bold">
                {mode === 'new' ? 'Create New Question Paper from Template' : 'Select & Customize Editable Template'}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Customize institution, course, and exam headers below — every section remains fully editable in the canvas.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            autoFocus
            aria-label="Close template modal"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {/* Template Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {TEMPLATE_DEFINITIONS.map((tmpl) => {
              const active = tmpl.id === selectedId;
              return (
                <button
                  key={tmpl.id}
                  type="button"
                  onClick={() => handleChooseCard(tmpl)}
                  className={`text-left rounded-xl border p-3.5 transition-all ${
                    active
                      ? 'border-brand-600 bg-brand-50/60 dark:bg-brand-900/25 ring-2 ring-brand-500/30'
                      : 'border-slate-200 dark:border-slate-800 hover:border-brand-300 dark:hover:border-brand-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      {tmpl.name}
                    </span>
                    {active && <Check className="w-4 h-4 text-brand-600 shrink-0" />}
                  </div>
                  <span className="inline-block mt-1 px-2 py-0.5 text-[10px] font-semibold rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {tmpl.badge}
                  </span>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                    {tmpl.description}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Pre-Fill Editable Header Fields */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Customize Template Details (100% Editable Later)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  College / University Name
                </label>
                <input
                  type="text"
                  value={customMeta.college_name || ''}
                  onChange={(e) => setCustomMeta((m) => ({ ...m, college_name: e.target.value }))}
                  className="input-field py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Exam Title / Scheme
                </label>
                <input
                  type="text"
                  value={customMeta.exam_title || ''}
                  onChange={(e) => setCustomMeta((m) => ({ ...m, exam_title: e.target.value }))}
                  className="input-field py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Department / Branch
                </label>
                <input
                  type="text"
                  value={customMeta.department || ''}
                  onChange={(e) => setCustomMeta((m) => ({ ...m, department: e.target.value }))}
                  className="input-field py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Subject Code
                </label>
                <input
                  type="text"
                  value={customMeta.subject_code || ''}
                  onChange={(e) => setCustomMeta((m) => ({ ...m, subject_code: e.target.value }))}
                  className="input-field py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Subject Name
                </label>
                <input
                  type="text"
                  value={customMeta.subject_name || ''}
                  onChange={(e) => setCustomMeta((m) => ({ ...m, subject_name: e.target.value }))}
                  className="input-field py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Semester & Academic Year
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    placeholder="Sem"
                    value={customMeta.semester || ''}
                    onChange={(e) => setCustomMeta((m) => ({ ...m, semester: e.target.value }))}
                    className="input-field py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Year"
                    value={customMeta.academic_year || ''}
                    onChange={(e) => setCustomMeta((m) => ({ ...m, academic_year: e.target.value }))}
                    className="input-field py-1.5 text-xs w-24"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Duration
                </label>
                <input
                  type="text"
                  value={customMeta.duration || ''}
                  onChange={(e) => setCustomMeta((m) => ({ ...m, duration: e.target.value }))}
                  className="input-field py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Maximum Marks
                </label>
                <input
                  type="text"
                  value={customMeta.max_marks || ''}
                  onChange={(e) => setCustomMeta((m) => ({ ...m, max_marks: e.target.value }))}
                  className="input-field py-1.5 text-xs"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
          <AuroraButton type="button" variant="secondary" size="sm" hueOffset={5} onClick={onClose}>
            Cancel
          </AuroraButton>
          <AuroraButton type="submit" size="sm" hueOffset={2}>
            {mode === 'new' ? 'Create Question Paper' : 'Apply Selected Template'}
          </AuroraButton>
        </div>
      </form>
    </NativeDialog>
  );
}

export function PaperSettingsModal({
  open,
  onClose,
  metadata,
  formatting,
  onChangeMetadata,
  onChangeFormatting,
}) {
  return (
    <NativeDialog open={open} onClose={onClose} labelledBy="page-setup-title" maxWidth="max-w-xl">
      <div className="flex flex-col max-h-[85vh]">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5 text-brand-600 dark:text-brand-400" />
            <h1 id="page-setup-title" className="text-base font-bold">
              A4 Page Setup, Headers, Footers & Borders
            </h1>
          </div>
          <button
            type="button"
            onClick={onClose}
            autoFocus
            aria-label="Close page setup"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                Paper Typography
              </label>
              <select
                value={formatting.font_family}
                onChange={(e) => onChangeFormatting({ ...formatting, font_family: e.target.value })}
                className="input-field py-2 text-xs"
              >
                <option value="serif">Academic Serif (Times New Roman)</option>
                <option value="sans">Modern Sans-Serif (Clean)</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                Base Font Size (pt)
              </label>
              <select
                value={formatting.base_font_size}
                onChange={(e) =>
                  onChangeFormatting({ ...formatting, base_font_size: Number(e.target.value) })
                }
                className="input-field py-2 text-xs"
              >
                {[9, 10, 11, 12, 13, 14].map((sz) => (
                  <option key={sz} value={sz}>
                    {sz} pt
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                A4 Outer Page Border
              </label>
              <select
                value={formatting.page_border ? formatting.border_style || 'single' : 'none'}
                onChange={(e) => {
                  const val = e.target.value;
                  onChangeFormatting({
                    ...formatting,
                    page_border: val !== 'none',
                    border_style: val === 'none' ? 'single' : val,
                  });
                }}
                className="input-field py-2 text-xs"
              >
                <option value="none">No Outer Border</option>
                <option value="single">Single Crisp Border</option>
                <option value="double">Double Academic Border</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                Page Margins (mm): {formatting.margin_mm} mm
              </label>
              <input
                type="range"
                min="8"
                max="24"
                value={formatting.margin_mm}
                onChange={(e) =>
                  onChangeFormatting({ ...formatting, margin_mm: Number(e.target.value) })
                }
                className="w-full accent-brand-600 mt-2"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(formatting.table_borders)}
              onChange={(e) =>
                onChangeFormatting({ ...formatting, table_borders: e.target.checked })
              }
              className="rounded border-slate-300 text-brand-600"
            />
            <span className="font-medium text-slate-700 dark:text-slate-200">
              Show Table Cell Grid Borders
            </span>
          </label>

          <hr className="border-slate-200 dark:border-slate-800" />

          <div className="space-y-3">
            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                Running PDF Top Header (printed on each page)
              </label>
              <input
                type="text"
                value={metadata.header_text || ''}
                onChange={(e) => onChangeMetadata({ ...metadata, header_text: e.target.value })}
                placeholder="e.g., BCS304 - Data Structures Model Paper"
                className="input-field py-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Running Footer Left
                </label>
                <input
                  type="text"
                  value={metadata.footer_left || ''}
                  onChange={(e) => onChangeMetadata({ ...metadata, footer_left: e.target.value })}
                  placeholder="e.g., Dept. of CSE"
                  className="input-field py-2 text-xs"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Running Footer Right
                </label>
                <input
                  type="text"
                  value={metadata.footer_right || ''}
                  onChange={(e) => onChangeMetadata({ ...metadata, footer_right: e.target.value })}
                  placeholder="e.g., Confidential"
                  className="input-field py-2 text-xs"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(metadata.show_page_numbers)}
                onChange={(e) =>
                  onChangeMetadata({ ...metadata, show_page_numbers: e.target.checked })
                }
                className="rounded border-slate-300 text-brand-600"
              />
              <span className="font-medium text-slate-700 dark:text-slate-200">
                Include Automatic Page Numbers (Page 01 of NN) in PDF
              </span>
            </label>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <AuroraButton type="button" size="sm" hueOffset={3} onClick={onClose}>
            Done
          </AuroraButton>
        </div>
      </div>
    </NativeDialog>
  );
}

export function MobileQuestionsDrawer({ open, onClose, children }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const onCloseEvt = () => {
      dialog.returnValue = '';
      onClose();
    };
    dialog.addEventListener('close', onCloseEvt);

    let pressedOutside = false;
    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const onPointerDown = (e) => {
      if (!('closedBy' in HTMLDialogElement.prototype)) pressedOutside = isOutside(e);
    };
    const onPointerUp = (e) => {
      if (!('closedBy' in HTMLDialogElement.prototype) && pressedOutside && isOutside(e)) {
        dialog.close();
      }
    };
    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);

    return () => {
      dialog.removeEventListener('close', onCloseEvt);
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, [onClose]);

  return (
    <dialog
      ref={ref}
      closedby="any"
      aria-label="Analyzed Questions Drawer"
      className="fixed inset-y-0 right-0 ml-auto mr-0 my-0 h-[100dvh] max-h-none w-[min(92vw,390px)] rounded-none rounded-l-2xl bg-white dark:bg-[#242a36] border-l border-slate-200 dark:border-slate-700/80 p-0 shadow-2xl"
    >
      {open ? children : null}
    </dialog>
  );
}
