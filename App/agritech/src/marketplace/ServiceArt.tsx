import React from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import type { Category } from './catalog';

// Bundled, scalable category symbols also work before any photos have loaded.
function Wheel({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <G transform={`translate(${x},${y}) scale(${r / 20})`}>
      <Circle r="20" fill="#253430" />
      <Circle
        r="18"
        fill="none"
        stroke="#43534C"
        strokeWidth="4"
        strokeDasharray="4 4"
      />
      <Circle r="12.5" fill="#FAD460" />
      <Circle r="9.5" fill="#DA9525" />
      <Circle r="6" fill="#FFDA5F" />
      <Circle r="2.4" fill="#6E5930" />
    </G>
  );
}
function TractorArt() {
  return (
    <>
      <Ellipse cx="57" cy="68" rx="50" ry="3" fill="#336640" opacity=".15" />
      <Path
        d="M34 48h63v9H34zM70 16h3v20h-3zM68 19v-6l5-4 2 2-4 4v4z"
        fill="#344D43"
      />
      <Rect x="68.5" y="18" width="6" height="13" rx="1.5" fill="#233C35" />
      <Path d="M27 35l2-24h30l5 24-12 12H30z" fill="#20493F" />
      <Path d="M32 14h9v16l-10-2zM44 14h12l4 17-16-1z" fill="#B1DCD4" />
      <Path d="M44 14h10L44 26zM32 14h8l-9 11z" fill="#F3F8DC" />
      <Path d="M41 37h17v10H41z" fill="#3A8053" />
      <Path d="M24 12l2-5h34q2 0 3 5z" fill="#20623E" />
      <Path d="M24 10l3-4h31l4 4z" fill="#5EAC4A" />
      <Rect x="60" y="9" width="4" height="3" rx="1" fill="#FFB342" />
      <Path d="M54 30h17l26 3q5 1 5 6l-3 12H55z" fill="#227042" />
      <Path d="M55 30l13-2 29 4 4 4-46-1z" fill="#70B840" />
      <Path d="M56 36l38 2v3l-38-2z" fill="#FAD352" />
      <Path d="M98 37h5l-1 10h-6z" fill="#1D3733" />
      <Path d="M96 37h6l-1 4h-5z" fill="#FFF1A7" />
      <Path d="M64 42l-1 5m5-5-1 5m5-5-1 5" stroke="#103D30" strokeWidth="2" />
      <Rect x="99" y="49" width="8" height="6" rx="1" fill="#35453E" />
      <Path d="M10 37Q17 23 33 23q17 0 24 21l-6 1H16z" fill="#246B38" />
      <Path
        d="M11 37Q19 23 35 25q13 1 19 15"
        fill="none"
        stroke="#69AC43"
        strokeWidth="4"
      />
      <Wheel x={32} y={48} r={21} />
      <Wheel x={87} y={55} r={14} />
      <Path
        d="M54 50h14m-13 6h11"
        stroke="#344D43"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </>
  );
}
function ToolsArt() {
  return (
    <>
      <Ellipse cx="56" cy="68" rx="40" ry="3" fill="#8D5B21" opacity=".15" />
      <G transform="rotate(34 56 40)">
        <Rect x="52" y="9" width="7" height="48" rx="3" fill="#AA6035" />
        <Rect x="53" y="8" width="3" height="46" rx="1" fill="#D88E4A" />
        <Path d="M38 45h35v16Q73 69 56 76 38 69 38 61z" fill="#3A5253" />
        <Path d="M41 48h28v14Q67 67 56 72 42 66 41 60z" fill="#7F9998" />
        <Path d="M55 48h14v14L56 72z" fill="#526F71" />
        <Path d="M51 42h9l-3 20-4-4z" fill="#263E3D" />
        <Path
          d="M55 11Q46 10 47-2h17q0 12-9 13z"
          stroke="#C2572C"
          strokeWidth="5"
          fill="none"
          strokeLinejoin="round"
        />
      </G>
      <G transform="rotate(-38 56 40)">
        <Rect x="52" y="0" width="7" height="75" rx="3" fill="#9C5023" />
        <Rect x="53" y="0" width="3" height="75" rx="1.5" fill="#EEA957" />
        <Path d="M54 10V4q-8-8-28-4l-1 16q16-9 29-6z" fill="#496666" />
        <Path d="M26 0q14-4 28 4v3Q41 3 26 8z" fill="#87A3A0" />
        <Path d="M54 3q20-1 27 16Q68 8 56 11z" fill="#293E43" />
        <Rect x="49" y="2" width="14" height="11" rx="2" fill="#29494B" />
        <Rect x="50" y="3" width="11" height="3" rx="1" fill="#6A8584" />
      </G>
      <Path
        d="M59 67Q50 56 57 45q10 10 2 22M60 67Q60 54 75 55q-4 11-15 12"
        fill="#548538"
      />
      <Path d="M43 69q7-8 17-5 9-1 15 5z" fill="#9B6032" />
    </>
  );
}
function LabourArt() {
  return (
    <>
      <Path d="M56 67V51Q51 17 76 16q20 0 20 28l7 23z" fill="#286583" />
      <Path d="M59 42q-1-22 19-21t15 26z" fill="#2D3431" />
      <Path d="M72 39h12v17H72z" fill="#A9613B" />
      <Path d="M55 67q0-14 17-19l6 8 6-8q16 2 19 19z" fill="#549CB3" />
      <Path d="M65 32q10-1 13-7l10 8v6q0 10-11 11-11-1-12-11z" fill="#EFA86D" />
      <Path
        d="M76 44q2 2 5-1"
        stroke="#834127"
        strokeWidth="1.6"
        fill="none"
        strokeLinecap="round"
      />
      <Circle cx="72" cy="37" r="1.3" fill="#3B211B" />
      <Circle cx="82" cy="37" r="1.3" fill="#3B211B" />
      <Circle cx="77" cy="34" r="1.2" fill="#B0322C" />
      <Path
        d="M58 41q-2-23 18-23 18-1 18 23"
        stroke="#84C4D1"
        strokeWidth="4"
        fill="none"
      />
      <Path d="M88 46L66 67h12l16-17z" fill="#C0E2D9" />
      <Path d="M26 26h37v12H26z" fill="#443226" />
      <Path d="M11 68q2-15 24-19h17q20 4 23 19z" fill="#266B4E" />
      <Rect x="36" y="42" width="15" height="15" rx="5" fill="#B4653A" />
      <Path d="M31 49l5-2 8 10 8-10 6 3-6 9-8 7-8-7z" fill="#FDF3DC" />
      <Path
        d="M26 27q1-13 18-12 18-1 17 12v8c4-3 5 5-1 6q-3 12-16 12T28 41q-6-1-5-6 1-2 4 0z"
        fill="#D88C53"
      />
      <Path d="M31 30q-4 18 13 22-14 0-16-12l-1-10z" fill="#B66B3B" />
      <Path d="M44 42q-4-5-13 3 6 4 13-1 7 5 13 1-8-8-13-3" fill="#41302A" />
      <Circle cx="37" cy="36" r="1.6" fill="#33251F" />
      <Circle cx="52" cy="36" r="1.6" fill="#33251F" />
      <Path
        d="M26 33Q14 18 28 12 42-1 57 9 71 12 62 32l-6-5q-12 5-30 6"
        fill="#C44A23"
      />
      <Path d="M22 24Q14 8 40 9q16-1 25 14l-4 6Q44 14 22 24" fill="#FFAC3C" />
      <Path d="M21 24Q44 20 50 8l8 4Q46 26 23 29z" fill="#E96823" />
      <Path d="M24 29q29-7 34-17l6 4Q48 29 26 32z" fill="#FFC356" />
      <Path d="M28 51l6-3 3 20H24z" fill="#F1A143" />
      <Path d="M28 52l-2 16" stroke="#F9CF80" strokeWidth="2" />
    </>
  );
}
export const backgrounds = {
  machinery: '#E1F1DE',
  tools: '#FFF0D3',
  labor: '#E2EFF5',
};

export const ServiceArt = React.memo(function CategoryIllustration({
  kind,
  size = 90,
}: {
  kind: Category;
  size?: number;
}) {
  return (
    <Svg
      width={size}
      height={size * 0.66}
      viewBox="0 0 116 76"
      accessible={false}
    >
      {kind === 'machinery' ? (
        <TractorArt />
      ) : kind === 'tools' ? (
        <ToolsArt />
      ) : (
        <LabourArt />
      )}
    </Svg>
  );
});
