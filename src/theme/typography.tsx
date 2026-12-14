import React, { createContext, useContext } from "react";
import { StyleSheet, Text as NativeText, TextInput as NativeTextInput, type StyleProp, type TextStyle } from "react-native";
import { PlusJakartaSans_400Regular } from "@expo-google-fonts/plus-jakarta-sans/400Regular";
import { PlusJakartaSans_600SemiBold } from "@expo-google-fonts/plus-jakarta-sans/600SemiBold";
import { PlusJakartaSans_700Bold } from "@expo-google-fonts/plus-jakarta-sans/700Bold";

export const jakartaFonts = {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
};

export const TypographyReady = createContext(false);
export const RegularText = createContext(false);

function fontStyle(style: StyleProp<TextStyle>): TextStyle {
  const weight = StyleSheet.flatten(style)?.fontWeight;
  const fontFamily = weight === "bold" || Number(weight) >= 700
    ? "PlusJakartaSans_700Bold"
    : Number(weight) >= 600 ? "PlusJakartaSans_600SemiBold" : "PlusJakartaSans_400Regular";
  return { fontFamily, fontWeight: "normal" };
}

export function Text({ style, ...props }: React.ComponentPropsWithRef<typeof NativeText>) {
  const ready = useContext(TypographyReady);
  if (useContext(RegularText)) return <NativeText {...props} style={[style, { fontWeight: "normal" }, ready && fontStyle(undefined)]} />;
  return <NativeText {...props} style={ready ? [style, fontStyle(style)] : style} />;
}

export function TextInput({ style, ...props }: React.ComponentPropsWithRef<typeof NativeTextInput>) {
  const ready = useContext(TypographyReady);
  return <NativeTextInput {...props} style={ready ? [style, fontStyle(style)] : style} />;
}
