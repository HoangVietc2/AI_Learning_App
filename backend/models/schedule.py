from core.database import db
from sqlalchemy.sql import func

class Schedule(db.Model):
    __tablename__ = "schedules"

    id = db.Column(db.BigInteger, primary_key=True, autoincrement=True)
    class_id = db.Column(db.BigInteger, db.ForeignKey("classes.id"), nullable=False)
    day_of_week = db.Column(db.Integer, nullable=False)  # 2 = Thứ 2, 8 = CN
    period = db.Column(db.Integer, nullable=False)
    subject_name = db.Column(db.String(100), nullable=False)
    start_time = db.Column(db.String(10), nullable=False)
    end_time = db.Column(db.String(10), nullable=False)

    created_at = db.Column(db.TIMESTAMP, server_default=func.now())
    updated_at = db.Column(db.TIMESTAMP, server_default=func.now(), server_onupdate=func.now())

    # 👈 THÊM METHOD NÀY
    def to_dict(self):
        return {
            "id": self.id,
            "day_of_week": self.day_of_week,
            "period": self.period,
            "subject_name": self.subject_name,
            "start_time": self.start_time,
            "end_time": self.end_time,
            "time": f"{self.start_time} - {self.end_time}",
        }