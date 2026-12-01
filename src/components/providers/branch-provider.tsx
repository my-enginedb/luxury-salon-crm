"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import type { Branch, Firm } from "@/lib/types";

interface BranchContextValue {
  branches: Branch[];
  firms: Firm[];
  selectedBranch: string;
  setSelectedBranch: (id: string) => void;
  loading: boolean;
}

const BranchContext = createContext<BranchContextValue | null>(null);

export function useBranch(): BranchContextValue {
  const ctx = useContext(BranchContext);
  if (!ctx) throw new Error("useBranch must be used within BranchProvider");
  return ctx;
}

export function BranchProvider({ children }: { children: ReactNode }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const [branches, setBranches] = useState<Branch[]>([]);
  const [firms, setFirms] = useState<Firm[]>([]);
  const [selectedBranch, setSelectedBranchState] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/branches")
      .then((r) => r.json())
      .then((data: { branches: Branch[]; firms: Firm[] }) => {
        setBranches(data.branches);
        setFirms(data.firms);

        const urlBranch = searchParams.get("branch");
        const match = data.branches.find((b) => b.id === urlBranch);
        if (match) {
          setSelectedBranchState(match.id);
        } else if (data.branches.length > 0) {
          setSelectedBranchState(data.branches[0].id);
        }
        setLoading(false);
      });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!selectedBranch) return;
    const urlBranch = searchParams.get("branch");
    if (urlBranch !== selectedBranch) {
      const params = new URLSearchParams(searchParams.toString());
      params.set("branch", selectedBranch);
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    }
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  const setSelectedBranch = useCallback(
    (id: string) => {
      setSelectedBranchState(id);
      const params = new URLSearchParams(searchParams.toString());
      params.set("branch", id);
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [searchParams, router, pathname],
  );

  return (
    <BranchContext.Provider
      value={{ branches, firms, selectedBranch, setSelectedBranch, loading }}
    >
      {children}
    </BranchContext.Provider>
  );
}
