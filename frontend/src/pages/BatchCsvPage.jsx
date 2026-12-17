import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Download,
  FileSpreadsheet,
  Filter,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { analysisApi, getErrorMessage, reportsApi } from '../services/api';
import { parseCsvPreview } from '../utils/csvParser';
import { BLOOM_LEVELS } from '../utils/bloom';
import { BloomBadge, StatusBadge } from '../components/BloomBadge';

export default function BatchCsvPage() {
  const [file, setFile] = useState(null);
  const [parsed, setParsed] = useState(null);
  const [qCol, setQCol] = useState('');
  const [marksCol, setMarksCol] = useState('');
  const [subjectCol, setSubjectCol] = useState('');
  const [branchCol, setBranchCol] = useState('');

  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [batchResult, setBatchResult] = useState(null);
  const [filterBloom, setFilterBloom] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const handleFileSelect = async (selectedFile) => {
    if (!selectedFile) return;
    if (!selectedFile.name.toLowerCase().endsWith('.csv')) {
      setError('Please select a valid .csv file.');
      return;
    }
    setError('');
    setBatchResult(null);
    setFile(selectedFile);

    try {
      const text = await selectedFile.text();
      const csvData = parseCsvPreview(text, 25);
      if (csvData.headers.length === 0) {
        setError('The CSV file appears empty.');
        return;
      }
      setParsed(csvData);

      // Smart column auto-mapping
      const findHeader = (candidates) =>
        csvData.headers.find((h) => candidates.includes(h.toLowerCase().trim())) || '';

      setQCol(
        findHeader(['question_text', 'question', 'questions', 'q_text', 'prompt']) ||
          csvData.headers[0]
      );
      setMarksCol(findHeader(['marks', 'mark', 'score', 'weightage']));
      setSubjectCol(findHeader(['subject', 'course', 'course_name']));
      setBranchCol(findHeader(['branch', 'dept', 'department']));
    } catch {
      setError('Unable to read the CSV file.');
    }
  };

  const validRowCount = useMemo(() => {
    if (!parsed || !qCol) return 0;
    return parsed.allRows.filter((r) => String(r[qCol] || '').trim().length >= 2).length;
  }, [parsed, qCol]);

  const handleRunAnalysis = async () => {
    if (!parsed || !qCol) return;
    const mappedQuestions = parsed.allRows
      .map((r) => ({
        question_text: String(r[qCol] || '').trim(),
        marks: marksCol && r[marksCol] !== '' && !Number.isNaN(Number(r[marksCol])) ? Number(r[marksCol]) : null,
        subject: subjectCol && r[subjectCol] ? String(r[subjectCol]).trim() : null,
        branch: branchCol && r[branchCol] ? String(r[branchCol]).trim() : null,
      }))
      .filter((r) => r.question_text.length >= 2);

    if (mappedQuestions.length === 0) {
      setError('No valid non-empty questions found in the selected column.');
      return;
    }
    if (mappedQuestions.length > 500) {
      setError('Maximum 500 questions per batch upload.');
      return;
    }

    setError('');
    setProcessing(true);
    try {
      const res = await analysisApi.analyzeBatchQuestions({
        filename: file?.name || 'uploaded_batch.csv',
        questions: mappedQuestions,
      });
      setBatchResult(res);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setProcessing(false);
    }
  };

  const filteredRows = useMemo(() => {
    if (!batchResult?.results) return [];
    return batchResult.results.filter((item) => {
      const matchesBloom =
        filterBloom === 'ALL' || item.prediction.predicted_bloom_name === filterBloom;
      const matchesSearch =
        !searchTerm ||
        item.question_text.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.prediction.engineering_analysis?.subject || '')
          .toLowerCase()
          .includes(searchTerm.toLowerCase());
      return matchesBloom && matchesSearch;
    });
  }, [batchResult, filterBloom, searchTerm]);

  const bloomChartData = BLOOM_LEVELS.map((b) => ({
    name: b.name,
    count: batchResult?.bloom_distribution?.[b.name] || 0,
    marks: batchResult?.marks_by_bloom?.[b.name] || 0,
    color: b.color,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Batch CSV Assessment Analyzer
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Upload a CSV question bank, map question and optional marks/course columns, inspect blank rows, and export analytics reports.
        </p>
      </div>

      {/* Upload Dropzone */}
      <div className="surface-card p-6 space-y-5">
        <label
          htmlFor="csv-upload"
          className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 cursor-pointer hover:border-brand-500 hover:bg-brand-50/30 dark:hover:bg-brand-950/20 transition-colors text-center"
        >
          <Upload className="w-8 h-8 text-brand-600 dark:text-brand-400 mb-2" />
          <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
            {file ? file.name : 'Click to select a CSV file'}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Supports UTF-8 CSVs with columns like question, marks, subject, branch (max 500 rows)
          </span>
          <input
            id="csv-upload"
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            onChange={(e) => handleFileSelect(e.target.files?.[0])}
          />
        </label>

        {/* Column Mapping & Preview */}
        {parsed && (
          <div className="space-y-4 pt-2 border-t border-slate-200/80 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-brand-600" />
                Column Mapping &amp; Validation
              </h2>
              <div className="text-xs font-mono text-slate-600 dark:text-slate-300">
                Valid rows: <strong>{validRowCount}</strong> / {parsed.totalRows}
                {parsed.totalRows - validRowCount > 0 && (
                  <span className="text-amber-600 dark:text-amber-400 ml-2">
                    ({parsed.totalRows - validRowCount} blank/invalid skipped)
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Question Text Column *
                </label>
                <select value={qCol} onChange={(e) => setQCol(e.target.value)} className="input-field">
                  {parsed.headers.map((h) => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Marks Column (Optional)
                </label>
                <select value={marksCol} onChange={(e) => setMarksCol(e.target.value)} className="input-field">
                  <option value="">None</option>
                  {parsed.headers.map((h) => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Subject Column (Optional)
                </label>
                <select value={subjectCol} onChange={(e) => setSubjectCol(e.target.value)} className="input-field">
                  <option value="">Auto-Detect</option>
                  {parsed.headers.map((h) => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Branch Column (Optional)
                </label>
                <select value={branchCol} onChange={(e) => setBranchCol(e.target.value)} className="input-field">
                  <option value="">Auto-Detect</option>
                  {parsed.headers.map((h) => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Preview first 3 rows */}
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300">
                  <tr>
                    <th className="px-3 py-2 font-semibold">#</th>
                    <th className="px-3 py-2 font-semibold">Question Preview ({qCol})</th>
                    {marksCol && <th className="px-3 py-2 font-semibold">Marks</th>}
                    {subjectCol && <th className="px-3 py-2 font-semibold">Subject</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                  {parsed.dataRows.slice(0, 3).map((r) => (
                    <tr key={r.__rowIndex}>
                      <td className="px-3 py-2 font-mono text-slate-400">{r.__rowIndex}</td>
                      <td className="px-3 py-2 text-slate-700 dark:text-slate-200 max-w-md truncate">
                        {r[qCol] || <span className="text-amber-600 italic">Blank row</span>}
                      </td>
                      {marksCol && <td className="px-3 py-2 font-mono">{r[marksCol] || '—'}</td>}
                      {subjectCol && <td className="px-3 py-2">{r[subjectCol] || '—'}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleRunAnalysis}
                disabled={processing || validRowCount === 0}
                className="btn-primary px-6"
              >
                <Sparkles className="w-4 h-4" />
                {processing ? `Processing ${validRowCount} Questions...` : `Analyze ${validRowCount} Questions`}
              </button>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div role="alert" className="flex items-center gap-2 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs border border-rose-200 dark:border-rose-800">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Batch Results & Analytics */}
      {batchResult && (
        <div className="space-y-6 animate-fadeIn">
          {/* Summary KPI & Export Bar */}
          <div className="surface-card p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-6">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Questions Analyzed</div>
                <div className="text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {batchResult.valid_questions}
                </div>
              </div>
              {batchResult.total_marks != null && (
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Total Marks</div>
                  <div className="text-2xl font-extrabold tabular-nums text-brand-600 dark:text-brand-400">
                    {batchResult.total_marks}
                  </div>
                </div>
              )}
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Branches Detected</div>
                <div className="text-sm font-semibold text-slate-800 dark:text-slate-200 mt-1">
                  {Object.keys(batchResult.branch_distribution || {}).join(', ') || 'General'}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => reportsApi.downloadCsv(batchResult.job_id, `batch_${batchResult.job_id.slice(0, 8)}.csv`)}
                className="btn-secondary text-xs"
              >
                <Download className="w-4 h-4" />
                Download CSV Report
              </button>
              <button
                type="button"
                onClick={() => reportsApi.downloadPdf(batchResult.job_id, `batch_${batchResult.job_id.slice(0, 8)}.pdf`)}
                className="btn-primary text-xs"
              >
                <Download className="w-4 h-4" />
                Download PDF Report
              </button>
            </div>
          </div>

          {/* Charts: Count vs Marks-Weighted */}
          <div className={`grid grid-cols-1 ${batchResult.total_marks != null ? 'lg:grid-cols-2' : ''} gap-6`}>
            <div className="surface-card p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Question Count by Bloom Level
              </h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={bloomChartData}>
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                      {bloomChartData.map((e) => (
                        <Cell key={e.name} fill={e.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {batchResult.total_marks != null && (
              <div className="surface-card p-5 space-y-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Marks-Weighted Bloom Distribution
                </h3>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={bloomChartData}>
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="marks" radius={[6, 6, 0, 0]}>
                        {bloomChartData.map((e) => (
                          <Cell key={e.name} fill={e.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>

          {/* Filterable Question Table */}
          <div className="surface-card p-5 space-y-4 cv-auto">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Filter className="w-4 h-4 text-slate-500" />
                Row-by-Row Classification Results ({filteredRows.length})
              </h3>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Filter text or subject..."
                  className="input-field py-1.5 text-xs w-48"
                />
                <select
                  value={filterBloom}
                  onChange={(e) => setFilterBloom(e.target.value)}
                  className="input-field py-1.5 text-xs w-40"
                >
                  <option value="ALL">All Bloom Levels</option>
                  {BLOOM_LEVELS.map((b) => (
                    <option key={b.level} value={b.name}>
                      {b.short} · {b.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">#</th>
                    <th className="py-2.5 px-3 font-semibold">Question</th>
                    <th className="py-2.5 px-3 font-semibold">Bloom Level</th>
                    <th className="py-2.5 px-3 font-semibold">Conf</th>
                    <th className="py-2.5 px-3 font-semibold">Branch / Subject</th>
                    <th className="py-2.5 px-3 font-semibold">Marks</th>
                    <th className="py-2.5 px-3 font-semibold">Reliability</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                  {filteredRows.map((item) => (
                    <tr key={item.row_index} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-3 font-mono text-slate-400">{item.row_index}</td>
                      <td className="py-3 px-3 text-slate-800 dark:text-slate-200 max-w-md">
                        {item.question_text}
                      </td>
                      <td className="py-3 px-3">
                        <BloomBadge
                          level={item.prediction.predicted_bloom_level}
                          name={item.prediction.predicted_bloom_name}
                          size="sm"
                        />
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums">
                        {Math.round((item.prediction.confidence || 0) * 100)}%
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-700 dark:text-slate-300">
                          {item.prediction.engineering_analysis?.branch || 'General'}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {item.prediction.engineering_analysis?.subject || '—'}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums">
                        {item.marks ?? '—'}
                      </td>
                      <td className="py-3 px-3">
                        <StatusBadge status={item.prediction.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
