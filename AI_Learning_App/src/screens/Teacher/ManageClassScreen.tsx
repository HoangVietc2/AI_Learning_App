// src/screens/Teacher/ManageClassScreen.tsx

import React, { useEffect, useState, useCallback } from "react";
import {
  SafeAreaView,
  View,
  Text,
  FlatList,
  Modal,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useFocusEffect } from "@react-navigation/native";
import api from "../../api/client";

type ClassItem = {
  id: number;
  name: string;
  join_code: string;
  created_at: string | null;
  num_students: number;
};

const ManageClassScreen: React.FC = () => {
  const navigation = useNavigation<any>();

  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [teacherName, setTeacherName] = useState("Giáo viên");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [className, setClassName] = useState("");

  const generateCode = useCallback(() => {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setJoinCode(code);
  }, []);

  const openModal = () => {
    generateCode();
    setClassName("");
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
    setCreating(false);
  };

  const formatDate = (iso: string | null) => {
    if (!iso) return "Chưa xác định";
    const d = new Date(iso);
    return d.toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const fetchClasses = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get("/classes/my");
      const data = response.data;

      // Backend trả { classes: [...], fullname: "..." }
      setTeacherName(data.fullname || "Giáo viên");
      setClasses(data.classes || []);
    } catch (err: any) {
      console.log("Lỗi tải lớp học:", err);
      Alert.alert("Lỗi", "Không tải được danh sách lớp");
      setClasses([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Reload khi quay lại từ tạo lớp hoặc xóa
  useFocusEffect(
    useCallback(() => {
      fetchClasses();
    }, [fetchClasses])
  );

  const handleSaveClass = async () => {
    if (!className.trim()) {
      Alert.alert("Lỗi", "Vui lòng nhập tên lớp");
      return;
    }

    setCreating(true);
    try {
      const response = await api.post("/classes", {
        name: className.trim(),
        join_code: joinCode,
      });

      const newClass = response.data.class;
      if (newClass) {
        setClasses((prev) => [newClass, ...prev]);
      }

      Alert.alert(
        "Thành công",
        `Đã tạo lớp "${className.trim()}"\nMã tham gia: ${joinCode}`,
        [{ text: "OK", onPress: closeModal }]
      );
    } catch (err: any) {
      const msg = err.response?.data?.message || "Không thể tạo lớp";
      Alert.alert("Lỗi", msg);
    } finally {
      setCreating(false);
    }
  };

  const renderItem = ({ item }: { item: ClassItem }) => (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() =>
        navigation.navigate("GradeList", {
          classId: item.id,
          className: item.name,
        })
      }
      className="bg-white rounded-2xl p-5 mb-4 shadow-md"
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

          {/* Nút Thời khóa biểu */}
          <TouchableOpacity
            onPress={(e) => {
              e.stopPropagation(); // ngăn press toàn card
              navigation.navigate("Schedule", {
                classId: item.id,
                className: item.name,
              });
            }}
            className="mt-4 bg-green-100 rounded-xl px-5 py-3 self-start"
          >
            <Text className="text-green-700 font-semibold text-center">
              📅 Xem thời khóa biểu
            </Text>
          </TouchableOpacity>
        </View>

        <View className="bg-indigo-100 px-5 py-4 rounded-xl items-center">
          <Text className="text-2xl font-bold text-indigo-600">{item.join_code}</Text>
          <Text className="text-xs text-indigo-700 mt-1">Mã tham gia</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      {/* Header */}
      <View className="bg-indigo-600 pt-12 pb-6 px-6">
        <Text className="text-2xl font-bold text-white text-center">
          Chào mừng, {teacherName}!
        </Text>
        <Text className="text-base text-indigo-100 text-center mt-1">
          Quản lý lớp học
        </Text>
      </View>

      {/* Danh sách lớp */}
      <View className="flex-1 px-4 pt-4">
        <View className="flex-row justify-between items-center mb-4">
          <Text className="text-xl font-bold text-slate-900">
            Lớp học ({classes.length})
          </Text>
          <TouchableOpacity
            onPress={openModal}
            className="bg-indigo-600 rounded-full w-12 h-12 items-center justify-center shadow-lg"
          >
            <Text className="text-3xl text-white">＋</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <View className="flex-1 justify-center items-center">
            <ActivityIndicator size="large" color="#6366f1" />
            <Text className="mt-4 text-slate-600">Đang tải lớp học...</Text>
          </View>
        ) : classes.length === 0 ? (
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
            renderItem={renderItem}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 40 }}
          />
        )}
      </View>

      {/* Modal tạo lớp */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white rounded-t-3xl p-6">
            <View className="w-20 h-1 bg-slate-300 rounded-full self-center mb-6" />

            <Text className="text-2xl font-bold text-center mb-6 text-slate-900">
              Tạo lớp học mới
            </Text>

            <Text className="text-sm font-semibold text-slate-700 mb-2">
              Mã tham gia
            </Text>
            <View className="flex-row items-center bg-slate-100 rounded-xl px-5 py-4 mb-6 justify-between">
              <Text className="text-2xl font-bold text-indigo-600 tracking-wider">
                {joinCode}
              </Text>
              <TouchableOpacity onPress={generateCode}>
                <Text className="text-sm font-semibold text-indigo-600">Tạo lại</Text>
              </TouchableOpacity>
            </View>

            <Text className="text-sm font-semibold text-slate-700 mb-2">
              Tên lớp học
            </Text>
            <TextInput
              className="bg-slate-100 rounded-xl px-5 py-4 mb-8 text-base"
              placeholder="Ví dụ: Lớp 10A1 - 2025-2026"
              value={className}
              onChangeText={setClassName}
            />

            <View className="flex-row gap-4">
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
                onPress={handleSaveClass}
                disabled={creating}
              >
                {creating ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text className="font-semibold text-white">Tạo lớp</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

export default ManageClassScreen;