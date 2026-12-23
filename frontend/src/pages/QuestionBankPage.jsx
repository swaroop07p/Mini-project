import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookMarked,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { getErrorMessage, questionBankApi } from '../services/api';
import { BLOOM_LEVELS } from '../utils/bloom';
import { BloomBadge } from '../components/BloomBadge';
import AuroraButton from '../components/AuroraButton';

export default function QuestionBankPage() {
  const { capabilities } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [filterBranch, setFilterBranch] = useState('');
  const [filterBloom, setFilterBloom] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Add form
  const [showAdd, setShowAdd] = useState(false);
  const [newText, setNewText] = useState('');
  const [newBranch, setNewBranch] = useState('CSE');
  const [newSubject, setNewSubject] = useState('Data Structures & Algorithms');
  const [newTopic, setNewTopic] = useState('');
  const [newBloom, setNewBloom] = useState('');
  const [newMarks, setNewMarks] = useState('10');
  const [newTags, setNewTags] = useState('');
  const [creating, setCreating] = useState(false);

  const taxonomy = capabilities?.engineering_taxonomy || {};
  const branches = capabilities?.engineering_branches || [];

  const fetchBank = async () => {
    setLoading(true);
    try {
      const data = await questionBankApi.list({
        branch: filterBranch || undefined,
        bloom_level: filterBloom ? Number(filterBloom) : undefined,
      });
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBank();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterBranch, filterBloom]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (newText.trim().length < 5) {
      setError('Question must be at least 5 characters.');
      return;
    }
    setError('');
    setCreating(true);
    try {
      await questionBankApi.create({
        question_text: newText.trim(),
        branch: newBranch,
        subject: newSubject,
        topic: newTopic.trim() || undefined,
        bloom_level: newBloom ? Number(newBloom) : null,
        marks: newMarks ? Number(newMarks) : 10,
        tags: newTags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      });
      setNewText('');
      setNewTopic('');
      setNewTags('');
      setShowAdd(false);
      await fetchBank();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await questionBankApi.remove(id);
      setItems((prev) => prev.filter((q) => q.id !== id));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const filteredItems = items.filter((item) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.question_text.toLowerCase().includes(q) ||
      (item.subject || '').toLowerCase().includes(q) ||
      (item.topic || '').toLowerCase().includes(q) ||
      (item.tags || []).some((t) => t.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="page-banner flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center text-white shadow-glow shrink-0">
            <BookMarked className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Curated Question Bank
            </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Store, tag, and organize engineering questions for Assessment Blueprint Optimisation and paper reuse.
          </p>
          </div>
        </div>

        <AuroraButton
          type="button"
          onClick={() => setShowAdd((prev) => !prev)}
          size="md"
          hueOffset={1}
        >
          <Plus className="w-4 h-4" />
          {showAdd ? 'Close Form' : 'Add Question'}
        </AuroraButton>
      </div>

      {error && (
        <div role="alert" className="flex items-center gap-2 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs border border-rose-200 dark:border-rose-800">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {showAdd && (
        <form onSubmit={handleCreate} className="surface-card p-6 space-y-4 animate-fadeIn">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Add Question to Personal Bank (Leave Bloom Level on Auto-Classify to infer via ML)
          </h2>
          <div>
            <label className="block text-xs font-semibold mb-1">Question Text *</label>
            <textarea
              rows={3}
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              className="input-field"
              placeholder="Enter question..."
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Branch</label>
              <select
                value={newBranch}
                onChange={(e) => {
                  const b = e.target.value;
                  setNewBranch(b);
                  const first = Object.keys(taxonomy[b]?.subjects || {})[0];
                  if (first) setNewSubject(first);
                }}
                className="input-field"
              >
                {branches.map((b) => (
                  <option key={b.code} value={b.code}>{b.code}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Subject</label>
              <select value={newSubject} onChange={(e) => setNewSubject(e.target.value)} className="input-field">
                {Object.keys(taxonomy[newBranch]?.subjects || {}).map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Bloom Level</label>
              <select value={newBloom} onChange={(e) => setNewBloom(e.target.value)} className="input-field">
                <option value="">Auto-Classify with ML</option>
                {BLOOM_LEVELS.map((b) => (
                  <option key={b.level} value={b.level}>
                    {b.short} · {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Marks</label>
              <input
                type="number"
                min="1"
                step="0.5"
                value={newMarks}
                onChange={(e) => setNewMarks(e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Syllabus Topic (Optional)</label>
              <input
                type="text"
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value)}
                placeholder="Leave blank to auto-detect topic"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Tags (comma-separated)</label>
              <input
                type="text"
                value={newTags}
                onChange={(e) => setNewTags(e.target.value)}
                placeholder="e.g., module-2, unit-test, important"
                className="input-field"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <AuroraButton type="button" variant="secondary" size="sm" hueOffset={5} onClick={() => setShowAdd(false)}>
              Cancel
            </AuroraButton>
            <AuroraButton type="submit" disabled={creating} size="sm" hueOffset={2}>
              {creating ? 'Saving...' : 'Save Question'}
            </AuroraButton>
          </div>
        </form>
      )}

      {/* Search & Filter Controls */}
      <div className="surface-card p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search question text, topic, or tags..."
            className="input-field pl-9 py-2 text-xs"
          />
        </div>
        <select
          value={filterBranch}
          onChange={(e) => setFilterBranch(e.target.value)}
          className="input-field w-40 py-2 text-xs"
          aria-label="Filter by branch"
        >
          <option value="">All Branches</option>
          {branches.map((b) => (
            <option key={b.code} value={b.code}>{b.code}</option>
          ))}
        </select>
        <select
          value={filterBloom}
          onChange={(e) => setFilterBloom(e.target.value)}
          className="input-field w-44 py-2 text-xs"
          aria-label="Filter by Bloom level"
        >
          <option value="">All Bloom Levels</option>
          {BLOOM_LEVELS.map((b) => (
            <option key={b.level} value={b.level}>{b.short} · {b.name}</option>
          ))}
        </select>
      </div>

      {/* Question Cards */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 surface-card animate-pulse" />
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="surface-card p-10 text-center space-y-2">
          <BookMarked className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            No questions in your Question Bank matching these filters
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Add questions above, or save results from Single Question Analyzer and Cognitive Lab.
          </p>
        </div>
      ) : (
        <div className="space-y-3 cv-auto">
          {filteredItems.map((q) => (
            <div key={q.id} className="surface-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <BloomBadge level={q.bloom_level} name={q.bloom_name} size="sm" />
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                    {q.branch}
                  </span>
                  <span className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                    {q.subject}
                  </span>
                  <span className="text-[11px] font-mono text-slate-500">
                    · {q.marks} Marks · source: {q.source}
                  </span>
                </div>
                <p className="text-sm text-slate-800 dark:text-slate-100">{q.question_text}</p>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                  <span>Topic: {q.topic}</span>
                  {(q.tags || []).map((t) => (
                    <span key={t} className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                      #{t}
                    </span>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleDelete(q.id)}
                className="p-2.5 rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 self-end sm:self-center shrink-0"
                aria-label="Delete question"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
