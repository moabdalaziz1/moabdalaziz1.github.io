import { createContext, useContext } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { TargetAndTransition, Transition } from 'motion/react';

export interface VisibleCounts {
  certificates: number;
  projects: number;
}

interface LoadMoreValue {
  next: VisibleCounts;
  setNext: Dispatch<SetStateAction<VisibleCounts>>;
}

export interface AnimationProps {
  initial: TargetAndTransition;
  initialSecondary: TargetAndTransition;
  whileInView: TargetAndTransition;
  transition: Transition;
}

export const LoadMoreContext = createContext<LoadMoreValue | null>(null);
export const AnimateContext = createContext<AnimationProps | null>(null);

export function useLoadMore(): LoadMoreValue {
  const value = useContext(LoadMoreContext);
  if (!value) throw new Error('useLoadMore must be used inside <LoadMoreContext>');
  return value;
}

export function useAnimate(): AnimationProps {
  const value = useContext(AnimateContext);
  if (!value) throw new Error('useAnimate must be used inside <AnimateContext>');
  return value;
}
