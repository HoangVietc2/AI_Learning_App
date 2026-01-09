// src/screens/Auth/LoginScreen.tsx

import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import api from "../../api/client";
import AsyncStorage from "@react-native-async-storage/async-storage";

const LoginScreen = () => {
  const navigation = useNavigation<any>();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert("Lỗi", "Vui lòng nhập đầy đủ email và mật khẩu");
      return;
    }

    if (loading) return;
    setLoading(true);

    try {
      const response = await api.post("/auth/login", {
        email: email.trim().toLowerCase(),
        password,
      });

      const { access_token, user } = response.data;

      // Lưu thông tin đăng nhập
      await Promise.all([
        AsyncStorage.setItem("token", access_token),
        AsyncStorage.setItem("role", user.role),
        AsyncStorage.setItem("user", JSON.stringify(user)),
      ]);

      // Lấy root navigator để reset toàn bộ stack
      const rootNav = navigation.getParent() || navigation;

      let targetScreen = "Auth"; // fallback

      if (user.role === "ADMIN") {
        targetScreen = "Admin";         // ← Màn hình ADMIN
      } else if (user.role === "TEACHER") {
        targetScreen = "Teacher";
      } else if (user.role === "STUDENT") {
        targetScreen = "Student";
      }

      // Reset navigation về màn hình chính theo role
      rootNav.reset({
        index: 0,
        routes: [{ name: targetScreen }],
      });
    } catch (error: any) {
      console.log("Login error:", error);

      let message = "Đăng nhập thất bại. Vui lòng thử lại.";

      if (error.response) {
        message = error.response.data?.message || message;
      } else if (error.message?.includes("Network")) {
        message = "Không kết nối được đến server. Kiểm tra mạng!";
      }

      Alert.alert("Đăng nhập thất bại", message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Đăng nhập</Text>

      <TextInput
        style={styles.input}
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        editable={!loading}
      />

      <TextInput
        style={styles.input}
        placeholder="Mật khẩu"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        editable={!loading}
      />

      <TouchableOpacity
        style={[styles.button, loading && styles.buttonDisabled]}
        onPress={handleLogin}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Đăng nhập</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate("Register")}>
        <Text style={styles.linkText}>
          Chưa có tài khoản? <Text style={{ fontWeight: "600" }}>Đăng ký ngay</Text>
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    justifyContent: "center",
    backgroundColor: "#fff",
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 40,
    color: "#1e293b",
  },
  input: {
    borderWidth: 1,
    borderColor: "#e2e8f0",
    backgroundColor: "#f8fafc",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 16,
    marginBottom: 16,
    fontSize: 16,
  },
  button: {
    backgroundColor: "#4f46e5",
    paddingVertical: 18,
    borderRadius: 16,
    marginTop: 12,
    alignItems: "center",
  },
  buttonDisabled: {
    backgroundColor: "#a5b4fc",
  },
  buttonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "600",
  },
  linkText: {
    textAlign: "center",
    marginTop: 24,
    fontSize: 16,
    color: "#64748b",
  },
});

export default LoginScreen;