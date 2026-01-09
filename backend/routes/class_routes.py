# routes/class_routes.py
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from core.database import db
from models.class_ import Class
from models.class_member import ClassMember  # để đếm số học sinh

class_bp = Blueprint("class", __name__, url_prefix="/classes")

# ---------- TẠO LỚP ----------
@class_bp.route("", methods=["POST"])
@jwt_required()
def create_class():
    claims = get_jwt()
    teacher_id = int(get_jwt_identity())
    role = claims.get("role")

    if role != "TEACHER":
        return jsonify({"message": "Chỉ giáo viên mới được tạo lớp"}), 403

    data = request.get_json() or {}
    name = data.get("name")
    join_code = data.get("join_code")

    if not name or not join_code:
        return jsonify({"message": "Thiếu name hoặc join_code"}), 400

    # Kiểm tra tên lớp trùng trong lớp của giáo viên này
    existing_name = Class.query.filter_by(teacher_id=teacher_id, name=name.strip()).first()
    if existing_name:
        return jsonify({"message": "Tên lớp này đã tồn tại. Hãy chọn tên khác."}), 400

    # Kiểm tra mã tham gia trùng toàn hệ thống
    existing_code = Class.query.filter_by(join_code=join_code).first()
    if existing_code:
        return jsonify({"message": "Mã tham gia đã tồn tại, hãy tạo lại"}), 400

    new_class = Class(
        teacher_id=teacher_id,
        name=name.strip(),
        join_code=join_code
    )

    db.session.add(new_class)
    db.session.commit()

    return jsonify({
        "message": "Tạo lớp thành công",
        "class": {
            "id": new_class.id,
            "name": new_class.name,
            "join_code": new_class.join_code,
            "created_at": new_class.created_at.isoformat() if new_class.created_at else None,
            "num_students": 0
        }
    }), 201

# ---------- LẤY DANH SÁCH LỚP CỦA GIÁO VIÊN ----------
@class_bp.route("/my", methods=["GET"])
@jwt_required()
def get_my_classes():
    claims = get_jwt()
    teacher_id = int(get_jwt_identity())
    role = claims.get("role")

    if role != "TEACHER":
        return jsonify({"message": "Chỉ giáo viên mới xem được danh sách lớp"}), 403

    classes = Class.query.filter_by(teacher_id=teacher_id)\
                         .order_by(Class.created_at.desc())\
                         .all()

    result = []
    for c in classes:
        # Đếm số học sinh trong lớp
        num_students = ClassMember.query.filter_by(class_id=c.id).count()

        result.append({
            "id": c.id,
            "name": c.name,
            "join_code": c.join_code,
            "created_at": c.created_at.isoformat() if c.created_at else None,
            "num_students": num_students,
        })

    # Trả về danh sách lớp + fullname giáo viên (nếu cần)
    response = {
        "classes": result,
        "fullname": claims.get("full_name", "")
    }

    return jsonify(response), 200

# routes/class_routes.py (thêm route này vào cuối file)

# routes/class_routes.py - route join

@class_bp.route("/join", methods=["POST"])
@jwt_required()
def join_class():
    claims = get_jwt()
    user_id = int(get_jwt_identity())
    role = claims.get("role")

    if role != "STUDENT":
        return jsonify({"message": "Chỉ học sinh mới được tham gia lớp"}), 403

    data = request.get_json() or {}
    join_code = data.get("join_code")

    if not join_code:
        return jsonify({"message": "Thiếu mã tham gia"}), 400

    target_class = Class.query.filter_by(join_code=join_code.strip()).first()
    if not target_class:
        return jsonify({"message": "Mã tham gia không đúng"}), 404

    # Kiểm tra đã join chưa
    exists = ClassMember.query.filter_by(
        student_id=user_id,  # ← DÙNG student_id
        class_id=target_class.id
    ).first()
    if exists:
        return jsonify({"message": "Bạn đã tham gia lớp này rồi"}), 400

    # Thêm vào bảng
    new_member = ClassMember(
        student_id=user_id,  # ← DÙNG student_id
        class_id=target_class.id
    )
    db.session.add(new_member)
    db.session.commit()

    return jsonify({
        "message": "Tham gia lớp thành công!",
        "class": {
            "id": target_class.id,
            "name": target_class.name,
            "join_code": target_class.join_code
        }
    }), 200

