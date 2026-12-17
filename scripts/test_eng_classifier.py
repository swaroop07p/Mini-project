import os
import sys
sys.path.insert(0, os.path.abspath("."))

from ml.engineering_model import EngineeringClassifier

def test():
    eng = EngineeringClassifier()
    questions = [
        "Explain the working of Dijkstra algorithm to find shortest path in weighted graph",
        "Design a 4-bit synchronous binary up/down counter using JK flip-flops",
        "Derive the air-standard thermal efficiency expression for an ideal Otto cycle",
        "Analyze the given continuous beam using the moment distribution method",
        "Find the eigenvalues and eigenvectors for matrix A",
        "Explain the Ferranti effect in long transmission lines and calculate sending end voltage"
    ]
    for q in questions:
        res = eng.predict(q)
        print(f"Question: {q[:50]}...")
        print(f"  Branch:  {res['branch']} ({res['branch_name']}) [Conf: {res['branch_confidence']:.2%}]")
        print(f"  Subject: {res['subject']} [Conf: {res['subject_confidence']:.2%}]")
        print(f"  Topic:   {res['topic']} [Conf: {res['topic_confidence']:.2%}]")
        print("-" * 60)

if __name__ == "__main__":
    test()
