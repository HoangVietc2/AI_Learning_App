# routes/auth_routes.py
from flask import Blueprint, request, jsonify
from werkzeug.security import generate_password_hash, check_password_hash
from flask_jwt_extended import (
    create_access_token,
    jwt_required,
    get_jwt_identity,
    get_jwt
)

from core.database import db
from models.user import User
from models.class_ import Class
from models.class_member import ClassMember

auth_bp = Blueprint("auth", __name__, url_prefix="/auth")

# ================== TEST ROUTE ==================
@auth_bp.route("", methods=["GET"])
def auth_root():
    return jsonify({"message": "Auth service is running"}), 200


# ================== ADMIN TẠO TÀI KHOẢN MỚI (CHỈ ADMIN) ==================
@auth_bp.route("/admin/create-user", methods=["POST"])
@jwt_required()
def admin_create_user():
    current_user_id = int(get_jwt_identity())
    claims = get_jwt()
    
    # Chỉ ADMIN mới được tạo user
    if claims.get("role") != "ADMIN":
        return jsonify({"message": "Chỉ ADMIN mới được tạo tài khoản"}), 403

    data = request.get_json(silent=True) or {}
    full_name = data.get("full_name")
    email = data.get("email")
    password = data.get("password")
    role = data.get("role")  # ADMIN, TEACHER, STUDENT

    if not all([full_name, email, password, role]):
        return jsonify({"message": "Thiếu full_name, email, password hoặc role"}), 400

    if role not in ["ADMIN", "TEACHER", "STUDENT"]:
        return jsonify({"message": "role chỉ được ADMIN, TEACHER hoặc STUDENT"}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({"message": "Email đã được sử dụng"}), 400

    hashed_pw = generate_password_hash(password)

    new_user = User(
        full_name=full_name.strip(),
        email=email.strip().lower(),
        password_hash=hashed_pw,
        role=role
    )

    db.session.add(new_user)
    db.session.commit()

    return jsonify({
        "message": f"Tạo tài khoản {role} thành công",
        "user": {
            "id": new_user.id,
            "full_name": new_user.full_name,
            "email": new_user.email,
            "role": new_user.role
        }
    }), 201


# ================== ĐĂNG KÝ (CHỈ STUDENT - KHÔNG CẦN ADMIN) ==================
@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json(silent=True) or {}

    full_name = data.get("full_name")
    email = data.get("email")
    password = data.get("password")

    if not all([full_name, email, password]):
        return jsonify({"message": "Thiếu full_name, email hoặc password"}), 400

    if User.query.filter_by(email=email.strip().lower()).first():
        return jsonify({"message": "Email đã được sử dụng"}), 400

    hashed_pw = generate_password_hash(password)

    new_user = User(
        full_name=full_name.strip(),
        email=email.strip().lower(),
        password_hash=hashed_pw,
        role="STUDENT"  # ← TỰ ĐỘNG LÀ STUDENT
    )

    db.session.add(new_user)
    db.session.commit()

    return jsonify({
        "message": "Đăng ký thành công! Bạn là học sinh.",
        "user": {
            "id": new_user.id,
            "full_name": new_user.full_name,
            "email": new_user.email,
            "role": new_user.role
        }
    }), 201


# ================== ĐĂNG NHẬP ==================
@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}

    email = data.get("email")
    password = data.get("password")

    if not email or not password:
        return jsonify({"message": "Thiếu email hoặc password"}), 400

    user = User.query.filter_by(email=email.strip().lower()).first()
    if not user or not check_password_hash(user.password_hash, password):
        return jsonify({"message": "Sai email hoặc mật khẩu"}), 401

    access_token = create_access_token(
        identity=str(user.id),
        additional_claims={
            "role": user.role,
            "full_name": user.full_name
        }
    )

    return jsonify({
        "message": "Đăng nhập thành công",
        "access_token": access_token,
        "user": {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email,
            "role": user.role
        }
    }), 200


# ================== LẤY THÔNG TIN USER (và lớp nếu là STUDENT) ==================
@auth_bp.route("/me", methods=["GET"])
@jwt_required()
def me():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)

    if not user:
        return jsonify({"message": "User không tồn tại"}), 404

    response = {
        "id": user.id,
        "full_name": user.full_name,
        "role": user.role
    }

    # Nếu là học sinh → trả thêm thông tin lớp
    if user.role == "STUDENT":
        member = ClassMember.query.filter_by(student_id=user.id).first()
        if member:
            class_obj = Class.query.get(member.class_id)
            if class_obj:
                response.update({
                    "class_id": class_obj.id,
                    "class_name": class_obj.name
                })

    return jsonify(response), 200