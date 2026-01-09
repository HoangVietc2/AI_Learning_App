# routes/examcode.py
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt
from core.database import db
from models.exam_code import ExamCode
from models.exam_answer import ExamAnswer
from models.assignment import Assignment

# Prefix đúng: /examcodes
examcode_bp = Blueprint("examcode", __name__, url_prefix="/examcodes")

# POST /examcodes - Tạo mã đề mới
@examcode_bp.route("", methods=["POST"])
@jwt_required()
def create_examcode():
    claims = get_jwt()
    role = claims.get("role")
    if role != "TEACHER":
        return jsonify({"message": "Chỉ giáo viên mới được tạo mã đề"}), 403

    data = request.get_json() or {}
    print("\n=== DATA NHẬN TỪ CLIENT ===")
    print(data)
    print("===\n")

    assignment_id = data.get("assignment_id")
    code = data.get("code")
    answers = data.get("answers")

    if not all([assignment_id, code, answers]):
        return jsonify({"message": "Thiếu dữ liệu bắt buộc"}), 400

    if len(answers) == 0:
        return jsonify({"message": "Phải có ít nhất 1 đáp án"}), 400

    assignment = Assignment.query.get(assignment_id)
    if not assignment:
        return jsonify({"message": "Bài kiểm tra không tồn tại"}), 404

    existing = ExamCode.query.filter_by(assignment_id=assignment_id, code=code).first()
    if existing:
        return jsonify({"message": f"Mã đề {code} đã tồn tại"}), 409

    try:
        exam_code = ExamCode(assignment_id=assignment_id, code=code)
        db.session.add(exam_code)
        db.session.flush()

        for idx, option in enumerate(answers, start=1):
            if option not in ["A", "B", "C", "D"]:
                db.session.rollback()
                return jsonify({"message": f"Đáp án câu {idx} không hợp lệ"}), 400
            db.session.add(ExamAnswer(
                exam_code_id=exam_code.id,
                question_number=idx,
                correct_option=option
            ))

        db.session.commit()
        return jsonify({"message": "Tạo mã đề thành công", "id": exam_code.id}), 201
    except Exception as e:
        db.session.rollback()
        print("Lỗi server:", e)
        return jsonify({"message": "Lỗi server khi tạo mã đề"}), 500

# GET /examcodes/assignment/<id> - Danh sách mã đề của bài kiểm tra
@examcode_bp.route("/assignment/<int:assignmentId>", methods=["GET"])
@jwt_required()
def get_exam_codes(assignmentId):
    exam_codes = ExamCode.query.filter_by(assignment_id=assignmentId).all()
    return jsonify([{
        "id": ec.id,
        "code": ec.code,
        "created_at": ec.created_at.isoformat() if ec.created_at else None
    } for ec in exam_codes])

# GET /examcodes/<id> - Chi tiết đáp án 1 mã đề
@examcode_bp.route("/<int:exam_code_id>", methods=["GET"])
@jwt_required()
def get_exam_code_detail(exam_code_id):
    exam_code = ExamCode.query.get_or_404(exam_code_id)
    answers = ExamAnswer.query.filter_by(exam_code_id=exam_code.id)\
                              .order_by(ExamAnswer.question_number)\
                              .all()
    return jsonify({
        "id": exam_code.id,
        "code": exam_code.code,
        "answers": [a.correct_option for a in answers]
    })