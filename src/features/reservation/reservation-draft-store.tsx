"use client";

import { createContext, useContext, useState, useSyncExternalStore } from "react";
import type { AvailabilitySlotView, Prefecture, ReservationDraft, StoreSummary } from "~/shared/reservation-types";

const storageKey = "satojay-reservation-draft";

interface DraftContextValue {
  restored: boolean;
  draft: Partial<ReservationDraft>;
  setPrefecture: (prefecture: Prefecture) => void;
  setStore: (store: StoreSummary) => void;
  setSlot: (slot: AvailabilitySlotView) => void;
  updateCustomer: (customer: Pick<ReservationDraft, "customerName" | "customerEmail" | "customerPhone" | "trainingGoal" | "customerNote">) => void;
  clear: () => void;
}

const DraftContext = createContext<DraftContextValue | null>(null);

function createDraftStore() {
  let draft = readStoredDraft();
  const listeners = new Set<() => void>();

  return {
    getSnapshot: () => draft,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    save(next: Partial<ReservationDraft>) {
      draft = next;
      sessionStorage.setItem(storageKey, JSON.stringify(draft));
      listeners.forEach((listener) => listener());
    },
    update(patch: Partial<ReservationDraft>) {
      this.save({ ...draft, ...patch });
    },
  };
}

export function ReservationDraftProvider({ children }: { children: React.ReactNode }) {
  const [store] = useState(createDraftStore);
  // SSR と初回のハイドレーションでは、未復元と空の下書きを区別する。
  const draft = useSyncExternalStore(store.subscribe, store.getSnapshot, () => null);

  const value: DraftContextValue = {
    restored: draft !== null,
    draft: draft ?? {},
    setPrefecture: (prefecture) => store.update({ prefecture, store: undefined, slot: undefined }),
    setStore: (selected) => store.update({ prefecture: selected.prefecture, store: selected, slot: undefined }),
    setSlot: (slot) => store.update({ slot }),
    updateCustomer: (customer) => store.update(customer),
    clear: () => store.save({}),
  };

  return <DraftContext.Provider value={value}>{children}</DraftContext.Provider>;
}

function readStoredDraft(): Partial<ReservationDraft> {
  if (typeof window === "undefined") {
    return {};
  }

  try {
    const stored = window.sessionStorage.getItem(storageKey);
    return stored ? (JSON.parse(stored) as Partial<ReservationDraft>) : {};
  } catch {
    return {};
  }
}

export function useReservationDraft() {
  const context = useContext(DraftContext);
  if (!context) {
    throw new Error("useReservationDraft must be used inside ReservationDraftProvider");
  }
  return context;
}

export function isDraftReadyForForm(
  draft: Partial<ReservationDraft>,
): draft is Pick<ReservationDraft, "prefecture" | "store" | "slot"> & Partial<ReservationDraft> {
  return Boolean(draft.prefecture && draft.store && draft.slot);
}

export function isDraftReadyForConfirm(draft: Partial<ReservationDraft>): draft is ReservationDraft {
  return Boolean(
    draft.prefecture &&
      draft.store &&
      draft.slot &&
      draft.customerName &&
      draft.customerEmail &&
      draft.customerPhone &&
      draft.trainingGoal,
  );
}
