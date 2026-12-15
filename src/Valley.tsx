import React from "react";
import { Image, View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

const trail = require("../assets/yamaji-trail.png");

export function Scout({ size = 96 }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2, overflow: "hidden", backgroundColor: "#CCEDBC" }}>
    <Image accessible={false} source={trail} style={{ width: size * 1.65, height: size * 1.65, marginLeft: -size * .34, marginTop: -size * .14 }} />
  </View>;
}

export function Valley({ height }: { height: number }) {
  return <View style={{ width: "100%", height }}>
    <Image accessible={false} source={trail} style={{ width: "100%", height }} />
    <Svg width="100%" height="27%" style={{ position: "absolute", bottom: -1 }}>
      <Defs><LinearGradient id="shade" x2="0%" y2="100%">
        <Stop stopColor="#123D2A" stopOpacity="0"/><Stop offset="1" stopColor="#123D2A"/>
      </LinearGradient></Defs>
      <Rect width="100%" height="100%" fill="url(#shade)"/>
    </Svg>
  </View>;
}
