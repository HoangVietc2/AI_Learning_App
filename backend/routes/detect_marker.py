# routes/detect_marker.py
from ultralytics import YOLO
import cv2
import os

MARKER_CLASS_ID = 4
CONF_THRESHOLD = 0.4
MAX_MARKERS = 4

DEBUG_FOLDER = os.path.join(os.path.dirname(os.path.dirname(__file__)), "assets", "images", "debug", "markers")
os.makedirs(DEBUG_FOLDER, exist_ok=True)

def detect_markers(image_path, model_path, debug=True):
    model = YOLO(model_path)
    results = model(image_path, conf=CONF_THRESHOLD)

    image = cv2.imread(image_path)
    if image is None:
        raise RuntimeError("Không đọc được ảnh")

    marker_boxes = []

    for r in results:
        for box in r.boxes:
            cls = int(box.cls[0])
            conf = float(box.conf[0])

            if cls != MARKER_CLASS_ID:
                continue

            x1, y1, x2, y2 = map(int, box.xyxy[0])
            cx, cy = (x1 + x2) // 2, (y1 + y2) // 2
            area = (x2 - x1) * (y2 - y1)

            marker_boxes.append({
                "center": (cx, cy),
                "area": area,
                "bbox": (x1, y1, x2, y2),
                "conf": conf
            })

            if debug:
                cv2.rectangle(image, (x1, y1), (x2, y2), (0, 255, 0), 3)
                cv2.circle(image, (cx, cy), 10, (0, 0, 255), -1)
                cv2.putText(image, f"{conf:.2f}", (x1, y1-10), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 0), 2)

    # Lấy 4 marker lớn nhất
    marker_boxes = sorted(marker_boxes, key=lambda x: x["area"], reverse=True)[:MAX_MARKERS]

    if len(marker_boxes) != 4:
        raise ValueError(f"Chỉ detect được {len(marker_boxes)} marker (cần đúng 4)")

    markers = [m["center"] for m in marker_boxes]

    # LƯU ẢNH DEBUG
    base_name = os.path.basename(image_path).split('.')[0]
    debug_path = os.path.join(DEBUG_FOLDER, f"{base_name}_markers_detected.jpg")
    cv2.imwrite(debug_path, image)
    print(f"Đã lưu ảnh detect marker: {debug_path}")

    return markers, image