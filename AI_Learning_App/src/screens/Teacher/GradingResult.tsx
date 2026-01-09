// src/screens/Teacher/GradingResultScreen.tsx
import React from "react";
import { View, Text, Image, ScrollView, StyleSheet } from "react-native";

const GradingResultScreen = ({ route }) => {
  const { score, total, percentage, answers, resultImage } = route.params;

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Kết quả chấm điểm</Text>
      <Text style={styles.score}>
        Điểm: {score}/{total} ({percentage}%)
      </Text>

      <Image source={{ uri: resultImage }} style={styles.resultImage} resizeMode="contain" />

      {/* Danh sách chi tiết (tùy chọn) */}
      {/* <View>
        {Object.entries(answers).map(([q, data]) => (
          <Text key={q} style={{ color: data.correct ? "green" : "red" }}>
            {q}: {data.student_answer} {data.correct ? "✓" : "✗"} (Đáp án: {data.correct_answer})
          </Text>
        ))}
      </View> */}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: "#fff" },
  title: { fontSize: 24, fontWeight: "bold", textAlign: "center", marginVertical: 20 },
  score: { fontSize: 28, fontWeight: "bold", textAlign: "center", color: "#4f46e5", marginBottom: 20 },
  resultImage: { width: "100%", height: 800, backgroundColor: "#000" },
});

export default GradingResultScreen;