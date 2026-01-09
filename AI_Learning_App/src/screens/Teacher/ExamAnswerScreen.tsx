// src/screens/Teacher/ExamAnswerScreen.tsx

import React, { useEffect, useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Pressable,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import api from "../../api/client";

type AnswerOption = "A" | "B" | "C" | "D";


const ExamAnswerScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();

  const params = route.params || {};
  const assignmentId = params.assignmentId;
  const examTitle = params.examTitle || "Đáp án bài kiểm tra";
  const examCodeId = params.examCodeId;
  const question_count = params.question_count
  console.log(question_count);

  if (!assignmentId) {
    return (
      <SafeAreaView className="flex-1 justify-center items-center bg-slate-100">
        <Text className="text-red-600 text-lg text-center px-8">
          Lỗi: Không tìm thấy bài kiểm tra. Vui lòng quay lại.
        </Text>
      </SafeAreaView>
    );
  }

  const [code, setCode] = useState("");
  const [answers, setAnswers] = useState<(AnswerOption | null)[]>(
    Array(question_count).fill(null)
  );
  const [loading, setLoading] = useState(!!examCodeId);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (examCodeId) {
      const load = async () => {
        try {
          setLoading(true);
          const res = await api.get(`/examcodes/${examCodeId}`);
          console.log(res.data);
          setCode(res.data.code || "");
          const loaded = Array(question_count).fill(null);
          (res.data.answers || []).forEach((ans: string, i: number) => {
            if (i < question_count && ["A", "B", "C", "D"].includes(ans)) {
              loaded[i] = ans as AnswerOption;
            }
          });
          setAnswers(loaded);
        } catch (err: any) {
          Alert.alert("Lỗi", "Không tải được đáp án cũ");
        } finally {
          setLoading(false);
        }
      };
      load();
    } else {
      setCode("");
      setAnswers(Array(question_count).fill(null));
    }
  }, [examCodeId]);

  const toggleAnswer = (index: number, opt: AnswerOption) => {
    setAnswers((prev) => {
      const newArr = [...prev];
      newArr[index] = newArr[index] === opt ? null : opt;
      return newArr;
    });
  };

  const handleSave = async () => {
    if (!code.trim() || code.length !== 3 || !/^\d{3}$/.test(code.trim())) {
      Alert.alert("Lỗi", "Mã đề phải là 3 chữ số (ví dụ: 101)");
      return;
    }

    if (answers.includes(null)) {
      Alert.alert("Lỗi", "Vui lòng chọn đáp án cho tất cả các câu hỏi");
      return;
    }

    setSaving(true);

    try {
      console.log("🚀 Đang lưu:", { assignmentId, code: code.trim(), answers });

      // SỬA: headers là tham số thứ 3 của api.post, KHÔNG nằm trong body
      await api.post(
        "/examcodes",
        {
          assignment_id: assignmentId,
          code: code.trim(),
          answers: answers.filter((a): a is AnswerOption => a !== null),
        }
        // Không cần headers ở đây nếu bạn đã có interceptor trong client.ts
      );

      Alert.alert("Thành công", `Đáp án mã đề ${code.trim()} đã được lưu!`, [
        { text: "OK", onPress: () => navigation.goBack() },
      ]);
    } catch (err: any) {
      console.log("Lỗi lưu:", err.response?.data || err.message);
      const msg = err.response?.data?.message || "Không thể lưu đáp án";
      Alert.alert("Lưu thất bại", msg);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView className="flex-1 justify-center items-center bg-slate-100">
        <ActivityIndicator size="large" color="#6366f1" />
        <Text className="mt-4 text-slate-600">Đang tải đáp án...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-slate-100">
      <View className="bg-indigo-600 pt-12 pb-5 px-6 shadow-md">
        <View className="flex-row items-center justify-between">
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text className="text-3xl text-white font-light">‹</Text>
          </TouchableOpacity>
          <Text className="text-lg font-bold text-white text-center flex-1">
            {examCodeId ? "Sửa đáp án" : "Tạo mã đề mới"} - {examTitle}
          </Text>
          <TouchableOpacity onPress={handleSave} disabled={saving}>
            <Text className="text-white font-semibold">
              {saving ? "Đang lưu..." : "Lưu"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 80 }}>
        <View className="px-6 pt-6">
          <Text className="text-sm font-semibold text-slate-600 mb-2">MÃ ĐỀ</Text>
          <View className="bg-white rounded-xl px-5 py-4 shadow-sm flex-row items-center">
            <TextInput
              className="flex-1 text-2xl font-bold text-indigo-600"
              placeholder="101"
              maxLength={3}
              keyboardType="number-pad"
              value={code}
              onChangeText={setCode}
            />
            <TouchableOpacity onPress={() => navigation.navigate("ExamCamera",{
               examCodeId,
            })
             }>
              <Text className="text-3xl ml-4">📷</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View className="px-6 pt-6">
          <Text className="text-sm font-semibold text-slate-600 mb-4">
            CHỌN ĐÁP ÁN ĐÚNG ({question_count} câu)
          </Text>

          {Array.from({ length: question_count }).map((_, i) => {
            const q = i + 1;
            const selected = answers[i];
            return (
              <View key={i} className="bg-white rounded-xl p-5 mb-4 shadow-sm">
                <Text className="font-bold text-lg mb-3 text-slate-900">Câu {q}</Text>
                <View className="flex-row justify-around">
                  {(["A", "B", "C", "D"] as AnswerOption[]).map((opt) => (
                    <Pressable
                      key={opt}
                      onPress={() => toggleAnswer(i, opt)}
                      className={`w-16 h-16 rounded-full border-2 items-center justify-center ${
                        selected === opt
                          ? "bg-indigo-600 border-indigo-600"
                          : "border-slate-300 bg-white"
                      }`}
                    >
                      <Text
                        className={`text-2xl font-bold ${
                          selected === opt ? "text-white" : "text-slate-800"
                        }`}
                      >
                        {opt}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default ExamAnswerScreen;