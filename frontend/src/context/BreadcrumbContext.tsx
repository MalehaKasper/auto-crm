import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbContextValue {
  items: BreadcrumbItem[];
  setBreadcrumb: (items: BreadcrumbItem[]) => void;
}

const BreadcrumbContext = createContext<BreadcrumbContextValue>({
  items: [],
  setBreadcrumb: () => {},
});

export function BreadcrumbProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<BreadcrumbItem[]>([]);
  const setBreadcrumb = useCallback((next: BreadcrumbItem[]) => setItems(next), []);
  return (
    <BreadcrumbContext.Provider value={{ items, setBreadcrumb }}>
      {children}
    </BreadcrumbContext.Provider>
  );
}

export function useBreadcrumb(items: BreadcrumbItem[]) {
  const { setBreadcrumb } = useContext(BreadcrumbContext);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const key = JSON.stringify(items);
  useEffect(() => { setBreadcrumb(items); return () => setBreadcrumb([]); }, [key]);
}

export function useBreadcrumbItems() {
  return useContext(BreadcrumbContext).items;
}
