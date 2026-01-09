# routes/schedule_routes.py
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt, get_jwt_identity
from core.database import db
from models.class_member import ClassMember
from models.schedule import Schedule
from models.class_ import Class  # để kiểm tra giáo viên có quyền với lớp không

schedule_bp = Blueprint("schedule", __name__, url_prefix="/schedules")

# GET /schedules/class/<class_id> - Lấy thời khóa biểu của lớp
@schedule_bp.route("/class/<int:class_id>", methods=["GET"])
@jwt_required()
def get_schedule(class_id):
    # Có thể thêm kiểm tra quyền xem lớp ở đây nếu cần
    schedules = Schedule.query.filter_by(class_id=class_id)\
                              .order_by(Schedule.day_of_week, Schedule.period)\
                              .all()
    
    return jsonify([s.to_dict() for s in schedules]), 200

# POST /schedules - Tạo tiết học mới (chỉ giáo viên của lớp đó)
@schedule_bp.route("", methods=["POST"])
@jwt_required()
def create_schedule():
    current_user_id = get_jwt_identity()
    claims = get_jwt()
    
    if claims.get("role") != "TEACHER":
        return jsonify({"message": "Chỉ giáo viên mới được tạo thời khóa biểu"}), 403

    data = request.get_json()
    if not data:
        return jsonify({"message": "Không có dữ liệu gửi lên"}), 400

    required_fields = ["class_id", "day_of_week", "period", "subject_name", "start_time", "end_time"]
    missing_fields = [field for field in required_fields if field not in data or data[field] is None or str(data[field]).strip() == ""]
    
    if missing_fields:
        return jsonify({"message": f"Thiếu hoặc trống các trường: {', '.join(missing_fields)}"}), 400

    try:
        class_id = int(data["class_id"])
        day_of_week = int(data["day_of_week"])
        period = int(data["period"])
    except ValueError:
        return jsonify({"message": "class_id, day_of_week và period phải là số hợp lệ"}), 400

    # Kiểm tra lớp có tồn tại và thuộc về giáo viên không
    target_class = Class.query.get(class_id)
    if not target_class:
        return jsonify({"message": "Lớp học không tồn tại"}), 404
    
    # Giả sử Class có field teacher_id hoặc bạn có cách kiểm tra quyền sở hữu
    # Nếu chưa có, bạn có thể bỏ qua hoặc thêm logic kiểm tra quyền
    # Ví dụ: if target_class.teacher_id != current_user_id:
    #     return jsonify({"message": "Bạn không có quyền chỉnh sửa lớp này"}), 403

    # Kiểm tra ngày hợp lệ
    if day_of_week not in range(2, 9):  # 2 = Thứ 2, 8 = Chủ Nhật
        return jsonify({"message": "day_of_week phải từ 2 (Thứ 2) đến 8 (Chủ Nhật)"}), 400

    # Kiểm tra tiết học hợp lệ
    if period < 1 or period > 15:
        return jsonify({"message": "Tiết học phải từ 1 đến 15"}), 400

    # Kiểm tra trùng tiết trong ngày
    exists = Schedule.query.filter_by(
        class_id=class_id,
        day_of_week=day_of_week,
        period=period
    ).first()

    if exists:
        return jsonify({"message": f"Tiết {period} ngày này đã tồn tại"}), 409

    try:
        new_schedule = Schedule(
            class_id=class_id,
            day_of_week=day_of_week,
            period=period,
            subject_name=data["subject_name"].strip(),
            start_time=data["start_time"].strip(),
            end_time=data["end_time"].strip(),
        )
        
        db.session.add(new_schedule)
        db.session.commit()
        
        return jsonify({
            "message": "Thêm tiết học thành công",
            "schedule": new_schedule.to_dict()
        }), 201

    except Exception as e:
        db.session.rollback()
        print("Lỗi khi lưu thời khóa biểu:", e)
        return jsonify({"message": "Lỗi server khi lưu thời khóa biểu"}), 500
    


    # GET /classes/<id>/subjects - Danh sách môn học (distinct từ thời khóa biểu)
@schedule_bp.route("/<int:class_id>/subjects", methods=["GET"])
@jwt_required()
def get_class_subjects(class_id):
    claims = get_jwt()
    user_id = int(get_jwt_identity())
    role = claims.get("role")

    # Kiểm tra quyền truy cập lớp
    if role == "STUDENT":
        member = ClassMember.query.filter_by(student_id=user_id, class_id=class_id).first()
        if not member:
            return jsonify({"message": "Bạn không thuộc lớp này"}), 403
    elif role == "TEACHER":
        class_obj = Class.query.get(class_id)
        if not class_obj or class_obj.teacher_id != user_id:
            return jsonify({"message": "Không có quyền"}), 403
    else:
        return jsonify({"message": "Không có quyền"}), 403

    # Lấy danh sách môn học distinct từ thời khóa biểu
    subjects = db.session.query(Schedule.subject_name)\
        .filter(Schedule.class_id == class_id)\
        .distinct()\
        .order_by(Schedule.subject_name)\
        .all()

    subject_list = [s[0] for s in subjects]

    return jsonify({
        "class_id": class_id,
        "subjects": subject_list
    }), 200