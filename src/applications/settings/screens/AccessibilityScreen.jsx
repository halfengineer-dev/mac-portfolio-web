import { useDesktopStore } from "../../../store/desktopStore";
import {
  SettingsGroup,
  SettingsHeroCard,
  SettingsInfoBanner,
  SettingsSelectRow,
  SettingsToggleRow,
} from "../components/SettingsPrimitives";

export default function AccessibilityScreen() {
  const reduceMotion = useDesktopStore((s) => s.reduceMotion);
  const setReduceMotion = useDesktopStore((s) => s.setReduceMotion);
  const reduceTransparency = useDesktopStore((s) => s.reduceTransparency);
  const setReduceTransparency = useDesktopStore((s) => s.setReduceTransparency);
  const increaseContrast = useDesktopStore((s) => s.increaseContrast);
  const setIncreaseContrast = useDesktopStore((s) => s.setIncreaseContrast);
  const textSize = useDesktopStore((s) => s.textSize);
  const setTextSize = useDesktopStore((s) => s.setTextSize);
  const boldText = useDesktopStore((s) => s.boldText);
  const setBoldText = useDesktopStore((s) => s.setBoldText);
  const differentiateWithoutColor = useDesktopStore((s) => s.differentiateWithoutColor);
  const setDifferentiateWithoutColor = useDesktopStore((s) => s.setDifferentiateWithoutColor);
  const keyboardNavigation = useDesktopStore((s) => s.keyboardNavigation);
  const setKeyboardNavigation = useDesktopStore((s) => s.setKeyboardNavigation);
  const focusIndicators = useDesktopStore((s) => s.focusIndicators);
  const setFocusIndicators = useDesktopStore((s) => s.setFocusIndicators);

  return (
    <div className="space-y-4">
      <SettingsHeroCard
        iconId="accessibility"
        title="Accessibility"
        subtitle="Adapt motion, translucency, contrast, typography, and keyboard focus across every portfolio application."
      />

      <SettingsGroup title="Display & Motion">
        <SettingsToggleRow
          title="Reduce Motion"
          subtitle="Disables GSAP window zoom, Dock magnification, and animated transitions"
          checked={reduceMotion}
          onChange={() => setReduceMotion(!reduceMotion)}
        />
        <SettingsToggleRow
          title="Reduce Transparency"
          subtitle="Replaces Liquid Glass blur with solid, high-legibility panels"
          checked={reduceTransparency}
          onChange={() => setReduceTransparency(!reduceTransparency)}
        />
        <SettingsToggleRow
          title="Increase Contrast"
          subtitle="Strengthens borders, dividers, and secondary text contrast"
          checked={increaseContrast}
          onChange={() => setIncreaseContrast(!increaseContrast)}
        />
        <SettingsToggleRow
          title="Differentiate Without Color"
          subtitle="Adds structural emphasis alongside color-only status cues"
          checked={differentiateWithoutColor}
          onChange={() => setDifferentiateWithoutColor(!differentiateWithoutColor)}
        />
      </SettingsGroup>

      <SettingsGroup title="Text & Readability">
        <SettingsSelectRow
          title="Text Size"
          subtitle="Scales interface typography across Settings and desktop windows"
          value={textSize}
          onChange={setTextSize}
          options={[
            { value: "default", label: "Default" },
            { value: "large", label: "Large" },
            { value: "larger", label: "Larger" },
          ]}
        />
        <SettingsToggleRow
          title="Bold Text"
          subtitle="Increases interface font weight for sharper legibility"
          checked={boldText}
          onChange={() => setBoldText(!boldText)}
        />
      </SettingsGroup>

      <SettingsGroup title="Keyboard & Focus">
        <SettingsToggleRow
          title="Keyboard Navigation"
          subtitle="Allow full Tab / Arrow / Escape navigation across System Settings and menus"
          checked={keyboardNavigation}
          onChange={() => setKeyboardNavigation(!keyboardNavigation)}
        />
        <SettingsToggleRow
          title="Enhanced Focus Indicators"
          subtitle="Highlights focused interactive controls with a prominent accent outline"
          checked={focusIndicators}
          onChange={() => setFocusIndicators(!focusIndicators)}
        />
      </SettingsGroup>

      <SettingsInfoBanner title="Accessibility Architecture">
        Preferences apply live via root HTML data attributes and CSS tokens so Finder, Safari,
        Calendar, Terminal, Menu Bar, and System Settings respond uniformly.
      </SettingsInfoBanner>
    </div>
  );
}
