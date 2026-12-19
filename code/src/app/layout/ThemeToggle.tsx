import { Monitor, Moon, Sun } from "lucide-react";
import { SegmentedControl } from "@/components/ui";
import { useTheme, type ThemeMode } from "@/app/providers/ThemeProvider";
import { Button } from "@/components/ui";

/** Full three-way control - used on wide screens. */
export function ThemeSwitcher({ className }: { className?: string }) {
  const { mode, setMode } = useTheme();

  return (
    <SegmentedControl<ThemeMode>
      ariaLabel="Colour theme"
      size="sm"
      className={className}
      value={mode}
      onChange={setMode}
      options={[
        { value: "light", label: <Sun className="h-4 w-4" />, title: "Light" },
        { value: "dark", label: <Moon className="h-4 w-4" />, title: "Dark" },
        { value: "system", label: <Monitor className="h-4 w-4" />, title: "Match system" },
      ]}
    />
  );
}

/** Compact toggle - used on small screens. */
export function ThemeToggleButton({ className }: { className?: string }) {
  const { resolved, toggle } = useTheme();

  return (
    <Button
      size="icon"
      variant="secondary"
      className={className}
      onClick={toggle}
      aria-label={`Switch to ${resolved === "dark" ? "light" : "dark"} theme`}
      title={`Switch to ${resolved === "dark" ? "light" : "dark"} theme`}
    >
      {resolved === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </Button>
  );
}
