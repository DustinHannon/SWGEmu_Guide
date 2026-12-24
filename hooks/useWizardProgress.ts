"use client";

import { useState, useCallback, useSyncExternalStore } from "react";
import { STEPS } from "@/data/steps";

const STORAGE_KEY = "swgemu-guide-progress";

interface WizardProgress {
  currentStep: number;
  visitedSteps: number[];
}

function loadProgress(): WizardProgress {
  if (typeof window === "undefined") {
    return { currentStep: 0, visitedSteps: [] };
  }
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch {
    // ignore parse errors
  }
  return { currentStep: 0, visitedSteps: [] };
}

function saveProgress(progress: WizardProgress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // ignore storage errors
  }
}

// False on the server and during hydration, true from then on.
const subscribe = () => () => {};
const useMounted = () =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );

export function useWizardProgress() {
  // Saved progress differs from the server's render, so nothing that shows it may render until `mounted`.
  const mounted = useMounted();
  const [currentStep, setCurrentStepState] = useState(
    () => loadProgress().currentStep
  );
  const [visitedSteps, setVisitedSteps] = useState(
    () => loadProgress().visitedSteps
  );

  const setCurrentStep = useCallback(
    (step: number) => {
      setCurrentStepState(step);
      setVisitedSteps((prev) => {
        const updated = prev.includes(step) ? prev : [...prev, step];
        saveProgress({ currentStep: step, visitedSteps: updated });
        return updated;
      });
    },
    []
  );

  const markVisited = useCallback((step: number) => {
    setVisitedSteps((prev) => {
      if (prev.includes(step)) return prev;
      const updated = [...prev, step];
      saveProgress({
        currentStep: step,
        visitedSteps: updated,
      });
      return updated;
    });
  }, []);

  const resetProgress = useCallback(() => {
    setCurrentStepState(0);
    setVisitedSteps([]);
    saveProgress({ currentStep: 0, visitedSteps: [] });
  }, []);

  const getPhaseProgress = useCallback(
    (phaseNumber: number) => {
      const phaseSteps = STEPS.filter((s) => s.phase === phaseNumber);
      const visited = phaseSteps.filter((s) =>
        visitedSteps.includes(STEPS.indexOf(s))
      ).length;
      return { visited, total: phaseSteps.length };
    },
    [visitedSteps]
  );

  return {
    currentStep,
    setCurrentStep,
    visitedSteps,
    markVisited,
    resetProgress,
    mounted,
    getPhaseProgress,
  };
}
