from flask import Blueprint, request, jsonify, send_from_directory
from flask_jwt_extended import jwt_required, get_jwt
import os
import cv2
import time
from werkzeug.utils import secure_filename

# ===== IMPORT XỬ LÝ ẢNH =====
from routes.detect_marker import detect_markers
from routes.warp_image import warp_image
from routes.crop_and_answer import crop_questions
from routes.detect_answer_yolo import main as detect_answers_yolo

# ===== IMPORT DB MODELS =====
from models.exam_code import ExamCode
from models.exam_answer import ExamAnswer

# ===== BLUEPRINT =====
detect_bp = Blueprint("detect", __name__, url_prefix="/detect-answers")

# ===== PATH =====
BASE_DIR = os.path.dirname(os.path.dirname(__file__))
UPLOAD_FOLDER = os.path.join(BASE_DIR, "temp_uploads")
OUTPUT_FOLDER = os.path.join(BASE_DIR, "assets", "images", "output")
RESULT_FOLDER = os.path.join(BASE_DIR, "assets", "images", "results")
MODEL_PATH = os.path.join(BASE_DIR, "models", "best1.pt")

os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(OUTPUT_FOLDER, exist_ok=True)
os.makedirs(RESULT_FOLDER, exist_ok=True)


# ======================================================
# 🔥 ÉP ẢNH LUÔN LÀ DỌC (PORTRAIT)
# ======================================================
def force_portrait(image):
    """
    Nếu ảnh đang ngang (width > height) → xoay 90°.
    Đảm bảo backend luôn xử lý ảnh dọc.
    """
    h, w = image.shape[:2]
    if w > h:
        image = cv2.rotate(image, cv2.ROTATE_90_CLOCKWISE)
    return image


# ======================================================
# ROUTE PHỤC VỤ ẢNH KẾT QUẢ
# ======================================================
@detect_bp.route("/result/<filename>")
def serve_result_image(filename):
    return send_from_directory(RESULT_FOLDER, filename)


