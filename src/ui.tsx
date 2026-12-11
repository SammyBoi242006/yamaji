import React, { createContext, useContext } from "react";
import {
  Platform,
  Pressable,
  Text,
  View,
  StyleProp,
  TextStyle,
  ViewStyle,
} from "react-native";
import ArrowRight from "lucide-react-native/icons/arrow-right";
import ChevronRight from "lucide-react-native/icons/chevron-right";
export const light = {
  bg: "#F7F6EF",
  surface: "#FFFEF8",
  ink: "#222E26",
  muted: "#62695E",
  line: "#D9DBCE",
  accent: "#A8402E",
  wash: "#F4E7DD",
  rail: "#F0F0E6",
  green: "#244937",
  button: "#263E30",
  onButton: "#FFF9E9",
};
export const dark = {
  bg: "#19221D",
  surface: "#242E27",
  ink: "#F5F1E3",
  muted: "#BCC3B5",
  line: "#435046",
  accent: "#F2A18A",
  wash: "#493831",
  rail: "#202922",
  green: "#244937",
  button: "#263E30",
  onButton: "#FFF9E9",
};
export const Theme = createContext(light);
export const useTheme = () => useContext(Theme);
export const serif = Platform.select({
  ios: "Georgia",
  default: "serif",
});
export function T({
  children,
  size = 15,
  color,
  bold,
  display = false,
  style,
}: {
  children: React.ReactNode;
  size?: number;
  color?: string;
  bold?: boolean;
  display?: boolean;
  style?: StyleProp<TextStyle>;
}) {
  const c = useTheme();
  return (
    <Text
      style={[
        {
          fontSize: size,
          color: color || c.ink,
          fontWeight: bold ? "700" : "400",
          fontFamily: display ? serif : undefined,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export function Label({
  children,
  color,
}: {
  children: React.ReactNode;
  color?: string;
}) {
  const c = useTheme();
  return (
    <T size={10} bold color={color || c.muted} style={{ letterSpacing: 1.65 }}>
      {children}
    </T>
  );
}
export function Tap({
  children,
  onPress,
  style,
  label,
  selected,
  disabled,
}: {
  children: React.ReactNode;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  label?: string;
  selected?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={selected === undefined ? undefined : { selected }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        style,
        disabled && { opacity: 0.45 },
        pressed && { opacity: 0.7 },
      ]}
    >
      {children}
    </Pressable>
  );
}
export const row: ViewStyle = {
  flexDirection: "row",
  alignItems: "center",
  gap: 10,
};
export const between: ViewStyle = { ...row, justifyContent: "space-between" };
export function Panel({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useTheme();
  return (
    <View
      style={[
        {
          padding: 20,
          backgroundColor: c.surface,
          borderRadius: 15,
          borderWidth: 1,
          borderColor: c.line,
          gap: 14,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
export function Button({
  title,
  onPress,
  disabled,
  plain,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  plain?: boolean;
}) {
  const c = useTheme();
  return (
    <Tap
      onPress={onPress}
      disabled={disabled}
      style={{
        ...row,
        backgroundColor: plain ? c.rail : c.button,
        alignSelf: "flex-start",
        borderRadius: 8,
        paddingHorizontal: 18,
        minHeight: 46,
      }}
    >
      <T color={plain ? c.ink : c.onButton} bold>
        {title}
      </T>
      {!plain && <ArrowRight size={17} color={c.onButton} />}
    </Tap>
  );
}
export function Link({
  title,
  onPress,
}: {
  title: string;
  onPress: () => void;
}) {
  const c = useTheme();
  return (
    <Tap onPress={onPress} style={{ ...row, minHeight: 44, gap: 5 }}>
      <T size={13} color={c.accent} bold>
        {title}
      </T>
      <ArrowRight size={14} color={c.accent} />
    </Tap>
  );
}
export function Item({
  title,
  info,
  onPress,
}: {
  title: string;
  info?: string;
  onPress: () => void;
}) {
  const c = useTheme();
  return (
    <Tap
      onPress={onPress}
      style={{
        ...between,
        paddingVertical: 12,
        borderBottomColor: c.line,
        borderBottomWidth: 1,
      }}
    >
      <View style={{ flex: 1, gap: 4 }}>
        <T bold>{title}</T>
        {info && (
          <T size={13} color={c.muted}>
            {info}
          </T>
        )}
      </View>
      <ChevronRight size={17} color={c.muted} />
    </Tap>
  );
}
export function Chips<X extends string>({
  items,
  value,
  choose,
}: {
  items: readonly X[];
  value: X;
  choose: (x: X) => void;
}) {
  const c = useTheme();
  return (
    <View style={{ ...row, flexWrap: "wrap", gap: 7 }}>
      {items.map((x) => (
        <Tap
          key={x}
          selected={value === x}
          onPress={() => choose(x)}
          style={{
            paddingHorizontal: 14,
            minHeight: 44,
            justifyContent: "center",
            backgroundColor: value === x ? c.ink : c.surface,
            borderRadius: 9,
            borderWidth: 1,
            borderColor: value === x ? c.ink : c.line,
          }}
        >
          <T size={13} bold color={value === x ? c.bg : c.muted}>
            {x}
          </T>
        </Tap>
      ))}
    </View>
  );
}
export function Meter({ value, color }: { value: number; color?: string }) {
  const c = useTheme();
  return (
    <View
      style={{
        height: 6,
        backgroundColor: c.line,
        borderRadius: 4,
        overflow: "hidden",
      }}
    >
      <View
        style={{
          height: 6,
          width: `${Math.min(100, value)}%`,
          backgroundColor: color || c.accent,
        }}
      />
    </View>
  );
}
