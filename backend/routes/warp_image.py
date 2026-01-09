# routes/warp_image.py
import cv2
import numpy as np
import os

DEBUG_FOLDER = os.path.join(os.path.dirname(os.path.dirname(__file__)), "assets", "images", "debug", "warp")
os.makedirs(DEBUG_FOLDER, exist_ok=True)

def order_points(pts):
    pts = np.array(pts, dtype="float32")
    s = pts.sum(axis=1)
    diff = np.diff(pts, axis=1)

    rect = np.zeros((4, 2), dtype="float32")
    rect[0] = pts[np.argmin(s)]      # top-left
    rect[1] = pts[np.argmin(diff)]   # top-right
    rect[2] = pts[np.argmax(s)]      # bottom-right
    rect[3] = pts[np.argmax(diff)]   # bottom-left
    return rect

def warp_image(image, markers, original_filename="unknown"):
    rect = order_points(markers)

    # Vẽ debug lên ảnh gốc
    debug_img = image.copy()
    for i, pt in enumerate(rect):
        cv2.circle(debug_img, tuple(map(int, pt)), 15, (0, 255, 255), -1)
        cv2.putText(debug_img, str(i), tuple(map(int, pt)), cv2.FONT_HERSHEY_SIMPLEX, 1, (255, 0, 0), 3)
    cv2.polylines(debug_img, [np.int32(rect)], True, (0, 255, 0), 5)

    # Tính kích thước
    def dist(a, b):
        return np.linalg.norm(a - b)
    w = int(max(dist(rect[0], rect[1]), dist(rect[3], rect[2])))
    h = int(max(dist(rect[0], rect[3]), dist(rect[1], rect[2])))

    dst = np.array([[0, 0], [w-1, 0], [w-1, h-1], [0, h-1]], dtype="float32")
    M = cv2.getPerspectiveTransform(rect, dst)
    warped = cv2.warpPerspective(image, M, (w, h))

    # LƯU ẢNH DEBUG
    base_name = os.path.basename(original_filename).split('.')[0]
    cv2.imwrite(os.path.join(DEBUG_FOLDER, f"{base_name}_01_order_points.jpg"), debug_img)
    cv2.imwrite(os.path.join(DEBUG_FOLDER, f"{base_name}_02_warped.jpg"), warped)

    print(f"Đã lưu ảnh warp debug:")
    print(f"   - Thứ tự điểm: {base_name}_01_order_points.jpg")
    print(f"   - Ảnh warp: {base_name}_02_warped.jpg")

    return warped