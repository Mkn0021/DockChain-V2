"use client";

import { useEffect } from "react";

interface GuardState {
  dirtyForms: number;
  pendingConfirmation?: {
    onConfirm: () => void;
  };
  approvedLink?: HTMLAnchorElement;
  skipNextPopState: boolean;
  guardedUrl: string;
  guardedState: unknown;
}

const guard: GuardState = {
  dirtyForms: 0,
  skipNextPopState: false,
  guardedUrl: "",
  guardedState: undefined,
};
const listeners = new Set<() => void>();

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeToLeaveConfirmation(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function isLeaveConfirmationOpen() {
  return guard.pendingConfirmation !== undefined;
}

export function resolveLeaveConfirmation(confirmed: boolean) {
  const pending = guard.pendingConfirmation;
  if (!pending) {
    return;
  }

  guard.pendingConfirmation = undefined;
  notifyListeners();
  if (confirmed) {
    pending.onConfirm();
  }
}

export function confirmLeave(onConfirm: () => void) {
  if (guard.dirtyForms === 0) {
    onConfirm();
    return;
  }
  if (guard.pendingConfirmation) {
    return;
  }
  guard.pendingConfirmation = { onConfirm };
  notifyListeners();
}

function handleUnload(event: BeforeUnloadEvent) {
  event.preventDefault();
  event.returnValue = "";
}

function handleClick(event: MouseEvent) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey) {
    return;
  }
  const { target } = event;
  if (!(target instanceof Element)) {
    return;
  }
  const link = target.closest("a[href]");
  if (!(link instanceof HTMLAnchorElement)) {
    return;
  }
  if (link === guard.approvedLink) {
    guard.approvedLink = undefined;
    return;
  }
  if (link.target === "_blank") {
    return;
  }
  const url = new URL(link.href);
  if (
    url.origin !== window.location.origin ||
    url.pathname === window.location.pathname ||
    link.hasAttribute("download")
  ) {
    return;
  }

  event.preventDefault();
  event.stopImmediatePropagation();
  confirmLeave(() => {
    if (link.isConnected) {
      guard.approvedLink = link;
      link.click();
    }
  });
}

function handlePopState(event: PopStateEvent) {
  if (guard.skipNextPopState) {
    guard.skipNextPopState = false;
    return;
  }
  if (guard.dirtyForms === 0) {
    return;
  }

  event.stopImmediatePropagation();
  window.history.pushState(guard.guardedState, "", guard.guardedUrl);
  confirmLeave(() => {
    guard.skipNextPopState = true;
    window.history.go(-2);
  });
}

function enableGuard() {
  guard.guardedUrl = window.location.href;
  guard.guardedState = window.history.state;
  window.addEventListener("beforeunload", handleUnload);
  window.addEventListener("popstate", handlePopState, true);
  document.addEventListener("click", handleClick, true);
}

function disableGuard() {
  window.removeEventListener("beforeunload", handleUnload);
  window.removeEventListener("popstate", handlePopState, true);
  document.removeEventListener("click", handleClick, true);
  resolveLeaveConfirmation(false);
}

export function useUnsavedChanges(isDirty: boolean) {
  useEffect(() => {
    if (!isDirty) {
      return;
    }

    if (guard.dirtyForms === 0) {
      enableGuard();
    }
    guard.dirtyForms += 1;

    return () => {
      guard.dirtyForms -= 1;
      if (guard.dirtyForms === 0) {
        disableGuard();
      }
    };
  }, [isDirty]);
}
