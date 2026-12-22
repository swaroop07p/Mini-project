import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import {
  ScrollText,
  FolderOpen,
  LayoutTemplate,
  SlidersHorizontal,
  Download,
  Printer,
  Cloud,
  CloudOff,
  Loader2,
  Sparkles,
  Plus,
  RefreshCw,
  PanelLeft,
  PanelTop,
  FilePlus2,
  FileMinus2,
} from 'lucide-react';
import api, { paperStudioApi } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { buildStudioExtensions } from '../utils/tiptapExtensions';
import {
  getTemplateById,
  insertAnalyzedQuestion,
  appendSpecialRowToTable,
  autoNumberQuestions,
  getPageStats,
  addPageAtBottom,
  deleteCurrentPage,
  adjustSelectedColumnWidth,
  resetTableColumnWidths,
} from '../utils/paperTemplates';
import StudioToolbar from '../components/paper-studio/StudioToolbar';
import AnalyzedQuestionsPanel from '../components/paper-studio/AnalyzedQuestionsPanel';
import {
  SavedPapersModal,
  TemplatePickerModal,
  PaperSettingsModal,
  MobileQuestionsDrawer,
} from '../components/paper-studio/StudioModals';

const ACTIVE_DOC_KEY_PREFIX = 'qis_paper_studio_active_doc_v1_';
const DRAFT_KEY_PREFIX = 'qis_paper_studio_draft_v1_';

function getActiveDocStorageKey(userId) {
  return `${ACTIVE_DOC_KEY_PREFIX}${userId || 'teacher'}`;
}

function getDraftStorageKey(userId, docId) {
  return `${DRAFT_KEY_PREFIX}${userId || 'teacher'}_${docId}`;
}

