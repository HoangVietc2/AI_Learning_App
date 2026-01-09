# models/class_member.py
from core.database import db
from sqlalchemy import UniqueConstraint

class ClassMember(db.Model):
    __tablename__ = "class_members"

    id = db.Column(db.BigInteger, primary_key=True, autoincrement=True)
    class_id = db.Column(db.BigInteger, db.ForeignKey("classes.id"), nullable=False)
    student_id = db.Column(db.BigInteger, db.ForeignKey("users.id"), nullable=False)  # ← ĐÚNG: student_id
    joined_at = db.Column(db.TIMESTAMP, server_default=db.func.now())

    __table_args__ = (UniqueConstraint('class_id', 'student_id', name='unique_student_class'),)

    # Backref không trùng, an toàn
    class_obj = db.relationship("Class", backref="student_members")
    student_obj = db.relationship("User", backref="joined_classes")