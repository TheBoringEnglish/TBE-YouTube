import { useCallback, useEffect, useMemo, useState } from "react";
import { MSG_MENUS_PROGRESSED, MSG_MENUS_UPDATEFORM } from "../config";

const SIZE_OPTIONS = [
  { id: "standard", label: "S" },
  { id: "large", label: "M" },
  { id: "cinema", label: "L" },
];

function MenuIcon({ type, active = false }) {
  const stroke = active ? "#f59e0b" : "rgba(248, 250, 252, 0.72)";
  const common = {
    width: 15,
    height: 15,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke,
    strokeWidth: 2,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    style: { flexShrink: 0, transition: "stroke 0.18s ease" },
  };

  switch (type) {
    case "power":
      return (
        <svg {...common}>
          <path d="M12 2v10" />
          <path d="M18.4 6.6a9 9 0 1 1-12.77.04" />
        </svg>
      );
    case "bilingual":
      return (
        <svg {...common}>
          <rect x="2" y="5" width="20" height="14" rx="3" />
          <path d="M6 11h6" />
          <path d="M6 15h12" />
          <path d="M15 11h3" />
        </svg>
      );
    case "sidebar":
      return (
        <svg {...common}>
          <rect x="3" y="4" width="18" height="16" rx="2.5" />
          <path d="M14 4v16" />
          <path d="M17 9h1.5" />
          <path d="M17 13h1.5" />
        </svg>
      );
    case "size":
      return (
        <svg {...common}>
          <path d="M4 7V5h12v2" />
          <path d="M10 5v14" />
          <path d="M7 19h6" />
          <path d="M15 12h6" />
          <path d="M18 12v7" />
        </svg>
      );
    case "import":
      return (
        <svg {...common} stroke="currentColor">
          <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
          <path d="M9 9h6" />
          <path d="M9 13h4" />
        </svg>
      );
    default:
      return null;
  }
}

function MenuItem({ children, onClick, disabled = false, style = {}, isHero = false }) {
  const [hover, setHover] = useState(false);

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: isHero ? "10px 11px" : "7px 9px",
        background: isHero
          ? (style.background || "rgba(255, 255, 255, 0.04)")
          : hover && !disabled
            ? "rgba(255, 255, 255, 0.08)"
            : "transparent",
        cursor: disabled ? "default" : "pointer",
        transition: "background 0.16s ease, border-color 0.16s ease",
        borderRadius: isHero ? 11 : 8,
        ...style,
      }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onClick={onClick}
    >
      {children}
    </div>
  );
}

function Switch({ label, sublabel, name, value, onChange, disabled, iconType, isHero = false }) {
  const handleClick = useCallback(() => {
    if (disabled) return;
    onChange({ name, value: !value });
  }, [disabled, onChange, name, value]);

  const activeTrackBg = "linear-gradient(135deg, #ff7a00 0%, #ea580c 100%)";
  const inactiveTrackBg = "rgba(255, 255, 255, 0.18)";

  return (
    <MenuItem
      onClick={handleClick}
      disabled={disabled}
      isHero={isHero}
      style={
        isHero
          ? {
              background: value
                ? "linear-gradient(135deg, rgba(255, 122, 0, 0.2) 0%, rgba(234, 88, 12, 0.08) 100%)"
                : "rgba(255, 255, 255, 0.05)",
              border: value
                ? "1px solid rgba(245, 158, 11, 0.36)"
                : "1px solid rgba(255, 255, 255, 0.1)",
              marginBottom: 4,
            }
          : {}
      }
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, overflow: "hidden", minWidth: 0, flex: 1 }}>
        {iconType && <MenuIcon type={iconType} active={Boolean(value)} />}
        <div style={{ display: "flex", flexDirection: "column", gap: 2, overflow: "hidden", minWidth: 0 }}>
          <span
            style={{
              fontSize: isHero ? 13 : 12.5,
              lineHeight: "1.25",
              fontWeight: isHero ? 700 : 500,
              color: "#f8fafc",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              letterSpacing: "0.01em",
            }}
          >
            {label}
          </span>
          {sublabel && (
            <span
              style={{
                fontSize: 10.5,
                lineHeight: "1.25",
                fontWeight: 500,
                color: value ? "rgba(253, 230, 138, 0.88)" : "rgba(148, 163, 184, 0.9)",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {sublabel}
            </span>
          )}
        </div>
      </div>

      {/* Switch Toggle */}
      <div
        style={{
          width: 36,
          height: 20,
          borderRadius: 20,
          background: value ? activeTrackBg : inactiveTrackBg,
          boxShadow: value ? "0 2px 8px rgba(234, 88, 12, 0.42)" : "inset 0 1px 2px rgba(0, 0, 0, 0.25)",
          position: "relative",
          flexShrink: 0,
          marginLeft: 8,
          transition: "background 0.2s ease, box-shadow 0.2s ease",
        }}
      >
        <div
          style={{
            width: 14,
            height: 14,
            borderRadius: "50%",
            position: "absolute",
            left: 3,
            top: 3,
            background: "#ffffff",
            boxShadow: "0 1px 3px rgba(0, 0, 0, 0.32)",
            transform: `translateX(${value ? 16 : 0}px)`,
            transition: "transform 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
          }}
        />
      </div>
    </MenuItem>
  );
}

