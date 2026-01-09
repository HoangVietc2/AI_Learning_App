// src/components/LogoutButton.tsx

import React from "react";
import {
  TouchableOpacity,
  Text,
  Alert,
  StyleSheet,
  View,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";


const LogoutIcon = ({ color, size }: { color: string; size: number }) => (
  <Text style={{ fontSize: size * 0.8, color }}>🚪</Text>
);
const LogoutButton = () => {
  const navigation = useNavigation<any>();

  const handleLogout = () => {
    Alert.alert(
      "Đăng xuất",
      "Bạn có chắc chắn muốn đăng xuất khỏi tài khoản?",
      [
        {
          text: "Hủy",
          style: "cancel",
        },
        {
          text: "Đăng xuất",
          style: "destructive",
          onPress: async () => {
            try {
              // Xóa toàn bộ dữ liệu đăng nhập
              await AsyncStorage.multiRemove(["token", "role", "user"]);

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
    <TouchableOpacity style={styles.container} onPress={handleLogout}>
      <View style={styles.button}>
        <Text style={styles.text}>Đăng xuất</Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  button: {
    backgroundColor: "#ef4444",
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 16,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  text: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});

export default LogoutButton;