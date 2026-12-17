// Fixed six-class Revised Bloom's Taxonomy mapping (prompt.md Section 3.1)
export const BLOOM_LEVELS = [
  {
    level: 1,
    name: 'Remember',
    short: 'L1',
    operation: 'Retrieve facts, terms, definitions, and learned information',
    example: 'Define a relational database and list ACID properties.',
    color: '#64748b',
    badgeClass:
      'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-600',
    barClass: 'bg-slate-500',
  },
  {
    level: 2,
    name: 'Understand',
    short: 'L2',
    operation: 'Explain, interpret, summarize, and describe meaning',
    example: 'Explain how a B+ tree database index speeds up range queries.',
    color: '#0ea5e9',
    badgeClass:
      'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
    barClass: 'bg-sky-500',
  },
  {
    level: 3,
    name: 'Apply',
    short: 'L3',
    operation: 'Use knowledge, algorithms, formulas, or procedures in a situation',
    example: "Apply Dijkstra's algorithm to compute shortest paths from node A.",
    color: '#10b981',
    badgeClass:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
    barClass: 'bg-emerald-500',
  },
  {
    level: 4,
    name: 'Analyze',
    short: 'L4',
    operation: 'Examine relationships, compare components, and investigate trade-offs',
    example: 'Compare B-Trees vs Hash Indexing under heavy range-scan workloads.',
    color: '#f59e0b',
    badgeClass:
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    barClass: 'bg-amber-500',
  },
  {
    level: 5,
    name: 'Evaluate',
    short: 'L5',
    operation: 'Judge, critique, or justify suitability against technical criteria',
    example: 'Evaluate which distributed consensus protocol best fits a low-latency bank ledger.',
    color: '#8b5cf6',
    badgeClass:
      'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800',
    barClass: 'bg-violet-500',
  },
  {
    level: 6,
    name: 'Create',
    short: 'L6',
    operation: 'Design, construct, formulate, or synthesize a new architecture',
    example: 'Design a fault-tolerant 4-bit synchronous binary counter using JK flip-flops.',
    color: '#ec4899',
    badgeClass:
      'bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-950/60 dark:text-pink-300 dark:border-pink-800',
    barClass: 'bg-pink-500',
  },
];

export function getBloomMeta(levelOrName) {
  if (!levelOrName) return BLOOM_LEVELS[0];
  const found = BLOOM_LEVELS.find(
    (b) =>
      b.level === Number(levelOrName) ||
      b.name.toLowerCase() === String(levelOrName).toLowerCase()
  );
  return found || BLOOM_LEVELS[0];
}

export function getStatusMeta(status) {
  switch (status) {
    case 'available':
      return {
        label: 'Prediction Available',
        short: 'Reliable',
        classes:
          'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
      };
    case 'caution':
      return {
        label: 'Prediction with Caution',
        short: 'Caution',
        classes:
          'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
      };
    default:
      return {
        label: 'Manual Review Recommended',
        short: 'Needs Review',
        classes:
          'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
      };
  }
}

export const SAMPLE_QUESTIONS = [
  {
    label: 'CSE · Create',
    branch: 'CSE',
    text: 'Design a fault-tolerant relational database schema supporting two-phase locking and B+ tree indexing.',
  },
  {
    label: 'ECE · Apply',
    branch: 'ECE',
    text: 'Design a 4-bit synchronous binary up/down counter using JK flip-flops and draw its timing diagram.',
  },
  {
    label: 'MECH · Analyze',
    branch: 'MECH',
    text: 'Compare the Rankine and Brayton thermodynamic cycles in terms of thermal efficiency and work ratio.',
  },
  {
    label: 'EEE · Apply',
    branch: 'EEE',
    text: 'Calculate the equivalent Thevenin voltage and resistance across load terminals A-B for the given circuit.',
  },
  {
    label: 'OOD Check',
    branch: '',
    text: 'What is the best pizza topping for a Friday night party?',
  },
];
