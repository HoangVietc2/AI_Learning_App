import json
import matplotlib.pyplot as plt

# ================= LOAD DATA =================
with open("assets/results/answers_60q.json", encoding="utf-8") as f:
    data = json.load(f)

questions = list(range(1, len(data) + 1))
confidences = [v.get("confidence", 0) for v in data.values()]

# ================= BIỂU ĐỒ 1: CONFIDENCE THEO CÂU =================
plt.figure(figsize=(14, 4))

plt.plot(
    questions,
    confidences,
    marker="o",
    linewidth=1.5,
    label="YOLO confidence"
)

# Highlight các câu yếu
weak_x = [i+1 for i, c in enumerate(confidences) if c < 0.6]
weak_y = [c for c in confidences if c < 0.6]
plt.scatter(weak_x, weak_y, color="red", label="Below threshold (<0.6)")

plt.axhline(
    y=0.6,
    color="black",
    linestyle="--",
    linewidth=2,
    label="YOLO confidence threshold = 0.6"
)

plt.xlabel("Question index")
plt.ylabel("Confidence")
plt.title("YOLO confidence per question (real captured answer sheets)")
plt.legend()
plt.grid(alpha=0.3)
plt.tight_layout()
plt.show()

# ================= BIỂU ĐỒ 2: PHÂN BỐ CONFIDENCE =================
strong = sum(1 for c in confidences if c >= 0.6)
medium = sum(1 for c in confidences if 0.3 <= c < 0.6)
weak = sum(1 for c in confidences if c < 0.3)

labels = ["Strong (≥ 0.6)", "Medium (0.3–0.6)", "Weak (< 0.3)"]
values = [strong, medium, weak]

plt.figure(figsize=(6, 4))
bars = plt.bar(labels, values)

# Ghi số lên cột
for bar in bars:
    yval = bar.get_height()
    plt.text(
        bar.get_x() + bar.get_width()/2,
        yval + 0.5,
        int(yval),
        ha="center",
        va="bottom",
        fontsize=11
    )

plt.ylabel("Number of questions")
plt.title("YOLO confidence distribution")
plt.grid(axis="y", alpha=0.3)
plt.tight_layout()
plt.show()
