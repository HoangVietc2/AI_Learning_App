// src/navigation/StudentStack.tsx
import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import HomeScreen from '../screens/Student/HomeScreen';
import CourseScreen from '../screens/Student/CourseScreen';
import ExamScreen from '../screens/Student/ExamScreen';
import ScoreHistoryScreen from '../screens/Student/ScoreHistoryScreen';
import JoinClassScreen from '../screens/Student/JoinClassScreen';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Logout from '../screens/Student/Logout';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();
const StudentTabs = () => {
  return (
    // @ts-ignore
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Course" component={CourseScreen} />
      <Tab.Screen name="Exam" component={ExamScreen} />
      <Tab.Screen name="Score" component={ScoreHistoryScreen} />
      <Tab.Screen name="JoinClass" component={JoinClassScreen}/>
      <Tab.Screen name="Logout" component={Logout}/>
      
     
    </Tab.Navigator>
  );
  
};

const StudentStack = () => {
  return (
    // @ts-ignore
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="StudentTabs" component={StudentTabs} />
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="JoinClass" component={JoinClassScreen} />
    </Stack.Navigator>
  );
};


export default StudentStack;
