# routes/crop_and_answer.py
import cv2
import os

BASE_DIR = os.path.dirname(os.path.dirname(__file__))
OUT_DIR = os.path.join(BASE_DIR, "assets", "images", "questions")
DEBUG_CROP_DIR = os.path.join(BASE_DIR, "assets", "images", "debug", "crop")
os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(DEBUG_CROP_DIR, exist_ok=True)

ANSWER_TOP_RATIO = 0.45
ANSWER_BOTTOM_RATIO = 0.99

# TỈ LỆ CỘT – BẠN SẼ ĐIỀU CHỈNH SAU KHI XEM ẢNH DEBUG
COLUMN_X_RATIOS = [
    (0.03, 0.24),   # Cột 1 – điều chỉnh left/right
    (0.28, 0.48),   # Cột 2
    (0.52, 0.73),   # Cột 3
    (0.77, 0.96),   # Cột 4
]

QUESTIONS_PER_COLUMN = 15

def crop_questions(warped_path):
    img = cv2.imread(warped_path)
    if img is None:
        raise ValueError("Không đọc được ảnh warped")

    H, W, _ = img.shape

    # Vùng chứa đáp án (loại bỏ header và footer)
    area_y1 = int(H * ANSWER_TOP_RATIO)
    area_y2 = int(H * ANSWER_BOTTOM_RATIO)
    answer_area = img[area_y1:area_y2, :].copy()

    # VẼ ĐƯỜNG VIỀN 4 CỘT LÊN ẢNH DEBUG ĐỂ ĐIỀU CHỈNH TỈ LỆ
    debug_img = img.copy()

    column_colors = [(255, 0, 0), (0, 255, 0), (0, 0, 255), (255, 255, 0)]  # Xanh dương, xanh lá, đỏ, vàng

    for idx, (xr1, xr2) in enumerate(COLUMN_X_RATIOS):
        x1 = int(W * xr1)
        x2 = int(W * xr2)

        # Vẽ viền cột lên toàn bộ ảnh
        cv2.rectangle(debug_img, (x1, area_y1), (x2, area_y2), column_colors[idx], 8)

        # Ghi số cột
        cv2.putText(debug_img, f"Col {idx+1}", (x1 + 20, area_y1 + 60),
                    cv2.FONT_HERSHEY_SIMPLEX, 2, column_colors[idx], 5)

    # Lưu ảnh debug có viền cột
    base_name = os.path.basename(warped_path).split('.')[0]
    column_debug_path = os.path.join(DEBUG_CROP_DIR, f"{base_name}_COLUMNS_DEBUG.jpg")
    cv2.imwrite(column_debug_path, debug_img)
    print(f"Đã lưu ảnh debug viền cột: {column_debug_path}")

    # TIẾP TỤC CROP NHƯ CŨ
    q = 1
    for col_idx, (xr1, xr2) in enumerate(COLUMN_X_RATIOS):
        col = answer_area[:, int(W * xr1):int(W * xr2)]
        ch, cw, _ = col.shape
        rh = ch / QUESTIONS_PER_COLUMN

        for i in range(QUESTIONS_PER_COLUMN):
            y1 = int(i * rh)
            y2 = int((i + 1) * rh)
            crop = col[y1:y2, :]

            # Crop debug
            crop_debug_path = os.path.join(DEBUG_CROP_DIR, f"{base_name}_q{q:02d}.jpg")
            cv2.imwrite(crop_debug_path, crop)

            # Crop chính dùng cho detect
            final_path = os.path.join(OUT_DIR, f"q_{q:02d}.jpg")
            cv2.imwrite(final_path, crop)

            q += 1

    print(f"Đã crop 60 câu hỏi")
    print(f"   → Ảnh crop: {OUT_DIR}")
    print(f"   → Ảnh debug (có viền cột): {column_debug_path}")

def main(warped_path):
    crop_questions(warped_path)