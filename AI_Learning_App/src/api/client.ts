import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
const API_URL = "http://172.26.0.231:5000";

const api = axios.create({
  baseURL: API_URL,
  timeout: 10000, // 10 giây timeout
});

api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
// Thêm retry tự động khi Network error
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.message.includes('Network Error') || error.code === 'ECONNABORTED') {
      // Retry tối đa 3 lần, delay tăng dần
      const maxRetries = 3;
      let retryCount = error.config.__retryCount || 0;

      if (retryCount < maxRetries) {
        retryCount++;
        error.config.__retryCount = retryCount;
        const delay = Math.pow(2, retryCount) * 500; // 500ms, 1000ms, 2000ms
        await new Promise(resolve => setTimeout(resolve, delay));
        return api(error.config);
      }
    }
    return Promise.reject(error);
  }
);

export default api;