import type { ReactNode } from 'react';

export interface Project {
  id: number;
  title: string;
  coverImg: string;
  usedSkills: string[];
  for: string;
  date: string;
  pageLink: string;
  githubRepoLink: string;
}

export interface Certificate {
  id: number;
  logo: string;
  url: string;
  title: string;
  provider: string;
  issued: string;
  certificationID: string;
  certificateImg: string;
}

/** A skill shows either a react-icon (`skillIcon`) or an image (`skillIconImg`). */
export type Skill =
  | { id: number; skill: string; isImg: false; colorClass: string; skillIcon: ReactNode }
  | { id: number; skill: string; isImg: true; skillIconImg: string };

export interface SocialLink {
  id: number;
  href: string;
  colorClass: string;
  icon: ReactNode;
}

export interface NavItem {
  id: number;
  /** id of the section element this link scrolls to */
  sectionId: string;
  label: string;
}

export type NavClickHandler = (sectionId: string) => void;
