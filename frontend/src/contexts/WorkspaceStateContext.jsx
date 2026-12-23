import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

const INITIAL_GUEST_STATE = {
  questionText: '',
  branch: '',
  subject: '',
  marks: '',
  result: null,
};

const INITIAL_SINGLE_STATE = {
  questionText: '',
  branch: '',
  subject: '',
  marks: '',
  saveToHistory: true,
  result: null,
  qualityData: null,
};

const INITIAL_BATCH_PAPER_STATE = {
  fileName: '',
  fileType: '', // 'csv' | 'pdf' | ''
  parsedCsv: null,
  qCol: '',
  marksCol: '',
  subjectCol: '',
  branchCol: '',
  pdfExtraction: null,
  editableQuestions: [],
  analysisResult: null,
  filterBloom: 'ALL',
  searchTerm: '',
};

const INITIAL_LAB_STATE = {
  activeTab: 'robustness',
  robQuestion: 'Explain the working principle of virtual memory and demand paging in operating systems.',
  robResult: null,
  progTopic: 'Binary Search Trees',
  progBranch: 'CSE',
  progSubject: 'Data Structures & Algorithms',
  progResult: null,
  upgQuestion: 'Define an operational amplifier.',
  upgBranch: '',
  upgSubject: '',
  upgResult: null,
  decQuestion:
    'Explain the working principle of a transformer, derive its EMF equation, and calculate its efficiency under half-load.',
  decResult: null,
  bpTitle: 'Mid-Term Engineering Exam',
  bpBranch: 'CSE',
  bpSubject: 'Data Structures & Algorithms',
  bpTotalMarks: 50,
  bpTotalQs: 5,
  bpTargets: { 1: 15, 2: 20, 3: 25, 4: 20, 5: 10, 6: 10 },
  bpResult: null,
  simQuestion: '',
  simResult: null,
};

const WorkspaceStateContext = createContext(null);

/**
 * In-memory workspace state provider scoped to the active browser page lifecycle.
 * - Preserves inputs & predictions across route/page navigation seamlessly.
 * - Clears automatically on browser reload/refresh or explicit user reset / logout.
 */
export function WorkspaceStateProvider({ children }) {
  const [guestState, setGuestState] = useState(INITIAL_GUEST_STATE);
  const [singleState, setSingleState] = useState(INITIAL_SINGLE_STATE);
  const [batchPaperState, setBatchPaperState] = useState(INITIAL_BATCH_PAPER_STATE);
  const [labState, setLabState] = useState(INITIAL_LAB_STATE);

  const resetGuestState = useCallback(() => setGuestState(INITIAL_GUEST_STATE), []);
  const resetSingleState = useCallback(() => setSingleState(INITIAL_SINGLE_STATE), []);
  const resetBatchPaperState = useCallback(() => setBatchPaperState(INITIAL_BATCH_PAPER_STATE), []);
  const resetLabState = useCallback(() => setLabState(INITIAL_LAB_STATE), []);

  /** Wipes only the active Cognitive Lab feature tab while preserving the other 5 features. */
  const resetLabFeature = useCallback((featureId) => {
    const patches = {
      robustness: { robQuestion: '', robResult: null },
      progression: {
        progTopic: '',
        progBranch: INITIAL_LAB_STATE.progBranch,
        progSubject: INITIAL_LAB_STATE.progSubject,
        progResult: null,
      },
      upgrader: { upgQuestion: '', upgBranch: '', upgSubject: '', upgResult: null },
      decompose: { decQuestion: '', decResult: null },
      blueprint: {
        bpTitle: INITIAL_LAB_STATE.bpTitle,
        bpBranch: INITIAL_LAB_STATE.bpBranch,
        bpSubject: INITIAL_LAB_STATE.bpSubject,
        bpTotalMarks: INITIAL_LAB_STATE.bpTotalMarks,
        bpTotalQs: INITIAL_LAB_STATE.bpTotalQs,
        bpTargets: INITIAL_LAB_STATE.bpTargets,
        bpResult: null,
      },
      similarity: { simQuestion: '', simResult: null },
    };
    const patch = patches[featureId];
    if (patch) {
      setLabState((prev) => ({ ...prev, ...patch }));
    }
  }, []);

  const resetAllWorkspace = useCallback(() => {
    setGuestState(INITIAL_GUEST_STATE);
    setSingleState(INITIAL_SINGLE_STATE);
    setBatchPaperState(INITIAL_BATCH_PAPER_STATE);
    setLabState(INITIAL_LAB_STATE);
  }, []);

  // Wipe authenticated workspace state cleanly when user logs out
  useEffect(() => {
    const onCleared = () => {
      setSingleState(INITIAL_SINGLE_STATE);
      setBatchPaperState(INITIAL_BATCH_PAPER_STATE);
      setLabState(INITIAL_LAB_STATE);
    };
    window.addEventListener('qis:session-cleared', onCleared);
    return () => window.removeEventListener('qis:session-cleared', onCleared);
  }, []);

  return (
    <WorkspaceStateContext.Provider
      value={{
        guestState,
        setGuestState,
        resetGuestState,
        singleState,
        setSingleState,
        resetSingleState,
        batchPaperState,
        setBatchPaperState,
        resetBatchPaperState,
        labState,
        setLabState,
        resetLabState,
        resetLabFeature,
        resetAllWorkspace,
      }}
    >
      {children}
    </WorkspaceStateContext.Provider>
  );
}

export function useWorkspaceState() {
  const ctx = useContext(WorkspaceStateContext);
  if (!ctx) throw new Error('useWorkspaceState must be used inside WorkspaceStateProvider');
  return ctx;
}
