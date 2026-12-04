"""V4.4 read-only administration analytics. No schema or storage changes."""
from datetime import datetime, timezone, timedelta
from flask import Blueprint, abort, jsonify, render_template, session, current_app
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError


def create_dashboard_blueprint(engine):
    bp = Blueprint("admin44", __name__)

    @bp.before_request
    def require_admin():
        if not session.get("admin"):
            abort(403)

    @bp.after_request
    def prevent_cache(response):
        response.headers["Cache-Control"] = "no-store, private"
        return response

    @bp.get("/admin/dashboard-v44")
    def dashboard():
        return render_template("admin44.html")

    @bp.get("/api/admin/dashboard-v44")
    def dashboard_data():
        queries = {
            "members": "SELECT COUNT(*) FROM members",
            "subjects": "SELECT COUNT(*) FROM subjects",
            "documents": "SELECT COUNT(*) FROM documents WHERE status='approved'",
            "pending_documents": "SELECT COUNT(*) FROM documents WHERE status='pending'",
            "rejected_documents": "SELECT COUNT(*) FROM documents WHERE status='rejected'",
            "questions": "SELECT COUNT(*) FROM questions WHERE active=TRUE",
            "inactive_questions": "SELECT COUNT(*) FROM questions WHERE active=FALSE",
            "practice_attempts": "SELECT COUNT(*) FROM exam_attempts",
            "full_exam_attempts": "SELECT COUNT(*) FROM comprehensive_exams WHERE submitted_at IS NOT NULL",
            "essay_approved": "SELECT COUNT(*) FROM essay38_exams WHERE status='approved'",
            "essay_pending": "SELECT COUNT(*) FROM essay38_exams WHERE status='pending'",
            "essay_rejected": "SELECT COUNT(*) FROM essay38_exams WHERE status='rejected'",
        }
        try:
            with engine.connect() as conn:
                stats = {key: int(conn.execute(text(sql)).scalar_one()) for key, sql in queries.items()}
                bangkok = timezone(timedelta(hours=7))
                today = datetime.now(bangkok).date()
                start = today - timedelta(days=6)
                series = conn.execute(text("""
                    SELECT CAST(created_at AT TIME ZONE 'Asia/Bangkok' AS DATE) AS day,
                           COUNT(*) AS amount
                    FROM exam_attempts
                    WHERE created_at >= :start
                    GROUP BY 1 ORDER BY 1
                """), {"start": datetime.combine(start, datetime.min.time(), tzinfo=bangkok)}).mappings().all()
                daily = {row["day"].isoformat(): int(row["amount"]) for row in series}
                trend = [{"date": (start + timedelta(days=i)).isoformat(),
                          "count": daily.get((start + timedelta(days=i)).isoformat(), 0)}
                         for i in range(7)]
        except SQLAlchemyError:
            current_app.logger.exception("Admin V4.4 analytics query failed")
            return jsonify(error="ไม่สามารถอ่านสถิติจากฐานข้อมูลได้", database="unavailable"), 503

        return jsonify(stats=stats, trend=trend, database="connected",
                       checked_at=datetime.now(timezone.utc).isoformat(),
                       storage="not_checked",
                       note="สถิติสอบมาจากรายการที่บันทึกในฐานข้อมูล ไม่ใช่จำนวนผู้เข้าชมเว็บไซต์")

    return bp
