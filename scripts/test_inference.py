"""
scripts/test_inference.py - Interactive CLI and Verification Suite for Testing Questions.
Supports Bloom's Taxonomy cognitive level, Engineering Branch, Subject, and Topic prediction.
Conforming to prompt.md Section 10.7 and 14.4.
"""
import sys
import os
import argparse
import json

# Add root directory to python path
sys.path.insert(0, os.path.abspath("."))

from ml.inference import QuestionIntelligenceEngine

ENGINEERING_TEST_SUITE = [
    {
        "question": "Explain the working of Dijkstra's algorithm to find the shortest path in a weighted graph.",
        "expected_bloom": "Understand (Level 2)",
        "expected_branch": "CSE",
        "expected_subject": "Data Structures & Algorithms"
    },
    {
        "question": "Implement an algorithm to perform an in-order traversal of a binary search tree without recursion.",
        "expected_bloom": "Apply (Level 3)",
        "expected_branch": "CSE",
        "expected_subject": "Data Structures & Algorithms"
    },
    {
        "question": "Normalize the given relation R(A, B, C, D, E) with functional dependencies into BCNF and 3NF.",
        "expected_bloom": "Analyze (Level 4)",
        "expected_branch": "CSE",
        "expected_subject": "Database Management Systems"
    },
    {
        "question": "Design an AVL tree insertion procedure that rebalances the tree using single and double rotations.",
        "expected_bloom": "Create (Level 6)",
        "expected_branch": "CSE",
        "expected_subject": "Data Structures & Algorithms"
    },
    {
        "question": "Design a 4-bit synchronous binary up/down counter using JK flip-flops and derive the excitation equations.",
        "expected_bloom": "Create (Level 6)",
        "expected_branch": "ECE",
        "expected_subject": "Digital Electronics & Logic Design"
    },
    {
        "question": "Explain the Ferranti effect in long transmission lines and calculate the sending end voltage using nominal-pi method.",
        "expected_bloom": "Apply (Level 3)",
        "expected_branch": "EEE",
        "expected_subject": "Power Systems"
    },
    {
        "question": "Derive the air-standard thermal efficiency expression for an ideal Otto cycle in terms of compression ratio.",
        "expected_bloom": "Analyze (Level 4)",
        "expected_branch": "MECH",
        "expected_subject": "Thermodynamics & Heat Transfer"
    },
    {
        "question": "Design a singly reinforced concrete rectangular beam for a span of 5m carrying a dead load of 15 kN/m and live load of 20 kN/m using limit state method.",
        "expected_bloom": "Create (Level 6)",
        "expected_branch": "CIVIL",
        "expected_subject": "Structural Analysis & Design"
    },
    {
        "question": "Find the eigenvalues and corresponding eigenvectors for the matrix A = [[2, 1], [1, 2]] and verify the Cayley-Hamilton theorem.",
        "expected_bloom": "Apply (Level 3)",
        "expected_branch": "FIRST_YEAR",
        "expected_subject": "Engineering Mathematics"
    },
    {
        "question": "Evaluate whether a relational SQL database or a NoSQL document store is better suited for a high-throughput IoT analytics platform, justifying your decision with criteria.",
        "expected_bloom": "Evaluate (Level 5)",
        "expected_branch": "CSE",
        "expected_subject": "Database Management Systems"
    },
    {
        "question": "Define encapsulation and list four access specifiers in object-oriented programming.",
        "expected_bloom": "Remember (Level 1)",
        "expected_branch": "CSE",
        "expected_subject": "Data Structures & Algorithms / Software Engineering"
    },
    {
        "question": "Hey what is up bro who won the cricket match yesterday evening?",
        "expected_bloom": "Out of domain / Non-academic",
        "expected_branch": "Non-Engineering",
        "expected_subject": "None"
    }
]


