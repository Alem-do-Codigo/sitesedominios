import React, { useState, useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { X, Smartphone, Monitor, Palette } from "lucide-react";

export const DeviceIndicator = ({ device }) => {
  if (!device) return null;
  const Icon = device === "mobile" ? Smartphone : Monitor;
  return (
    <span
      title={device === "mobile" ? "Ajuste Mobile" : "Ajuste Desktop"}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "2px",
        borderRadius: "5px",
        color: "#64748b",
        background: "var(--editor-bg-secondary)",
        border: "1px solid var(--editor-border)",
      }}
    >
      <Icon size={13} strokeWidth={2.5} />
    </span>
  );
};

// Resolves a CSS custom property reference (e.g. "var(--primary-color)") to its
// current computed value (e.g. "#1b98e0"), so the text field shows a real hex
// code instead of the raw var() expression. Falls back to the original value
// when it isn't a var() reference or can't be resolved.
const resolveCssVar = (val) => {
  if (!val || typeof val !== "string" || typeof window === "undefined") return val;
  const match = val.trim().match(/^var\(\s*(--[\w-]+)\s*(?:,.*)?\)$/);
  if (!match) return val;
  const resolved = getComputedStyle(document.documentElement)
    .getPropertyValue(match[1])
    .trim();
  return resolved || val;
};

// Parses hex (#rgb, #rrggbb, #rrggbbaa), rgb()/rgba(), or "transparent" into
// {r,g,b,a}. Falls back to opaque white for anything else (e.g. unresolved
// var() references) so the alpha slider always has something sane to show.
const parseColor = (val) => {
  const fallback = { r: 255, g: 255, b: 255, a: 1 };
  if (!val || typeof val !== "string") return fallback;
  const v = val.trim();
  if (v === "transparent") return { r: 255, g: 255, b: 255, a: 0 };
  const rgbaMatch = v.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/i);
  if (rgbaMatch) {
    return {
      r: parseInt(rgbaMatch[1], 10),
      g: parseInt(rgbaMatch[2], 10),
      b: parseInt(rgbaMatch[3], 10),
      a: rgbaMatch[4] !== undefined ? parseFloat(rgbaMatch[4]) : 1,
    };
  }
  const hex3Match = v.match(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/i);
  if (hex3Match) {
    return {
      r: parseInt(hex3Match[1] + hex3Match[1], 16),
      g: parseInt(hex3Match[2] + hex3Match[2], 16),
      b: parseInt(hex3Match[3] + hex3Match[3], 16),
      a: 1,
    };
  }
  const hexMatch = v.match(/^#([0-9a-f]{6})([0-9a-f]{2})?$/i);
  if (hexMatch) {
    const hex = hexMatch[1];
    return {
      r: parseInt(hex.substring(0, 2), 16),
      g: parseInt(hex.substring(2, 4), 16),
      b: parseInt(hex.substring(4, 6), 16),
      a: hexMatch[2] ? Math.round((parseInt(hexMatch[2], 16) / 255) * 100) / 100 : 1,
    };
  }
  return fallback;
};

const toHex2 = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");

