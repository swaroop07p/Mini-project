"""
ml/engineering_taxonomy.py - Comprehensive Engineering Branch, Subject, and Topic Taxonomy.
Tailored for Engineering Academics (CSE, ECE, EEE, MECH, CIVIL, FIRST_YEAR / Basic Sciences).
Includes fine-grained topic_keywords for accurate topic disambiguation.
"""

ENGINEERING_TAXONOMY = {
    "CSE": {
        "name": "Computer Science & Engineering / Information Technology",
        "subjects": {
            "Data Structures & Algorithms": {
                "topics": [
                    "Arrays & Linked Lists", "Stacks & Queues", "Trees & Hierarchical Structures",
                    "Binary Search Trees & AVL Trees", "B-Trees & Heaps", "Graph Algorithms",
                    "Shortest Path & MST", "Sorting & Searching", "Dynamic Programming",
                    "Greedy Algorithms", "Divide & Conquer", "Hashing & Hash Tables",
                    "Complexity Analysis & Big-O", "Backtracking & Recursion"
                ],
                "keywords": [
                    "array", "linked list", "stack", "queue", "binary tree", "bst", "avl tree",
                    "heap", "min heap", "max heap", "priority queue", "graph", "dijkstra",
                    "kruskal", "prim", "bfs", "dfs", "quicksort", "mergesort", "heapsort",
                    "binary search", "dynamic programming", "knapsack", "greedy", "divide and conquer",
                    "hashing", "hash table", "hash map", "linear probing", "quadratic probing",
                    "time complexity", "space complexity", "big-o", "asymptotic", "recursion",
                    "in-order traversal", "pre-order", "post-order", "topological sort",
                    "floyd warshall", "bellman ford", "backtracking", "n-queens", "red-black tree",
                    "skip list", "segment tree", "trie"
                ],
                "topic_keywords": {
                    "Arrays & Linked Lists": ["array", "linked list", "doubly linked", "circular linked", "pointer"],
                    "Stacks & Queues": ["stack", "queue", "deque", "circular queue", "postfix", "infix", "lifo", "fifo"],
                    "Trees & Hierarchical Structures": ["binary tree", "traversal", "in-order", "pre-order", "post-order", "tree height"],
                    "Binary Search Trees & AVL Trees": ["bst", "binary search tree", "avl", "rotation", "balance factor"],
                    "B-Trees & Heaps": ["b-tree", "heap", "priority queue", "min-heap", "max-heap", "heapify"],
                    "Graph Algorithms": ["graph", "bfs", "dfs", "topological", "adjacency", "connected component"],
                    "Shortest Path & MST": ["dijkstra", "kruskal", "prim", "mst", "spanning tree", "shortest path", "bellman", "floyd"],
                    "Sorting & Searching": ["quicksort", "mergesort", "bubble sort", "insertion sort", "binary search", "pivot"],
                    "Dynamic Programming": ["dynamic programming", "knapsack", "memoization", "lcs", "matrix chain", "optimal substructure"],
                    "Greedy Algorithms": ["greedy", "huffman", "fractional knapsack", "activity selection"],
                    "Divide & Conquer": ["divide and conquer", "strassen", "master theorem", "recurrence"],
                    "Hashing & Hash Tables": ["hash", "hashing", "collision", "linear probing", "quadratic probing", "chaining", "open addressing"],
                    "Complexity Analysis & Big-O": ["time complexity", "space complexity", "big-o", "asymptotic", "worst-case", "theta", "omega"],
                    "Backtracking & Recursion": ["backtracking", "recursion", "n-queens", "subset sum", "hamiltonian"]
                }
            },
            "Database Management Systems": {
                "topics": [
                    "Relational Model & Algebra", "SQL Querying", "ER & Relational Modeling",
                    "Normalization & Dependencies", "Transaction & Concurrency", "ACID Properties",
                    "Two-Phase Locking (2PL)", "Storage & Indexing", "B+ Tree Indexing",
                    "NoSQL & Distributed Databases", "Query Optimization"
                ],
                "keywords": [
                    "rdbms", "database", "relational database", "sql", "select", "join", "group by",
                    "subquery", "er diagram", "entity relationship", "normalization", "1nf", "2nf",
                    "3nf", "bcnf", "functional dependency", "transaction", "acid", "atomicity",
                    "durability", "concurrency control", "2pl", "two-phase locking", "serializability",
                    "b+ tree", "b-tree index", "hash index", "relational algebra", "primary key",
                    "foreign key", "candidate key", "nosql", "mongodb", "write-ahead logging",
                    "query optimization", "trigger", "stored procedure", "view"
                ],
                "topic_keywords": {
                    "Relational Model & Algebra": ["relational algebra", "relational model", "tuple calculus", "candidate key", "foreign key"],
                    "SQL Querying": ["sql", "select", "join", "inner join", "group by", "having", "subquery", "salary", "table", "trigger"],
                    "ER & Relational Modeling": ["er diagram", "entity", "weak entity", "cardinality", "er model", "schema"],
                    "Normalization & Dependencies": ["normalization", "1nf", "2nf", "3nf", "bcnf", "4nf", "functional dependency", "decomposition"],
                    "Transaction & Concurrency": ["transaction", "concurrency", "serializability", "conflict serializable", "schedule", "timestamp ordering"],
                    "ACID Properties": ["acid", "atomicity", "consistency", "isolation", "durability", "write-ahead logging"],
                    "Two-Phase Locking (2PL)": ["2pl", "two-phase locking", "strict 2pl", "shared lock", "exclusive lock", "deadlock detection"],
                    "Storage & Indexing": ["indexing", "dense index", "sparse index", "clustered index", "disk i/o", "hash index"],
                    "B+ Tree Indexing": ["b+ tree", "b-tree", "range query", "leaf node", "order of b+"],
                    "NoSQL & Distributed Databases": ["nosql", "mongodb", "cap theorem", "sharding", "replication", "document store"],
                    "Query Optimization": ["query optimization", "execution plan", "cost estimation", "join ordering"]
                }
            },
            "Operating Systems": {
                "topics": [
                    "Process Management & Scheduling", "CPU Scheduling (FCFS, SJF, RR)",
                    "Threads & Multithreading", "Synchronization & Concurrency", "Semaphores & Mutex",
                    "Deadlocks & Prevention", "Banker's Algorithm", "Memory Management & Paging",
                    "Virtual Memory & Page Replacement", "Storage & File Systems", "Disk Scheduling"
                ],
                "keywords": [
                    "operating system", "os", "process", "pcb", "thread", "multithreading",
                    "cpu scheduling", "round robin", "sjf", "fcfs", "priority scheduling",
                    "synchronization", "critical section", "peterson", "semaphore", "mutex",
                    "monitor", "deadlock", "banker's algorithm", "resource allocation graph",
                    "virtual memory", "paging", "tlb", "page fault", "thrashing", "lru", "fifo",
                    "optimal page", "segmentation", "file system", "inode", "kernel", "context switch",
                    "system call", "fork", "disk scheduling", "scan", "c-scan", "sstf"
                ],
                "topic_keywords": {
                    "Process Management & Scheduling": ["process", "pcb", "context switch", "system call", "fork", "process state"],
                    "CPU Scheduling (FCFS, SJF, RR)": ["cpu scheduling", "fcfs", "sjf", "round robin", "turnaround time", "waiting time", "gantt"],
                    "Threads & Multithreading": ["thread", "multithreading", "user-level thread", "kernel thread", "pthreads"],
                    "Synchronization & Concurrency": ["synchronization", "critical section", "race condition", "peterson", "bounded buffer"],
                    "Semaphores & Mutex": ["semaphore", "mutex", "producer-consumer", "dining philosophers", "readers-writers"],
                    "Deadlocks & Prevention": ["deadlock", "coffman", "mutual exclusion", "hold and wait", "circular wait", "prevention", "recovery"],
                    "Banker's Algorithm": ["banker", "safe state", "safety algorithm", "available", "allocation", "need matrix"],
                    "Memory Management & Paging": ["paging", "segmentation", "page table", "tlb", "internal fragmentation", "external fragmentation"],
                    "Virtual Memory & Page Replacement": ["virtual memory", "demand paging", "page fault", "lru", "fifo", "thrashing", "belady"],
                    "Storage & File Systems": ["file system", "inode", "fat", "directory", "indirect block", "allocation method"],
                    "Disk Scheduling": ["disk scheduling", "seek time", "scan", "c-scan", "sstf", "look"]
                }
            },
            "Computer Networks": {
                "topics": [
                    "OSI & TCP/IP Architecture", "Physical & Data Link Layer", "Error Control & CRC",
                    "MAC Protocols (CSMA/CD, Aloha)", "Network Layer & Routing", "Subnetting & CIDR",
                    "Routing Protocols (RIP, OSPF, BGP)", "Transport Layer & Reliability",
                    "TCP Handshake & Congestion Control", "Application Layer (DNS, HTTP, SMTP)",
                    "Network Security & Cryptography"
                ],
                "keywords": [
                    "computer network", "osi model", "tcp/ip", "packet", "ethernet", "csma/cd",
                    "csma/ca", "aloha", "crc", "checksum", "hamming", "framing", "sliding window",
                    "go-back-n", "selective repeat", "ip address", "ipv4", "ipv6", "subnet",
                    "subnetting", "cidr", "nat", "arp", "icmp", "router", "routing", "distance vector",
                    "link state", "rip", "ospf", "bgp", "tcp", "udp", "three-way handshake",
                    "congestion control", "slow start", "aimd", "dns", "http", "https", "smtp",
                    "dhcp", "socket", "message broker", "distributed message", "publish-subscribe",
                    "firewall", "rsa", "aes", "tls", "ssl", "cryptography"
                ],
                "topic_keywords": {
                    "OSI & TCP/IP Architecture": ["osi", "tcp/ip", "protocol stack", "encapsulation", "seven layers"],
                    "Physical & Data Link Layer": ["framing", "bit stuffing", "byte stuffing", "sliding window", "stop and wait", "go-back-n"],
                    "Error Control & CRC": ["crc", "cyclic redundancy", "checksum", "hamming code", "parity", "error detection"],
                    "MAC Protocols (CSMA/CD, Aloha)": ["mac", "csma/cd", "csma/ca", "aloha", "slotted aloha", "ethernet", "collision"],
                    "Network Layer & Routing": ["network layer", "ip packet", "fragmentation", "arp", "icmp", "nat", "distance vector", "link state"],
                    "Subnetting & CIDR": ["subnet", "subnetting", "cidr", "subnet mask", "broadcast address", "supernetting"],
                    "Routing Protocols (RIP, OSPF, BGP)": ["rip", "ospf", "bgp", "autonomous system", "count to infinity"],
                    "Transport Layer & Reliability": ["udp", "tcp", "port number", "multiplexing", "flow control", "socket"],
                    "TCP Handshake & Congestion Control": ["three-way handshake", "syn", "ack", "congestion control", "slow start", "aimd", "cwnd"],
                    "Application Layer (DNS, HTTP, SMTP)": ["dns", "http", "smtp", "ftp", "dhcp", "pop3", "imap", "message broker", "publish-subscribe"],
                    "Network Security & Cryptography": ["rsa", "aes", "des", "diffie-hellman", "tls", "ssl", "firewall", "digital signature", "symmetric", "asymmetric"]
                }
            },
            "Computer Organization & Architecture": {
                "topics": [
                    "Instruction Set & Addressing", "RISC vs CISC", "Computer Arithmetic & ALU",
                    "Booth's Multiplication", "Pipelining & Hazards", "Memory Hierarchy & Cache",
                    "Cache Mapping (Direct, Set-Associative)", "I/O Organization & DMA", "Microprogramming"
                ],
                "keywords": [
                    "computer architecture", "computer organization", "instruction set", "isa",
                    "addressing mode", "risc", "cisc", "alu", "booth's", "restoring division",
                    "ieee 754", "floating point", "pipeline", "pipelining", "structural hazard",
                    "data hazard", "control hazard", "branch prediction", "forwarding", "stall",
                    "cache memory", "cache hit", "cache miss", "hit ratio", "amat",
                    "direct mapping", "set-associative", "write-back", "write-through", "dma",
                    "interrupt", "programmed i/o", "microprogramming", "control unit", "von neumann", "harvard"
                ],
                "topic_keywords": {
                    "Instruction Set & Addressing": ["isa", "instruction format", "addressing mode", "opcode", "zero-address"],
                    "RISC vs CISC": ["risc", "cisc", "load-store", "fixed-length instruction"],
                    "Computer Arithmetic & ALU": ["alu", "carry lookahead", "ripple carry", "ieee 754", "floating point", "two's complement"],
                    "Booth's Multiplication": ["booth", "signed multiplication", "bit-pair recoding", "restoring division"],
                    "Pipelining & Hazards": ["pipeline", "pipelining", "hazard", "data hazard", "structural hazard", "control hazard", "speedup", "forwarding"],
                    "Memory Hierarchy & Cache": ["memory hierarchy", "cache hit", "cache miss", "hit ratio", "average memory access", "amat", "write-back"],
                    "Cache Mapping (Direct, Set-Associative)": ["direct mapped", "set-associative", "fully associative", "tag bits", "block offset"],
                    "I/O Organization & DMA": ["dma", "direct memory access", "cycle stealing", "interrupt", "bus arbitration"],
                    "Microprogramming": ["microprogram", "hardwired control", "control memory", "microinstruction"]
                }
            },
            "Theory of Computation & Automata": {
                "topics": [
                    "Finite Automata & Regular Languages", "DFA & NFA Construction",
                    "Regular Expressions", "Pumping Lemma & Non-Regularity",
                    "Context-Free Grammars (CFG) & Pushdown Automata",
                    "Turing Machines & Computability", "Decidability & Halting Problem", "Chomsky Hierarchy"
                ],
                "keywords": [
                    "automata", "toc", "dfa", "nfa", "epsilon-nfa", "finite state machine",
                    "moore machine", "mealy machine", "myhill-nerode", "regular expression",
                    "regular language", "pumping lemma", "context-free grammar", "cfg", "ambiguous grammar",
                    "chomsky normal form", "cnf", "greibach", "pushdown automata", "pda",
                    "turing machine", "halting problem", "decidability", "undecidable", "recursive",
                    "recursively enumerable", "rice theorem", "chomsky hierarchy", "np-complete", "p vs np"
                ],
                "topic_keywords": {
                    "Finite Automata & Regular Languages": ["finite automata", "moore", "mealy", "closure properties", "myhill"],
                    "DFA & NFA Construction": ["dfa", "nfa", "subset construction", "epsilon", "minimization"],
                    "Regular Expressions": ["regular expression", "arden's theorem", "kleene"],
                    "Pumping Lemma & Non-Regularity": ["pumping lemma", "non-regular", "not regular"],
                    "Context-Free Grammars (CFG) & Pushdown Automata": ["cfg", "context-free", "pda", "pushdown", "cnf", "chomsky normal", "parse tree", "ambiguous"],
                    "Turing Machines & Computability": ["turing machine", "multi-tape", "universal turing", "church-turing"],
                    "Decidability & Halting Problem": ["halting problem", "decidable", "undecidable", "rice", "post correspondence", "pcp"],
                    "Chomsky Hierarchy": ["chomsky hierarchy", "type-0", "type-1", "type-2", "type-3", "np-complete", "np-hard"]
                }
            },
            "Software Engineering": {
                "topics": [
                    "SDLC Models (Waterfall, Agile, Scrum)", "Requirements Engineering & SRS",
                    "Software Design & UML", "Software Testing (White-box, Black-box)",
                    "Software Quality & Metrics", "Software Maintenance"
                ],
                "keywords": [
                    "software engineering", "sdlc", "waterfall", "agile", "scrum", "kanban",
                    "spiral model", "prototyping", "srs", "requirements engineering",
                    "functional requirement", "non-functional", "uml", "use case", "class diagram",
                    "sequence diagram", "cohesion", "coupling", "software testing", "unit testing",
                    "integration testing", "black-box", "white-box", "equivalence partitioning",
                    "boundary value", "cyclomatic complexity", "cocomo", "function point",
                    "verification and validation", "software maintenance", "regression testing"
                ],
                "topic_keywords": {
                    "SDLC Models (Waterfall, Agile, Scrum)": ["sdlc", "waterfall", "agile", "scrum", "sprint", "spiral", "v-model", "rapidly changing"],
                    "Requirements Engineering & SRS": ["srs", "requirements", "elicitation", "feasibility", "use case"],
                    "Software Design & UML": ["uml", "class diagram", "sequence diagram", "cohesion", "coupling", "modular"],
                    "Software Testing (White-box, Black-box)": ["testing", "black-box", "white-box", "boundary value", "equivalence", "unit test", "cyclomatic"],
                    "Software Quality & Metrics": ["cocomo", "function point", "iso 9001", "cmmi", "quality assurance", "six sigma"],
                    "Software Maintenance": ["maintenance", "corrective", "adaptive", "perfective", "reverse engineering", "refactoring"]
                }
            },
            "Artificial Intelligence & Machine Learning": {
                "topics": [
                    "Supervised & Unsupervised Learning", "Classification & Regression",
                    "Neural Networks & Deep Learning", "Clustering & Dimensionality Reduction",
                    "Optimization & Gradient Descent", "NLP & Computer Vision"
                ],
                "keywords": [
                    "machine learning", "artificial intelligence", "supervised learning", "unsupervised",
                    "reinforcement learning", "q-learning", "a* search", "alpha-beta pruning",
                    "minimax", "decision tree", "id3", "entropy", "information gain", "random forest",
                    "svm", "support vector", "logistic regression", "linear regression", "naive bayes",
                    "neural network", "ann", "mlp", "deep learning", "cnn", "rnn", "lstm", "transformer",
                    "self-attention", "backpropagation", "activation function", "relu", "sigmoid",
                    "gradient descent", "overfitting", "regularization", "bias-variance", "k-means",
                    "clustering", "dbscan", "pca", "roc auc", "confusion matrix", "precision recall", "nlp"
                ],
                "topic_keywords": {
                    "Supervised & Unsupervised Learning": ["supervised", "unsupervised", "reinforcement", "bias-variance", "overfitting", "cross-validation"],
                    "Classification & Regression": ["classification", "regression", "logistic", "decision tree", "svm", "random forest", "naive bayes"],
                    "Neural Networks & Deep Learning": ["neural network", "ann", "backpropagation", "cnn", "rnn", "lstm", "transformer", "deep learning", "perceptron"],
                    "Clustering & Dimensionality Reduction": ["k-means", "clustering", "hierarchical clustering", "dbscan", "pca", "lda"],
                    "Optimization & Gradient Descent": ["gradient descent", "sgd", "adam", "loss function", "convex", "learning rate"],
                    "NLP & Computer Vision": ["nlp", "tokenization", "tf-idf", "word2vec", "bert", "image classification", "object detection", "a*"]
                }
            },
            "Object-Oriented Programming (Java)": {
                "keywords": [
                    "java", "oop", "object oriented", "class", "object", "inheritance",
                    "polymorphism", "encapsulation", "abstraction", "interface", "abstract class",
                    "overloading", "overriding", "constructor", "jvm", "bytecode", "jdk",
                    "exception handling", "try catch", "finally", "throw", "throws",
                    "multithreading", "thread", "runnable", "synchronized", "package",
                    "collections", "arraylist", "hashmap", "generics", "lambda", "stream",
                    "swing", "awt", "jdbc", "file handling", "serialization", "super", "this"
                ],
                "topics": [
                    "OOP Principles & Classes",
                    "Inheritance & Polymorphism",
                    "Interfaces & Packages",
                    "Exception Handling",
                    "Multithreading & Synchronization",
                    "Collections & Generics"
                ],
                "topic_keywords": {
                    "OOP Principles & Classes": ["class", "object", "encapsulation", "abstraction", "constructor", "this", "static", "lexical", "data types", "java"],
                    "Inheritance & Polymorphism": ["inheritance", "super", "extends", "polymorphism", "overloading", "overriding", "dynamic dispatch", "final"],
                    "Interfaces & Packages": ["interface", "implements", "multiple inheritance", "abstract class", "package", "access specifier"],
                    "Exception Handling": ["exception", "try", "catch", "finally", "throw", "throws", "checked", "unchecked", "custom exception"],
                    "Multithreading & Synchronization": ["thread", "runnable", "multithreading", "synchronized", "deadlock", "wait", "notify", "lifecycle"],
                    "Collections & Generics": ["arraylist", "linkedlist", "hashmap", "hashset", "generics", "iterator", "collections", "lambda"]
                }
            }
        }
    },
    "ECE": {
        "name": "Electronics & Communication Engineering",
        "subjects": {
            "Digital Electronics & Logic Design": {
                "topics": [
                    "Boolean Algebra & Simplification", "Karnaugh Maps (K-map)", "Combinational Logic Circuits",
                    "Adders & Multiplexers", "Sequential Logic Circuits", "Flip-Flops (SR, JK, D, T)",
                    "Registers & Counters", "Finite State Machines", "Logic Families (TTL, CMOS)"
                ],
                "keywords": [
                    "boolean algebra", "de morgan", "sop", "pos", "quine-mccluskey", "k-map",
                    "karnaugh map", "don't care", "logic gate", "nand", "nor", "xor", "universal gate",
                    "combinational circuit", "multiplexer", "mux", "demux", "decoder", "encoder",
                    "half adder", "full adder", "carry lookahead adder", "subtractor", "comparator",
                    "sequential circuit", "flip-flop", "sr flip-flop", "jk flip-flop", "d flip-flop",
                    "t flip-flop", "race-around", "master-slave", "latch", "synchronous counter",
                    "asynchronous counter", "ripple counter", "up/down counter", "mod-n", "shift register",
                    "ring counter", "johnson counter", "excitation table", "state diagram", "ttl", "cmos logic"
                ],
                "topic_keywords": {
                    "Boolean Algebra & Simplification": ["boolean", "de morgan", "sop", "pos", "minterm", "maxterm", "quine"],
                    "Karnaugh Maps (K-map)": ["k-map", "karnaugh", "don't care", "prime implicant"],
                    "Combinational Logic Circuits": ["combinational", "decoder", "encoder", "priority encoder", "magnitude comparator"],
                    "Adders & Multiplexers": ["adder", "subtractor", "half adder", "full adder", "multiplexer", "mux", "demux"],
                    "Sequential Logic Circuits": ["sequential", "latch", "race-around", "clocked"],
                    "Flip-Flops (SR, JK, D, T)": ["flip-flop", "jk", "sr", "d flip", "t flip", "master-slave", "characteristic equation"],
                    "Registers & Counters": ["counter", "register", "up/down", "ripple", "synchronous", "shift register", "excitation"],
                    "Finite State Machines": ["fsm", "state diagram", "state table", "mealy", "moore", "state reduction"],
                    "Logic Families (TTL, CMOS)": ["ttl", "ecl", "cmos", "fan-out", "noise margin", "propagation delay"]
                }
            },
            "Digital Signal Processing": {
                "topics": [
                    "Discrete-Time Signals & Systems", "Z-Transform & Properties",
                    "DFT & FFT Algorithms", "Radix-2 FFT (DIT, DIF)", "IIR Filter Design",
                    "Butterworth & Chebyshev Filters", "FIR Filter Design & Windows", "Multirate DSP"
                ],
                "keywords": [
                    "dsp", "digital signal processing", "discrete-time", "lti system", "impulse response",
                    "linear convolution", "circular convolution", "overlap-add", "overlap-save",
                    "z-transform", "roc", "region of convergence", "inverse z-transform", "dft", "idft",
                    "fft", "fast fourier", "radix-2", "dit", "dif", "butterfly", "twiddle factor",
                    "butterworth", "chebyshev", "bilinear transformation", "impulse invariant",
                    "iir filter", "fir filter", "linear phase", "gibbs phenomenon", "window function",
                    "hamming window", "hanning", "kaiser", "nyquist", "sampling", "decimation", "interpolation"
                ],
                "topic_keywords": {
                    "Discrete-Time Signals & Systems": ["discrete-time", "lti", "linear convolution", "causality", "stability"],
                    "Z-Transform & Properties": ["z-transform", "roc", "region of convergence", "difference equation"],
                    "DFT & FFT Algorithms": ["dft", "idft", "circular convolution", "twiddle", "overlap"],
                    "Radix-2 FFT (DIT, DIF)": ["fft", "radix-2", "dit", "dif", "decimation in time", "decimation in frequency", "butterfly"],
                    "IIR Filter Design": ["iir", "bilinear transformation", "impulse invariant", "frequency warping"],
                    "Butterworth & Chebyshev Filters": ["butterworth", "chebyshev", "passband", "stopband", "poles"],
                    "FIR Filter Design & Windows": ["fir", "linear phase", "hamming", "hanning", "rectangular window", "kaiser", "gibbs"],
                    "Multirate DSP": ["multirate", "decimation", "interpolation", "sampling rate", "polyphase"]
                }
            },
            "Microprocessors & Microcontrollers": {
                "topics": [
                    "8085 Microprocessor Architecture", "8086 Architecture & Assembly",
                    "8051 Microcontroller", "Addressing Modes & Instruction Set",
                    "Peripheral Interfacing (8255, 8254, 8259)", "ADC & DAC Interfacing",
                    "Interrupts & Timers", "Embedded C Programming"
                ],
                "keywords": [
                    "microprocessor", "microcontroller", "8085", "8086", "8051", "arm cortex",
                    "assembly language", "biu", "eu", "segmented memory", "physical address",
                    "register organization", "accumulator", "flag register", "stack pointer",
                    "addressing mode", "8255", "ppi", "bsr mode", "8254", "8259", "pic", "8251",
                    "usart", "timer 0", "timer 1", "tmod", "tcon", "scon", "interrupt", "ivt",
                    "adc 0808", "dac 0808", "stepper motor", "lcd interfacing", "embedded c"
                ],
                "topic_keywords": {
                    "8085 Microprocessor Architecture": ["8085", "ale", "trap", "rst", "timing diagram", "machine cycle"],
                    "8086 Architecture & Assembly": ["8086", "biu", "execution unit", "segment", "physical address", "queue"],
                    "8051 Microcontroller": ["8051", "sfr", "psw", "internal ram", "port", "ea pin"],
                    "Addressing Modes & Instruction Set": ["addressing mode", "movx", "indexed", "immediate", "register indirect"],
                    "Peripheral Interfacing (8255, 8254, 8259)": ["8255", "ppi", "bsr", "8254", "8259", "8251", "control word"],
                    "ADC & DAC Interfacing": ["adc", "dac", "0808", "soc", "eoc", "stepper motor", "lcd"],
                    "Interrupts & Timers": ["interrupt", "timer", "mode 2", "tmod", "tcon", "baud rate", "square wave"],
                    "Embedded C Programming": ["embedded c", "arm", "pwm", "gpio", "uart", "spi", "i2c"]
                }
            },
            "Analog Circuits & Linear ICs": {
                "topics": [
                    "BJT & MOSFET Amplifiers", "Frequency Response & Feedback",
                    "Op-Amp Fundamentals & Configurations", "Inverting & Non-Inverting Op-Amp",
                    "Op-Amp Applications", "Schmitt Trigger & Comparators",
                    "555 Timer & Multivibrators", "Active Filters & Voltage Regulators"
                ],
                "keywords": [
                    "analog circuit", "bjt", "mosfet", "ce amplifier", "small-signal", "hybrid-pi",
                    "frequency response", "negative feedback", "current series", "voltage shunt",
                    "oscillator", "wien bridge", "phase shift", "op-amp", "operational amplifier",
                    "741", "inverting", "non-inverting", "closed-loop gain", "slew rate", "cmrr",
                    "virtual ground", "instrumentation amplifier", "integrator", "differentiator",
                    "schmitt trigger", "utp", "ltp", "comparator", "555 timer", "astable", "monostable",
                    "multivibrator", "duty cycle", "active filter", "voltage regulator", "7805", "pll"
                ],
                "topic_keywords": {
                    "BJT & MOSFET Amplifiers": ["bjt", "mosfet", "amplifier", "biasing", "q-point", "class a", "class ab", "push-pull"],
                    "Frequency Response & Feedback": ["feedback", "topology", "bandwidth", "miller", "oscillator", "barkhausen"],
                    "Op-Amp Fundamentals & Configurations": ["op-amp", "operational amplifier", "cmrr", "slew rate", "offset", "differential"],
                    "Inverting & Non-Inverting Op-Amp": ["inverting", "non-inverting", "virtual ground", "voltage follower", "closed-loop gain"],
                    "Op-Amp Applications": ["instrumentation", "summing", "integrator", "differentiator", "precision rectifier"],
                    "Schmitt Trigger & Comparators": ["schmitt trigger", "utp", "ltp", "hysteresis", "comparator", "zero crossing"],
                    "555 Timer & Multivibrators": ["555", "astable", "monostable", "multivibrator", "duty cycle"],
                    "Active Filters & Voltage Regulators": ["active filter", "sallen-key", "voltage regulator", "lm723", "pll"]
                }
            },
            "Communication Systems": {
                "topics": [
                    "Analog Modulation (AM, FM, PM)", "Digital Modulation (ASK, FSK, PSK, QAM)",
                    "Sampling & Quantization (PCM, DPCM)", "Information Theory & Channel Capacity",
                    "Antenna & Wave Propagation", "Wireless & Cellular Communication"
                ],
                "keywords": [
                    "communication system", "modulation", "amplitude modulation", "am", "dsb-sc", "ssb",
                    "frequency modulation", "fm", "carson's rule", "superheterodyne", "ask", "fsk",
                    "psk", "bpsk", "qpsk", "qam", "constellation", "sampling theorem", "quantization",
                    "pcm", "pulse code modulation", "dpcm", "delta modulation", "snr", "bit error rate",
                    "ber", "shannon", "channel capacity", "entropy", "huffman coding", "antenna",
                    "dipole", "gain", "radiation pattern", "cellular", "ofdm", "cdma", "mimo", "fading"
                ],
                "topic_keywords": {
                    "Analog Modulation (AM, FM, PM)": ["am", "fm", "pm", "amplitude modulation", "frequency modulation", "dsb", "ssb", "carson", "modulation index"],
                    "Digital Modulation (ASK, FSK, PSK, QAM)": ["ask", "fsk", "psk", "bpsk", "qpsk", "qam", "constellation", "matched filter", "ber"],
                    "Sampling & Quantization (PCM, DPCM)": ["pcm", "dpcm", "delta modulation", "quantization", "companding", "mu-law"],
                    "Information Theory & Channel Capacity": ["shannon", "hartley", "channel capacity", "mutual information", "source coding", "error-correcting"],
                    "Antenna & Wave Propagation": ["antenna", "radiation", "dipole", "yagi", "ionosphere", "waveguide", "friss"],
                    "Wireless & Cellular Communication": ["cellular", "handoff", "frequency reuse", "ofdm", "cdma", "mimo", "rayleigh fading"]
                }
            },
            "VLSI Design": {
                "topics": [
                    "MOSFET Physics & Characteristics", "CMOS Inverter & Layout",
                    "Static & Dynamic CMOS Logic", "Verilog / VHDL Modeling",
                    "FPGA Architecture & Synthesis"
                ],
                "keywords": [
                    "vlsi", "cmos", "nmos", "pmos", "cmos inverter", "vtc", "voltage transfer",
                    "noise margin", "cmos layout", "stick diagram", "lambda rules", "scaling",
                    "short channel", "static cmos", "dynamic logic", "domino logic", "pass transistor",
                    "transmission gate", "elmore delay", "clock skew", "setup time", "hold time",
                    "verilog", "vhdl", "rtl", "testbench", "fpga", "lut", "synthesis", "asic"
                ],
                "topic_keywords": {
                    "MOSFET Physics & Characteristics": ["channel length modulation", "threshold voltage", "body effect", "drain current", "scaling"],
                    "CMOS Inverter & Layout": ["cmos inverter", "vtc", "stick diagram", "layout", "lambda", "pull-up", "pull-down"],
                    "Static & Dynamic CMOS Logic": ["domino", "dynamic logic", "pass transistor", "transmission gate", "charge sharing", "elmore"],
                    "Verilog / VHDL Modeling": ["verilog", "vhdl", "rtl", "always block", "behavioral", "structural", "testbench"],
                    "FPGA Architecture & Synthesis": ["fpga", "lut", "clb", "asic", "timing closure", "setup time", "hold time"]
                }
            }
        }
    },
    "EEE": {
        "name": "Electrical & Electronics Engineering",
        "subjects": {
            "Electric Circuit Analysis": {
                "topics": [
                    "Basic Circuit Laws (KCL, KVL)", "Network Theorems (Thevenin, Norton, Superposition)",
                    "Maximum Power Transfer Theorem", "AC Circuits & Resonance", "Series & Parallel RLC",
                    "Transient Analysis", "Laplace Transforms in Circuits", "Two-Port Networks (Z, Y, ABCD, h)"
                ],
                "keywords": [
                    "electric circuit", "kcl", "kvl", "kirchhoff", "mesh analysis", "nodal analysis",
                    "supernode", "supermesh", "thevenin", "norton", "superposition", "maximum power transfer",
                    "reciprocity", "dependent source", "rlc circuit", "series rlc", "parallel rlc",
                    "resonance", "resonant frequency", "quality factor", "q-factor", "bandwidth",
                    "phasor", "power factor", "transient response", "rc circuit", "rl circuit",
                    "time constant", "laplace transform", "two-port network", "z-parameters",
                    "y-parameters", "abcd parameters", "h-parameters", "impedance", "admittance"
                ],
                "topic_keywords": {
                    "Basic Circuit Laws (KCL, KVL)": ["kcl", "kvl", "mesh", "nodal", "supernode", "supermesh", "star-delta"],
                    "Network Theorems (Thevenin, Norton, Superposition)": ["thevenin", "norton", "superposition", "dependent source", "equivalent circuit"],
                    "Maximum Power Transfer Theorem": ["maximum power transfer", "load impedance", "conjugate matching"],
                    "AC Circuits & Resonance": ["phasor", "complex power", "power factor", "three-phase", "balanced load"],
                    "Series & Parallel RLC": ["rlc", "resonance", "resonant frequency", "quality factor", "bandwidth", "selectivity"],
                    "Transient Analysis": ["transient", "initial condition", "time constant", "step response", "natural response"],
                    "Laplace Transforms in Circuits": ["laplace", "s-domain", "transformed circuit"],
                    "Two-Port Networks (Z, Y, ABCD, h)": ["two-port", "z-parameter", "y-parameter", "abcd", "h-parameter", "hybrid"]
                }
            },
            "Electrical Machines": {
                "topics": [
                    "Transformers & Equivalent Circuit", "Transformer Tests (OC & SC)",
                    "DC Generators & Motors", "Speed Control of DC Motors",
                    "Three-Phase Induction Motors", "Torque-Slip Characteristics",
                    "Synchronous Generators & Motors", "Special Electrical Machines"
                ],
                "keywords": [
                    "electrical machine", "transformer", "emf equation", "turns ratio", "all-day efficiency",
                    "core loss", "hysteresis", "eddy current", "open-circuit test", "short-circuit test",
                    "sumpner", "scott connection", "autotransformer", "dc motor", "dc generator",
                    "shunt motor", "series motor", "compound motor", "back emf", "armature reaction",
                    "commutation", "ward-leonard", "speed control", "flux weakening", "induction motor",
                    "squirrel cage", "slip ring", "torque-slip", "rotor copper loss", "crawling",
                    "cogging", "synchronous motor", "alternator", "v-curve", "hunting", "stepper", "bldc"
                ],
                "topic_keywords": {
                    "Transformers & Equivalent Circuit": ["transformer", "emf equation", "phasor diagram", "autotransformer", "voltage regulation"],
                    "Transformer Tests (OC & SC)": ["open-circuit", "short-circuit", "oc test", "sc test", "sumpner", "core loss"],
                    "DC Generators & Motors": ["dc generator", "dc motor", "armature reaction", "commutation", "back emf", "lap", "wave winding"],
                    "Speed Control of DC Motors": ["speed control", "shunt motor", "series motor", "ward-leonard", "flux weakening", "rheostatic"],
                    "Three-Phase Induction Motors": ["induction motor", "rotating magnetic field", "squirrel cage", "rotor", "stator", "starter"],
                    "Torque-Slip Characteristics": ["torque-slip", "slip", "maximum torque", "starting torque", "pull-out"],
                    "Synchronous Generators & Motors": ["alternator", "synchronous", "v-curve", "synchronous impedance", "armature reaction", "hunting"],
                    "Special Electrical Machines": ["bldc", "switched reluctance", "servomotor", "universal motor"]
                }
            },
            "Power Systems": {
                "topics": [
                    "Generation & Transmission", "Transmission Line Parameters",
                    "Ferranti Effect & Performance Models", "Fault Analysis (Symmetrical & Unsymmetrical)",
                    "Load Flow Studies (Gauss-Seidel, Newton-Raphson)", "Power System Stability",
                    "Power System Protection & Relays", "Circuit Breakers"
                ],
                "keywords": [
                    "power system", "transmission line", "corona", "skin effect", "proximity effect",
                    "ferranti effect", "nominal-pi", "nominal-t", "surge impedance loading", "sil",
                    "insulator", "string efficiency", "per unit", "fault analysis", "symmetrical fault",
                    "single line-to-ground", "slg", "double line", "symmetrical components", "sequence network",
                    "load flow", "power flow", "y-bus", "gauss-seidel", "newton-raphson", "swing equation",
                    "equal area criterion", "stability", "protective relay", "differential relay",
                    "distance relay", "buchholz", "circuit breaker", "sf6", "vacuum breaker", "arc extinction"
                ],
                "topic_keywords": {
                    "Generation & Transmission": ["corona", "skin effect", "string efficiency", "insulator", "sag", "economic dispatch"],
                    "Transmission Line Parameters": ["inductance", "capacitance", "bundled conductor", "gmr", "gmd", "transposition"],
                    "Ferranti Effect & Performance Models": ["ferranti", "nominal-pi", "nominal-t", "abcd constants", "surge impedance"],
                    "Fault Analysis (Symmetrical & Unsymmetrical)": ["fault", "slg", "line-to-ground", "symmetrical components", "positive sequence", "zero sequence"],
                    "Load Flow Studies (Gauss-Seidel, Newton-Raphson)": ["load flow", "y-bus", "gauss-seidel", "newton-raphson", "slack bus", "pv bus"],
                    "Power System Stability": ["swing equation", "equal area", "transient stability", "steady-state stability"],
                    "Power System Protection & Relays": ["relay", "differential relay", "mho", "overcurrent", "buchholz", "zone protection"],
                    "Circuit Breakers": ["circuit breaker", "sf6", "arc", "restriking voltage", "rrrv"]
                }
            },
            "Control Systems": {
                "topics": [
                    "Transfer Function & Block Diagram", "Signal Flow Graphs & Mason's Gain",
                    "Time Domain Analysis & Step Response", "Steady-State Error",
                    "Stability & Routh-Hurwitz Criterion", "Root Locus Technique",
                    "Frequency Domain & Bode Plots", "Nyquist Stability Criterion",
                    "State Space Analysis", "PID Controllers & Compensators"
                ],
                "keywords": [
                    "control system", "open-loop", "closed-loop", "transfer function", "block diagram",
                    "signal flow graph", "mason's gain", "time response", "second-order", "damping ratio",
                    "natural frequency", "rise time", "peak overshoot", "settling time", "steady-state error",
                    "kp", "kv", "ka", "routh-hurwitz", "characteristic equation", "root locus",
                    "breakaway point", "asymptotes", "bode plot", "gain margin", "phase margin",
                    "nyquist", "polar plot", "state space", "state transition matrix", "controllability",
                    "observability", "pid controller", "lead compensator", "lag compensator"
                ],
                "topic_keywords": {
                    "Transfer Function & Block Diagram": ["transfer function", "block diagram reduction", "feedback loop"],
                    "Signal Flow Graphs & Mason's Gain": ["signal flow", "mason", "forward path", "non-touching loop"],
                    "Time Domain Analysis & Step Response": ["step response", "second-order", "rise time", "overshoot", "settling time", "damping ratio"],
                    "Steady-State Error": ["steady-state error", "type 0", "type 1", "error constant", "kp", "kv", "ka"],
                    "Stability & Routh-Hurwitz Criterion": ["routh-hurwitz", "routh array", "marginal stability", "poles in rhp"],
                    "Root Locus Technique": ["root locus", "centroid", "breakaway", "angle of departure"],
                    "Frequency Domain & Bode Plots": ["bode plot", "gain margin", "phase margin", "crossover frequency", "resonant peak"],
                    "Nyquist Stability Criterion": ["nyquist", "encirclement", "polar plot", "stability criterion"],
                    "State Space Analysis": ["state space", "state transition matrix", "controllability", "observability", "kalman", "eigenvalue"],
                    "PID Controllers & Compensators": ["pid", "proportional", "derivative", "integral", "lead compensator", "lag compensator"]
                }
            },
            "Power Electronics": {
                "topics": [
                    "Power Semiconductor Devices (SCR, MOSFET, IGBT)", "Controlled Rectifiers & Phase Control",
                    "DC-DC Converters (Buck, Boost, Buck-Boost)", "Inverters (Voltage Source & Current Source)",
                    "AC Voltage Controllers", "PWM Techniques"
                ],
                "keywords": [
                    "power electronics", "scr", "thyristor", "triac", "igbt", "power mosfet", "diac",
                    "two-transistor analogy", "latching current", "holding current", "snubber",
                    "commutation", "controlled rectifier", "half-wave", "full-wave", "firing angle",
                    "freewheeling diode", "chopper", "buck converter", "boost converter", "buck-boost",
                    "duty cycle", "inverter", "vsi", "csi", "180 degree mode", "120 degree mode",
                    "cycloconverter", "ac voltage controller", "pwm", "spwm", "thd", "harmonic distortion"
                ],
                "topic_keywords": {
                    "Power Semiconductor Devices (SCR, MOSFET, IGBT)": ["scr", "thyristor", "igbt", "triac", "latching", "holding", "snubber", "commutation"],
                    "Controlled Rectifiers & Phase Control": ["rectifier", "firing angle", "freewheeling", "midpoint", "bridge converter"],
                    "DC-DC Converters (Buck, Boost, Buck-Boost)": ["buck", "boost", "buck-boost", "chopper", "duty cycle", "continuous conduction"],
                    "Inverters (Voltage Source & Current Source)": ["inverter", "vsi", "csi", "180 degree", "120 degree", "h-bridge"],
                    "AC Voltage Controllers": ["ac voltage controller", "cycloconverter", "phase control", "integral cycle"],
                    "PWM Techniques": ["pwm", "spwm", "sinusoidal pulse", "modulation index", "thd", "harmonic"]
                }
            }
        }
    },
    "MECH": {
        "name": "Mechanical Engineering",
        "subjects": {
            "Thermodynamics & Heat Transfer": {
                "topics": [
                    "Laws of Thermodynamics", "Entropy & Exergy", "Vapor & Gas Power Cycles",
                    "Carnot, Otto, Diesel, Rankine Cycles", "Refrigeration & Air Conditioning",
                    "Heat Transfer Conduction & Convection", "Radiation & Heat Exchangers", "LMTD & NTU Method"
                ],
                "keywords": [
                    "thermodynamics", "first law", "second law", "zeroth law", "enthalpy", "entropy",
                    "exergy", "clausius", "kelvin-planck", "carnot cycle", "otto cycle", "diesel cycle",
                    "brayton cycle", "rankine cycle", "reheat", "regeneration", "thermal efficiency",
                    "compression ratio", "refrigeration", "cop", "vapor compression", "psychrometry",
                    "heat transfer", "conduction", "convection", "radiation", "fourier's law",
                    "newton's law of cooling", "stefan-boltzmann", "heat exchanger", "lmtd", "ntu",
                    "composite wall", "fin efficiency", "reynolds", "prandtl", "nusselt"
                ],
                "topic_keywords": {
                    "Laws of Thermodynamics": ["first law", "second law", "zeroth law", "steady flow energy", "sfee", "clausius"],
                    "Entropy & Exergy": ["entropy", "exergy", "availability", "irreversibility", "gibbs", "maxwell relations"],
                    "Vapor & Gas Power Cycles": ["power cycle", "brayton", "dual cycle", "work ratio", "mean effective pressure"],
                    "Carnot, Otto, Diesel, Rankine Cycles": ["carnot", "otto", "diesel", "rankine", "compression ratio", "reheat"],
                    "Refrigeration & Air Conditioning": ["refrigeration", "cop", "bell-coleman", "psychrometry", "humidity", "wet bulb"],
                    "Heat Transfer Conduction & Convection": ["conduction", "convection", "fourier", "composite wall", "critical radius", "nusselt", "fin"],
                    "Radiation & Heat Exchangers": ["radiation", "blackbody", "emissivity", "view factor", "stefan-boltzmann"],
                    "LMTD & NTU Method": ["lmtd", "ntu", "heat exchanger", "counter-flow", "parallel-flow", "effectiveness"]
                }
            },
            "Fluid Mechanics & Machinery": {
                "topics": [
                    "Fluid Statics & Buoyancy", "Fluid Kinematics & Continuity Equation",
                    "Fluid Dynamics & Euler/Bernoulli Equations", "Flow in Pipes & Darcy-Weisbach Equation",
                    "Boundary Layer Theory", "Dimensional Analysis", "Hydraulic Turbines & Pumps",
                    "Pelton Wheel & Francis Turbine", "Centrifugal Pumps & Cavitation"
                ],
                "keywords": [
                    "fluid mechanics", "viscosity", "newton's law of viscosity", "manometer", "buoyancy",
                    "metacentric height", "hydrostatic", "stream function", "velocity potential",
                    "continuity equation", "euler's equation", "bernoulli's equation", "venturimeter",
                    "orifice meter", "pitot tube", "pipe flow", "reynolds number", "laminar", "turbulent",
                    "hagen-poiseuille", "darcy-weisbach", "head loss", "boundary layer", "displacement thickness",
                    "buckingham pi", "pelton wheel", "francis turbine", "kaplan turbine", "draft tube",
                    "centrifugal pump", "reciprocating pump", "cavitation", "npsh", "velocity triangle"
                ],
                "topic_keywords": {
                    "Fluid Statics & Buoyancy": ["buoyancy", "metacentric", "manometer", "hydrostatic", "pascal", "center of pressure"],
                    "Fluid Kinematics & Continuity Equation": ["stream function", "velocity potential", "continuity", "vorticity", "irrotational"],
                    "Fluid Dynamics & Euler/Bernoulli Equations": ["bernoulli", "euler", "venturimeter", "pitot", "orifice"],
                    "Flow in Pipes & Darcy-Weisbach Equation": ["darcy-weisbach", "head loss", "hagen-poiseuille", "reynolds number", "laminar", "turbulent", "pipe"],
                    "Boundary Layer Theory": ["boundary layer", "displacement thickness", "momentum thickness", "separation"],
                    "Dimensional Analysis": ["buckingham", "reynolds", "froude", "mach", "weber", "similitude"],
                    "Hydraulic Turbines & Pumps": ["hydraulic", "specific speed", "draft tube", "hydraulic efficiency"],
                    "Pelton Wheel & Francis Turbine": ["pelton", "francis", "kaplan", "impulse turbine", "reaction turbine", "velocity triangle"],
                    "Centrifugal Pumps & Cavitation": ["centrifugal pump", "cavitation", "npsh", "priming", "manometric"]
                }
            },
            "Strength of Materials": {
                "topics": [
                    "Stress & Strain", "Hooke's Law & Elastic Moduli", "Shear Force & Bending Moment Diagrams",
                    "Bending & Torsional Stresses", "Flexural Formula", "Deflection of Beams",
                    "Principal Stresses & Mohr's Circle", "Torsion of Circular Shafts",
                    "Columns & Struts (Euler's Buckling Load)", "Thin & Thick Cylinders"
                ],
                "keywords": [
                    "strength of materials", "mechanics of materials", "stress", "strain", "hooke's law",
                    "young's modulus", "poisson's ratio", "bulk modulus", "thermal stress",
                    "shear force", "bending moment", "sfd", "bmd", "point of contraflexure", "udl",
                    "simply supported beam", "cantilever", "overhanging beam", "flexural formula",
                    "bending stress", "section modulus", "macaulay", "moment area", "deflection",
                    "mohr's circle", "principal stress", "torsion", "polar moment", "shaft",
                    "euler's buckling", "rankine formula", "slenderness ratio", "thin cylinder", "lame's equation"
                ],
                "topic_keywords": {
                    "Stress & Strain": ["stress", "strain", "thermal stress", "factor of safety", "elongation"],
                    "Hooke's Law & Elastic Moduli": ["hooke", "young's modulus", "poisson", "bulk modulus", "rigidity"],
                    "Shear Force & Bending Moment Diagrams": ["sfd", "bmd", "shear force", "bending moment", "contraflexure", "udl"],
                    "Bending & Torsional Stresses": ["bending stress", "neutral axis", "shear stress distribution"],
                    "Flexural Formula": ["flexural", "m/i", "section modulus", "pure bending"],
                    "Deflection of Beams": ["deflection", "slope", "macaulay", "double integration", "cantilever"],
                    "Principal Stresses & Mohr's Circle": ["mohr's circle", "principal stress", "maximum shear stress", "oblique plane"],
                    "Torsion of Circular Shafts": ["torsion", "polar moment", "angle of twist", "hollow shaft"],
                    "Columns & Struts (Euler's Buckling Load)": ["buckling", "euler", "crippling load", "slenderness", "rankine", "strut"],
                    "Thin & Thick Cylinders": ["thin cylinder", "thick cylinder", "hoop stress", "longitudinal stress", "lame"]
                }
            },
            "Theory of Machines & Kinematics": {
                "topics": [
                    "Mechanisms & Degrees of Freedom", "Kinematic Analysis of Linkages",
                    "Cams & Followers", "Gears & Gear Trains", "Flywheels & Governors",
                    "Balancing of Rotating & Reciprocating Masses", "Vibrations (Free & Forced)"
                ],
                "keywords": [
                    "theory of machines", "kinematics", "dynamics of machines", "kinematic chain",
                    "inversion", "four bar linkage", "slider crank", "degrees of freedom", "grubler",
                    "kutzbach", "grashof", "instantaneous center", "coriolis", "cam", "follower",
                    "pressure angle", "base circle", "involute gear", "interference", "gear train",
                    "epicyclic", "sun and planet", "flywheel", "turning moment", "coefficient of fluctuation",
                    "governor", "watt", "porter", "hartnell", "sensitiveness", "balancing",
                    "vibration", "natural frequency", "damping", "logarithmic decrement", "whirling"
                ],
                "topic_keywords": {
                    "Mechanisms & Degrees of Freedom": ["degrees of freedom", "grubler", "kutzbach", "grashof", "inversion", "four bar"],
                    "Kinematic Analysis of Linkages": ["instantaneous center", "velocity polygon", "coriolis", "klein's construction"],
                    "Cams & Followers": ["cam", "follower", "knife edge", "roller", "simple harmonic", "cycloidal"],
                    "Gears & Gear Trains": ["gear", "involute", "interference", "module", "epicyclic", "compound gear train"],
                    "Flywheels & Governors": ["flywheel", "turning moment", "governor", "porter", "hartnell", "isochronism"],
                    "Balancing of Rotating & Reciprocating Masses": ["balancing", "hammer blow", "swaying couple", "static balancing", "dynamic balancing"],
                    "Vibrations (Free & Forced)": ["vibration", "natural frequency", "damping", "transmissibility", "whirling speed", "logarithmic decrement"]
                }
            },
            "Manufacturing & Material Science": {
                "topics": [
                    "Casting & Solidification", "Metal Forming (Forging, Rolling, Extrusion)",
                    "Machining & Machine Tools (Lathe, Milling)", "Welding & Joining Processes",
                    "Crystal Structures & Phase Diagrams (Iron-Carbon Diagram)", "Heat Treatment of Steels"
                ],
                "keywords": [
                    "manufacturing", "material science", "casting", "sand casting", "gating", "riser",
                    "chvorinov", "die casting", "centrifugal casting", "forging", "rolling", "extrusion",
                    "wire drawing", "deep drawing", "blanking", "punching", "machining", "lathe",
                    "milling", "drilling", "single point cutting", "merchant circle", "taylor's tool life",
                    "welding", "arc welding", "tig", "mig", "resistance welding", "brazing", "soldering",
                    "heat affected zone", "haz", "crystal structure", "fcc", "bcc", "iron-carbon",
                    "austenite", "martensite", "pearlite", "ferrite", "ttt diagram", "annealing",
                    "normalizing", "quenching", "tempering", "case hardening"
                ],
                "topic_keywords": {
                    "Casting & Solidification": ["casting", "pattern", "gating", "riser", "chvorinov", "shrinkage", "permeability"],
                    "Metal Forming (Forging, Rolling, Extrusion)": ["forging", "rolling", "extrusion", "drawing", "sheet metal", "clearance"],
                    "Machining & Machine Tools (Lathe, Milling)": ["machining", "lathe", "milling", "merchant", "taylor", "tool life", "chip", "rake angle"],
                    "Welding & Joining Processes": ["welding", "tig", "mig", "arc", "spot welding", "brazing", "haz"],
                    "Crystal Structures & Phase Diagrams (Iron-Carbon Diagram)": ["iron-carbon", "austenite", "pearlite", "cementite", "eutectoid", "fcc", "bcc"],
                    "Heat Treatment of Steels": ["heat treatment", "annealing", "normalizing", "quenching", "martensite", "tempering", "jomeny"]
                }
            }
        }
    },
    "CIVIL": {
        "name": "Civil Engineering",
        "subjects": {
            "Structural Analysis & Design": {
                "topics": [
                    "Determinate & Indeterminate Structures", "Moment Distribution Method",
                    "Slope Deflection Method", "Matrix Methods (Stiffness & Flexibility)",
                    "Design of Reinforced Concrete (RCC)", "Limit State Design of Beams & Slabs",
                    "Design of Steel Structures", "Bolted & Welded Connections"
                ],
                "keywords": [
                    "structural analysis", "indeterminacy", "static indeterminacy", "kinematic indeterminacy",
                    "truss", "castigliano", "moment distribution", "hardy cross", "distribution factor",
                    "carry over factor", "slope deflection", "stiffness matrix", "flexibility matrix",
                    "reinforced concrete", "rcc", "is 456", "limit state", "working stress",
                    "singly reinforced", "doubly reinforced", "t-beam", "one-way slab", "two-way slab",
                    "development length", "shear reinforcement", "steel structure", "is 800", "bolted",
                    "lap joint", "butt joint", "fillet weld", "tension member", "plate girder", "lacing"
                ],
                "topic_keywords": {
                    "Determinate & Indeterminate Structures": ["indeterminacy", "static", "kinematic", "truss", "arch", "influence line"],
                    "Moment Distribution Method": ["moment distribution", "distribution factor", "carry over", "continuous beam"],
                    "Slope Deflection Method": ["slope deflection", "sway", "fixed end moment"],
                    "Matrix Methods (Stiffness & Flexibility)": ["stiffness matrix", "flexibility matrix", "coordinate transformation"],
                    "Design of Reinforced Concrete (RCC)": ["rcc", "is 456", "m20", "fe415", "column", "footing"],
                    "Limit State Design of Beams & Slabs": ["limit state", "singly reinforced", "doubly reinforced", "slab", "neutral axis", "under-reinforced"],
                    "Design of Steel Structures": ["steel", "is 800", "plate girder", "tension member", "compression member", "plastic hinge"],
                    "Bolted & Welded Connections": ["bolted", "riveted", "lap joint", "butt joint", "fillet weld", "throat thickness"]
                }
            },
            "Geotechnical Engineering & Soil Mechanics": {
                "topics": [
                    "Soil Classification & Index Properties", "Permeability, Effective Stress & Compaction",
                    "Seepage Analysis & Flow Nets", "Consolidation & Settlement",
                    "Terzaghi's 1D Consolidation", "Shear Strength of Soil (Direct Shear, Triaxial)",
                    "Earth Pressure Theories (Rankine, Coulomb)", "Foundations & Bearing Capacity",
                    "Terzaghi's Bearing Capacity Equation"
                ],
                "keywords": [
                    "geotechnical", "soil mechanics", "void ratio", "porosity", "degree of saturation",
                    "specific gravity", "atterberg limits", "liquid limit", "plastic limit", "plasticity index",
                    "proctor compaction", "omc", "mdd", "darcy's law", "permeability", "falling head",
                    "constant head", "effective stress", "quicksand", "seepage", "flow net", "phreatic line",
                    "consolidation", "terzaghi", "compression index", "cv", "pore water pressure",
                    "shear strength", "mohr-coulomb", "cohesion", "internal friction", "triaxial",
                    "unconfined compression", "vane shear", "earth pressure", "rankine", "coulomb wedge",
                    "retaining wall", "bearing capacity", "shallow footing", "pile foundation", "spt"
                ],
                "topic_keywords": {
                    "Soil Classification & Index Properties": ["void ratio", "porosity", "atterberg", "liquid limit", "plasticity index", "sieve analysis"],
                    "Permeability, Effective Stress & Compaction": ["permeability", "constant head", "falling head", "effective stress", "proctor", "compaction", "omc"],
                    "Seepage Analysis & Flow Nets": ["seepage", "flow net", "equipotential", "phreatic", "quicksand"],
                    "Consolidation & Settlement": ["consolidation", "settlement", "compression index", "e-log p", "preconsolidation"],
                    "Terzaghi's 1D Consolidation": ["terzaghi's 1d", "time factor", "degree of consolidation", "pore water pressure"],
                    "Shear Strength of Soil (Direct Shear, Triaxial)": ["shear strength", "mohr-coulomb", "triaxial", "direct shear", "vane shear", "cohesion"],
                    "Earth Pressure Theories (Rankine, Coulomb)": ["earth pressure", "rankine", "active", "passive", "coulomb", "retaining wall"],
                    "Foundations & Bearing Capacity": ["foundation", "shallow footing", "pile", "group efficiency", "spt"],
                    "Terzaghi's Bearing Capacity Equation": ["bearing capacity", "terzaghi's bearing", "c-phi soil", "nc nq", "water table correction"]
                }
            },
            "Surveying & Geomatics": {
                "topics": [
                    "Basic Surveying & Levelling", "Compass Surveying & Local Attraction",
                    "Theodolite Surveying & Traversing", "Tacheometry & Total Station",
                    "Curves & Modern Surveying (Rankine's Method)", "Photogrammetry & Remote Sensing, GIS"
                ],
                "keywords": [
                    "surveying", "geomatics", "chain surveying", "ranging", "offset", "levelling",
                    "reduced level", "rl", "height of instrument", "hi method", "rise and fall",
                    "back sight", "fore sight", "benchmark", "curvature and refraction",
                    "prismatic compass", "whole circle bearing", "wcb", "quadrantal bearing",
                    "local attraction", "magnetic declination", "theodolite", "traversing",
                    "closing error", "bowditch", "transit rule", "tacheometry", "stadia", "total station",
                    "simple circular curve", "rankine's deflection", "transition curve", "contour",
                    "photogrammetry", "relief displacement", "gps", "gis", "remote sensing"
                ],
                "topic_keywords": {
                    "Basic Surveying & Levelling": ["levelling", "reduced level", "height of instrument", "rise and fall", "benchmark", "contour"],
                    "Compass Surveying & Local Attraction": ["compass", "local attraction", "magnetic declination", "wcb", "fore bearing", "back bearing"],
                    "Theodolite Surveying & Traversing": ["theodolite", "traversing", "bowditch", "closing error", "latitude and departure"],
                    "Tacheometry & Total Station": ["tacheometry", "stadia", "additive constant", "multiplying constant", "total station", "edm"],
                    "Curves & Modern Surveying (Rankine's Method)": ["circular curve", "rankine", "deflection angle", "transition curve", "compound curve"],
                    "Photogrammetry & Remote Sensing, GIS": ["photogrammetry", "remote sensing", "gis", "gps", "relief displacement", "spectral"]
                }
            },
            "Environmental & Water Resources Engineering": {
                "topics": [
                    "Water Supply Engineering & Quality Parameters", "Water Treatment Processes",
                    "Sewage Treatment & Activated Sludge Process", "Hydrology & Runoff Estimation",
                    "Open Channel Flow & Manning's Equation", "Irrigation Engineering & Canals"
                ],
                "keywords": [
                    "environmental engineering", "water resources", "water supply", "population forecasting",
                    "water quality", "turbidity", "ph", "alkalinity", "coagulation", "flocculation",
                    "sedimentation", "rapid sand filter", "slow sand filter", "disinfection", "chlorination",
                    "breakpoint chlorination", "sewage", "wastewater", "bod", "cod", "activated sludge",
                    "trickling filter", "septic tank", "oxidation pond", "sludge digestion",
                    "hydrology", "rain gauge", "thiessen polygon", "infiltration", "phi-index",
                    "unit hydrograph", "runoff", "open channel", "manning's", "chezy", "specific energy",
                    "hydraulic jump", "froude number", "irrigation", "duty", "delta", "kennedy", "lacey"
                ],
                "topic_keywords": {
                    "Water Supply Engineering & Quality Parameters": ["population forecast", "water demand", "turbidity", "hardness", "alkalinity"],
                    "Water Treatment Processes": ["coagulation", "sedimentation", "filtration", "rapid sand", "chlorination", "disinfection"],
                    "Sewage Treatment & Activated Sludge Process": ["sewage", "wastewater", "bod", "cod", "activated sludge", "trickling filter", "sludge"],
                    "Hydrology & Runoff Estimation": ["hydrology", "hydrograph", "unit hydrograph", "thiessen", "runoff", "phi-index"],
                    "Open Channel Flow & Manning's Equation": ["open channel", "manning", "chezy", "hydraulic jump", "specific energy", "critical depth"],
                    "Irrigation Engineering & Canals": ["irrigation", "duty", "delta", "kennedy", "lacey", "regime canal", "spillway"]
                }
            },
            "Transportation Engineering": {
                "topics": [
                    "Geometric Design of Highways", "Sight Distances & Superelevation",
                    "Pavement Design (Flexible & Rigid)", "Traffic Engineering & Signal Design"
                ],
                "keywords": [
                    "transportation engineering", "highway", "geometric design", "camber", "gradient",
                    "stopping sight distance", "ssd", "overtaking sight distance", "osd", "superelevation",
                    "extra widening", "transition curve length", "pavement design", "flexible pavement",
                    "rigid pavement", "cbr", "california bearing ratio", "bitumen", "marshall stability",
                    "westergaard", "eswl", "warping stress", "traffic engineering", "spot speed",
                    "pcu", "traffic volume", "webster's method", "signal design", "rotary"
                ],
                "topic_keywords": {
                    "Geometric Design of Highways": ["geometric design", "camber", "gradient", "extra widening", "ruling minimum"],
                    "Sight Distances & Superelevation": ["sight distance", "ssd", "osd", "superelevation", "friction coefficient"],
                    "Pavement Design (Flexible & Rigid)": ["pavement", "flexible", "rigid", "cbr", "marshall", "westergaard", "bitumen"],
                    "Traffic Engineering & Signal Design": ["traffic", "webster", "signal", "cycle length", "pcu", "rotary", "spot speed"]
                }
            }
        }
    },
    "FIRST_YEAR": {
        "name": "First Year / Basic Engineering Sciences",
        "subjects": {
            "Engineering Mathematics": {
                "topics": [
                    "Linear Algebra & Matrices", "Eigenvalues & Eigenvectors", "Cayley-Hamilton Theorem",
                    "Calculus & Partial Differentiation", "Multiple Integrals", "Vector Calculus (Green, Gauss, Stokes)",
                    "Differential Equations (First & Higher Order)", "Transforms (Laplace & Fourier)",
                    "Complex Variables & Residue Theorem", "Probability & Statistics", "Numerical Methods"
                ],
                "keywords": [
                    "engineering mathematics", "matrix", "determinant", "rank of matrix", "echelon form",
                    "eigenvalue", "eigenvector", "cayley-hamilton", "diagonalization", "quadratic form",
                    "rolle's theorem", "mean value theorem", "taylor series", "maclaurin",
                    "partial derivative", "jacobian", "lagrange multipliers", "maxima and minima",
                    "double integral", "triple integral", "change of order", "beta gamma",
                    "vector calculus", "gradient", "divergence", "curl", "green's theorem",
                    "gauss divergence", "stokes theorem", "differential equation", "bernoulli ode",
                    "variation of parameters", "cauchy-euler", "laplace transform", "inverse laplace",
                    "fourier series", "fourier transform", "analytic function", "cauchy-riemann",
                    "residue theorem", "bayes theorem", "poisson", "normal distribution",
                    "newton-raphson", "runge-kutta", "simpson's rule", "trapezoidal"
                ],
                "topic_keywords": {
                    "Linear Algebra & Matrices": ["matrix", "rank", "echelon", "gauss elimination", "consistent"],
                    "Eigenvalues & Eigenvectors": ["eigenvalue", "eigenvector", "characteristic equation", "diagonalize"],
                    "Cayley-Hamilton Theorem": ["cayley-hamilton", "inverse using cayley"],
                    "Calculus & Partial Differentiation": ["partial derivative", "euler's theorem", "jacobian", "taylor", "maxima"],
                    "Multiple Integrals": ["double integral", "triple integral", "polar coordinates", "volume"],
                    "Vector Calculus (Green, Gauss, Stokes)": ["green's theorem", "gauss divergence", "stokes", "line integral", "surface integral", "divergence", "curl"],
                    "Differential Equations (First & Higher Order)": ["differential equation", "variation of parameters", "integrating factor", "particular integral"],
                    "Transforms (Laplace & Fourier)": ["laplace transform", "fourier transform", "fourier series", "convolution theorem"],
                    "Complex Variables & Residue Theorem": ["analytic", "cauchy-riemann", "harmonic", "residue theorem", "contour integral"],
                    "Probability & Statistics": ["probability", "bayes", "binomial", "poisson", "normal distribution", "standard deviation"],
                    "Numerical Methods": ["newton-raphson", "bisection", "runge-kutta", "simpson", "lagrange interpolation"]
                }
            },
            "Engineering Physics": {
                "topics": [
                    "Lasers & Fiber Optics", "Quantum Mechanics & Wave Equations",
                    "Schrodinger Equation", "Solid State Physics & Superconductivity",
                    "Meissner Effect", "Electromagnetism & Maxwell's Equations",
                    "Ultrasonics & Acoustics", "Nanotechnology"
                ],
                "keywords": [
                    "engineering physics", "laser", "stimulated emission", "population inversion",
                    "einstein coefficients", "ruby laser", "he-ne laser", "semiconductor laser",
                    "optical fiber", "numerical aperture", "acceptance angle", "step index", "graded index",
                    "quantum mechanics", "de broglie", "heisenberg", "uncertainty principle",
                    "schrodinger equation", "wave function", "potential box", "quantum tunneling",
                    "kronig-penney", "fermi energy", "hall effect", "superconductivity", "meissner effect",
                    "cooper pair", "bcs theory", "type-i", "type-ii", "maxwell's equations",
                    "poynting vector", "dielectrics", "polarization", "clausius-mossotti",
                    "ultrasonics", "piezoelectric", "magnetostriction", "sabine's formula",
                    "reverberation", "nanomaterials", "quantum dots", "carbon nanotubes", "xrd", "bragg's law"
                ],
                "topic_keywords": {
                    "Lasers & Fiber Optics": ["laser", "stimulated emission", "population inversion", "einstein", "optical fiber", "numerical aperture", "acceptance angle"],
                    "Quantum Mechanics & Wave Equations": ["de broglie", "uncertainty", "compton", "wave function", "quantum"],
                    "Schrodinger Equation": ["schrodinger", "potential box", "infinite well", "eigenenergy"],
                    "Solid State Physics & Superconductivity": ["kronig", "fermi", "hall effect", "bragg", "crystal", "superconductor"],
                    "Meissner Effect": ["meissner", "type-i", "type-ii", "cooper pair", "bcs", "critical magnetic field"],
                    "Electromagnetism & Maxwell's Equations": ["maxwell", "poynting", "displacement current", "dielectric", "clausius-mossotti"],
                    "Ultrasonics & Acoustics": ["ultrasonic", "piezoelectric", "magnetostriction", "sabine", "reverberation"],
                    "Nanotechnology": ["nanomaterial", "nanotechnology", "cnt", "quantum dot", "sem", "tem"]
                }
            },
            "Engineering Chemistry": {
                "topics": [
                    "Water Technology & Hardness", "Electrochemistry & Batteries",
                    "Corrosion & Protection", "Polymers & Composite Materials",
                    "Fuels & Combustion", "Spectroscopy (UV, IR, NMR)"
                ],
                "keywords": [
                    "engineering chemistry", "water hardness", "temporary hardness", "permanent hardness",
                    "edta", "zeolite", "ion exchange", "reverse osmosis", "desalination", "boiler trouble",
                    "scale and sludge", "caustic embrittlement", "electrochemistry", "nernst equation",
                    "calomel electrode", "glass electrode", "galvanic cell", "fuel cell", "hydrogen-oxygen",
                    "lithium-ion battery", "lead-acid", "corrosion", "galvanic corrosion", "pilling-bedworth",
                    "cathodic protection", "sacrificial anode", "galvanizing", "polymer", "thermoplastic",
                    "thermosetting", "nylon", "bakelite", "conducting polymer", "composite", "frp",
                    "calorific value", "bomb calorimeter", "dulong", "octane number", "cetane number",
                    "biodiesel", "spectroscopy", "beer-lambert", "uv-vis", "ir spectroscopy", "nmr", "chemical shift"
                ],
                "topic_keywords": {
                    "Water Technology & Hardness": ["hardness", "edta", "zeolite", "ion exchange", "reverse osmosis", "boiler", "sludge"],
                    "Electrochemistry & Batteries": ["nernst", "electrode", "calomel", "battery", "lithium-ion", "fuel cell"],
                    "Corrosion & Protection": ["corrosion", "rusting", "cathodic", "sacrificial anode", "galvanizing", "pilling"],
                    "Polymers & Composite Materials": ["polymer", "polymerization", "nylon", "bakelite", "vulcanization", "composite"],
                    "Fuels & Combustion": ["calorific", "bomb calorimeter", "octane", "cetane", "proximate analysis", "biodiesel"],
                    "Spectroscopy (UV, IR, NMR)": ["spectroscopy", "beer-lambert", "uv", "ir", "nmr", "vibrational"]
                }
            },
            "Basic Electrical & Electronics": {
                "topics": [
                    "DC & AC Fundamentals", "Single Phase & Three Phase Circuits",
                    "Transformers Basics", "Diode & Transistor Fundamentals"
                ],
                "keywords": [
                    "basic electrical", "basic electronics", "ohm's law", "ohms law", "kirchhoff's law",
                    "series resistors", "parallel resistors", "rms value", "average value", "form factor",
                    "peak factor", "phasor sum", "active power", "reactive power", "apparent power",
                    "star connection", "delta connection", "three phase", "line voltage", "phase voltage",
                    "single-phase transformer", "step-up", "step-down", "p-n junction", "diode",
                    "zener diode", "voltage regulator", "half-wave rectifier", "full-wave rectifier",
                    "bridge rectifier", "led", "bjt basics", "npn", "pnp", "common emitter", "alpha and beta"
                ],
                "topic_keywords": {
                    "DC & AC Fundamentals": ["ohm's law", "ohms law", "rms", "average value", "form factor", "resistor", "kirchhoff"],
                    "Single Phase & Three Phase Circuits": ["single phase", "three phase", "star", "delta", "power factor", "wattmeter"],
                    "Transformers Basics": ["transformer", "step-up", "step-down", "ideal transformer", "turns ratio"],
                    "Diode & Transistor Fundamentals": ["diode", "p-n junction", "zener", "rectifier", "bjt", "npn", "pnp", "transistor"]
                }
            }
        }
    }
}
