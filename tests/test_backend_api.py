"""
tests/test_backend_api.py - Comprehensive Unit & Integration Test Suite for Backend API.
Tests all FastAPI endpoints conforming to prompt.md specification.
"""
import io
import unittest
from fastapi.testclient import TestClient
from backend.main import app


class TestBackendAPI(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)
        cls.test_email = "prof.sharma@engineering.edu"
        cls.test_password = "SecurePassword123!"
        cls.test_name = "Prof. Sharma"
        cls.auth_token = None
        cls.auth_headers = {}

    def test_01_root_and_public_endpoints(self):
        """Verify root, health check, and system capabilities."""
        r_root = self.client.get("/")
        self.assertEqual(r_root.status_code, 200)
        self.assertIn("documentation", r_root.json())

        r_health = self.client.get("/api/health")
        self.assertEqual(r_health.status_code, 200)
        data_health = r_health.json()
        self.assertEqual(data_health["status"], "healthy")
        self.assertTrue(data_health["ml_model_loaded"])

        r_cap = self.client.get("/api/public/capabilities")
        self.assertEqual(r_cap.status_code, 200)
        data_cap = r_cap.json()
        self.assertEqual(len(data_cap["supported_bloom_levels"]), 6)
        self.assertGreaterEqual(len(data_cap["engineering_branches"]), 5)
        self.assertIn("engineering_taxonomy", data_cap)

    def test_02_public_analyze(self):
        """Verify guest/public question analysis without authentication."""
        payload = {
            "question_text": "Design a fault-tolerant relational database schema using two-phase locking and B+ tree indexing.",
            "marks": 10.0
        }
        res = self.client.post("/api/public/analyze", json=payload)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn("predicted_bloom_level", data)
        self.assertIn(data["predicted_bloom_level"], [1, 2, 3, 4, 5, 6])
        self.assertIn("engineering_analysis", data)
        self.assertEqual(data["engineering_analysis"]["branch"], "CSE")

    def test_03_authentication_workflow(self):
        """Verify signup, login, token issuance, and protected profile access."""
        signup_payload = {
            "email": self.test_email,
            "password": self.test_password,
            "name": self.test_name,
            "role": "teacher"
        }
        r_signup = self.client.post("/api/auth/signup", json=signup_payload)
        self.assertEqual(r_signup.status_code, 200)
        data_signup = r_signup.json()
        self.assertIn("access_token", data_signup)
        self.assertEqual(data_signup["email"], self.test_email)

        r_dup = self.client.post("/api/auth/signup", json=signup_payload)
        self.assertEqual(r_dup.status_code, 400)

        r_bad_login = self.client.post("/api/auth/login", json={
            "email": self.test_email,
            "password": "WrongPassword!"
        })
        self.assertEqual(r_bad_login.status_code, 401)

        r_login = self.client.post("/api/auth/login", json={
            "email": self.test_email,
            "password": self.test_password
        })
        self.assertEqual(r_login.status_code, 200)
        token = r_login.json()["access_token"]
        self.__class__.auth_token = token
        self.__class__.auth_headers = {"Authorization": f"Bearer {token}"}

        r_me = self.client.get("/api/auth/me", headers=self.auth_headers)
        self.assertEqual(r_me.status_code, 200)
        self.assertEqual(r_me.json()["email"], self.test_email)

    def test_04_authenticated_analysis_and_history(self):
        """Verify single analysis persistence, retrieval from history, and ID retrieval."""
        payload = {
            "question_text": "Calculate the state transition matrix and verify controllability for the given discrete-time dynamic system.",
            "subject": "Control Systems",
            "branch": "EEE",
            "marks": 8.0,
            "save_to_history": True
        }
        r_post = self.client.post("/api/analyses/single", json=payload, headers=self.auth_headers)
        self.assertEqual(r_post.status_code, 200)
        data = r_post.json()
        analysis_id = data["id"]
        self.assertIsNotNone(analysis_id)

        r_hist = self.client.get("/api/analyses/history", headers=self.auth_headers)
        self.assertEqual(r_hist.status_code, 200)
        self.assertTrue(any(item["id"] == analysis_id for item in r_hist.json()))

        r_single = self.client.get(f"/api/analyses/{analysis_id}", headers=self.auth_headers)
        self.assertEqual(r_single.status_code, 200)
        self.assertEqual(r_single.json()["id"], analysis_id)

    def test_05_batch_csv_and_confirmed_questions(self):
        """Verify CSV batch analysis, confirmed JSON batch analysis, and batches listing."""
        csv_content = (
            "question,marks,subject\n"
            "What is the definition of Ohm's Law?,2,Basic Electrical\n"
            "Derive the Euler-Bernoulli beam deflection equation under uniform load.,6,Mechanics\n"
            "Compare the time complexity of QuickSort and MergeSort under worst-case scenarios.,4,Data Structures\n"
            "Design a 4-bit synchronous binary up/down counter using JK flip-flops.,8,Digital Electronics\n"
        )
        files = {"file": ("exam_questions.csv", io.BytesIO(csv_content.encode("utf-8")), "text/csv")}
        r_batch = self.client.post("/api/analyses/batch-csv", files=files, headers=self.auth_headers)
        self.assertEqual(r_batch.status_code, 200)
        batch_data = r_batch.json()
        self.assertEqual(batch_data["total_questions"], 4)
        self.assertEqual(batch_data["valid_questions"], 4)
        self.assertEqual(sum(batch_data["bloom_distribution"].values()), 4)
        self.__class__.batch_job_id = batch_data["job_id"]

        r_batches = self.client.get("/api/analyses/batches", headers=self.auth_headers)
        self.assertEqual(r_batches.status_code, 200)
        self.assertTrue(any(b["job_id"] == batch_data["job_id"] for b in r_batches.json()))

    def test_06_question_bank_and_blueprint(self):
        """Verify question bank creation, filtering, blueprint optimization, and deletion."""
        created_ids = []
        sample_questions = [
            ("Define a binary search tree and state its worst-case search complexity.", 1, 2.0),
            ("Explain how AVL tree rotations restore height balance after insertion.", 2, 5.0),
            ("Implement Dijkstra's shortest path algorithm using a min-heap priority queue in C++.", 3, 10.0),
            ("Compare B-Trees and B+ Trees for database disk block indexing.", 4, 8.0),
            ("Evaluate whether red-black trees or skip lists are preferable for concurrent in-memory maps.", 5, 10.0),
        ]
        for q_text, lvl, marks in sample_questions:
            r_create = self.client.post("/api/question-bank", json={
                "question_text": q_text,
                "bloom_level": lvl,
                "branch": "CSE",
                "subject": "Data Structures & Algorithms",
                "topic": "Trees & Graphs",
                "marks": marks,
                "tags": ["cse", "dsa"]
            }, headers=self.auth_headers)
            self.assertEqual(r_create.status_code, 200)
            created_ids.append(r_create.json()["id"])

        r_list = self.client.get("/api/question-bank?branch=CSE", headers=self.auth_headers)
        self.assertEqual(r_list.status_code, 200)
        self.assertGreaterEqual(len(r_list.json()), 5)

        # Blueprint Optimization
        r_bp = self.client.post("/api/lab/blueprint", json={
            "title": "DSA Mid-Term Exam",
            "branch": "CSE",
            "subject": "Data Structures & Algorithms",
            "total_marks": 35.0,
            "total_questions": 5,
            "target_bloom_distribution": [
                {"bloom_level": 1, "target_percentage": 20},
                {"bloom_level": 2, "target_percentage": 20},
                {"bloom_level": 3, "target_percentage": 20},
                {"bloom_level": 4, "target_percentage": 20},
                {"bloom_level": 5, "target_percentage": 20},
            ]
        }, headers=self.auth_headers)
        self.assertEqual(r_bp.status_code, 200)
        self.assertTrue(r_bp.json()["is_feasible"])

        r_del = self.client.delete(f"/api/question-bank/{created_ids[0]}", headers=self.auth_headers)
        self.assertEqual(r_del.status_code, 200)

    def test_07_cognitive_intelligence_lab(self):
        """Verify Cognitive Lab interactive endpoints."""
        r_rob = self.client.post("/api/lab/robustness", json={
            "question_text": "Explain the concept of virtual memory and demand paging in modern operating systems."
        }, headers=self.auth_headers)
        self.assertEqual(r_rob.status_code, 200)
        self.assertIn("paraphrase_consistency_score", r_rob.json())
        self.assertIn("paraphrase_results", r_rob.json())

        r_prog = self.client.post("/api/lab/progression", json={
            "topic": "Binary Search Trees",
            "subject": "Data Structures & Algorithms",
            "branch": "CSE"
        }, headers=self.auth_headers)
        self.assertEqual(r_prog.status_code, 200)
        self.assertEqual(len(r_prog.json()["questions"]), 6)

        r_upg = self.client.post("/api/lab/upgrade", json={
            "question_text": "Define the structure and principle of an operational amplifier.",
            "target_bloom_level": 5
        }, headers=self.auth_headers)
        self.assertEqual(r_upg.status_code, 200)
        self.assertEqual(r_upg.json()["target_bloom_level"], 5)
        self.assertIn("modified_question", r_upg.json())

        r_dec = self.client.post("/api/lab/decompose", json={
            "question_text": "Explain the working principle of a transformer, derive its EMF equation, and calculate its efficiency under half-load."
        }, headers=self.auth_headers)
        self.assertEqual(r_dec.status_code, 200)
        self.assertGreaterEqual(len(r_dec.json()["components"]), 2)

    def test_08_feedback_and_review_queue(self):
        """Verify human-in-the-loop feedback submission and teacher review."""
        fb_payload = {
            "question_text": "Design an automated solar tracking dual-axis positioning system.",
            "original_bloom_level": 4,
            "corrected_bloom_level": 6,
            "reason": "Designing a novel positioning system requires synthesis (Create)."
        }
        r_fb = self.client.post("/api/feedback", json=fb_payload, headers=self.auth_headers)
        self.assertEqual(r_fb.status_code, 200)
        fb_id = r_fb.json()["id"]

        r_queue = self.client.get("/api/feedback", headers=self.auth_headers)
        self.assertEqual(r_queue.status_code, 200)
        self.assertTrue(any(item["id"] == fb_id for item in r_queue.json()))

        r_review = self.client.post(f"/api/feedback/{fb_id}/review", json={
            "status": "approved"
        }, headers=self.auth_headers)
        self.assertEqual(r_review.status_code, 200)
        self.assertEqual(r_review.json()["status"], "approved")

    def test_09_assessment_analytics_and_model_insights(self):
        """Verify dashboard and model insights endpoints."""
        r_dash = self.client.get("/api/analytics/dashboard", headers=self.auth_headers)
        self.assertEqual(r_dash.status_code, 200)
        dash = r_dash.json()
        self.assertIn("total_questions_analyzed", dash)
        self.assertIn("bloom_distribution", dash)
        self.assertIn("model_evaluation_metrics", dash)

        r_insights = self.client.get("/api/analytics/model-insights", headers=self.auth_headers)
        self.assertEqual(r_insights.status_code, 200)
        insights = r_insights.json()
        self.assertIn("metrics", insights)
        self.assertIn("manifest", insights)

    def test_10_reports_export(self):
        """Verify CSV and PDF export endpoints."""
        job_id = getattr(self.__class__, "batch_job_id", None)
        self.assertIsNotNone(job_id)

        r_csv = self.client.get(f"/api/reports/csv/{job_id}", headers=self.auth_headers)
        self.assertEqual(r_csv.status_code, 200)
        self.assertEqual(r_csv.headers["content-type"], "text/csv; charset=utf-8")
        self.assertIn("Question Text", r_csv.text)

        r_pdf = self.client.get(f"/api/reports/pdf/{job_id}", headers=self.auth_headers)
        self.assertEqual(r_pdf.status_code, 200)
        self.assertEqual(r_pdf.headers["content-type"], "application/pdf")
        self.assertTrue(r_pdf.content.startswith(b"%PDF"))

    def test_11_similarity_and_batch_questions(self):
        """Verify duplicate/quality detection and confirmed batch questions analysis."""
        r_sim = self.client.post("/api/lab/similarity", json={
            "question_text": "Implement Dijkstra's shortest path algorithm using a min-heap priority queue in C++.",
            "threshold": 0.3
        }, headers=self.auth_headers)
        self.assertEqual(r_sim.status_code, 200)
        sim_data = r_sim.json()
        self.assertIn("quality_findings", sim_data)
        self.assertIn("matches", sim_data)

        r_bq = self.client.post("/api/analyses/batch-questions", json={
            "filename": "Reviewed Paper 2026",
            "questions": [
                {"question_text": "Define a deadlock in operating systems.", "marks": 2, "branch": "CSE", "subject": "Operating Systems"},
                {"question_text": "Design a round-robin scheduler supporting priority aging.", "marks": 10, "branch": "CSE", "subject": "Operating Systems"}
            ]
        }, headers=self.auth_headers)
        self.assertEqual(r_bq.status_code, 200)
        self.assertEqual(r_bq.json()["valid_questions"], 2)


if __name__ == "__main__":
    unittest.main()
