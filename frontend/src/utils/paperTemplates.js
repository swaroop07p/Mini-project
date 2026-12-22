/**
 * Editable HTML/CSS Question Paper Templates based on university examination formats.
 * Every section, box, heading, instruction, header, question, CO/PO, Bloom level, and mark
 * renders as real editable HTML inside the Tiptap rich-text editor (no static image overlays).
 */

function esc(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildBoxGridHtml(label, count) {
  const labelW = label.length > 6 ? 105 : 70;
  const boxes = Array.from({ length: count }, () => '<td colwidth="28"></td>').join('');
  return `<table class="qp-code-boxes qp-usn-has-label"><tbody><tr><th class="qp-box-label" colwidth="${labelW}">${esc(label)}</th>${boxes}</tr></tbody></table>`;
}

export const TEMPLATE_DEFINITIONS = [
  {
    id: 'vtu_cbcs',
    name: 'VTU CBCS Scheme (2023-24)',
    badge: 'University Exam',
    description:
      'Top-right Subject Code, scheme title, 10 USN boxes, Module spans, OR dividers, Bloom Taxonomy & Marks columns.',
    defaultMetadata: {
      college_name: 'Visvesvaraya Technological University Examination',
      institute_subtitle: 'Model Question Paper-I with effect from 2023-24 (CBCS Scheme)',
      exam_title: 'Third Semester B.E. Degree Examination',
      subject_code: 'BCS304',
      subject_name: 'Data Structures and Applications',
      department: 'Computer Science & Engineering',
      semester: 'Third Semester',
      academic_year: '2024-25',
      duration: '03 Hours',
      max_marks: '100',
      header_text: 'BCS304 - CBCS Model Question Paper',
      footer_left: 'Model Question Paper - CBCS Scheme',
      footer_right: '',
      show_page_numbers: true,
    },
    defaultFormatting: {
      page_size: 'A4',
      page_border: false,
      border_style: 'single',
      table_borders: true,
      font_family: 'serif',
      base_font_size: 10,
      margin_mm: 13,
    },
    buildHtml: (m = {}) => {
      const code = esc(m.subject_code || 'BCS304');
      const scheme = esc(m.institute_subtitle || 'Model Question Paper-I with effect from 2023-24 (CBCS Scheme)');
      const exam = esc(m.exam_title || 'Third Semester B.E. Degree Examination');
      const subj = esc(m.subject_name || 'Data Structures and Applications');
      const dur = esc(m.duration || '03 Hours');
      const marks = esc(m.max_marks || '100');

      return `
<p style="text-align: right"><strong><span style="font-size: 12pt">${code}</span></strong></p>
<h2 style="text-align: center"><strong>${scheme}</strong></h2>
${buildBoxGridHtml('USN', 10)}
<h3 style="text-align: center"><strong>${exam}</strong><br/><strong>${subj}</strong></h3>
<table class="qp-meta-grid"><tbody>
  <tr>
    <td colwidth="345"><strong>TIME: ${dur}</strong></td>
    <td colwidth="345" style="text-align: right"><strong>Max. Marks: ${marks}</strong></td>
  </tr>
</tbody></table>
<p style="text-align: center"><strong>Note:</strong> &nbsp; 01. Answer any <strong>FIVE</strong> full questions, choosing at least <strong>ONE</strong> question from each <strong>MODULE</strong>.</p>
<table class="qp-vtu-table">
  <tbody>
    <tr>
      <th colspan="3" colwidth="55,36,449" class="qp-module-cell">Module - 1</th>
      <th colwidth="88">*Bloom's Taxonomy Level</th>
      <th colwidth="62">Marks</th>
    </tr>
    <tr>
      <td rowspan="3"><p>Q.01</p></td>
      <td><p style="text-align: center">a</p></td>
      <td><p>Define data structures. With a neat diagram, explain the classification of data structures with examples.</p></td>
      <td><p style="text-align: center">L2</p></td>
      <td><p style="text-align: center">5</p></td>
    </tr>
    <tr>
      <td><p style="text-align: center">b</p></td>
      <td><p>What do you mean by pattern matching? Outline the Knuth Morris Pratt (KMP) algorithm and illustrate it with an example pattern.</p></td>
      <td><p style="text-align: center">L3</p></td>
      <td><p style="text-align: center">8</p></td>
    </tr>
    <tr>
      <td><p style="text-align: center">c</p></td>
      <td><p>Write a program in C to implement push, pop and display operations for stacks using arrays.</p></td>
      <td><p style="text-align: center">L3</p></td>
      <td><p style="text-align: center">7</p></td>
    </tr>
    <tr>
      <td colspan="5" class="qp-or-cell"><p style="text-align: center"><strong>OR</strong></p></td>
    </tr>
    <tr>
      <td rowspan="3"><p>Q.02</p></td>
      <td><p style="text-align: center">a</p></td>
      <td><p>Explain in brief the different functions of dynamic memory allocation.</p></td>
      <td><p style="text-align: center">L2</p></td>
      <td><p style="text-align: center">5</p></td>
    </tr>
    <tr>
      <td><p style="text-align: center">b</p></td>
      <td><p>Write functions in C to compare two strings, concatenate two strings, and reverse a string without using built-in functions.</p></td>
      <td><p style="text-align: center">L3</p></td>
      <td><p style="text-align: center">8</p></td>
    </tr>
    <tr>
      <td><p style="text-align: center">c</p></td>
      <td><p>Write a function to evaluate a postfix expression and trace it with sample values.</p></td>
      <td><p style="text-align: center">L3</p></td>
      <td><p style="text-align: center">7</p></td>
    </tr>
    <tr>
      <th colspan="5" class="qp-module-cell">Module - 2</th>
    </tr>
    <tr>
      <td rowspan="2"><p>Q.03</p></td>
      <td><p style="text-align: center">a</p></td>
      <td><p>Develop a C program to implement insertion, deletion and display operations on Linear queue.</p></td>
      <td><p style="text-align: center">L3</p></td>
      <td><p style="text-align: center">10</p></td>
    </tr>
    <tr>
      <td><p style="text-align: center">b</p></td>
      <td><p>Write a program in C to implement a stack of integers using a singly linked list.</p></td>
      <td><p style="text-align: center">L3</p></td>
      <td><p style="text-align: center">10</p></td>
    </tr>
    <tr>
      <td colspan="5" class="qp-or-cell"><p style="text-align: center"><strong>OR</strong></p></td>
    </tr>
    <tr>
      <td rowspan="2"><p>Q.04</p></td>
      <td><p style="text-align: center">a</p></td>
      <td><p>Write a C program to implement insertion, deletion and display operations on a circular queue.</p></td>
      <td><p style="text-align: center">L3</p></td>
      <td><p style="text-align: center">10</p></td>
    </tr>
    <tr>
      <td><p style="text-align: center">b</p></td>
      <td><p>Write a function to add two polynomials and represent the resultant polynomial using a circular singly linked list.</p></td>
      <td><p style="text-align: center">L3</p></td>
      <td><p style="text-align: center">10</p></td>
    </tr>
  </tbody>
</table>
<p></p>`.trim();
    },
  },
  {
    id: 'vtu_mlc',
    name: 'VTU CBCS (M | L | C Grid)',
    badge: 'OBE + CO',
    description:
      'CBCS SCHEME banner, USN box grid, Course Outcome (C), Bloom Level (L), and Marks (M) compact OBE columns.',
    defaultMetadata: {
      college_name: 'CBCS SCHEME',
      institute_subtitle: 'Fourth Semester B.E./B.Tech. Degree Examination, June/July 2025',
      exam_title: 'Fourth Semester B.E./B.Tech. Degree Examination',
      subject_code: 'BCS405A',
      subject_name: 'Discrete Mathematical Structures',
      department: 'Computer Science & Engineering',
      semester: 'Fourth Semester',
      academic_year: '2024-25',
      duration: '3 hrs.',
      max_marks: '100',
      header_text: 'BCS405A',
      footer_left: 'CBCS Scheme',
      footer_right: '',
      show_page_numbers: true,
    },
    defaultFormatting: {
      page_size: 'A4',
      page_border: false,
      border_style: 'single',
      table_borders: true,
      font_family: 'serif',
      base_font_size: 10,
      margin_mm: 13,
    },
    buildHtml: (m = {}) => {
      const banner = esc(m.college_name || 'CBCS SCHEME');
      const code = esc(m.subject_code || 'BCS405A');
      const exam = esc(m.institute_subtitle || 'Fourth Semester B.E./B.Tech. Degree Examination, June/July 2025');
      const subj = esc(m.subject_name || 'Discrete Mathematical Structures');
      const dur = esc(m.duration || '3 hrs.');
      const marks = esc(m.max_marks || '100');

      return `
<h1 style="text-align: center"><strong>${banner}</strong></h1>
<p style="text-align: right"><strong><span style="font-size: 11pt">${code}</span></strong></p>
${buildBoxGridHtml('USN', 10)}
<h3 style="text-align: center"><strong>${exam}</strong><br/><strong>${subj}</strong></h3>
<table class="qp-meta-grid"><tbody>
  <tr>
    <td colwidth="345">Time: ${dur}</td>
    <td colwidth="345" style="text-align: right">Max. Marks: ${marks}</td>
  </tr>
</tbody></table>
<p style="text-align: center"><em><strong>Note:</strong> 1. Answer any <strong>FIVE</strong> full questions, choosing <strong>ONE</strong> full question from each module.<br/>2. <strong>M</strong> : Marks , <strong>L</strong> : Bloom's level , <strong>C</strong> : Course outcomes.</em></p>
<table class="qp-vtu-mlc-table">
  <tbody>
    <tr>
      <th colspan="3" colwidth="54,36,444" class="qp-module-cell">Module - 1</th>
      <th colwidth="52">M</th>
      <th colwidth="52">L</th>
      <th colwidth="52">C</th>
    </tr>
    <tr>
      <td rowspan="3"><p>Q.1</p></td>
      <td><p style="text-align: center">a.</p></td>
      <td><p>Define Tautology. Show that the compound proposition [(p v q) ^ ((p -> r) ^ (q -> r))] -> r is a tautology.</p></td>
      <td><p style="text-align: center">6</p></td>
      <td><p style="text-align: center">L1</p></td>
      <td><p style="text-align: center">CO1</p></td>
    </tr>
    <tr>
      <td><p style="text-align: center">b.</p></td>
      <td><p>Prove logical equivalence using standard laws of logic with complete justification at each step.</p></td>
      <td><p style="text-align: center">7</p></td>
      <td><p style="text-align: center">L2</p></td>
      <td><p style="text-align: center">CO1</p></td>
    </tr>
    <tr>
      <td><p style="text-align: center">c.</p></td>
      <td><p>Give i) a direct proof and ii) an indirect proof for the statement: "If n is an odd integer then n + 9 is an even integer".</p></td>
      <td><p style="text-align: center">7</p></td>
      <td><p style="text-align: center">L2</p></td>
      <td><p style="text-align: center">CO1</p></td>
    </tr>
    <tr>
      <td colspan="6" class="qp-or-cell"><p style="text-align: center"><strong>OR</strong></p></td>
    </tr>
    <tr>
      <td rowspan="3"><p>Q.2</p></td>
      <td><p style="text-align: center">a.</p></td>
      <td><p>Define i) an open statement ii) universal and existential quantifiers.</p></td>
      <td><p style="text-align: center">6</p></td>
      <td><p style="text-align: center">L2</p></td>
      <td><p style="text-align: center">CO1</p></td>
    </tr>
    <tr>
      <td><p style="text-align: center">b.</p></td>
      <td><p>Test the validity of the given logical arguments using rules of inference.</p></td>
      <td><p style="text-align: center">7</p></td>
      <td><p style="text-align: center">L2</p></td>
      <td><p style="text-align: center">CO1</p></td>
    </tr>
    <tr>
      <td><p style="text-align: center">c.</p></td>
      <td><p>Determine the truth value of quantified statements over all non-zero integers.</p></td>
      <td><p style="text-align: center">7</p></td>
      <td><p style="text-align: center">L2</p></td>
      <td><p style="text-align: center">CO1</p></td>
    </tr>
    <tr>
      <th colspan="6" class="qp-module-cell">Module - 2</th>
    </tr>
    <tr>
      <td rowspan="2"><p>Q.3</p></td>
      <td><p style="text-align: center">a.</p></td>
      <td><p>Define the well ordering principle. By mathematical induction, prove that 1 + 2 + 3 + ... + n = n(n + 1)/2 for all positive integers.</p></td>
      <td><p style="text-align: center">10</p></td>
      <td><p style="text-align: center">L2</p></td>
      <td><p style="text-align: center">CO2</p></td>
    </tr>
    <tr>
      <td><p style="text-align: center">b.</p></td>
      <td><p>Find the number of permutations of the letters of a word under positional constraints.</p></td>
      <td><p style="text-align: center">10</p></td>
      <td><p style="text-align: center">L3</p></td>
      <td><p style="text-align: center">CO2</p></td>
    </tr>
  </tbody>
</table>
<p></p>`.trim();
    },
  },
  {
    id: 'anna_part_ab',
    name: 'Part-A & Part-B End Semester',
    badge: 'Part A / Part B',
    description:
      '12 Register No boxes, boxed Question Paper Code, Part-A (10x2=20) & Part-B (5x16=80) with CO and K-Level.',
    defaultMetadata: {
      college_name: 'University End Semester Examinations',
      institute_subtitle: 'B.E. / B.Tech. End Semester Theory Examinations (Regulations 2021)',
      exam_title: 'B.E. / B.Tech. End Semester Theory Examinations, Nov/Dec 2024',
      subject_code: 'CS3401',
      subject_name: 'Algorithms & System Design',
      department: 'Department of Computer Science and Engineering',
      semester: 'Fourth Semester',
      academic_year: '2024-25',
      duration: '3 Hours',
      max_marks: '100',
      header_text: 'End Semester Question Paper',
      footer_left: 'Regulations 2021',
      footer_right: '',
      show_page_numbers: true,
    },
    defaultFormatting: {
      page_size: 'A4',
      page_border: false,
      border_style: 'single',
      table_borders: true,
      font_family: 'serif',
      base_font_size: 10,
      margin_mm: 13,
    },
    buildHtml: (m = {}) => {
      const exam = esc(m.exam_title || 'B.E. / B.Tech. End Semester Theory Examinations, November/December 2024');
      const sem = esc(m.semester || 'Semester IV');
      const dept = esc(m.department || 'Department of Computer Science & Engineering');
      const subj = esc([m.subject_code, m.subject_name].filter(Boolean).join(' - ') || 'CS3401 - Algorithms & System Design');
      const dur = esc(m.duration || '3 Hours');
      const marks = esc(m.max_marks || '100');

      const partARows = Array.from({ length: 10 }, (_, idx) => {
        const unit = Math.floor(idx / 2) + 1;
        return `<tr>
          <td><p style="text-align: center">${idx + 1}.</p></td>
          <td><p>UNIT ${unit} - Enter short-answer question ${idx + 1} here.</p></td>
          <td><p style="text-align: center">2</p></td>
          <td><p style="text-align: center">CO${unit}</p></td>
          <td><p style="text-align: center">K${idx % 2 === 0 ? 1 : 2}</p></td>
        </tr>`;
      }).join('');

      return `
${buildBoxGridHtml('Register No:', 12)}
<p style="text-align: center"><strong>Question Paper Code : _______________</strong></p>
<p style="text-align: center">${exam}<br/>${sem}<br/>${dept}<br/><strong>${subj}</strong><br/>(Regulations 2021)</p>
<p>(Codes / Tables / Charts to be permitted, if any may be indicated _________________________________)</p>
<table class="qp-meta-grid"><tbody>
  <tr>
    <td colwidth="210">Time : ${dur}</td>
    <td colwidth="270" style="text-align: center"><strong>Answer ALL Questions</strong></td>
    <td colwidth="210" style="text-align: right">Max. Marks ${marks}</td>
  </tr>
</tbody></table>
<h3 style="text-align: center"><strong>PART-A (10 x 2 = 20 Marks)</strong></h3>
<table class="qp-anna-parta">
  <tbody>
    <tr>
      <th colwidth="48">Q.No</th>
      <th colwidth="436">Question</th>
      <th colwidth="56">Marks</th>
      <th colwidth="64">CO</th>
      <th colwidth="86">K-Level<br/>K1/K2</th>
    </tr>
    ${partARows}
  </tbody>
</table>
<h3 style="text-align: center"><strong>PART - B (5 x 16 = 80 Marks)</strong></h3>
<table class="qp-anna-partb">
  <tbody>
    <tr>
      <th colwidth="48">Q.No</th>
      <th colwidth="36">a/b</th>
      <th colwidth="42">Sub</th>
      <th colwidth="368">Question</th>
      <th colwidth="56">Marks</th>
      <th colwidth="56">CO</th>
      <th colwidth="84">K-Level<br/>K2/K3/K4</th>
    </tr>
    <tr>
      <td rowspan="2"><p style="text-align: center">11.</p></td>
      <td rowspan="2"><p style="text-align: center">a)</p></td>
      <td><p style="text-align: center">(i)</p></td>
      <td><p>UNIT 1 - Discuss asymptotic notations and analyze time complexity of recursive divide-and-conquer algorithms.</p></td>
      <td><p style="text-align: center">8</p></td>
      <td><p style="text-align: center">CO1</p></td>
      <td><p style="text-align: center">K2</p></td>
    </tr>
    <tr>
      <td><p style="text-align: center">(ii)</p></td>
      <td><p>UNIT 1 - Solve the given recurrence relation using Master Theorem with justification.</p></td>
      <td><p style="text-align: center">8</p></td>
      <td><p style="text-align: center">CO1</p></td>
      <td><p style="text-align: center">K3</p></td>
    </tr>
    <tr>
      <td colspan="7" class="qp-or-cell"><p style="text-align: center"><strong>OR</strong></p></td>
    </tr>
    <tr>
      <td rowspan="2"><p style="text-align: center">11.</p></td>
      <td rowspan="2"><p style="text-align: center">b)</p></td>
      <td><p style="text-align: center">(i)</p></td>
      <td><p>UNIT 1 - Explain Strassen's matrix multiplication method and compare its complexity against standard multiplication.</p></td>
      <td><p style="text-align: center">8</p></td>
      <td><p style="text-align: center">CO1</p></td>
      <td><p style="text-align: center">K2</p></td>
    </tr>
    <tr>
      <td><p style="text-align: center">(ii)</p></td>
      <td><p>UNIT 1 - Construct a binary search tree and trace in-order, pre-order and post-order traversals.</p></td>
      <td><p style="text-align: center">8</p></td>
      <td><p style="text-align: center">CO1</p></td>
      <td><p style="text-align: center">K3</p></td>
    </tr>
    <tr>
      <td rowspan="2"><p style="text-align: center">12.</p></td>
      <td rowspan="2"><p style="text-align: center">a)</p></td>
      <td><p style="text-align: center">(i)</p></td>
      <td><p>UNIT 2 - Illustrate Dijkstra's shortest path algorithm on a weighted directed graph.</p></td>
      <td><p style="text-align: center">16</p></td>
      <td><p style="text-align: center">CO2</p></td>
      <td><p style="text-align: center">K3</p></td>
    </tr>
    <tr>
      <td><p style="text-align: center">(ii)</p></td>
      <td><p>Optional sub-division question text.</p></td>
      <td><p style="text-align: center">-</p></td>
      <td><p style="text-align: center">CO2</p></td>
      <td><p style="text-align: center">K3</p></td>
    </tr>
  </tbody>
</table>
<p></p>`.trim();
    },
  },
  {
    id: 'autonomous_coep',
    name: 'Autonomous Institute (COEP Grid)',
    badge: 'CO / PO Mapping',
    description:
      'College name & autonomous tagline, 2-col Programme/Semester/Code/Year metadata, 9 PRN boxes, Instructions 1-5, Marks | CO | PO grid.',
    defaultMetadata: {
      college_name: 'COLLEGE OF ENGINEERING PUNE',
      institute_subtitle: '(An Autonomous Institute of Government of Maharashtra.)',
      exam_title: 'END Semester Examination',
      subject_code: 'CS301',
      subject_name: 'Operating Systems',
      department: 'Computer Engineering',
      semester: 'V',
      academic_year: '2024-25',
      duration: '3 Hours',
      max_marks: '60',
      header_text: 'Autonomous End Semester Examination',
      footer_left: 'Institute Examination Cell',
      footer_right: '',
      show_page_numbers: true,
    },
    defaultFormatting: {
      page_size: 'A4',
      page_border: true,
      border_style: 'single',
      table_borders: true,
      font_family: 'serif',
      base_font_size: 10,
      margin_mm: 14,
    },
    buildHtml: (m = {}) => {
      const col = esc(m.college_name || 'COLLEGE OF ENGINEERING PUNE');
      const sub = esc(m.institute_subtitle || '(An Autonomous Institute of Government of Maharashtra.)');
      const exam = esc(m.exam_title || 'END Semester Examination');
      const code = esc(m.subject_code || 'CS301');
      const subj = esc(m.subject_name || 'Operating Systems');
      const dept = esc(m.department || 'Computer Engineering');
      const sem = esc(m.semester || 'V');
      const yr = esc(m.academic_year || '2024-25');
      const dur = esc(m.duration || '3 Hours');
      const marks = esc(m.max_marks || '60');

      return `
<h2 style="text-align: center"><strong>${col}</strong></h2>
<p style="text-align: center"><em>${sub}</em></p>
<h3 style="text-align: center"><strong>${exam}</strong></h3>
<table class="qp-meta-grid"><tbody>
  <tr>
    <td colwidth="345"><strong>Programme:</strong> B.Tech / M.Tech</td>
    <td colwidth="345"><strong>Semester:</strong> ${sem}</td>
  </tr>
  <tr>
    <td><strong>Course Code:</strong> ${code}</td>
    <td><strong>Course Name:</strong> ${subj}</td>
  </tr>
  <tr>
    <td><strong>Branch:</strong> ${dept}</td>
    <td><strong>Academic Year:</strong> ${yr}</td>
  </tr>
  <tr>
    <td><strong>Duration:</strong> ${dur}</td>
    <td><strong>Max Marks:</strong> ${marks}</td>
  </tr>
</tbody></table>
${buildBoxGridHtml('Student PRN No.', 9)}
<p><strong>Instructions:</strong></p>
<ol>
  <li><p>Figures to the right indicate the full marks.</p></li>
  <li><p>Mobile phones and programmable calculators are strictly prohibited.</p></li>
  <li><p>Writing anything on question paper is not allowed.</p></li>
  <li><p>Exchange/Sharing of stationery, calculator etc. not allowed.</p></li>
  <li><p>Write your PRN Number on Question Paper.</p></li>
</ol>
<table class="qp-coep-table">
  <tbody>
    <tr>
      <th colwidth="48">Q.No</th>
      <th colwidth="36">Sub</th>
      <th colwidth="450">Question</th>
      <th colwidth="52">Marks</th>
      <th colwidth="52">CO</th>
      <th colwidth="52">PO</th>
    </tr>
    <tr>
      <td rowspan="3"><p style="text-align: center">Q1</p></td>
      <td><p style="text-align: center">a</p></td>
      <td><p>Compare user-level threads and kernel-level threads with suitable scheduling scenarios.</p></td>
      <td><p style="text-align: center">6</p></td>
      <td><p style="text-align: center">CO1</p></td>
      <td><p style="text-align: center">PO1</p></td>
    </tr>
    <tr>
      <td><p style="text-align: center">b</p></td>
      <td><p>Formulate Banker's algorithm to detect safe state and prevent deadlock in resource allocation.</p></td>
      <td><p style="text-align: center">7</p></td>
      <td><p style="text-align: center">CO2</p></td>
      <td><p style="text-align: center">PO2</p></td>
    </tr>
    <tr>
      <td><p style="text-align: center">c</p></td>
      <td><p>Design a semaphore solution for the Producer-Consumer synchronization problem.</p></td>
      <td><p style="text-align: center">7</p></td>
      <td><p style="text-align: center">CO2</p></td>
      <td><p style="text-align: center">PO3</p></td>
    </tr>
    <tr>
      <td rowspan="3"><p style="text-align: center">Q2</p></td>
      <td><p style="text-align: center">a</p></td>
      <td><p>Explain paging hardware with TLB and calculate effective memory access time.</p></td>
      <td><p style="text-align: center">6</p></td>
      <td><p style="text-align: center">CO3</p></td>
      <td><p style="text-align: center">PO1</p></td>
    </tr>
    <tr>
      <td><p style="text-align: center">b</p></td>
      <td><p>Evaluate FIFO vs LRU page replacement on the reference string 7, 0, 1, 2, 0, 3, 0, 4, 2, 3.</p></td>
      <td><p style="text-align: center">7</p></td>
      <td><p style="text-align: center">CO3</p></td>
      <td><p style="text-align: center">PO2</p></td>
    </tr>
    <tr>
      <td><p style="text-align: center">c</p></td>
      <td><p>Discuss indexed allocation and inode structures in UNIX file systems.</p></td>
      <td><p style="text-align: center">7</p></td>
      <td><p style="text-align: center">CO4</p></td>
      <td><p style="text-align: center">PO4</p></td>
    </tr>
  </tbody>
</table>
<p></p>`.trim();
    },
  },
  {
    id: 'simple_bordered',
    name: 'Simple Bordered Academic',
    badge: 'Clean Classic',
    description:
      'Outer page border, crisp institutional heading block, general instructions, and clean Q.No | Question | Marks grid.',
    defaultMetadata: {
      college_name: 'INSTITUTE OF ENGINEERING & TECHNOLOGY',
      institute_subtitle: 'Department of Computer Science & Engineering',
      exam_title: 'Internal Assessment / Mid-Semester Examination',
      subject_code: 'CS402',
      subject_name: 'Database Management Systems',
      department: 'Computer Science & Engineering',
      semester: 'IV Semester',
      academic_year: '2024-25',
      duration: '90 Minutes',
      max_marks: '50',
      header_text: 'Internal Assessment Question Paper',
      footer_left: 'Confidential - Faculty Assessment Copy',
      footer_right: '',
      show_page_numbers: true,
    },
    defaultFormatting: {
      page_size: 'A4',
      page_border: true,
      border_style: 'single',
      table_borders: true,
      font_family: 'serif',
      base_font_size: 11,
      margin_mm: 14,
    },
    buildHtml: (m = {}) => {
      const col = esc(m.college_name || 'INSTITUTE OF ENGINEERING & TECHNOLOGY');
      const dept = esc(m.department || m.institute_subtitle || 'Department of Computer Science & Engineering');
      const exam = esc(m.exam_title || 'Internal Assessment / Mid-Semester Examination');
      const code = esc(m.subject_code || 'CS402');
      const subj = esc(m.subject_name || 'Database Management Systems');
      const sem = esc(m.semester || 'IV Semester');
      const dur = esc(m.duration || '90 Minutes');
      const marks = esc(m.max_marks || '50');

      return `
<h2 style="text-align: center"><strong>${col}</strong></h2>
<p style="text-align: center">${dept}</p>
<h3 style="text-align: center"><strong>${exam}</strong></h3>
<table class="qp-meta-grid"><tbody>
  <tr>
    <td colwidth="345"><strong>Course:</strong> ${code} - ${subj}</td>
    <td colwidth="345" style="text-align: right"><strong>Semester:</strong> ${sem}</td>
  </tr>
  <tr>
    <td><strong>Time Allowed:</strong> ${dur}</td>
    <td style="text-align: right"><strong>Max. Marks:</strong> ${marks}</td>
  </tr>
</tbody></table>
<p><strong>General Instructions:</strong> Answer all questions cleanly. State assumptions where applicable. Marks are indicated on the right.</p>
<table class="qp-simple-table">
  <tbody>
    <tr>
      <th colwidth="64">Q.No</th>
      <th colwidth="546">Question</th>
      <th colwidth="80">Marks</th>
    </tr>
    <tr>
      <td><p style="text-align: center">Q.01</p></td>
      <td><p>Explain the three-schema architecture of a DBMS and differentiate between logical and physical data independence.</p></td>
      <td><p style="text-align: center">10</p></td>
    </tr>
    <tr>
      <td><p style="text-align: center">Q.02</p></td>
      <td><p>Construct an ER diagram for a University Course Registration system and convert it into relational tables.</p></td>
      <td><p style="text-align: center">10</p></td>
    </tr>
    <tr>
      <td><p style="text-align: center">Q.03</p></td>
      <td><p>Analyze normalization up to BCNF with a decomposition example showing lossless join preservation.</p></td>
      <td><p style="text-align: center">10</p></td>
    </tr>
  </tbody>
</table>
<p></p>`.trim();
    },
  },
  {
    id: 'blank',
    name: 'Blank A4 Question Paper',
    badge: 'Custom Blank',
    description:
      'Minimal A4 canvas with clean page setup—type freely, insert tables, or build from analyzed Bloom questions.',
    defaultMetadata: {
      college_name: 'Department Examination',
      institute_subtitle: '',
      exam_title: 'Question Paper',
      subject_code: '',
      subject_name: 'Course Title',
      department: 'Engineering',
      semester: '',
      academic_year: '2024-25',
      duration: '03 Hours',
      max_marks: '100',
      header_text: '',
      footer_left: '',
      footer_right: '',
      show_page_numbers: true,
    },
    defaultFormatting: {
      page_size: 'A4',
      page_border: false,
      border_style: 'single',
      table_borders: true,
      font_family: 'serif',
      base_font_size: 11,
      margin_mm: 15,
    },
    buildHtml: (m = {}) => {
      const title = esc(m.exam_title || 'Question Paper');
      const subj = esc([m.subject_code, m.subject_name].filter(Boolean).join(' - ') || 'Course Title');
      const dur = esc(m.duration || '03 Hours');
      const marks = esc(m.max_marks || '100');

      return `
<h2 style="text-align: center"><strong>${title}</strong></h2>
<h3 style="text-align: center">${subj}</h3>
<table class="qp-meta-grid"><tbody>
  <tr>
    <td colwidth="345"><strong>Time:</strong> ${dur}</td>
    <td colwidth="345" style="text-align: right"><strong>Max. Marks:</strong> ${marks}</td>
  </tr>
</tbody></table>
<hr/>
<p><strong>Q.01.</strong> Start typing your first question or click <strong>Insert</strong> from the Analyzed Questions panel on the right.</p>
<p></p>`.trim();
    },
  },
];

export function getTemplateById(templateId) {
  return TEMPLATE_DEFINITIONS.find((t) => t.id === templateId) || TEMPLATE_DEFINITIONS[0];
}

/**
 * Helper to insert or append an analyzed question intelligently into the current paper document.
 * - mode: 'cursor' -> inserts cleanly at the current editor cursor selection
 * - mode: 'append_row' -> appends a structured question row to the primary question table matching its schema, or falls back to numbered paragraph.
 */
export function insertAnalyzedQuestion(editor, item, mode = 'append_row') {
  if (!editor || !item) return;

  const text = esc(item.question_text || '');
  const bloomShort = esc(
    item.effective_bloom_level ? `L${item.effective_bloom_level}` : item.model_bloom_level ? `L${item.model_bloom_level}` : 'L2'
  );
  const marksVal = esc(item.marks ? String(item.marks) : '10');
  const coVal = 'CO1';

  if (mode === 'cursor') {
    editor.chain().focus().insertContent(`<p>${text} <strong>[${marksVal}M | ${bloomShort}]</strong></p>`).run();
    return;
  }

  // Try inserting formatted row directly into the last main question table via HTML DOM transform
  const html = editor.getHTML();
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const tables = Array.from(doc.querySelectorAll('table')).filter(
    (tbl) => !tbl.classList.contains('qp-code-boxes') && !tbl.classList.contains('qp-meta-grid')
  );

  if (tables.length === 0) {
    // Compute next Q number from paragraphs
    const qMatches = (doc.body.textContent || '').match(/Q\.?\s*0*(\d+)/gi) || [];
    const maxQ = qMatches.reduce((mx, m) => Math.max(mx, parseInt(m.replace(/\D/g, ''), 10) || 0), 0);
    const nextLabel = `Q.${String(maxQ + 1).padStart(2, '0')}`;
    editor
      .chain()
      .focus('end')
      .insertContent(`<p><strong>${nextLabel}.</strong> ${text} &nbsp; <strong>[${marksVal} Marks | ${bloomShort}]</strong></p>`)
      .run();
    return;
  }

  const targetTable = tables[tables.length - 1];
  const tbody = targetTable.querySelector('tbody') || targetTable;
  const rows = Array.from(tbody.querySelectorAll('tr'));

  // Determine next Question number
  let maxNum = 0;
  rows.forEach((r) => {
    const firstText = r.cells?.[0]?.textContent?.trim() || '';
    const match = firstText.match(/^(?:Q\.?\s*)?0*(\d+)/i);
    if (match) maxNum = Math.max(maxNum, parseInt(match[1], 10));
  });
  const nextNum = maxNum + 1;
  const qStr = `Q.${String(nextNum).padStart(2, '0')}`;

  // Detect column layout from class or row count
  const cls = targetTable.getAttribute('class') || '';
  const maxCols = rows.reduce((mx, r) => {
    let cols = 0;
    Array.from(r.cells || []).forEach((c) => {
      cols += parseInt(c.getAttribute('colspan') || '1', 10);
    });
    return Math.max(mx, cols);
  }, 3);

  const tr = doc.createElement('tr');
  if (cls.includes('qp-vtu-table') || maxCols === 5 && !cls.includes('qp-anna-parta')) {
    tr.innerHTML = `
      <td><p>${qStr}</p></td>
      <td><p style="text-align: center">a</p></td>
      <td><p>${text}</p></td>
      <td><p style="text-align: center">${bloomShort}</p></td>
      <td><p style="text-align: center">${marksVal}</p></td>
    `;
  } else if (cls.includes('qp-vtu-mlc-table')) {
    tr.innerHTML = `
      <td><p>Q.${nextNum}</p></td>
      <td><p style="text-align: center">a.</p></td>
      <td><p>${text}</p></td>
      <td><p style="text-align: center">${marksVal}</p></td>
      <td><p style="text-align: center">${bloomShort}</p></td>
      <td><p style="text-align: center">${coVal}</p></td>
    `;
  } else if (cls.includes('qp-coep-table') || maxCols === 6) {
    tr.innerHTML = `
      <td><p style="text-align: center">Q${nextNum}</p></td>
      <td><p style="text-align: center">a</p></td>
      <td><p>${text}</p></td>
      <td><p style="text-align: center">${marksVal}</p></td>
      <td><p style="text-align: center">${coVal}</p></td>
      <td><p style="text-align: center">PO1</p></td>
    `;
  } else if (cls.includes('qp-anna-parta')) {
    tr.innerHTML = `
      <td><p style="text-align: center">${nextNum}.</p></td>
      <td><p>${text}</p></td>
      <td><p style="text-align: center">${marksVal}</p></td>
      <td><p style="text-align: center">${coVal}</p></td>
      <td><p style="text-align: center">K${item.effective_bloom_level || item.model_bloom_level || 2}</p></td>
    `;
  } else if (cls.includes('qp-anna-partb') || maxCols === 7) {
    tr.innerHTML = `
      <td><p style="text-align: center">${nextNum}.</p></td>
      <td><p style="text-align: center">a)</p></td>
      <td><p style="text-align: center">(i)</p></td>
      <td><p>${text}</p></td>
      <td><p style="text-align: center">${marksVal}</p></td>
      <td><p style="text-align: center">${coVal}</p></td>
      <td><p style="text-align: center">K${item.effective_bloom_level || item.model_bloom_level || 3}</p></td>
    `;
  } else {
    // Generic 3-col or custom table
    tr.innerHTML = Array.from({ length: maxCols }, (_, i) => {
      if (i === 0) return `<td><p style="text-align: center">${qStr}</p></td>`;
      if (i === maxCols - 1) return `<td><p style="text-align: center">${marksVal}</p></td>`;
      if (i === 1) return `<td><p>${text}</p></td>`;
      return `<td><p style="text-align: center">${bloomShort}</p></td>`;
    }).join('');
  }

  tbody.appendChild(tr);
  editor.commands.setContent(doc.body.innerHTML, true);
}

/**
 * Inserts a sub-question, OR separator row, or Module header row into the active question table.
 */
export function appendSpecialRowToTable(editor, rowKind = 'question') {
  if (!editor) return;
  const html = editor.getHTML();
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const tables = Array.from(doc.querySelectorAll('table')).filter(
    (tbl) => !tbl.classList.contains('qp-code-boxes') && !tbl.classList.contains('qp-meta-grid')
  );

  if (tables.length === 0) {
    if (rowKind === 'or') {
      editor.chain().focus('end').insertContent('<p style="text-align: center"><strong>— OR —</strong></p>').run();
    } else if (rowKind === 'module') {
      editor.chain().focus('end').insertContent('<h3 style="text-align: center"><strong>Module - Next</strong></h3>').run();
    } else {
      editor.chain().focus('end').insertContent('<p><strong>Q.</strong> Enter new question text here. <strong>[10 Marks]</strong></p>').run();
    }
    return;
  }

  const targetTable = tables[tables.length - 1];
  const tbody = targetTable.querySelector('tbody') || targetTable;
  const rows = Array.from(tbody.querySelectorAll('tr'));
  const maxCols = rows.reduce((mx, r) => {
    let cols = 0;
    Array.from(r.cells || []).forEach((c) => {
      cols += parseInt(c.getAttribute('colspan') || '1', 10);
    });
    return Math.max(mx, cols);
  }, 3);

  const tr = doc.createElement('tr');
  if (rowKind === 'or') {
    tr.innerHTML = `<td colspan="${maxCols}" class="qp-or-cell"><p style="text-align: center"><strong>OR</strong></p></td>`;
  } else if (rowKind === 'module') {
    const modCount = doc.querySelectorAll('.qp-module-cell').length + 1;
    tr.innerHTML = `<th colspan="${maxCols}" class="qp-module-cell"><p style="text-align: center"><strong>Module - ${modCount}</strong></p></th>`;
  } else if (rowKind === 'subquestion') {
    const cls = targetTable.getAttribute('class') || '';
    if (cls.includes('qp-anna-partb') || maxCols === 7) {
      tr.innerHTML = `<td><p></p></td><td><p></p></td><td><p style="text-align: center">(ii)</p></td><td><p>Enter sub-question here.</p></td><td><p style="text-align: center">8</p></td><td><p style="text-align: center">CO1</p></td><td><p style="text-align: center">K3</p></td>`;
    } else {
      tr.innerHTML = Array.from({ length: maxCols }, (_, i) => {
        if (i === 0) return '<td><p></p></td>';
        if (i === 1 && maxCols >= 5) return '<td><p style="text-align: center">b</p></td>';
        if (i === maxCols - 1) return '<td><p style="text-align: center">5</p></td>';
        if ((maxCols === 5 && i === 2) || (maxCols === 6 && i === 2) || (maxCols === 3 && i === 1)) {
          return '<td><p>Enter sub-question here.</p></td>';
        }
        return '<td><p style="text-align: center">L2</p></td>';
      }).join('');
    }
  } else {
    insertAnalyzedQuestion(editor, { question_text: 'Enter new question here.', effective_bloom_level: 2, marks: 10 }, 'append_row');
    return;
  }

  tbody.appendChild(tr);
  editor.commands.setContent(doc.body.innerHTML, true);
}

/**
 * Automatically renumbers all primary Q.01 / Q.1 / 1. rows or headings cleanly across the paper.
 */
export function autoNumberQuestions(editor) {
  if (!editor) return;
  const html = editor.getHTML();
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const tables = Array.from(doc.querySelectorAll('table')).filter(
    (tbl) => !tbl.classList.contains('qp-code-boxes') && !tbl.classList.contains('qp-meta-grid')
  );

  if (tables.length > 0) {
    let counter = 1;
    tables.forEach((tbl) => {
      const isZeroPad = tbl.classList.contains('qp-vtu-table') || tbl.classList.contains('qp-simple-table');
      const isPlainDot = tbl.classList.contains('qp-anna-parta') || tbl.classList.contains('qp-anna-partb');
      const rows = Array.from(tbl.querySelectorAll('tr'));
      rows.forEach((r) => {
        const firstCell = r.cells?.[0];
        if (!firstCell || firstCell.tagName === 'TH') return;
        if (firstCell.classList.contains('qp-or-cell') || firstCell.classList.contains('qp-module-cell')) return;
        const txt = firstCell.textContent.trim();
        if (/^(Q\.?\s*\d+|\d+\.?)$/i.test(txt)) {
          let label = '';
          if (isZeroPad) label = `Q.${String(counter).padStart(2, '0')}`;
          else if (isPlainDot) label = `${counter}.`;
          else if (tbl.classList.contains('qp-coep-table')) label = `Q${counter}`;
          else label = `Q.${counter}`;
          const p = firstCell.querySelector('p');
          if (p) p.textContent = label;
          else firstCell.textContent = label;
          counter += 1;
        }
      });
    });
  } else {
    let counter = 1;
    doc.querySelectorAll('p').forEach((p) => {
      const m = p.innerHTML.match(/^(\s*<strong>\s*)?Q\.?\s*\d+\.?(\s*<\/strong>)?/i);
      if (m) {
        p.innerHTML = p.innerHTML.replace(
          /^(\s*<strong>\s*)?Q\.?\s*\d+\.?(\s*<\/strong>)?/i,
          `<strong>Q.${String(counter).padStart(2, '0')}.</strong>`
        );
        counter += 1;
      }
    });
  }

  editor.commands.setContent(doc.body.innerHTML, true);
}

/**
 * Counts A4 pages (separated by pageBreak nodes) and identifies the page currently containing the cursor.
 */
export function getPageStats(editor) {
  if (!editor?.state?.doc) {
    return { currentPage: 1, totalPages: 1 };
  }
  const doc = editor.state.doc;
  const cursorPos = editor.state.selection?.$from?.pos ?? 0;
  let totalPages = 1;
  let currentPage = 1;

  doc.forEach((node, offset) => {
    if (node.type.name === 'pageBreak') {
      totalPages += 1;
      if (cursorPos > offset) {
        currentPage = totalPages;
      }
    }
  });

  return { currentPage, totalPages };
}

/**
 * Appends a fresh A4 Page at the bottom of the question paper document and moves cursor to it.
 */
export function addPageAtBottom(editor) {
  if (!editor) return;
  const endPos = editor.state.doc.content.size;
  editor
    .chain()
    .focus(endPos)
    .insertContentAt(endPos, [
      { type: 'pageBreak' },
      { type: 'paragraph' },
    ])
    .run();
}

/**
 * Deletes the A4 page slice currently containing the cursor (or returns reason when only 1 page remains).
 */
export function deleteCurrentPage(editor) {
  if (!editor?.state?.doc) return { deleted: false, reason: 'Editor not ready' };

  const doc = editor.state.doc;
  const cursorPos = editor.state.selection?.$from?.pos ?? 0;

  const pages = [];
  let pageStart = 0;
  let precedingBreak = null;

  doc.forEach((node, offset) => {
    const nodeEnd = offset + node.nodeSize;
    if (node.type.name === 'pageBreak') {
      pages.push({
        from: pageStart,
        to: offset,
        breakBefore: precedingBreak,
        breakAfter: { from: offset, to: nodeEnd },
      });
      precedingBreak = { from: offset, to: nodeEnd };
      pageStart = nodeEnd;
    }
  });

  pages.push({
    from: pageStart,
    to: doc.content.size,
    breakBefore: precedingBreak,
    breakAfter: null,
  });

  if (pages.length <= 1) {
    return { deleted: false, reason: 'Cannot delete the only page.' };
  }

  let targetIdx = pages.findIndex((p) => cursorPos >= p.from && cursorPos <= p.to);
  if (targetIdx === -1) {
    targetIdx = pages.length - 1;
  }

  const targetPage = pages[targetIdx];
  const delFrom = targetIdx > 0 && targetPage.breakBefore ? targetPage.breakBefore.from : targetPage.from;
  const delTo = targetIdx === 0 && targetPage.breakAfter ? targetPage.breakAfter.to : targetPage.to;

  const { tr } = editor.state;
  tr.delete(delFrom, delTo);
  editor.view.dispatch(tr);
  editor.commands.focus();
  return { deleted: true };
}

/**
 * Canva-like column width +/- adjustment for the active table column containing the cursor
 * (works alongside direct click-and-drag column borders on mouse & touchscreens).
 */
export function adjustSelectedColumnWidth(editor, deltaPx) {
  if (!editor?.state?.selection) return false;
  const { $from } = editor.state.selection;

  let tableDepth = -1;
  let cellDepth = -1;
  for (let d = $from.depth; d > 0; d -= 1) {
    const name = $from.node(d).type.name;
    if (cellDepth === -1 && (name === 'tableCell' || name === 'tableHeader')) {
      cellDepth = d;
    }
    if (name === 'table') {
      tableDepth = d;
      break;
    }
  }
  if (tableDepth === -1 || cellDepth === -1) return false;

  const tablePos = $from.before(tableDepth);
  const tableNode = $from.node(tableDepth);
  const targetCellPos = $from.before(cellDepth);

  const numRows = tableNode.childCount;
  let maxCols = 0;
  for (let r = 0; r < numRows; r += 1) {
    const row = tableNode.child(r);
    let cSum = 0;
    for (let i = 0; i < row.childCount; i += 1) {
      cSum += row.child(i).attrs.colspan || 1;
    }
    if (cSum > maxCols) maxCols = cSum;
  }
  if (maxCols === 0) return false;

  const occupied = Array.from({ length: numRows }, () => Array(maxCols).fill(false));
  const cellRecords = [];
  let targetCol = -1;

  let rowOffset = 0;
  for (let r = 0; r < numRows; r += 1) {
    const row = tableNode.child(r);
    const rowContentStart = tablePos + 1 + rowOffset + 1;
    let cPtr = 0;
    let cellOffset = 0;

    for (let i = 0; i < row.childCount; i += 1) {
      const cell = row.child(i);
      const cellPos = rowContentStart + cellOffset;
      while (cPtr < maxCols && occupied[r][cPtr]) cPtr += 1;

      const cs = cell.attrs.colspan || 1;
      const rs = cell.attrs.rowspan || 1;
      for (let rr = r; rr < Math.min(numRows, r + rs); rr += 1) {
        for (let cc = cPtr; cc < Math.min(maxCols, cPtr + cs); cc += 1) {
          occupied[rr][cc] = true;
        }
      }

      if (cellPos === targetCellPos) {
        targetCol = cPtr;
      }
      cellRecords.push({ cell, cellPos, colStart: cPtr, colspan: cs });
      cPtr += cs;
      cellOffset += cell.nodeSize;
    }
    rowOffset += row.nodeSize;
  }

  if (targetCol === -1) return false;

  // Measure actual rendered cell width if colwidth hasn't been set yet
  let measuredFallback = Math.round(690 / maxCols);
  try {
    const domCell = editor.view.nodeDOM(targetCellPos);
    if (domCell?.offsetWidth) {
      measuredFallback = domCell.offsetWidth;
    }
  } catch {
    // ignore DOM read failure
  }

  const { tr } = editor.state;
  let newTargetWidth = null;

  cellRecords.forEach(({ cell, cellPos, colStart, colspan }) => {
    if (targetCol >= colStart && targetCol < colStart + colspan) {
      const localIdx = targetCol - colStart;
      const existing = Array.isArray(cell.attrs.colwidth)
        ? [...cell.attrs.colwidth]
        : Array(colspan).fill(measuredFallback);
      while (existing.length < colspan) existing.push(measuredFallback);
      const curW = existing[localIdx] || measuredFallback;
      if (newTargetWidth === null) {
        newTargetWidth = Math.max(24, Math.min(580, Math.round(curW + deltaPx)));
      }
      existing[localIdx] = newTargetWidth;
      tr.setNodeMarkup(cellPos, null, {
        ...cell.attrs,
        colwidth: existing,
      });
    }
  });

  editor.view.dispatch(tr);
  return true;
}

/**
 * Clears custom fixed widths on every column in the selected table so widths reset cleanly.
 */
export function resetTableColumnWidths(editor) {
  if (!editor?.state?.selection) return false;
  const { $from } = editor.state.selection;
  let tableDepth = -1;
  for (let d = $from.depth; d > 0; d -= 1) {
    if ($from.node(d).type.name === 'table') {
      tableDepth = d;
      break;
    }
  }
  if (tableDepth === -1) return false;

  const tablePos = $from.before(tableDepth);
  const tableNode = $from.node(tableDepth);
  const { tr } = editor.state;

  let rowOffset = 0;
  for (let r = 0; r < tableNode.childCount; r += 1) {
    const row = tableNode.child(r);
    const rowContentStart = tablePos + 1 + rowOffset + 1;
    let cellOffset = 0;
    for (let i = 0; i < row.childCount; i += 1) {
      const cell = row.child(i);
      const cellPos = rowContentStart + cellOffset;
      if (cell.attrs.colwidth) {
        tr.setNodeMarkup(cellPos, null, { ...cell.attrs, colwidth: null });
      }
      cellOffset += cell.nodeSize;
    }
    rowOffset += row.nodeSize;
  }

  editor.view.dispatch(tr);
  return true;
}

