import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiRequest } from "../api";

export const progressKey = (learner: string, course: string) => ["course-progress", learner, course];
export const savedRunKey = (learner: string, course: string) => 'yamaji.course.run.v1:' + learner + ':' + course;

export async function cachedContent<T>(path: string, signal: AbortSignal) {
  const key = 'yamaji.course.content.v1:' + path;
  try {
    const value = await apiRequest<T>(path, undefined, { signal });
    void AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => {});
    return { value, cached: false };
  } catch (error) {
    if (signal.aborted) throw error;
    const local = await AsyncStorage.getItem(key);
    if (local) return { value: JSON.parse(local) as T, cached: true };
    throw error;
  }
}