// Serializes {r,g,b,a} back to a CSS color string — plain hex when fully
// opaque (keeps existing saved values unchanged for anyone not using alpha),
// rgba(...) otherwise.
const serializeColor = ({ r, g, b, a }) => {
  if (a >= 1) return `#${toHex2(r)}${toHex2(g)}${toHex2(b)}`;
  return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${Math.round(a * 100) / 100})`;
};

// Small checkerboard so a semitransparent swatch/preview doesn't just look
// like a solid color sitting on the panel's own background.
const CHECKERBOARD_BG = {
  backgroundImage:
    "linear-gradient(45deg, #bbb 25%, transparent 25%), linear-gradient(-45deg, #bbb 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #bbb 75%), linear-gradient(-45deg, transparent 75%, #bbb 75%)",
  backgroundSize: "8px 8px",
  backgroundPosition: "0 0, 0 4px, 4px -4px, -4px 0px",
};

export const ColorInput = ({ label, value, onChange, device, presets = [], showOpacity = true }) => {
  const [localValue, setLocalValue] = useState(value ?? "");
  const [showPopup, setShowPopup] = useState(false);
  const [popupCoords, setPopupCoords] = useState({ top: 0, left: 0 });
  const popupRef = useRef(null);
  const buttonRef = useRef(null);
  const id = useId().replace(/:/g, "");
  const pickerId = `picker-${id}`;
  const textInputId = `color-${id}`;
  const timeoutRef = useRef(null);

  // Sync with prop value
  useEffect(() => {
    if (value !== localValue) {
      setLocalValue(value ?? "");
    }
    // This effect reacts only to controlled prop changes; local edits are throttled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        popupRef.current &&
        !popupRef.current.contains(event.target) &&
        buttonRef.current &&
        !buttonRef.current.contains(event.target)
      ) {
        setShowPopup(false);
      }
    };
    if (showPopup) {
      document.addEventListener("pointerdown", handleClickOutside);
    }
    return () =>
      document.removeEventListener("pointerdown", handleClickOutside);
  }, [showPopup]);

  const hasPresets = presets && presets.some((c) => c);
  const displayValue = resolveCssVar(localValue);
  const parsed = parseColor(displayValue);
  const alphaPercent = Math.round(parsed.a * 100);

  const handleColorChange = (newColor) => {
    setLocalValue(newColor);

    if (timeoutRef.current) clearTimeout(timeoutRef.current);

    // Tiny throttle to keep the cursor smooth
    timeoutRef.current = setTimeout(() => {
      onChange(newColor);
    }, 5);
  };

  // Keeps the current r/g/b and just swaps the alpha channel — this is what
  // turns any color (including a plain opaque hex) into a semitransparent one.
  const handleAlphaChange = (percent) => {
    const next = serializeColor({ ...parsed, a: Math.max(0, Math.min(100, percent)) / 100 });
    handleColorChange(next);
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "6px",
        marginBottom: "12px",
        position: "relative",
        flex: 1,
        minWidth: 0,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
        {label && (
          <label
            htmlFor={textInputId}
            style={{ fontSize: "11px", fontWeight: "600", color: "var(--editor-text-secondary)" }}
          >
            {label}
          </label>
        )}
        <DeviceIndicator device={device} />
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "8px", minWidth: 0 }}>
        <button
          type="button"
          aria-label={label ? `Escolher ${label.toLowerCase()}` : 'Escolher cor'}
          ref={buttonRef}
          onClick={(e) => {
            if (hasPresets) {
              if (!showPopup) {
                const rect = e.currentTarget.getBoundingClientRect();
                setPopupCoords({
                  top: rect.top - 12,
                  left: rect.left,
                });
              }
              setShowPopup(!showPopup);
            } else {
              document.getElementById(pickerId).click();
            }
          }}
          style={{
            width: "32px",
            height: "32px",
            borderRadius: "50%",
            border: "2px solid var(--editor-border)",
            cursor: "pointer",
            flexShrink: 0,
            boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
            transition: "all 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275)",
            overflow: "hidden",
            position: "relative",
            padding: 0,
            backgroundColor: "transparent",
            ...CHECKERBOARD_BG,
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.borderColor = "var(--primary-color)";
            e.currentTarget.style.transform = "scale(1.1)";
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.borderColor = "var(--editor-border)";
            e.currentTarget.style.transform = "scale(1)";
          }}
        >
          <div style={{ position: "absolute", inset: 0, background: localValue || "#ffffff" }} />
        </button>

        <input
          id={pickerId}
          type="color"
          value={displayValue && displayValue.startsWith("#") ? displayValue.slice(0, 7) : "#ffffff"}
          onChange={(e) => handleColorChange(serializeColor({ ...parseColor(e.target.value), a: parsed.a }))}
          style={{
            position: "absolute",
            opacity: 0,
            width: 0,
            height: 0,
            pointerEvents: "none",
          }}
        />

        <input
          id={textInputId}
          type="text"
          value={displayValue || ""}
          onChange={(e) => handleColorChange(e.target.value)}
          placeholder="#hex"
          style={{
            flex: 1,
            minWidth: 0,
            padding: "8px 12px",
            fontSize: "13px",
            border: "1px solid var(--editor-border)",
            borderRadius: "5px",
            background: "var(--editor-bg-primary)",
            color: "var(--editor-text-main)",
            outline: "none",
            fontFamily: "monospace",
            height: "32px",
          }}
          onFocus={(e) => (e.target.style.borderColor = "var(--primary-color)")}
        />
      </div>

      {showOpacity && (
        <div style={{ display: "flex", alignItems: "center", gap: "8px", minWidth: 0 }}>
          <span style={{ fontSize: "10px", color: "var(--editor-text-secondary)", flexShrink: 0 }}>
            Opacidade
          </span>
          <input
            aria-label={label ? `Opacidade de ${label.toLowerCase()}` : 'Opacidade da cor'}
            type="range"
            min="0"
            max="100"
            value={alphaPercent}
            onChange={(e) => handleAlphaChange(parseInt(e.target.value, 10))}
            style={{ flex: 1, minWidth: 0, cursor: "pointer", accentColor: "var(--primary-color)" }}
          />
          <span
            style={{
              fontSize: "11px",
              fontWeight: "700",
              color: "var(--editor-text-main)",
              width: "34px",
              textAlign: "right",
              flexShrink: 0,
            }}
          >
            {alphaPercent}%
          </span>
        </div>
      )}

      {showPopup &&
        hasPresets &&
        createPortal(
          <div
            ref={popupRef}
            style={{
              position: "fixed",
              zIndex: 99999,
              top: `${popupCoords.top}px`,
              left: `${popupCoords.left}px`,
              transform: "translateY(-100%)",
              background: "var(--editor-bg-primary)",
              borderRadius: "5px",
              border: "1px solid var(--editor-border)",
              padding: "16px",
              boxShadow: "0 20px 50px rgba(0,0,0,0.5)",
              width: "240px",
              animation: "colorSlideUp 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)",
              backdropFilter: "blur(10px)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "12px",
              }}
            >
              <span
                style={{
                  fontSize: "10px",
                  fontWeight: "800",
                  color: "var(--editor-text-secondary)",
                  letterSpacing: "1px",
                }}
              >
                CORES DO PROJETO
              </span>
              <X
                size={14}
                color="#64748b"
                style={{ cursor: "pointer" }}
                onClick={() => setShowPopup(false)}
              />
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(4, 1fr)",
                gap: "10px",
                marginBottom: "16px",
              }}
            >
              <button
                title="Transparente"
                onClick={() => {
                  onChange("transparent");
                  setShowPopup(false);
                }}
                style={{
                  width: "42px",
                  height: "42px",
                  borderRadius: "50%",
                  background: "linear-gradient(45deg, transparent 47%, #ff4444 47%, #ff4444 53%, transparent 53%), #ffffff",
                  border: value === "transparent" ? "2px solid var(--primary-color)" : "1px solid var(--editor-border)",
                  cursor: "pointer",
                  padding: 0,
                  boxShadow: "0 4px 6px rgba(0,0,0,0.1)",
                  position: "relative",
                  overflow: "hidden",
                }}
                onMouseOver={(e) => (e.currentTarget.style.transform = "scale(1.1)")}
                onMouseOut={(e) => (e.currentTarget.style.transform = "scale(1)")}
              />
              {presets
                .filter((c) => c)
                .map((c, i) => (
                  <button
                    key={i}
                    title={c}
                    onClick={() => {
                      onChange(c);
                      setShowPopup(false);
                    }}
                    style={{
                      width: "42px",
                      height: "42px",
                      borderRadius: "50%",
                      background: c,
                      border: value === c ? "2px solid var(--primary-color)" : "1px solid var(--editor-border)",
                      cursor: "pointer",
                      padding: 0,
                      boxShadow: "0 4px 6px rgba(0,0,0,0.1)",
                      transition: "transform 0.2s",
                    }}
                    onMouseOver={(e) => (e.currentTarget.style.transform = "scale(1.1)")}
                    onMouseOut={(e) => (e.currentTarget.style.transform = "scale(1)")}
                  />
                ))}
            </div>
            <div style={{ borderTop: "1px solid var(--editor-border)", paddingTop: "12px" }}>
              <button
                onClick={() => {
                  setShowPopup(false);
                  setTimeout(() => document.getElementById(pickerId.current).click(), 50);
                }}
                style={{
                  width: "100%",
                  padding: "10px",
                  background: "var(--editor-bg-secondary)",
                  border: "1px solid var(--editor-border)",
                  color: "var(--editor-text-main)",
                  borderRadius: "5px",
                  fontSize: "11px",
                  fontWeight: "700",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  transition: "all 0.2s",
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.background = "var(--editor-bg-primary)";
                  e.currentTarget.style.borderColor = "var(--primary-color)";
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.background = "var(--editor-bg-secondary)";
                  e.currentTarget.style.borderColor = "var(--editor-border)";
                }}
              >
                <Palette size={14} /> PERSONALIZAR
              </button>
            </div>
            <style>{`
              @keyframes colorSlideUp {
                from { opacity: 0; transform: translateY(15px) scale(0.9); }
                to { opacity: 1; transform: translateY(-100%) scale(1); }
              }
            `}</style>
          </div>,
          document.body,
        )}
    </div>
  );
};

export default ColorInput;
