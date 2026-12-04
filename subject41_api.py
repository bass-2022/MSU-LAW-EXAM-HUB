from flask import Blueprint, request, jsonify, render_template, session, abort
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError


def create_blueprint(engine, categories):
    bp = Blueprint('subject41', __name__)
    tables = ('documents', 'questions', 'exam_attempts', 'comprehensive_exams', 'essay38_exams')

    @bp.before_request
    def protect():
        if not session.get('admin'):
            abort(403)
        if request.method in ('PUT', 'DELETE') and not request.is_json:
            return jsonify(error='ต้องส่งข้อมูล JSON'), 415

    @bp.get('/admin/subjects-v41')
    def page():
        return render_template('subjects41.html', categories=categories)

    @bp.get('/api/v41/subjects')
    def listing():
        with engine.connect() as c:
            rows = c.execute(text('SELECT id,code,name,category FROM subjects ORDER BY code')).mappings()
            return jsonify([dict(r) for r in rows])

    @bp.put('/api/v41/subjects/<int:sid>')
    def update(sid):
        d = request.get_json(silent=True)
        if not isinstance(d, dict) or any(not isinstance(d.get(k), str) for k in ('code','name','category')):
            return jsonify(error='ข้อมูลไม่ถูกต้อง'), 400
        code, name, cat = (d[k].strip() for k in ('code','name','category'))
        if not code or len(code)>30 or not name or len(name)>150 or cat not in categories:
            return jsonify(error='ข้อมูลรายวิชาไม่ถูกต้อง'), 400
        try:
            with engine.begin() as c:
                row = c.execute(text('SELECT code FROM subjects WHERE id=:id FOR UPDATE'), {'id':sid}).first()
                if not row:
                    return jsonify(error='ไม่พบรายวิชา'), 404
                if row[0] in {f'DEMO-{i}' for i in range(101,107)} and code != row[0]:
                    return jsonify(error='รหัส DEMO เป็นรหัสตั้งต้นของระบบ จึงยังเปลี่ยนไม่ได้'), 409
                c.execute(text('UPDATE subjects SET code=:code,name=:name,category=:cat WHERE id=:id'), dict(code=code,name=name,cat=cat,id=sid))
        except IntegrityError:
            return jsonify(error='รหัสวิชาซ้ำหรือข้อมูลขัดกับข้อกำหนดฐานข้อมูล'), 409
        return jsonify(ok=True)

    @bp.delete('/api/v41/subjects/<int:sid>')
    def remove(sid):
        d = request.get_json(silent=True)
        if not isinstance(d, dict) or d.get('confirm') is not True:
            return jsonify(error='กรุณายืนยันการลบ'), 400
        try:
            with engine.begin() as c:
                row = c.execute(text('SELECT code FROM subjects WHERE id=:id FOR UPDATE'), {'id':sid}).first()
                if not row:
                    return jsonify(error='ไม่พบรายวิชา'), 404
                if row[0] in {f'DEMO-{i}' for i in range(101,107)}:
                    return jsonify(error='ไม่สามารถลบรายวิชาตั้งต้น DEMO ได้ในรุ่นนี้'), 409
                for table in tables:
                    if c.execute(text(f'SELECT 1 FROM {table} WHERE subject_id=:id LIMIT 1'), {'id':sid}).first():
                        return jsonify(error='รายวิชานี้มีข้อสอบ เอกสาร หรือประวัติการสอบเชื่อมโยงอยู่ จึงไม่สามารถลบได้'), 409
                c.execute(text('DELETE FROM subjects WHERE id=:id'), {'id':sid})
        except IntegrityError:
            return jsonify(error='ยังมีข้อมูลเชื่อมโยง ไม่สามารถลบได้'), 409
        return jsonify(ok=True)
    return bp