# ======================================================
# ROUTE CHÍNH: QUÉT + CHẤM ĐIỂM
# ======================================================
@detect_bp.route("", methods=["POST"])
@jwt_required()
def detect_answers():
    claims = get_jwt()
    if claims.get("role") != "TEACHER":
        return jsonify({"message": "Chỉ giáo viên mới được quét đáp án"}), 403

    # ===== KIỂM TRA FILE =====
    file = request.files.get("photo")
    if not file or file.filename == "":
        return jsonify({"message": "Không có ảnh"}), 400

    # ===== LẤY exam_code_id =====
    exam_code_id = request.form.get("exam_code_id")
    if not exam_code_id:
        return jsonify({"message": "Thiếu exam_code_id"}), 400

    try:
        exam_code_id = int(exam_code_id)
    except ValueError:
        return jsonify({"message": "exam_code_id không hợp lệ"}), 400

    exam_code = ExamCode.query.get(exam_code_id)
    if not exam_code:
        return jsonify({"message": "Mã đề không tồn tại"}), 404

    # ===== LƯU FILE TẠM (TÊN DUY NHẤT) =====
    original_filename = secure_filename(file.filename)
    timestamp = int(time.time())
    unique_filename = f"{timestamp}_{original_filename}"
    raw_path = os.path.join(UPLOAD_FOLDER, unique_filename)
    file.save(raw_path)

    try:
        # ==================================================
        # 1️⃣ ĐỌC ẢNH + ÉP ẢNH DỌC NGAY TỪ ĐẦU
        # ==================================================
        raw_img = cv2.imread(raw_path)
        if raw_img is None:
            raise ValueError("Không đọc được ảnh upload")

        raw_img = force_portrait(raw_img)
        print("RAW IMG SHAPE:", raw_img.shape)

        # ==================================================
        # 2️⃣ DETECT MARKER + WARP
        # ==================================================
        try:
            markers, _ = detect_markers(raw_path, MODEL_PATH)
            warped = warp_image(raw_img, markers)
            print("✔ Warp bằng marker")
        except Exception as e:
            print("⚠ Không đủ marker → dùng ảnh gốc:", e)
            warped = raw_img.copy()

        warped = force_portrait(warped)
        print("WARPED IMG SHAPE:", warped.shape)

        warped_filename = f"warped_{unique_filename}"
        warped_path = os.path.join(OUTPUT_FOLDER, warped_filename)
        cv2.imwrite(warped_path, warped)

        # ==================================================
        # 3️⃣ CROP 60 CÂU
        # ==================================================
        crop_questions(warped_path)

        # ==================================================
        # 4️⃣ DETECT ĐÁP ÁN (YOLO + OMR)
        # ==================================================
        student_answers = detect_answers_yolo()
        if not isinstance(student_answers, dict):
            raise RuntimeError("detect_answers_yolo không trả dict")

        # ==================================================
        # 5️⃣ LẤY ĐÁP ÁN CHUẨN TỪ DATABASE
        # ==================================================
        correct_answers_query = (
            ExamAnswer.query
            .filter_by(exam_code_id=exam_code.id)
            .order_by(ExamAnswer.question_number)
            .all()
        )

        if not correct_answers_query:
            raise ValueError("Mã đề chưa có đáp án")

        correct_answers = {
            f"Q{a.question_number:02d}": a.correct_option
            for a in correct_answers_query
        }

        # ==================================================
        # 6️⃣ TÍNH ĐIỂM + VẼ KẾT QUẢ
        # ==================================================
        score = 0
        total = len(correct_answers)
        detailed_results = {}
        warped_result = warped.copy()

        for q_key, correct_ans in correct_answers.items():
            student_ans = student_answers.get(q_key, {}).get("answer")
            method = student_answers.get(q_key, {}).get("method", "none")

            is_correct = student_ans == correct_ans and student_ans is not None
            if is_correct:
                score += 1

            detailed_results[q_key] = {
                "student_answer": student_ans or "?",
                "correct_answer": correct_ans,
                "correct": is_correct,
                "method": method
            }

            # ===== VẼ KẾT QUẢ (2 CỘT 30 CÂU) =====
            q_num = int(q_key[1:])
            col = 0 if q_num <= 30 else 1
            row = (q_num - 1) % 30

            x = 40 + col * 420
            y = 120 + row * 30

            color = (0, 255, 0) if is_correct else (0, 0, 255)
            cv2.putText(
                warped_result,
                f"{q_key}: {student_ans or '?'}",
                (x, y),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.8,
                color,
                2
            )

            if not is_correct:
                cv2.putText(
                    warped_result,
                    correct_ans,
                    (x + 160, y),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.8,
                    (255, 255, 0),
                    2
                )

        # ==================================================
        # 7️⃣ LƯU ẢNH KẾT QUẢ
        # ==================================================
        result_filename = f"result_{unique_filename}"
        result_path = os.path.join(RESULT_FOLDER, result_filename)
        cv2.imwrite(result_path, warped_result)

        # XÓA FILE TẠM
        if os.path.exists(raw_path):
            os.remove(raw_path)

        # ==================================================
        # 8️⃣ TRẢ JSON VỀ FRONTEND
        # ==================================================
        return jsonify({
            "success": True,
            "message": "Chấm điểm thành công",
            "exam_code": exam_code.code,
            "score": score,
            "total": total,
            "percentage": round(score / total * 100, 2),
            "answers": detailed_results,
            "result_image_url": f"/detect-answers/result/{result_filename}",
            "warped_image_url": f"/static/output/{warped_filename}"
        })

    except Exception as e:
        print("❌ PIPELINE ERROR:", e)
        if os.path.exists(raw_path):
            os.remove(raw_path)
        return jsonify({"success": False, "message": str(e)}), 500
