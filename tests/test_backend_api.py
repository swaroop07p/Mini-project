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
        """Verify Cognitive Lab interactive endpoints, Gemini integration hooks, and DB sync."""
        r_status = self.client.get("/api/lab/status", headers=self.auth_headers)
        self.assertEqual(r_status.status_code, 200)
        self.assertIn("gemini_configured", r_status.json())
        self.assertIn("ml_engine_loaded", r_status.json())

        r_rob = self.client.post("/api/lab/robustness", json={
            "question_text": "Explain the concept of virtual memory and demand paging in modern operating systems."
        }, headers=self.auth_headers)
        self.assertEqual(r_rob.status_code, 200)
        rob_data = r_rob.json()
        self.assertIn("paraphrase_consistency_score", rob_data)
        self.assertEqual(len(rob_data["paraphrase_results"]), 5)
        self.assertIn("generation_source", rob_data)

        # Mocked Gemini test confirming LLM output passes through local trained ML pipeline
        from unittest.mock import patch
        from backend.services.gemini_service import gemini_lab_service

        mock_rewords = [
            {"reworded_question": "Describe how demand paging and virtual memory operate in modern OS kernels.", "variation_style": "Synonym Shift"},
            {"reworded_question": "Clarify the operational mechanism behind virtual memory and demand paging.", "variation_style": "Mechanism Framing"},
            {"reworded_question": "How do operating systems manage memory using virtual memory and demand paging?", "variation_style": "Interrogative Shift"},
            {"reworded_question": "Summarize the working principles of virtual memory and demand paging.", "variation_style": "Summary Framing"},
            {"reworded_question": "Discuss how demand paging supports virtual memory in an OS.", "variation_style": "Clause Reorder"},
        ]
        with patch.object(gemini_lab_service, "reword_for_robustness", return_value=(mock_rewords, None, "gemini-helium")):
            r_rob_gem = self.client.post("/api/lab/robustness", json={
                "question_text": "Explain virtual memory and demand paging in operating systems."
            }, headers=self.auth_headers)
            self.assertEqual(r_rob_gem.status_code, 200)
            self.assertEqual(r_rob_gem.json()["generation_source"], "gemini")
            self.assertEqual(r_rob_gem.json()["llm_model"], "gemini-helium")
            self.assertEqual(len(r_rob_gem.json()["paraphrase_results"]), 5)

        r_prog = self.client.post("/api/lab/progression", json={
            "topic": "Binary Search Trees LabTest",
            "subject": "Data Structures & Algorithms",
            "branch": "CSE",
            "save_to_workspace": True,
        }, headers=self.auth_headers)
        self.assertEqual(r_prog.status_code, 200)
        prog_data = r_prog.json()
        self.assertEqual(len(prog_data["questions"]), 6)
        self.assertEqual(prog_data["saved_to_bank_count"], 6)
        self.assertEqual(prog_data["saved_to_history_count"], 6)

        r_upg = self.client.post("/api/lab/upgrade", json={
            "question_text": "Define the structure and principle of an operational amplifier.",
            "branch": "ECE",
            "subject": "Analog Electronics",
            "save_to_workspace": True,
        }, headers=self.auth_headers)
        self.assertEqual(r_upg.status_code, 200)
        upg_data = r_upg.json()
        self.assertEqual(len(upg_data["upgraded_levels"]), 6)
        self.assertEqual([u["target_bloom_level"] for u in upg_data["upgraded_levels"]], [1, 2, 3, 4, 5, 6])
        self.assertEqual(upg_data["saved_to_bank_count"], 6)
        self.assertEqual(upg_data["saved_to_history_count"], 6)
        self.assertIn("modified_question", upg_data)

        # Confirm Lab questions synced to Paper Studio Analyzed Questions & Question Bank
        r_analyzed = self.client.get("/api/paper-studio/analyzed-questions", headers=self.auth_headers)
        self.assertEqual(r_analyzed.status_code, 200)
        src_types = {item.get("source_type") for item in r_analyzed.json().get("items", [])}
        self.assertIn("6-Level Studio", src_types)
        self.assertIn("Question Upgrader", src_types)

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

    def test_12_paper_studio_teacher_rbac_and_persistence(self):
        """Verify Smart Question Paper Studio enforces strict teacher-only access and CRUD persistence."""
        # Non-teacher user must be denied (403) on all Paper Studio endpoints
        student_signup = self.client.post("/api/auth/signup", json={
            "email": "student.nonfaculty@engineering.edu",
            "password": "StudentPassword123!",
            "name": "Student User",
            "role": "user"
        })
        self.assertEqual(student_signup.status_code, 200)
        student_headers = {"Authorization": f"Bearer {student_signup.json()['access_token']}"}

        for endpoint in ["/api/paper-studio/templates", "/api/paper-studio/documents", "/api/paper-studio/analyzed-questions"]:
            r_denied = self.client.get(endpoint, headers=student_headers)
            self.assertEqual(r_denied.status_code, 403, f"Expected 403 for student on {endpoint}")

        r_unauth = self.client.get("/api/paper-studio/templates")
        self.assertIn(r_unauth.status_code, (401, 403))

        # Teacher receives all 6 editable templates
        r_tmpls = self.client.get("/api/paper-studio/templates", headers=self.auth_headers)
        self.assertEqual(r_tmpls.status_code, 200)
        tmpl_ids = {t["id"] for t in r_tmpls.json()["templates"]}
        self.assertEqual(
            tmpl_ids,
            {"vtu_cbcs", "vtu_mlc", "anna_part_ab", "autonomous_coep", "simple_bordered", "blank"}
        )

        # Create document (initial state)
        sample_html = (
            '<p style="text-align: right"><strong>BCS304</strong></p>'
            '<h2 style="text-align: center">Model Question Paper</h2>'
            '<table class="qp-code-boxes qp-usn-has-label"><tr><th class="qp-box-label">USN</th>'
            '<td></td><td></td><td></td><td></td><td></td></tr></table>'
            '<table class="qp-vtu-table"><tr><th colspan="3" class="qp-module-cell">Module - 1</th>'
            '<th>Bloom</th><th>Marks</th></tr>'
            '<tr><td><p>Q.01</p></td><td><p>a</p></td><td><p>Explain binary trees.</p></td>'
            '<td><p>L2</p></td><td><p>10</p></td></tr>'
            '<tr><td colspan="5" class="qp-or-cell"><p>OR</p></td></tr></table>'
            '<div data-page-break="true" class="qp-page-break"></div>'
            '<p>Page 2 continuation instructions.</p>'
        )
        r_create = self.client.post("/api/paper-studio/documents", json={
            "title": "BCS304 Mid-Term Studio Paper",
            "template_id": "vtu_cbcs",
            "content_html": sample_html,
            "metadata": {
                "subject_code": "BCS304",
                "subject_name": "Data Structures",
                "header_text": "BCS304 Model",
                "footer_left": "Dept of CSE",
                "show_page_numbers": True
            },
            "formatting": {
                "page_border": True,
                "border_style": "double",
                "font_family": "serif",
                "base_font_size": 10,
                "margin_mm": 13
            }
        }, headers=self.auth_headers)
        self.assertEqual(r_create.status_code, 201)
        doc = r_create.json()
        doc_id = doc["id"]
        self.__class__.studio_doc_id = doc_id
        self.assertEqual(doc["version"], 1)

        # Autosave update persists and bumps version
        r_update = self.client.put(f"/api/paper-studio/documents/{doc_id}", json={
            "title": "BCS304 Updated Final Studio Paper",
            "content_html": sample_html + "<p><strong>Q.02.</strong> Compare AVL and Red-Black trees.</p>"
        }, headers=self.auth_headers)
        self.assertEqual(r_update.status_code, 200)
        self.assertEqual(r_update.json()["version"], 2)

        # Reload verifies persistence & teacher list ordering
        r_get = self.client.get(f"/api/paper-studio/documents/{doc_id}", headers=self.auth_headers)
        self.assertEqual(r_get.status_code, 200)
        self.assertEqual(r_get.json()["title"], "BCS304 Updated Final Studio Paper")

        r_list = self.client.get("/api/paper-studio/documents", headers=self.auth_headers)
        self.assertEqual(r_list.status_code, 200)
        self.assertTrue(any(d["id"] == doc_id for d in r_list.json()))

    def test_13_paper_studio_analyzed_sync_and_a4_pdf(self):
        """Verify synchronized Bloom questions panel and multi-page ReportLab A4 PDF export."""
        r_sync = self.client.get("/api/paper-studio/analyzed-questions", headers=self.auth_headers)
        self.assertEqual(r_sync.status_code, 200)
        items = r_sync.json()["items"]
        self.assertGreaterEqual(len(items), 1)
        statuses = {i["verification_status"] for i in items}
        self.assertIn("model_prediction", statuses)
        # Ensure test_08 approved teacher correction surfaces cleanly if matching analyzed text or feedback exists
        fb_approved_items = [
            i for i in items if i["verification_status"] == "teacher_verified"
        ]
        # Submit an analysis matching test_08's corrected question text to verify live model vs teacher-verified distinction
        r_match = self.client.post("/api/analyses/single", json={
            "question_text": "Design an automated solar tracking dual-axis positioning system.",
            "marks": 12.0,
            "save_to_history": True
        }, headers=self.auth_headers)
        self.assertEqual(r_match.status_code, 200)

        r_sync_after = self.client.get("/api/paper-studio/analyzed-questions", headers=self.auth_headers)
        self.assertEqual(r_sync_after.status_code, 200)
        matched = [
            i for i in r_sync_after.json()["items"]
            if "solar tracking dual-axis" in i["question_text"].lower()
        ]
        self.assertGreaterEqual(len(matched), 1)
        self.assertEqual(matched[0]["verification_status"], "teacher_verified")
        self.assertEqual(matched[0]["effective_bloom_level"], 6)

        # Saved document multi-page A4 PDF Export
        doc_id = self.__class__.studio_doc_id
        r_pdf = self.client.get(f"/api/paper-studio/documents/{doc_id}/export-pdf", headers=self.auth_headers)
        self.assertEqual(r_pdf.status_code, 200)
        self.assertEqual(r_pdf.headers["content-type"], "application/pdf")
        self.assertTrue(r_pdf.content.startswith(b"%PDF"))
        self.assertGreater(len(r_pdf.content), 1500)

        # Live export-pdf with 3-col Anna meta-grid & dragged custom colgroup/colwidth proportions
        r_live_pdf = self.client.post("/api/paper-studio/export-pdf", json={
            "title": "Anna Part A B Live Export",
            "template_id": "anna_part_ab",
            "content_html": (
                '<table class="qp-meta-grid"><tr><td>Time: 3 Hours</td>'
                '<td style="text-align: center"><strong>Answer ALL</strong></td>'
                '<td style="text-align: right">Max. Marks 100</td></tr></table>'
                '<table class="qp-anna-parta" style="width: 690px">'
                '<colgroup><col style="width: 70px"><col style="width: 390px">'
                '<col style="width: 70px"><col style="width: 70px"><col style="width: 90px"></colgroup>'
                '<tr><th colwidth="70">Q.No</th><th colwidth="390">Question</th>'
                '<th colwidth="70">Marks</th><th colwidth="70">CO</th><th colwidth="90">K-Level</th></tr>'
                '<tr><td><p>1.</p></td><td><p>Define semaphore.</p></td><td><p>2</p></td><td><p>CO1</p></td><td><p>K1</p></td></tr></table>'
            ),
            "metadata": {"show_page_numbers": True},
            "formatting": {"page_border": True, "border_style": "single", "margin_mm": 13}
        }, headers=self.auth_headers)
        self.assertEqual(r_live_pdf.status_code, 200)
        self.assertTrue(r_live_pdf.content.startswith(b"%PDF"))

        # Delete document cleans up cleanly
        r_del = self.client.delete(f"/api/paper-studio/documents/{doc_id}", headers=self.auth_headers)
        self.assertEqual(r_del.status_code, 200)
        r_gone = self.client.get(f"/api/paper-studio/documents/{doc_id}", headers=self.auth_headers)
        self.assertEqual(r_gone.status_code, 404)

    def test_14_blueprint_optimiser_strict_targets(self):
        """Verify Blueprint Optimiser strictly matches target Bloom % rather than picking sequentially."""
        seeded_ids = []
        pool = [
            # Put 4 Remember (L1) items first so naive sequential selection would wrongly pick all L1!
            ("Define threshold voltage in an NMOS transistor.", 1, 2.0, "MOSFET Basics"),
            ("List the fabrication steps of CMOS inverters.", 1, 2.0, "CMOS Flow"),
            ("State Moore's Law and Dennard scaling limits.", 1, 2.0, "Scaling"),
            ("Name two sources of static power dissipation in VLSI.", 1, 2.0, "Power"),
            # Then add Apply (L3) and Evaluate (L5) questions worth 10 marks each
            ("Design and sketch a stick diagram for a 2-input CMOS NAND gate.", 3, 10.0, "Stick Diagram"),
            ("Compute dynamic power dissipation for a 1.2V CMOS core at 500 MHz.", 3, 10.0, "Dynamic Power"),
            ("Evaluate FinFET vs Planar MOSFET architectures for sub-7nm leakage control.", 5, 10.0, "FinFET"),
            ("Justify transmission gate logic vs static CMOS for multiplexer synthesis.", 5, 10.0, "Pass Logic"),
        ]
        for q_text, lvl, marks, topic in pool:
            r_c = self.client.post("/api/question-bank", json={
                "question_text": q_text,
                "bloom_level": lvl,
                "branch": "ECE",
                "subject": "VLSI Design",
                "topic": topic,
                "marks": marks,
            }, headers=self.auth_headers)
            self.assertEqual(r_c.status_code, 200)
            seeded_ids.append(r_c.json()["id"])

        r_bp = self.client.post("/api/lab/blueprint", json={
            "blueprint_title": "VLSI Higher-Order Assessment",
            "branch": "ECE",
            "subject": "VLSI Design",
            "total_marks": 40.0,
            "total_questions": 4,
            "target_bloom_distribution": [
                {"bloom_level": 1, "target_percentage": 0},
                {"bloom_level": 2, "target_percentage": 0},
                {"bloom_level": 3, "target_percentage": 50},
                {"bloom_level": 4, "target_percentage": 0},
                {"bloom_level": 5, "target_percentage": 50},
                {"bloom_level": 6, "target_percentage": 0},
            ],
        }, headers=self.auth_headers)
        self.assertEqual(r_bp.status_code, 200)
        bp = r_bp.json()
        self.assertTrue(bp["is_feasible"])
        self.assertEqual(bp["total_questions_selected"], 4)
        self.assertEqual(bp["total_marks_selected"], 40.0)
        self.assertEqual(bp["actual_bloom_counts"]["Remember"], 0)
        self.assertEqual(bp["actual_bloom_counts"]["Apply"], 2)
        self.assertEqual(bp["actual_bloom_counts"]["Evaluate"], 2)
        self.assertEqual(bp["bloom_alignment_score"], 100.0)

        for sid in seeded_ids:
            self.client.delete(f"/api/question-bank/{sid}", headers=self.auth_headers)


if __name__ == "__main__":
    unittest.main()
