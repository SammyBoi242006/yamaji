import React from "react";
import { ActivityIndicator, StyleSheet } from "react-native";
import { useTheme } from "./ui";

export function LoadingSpinner({ label, color }: { label: string; color?: string }) {
  const theme = useTheme();

  return (
    <ActivityIndicator
      size="small"
      color={color ?? theme.accent}
      accessibilityLabel={label}
      accessibilityRole="progressbar"
      accessibilityState={{ busy: true }}
      style={styles.spinner}
    />
  );
}

const styles = StyleSheet.create({
  spinner: { alignSelf: "center" },
});
