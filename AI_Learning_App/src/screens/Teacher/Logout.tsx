// src/screens/Teacher/AIGradingScreen.tsx

import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Alert,
  StyleSheet,
  SafeAreaView,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";

const AIGradingScreen = () => {
  const navigation = useNavigation<any>();

  const handleLogout = () => {
    Alert.alert(
      "Đăng xuất",
      "Bạn có chắc chắn muốn đăng xuất khỏi tài khoản?",
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Đăng xuất",
          style: "destructive",
          onPress: async () => {
            try {
              await AsyncStorage.multiRemove(["token", "user", "role"]);

              // Reset về AuthStack
              const rootNav = navigation.getParent()?.getParent() || navigation;
              rootNav.reset({
                index: 0,
                routes: [{ name: "Auth" }],
              });
            } catch (error) {
              console.log("Logout error:", error);
              Alert.alert("Lỗi", "Không thể đăng xuất. Vui lòng thử lại.");
            }
          },
        },
      ],
      { cancelable: true }
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Tiêu đề */}
        <Text style={styles.title}>Chấm điểm bằng AI</Text>
        <Text style={styles.subtitle}>
          Tính năng quét phiếu và chấm điểm tự động đang được phát triển
        </Text>

        {/* Icon hoặc hình minh họa (có thể thêm sau) */}
        <View style={styles.iconPlaceholder}>
          <Text style={styles.iconText}>🤖</Text>
        </View>

        {/* Thông tin trạng thái */}
        <View style={styles.statusCard}>
          <Text style={styles.statusText}>Sẵn sàng sử dụng</Text>
          <Text style={styles.statusSub}>Phiên bản beta</Text>
        </View>
      </View>

      {/* Nút Đăng xuất - nổi bật ở dưới cùng */}
      <View style={styles.footer}>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutButtonText}>Đăng xuất</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#1e293b",
    textAlign: "center",
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    color: "#64748b",
    textAlign: "center",
    lineHeight: 24,
    marginBottom: 40,
  },
  iconPlaceholder: {
    width: 120,
    height: 120,
    backgroundColor: "#e0e7ff",
    borderRadius: 60,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 40,
  },
  iconText: {
    fontSize: 60,
  },
  statusCard: {
    backgroundColor: "#fff",
    paddingVertical: 20,
    paddingHorizontal: 32,
    borderRadius: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
    alignItems: "center",
  },
  statusText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#10b981",
  },
  statusSub: {
    fontSize: 14,
    color: "#6b7280",
    marginTop: 4,
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 30,
    paddingTop: 20,
  },
  logoutButton: {
    backgroundColor: "#ef4444",
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: "center",
    shadowColor: "#ef4444",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 10,
  },
  logoutButtonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
});

export default AIGradingScreen;