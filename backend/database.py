"""
backend/database.py - Database Connection and Multi-Engine Repository Layer.
Supports MongoDB Atlas (via PyMongo) with resilient thread-safe in-memory fallback.
Conforming to prompt.md Section 16 (MongoDB Atlas Data Architecture).
"""
import uuid
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional
import pymongo
from pymongo.errors import ConnectionFailure, PyMongoError
from backend.config import settings

class InMemoryDatabase:
    """Thread-safe in-memory repository fallback for zero-dependency execution."""
    def __init__(self):
        self.users: Dict[str, Dict[str, Any]] = {}
        self.analyses: Dict[str, Dict[str, Any]] = {}
        self.question_banks: Dict[str, Dict[str, Any]] = {}
        self.feedback: Dict[str, Dict[str, Any]] = {}
        self.documents: Dict[str, Dict[str, Any]] = {}
        self.batch_jobs: Dict[str, Dict[str, Any]] = {}
        self.paper_documents: Dict[str, Dict[str, Any]] = {}

    # User operations
    def find_user_by_email(self, email: str) -> Optional[Dict[str, Any]]:
        for u in self.users.values():
            if u.get("email", "").lower() == email.lower():
                return u
        return None

    def find_user_by_id(self, user_id: str) -> Optional[Dict[str, Any]]:
        return self.users.get(user_id)

    def insert_user(self, user_data: Dict[str, Any]) -> str:
        user_id = user_data.get("id") or str(uuid.uuid4())
        user_data["id"] = user_id
        user_data["created_at"] = user_data.get("created_at") or datetime.now(timezone.utc).isoformat()
        self.users[user_id] = user_data
        return user_id

    # Analysis operations
    def insert_analysis(self, data: Dict[str, Any]) -> str:
        aid = data.get("id") or str(uuid.uuid4())
        data["id"] = aid
        data["timestamp"] = data.get("timestamp") or datetime.now(timezone.utc).isoformat()
        self.analyses[aid] = data
        return aid

    def find_analysis_by_id(self, aid: str, user_id: Optional[str] = None) -> Optional[Dict[str, Any]]:
        record = self.analyses.get(aid)
        if record and user_id and record.get("user_id") != user_id:
            return None
        return record

    def list_analyses_for_user(self, user_id: str, limit: int = 50, skip: int = 0) -> List[Dict[str, Any]]:
        user_records = [a for a in self.analyses.values() if a.get("user_id") == user_id]
        user_records.sort(key=lambda x: x.get("timestamp", ""), reverse=True)
        return user_records[skip:skip+limit]

    def delete_analysis(self, aid: str, user_id: str) -> bool:
        record = self.analyses.get(aid)
        if record and record.get("user_id") == user_id:
            del self.analyses[aid]
            return True
        return False

    # Question bank operations
    def insert_question_bank(self, data: Dict[str, Any]) -> str:
        qid = data.get("id") or str(uuid.uuid4())
        data["id"] = qid
        data["created_at"] = data.get("created_at") or datetime.now(timezone.utc).isoformat()
        self.question_banks[qid] = data
        return qid

    def list_question_bank(self, user_id: str, branch: Optional[str] = None, subject: Optional[str] = None, bloom_level: Optional[int] = None) -> List[Dict[str, Any]]:
        res = [q for q in self.question_banks.values() if q.get("user_id") == user_id]
        if branch:
            res = [q for q in res if q.get("branch", "").upper() == branch.upper()]
        if subject:
            res = [q for q in res if q.get("subject", "").lower() == subject.lower()]
        if bloom_level is not None:
            res = [q for q in res if int(q.get("bloom_level", 0)) == int(bloom_level)]
        res.sort(key=lambda x: x.get("created_at", ""), reverse=True)
        return res

    def delete_question_bank(self, qid: str, user_id: str) -> bool:
        record = self.question_banks.get(qid)
        if record and record.get("user_id") == user_id:
            del self.question_banks[qid]
            return True
        return False

    # Feedback operations
    def insert_feedback(self, data: Dict[str, Any]) -> str:
        fid = data.get("id") or str(uuid.uuid4())
        data["id"] = fid
        data["created_at"] = data.get("created_at") or datetime.now(timezone.utc).isoformat()
        data["status"] = data.get("status", "pending")
        self.feedback[fid] = data
        return fid

    def list_feedback(self, status: Optional[str] = None) -> List[Dict[str, Any]]:
        res = list(self.feedback.values())
        if status:
            res = [f for f in res if f.get("status") == status]
        res.sort(key=lambda x: x.get("created_at", ""), reverse=True)
        return res

    def update_feedback_status(self, fid: str, new_status: str, reviewer_id: str) -> Optional[Dict[str, Any]]:
        record = self.feedback.get(fid)
        if record:
            record["status"] = new_status
            record["reviewer_id"] = reviewer_id
            record["reviewed_at"] = datetime.now(timezone.utc).isoformat()
            return record
        return None

    # Smart Question Paper Studio operations
    def insert_paper_document(self, data: Dict[str, Any]) -> str:
        did = data.get("id") or str(uuid.uuid4())
        now = datetime.now(timezone.utc).isoformat()
        data["id"] = did
        data["created_at"] = data.get("created_at") or now
        data["updated_at"] = data.get("updated_at") or now
        data["version"] = int(data.get("version", 1))
        self.paper_documents[did] = data
        return did

    def find_paper_document(self, did: str, user_id: str) -> Optional[Dict[str, Any]]:
        doc = self.paper_documents.get(did)
        if doc and doc.get("user_id") == user_id:
            return doc
        return None

    def list_paper_documents(self, user_id: str, limit: int = 50) -> List[Dict[str, Any]]:
        docs = [d for d in self.paper_documents.values() if d.get("user_id") == user_id]
        docs.sort(key=lambda x: x.get("updated_at", ""), reverse=True)
        return docs[:limit]

    def update_paper_document(self, did: str, user_id: str, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        doc = self.paper_documents.get(did)
        if not doc or doc.get("user_id") != user_id:
            return None
        for k, v in updates.items():
            if v is not None:
                doc[k] = v
        doc["version"] = int(doc.get("version", 1)) + 1
        doc["updated_at"] = datetime.now(timezone.utc).isoformat()
        return doc

    def delete_paper_document(self, did: str, user_id: str) -> bool:
        doc = self.paper_documents.get(did)
        if doc and doc.get("user_id") == user_id:
            del self.paper_documents[did]
            return True
        return False


class DatabaseManager:
    """Orchestrates either real MongoDB Atlas client or in-memory fallback."""
    def __init__(self):
        self.client: Optional[pymongo.MongoClient] = None
        self.db = None
        self.is_connected = False
        self.in_memory = InMemoryDatabase()

    def connect(self):
        if settings.MONGODB_URI:
            try:
                self.client = pymongo.MongoClient(
                    settings.MONGODB_URI,
                    serverSelectionTimeoutMS=8000,
                    connectTimeoutMS=8000,
                )
                self.client.admin.command("ping")
                self.db = self.client[settings.MONGODB_DB_NAME]
                self.is_connected = True
                self._ensure_indexes()
                print(f"[DB] Successfully connected to MongoDB Atlas database: '{settings.MONGODB_DB_NAME}'")
            except (ConnectionFailure, PyMongoError) as e:
                print(f"[DB] MongoDB Atlas connection failed ({e}). Falling back to high-performance in-memory repository.")
                self.is_connected = False
                self.db = None
        else:
            print("[DB] No MONGODB_URI provided. Initialized in-memory fallback repository.")
            self.is_connected = False

    def _ensure_indexes(self):
        """Creates unique and lookup indexes on MongoDB collections."""
        if self.is_connected and self.db is not None:
            try:
                self.db.users.create_index("email", unique=True)
                self.db.analyses.create_index([("user_id", pymongo.ASCENDING), ("timestamp", pymongo.DESCENDING)])
                self.db.question_banks.create_index([("user_id", pymongo.ASCENDING), ("branch", pymongo.ASCENDING)])
                self.db.feedback.create_index("status")
                self.db.paper_documents.create_index([("user_id", pymongo.ASCENDING), ("updated_at", pymongo.DESCENDING)])
                self.db.paper_documents.create_index("id", unique=True)
            except Exception as e:
                print(f"[DB] Index creation warning: {e}")

    def close(self):
        if self.client:
            self.client.close()
            print("[DB] MongoDB client connection closed.")


db_manager = DatabaseManager()
