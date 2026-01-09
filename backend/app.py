from flask import Flask
from flask_cors import CORS
from flask_jwt_extended import JWTManager

from core.config import Config
from core.database import db

# Import models để create_all không lỗi FK
from models.user import User
from models.class_ import Class
from models.assignment import Assignment
from models.class_member import ClassMember
from models.exam_code import ExamCode      # ← SỬA DÒNG NÀY: exam_code (gạch dưới)
from models.exam_answer import ExamAnswer
from models.schedule import Schedule
from models.class_member import ClassMember
# Import blueprint
from routes.auth_routes import auth_bp
from routes.class_routes import class_bp
from routes.assignment_routes import assignment_bp
from routes.examcode import examcode_bp     # ← Đảm bảo file tên là examcode.py (không s)
from routes.run_full_pipeline import detect_bp
from routes.schedule_routes import schedule_bp
app = Flask(__name__)
app.config.from_object(Config)

db.init_app(app)

jwt = JWTManager(app)

CORS(app, supports_credentials=True)

# Đăng ký blueprint
app.register_blueprint(auth_bp)
app.register_blueprint(class_bp)
app.register_blueprint(assignment_bp)
app.register_blueprint(examcode_bp)
app.register_blueprint(detect_bp)        # ← Đã có, giữ nguyên
app.register_blueprint(schedule_bp)
with app.app_context():
    db.create_all()
    print("✅ Đã tạo bảng (nếu chưa có).")

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)