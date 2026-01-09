// src/screens/Student/CourseScreen.tsx

import React, { useEffect, useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  FlatList,
  ActivityIndicator,
  StyleSheet,
  Alert,
} from "react-native";
import api from "../../api/client";

const CourseScreen = () => {
  const [subjects, setSubjects] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [className, setClassName] = useState("Lớp của bạn");

  useEffect(() => {
    const fetchSubjects = async () => {
      try {
        setLoading(true);

        // Lấy thông tin user + class_id từ /auth/me
        const meRes = await api.get("/auth/me");
        const userData = meRes.data;

        const classId = userData.class_id;
        setClassName(userData.class_name || "Lớp của bạn");

        if (!classId) {
          Alert.alert("Thông báo", "Bạn chưa tham gia lớp nào");
          setSubjects([]);
          return;
        }

        // Lấy danh sách môn học từ backend
        const subjRes = await api.get(`/schedules/${classId}/subjects`);
        const subjectList = subjRes.data.subjects || [];

        setSubjects(subjectList);
      } catch (err: any) {
        console.log("Lỗi lấy môn học:", err);
        Alert.alert("Lỗi", "Không thể tải danh sách môn học");
        setSubjects([]);
      } finally {
        setLoading(false);
      }
    };

    fetchSubjects();
  }, []);

  const renderItem = ({ item, index }: { item: string; index: number }) => (
    <View style={styles.subjectCard}>
      <View style={styles.subjectNumberContainer}>
        <Text style={styles.subjectNumber}>{index + 1}</Text>
      </View>
      <Text style={styles.subjectName}>{item}</Text>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator size="large" color="#4f46e5" />
        <Text style={styles.loadingText}>Đang tải danh sách môn học...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Môn học</Text>
        <Text style={styles.headerSubtitle}>{className}</Text>
      </View>

      {/* Danh sách môn */}
      {subjects.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyTitle}>Chưa có môn học</Text>
          <Text style={styles.emptyMessage}>
            Giáo viên chưa tạo thời khóa biểu hoặc chưa có môn học nào.
          </Text>
        </View>
      ) : (
        <FlatList
          data={subjects}
          keyExtractor={(item, index) => index.toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  header: {
    backgroundColor: "#4f46e5",
    paddingTop: 50,
    paddingBottom: 24,
    paddingHorizontal: 20,
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#fff",
  },
  headerSubtitle: {
    fontSize: 18,
    color: "#c7d2fe",
    marginTop: 8,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: "#64748b",
  },
  list: {
    padding: 20,
  },
  subjectCard: {
    backgroundColor: "#fff",
    flexDirection: "row",
    alignItems: "center",
    padding: 20,
    borderRadius: 20,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 6,
  },
  subjectNumberContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#eef2ff",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  subjectNumber: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#4f46e5",
  },
  subjectName: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1e293b",
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#64748b",
    marginBottom: 12,
  },
  emptyMessage: {
    fontSize: 16,
    color: "#94a3b8",
    textAlign: "center",
    lineHeight: 24,
  },
});

export default CourseScreen;