export default function PaperStudioPage() {
  const { user } = useAuth();
  const userId = user?.user_id || user?.email || 'teacher';

  // Document State
  const [documents, setDocuments] = useState([]);
  const [activeDocId, setActiveDocId] = useState(null);
  const [docVersion, setDocVersion] = useState(1);
  const [title, setTitle] = useState('Model Question Paper');
  const [templateId, setTemplateId] = useState('vtu_cbcs');
  const [metadata, setMetadata] = useState(() => getTemplateById('vtu_cbcs').defaultMetadata);
  const [formatting, setFormatting] = useState(() => getTemplateById('vtu_cbcs').defaultFormatting);
  const [contentHtml, setContentHtml] = useState(() => getTemplateById('vtu_cbcs').buildHtml());

  // Studio Status & UI State
  const [loadingWorkspace, setLoadingWorkspace] = useState(true);
  const [saveStatus, setSaveStatus] = useState('saved'); // 'saved' | 'dirty' | 'saving' | 'error'
  const [lastSavedAt, setLastSavedAt] = useState(null);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [bannerMsg, setBannerMsg] = useState('');

  // Modals & Drawers
  const [savedModalOpen, setSavedModalOpen] = useState(false);
  const [templateModalMode, setTemplateModalMode] = useState(null); // null | 'replace' | 'new'
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);

  // Analyzed Questions Panel State
  const [analyzedItems, setAnalyzedItems] = useState([]);
  const [analyzedLoading, setAnalyzedLoading] = useState(false);
  const [analyzedError, setAnalyzedError] = useState('');

  // Toolbar layout dock ('vertical' left rail vs 'horizontal' top bar)
  const [toolbarLayout, setToolbarLayout] = useState(() => {
    try {
      return localStorage.getItem('qis_paper_studio_toolbar_layout_v1') || 'vertical';
    } catch {
      return 'vertical';
    }
  });
  const [selectionTick, setSelectionTick] = useState(0);

  // Refs for debounced autosave & unload/unmount flush
  const hydratedRef = useRef(false);
  const suppressDirtyRef = useRef(false);
  const dirtyRef = useRef(false);
  const saveTimerRef = useRef(null);
  const latestStateRef = useRef(null);
  const bottomPageBarRef = useRef(null);

  const extensions = useMemo(() => buildStudioExtensions(), []);

  const editor = useEditor({
    extensions,
    content: contentHtml,
    editorProps: {
      attributes: {
        'aria-label': 'Question paper A4 document editor',
      },
    },
    onSelectionUpdate: () => {
      setSelectionTick((t) => t + 1);
    },
    onUpdate: ({ editor: ed }) => {
      setSelectionTick((t) => t + 1);
      if (suppressDirtyRef.current || !hydratedRef.current) return;
      const html = ed.getHTML();
      setContentHtml(html);
    },
  });

  const handleToggleToolbarLayout = useCallback(() => {
    setToolbarLayout((prev) => {
      const next = prev === 'vertical' ? 'horizontal' : 'vertical';
      try {
        localStorage.setItem('qis_paper_studio_toolbar_layout_v1', next);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const pageStats = useMemo(() => getPageStats(editor), [editor, selectionTick, contentHtml]);

  const handleAddPageAtBottom = useCallback(() => {
    if (!editor) return;
    addPageAtBottom(editor);
    setTimeout(() => {
      bottomPageBarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
  }, [editor]);

  const handleDeleteCurrentPage = useCallback(() => {
    if (!editor) return;
    const res = deleteCurrentPage(editor);
    if (!res.deleted && res.reason) {
      setBannerMsg(res.reason);
    }
  }, [editor]);

  // Keep latest state snapshot synced in ref for debounce + unmount/unload flush
  useEffect(() => {
    latestStateRef.current = {
      activeDocId,
      title,
      templateId,
      contentHtml,
      metadata,
      formatting,
    };
  }, [activeDocId, title, templateId, contentHtml, metadata, formatting]);

  const applyDocumentToWorkspace = useCallback(
    (doc) => {
      suppressDirtyRef.current = true;
      const tmpl = getTemplateById(doc.template_id);
      const nextMeta = { ...tmpl.defaultMetadata, ...(doc.metadata || {}) };
      const nextFmt = { ...tmpl.defaultFormatting, ...(doc.formatting || {}) };
      const nextHtml = doc.content_html || tmpl.buildHtml(nextMeta);

      setActiveDocId(doc.id);
      setDocVersion(doc.version || 1);
      setTitle(doc.title || 'Untitled Question Paper');
      setTemplateId(doc.template_id || 'vtu_cbcs');
      setMetadata(nextMeta);
      setFormatting(nextFmt);
      setContentHtml(nextHtml);
      setLastSavedAt(doc.updated_at || null);
      setSaveStatus('saved');
      dirtyRef.current = false;

      try {
        localStorage.setItem(getActiveDocStorageKey(userId), doc.id);
      } catch {
        // Ignore storage quota issues
      }

      if (editor) {
        editor.commands.setContent(nextHtml, false);
      }

      setTimeout(() => {
        suppressDirtyRef.current = false;
      }, 40);
    },
    [editor, userId]
  );

  // Save directly to MongoDB via API
  const persistNow = useCallback(async (overridePayload = null) => {
    const snap = overridePayload || latestStateRef.current;
    if (!snap || !snap.activeDocId) return null;

    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }

    setSaveStatus('saving');
    try {
      const updated = await paperStudioApi.updateDocument(snap.activeDocId, {
        title: (snap.title || 'Untitled Question Paper').trim() || 'Untitled Question Paper',
        template_id: snap.templateId,
        content_html: snap.contentHtml,
        metadata: snap.metadata,
        formatting: snap.formatting,
      });

      dirtyRef.current = false;
      setSaveStatus('saved');
      setDocVersion(updated.version);
      setLastSavedAt(updated.updated_at);
      setDocuments((prev) => {
        const exists = prev.some((d) => d.id === updated.id);
        const summary = {
          id: updated.id,
          title: updated.title,
          template_id: updated.template_id,
          version: updated.version,
          created_at: updated.created_at,
          updated_at: updated.updated_at,
          subject_name: updated.metadata?.subject_name || '',
          subject_code: updated.metadata?.subject_code || '',
        };
        if (!exists) return [summary, ...prev];
        return [summary, ...prev.filter((d) => d.id !== updated.id)];
      });

      try {
        localStorage.removeItem(getDraftStorageKey(userId, snap.activeDocId));
      } catch {
        // ignore
      }
      return updated;
    } catch {
      setSaveStatus('error');
      return null;
    }
  }, [userId]);

  // Trigger debounced autosave whenever editable fields change after hydration
  useEffect(() => {
    if (!hydratedRef.current || suppressDirtyRef.current || !activeDocId) return;

    dirtyRef.current = true;
    setSaveStatus('dirty');

    // Temporary emergency browser recovery snapshot alongside MongoDB autosave
    try {
      localStorage.setItem(
        getDraftStorageKey(userId, activeDocId),
        JSON.stringify({
          title,
          templateId,
          contentHtml,
          metadata,
          formatting,
          draftSavedAt: new Date().toISOString(),
        })
      );
    } catch {
      // ignore
    }

    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      persistNow();
    }, 1100);

    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [title, templateId, contentHtml, metadata, formatting, activeDocId, userId, persistNow]);

  // Flush pending changes on page unmount (route navigation) or tab hide/close
  useEffect(() => {
    const flushKeepalive = () => {
      if (!dirtyRef.current || !latestStateRef.current?.activeDocId) return;
      const snap = latestStateRef.current;
      const token = localStorage.getItem('qis_token');
      const base = (api.defaults?.baseURL || import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
      if (!token) return;
      try {
        fetch(`${base}/paper-studio/documents/${snap.activeDocId}`, {
          method: 'PUT',
          keepalive: true,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            title: (snap.title || 'Untitled Question Paper').trim(),
            template_id: snap.templateId,
            content_html: snap.contentHtml,
            metadata: snap.metadata,
            formatting: snap.formatting,
          }),
        });
      } catch {
        // Fallback already buffered in localStorage recovery
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushKeepalive();
      }
    };

    window.addEventListener('beforeunload', flushKeepalive);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.removeEventListener('beforeunload', flushKeepalive);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      if (dirtyRef.current && latestStateRef.current?.activeDocId) {
        persistNow(latestStateRef.current);
      }
    };
  }, [persistNow]);

  // Load analyzed questions from existing backend classification/feedback store
  const refreshAnalyzedQuestions = useCallback(async () => {
    setAnalyzedLoading(true);
    setAnalyzedError('');
    try {
      const data = await paperStudioApi.getAnalyzedQuestions();
      setAnalyzedItems(data.items || []);
    } catch (err) {
      setAnalyzedError(err?.response?.data?.detail || 'Could not load analyzed questions.');
    } finally {
      setAnalyzedLoading(false);
    }
  }, []);

  // Initial Workspace Hydration (reopen latest document cleanly from MongoDB)
  useEffect(() => {
    let cancelled = false;
    async function bootstrapWorkspace() {
      setLoadingWorkspace(true);
      try {
        const [docsList] = await Promise.all([
          paperStudioApi.listDocuments(),
          refreshAnalyzedQuestions(),
        ]);
        if (cancelled) return;

        setDocuments(docsList || []);

        if (docsList && docsList.length > 0) {
          const rememberedId = localStorage.getItem(getActiveDocStorageKey(userId));
          const targetId = docsList.some((d) => d.id === rememberedId) ? rememberedId : docsList[0].id;
          const serverDoc = await paperStudioApi.getDocument(targetId);
          if (cancelled) return;

          // Check emergency recovery draft if strictly newer than MongoDB updated_at
          let docToLoad = serverDoc;
          let needsImmediateSync = false;
          try {
            const rawDraft = localStorage.getItem(getDraftStorageKey(userId, serverDoc.id));
            if (rawDraft) {
              const draft = JSON.parse(rawDraft);
              if (
                draft?.draftSavedAt &&
                new Date(draft.draftSavedAt).getTime() > new Date(serverDoc.updated_at).getTime() + 1500
              ) {
                docToLoad = {
                  ...serverDoc,
                  title: draft.title || serverDoc.title,
                  template_id: draft.templateId || serverDoc.template_id,
                  content_html: draft.contentHtml || serverDoc.content_html,
                  metadata: draft.metadata || serverDoc.metadata,
                  formatting: draft.formatting || serverDoc.formatting,
                };
                needsImmediateSync = true;
              } else {
                localStorage.removeItem(getDraftStorageKey(userId, serverDoc.id));
              }
            }
          } catch {
            // ignore corrupt draft
          }

          hydratedRef.current = true;
          applyDocumentToWorkspace(docToLoad);
          if (needsImmediateSync) {
            dirtyRef.current = true;
            persistNow({
              activeDocId: docToLoad.id,
              title: docToLoad.title,
              templateId: docToLoad.template_id,
              contentHtml: docToLoad.content_html,
              metadata: docToLoad.metadata,
              formatting: docToLoad.formatting,
            });
          }
        } else {
          // First-time teacher launch: create initial VTU CBCS paper in MongoDB
          const defaultTmpl = getTemplateById('vtu_cbcs');
          const created = await paperStudioApi.createDocument({
            title: `${defaultTmpl.defaultMetadata.subject_code} - ${defaultTmpl.defaultMetadata.subject_name}`,
            template_id: defaultTmpl.id,
            content_html: defaultTmpl.buildHtml(defaultTmpl.defaultMetadata),
            metadata: defaultTmpl.defaultMetadata,
            formatting: defaultTmpl.defaultFormatting,
          });
          if (cancelled) return;
          setDocuments([
            {
              id: created.id,
              title: created.title,
              template_id: created.template_id,
              version: created.version,
              created_at: created.created_at,
              updated_at: created.updated_at,
              subject_name: created.metadata?.subject_name || '',
              subject_code: created.metadata?.subject_code || '',
            },
          ]);
          hydratedRef.current = true;
          applyDocumentToWorkspace(created);
        }
      } catch (err) {
        if (!cancelled) {
          setBannerMsg(err?.response?.data?.detail || 'Workspace initialization failed. Working offline until reconnected.');
          hydratedRef.current = true;
        }
      } finally {
        if (!cancelled) setLoadingWorkspace(false);
      }
    }

    bootstrapWorkspace();
    return () => {
      cancelled = true;
    };
  }, [userId, applyDocumentToWorkspace, persistNow, refreshAnalyzedQuestions]);

  // Sync loaded HTML into editor when editor initializes slightly after data fetch
  useEffect(() => {
    if (editor && hydratedRef.current && contentHtml && editor.isEmpty) {
      suppressDirtyRef.current = true;
      editor.commands.setContent(contentHtml, false);
      setTimeout(() => {
        suppressDirtyRef.current = false;
      }, 30);
    }
  }, [editor, contentHtml]);

  const handleOpenSavedDoc = async (docId) => {
    if (dirtyRef.current && activeDocId) {
      await persistNow();
    }
    setLoadingWorkspace(true);
    try {
      const doc = await paperStudioApi.getDocument(docId);
      applyDocumentToWorkspace(doc);
    } catch {
      setBannerMsg('Failed to open selected question paper.');
    } finally {
      setLoadingWorkspace(false);
    }
  };

  const handleDeleteSavedDoc = async (docId) => {
    try {
      await paperStudioApi.deleteDocument(docId);
      try {
        localStorage.removeItem(getDraftStorageKey(userId, docId));
      } catch {
        // ignore
      }
      const remaining = documents.filter((d) => d.id !== docId);
      setDocuments(remaining);

      if (docId === activeDocId) {
        if (remaining.length > 0) {
          await handleOpenSavedDoc(remaining[0].id);
        } else {
          const blankTmpl = getTemplateById('blank');
          const created = await paperStudioApi.createDocument({
            title: 'Untitled Question Paper',
            template_id: 'blank',
            content_html: blankTmpl.buildHtml(blankTmpl.defaultMetadata),
            metadata: blankTmpl.defaultMetadata,
            formatting: blankTmpl.defaultFormatting,
          });
          setDocuments([
            {
              id: created.id,
              title: created.title,
              template_id: created.template_id,
              version: created.version,
              created_at: created.created_at,
              updated_at: created.updated_at,
              subject_name: '',
              subject_code: '',
            },
          ]);
          applyDocumentToWorkspace(created);
        }
      }
    } catch {
      setBannerMsg('Could not delete document.');
    }
  };

  const handleApplyTemplate = async (selectedTmplId, customMeta, mode) => {
    const tmpl = getTemplateById(selectedTmplId);
    const mergedMeta = { ...tmpl.defaultMetadata, ...customMeta };
    const newHtml = tmpl.buildHtml(mergedMeta);
    const suggestedTitle =
      [mergedMeta.subject_code, mergedMeta.subject_name].filter(Boolean).join(' - ') ||
      tmpl.name;

    if (mode === 'new') {
      if (dirtyRef.current && activeDocId) {
        await persistNow();
      }
      setLoadingWorkspace(true);
      try {
        const created = await paperStudioApi.createDocument({
          title: suggestedTitle,
          template_id: tmpl.id,
          content_html: newHtml,
          metadata: mergedMeta,
          formatting: tmpl.defaultFormatting,
        });
        setDocuments((prev) => [
          {
            id: created.id,
            title: created.title,
            template_id: created.template_id,
            version: created.version,
            created_at: created.created_at,
            updated_at: created.updated_at,
            subject_name: created.metadata?.subject_name || '',
            subject_code: created.metadata?.subject_code || '',
          },
          ...prev,
        ]);
        applyDocumentToWorkspace(created);
      } catch {
        setBannerMsg('Failed to create new document.');
      } finally {
        setLoadingWorkspace(false);
      }
      return;
    }

    // Replace active document content & settings with customized template
    setTemplateId(tmpl.id);
    setMetadata(mergedMeta);
    setFormatting(tmpl.defaultFormatting);
    setTitle(suggestedTitle);
    setContentHtml(newHtml);
    if (editor) {
      editor.commands.setContent(newHtml, false);
    }
  };

  const handleInsertAnalyzed = (item, mode) => {
    if (!editor) return;
    insertAnalyzedQuestion(editor, item, mode);
    if (mobilePanelOpen) setMobilePanelOpen(false);
  };

  const handleDownloadPdf = async () => {
    setExportingPdf(true);
    setBannerMsg('');
    try {
      if (dirtyRef.current && activeDocId) {
        await persistNow();
      }
      const safeFilename = `${(title || 'question_paper').replace(/[^a-z0-9_-]+/gi, '_')}.pdf`;
      await paperStudioApi.downloadLivePdf(
        {
          title,
          template_id: templateId,
          content_html: editor ? editor.getHTML() : contentHtml,
          metadata,
          formatting,
        },
        safeFilename
      );
    } catch (err) {
      setBannerMsg(err?.response?.data?.detail || 'PDF export failed. Please try again.');
    } finally {
      setExportingPdf(false);
    }
  };

  // Word & Quick Paper Summary Stats
  const stats = useMemo(() => {
    const plain = contentHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const words = plain ? plain.split(' ').length : 0;
    const qMatches = plain.match(/\bQ\.?\s*\d+\b/gi) || [];
    return { words, questions: qMatches.length };
  }, [contentHtml]);

  return (
    <div className="space-y-2.5 animate-fadeIn max-w-full">
      {/* Compact Top Bar (keeps A4 sheet elevated cleanly in viewport) */}
      <header className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl px-3 py-2.5 shadow-sm space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Brand + Editable Document Title */}
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="w-8 h-8 rounded-lg bg-brand-600/10 dark:bg-brand-500/20 text-brand-700 dark:text-brand-300 flex items-center justify-center shrink-0">
              <ScrollText className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  aria-label="Question paper document title"
                  placeholder="Enter Question Paper Title..."
                  className="text-sm sm:text-base font-bold text-slate-900 dark:text-white bg-transparent border-b border-transparent hover:border-slate-300 focus:border-brand-500 focus:outline-none px-0.5 py-0.5 min-w-[160px] w-full max-w-sm"
                />
                {/* Autosave Status Pill */}
                <span
                  aria-live="polite"
                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${
                    saveStatus === 'saving'
                      ? 'bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300'
                      : saveStatus === 'error'
                      ? 'bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300'
                      : saveStatus === 'dirty'
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      : 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300'
                  }`}
                >
                  {saveStatus === 'saving' && (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin" />
                      Saving...
                    </>
                  )}
                  {saveStatus === 'dirty' && (
                    <>
                      <RefreshCw className="w-3 h-3" />
                      Unsaved edits
                    </>
                  )}
                  {saveStatus === 'saved' && (
                    <>
                      <Cloud className="w-3 h-3" />
                      Saved {lastSavedAt ? `• v${docVersion}` : ''}
                    </>
                  )}
                  {saveStatus === 'error' && (
                    <>
                      <CloudOff className="w-3 h-3" />
                      Save failed
                      <button
                        type="button"
                        onClick={() => persistNow()}
                        className="underline ml-1 font-bold"
                      >
                        Retry
                      </button>
                    </>
                  )}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2">
                <span>{getTemplateById(templateId).name}</span>
                <span>•</span>
                <span className="tabular-nums">Page {pageStats.currentPage}/{pageStats.totalPages}</span>
                <span>•</span>
                <span className="tabular-nums">{stats.words} words</span>
                <span>•</span>
                <span className="tabular-nums">{stats.questions} Q-blocks</span>
              </p>
            </div>
          </div>

          {/* Primary Actions + Vertical/Horizontal Toolbar Dock Toggle */}
          <div className="flex items-center flex-wrap gap-1.5">
            <button
              type="button"
              onClick={handleToggleToolbarLayout}
              title={
                toolbarLayout === 'vertical'
                  ? 'Move formatting tools to top horizontal bar'
                  : 'Dock formatting tools vertically on the left side'
              }
              className="hidden lg:inline-flex btn-secondary min-h-[34px] py-1 px-2.5 text-xs border-brand-200 dark:border-brand-800 text-brand-700 dark:text-brand-300"
            >
              {toolbarLayout === 'vertical' ? (
                <>
                  <PanelTop className="w-3.5 h-3.5" />
                  <span>Top Tools</span>
                </>
              ) : (
                <>
                  <PanelLeft className="w-3.5 h-3.5" />
                  <span>Left Tools</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setSavedModalOpen(true)}
              className="btn-secondary min-h-[34px] py-1 px-2.5 text-xs"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Papers ({documents.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setTemplateModalMode('new')}
              className="btn-secondary min-h-[34px] py-1 px-2.5 text-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">New Paper</span>
            </button>

            <button
              type="button"
              onClick={() => setTemplateModalMode('replace')}
              className="btn-secondary min-h-[34px] py-1 px-2.5 text-xs"
            >
              <LayoutTemplate className="w-3.5 h-3.5" />
              <span>Templates</span>
            </button>

            <button
              type="button"
              onClick={() => setSettingsModalOpen(true)}
              className="btn-secondary min-h-[34px] py-1 px-2.5 text-xs"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Page Setup</span>
            </button>

            <button
              type="button"
              onClick={() => setMobilePanelOpen(true)}
              className="lg:hidden btn-secondary min-h-[34px] py-1 px-2.5 text-xs border-brand-300 dark:border-brand-700 text-brand-700 dark:text-brand-300"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Questions ({analyzedItems.length})</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="btn-secondary min-h-[34px] py-1 px-2.5 text-xs hidden sm:inline-flex"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Print</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={exportingPdf}
              className="btn-primary min-h-[34px] py-1 px-3 text-xs"
            >
              {exportingPdf ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>{exportingPdf ? 'Generating...' : 'Export A4 PDF'}</span>
            </button>
          </div>
        </div>

        {bannerMsg && (
          <div className="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200 flex items-center justify-between gap-2">
            <span>{bannerMsg}</span>
            <button type="button" onClick={() => setBannerMsg('')} className="font-bold underline">
              Dismiss
            </button>
          </div>
        )}

        {/* Horizontal Toolbar: always shown on mobile/tablet (<lg), or on desktop when horizontal mode is selected */}
        <div className={toolbarLayout === 'vertical' ? 'lg:hidden' : 'block'}>
          <StudioToolbar
            editor={editor}
            formatting={formatting}
            onFormattingChange={setFormatting}
            onAddSpecialRow={(kind) => appendSpecialRowToTable(editor, kind)}
            onAutoNumber={() => autoNumberQuestions(editor)}
            onWidenCol={() => adjustSelectedColumnWidth(editor, 25)}
            onNarrowCol={() => adjustSelectedColumnWidth(editor, -25)}
            onResetTableCols={() => resetTableColumnWidths(editor)}
            onAddPageBottom={handleAddPageAtBottom}
            onDeleteCurrentPage={handleDeleteCurrentPage}
            pageStats={pageStats}
            layout="horizontal"
            onToggleLayout={handleToggleToolbarLayout}
          />
        </div>
      </header>

      {/* Main Studio Workspace: Optional Left Vertical Tools + Middle A4 Paper Editor + Right Analyzed Questions */}
      <div
        className={`grid grid-cols-1 gap-3 items-start ${
          toolbarLayout === 'vertical'
            ? 'lg:grid-cols-[198px_minmax(0,1fr)_305px] xl:grid-cols-[212px_minmax(0,1fr)_345px]'
            : 'lg:grid-cols-[minmax(0,1fr)_325px] xl:grid-cols-[minmax(0,1fr)_360px]'
        }`}
      >
        {/* Left Vertical Docked Toolbar (Desktop) */}
        {toolbarLayout === 'vertical' && (
          <div className="hidden lg:block sticky top-16 max-h-[calc(100vh-5rem)] overflow-y-auto pr-0.5">
            <StudioToolbar
              editor={editor}
              formatting={formatting}
              onFormattingChange={setFormatting}
              onAddSpecialRow={(kind) => appendSpecialRowToTable(editor, kind)}
              onAutoNumber={() => autoNumberQuestions(editor)}
              onWidenCol={() => adjustSelectedColumnWidth(editor, 25)}
              onNarrowCol={() => adjustSelectedColumnWidth(editor, -25)}
              onResetTableCols={() => resetTableColumnWidths(editor)}
              onAddPageBottom={handleAddPageAtBottom}
              onDeleteCurrentPage={handleDeleteCurrentPage}
              pageStats={pageStats}
              layout="vertical"
              onToggleLayout={handleToggleToolbarLayout}
            />
          </div>
        )}

        {/* Desk Surface + Middle A4 Sheet Container + Bottom Page Controls */}
        <section
          aria-label="A4 Document Editor Canvas"
          className="bg-slate-200/70 dark:bg-slate-900/60 border border-slate-300/70 dark:border-slate-800 rounded-2xl p-2 sm:p-3 overflow-x-hidden min-h-[75vh] flex flex-col items-center"
        >
          {loadingWorkspace ? (
            <div className="py-24 flex flex-col items-center gap-3">
              <Loader2 className="w-7 h-7 animate-spin text-brand-600" />
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Restoring your question paper workspace...
              </p>
            </div>
          ) : (
            <>
              <div
                id="qp-printable-sheet"
                className={`qp-sheet ${
                  formatting.font_family === 'sans' ? 'qp-font-sans' : 'qp-font-serif'
                }`}
                style={{
                  padding: `clamp(14px, ${Math.max(8, Math.round(formatting.margin_mm * 0.85))}mm, ${formatting.margin_mm}mm)`,
                  fontSize: `${formatting.base_font_size}pt`,
                }}
              >
                {/* Running PDF Top Header Preview */}
                {metadata.header_text && (
                  <div
                    onClick={() => setSettingsModalOpen(true)}
                    title="Click to edit running header"
                    className="text-right text-[10px] text-slate-500 pb-1.5 mb-2 border-b border-slate-200 cursor-pointer hover:text-brand-600 font-sans"
                  >
                    {metadata.header_text}
                  </div>
                )}

                {/* Outer Border Frame + Editable Rich Text Surface */}
                <div
                  className={`qp-sheet-inner ${
                    formatting.page_border
                      ? formatting.border_style === 'double'
                        ? 'qp-border-double'
                        : 'qp-border-single'
                      : ''
                  }`}
                >
                  <div
                    className={`qp-editor-content ${
                      formatting.table_borders ? '' : 'qp-no-table-borders'
                    }`}
                  >
                    <EditorContent editor={editor} />
                  </div>
                </div>

                {/* Running Footer Preview */}
                {(metadata.footer_left || metadata.footer_right || metadata.show_page_numbers) && (
                  <div
                    onClick={() => setSettingsModalOpen(true)}
                    title="Click to edit footer & page numbers"
                    className="flex items-center justify-between text-[10px] text-slate-500 pt-2 mt-3 border-t border-slate-200 cursor-pointer hover:text-brand-600 font-sans"
                  >
                    <span>{metadata.footer_left || ''}</span>
                    <span>
                      {[
                        metadata.footer_right,
                        metadata.show_page_numbers
                          ? `Page ${String(pageStats.currentPage).padStart(2, '0')} of ${String(pageStats.totalPages).padStart(2, '0')} (auto in PDF)`
                          : '',
                      ]
                        .filter(Boolean)
                        .join('   |   ')}
                    </span>
                  </div>
                )}
              </div>

              {/* Bottom A4 Page Management Strip (+ Add A4 Page / Delete Current Page) */}
              <div
                ref={bottomPageBarRef}
                className="mt-4 flex flex-wrap items-center justify-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 shadow-sm print:hidden"
              >
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums px-1">
                  Page {pageStats.currentPage} of {pageStats.totalPages}
                </span>
                <span className="h-4 w-px bg-slate-200 dark:bg-slate-700" aria-hidden="true" />
                <button
                  type="button"
                  onClick={handleAddPageAtBottom}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold transition-colors"
                >
                  <FilePlus2 className="w-3.5 h-3.5" />
                  <span>+ Add A4 Page</span>
                </button>
                <button
                  type="button"
                  onClick={handleDeleteCurrentPage}
                  disabled={pageStats.totalPages <= 1}
                  title={
                    pageStats.totalPages <= 1
                      ? 'At least one A4 page must remain'
                      : `Delete active page (Page ${pageStats.currentPage})`
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-900/20 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/40 text-xs font-semibold transition-colors disabled:opacity-40 disabled:pointer-events-none"
                >
                  <FileMinus2 className="w-3.5 h-3.5" />
                  <span>Delete Page {pageStats.currentPage}</span>
                </button>
              </div>
            </>
          )}
        </section>

        {/* Desktop Right-Side Analyzed Questions Panel (sticky) */}
        <div className="hidden lg:block sticky top-16 h-[calc(100vh-5.2rem)] rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
          <AnalyzedQuestionsPanel
            items={analyzedItems}
            loading={analyzedLoading}
            error={analyzedError}
            onRefresh={refreshAnalyzedQuestions}
            onInsertQuestion={handleInsertAnalyzed}
          />
        </div>
      </div>

      {/* Tablet/Mobile Slide-Over Drawer for Analyzed Questions */}
      <MobileQuestionsDrawer open={mobilePanelOpen} onClose={() => setMobilePanelOpen(false)}>
        <AnalyzedQuestionsPanel
          items={analyzedItems}
          loading={analyzedLoading}
          error={analyzedError}
          onRefresh={refreshAnalyzedQuestions}
          onInsertQuestion={handleInsertAnalyzed}
          onCloseDrawer={() => setMobilePanelOpen(false)}
          isDrawer
        />
      </MobileQuestionsDrawer>

      {/* Dialogs */}
      <SavedPapersModal
        open={savedModalOpen}
        onClose={() => setSavedModalOpen(false)}
        documents={documents}
        activeDocId={activeDocId}
        onSelectDoc={handleOpenSavedDoc}
        onCreateNew={() => setTemplateModalMode('new')}
        onDeleteDoc={handleDeleteSavedDoc}
      />

      <TemplatePickerModal
        open={Boolean(templateModalMode)}
        onClose={() => setTemplateModalMode(null)}
        currentTemplateId={templateId}
        currentMetadata={metadata}
        mode={templateModalMode || 'replace'}
        onApplyTemplate={handleApplyTemplate}
      />

      <PaperSettingsModal
        open={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
        metadata={metadata}
        formatting={formatting}
        onChangeMetadata={setMetadata}
        onChangeFormatting={setFormatting}
      />
    </div>
  );
}
