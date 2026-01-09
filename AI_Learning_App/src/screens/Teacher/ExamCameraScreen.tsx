import React, { useEffect, useState, useRef } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import {
  Camera,
  useCameraDevice,
  useCameraPermission,
  PhotoFile,
} from "react-native-vision-camera";
import api from "../../api/client";

/* ===== CONFIG Ô VUÔNG MARK ===== */
const BOX_SIZE = 55;
const BORDER = 4;
/* ================================= */

const ExamCameraScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const params = route.params || {};

  const assignmentId = params.assignmentId;
  const examTitle = params.examTitle;
  const examCodeId = params.examCodeId;

  const { hasPermission, requestPermission } = useCameraPermission();
  const device = useCameraDevice("back");
  const camera = useRef<Camera>(null);

  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (!hasPermission) requestPermission();
  }, [hasPermission]);

  if (!hasPermission || !device) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#fff" />
        <Text style={styles.loadingText}>Đang chuẩn bị camera...</Text>
      </SafeAreaView>
    );
  }

  const takePhoto = async () => {
    if (!camera.current || isProcessing) return;
    setIsProcessing(true);

    try {
      const photo: PhotoFile = await camera.current.takePhoto({ flash: "off" });

      const formData = new FormData();
      formData.append("photo", {
        uri: `file://${photo.path}`,
        type: "image/jpeg",
        name: "exam_photo.jpg",
      
      } as any);

      if (assignmentId) formData.append("assignment_id", assignmentId.toString());
      if (examCodeId) formData.append("exam_code_id", examCodeId.toString());

      const response = await api.post("/detect-answers", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      if (response.data.success) {
        console.log(response.data);
        navigation.navigate("GradingResult", {
        score: response.data.score,
        total: response.data.total,
        percentage: response.data.percentage,
        answers: response.data.answers,
        resultImage: `http://172.26.0.231:5000${response.data.result_image_url}`,
        warpedImage: `http://172.26.0.231:5000${response.data.warped_image_url}`,
        examTitle,
        });
      } else {
        Alert.alert("Thông báo", response.data.message);
      }
    } catch (err: any) {
      Alert.alert("Lỗi", err.message || "Không thể xử lý ảnh");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <SafeAreaView style={styles.root}>
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Quét phiếu đáp án</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* CAMERA */}
      <Camera
        ref={camera}
        style={StyleSheet.absoluteFill}
        device={device}
        isActive
        photo
      />

      {/* 4 Ô MARK */}
      <View style={[styles.square, styles.topLeft]} />
      <View style={[styles.square, styles.topRight]} />
      <View style={[styles.square, styles.bottomLeft]} />
      <View style={[styles.square, styles.bottomRight]} />

      {/* NÚT CHỤP */}
      <View style={styles.captureContainer}>
        <TouchableOpacity
          onPress={takePhoto}
          disabled={isProcessing}
          style={[styles.captureButton, isProcessing && { opacity: 0.5 }]}
        >
          {isProcessing ? (
            <ActivityIndicator size={36} color="#fff" />
          ) : (
            <View style={styles.captureInner} />
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "black" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  loadingText: { color: "white", marginTop: 16 },

  header: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    backgroundColor: "#4F46E5",
    paddingTop: 40,
    paddingHorizontal: 16,
    paddingBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backText: { fontSize: 32, color: "white" },
  title: { fontSize: 18, fontWeight: "600", color: "white" },

  square: {
    position: "absolute",
    width: BOX_SIZE,
    height: BOX_SIZE,
    borderWidth: BORDER,
    borderColor: "#22c55e",
  },
  topLeft: { top: 95, left: 0 },
  topRight: { top: 95, right: 0 },
  bottomLeft: { bottom: 130, left: 0 },
  bottomRight: { bottom: 130, right: 0 },

  captureContainer: {
    position: "absolute",
    bottom: 40,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 6,
    borderColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
  },
  captureInner: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#fff",
  },
});

export default ExamCameraScreen;
