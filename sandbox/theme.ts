import type { ThemeConfig } from "antd";

/**
 * "Reading Workbench" — light, studio-grade utility theme.
 * antd 6 provides the interaction & accessibility substrate; the visual identity
 * comes from these tokens plus sandbox/design.css. Shared palette hex values
 * are kept byte-identical with `:root` in sandbox/design.css (enforced by
 * `npm run audit:design`).
 */
export const opticalTheme: ThemeConfig = {
  token: {
    colorPrimary: "#1664C0", // lens blue
    colorInfo: "#1664C0",
    colorError: "#C8372D", // reticle vermilion
    colorLink: "#1664C0",
    colorTextBase: "#111820", // graphite
    colorText: "#111820",
    colorTextSecondary: "#475460",
    colorTextTertiary: "#5F6B76",
    colorBorder: "#DCE3EA",
    colorBorderSecondary: "#EAEFF4",
    colorBgContainer: "#FFFFFF",
    colorBgElevated: "#FFFFFF",
    colorBgLayout: "#F5F7FA",
    borderRadius: 10,
    borderRadiusSM: 8,
    borderRadiusLG: 14,
    fontFamily:
      "'Inter', system-ui, -apple-system, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif",
    fontSize: 15,
    controlHeight: 40,
    controlHeightLG: 50,
    lineWidth: 1,
    wireframe: false,
  },
  components: {
    Segmented: {
      trackBg: "#F5F7FA",
      itemSelectedBg: "#1664C0",
      itemSelectedColor: "#FFFFFF",
      itemHoverBg: "#EBF3FC",
      itemHoverColor: "#111820",
      trackPadding: 4,
      borderRadius: 10,
      borderRadiusSM: 8,
      controlHeight: 42,
    },
    Button: {
      fontWeight: 600,
      primaryShadow: "none",
      defaultShadow: "none",
      controlHeightLG: 52,
    },
    Card: { colorBgContainer: "#FFFFFF", boxShadowTertiary: "none" },
    Alert: { borderRadiusLG: 10 },
    Collapse: { headerPadding: "10px 0", contentPadding: "4px 0 8px" },
    Progress: { defaultColor: "#1664C0" },
    Slider: { trackBg: "#1664C0", handleColor: "#1664C0" },
  },
};
