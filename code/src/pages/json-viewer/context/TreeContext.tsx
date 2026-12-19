import { createContext, useContext, useMemo, useState } from "react";

interface TreeContextValue {
  expandSignal: number;
  collapseSignal: number;
  triggerExpand: () => void;
  triggerCollapse: () => void;
}

const TreeContext = createContext<TreeContextValue | null>(null);

export function TreeProvider({ children }: { children: React.ReactNode }) {
  const [expandSignal, setExpandSignal] = useState(0);
  const [collapseSignal, setCollapseSignal] = useState(0);

  const value = useMemo(
    () => ({
      expandSignal,
      collapseSignal,
      triggerExpand: () => setExpandSignal((n) => n + 1),
      triggerCollapse: () => setCollapseSignal((n) => n + 1),
    }),
    [expandSignal, collapseSignal],
  );

  return <TreeContext.Provider value={value}>{children}</TreeContext.Provider>;
}

export function useTreeContext() {
  const ctx = useContext(TreeContext);
  if (!ctx) throw new Error("useTreeContext must be used inside <TreeProvider>");
  return ctx;
}
