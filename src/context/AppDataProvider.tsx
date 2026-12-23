"use client";

import { createContext, useContext, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { seed } from "@/lib/seed";
import { applyOverrides } from "@/lib/store/overrides";
import { browserStorage, createDataStore, type DataStore, type StorageLike, type StoreSnapshot } from "@/lib/store/data-store";
import type { Dataset } from "@/types/domain";

export interface AppData extends Omit<StoreSnapshot, "overrides"> {
  /** Seed with local edits applied. Every screen derives its values from this. */
  dataset: Dataset;
  updateWorkOrderStatus: DataStore["updateWorkOrderStatus"];
  acknowledgeAlert: DataStore["acknowledgeAlert"];
  resetDemoData: DataStore["resetDemoData"];
  dismissNotice: DataStore["dismissNotice"];
}

const AppDataContext = createContext<AppData | null>(null);

interface AppDataProviderProps {
  children: ReactNode;
  /** Test hook: a different dataset or storage. */
  dataset?: Dataset;
  storage?: () => StorageLike | null;
}

export function AppDataProvider({ children, dataset: base = seed, storage = browserStorage }: AppDataProviderProps) {
  const [store] = useState(() => createDataStore(base, storage));
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
  const dataset = useMemo(() => applyOverrides(base, snapshot.overrides), [base, snapshot.overrides]);

  const value = useMemo<AppData>(
    () => ({
      dataset,
      hydrated: snapshot.hydrated,
      storage: snapshot.storage,
      notice: snapshot.notice,
      updateWorkOrderStatus: store.updateWorkOrderStatus,
      acknowledgeAlert: store.acknowledgeAlert,
      resetDemoData: store.resetDemoData,
      dismissNotice: store.dismissNotice,
    }),
    [dataset, snapshot.hydrated, snapshot.storage, snapshot.notice, store],
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppData {
  const value = useContext(AppDataContext);
  if (!value) throw new Error("useAppData must be used inside <AppDataProvider>.");
  return value;
}
