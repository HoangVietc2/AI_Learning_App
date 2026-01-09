import React, { useState, useCallback } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  FlatList,
  Pressable,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useNavigation, useRoute, useFocusEffect } from "@react-navigation/native";
import api from "../../api/client";

type ExamCodeItem = {
  id: number;
  code: string;
  created_at: string | null;
};

const ExamCodeListScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();

  // Lấy params an toàn
  const {
    assignmentId,
    examTitle = "Bài kiểm tra",
    question_count = 0,
  } = route.params ?? {};

  const [codes, setCodes] = useState<ExamCodeItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Fetch danh sách mã đề
  const fetchCodes = useCallback(async () => {
    if (!assignmentId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const res = await api.get(`/examcodes/assignment/${assignmentId}`);
      setCodes(res.data ?? []);
    } catch (error) {
      Alert.alert("Lỗi", "Không tải được danh sách mã đề");
    } finally {
      setLoading(false);
    }
  }, [assignmentId]);

  // Load lại mỗi khi focus màn hình
  useFocusEffect(
    useCallback(() => {
      fetchCodes();
    }, [fetchCodes])
  );

  // Render từng mã đề
  const renderItem = ({ item }: { item: ExamCodeItem }) => (
    <Pressable
      className="bg-white rounded-2xl px-4 py-4 mb-3 flex-row items-center justify-between"
      onPress={() =>
        navigation.navigate("ExamAnswer", {
          examCodeId: item.id,
          assignmentId,
          examTitle,
          question_count,
        })
      }
    >
      <View>
        <Text className="text-lg font-semibold text-slate-900">
          Mã đề {item.code}
        </Text>
        <Text className="text-sm text-slate-500 mt-1">
          Tạo lúc:{" "}
          {item.created_at
            ? new Date(item.created_at).toLocaleString("vi-VN")
            : "—"}
        </Text>
      </View>
      <Text className="text-xl text-emerald-500">{">"}</Text>
    </Pressable>
  );

  return (
    <SafeAreaView className="flex-1 bg-slate-100">
      {/* Header */}
      <View className="bg-indigo-600 pt-12 pb-5 px-6 shadow-md">
        <View className="flex-row items-center justify-between">
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text className="text-3xl text-white font-light">‹</Text>
          </TouchableOpacity>

          <Text className="text-lg font-bold text-white flex-1 text-center mr-8">
            Mã đề – {examTitle}
          </Text>

          <TouchableOpacity
            onPress={() =>
              navigation.navigate("ExamAnswer", {
                assignmentId,
                examTitle,
                question_count,
                examCodeId: null, // tạo mới
              })
            }
          >
            <Text className="text-3xl text-white">＋</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Content */}
      <View className="flex-1 px-6 pt-6">
        {loading ? (
          <ActivityIndicator size="large" color="#6366f1" />
        ) : codes.length === 0 ? (
          <View className="flex-1 justify-center items-center">
            <Text className="text-xl text-slate-600 text-center">
              Chưa có mã đề nào
            </Text>
            <Text className="text-slate-500 text-center mt-2">
              Nhấn + để tạo mã đề mới
            </Text>
          </View>
        ) : (
          <FlatList
            data={codes}
            keyExtractor={(item) => item.id.toString()}
            renderItem={renderItem}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
    </SafeAreaView>
  );
};

export default ExamCodeListScreen;
