import React, { memo } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";

const palettes = {
  sage: {
    day: ["#D7ECDD", "#F3F2E7", "#E1EDE6", "#639982", "#FFD99C"],
    night: ["#1C352F", "#131F1D", "#112321", "#6BA890", "#E0BA76"],
  },
  iris: {
    day: ["#E3E2F6", "#F3F0EA", "#E7E6F4", "#9585B9", "#F7D7AE"],
    night: ["#272438", "#151522", "#1A192A", "#8D84BF", "#F3C2B2"],
  },
} as const;

// Anchor the illustration to the viewport so it stays still while cards scroll.
export const StudyBackdrop = memo(function StudyBackdrop({ night = false, library = false }: {
  night?: boolean; library?: boolean;
}) {
  const [sky, mist, base, ridge, sun] = palettes[library ? "iris" : "sage"][night ? "night" : "day"];
  return <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <Svg width="100%" height="100%" viewBox="0 0 390 844" preserveAspectRatio="none">
      <Defs>
        <LinearGradient id="paper" x1="0%" y1="0%" x2="27%" y2="100%">
          <Stop stopColor={sky}/>
          <Stop offset=".47" stopColor={mist}/>
          <Stop offset="1" stopColor={base}/>
        </LinearGradient>
      </Defs>
      <Rect width="390" height="844" fill="url(#paper)"/>
      <Path d="M0 648 Q66 618 115 663 T245 673 Q314 617 390 626 V844 H0Z" fill={ridge} opacity=".055"/>
      <Path d="M0 696 C83 620 148 747 236 705 S334 666 390 687 V844 H0Z" fill={ridge} opacity=".08"/>
      <Path d="M0 763 Q102 685 208 745 T390 711 V844 H0Z" fill={ridge} opacity=".095"/>
      {[0, 9, 18, 27].map(y => <Path key={y} transform={`translate(0 ${y})`}
        d="M-12 702 C90 625 124 759 237 710 S340 675 410 691" stroke={ridge}
        strokeWidth="1" fill="none" opacity=".12"/>)}
    </Svg>
    <Svg width={290} height={240} style={{ position: "absolute", right: 0, top: 0 }}>
      <Circle cx="225" cy="93" r="79" fill={sun} opacity={night ? .055 : .26}/>
      {[0, 9, 18, 27, 36].map(y => <Path key={y} transform={`translate(0 ${y})`}
        d="M60 -12 C127 11 73 97 171 105 S246 194 303 190"
        stroke={ridge} strokeWidth="1.1" opacity=".14" fill="none"/>)}
    </Svg>
  </View>;
});
