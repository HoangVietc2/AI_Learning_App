import os
import cv2
import json
from ultralytics import YOLO

BASE_DIR = os.path.dirname(__file__)
MODEL_PATH = os.path.join(BASE_DIR, "..", "models", "best1.pt")
QUESTIONS_DIR = os.path.join(BASE_DIR, "..", "assets", "images", "questions")
DEBUG_DIR = os.path.join(BASE_DIR, "..", "assets", "images", "debug", "answers")
OUT_JSON = os.path.join(BASE_DIR, "..", "assets", "results", "answers_60q.json")

os.makedirs(DEBUG_DIR, exist_ok=True)
os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True)

ANSWER_CLASSES = ["A", "B", "C", "D"]
TOTAL_QUESTIONS = 60
YOLO_CONF_THRESHOLD = 0.6


def detect_omr(img):
    ANSWER_CLASSES = ["A", "B", "C", "D"]

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    gray = clahe.apply(gray)

    block_size = 21 if img.shape[0] < 200 else 31
    th = cv2.adaptiveThreshold(
        gray,
        255,
        cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
        cv2.THRESH_BINARY_INV,
        block_size,
        5
    )

    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    th = cv2.morphologyEx(th, cv2.MORPH_OPEN, kernel, iterations=1)

    h, w = th.shape
    col_w = w // 4

    scores = [
        cv2.countNonZero(th[:, i * col_w:(i + 1) * col_w])
        for i in range(4)
    ]

    max_black = max(scores)
    total_black = sum(scores)

    if max_black < 0.02 * h * col_w:
        return None

    scores_sorted = sorted(scores, reverse=True)
    if scores_sorted[0] < scores_sorted[1] * 1.2:
        return None

    if max_black / total_black < 0.45:
        return None

    return ANSWER_CLASSES[scores.index(max_black)]

    """
    OMR nâng cao – ổn định hơn cho ảnh choái / thiếu sáng
    Trả về A/B/C/D hoặc None nếu không đủ tự tin
    """
    ANSWER_CLASSES = ["A", "B", "C", "D"]

    # 1. Gray
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

    # 2. Chuẩn hóa ánh sáng (CLAHE)
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    gray = clahe.apply(gray)

    # 3. Adaptive threshold (chống choái)
    th = cv2.adaptiveThreshold(
        gray,
        255,
        cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
        cv2.THRESH_BINARY_INV,
        31,
        5
    )

    # 4. Morphology loại noise
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    th = cv2.morphologyEx(th, cv2.MORPH_OPEN, kernel, iterations=1)

    # 5. Chia 4 cột
    h, w = th.shape
    col_w = w // 4

    scores = []
    for i in range(4):
        col = th[:, i * col_w:(i + 1) * col_w]
        black = cv2.countNonZero(col)
        scores.append(black)

    # 6. Đánh giá độ tin cậy
    max_black = max(scores)
    total_black = sum(scores)

    if max_black < 0.02 * h * col_w:
        return None

    # Phải hơn đáp án thứ 2 ít nhất 20%
    scores_sorted = sorted(scores, reverse=True)
    if scores_sorted[0] < scores_sorted[1] * 1.2:
        return None

    return ANSWER_CLASSES[scores.index(max_black)]

def main():
    model = YOLO(MODEL_PATH)
    results = {}

    for q in range(1, TOTAL_QUESTIONS + 1):
        key = f"Q{q:02d}"
        img_path = os.path.join(QUESTIONS_DIR, f"q_{q:02d}.jpg")

        if not os.path.exists(img_path):
            results[key] = {"answer": None, "method": "missing"}
            continue

        img = cv2.imread(img_path)
        if img is None:
            results[key] = {"answer": None, "method": "invalid_image"}
            continue

        best_answer = None
        best_conf = 0.0

        # === YOLO ===
        try:
            preds = model(img, conf=0.05, verbose=False)[0]
            for box in preds.boxes:
                label = preds.names[int(box.cls[0])]
                conf = float(box.conf[0])
                if label in ANSWER_CLASSES and conf > best_conf:
                    best_conf = conf
                    best_answer = label
        except Exception as e:
            print(f"⚠ YOLO error Q{q}: {e}")

        # === DECISION ===
        if best_answer and best_conf >= YOLO_CONF_THRESHOLD:
            final_answer = best_answer
            method = "YOLO"
            color = (0, 255, 0)
        else:
            omr_ans = detect_omr(img)
            if omr_ans:
                final_answer = omr_ans
                method = "OMR"
                color = (0, 255, 255)
            else:
                final_answer = None
                method = "none"
                color = (0, 0, 255)

        results[key] = {
            "answer": final_answer,
            "confidence": round(best_conf, 3),
            "method": method,
        }

        # DEBUG IMAGE
        show_ans = final_answer if final_answer else "?"
        cv2.putText(
            img,
            f"{show_ans} ({method})",
            (10, 30),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.9,
            color,
            2,
        )
        cv2.imwrite(os.path.join(DEBUG_DIR, f"q_{q:02d}.jpg"), img)

    with open(OUT_JSON, "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2, ensure_ascii=False)

    return results   # ✅ QUAN TRỌNG
