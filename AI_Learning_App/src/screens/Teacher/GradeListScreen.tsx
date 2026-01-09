// src/screens/Teacher/GradeListScreen.tsx

import React, { useEffect, useState, useCallback } from "react";
import {
  SafeAreaView,
  View,
  Text,
  FlatList,
  Modal,
  TextInput,
  TouchableOpacity,
  Pressable,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useRoute, useNavigation } from "@react-navigation/native";
import api from "../../api/client";

type AssignmentItem = {
  id: number;
  title: string;
  created_at: string;
  max_score: number;
  question_count: number;
  subject_name?: string; // ← THÊM MÔN HỌC
};

const GradeListScreen: React.FC = () => {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { classId, className } = route.params;

  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);

  const [isModalVisible, setIsModalVisible] = useState(false);
  const [exerciseTitle, setExerciseTitle] = useState("");
  const [exerciseScore, setExerciseScore] = useState("");
  const [questionCount, setQuestionCount] = useState("");
  const [subjectName, setSubjectName] = useState(""); // ← THÊM FIELD MÔN HỌC

  const openModal = () => {
    setExerciseTitle("");
    setExerciseScore("");
    setQuestionCount("");
    setSubjectName("");
    setIsModalVisible(true);
  };

  const closeModal = () => {
    setIsModalVisible(false);
    setCreating(false);
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // ---------------- FETCH ASSIGNMENTS ----------------
  const fetchAssignments = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get(`/assignments/class/${classId}`);
      console.log("Danh sách bài tập:", response.data);
      setAssignments(response.data);
    } catch (err: any) {
      console.log("Lỗi tải danh sách bài tập:", err);
      if (err.response?.status === 401) {
        Alert.alert("Hết phiên", "Vui lòng đăng nhập lại");
      }
    } finally {
      setLoading(false);
    }
  }, [classId]);

  useEffect(() => {
    fetchAssignments();
  }, [fetchAssignments]);

  // ---------------- CREATE ASSIGNMENT ----------------
  const handleSaveExercise = async () => {
    if (!exerciseTitle.trim() || !exerciseScore || !questionCount) {
      Alert.alert("Lỗi", "Vui lòng nhập đầy đủ thông tin bắt buộc");
      return;
    }

    const score = parseInt(exerciseScore, 10);
    const count = parseInt(questionCount, 10);
    if (isNaN(score) || isNaN(count) || score <= 0 || count <= 0) {
      Alert.alert("Lỗi", "Số điểm và số câu phải là số dương");
      return;
    }

    setCreating(true);
    try {
      const response = await api.post("/assignments", {
        class_id: classId,
        title: exerciseTitle.trim(),
        max_score: score,
        question_count: count,
        subject_name: subjectName.trim() || null, // ← GỬI MÔN HỌC (có thể để trống)
      });

      const newAssignment = response.data.assignment;
      if (newAssignment) {
        setAssignments((prev) => [newAssignment, ...prev]);
      }

      Alert.alert("Thành công", "Đã thêm bài kiểm tra mới!");
      closeModal();
    } catch (err: any) {
      const message = err.response?.data?.message || "Không thể tạo bài tập";
      Alert.alert("Lỗi", message);
    } finally {
      setCreating(false);
    }
  };

  // ---------------- RENDER ITEM ----------------
  const renderItem = ({ item }: { item: AssignmentItem }) => (
    <Pressable
      className="bg-white rounded-2xl p-5 mb-4 shadow-sm"
      onPress={() =>
        navigation.navigate("ExamDetail", {
          assignmentId: item.id,
          examTitle: item.title,
          question_count: item.question_count,
        })
      }
    >
      <View className="flex-row justify-between items-start">
        <View className="flex-1">
          <Text className="text-lg font-bold text-slate-900">
            {item.title}
          </Text>

          {/* HIỂN THỊ MÔN HỌC NẾU CÓ */}
          {item.subject_name && (
            <Text className="text-base text-indigo-600 font-semibold mt-1">
              Môn: {item.subject_name}
            </Text>
          )}

          <Text className="text-sm text-slate-500 mt-2">
            {formatDate(item.created_at)}
          </Text>
        </View>

        <View className="items-end">
          <Text className="text-base font-semibold text-slate-900">
            {item.question_count} câu
          </Text>
          <Text className="text-sm text-slate-600">
            Tối đa: {item.max_score} điểm
          </Text>
        </View>
      </View>
    </Pressable>
  );

  return (
    <SafeAreaView className="flex-1 bg-slate-100">
      {/* HEADER */}
      <View className="bg-indigo-600 pt-12 pb-4 px-4 flex-row items-center justify-between shadow-md">
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text className="text-3xl text-white font-light">‹</Text>
        </TouchableOpacity>
        <Text className="text-lg font-bold text-white flex-1 text-center mr-10">
          {className}
        </Text>
        <TouchableOpacity onPress={openModal}>
          <Text className="text-3xl text-white">＋</Text>
        </TouchableOpacity>
      </View>

      {/* CONTENT */}
      <View className="flex-1 px-4 pt-4">
        {loading ? (
          <View className="flex-1 justify-center items-center">
            <ActivityIndicator size="large" color="#6366f1" />
            <Text className="mt-4 text-slate-600">Đang tải...</Text>
          </View>
        ) : assignments.length === 0 ? (
          <View className="flex-1 justify-center items-center">
            <Text className="text-slate-500 text-lg">Chưa có bài kiểm tra nào</Text>
            <Text className="text-slate-400 mt-2">Nhấn + để tạo bài mới</Text>
          </View>
        ) : (
          <FlatList
            data={assignments}
            keyExtractor={(item) => item.id.toString()}
            renderItem={renderItem}
            contentContainerStyle={{ paddingBottom: 40 }}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>

      {/* MODAL THÊM BÀI KIỂM TRA */}
      <Modal visible={isModalVisible} animationType="slide" transparent>
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white rounded-t-3xl p-6">
            <Text className="text-xl font-bold text-center mb-6">
              Thêm bài kiểm tra mới
            </Text>

            <Text className="font-semibold mb-2 text-slate-700">Tên bài kiểm tra</Text>
            <TextInput
              className="bg-slate-100 rounded-xl px-4 py-3 mb-4"
              placeholder="VD: Kiểm tra 15 phút - Chương 1"
              value={exerciseTitle}
              onChangeText={setExerciseTitle}
            />

            {/* THÊM INPUT MÔN HỌC */}
            <Text className="font-semibold mb-2 text-slate-700">Môn học (tùy chọn)</Text>
            <TextInput
              className="bg-slate-100 rounded-xl px-4 py-3 mb-4"
              placeholder="VD: Toán, Lý, Hóa, Văn..."
              value={subjectName}
              onChangeText={setSubjectName}
            />

            <Text className="font-semibold mb-2 text-slate-700">Số điểm tối đa</Text>
            <TextInput
              className="bg-slate-100 rounded-xl px-4 py-3 mb-4"
              placeholder="VD: 10"
              keyboardType="numeric"
              value={exerciseScore}
              onChangeText={setExerciseScore}
            />

            <Text className="font-semibold mb-2 text-slate-700">Số câu hỏi</Text>
            <TextInput
              className="bg-slate-100 rounded-xl px-4 py-3 mb-6"
              placeholder="VD: 20"
              keyboardType="numeric"
              value={questionCount}
              onChangeText={setQuestionCount}
            />

            <View className="flex-row gap-3">
              <TouchableOpacity
                className="flex-1 bg-slate-200 rounded-xl py-4 items-center"
                onPress={closeModal}
                disabled={creating}
              >
                <Text className="font-semibold text-slate-700">Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                className={`flex-1 rounded-xl py-4 items-center ${
                  creating ? "bg-indigo-400" : "bg-indigo-600"
                }`}
                onPress={handleSaveExercise}
                disabled={creating}
              >
                {creating ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text className="font-semibold text-white">Lưu</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

export default GradeListScreen;