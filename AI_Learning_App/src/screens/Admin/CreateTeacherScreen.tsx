// src/screens/Admin/CreateTeacherScreen.tsx

import React, { useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import api from "../../api/client";

const CreateTeacherScreen: React.FC = () => {
  const navigation = useNavigation<any>();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleCreate = async () => {
    if (!fullName.trim() || !email.trim() || !password.trim()) {
      Alert.alert("Lỗi", "Vui lòng nhập đầy đủ thông tin");
      return;
    }

    if (password.length < 6) {
      Alert.alert("Lỗi", "Mật khẩu phải ít nhất 6 ký tự");
      return;
    }

    setLoading(true);
    try {
      const response = await api.post("/auth/admin/create-user", {
        full_name: fullName.trim(),
        email: email.trim().toLowerCase(),
        password: password,
        role: "TEACHER", // ADMIN chỉ tạo TEACHER ở đây
      });

      Alert.alert(
        "Thành công! 🎉",
        `Đã tạo tài khoản giáo viên:\n\nHọ tên: ${response.data.user.full_name}\nEmail: ${response.data.user.email}\n\nMật khẩu: ${password}\n\n(Giáo viên dùng email và mật khẩu này để đăng nhập)`,
        [{ text: "OK"}]
      );

      // Reset form
      setFullName("");
      setEmail("");
      setPassword("");
    } catch (err: any) {
      const msg = err.response?.data?.message || "Không thể tạo tài khoản";
      Alert.alert("Thất bại", msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <ScrollView contentContainerStyle={{ padding: 20 }}>
          {/* Header */}
          <View className="mb-10">
            <Text className="text-3xl font-bold text-slate-900 text-center">
              Tạo tài khoản giáo viên
            </Text>
            <Text className="text-base text-slate-600 text-center mt-3">
              Quản trị viên tạo tài khoản cho giáo viên mới
            </Text>
          </View>

          {/* Form */}
          <View className="bg-white rounded-3xl p-8 shadow-lg">
            {/* Họ tên */}
            <Text className="text-lg font-semibold text-slate-800 mb-3">
              Họ và tên
            </Text>
            <TextInput
              className="bg-slate-100 rounded-2xl px-6 py-5 text-lg mb-6"
              placeholder="Ví dụ: Nguyễn Văn A"
              value={fullName}
              onChangeText={setFullName}
              autoCapitalize="words"
              editable={!loading}
            />

            {/* Email */}
            <Text className="text-lg font-semibold text-slate-800 mb-3">
              Email (dùng để đăng nhập)
            </Text>
            <TextInput
              className="bg-slate-100 rounded-2xl px-6 py-5 text-lg mb-6"
              placeholder="teacher@example.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              editable={!loading}
            />

            {/* Mật khẩu */}
            <Text className="text-lg font-semibold text-slate-800 mb-3">
              Mật khẩu
            </Text>
            <TextInput
              className="bg-slate-100 rounded-2xl px-6 py-5 text-lg mb-8"
              placeholder="Ít nhất 6 ký tự"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              editable={!loading}
            />

            {/* Nút tạo */}
            <TouchableOpacity
              onPress={handleCreate}
              disabled={loading}
              className={`rounded-2xl py-5 items-center shadow-lg ${
                loading ? "bg-indigo-400" : "bg-indigo-600"
              }`}
            >
              {loading ? (
                <ActivityIndicator size="large" color="#fff" />
              ) : (
                <Text className="text-white text-xl font-bold">
                  Tạo tài khoản giáo viên
                </Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Note */}
          <View className="mt-8 bg-amber-50 rounded-2xl p-5 border border-amber-200">
            <Text className="text-amber-800 font-medium text-center">
              ⚠️ Sau khi tạo, giáo viên sẽ dùng email và mật khẩu này để đăng nhập lần đầu.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default CreateTeacherScreen;