function ActionButton({ label, onClick, disabled }) {
  const [hover, setHover] = useState(false);

  const handleClick = useCallback(() => {
    if (disabled) return;
    onClick();
  }, [disabled, onClick]);

  return (
    <button
      onClick={handleClick}
      disabled={disabled}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        width: "100%",
        padding: "8px 12px",
        marginTop: 2,
        background: hover && !disabled
          ? "linear-gradient(135deg, #ff7a00 0%, #ea580c 100%)"
          : "linear-gradient(135deg, rgba(255, 122, 0, 0.16) 0%, rgba(234, 88, 12, 0.1) 100%)",
        border: "1px solid rgba(245, 158, 11, 0.32)",
        borderRadius: 9,
        color: hover && !disabled ? "#ffffff" : "#fde68a",
        fontSize: 12.5,
        fontWeight: 600,
        cursor: disabled ? "default" : "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 7,
        boxShadow: hover && !disabled ? "0 4px 14px rgba(234, 88, 12, 0.42)" : "none",
        transition: "all 0.18s ease",
        fontFamily: "inherit",
        opacity: disabled ? 0.45 : 1,
      }}
    >
      <MenuIcon type="import" active={true} />
      <span>{label}</span>
    </button>
  );
}

export function Menus({
  i18n,
  initData,
  updateSetting,
  downloadSubtitle,
  handleImportSubtitle,
  hasSegApi,
  eventName,
}) {
  const [formData, setFormData] = useState(initData);
  const [progressed, setProgressed] = useState(0);
  const [dlHover, setDlHover] = useState(false);

  const handleChange = useCallback(
    ({ name, value }) => {
      setFormData((pre) => ({ ...pre, [name]: value }));
      updateSetting({ name, value });
    },
    [updateSetting]
  );

  useEffect(() => {
    const handler = (e) => {
      const { action, data } = e.detail || {};
      if (action === MSG_MENUS_PROGRESSED) {
        setProgressed(data);
      } else if (action === MSG_MENUS_UPDATEFORM) {
        setFormData((pre) => ({ ...pre, ...data }));
      }
    };
    window.addEventListener(eventName, handler);
    return () => window.removeEventListener(eventName, handler);
  }, [eventName]);

  const status = useMemo(() => {
    if (progressed === 0) return i18n("waiting_subtitles");
    if (progressed === 100) return i18n("download_subtitles");
    return i18n("processing_subtitles");
  }, [progressed, i18n]);

  const {
    enabled = true,
    isBilingual,
    showSubtitleList,
    sizePreset = "standard",
    importText,
    importDisabled,
  } = formData;
  const isPluginEnabled = enabled !== false;
  const canDownload = progressed === 100 && typeof downloadSubtitle === "function";

  return (
    <div
      style={{
        position: "absolute",
        right: -84,
        bottom: 54,
        background: "rgba(12, 18, 32, 0.95)",
        backdropFilter: "blur(22px)",
        WebkitBackdropFilter: "blur(22px)",
        width: 280,
        padding: "10px 11px",
        borderRadius: 14,
        boxShadow: "0 22px 48px -10px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.08)",
        border: "1px solid rgba(255, 255, 255, 0.12)",
        color: "#f8fafc",
        fontFamily: "'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        fontSize: "13px",
        lineHeight: "1.35",
        fontWeight: 400,
        textAlign: "left",
        whiteSpace: "normal",
        letterSpacing: "normal",
        textShadow: "none",
        userSelect: "none",
        zIndex: 2147483647,
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        gap: 3,
      }}
      onClick={(e) => e.stopPropagation()}
    >
      {/* 插件全局总开关 Hero 卡片 */}
      <Switch
        onChange={handleChange}
        name="enabled"
        value={isPluginEnabled}
        label={i18n("enable_plugin")}
        sublabel={isPluginEnabled ? i18n("enable_plugin_active") : i18n("enable_plugin_disabled")}
        iconType="power"
        isHero={true}
      />

      {/* 联动子选项（当总开关关闭时变暗并禁用交互） */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 3,
          opacity: isPluginEnabled ? 1 : 0.34,
          pointerEvents: isPluginEnabled ? "auto" : "none",
          transition: "opacity 0.2s ease",
        }}
      >
        <div style={{ height: 1, background: "rgba(255, 255, 255, 0.08)", margin: "2px 0" }} />

        {/* 双语字幕显示 */}
        <Switch
          onChange={handleChange}
          name="isBilingual"
          value={isBilingual}
          label={i18n("is_bilingual_view")}
          iconType="bilingual"
          disabled={!isPluginEnabled}
        />

        {/* 右侧滚动字幕列表 */}
        <Switch
          onChange={handleChange}
          name="showSubtitleList"
          value={showSubtitleList}
          label={i18n("show_subtitle_list")}
          iconType="sidebar"
          disabled={!isPluginEnabled}
        />

        {/* 字幕字号快捷切换 S / M / L */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "6px 9px",
            borderRadius: 8,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <MenuIcon type="size" active={false} />
            <span style={{ fontSize: 12.5, fontWeight: 500, color: "#f8fafc" }}>
              {i18n("subtitle_size_label")}
            </span>
          </div>
          <div style={{ display: "flex", gap: 4 }}>
            {SIZE_OPTIONS.map((opt) => {
              const active = sizePreset === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={!isPluginEnabled}
                  onClick={() => handleChange({ name: "sizePreset", value: opt.id })}
                  style={{
                    width: 28,
                    height: 22,
                    borderRadius: 6,
                    border: active
                      ? "1px solid rgba(245, 158, 11, 0.65)"
                      : "1px solid rgba(255, 255, 255, 0.12)",
                    background: active
                      ? "linear-gradient(135deg, #ff7a00 0%, #ea580c 100%)"
                      : "rgba(255, 255, 255, 0.06)",
                    color: active ? "#ffffff" : "rgba(248, 250, 252, 0.72)",
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: isPluginEnabled ? "pointer" : "default",
                    fontFamily: "inherit",
                    transition: "all 0.15s ease",
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 导入主站精读学习 */}
        {handleImportSubtitle && (
          <>
            <div style={{ height: 1, background: "rgba(255, 255, 255, 0.08)", margin: "2px 0" }} />
            <ActionButton
              onClick={handleImportSubtitle}
              disabled={!isPluginEnabled || importDisabled}
              label={importText || i18n("import_subtitle")}
            />
          </>
        )}

        {/* 字幕状态 / 一键下载 VTT */}
        {isPluginEnabled && (hasSegApi || progressed === 100) && (
          <button
            type="button"
            disabled={!canDownload}
            onClick={() => canDownload && downloadSubtitle()}
            onMouseEnter={() => setDlHover(true)}
            onMouseLeave={() => setDlHover(false)}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 6,
              width: "100%",
              fontSize: 11,
              color: canDownload
                ? (dlHover ? "#ffffff" : "rgba(248, 250, 252, 0.85)")
                : "rgba(248, 250, 252, 0.55)",
              marginTop: 4,
              padding: "6px 9px",
              background: canDownload && dlHover
                ? "rgba(255, 255, 255, 0.12)"
                : "rgba(255, 255, 255, 0.04)",
              border: "1px solid rgba(255, 255, 255, 0.08)",
              borderRadius: 7,
              cursor: canDownload ? "pointer" : "default",
              fontFamily: "inherit",
              transition: "all 0.15s ease",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6, overflow: "hidden" }}>
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: "50%",
                  background: progressed === 100 ? "#10b981" : "#f59e0b",
                  boxShadow: `0 0 6px ${progressed === 100 ? "#10b981" : "#f59e0b"}88`,
                  flexShrink: 0,
                }}
              />
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {status} {progressed > 0 && progressed < 100 ? `(${progressed}%)` : ""}
              </span>
            </div>
            {canDownload && <span style={{ fontSize: 11, opacity: 0.85 }}>↓ VTT</span>}
          </button>
        )}
      </div>
    </div>
  );
}
