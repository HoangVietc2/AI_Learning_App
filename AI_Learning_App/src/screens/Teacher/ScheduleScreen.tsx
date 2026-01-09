// src/screens/Teacher/ScheduleScreen.tsx

import React, { useEffect, useState, useCallback } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  FlatList,
  Modal,
  TextInput,
  Alert,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { useRoute, useNavigation } from "@react-navigation/native";
import { useFocusEffect } from "@react-navigation/native";
import api from "../../api/client";

type ScheduleItem = {
  id: number;
  day_of_week: number;
  period: number;
  subject_name: string;
  start_time: string;
  end_time: string;
  time: string;
};

// Mapping đúng: backend 2 = Thứ Hai
const DAYS_VN: { [key: number]: string } = {
  2: "Thứ Hai",
  3: "Thứ Ba",
  4: "Thứ Tư",
  5: "Thứ Năm",
  6: "Thứ Sáu",
  7: "Thứ Bảy",
  8: "Chủ Nhật",
};

const ScheduleScreen: React.FC = () => {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { classId, className } = route.params || {};

  const [schedules, setSchedules] = useState<ScheduleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form
  const [dayOfWeek, setDayOfWeek] = useState("2");
  const [period, setPeriod] = useState("");
  const [subjectName, setSubjectName] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");

  const fetchSchedules = useCallback(async () => {
    if (!classId) return;
    try {
      setLoading(true);
      const res = await api.get(`/schedules/class/${classId}`);
      setSchedules(res.data || []);
    } catch (err) {
      Alert.alert("Lỗi", "Không tải được thời khóa biểu");
      setSchedules([]);
    } finally {
      setLoading(false);
    }
  }, [classId]);

  useFocusEffect(
    useCallback(() => {
      fetchSchedules();
    }, [fetchSchedules])
  );

  const handleSave = async () => {
    if (!period || !subjectName.trim() || !startTime.trim() || !endTime.trim()) {
      Alert.alert("Lỗi", "Vui lòng nhập đầy đủ thông tin");
      return;
    }

    const periodNum = parseInt(period, 10);
    if (isNaN(periodNum) || periodNum < 1 || periodNum > 15) {
      Alert.alert("Lỗi", "Tiết học phải từ 1 đến 15");
      return;
    }

    // Kiểm tra trùng
    const exists = schedules.some(
      (s) => s.day_of_week === parseInt(dayOfWeek) && s.period === periodNum
    );
    if (exists) {
      Alert.alert("Lỗi", "Tiết này đã tồn tại trong ngày");
      return;
    }

    setSaving(true);
    try {
      const res = await api.post("/schedules", {
        class_id: classId,
        day_of_week: parseInt(dayOfWeek),
        period: periodNum,
        subject_name: subjectName.trim(),
        start_time: startTime.trim(),
        end_time: endTime.trim(),
      });

      setSchedules((prev) => [...prev, res.data]);
      Alert.alert("Thành công", "Đã thêm tiết học mới!");
      setModalVisible(false);
      setPeriod("");
      setSubjectName("");
      setStartTime("");
      setEndTime("");
    } catch (err: any) {
      Alert.alert("Lỗi", err.response?.data?.message || "Không thể lưu");
    } finally {
      setSaving(false);
    }
  };

  // Nhóm theo ngày
  const groupedData = () => {
    const groups: Record<number, ScheduleItem[]> = {};
    schedules.forEach((s) => {
      const day = s.day_of_week;
      if (!groups[day]) groups[day] = [];
      groups[day].push(s);
    });
    return Object.entries(groups)
      .map(([dayStr, items]) => ({
        day: parseInt(dayStr),
        items: items.sort((a, b) => a.period - b.period),
      }))
      .sort((a, b) => a.day - b.day);
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-100">
      {/* Header */}
      <View className="bg-indigo-600 pt-12 pb-5 px-6 shadow-md">
        <View className="flex-row items-center justify-between">
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text className="text-3xl text-white font-light">‹</Text>
          </TouchableOpacity>
          <Text className="text-lg font-bold text-white flex-1 text-center mr-8">
            Thời khóa biểu - {className || "Lớp"}
          </Text>
          <TouchableOpacity
            onPress={() => setModalVisible(true)}
            className="bg-white/20 rounded-full w-10 h-10 items-center justify-center"
          >
            <Text className="text-3xl text-white">＋</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Danh sách */}
      {loading ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color="#6366f1" />
        </View>
      ) : groupedData().length === 0 ? (
        <View className="flex-1 justify-center items-center px-8">
          <Text className="text-xl font-semibold text-slate-600 text-center">
            Chưa có thời khóa biểu
          </Text>
          <Text className="text-slate-500 text-center mt-3">
            Nhấn nút + để thêm tiết học đầu tiên
          </Text>
        </View>
      ) : (
        <FlatList
          data={groupedData()}
          keyExtractor={(item) => item.day.toString()}
          renderItem={({ item }) => (
            <View className="mx-4 mt-6">
              <Text className="text-xl font-bold text-indigo-600 mb-3">
                {DAYS_VN[item.day] || "Không xác định"}
              </Text>
              {item.items.map((sched) => (
                <View key={sched.id} className="bg-white rounded-xl p-4 mb-3 shadow-sm">
                  <Text className="font-bold text-lg text-slate-900">
                    Tiết {sched.period} - {sched.subject_name}
                  </Text>
                  <Text className="text-sm text-slate-600 mt-1">{sched.time}</Text>
                </View>
              ))}
            </View>
          )}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 40 }}
        />
      )}

      {/* Modal thêm tiết */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white rounded-t-3xl p-6 max-h-[90%]">
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text className="text-2xl font-bold text-center mb-6 text-slate-900">
                Thêm tiết học mới
              </Text>

              <Text className="font-semibold mb-3 text-slate-700">Ngày trong tuần</Text>
              <View className="flex-row flex-wrap justify-center mb-5">
                {["Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy", "Chủ Nhật"].map((day, idx) => {
                  const dayValue = (idx + 2).toString();
                  return (
                    <TouchableOpacity
                      key={dayValue}
                      onPress={() => setDayOfWeek(dayValue)}
                      className={`px-5 py-3 rounded-full mx-1 mb-2 ${
                        dayOfWeek === dayValue ? "bg-indigo-600" : "bg-slate-200"
                      }`}
                    >
                      <Text
                        className={`font-medium ${
                          dayOfWeek === dayValue ? "text-white" : "text-slate-700"
                        }`}
                      >
                        {day}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text className="font-semibold mb-2 text-slate-700">Tiết học</Text>
              <TextInput
                className="bg-slate-100 rounded-xl px-4 py-3 mb-4"
                placeholder="Ví dụ: 1"
                keyboardType="number-pad"
                value={period}
                onChangeText={setPeriod}
              />

              <Text className="font-semibold mb-2 text-slate-700">Tên môn học</Text>
              <TextInput
                className="bg-slate-100 rounded-xl px-4 py-3 mb-4"
                placeholder="Ví dụ: Toán học"
                value={subjectName}
                onChangeText={setSubjectName}
              />

              <Text className="font-semibold mb-2 text-slate-700">Giờ bắt đầu</Text>
              <TextInput
                className="bg-slate-100 rounded-xl px-4 py-3 mb-4"
                placeholder="07:30"
                value={startTime}
                onChangeText={setStartTime}
              />

              <Text className="font-semibold mb-2 text-slate-700">Giờ kết thúc</Text>
              <TextInput
                className="bg-slate-100 rounded-xl px-4 py-3 mb-6"
                placeholder="08:15"
                value={endTime}
                onChangeText={setEndTime}
              />

              <View className="flex-row gap-4">
                <TouchableOpacity
                  className="flex-1 bg-slate-200 rounded-xl py-4 items-center"
                  onPress={() => setModalVisible(false)}
                  disabled={saving}
                >
                  <Text className="font-semibold text-slate-700">Hủy</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  className={`flex-1 rounded-xl py-4 items-center ${
                    saving ? "bg-indigo-400" : "bg-indigo-600"
                  }`}
                  onPress={handleSave}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text className="font-semibold text-white">Lưu</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

export default ScheduleScreen;