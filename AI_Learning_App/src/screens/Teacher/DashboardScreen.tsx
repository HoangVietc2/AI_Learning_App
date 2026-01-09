// src/screens/Teacher/TeacherDashboardScreen.tsx

import React, { useEffect, useState, useCallback } from "react";
import {
  SafeAreaView,
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import api from "../../api/client";

type ClassItem = {
  id: number;
  name: string;
  join_code: string;
  created_at: string | null;
  num_students: number;
};

const TeacherDashboardScreen: React.FC = () => {
  const navigation = useNavigation<any>();

  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [teacherName, setTeacherName] = useState("Giáo viên");

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);

      // Lấy danh sách lớp + tên giáo viên từ /classes/my
      const response = await api.get("/classes/my");
      const data = response.data;

      setTeacherName(data.fullname || "Giáo viên");
      setClasses(data.classes || []);
    } catch (err: any) {
      console.log("Lỗi lấy dữ liệu giáo viên:", err);
      Alert.alert("Lỗi", "Không thể tải danh sách lớp");
      setClasses([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const formatDate = (iso: string | null) => {
    if (!iso) return "Chưa xác định";
    const d = new Date(iso);
    return d.toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const renderClassItem = ({ item }: { item: ClassItem }) => (
    <TouchableOpacity
      onPress={() =>
        navigation.navigate("GradeList", {
          classId: item.id,
          className: item.name,
        })
      }
      className="bg-white rounded-2xl p-5 mb-4 shadow-md active:opacity-90"
    >
      <View className="flex-row justify-between items-start">
        <View className="flex-1 pr-4">
          <Text className="text-xl font-bold text-slate-900">{item.name}</Text>
          <Text className="text-sm text-slate-600 mt-1">
            Tạo ngày: {formatDate(item.created_at)}
          </Text>
          <Text className="text-sm text-slate-700 mt-2">
            Sĩ số: <Text className="font-bold">{item.num_students}</Text> học sinh
          </Text>
        </View>

        <View className="items-center bg-indigo-100 px-4 py-3 rounded-xl">
          <Text className="text-2xl font-bold text-indigo-600">
            {item.join_code}
          </Text>
          <Text className="text-xs text-indigo-700 mt-1">Mã tham gia</Text>
        </View>
      </View>

      {/* Nút xem thời khóa biểu */}
      <TouchableOpacity
        onPress={() =>
          navigation.navigate("Schedule", {
            classId: item.id,
            className: item.name,
          })
        }
        className="mt-4 bg-green-100 rounded-xl px-5 py-3 self-start"
      >
        <Text className="text-green-700 font-semibold text-center">
          📅 Xem thời khóa biểu
        </Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-slate-50 justify-center items-center">
        <ActivityIndicator size="large" color="#4f46e5" />
        <Text className="mt-4 text-slate-600">Đang tải lớp học...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      {/* Header chào giáo viên */}
      <View className="bg-indigo-600 pt-12 pb-8 px-6">
        <Text className="text-2xl font-bold text-white text-center">
          Chào mừng, {teacherName}!
        </Text>
        <Text className="text-base text-indigo-100 text-center mt-2">
          Quản lý lớp học và bài kiểm tra
        </Text>
      </View>

      {/* Danh sách lớp */}
      <View className="flex-1 px-4 pt-6">
        <View className="flex-row justify-between items-center mb-4">
          <Text className="text-xl font-bold text-slate-900">
            Lớp học của bạn ({classes.length})
          </Text>
          {/* <TouchableOpacity
            onPress={() => navigation.navigate("ManageClass")} // hoặc màn hình tạo lớp riêng
            className="bg-indigo-600 rounded-full w-10 h-10 items-center justify-center"
          >
            <Text className="text-2xl text-white">＋</Text>
          </TouchableOpacity> */}
        </View>

        {classes.length === 0 ? (
          <View className="flex-1 justify-center items-center px-8">
            <Text className="text-xl font-semibold text-slate-600 text-center">
              Chưa có lớp học nào
            </Text>
            <Text className="text-slate-500 text-center mt-3">
              Nhấn nút + để tạo lớp đầu tiên
            </Text>
          </View>
        ) : (
          <FlatList
            data={classes}
            keyExtractor={(item) => item.id.toString()}
            renderItem={renderClassItem}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 40 }}
          />
        )}
      </View>
    </SafeAreaView>
  );
};

export default TeacherDashboardScreen;