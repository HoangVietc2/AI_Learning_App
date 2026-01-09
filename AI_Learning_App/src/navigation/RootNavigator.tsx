// src/navigation/RootNavigator.tsx
import React, { useEffect, useState } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { View, ActivityIndicator } from "react-native";

import AuthStack from "./AuthStack";
import TeacherStack from "./TeacherStack";
import StudentStack from "./StudentStack";
import CreateTeacherScreen from "../screens/Admin/CreateTeacherScreen";
import Admin from "./Admin";

const Stack = createNativeStackNavigator();

const RootNavigator = () => {
  const [initialRoute, setInitialRoute] = useState<"Auth" | "Teacher" | "Student">("Auth");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkToken = async () => {
      try {
        const token = await AsyncStorage.getItem("token");
        const role = await AsyncStorage.getItem("role");
        if (token && role) {
          if (role === "TEACHER") {
            setInitialRoute("Teacher");
          } else if (role === "STUDENT") {
            setInitialRoute("Student");
          } else {
            setInitialRoute("Auth");
          }
        } else {
          setInitialRoute("Auth");
        }
      } catch (e) {
        console.log("Error reading auth data:", e);
        setInitialRoute("Auth");
      } finally {
        setLoading(false);
      }
    };

    checkToken();
  }, []);

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {/* @ts-ignore */}
      <Stack.Navigator
        screenOptions={{ headerShown: false }}
        initialRouteName={initialRoute}
      >
        <Stack.Screen name="Auth" component={AuthStack} />
        <Stack.Screen name="Teacher" component={TeacherStack} />
        <Stack.Screen name="Student" component={StudentStack} />
        <Stack.Screen name="Admin" component={Admin} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default RootNavigator;
