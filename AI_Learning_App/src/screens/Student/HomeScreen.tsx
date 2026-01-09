// src/screens/Student/StudentDashboardScreen.tsx

import React, { useEffect, useState, useCallback } from "react";
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import api from "../../api/client";

import DateCard from "../../components/DateCard";
import ScheduleCard, { Subject } from "../../components/ScheduleCard";

type UserItem = {
  id: number;
  full_name: string;
  role: "STUDENT";
  student_code?: string;
  birthday?: string;
  class_id?: number;
  class_name?: string;
};

const getTodayText = () =>
  new Date().toLocaleDateString("vi-VN", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

const getCurrentDayVN = () => {
  const jsDay = new Date().getDay(); // 0 = CN, 1 = T2, ..., 6 = T7
  return jsDay === 0 ? 8 : jsDay + 1; // 2 = Thứ 2, 8 = CN
};

const StudentDashboardScreen: React.FC = () => {
  const navigation = useNavigation<any>();

  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<UserItem | null>(null);
  const [todaySubjects, setTodaySubjects] = useState<Subject[]>([]);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);

      // Lấy thông tin user + class_id từ /auth/me
      const meRes = await api.get("/auth/me");
      const userData = meRes.data;
      console.log(userData);
      setUser(userData);

      const classId = userData.class_id;
      const className = userData.class_name || "Chưa tham gia lớp";
      console.log(className);
      if (!classId) {
        setTodaySubjects([]);
        return;
      }

      // Lấy thời khóa biểu hôm nay
      const schedRes = await api.get(`/schedules/class/${classId}`);
      const schedules = schedRes.data || [];

      const todayDay = getCurrentDayVN();
      const todayItems = schedules
        .filter((s: any) => s.day_of_week === todayDay)
        .sort((a: any, b: any) => a.period - b.period)
        .map((s: any, index: number) => ({
          id: index + 1,
          name: s.subject_name,
          time: s.time || `${s.start_time} - ${s.end_time}`,
          status: "not_yet" as const,
        }));

      setTodaySubjects(todayItems);
    } catch (err: any) {
      console.log("Lỗi dashboard học sinh:", err);
      Alert.alert("Lỗi", "Không thể tải dữ liệu");
      setTodaySubjects([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-slate-50 justify-center items-center">
        <ActivityIndicator size="large" color="#4f46e5" />
        <Text className="mt-4 text-slate-600">Đang tải...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {/* Thông tin học sinh */}
        <DateCard
          dateText={getTodayText()}
          greeting={`Chào, ${user?.full_name || "bạn"}! 👋`}
          classLabel={user?.class_name || "Chưa tham gia lớp"}
          studentCode={user?.student_code || "—"}
          birthday={user?.birthday || "—"}
          ageText="—" // có thể tính sau
          avatarLetter={(user?.full_name || "?").charAt(0).toUpperCase()}
          attendanceLabel="Điểm danh hôm nay"
          attendanceText="Chưa điểm danh"
          classSize="—"
        />

        {/* Thời khóa biểu hôm nay */}
        <ScheduleCard
          title="Thời khóa biểu hôm nay"
          dateText={getTodayText()}
          subjects={todaySubjects}
        />

        {/* Không có tiết hoặc chưa join lớp */}
        {todaySubjects.length === 0 && (
          <View className="bg-white rounded-3xl p-8 mt-4 items-center shadow-sm">
            <Text className="text-xl font-bold text-slate-700 text-center">
              {user?.class_id
                ? "Hôm nay không có tiết học"
                : "Bạn chưa tham gia lớp nào"}
            </Text>
            <Text className="text-slate-500 text-center mt-3">
              {user?.class_id
                ? "Nghỉ ngơi và ôn bài nhé! 📚"
                : "Hãy nhập mã lớp từ giáo viên để tham gia"}
            </Text>

            {!user?.class_id && (
              <TouchableOpacity
                onPress={() => navigation.navigate("JoinClass")}
                className="mt-6 bg-indigo-600 rounded-xl px-8 py-4"
              >
                <Text className="text-white font-bold text-lg">
                  Tham gia lớp học
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

export default StudentDashboardScreen;