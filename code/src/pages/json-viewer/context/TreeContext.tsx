import { createContext, useContext, useMemo, useState } from "react";

export type TreeAction = "expand" | "collapse" | null;

interface TreeContextValue {
  /** The last expand/collapse-all intent, used as the initial state of new nodes. */
  action: TreeAction;
  /** Bumped on every trigger so already-mounted nodes react exactly once. */
  nonce: number;
  triggerExpand: () => void;
  triggerCollapse: () => void;
}

const TreeContext = createContext<TreeContextValue | null>(null);

export function TreeProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<{ action: TreeAction; nonce: number }>({ action: null, nonce: 0 });

  const value = useMemo(
    () => ({
      action: state.action,
      nonce: state.nonce,
      triggerExpand: () => setState((s) => ({ action: "expand", nonce: s.nonce + 1 })),
      triggerCollapse: () => setState((s) => ({ action: "collapse", nonce: s.nonce + 1 })),
    }),
    [state],
  );

  return <TreeContext.Provider value={value}>{children}</TreeContext.Provider>;
}

export function useTreeContext() {
  const ctx = useContext(TreeContext);
  if (!ctx) throw new Error("useTreeContext must be used inside <TreeProvider>");
  return ctx;
}