def print_prediction_result(res: dict):
    print("\n" + "=" * 80)
    print(f"QUESTION: {res['question_text']}")
    print("=" * 80)

    # 1. Engineering Academic Details
    eng = res.get("engineering_analysis")
    if eng:
        print("\n[ENGINEERING ACADEMIC ANALYSIS]")
        print(f"  Branch:   {eng['branch']} - {eng['branch_name']} (Confidence: {eng['branch_confidence']:.2%})")
        print(f"  Subject:  {eng['subject']} (Confidence: {eng['subject_confidence']:.2%})")
        print(f"  Topic:    {eng['topic']} (Confidence: {eng['topic_confidence']:.2%})")
        if eng.get("top_candidate_subjects"):
            candidates_str = ", ".join([f"{c['subject']} ({c['score']:.2f})" for c in eng["top_candidate_subjects"][:3]])
            print(f"  Top Subj Candidates: {candidates_str}")

    # 2. Bloom's Taxonomy Cognitive Level
    print("\n[BLOOM'S TAXONOMY COGNITIVE DEMAND]")
    print(f"  Predicted Level:    Level {res['predicted_bloom_level']} -> {res['predicted_bloom_name']}")
    print(f"  Confidence Score:   {res['confidence']:.2%}")
    print(f"  Prediction Status:  [{res['status'].upper()}] - {res['status_reason']}")

    if res.get("alternative_class"):
        alt = res["alternative_class"]
        print(f"  Alternative Class:  Level {alt['level']} ({alt['name']}) with prob {alt['probability']:.2%} (Margin: {alt['margin']:.2%})")

    print("\n  Class Probability Distribution:")
    for name, prob in res.get("class_probabilities", {}).items():
        bar = "#" * int(prob * 30)
        print(f"    {name:12s}: {prob:6.2%}  {bar}")

    # 3. Explainability
    if res.get("lexical_cues"):
        print("\n  Detected Action Verbs / Lexical Cues:")
        for cue in res["lexical_cues"]:
            print(f"    - Term: '{cue['term']}' -> Bloom Level {cue['bloom_level']} ({cue['bloom_name']})")

    if res.get("model_evidence"):
        print("\n  Model Evidence (Top Positive Feature Weights):")
        for ev in res["model_evidence"]:
            print(f"    - Feature '{ev['feature']}': weight={ev['weight']:+.3f}, impact={ev['contribution']:.4f}")

    print(f"\n  DISCLAIMER: {res['disclaimer']}")
    print("=" * 80)


def main():
    parser = argparse.ArgumentParser(description="Question Intelligence System Inference CLI.")
    parser.add_argument("--question", "-q", type=str, help="Question text to classify")
    parser.add_argument("--branch", "-b", type=str, default=None, help="Optional user branch constraint (CSE, ECE, EEE, MECH, CIVIL, FIRST_YEAR)")
    parser.add_argument("--subject", "-s", type=str, default=None, help="Optional user subject constraint")
    parser.add_argument("--suite", action="store_true", help="Run the multi-branch engineering verification test suite")
    parser.add_argument("--interactive", "-i", action="store_true", help="Start interactive question analysis prompt")
    parser.add_argument("--json", action="store_true", help="Output raw JSON response")

    args = parser.parse_args()

    print("Initializing Question Intelligence Engine (v2.0.0)...")
    engine = QuestionIntelligenceEngine()
    print("Engine successfully initialized. All artifacts loaded.")

    if args.suite:
        print(f"\nRunning Engineering Verification Test Suite ({len(ENGINEERING_TEST_SUITE)} questions)...")
        for idx, item in enumerate(ENGINEERING_TEST_SUITE, 1):
            print(f"\n>>> [Test Case {idx}/{len(ENGINEERING_TEST_SUITE)}]")
            print(f"    Expected Bloom:   {item['expected_bloom']}")
            print(f"    Expected Branch:  {item['expected_branch']}")
            print(f"    Expected Subject: {item['expected_subject']}")
            res = engine.predict(item["question"])
            if args.json:
                print(json.dumps(res, indent=2))
            else:
                print_prediction_result(res)
        return

    if args.interactive:
        print("\n--- Interactive Question Intelligence CLI (type 'exit' or 'quit' to quit) ---")
        while True:
            try:
                user_q = input("\nEnter Question: ").strip()
                if user_q.lower() in ["exit", "quit", "q"]:
                    break
                if not user_q:
                    continue
                user_b = input("Enter Engineering Branch (optional: CSE/ECE/EEE/MECH/CIVIL/FIRST_YEAR, or press Enter): ").strip()
                user_s = input("Enter Subject (optional, or press Enter to auto-detect): ").strip()

                res = engine.predict(
                    user_q,
                    user_subject=user_s if user_s else None,
                    user_branch=user_b if user_b else None
                )
                if args.json:
                    print(json.dumps(res, indent=2))
                else:
                    print_prediction_result(res)
            except (KeyboardInterrupt, EOFError):
                break
        print("\nExiting interactive mode.")
        return

    if args.question:
        res = engine.predict(args.question, user_subject=args.subject, user_branch=args.branch)
        if args.json:
            print(json.dumps(res, indent=2))
        else:
            print_prediction_result(res)
        return

    # If no flags passed, run verification suite by default
    print("\nNo arguments provided. Running test suite...")
    for idx, item in enumerate(ENGINEERING_TEST_SUITE, 1):
        print(f"\n>>> [Test Case {idx}/{len(ENGINEERING_TEST_SUITE)}]")
        res = engine.predict(item["question"])
        print_prediction_result(res)


if __name__ == "__main__":
    main()
