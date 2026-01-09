// src/screens/Student/JoinClassScreen.tsx

import React, { useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Keyboard,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import api from "../../api/client";

const JoinClassScreen: React.FC = () => {
  const navigation = useNavigation<any>();

  const [joinCode, setJoinCode] = useState("");
  const [loading, setLoading] = useState(false);

  const handleJoin = async () => {
    Keyboard.dismiss();

    if (!joinCode.trim()) {
      Alert.alert("Lỗi", "Vui lòng nhập mã tham gia");
      return;
    }

    if (joinCode.trim().length !== 6) {
      Alert.alert("Lỗi", "Mã tham gia phải đúng 6 chữ số");
      return;
    }

    setLoading(true);
    try {
      const response = await api.post("/classes/join", {
        join_code: joinCode.trim(),
      });

      Alert.alert(
        "🎉 Thành công!",
        `Bạn đã tham gia lớp "${response.data.class.name}" thành công!\nMã tham gia: ${response.data.class.join_code}`,
        [
          {
            text: "OK",
            onPress: () => navigation.replace("Home"), // reload dashboard để thấy TKB
          },
        ]
      );
    } catch (err: any) {
      const msg = err.response?.data?.message || "Mã tham gia không đúng";
      Alert.alert("Thất bại", msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <View className="flex-1 justify-center items-center px-8">
        <View className="bg-white rounded-3xl p-8 shadow-lg w-full">
          <Text className="text-3xl font-bold text-center text-slate-900 mb-4">
            Tham gia lớp học
          </Text>

          <Text className="text-center text-slate-600 mb-10 text-base">
            Nhập mã tham gia 6 chữ số do giáo viên cung cấp
          </Text>

          <TextInput
            className="bg-slate-100 rounded-2xl px-8 py-6 text-center text-4xl font-bold tracking-widest mb-10 text-indigo-600"
            placeholder="000000"
            placeholderTextColor="#cbd5e1"
            keyboardType="number-pad"
            maxLength={6}
            value={joinCode}
            onChangeText={(text) => setJoinCode(text.replace(/[^0-9]/g, ""))}
            editable={!loading}
          />

          <TouchableOpacity
            onPress={handleJoin}
            disabled={loading}
            className={`rounded-2xl py-5 items-center ${
              loading ? "bg-indigo-400" : "bg-indigo-600"
            }`}
          >
            {loading ? (
              <ActivityIndicator size="large" color="#fff" />
            ) : (
              <Text className="text-white text-xl font-bold">Tham gia lớp</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => navigation.goBack()}
            className="mt-6 items-center"
            disabled={loading}
          >
            <Text className="text-indigo-600 font-medium text-base">Hủy</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

export default JoinClassScreen;