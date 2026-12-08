import { FiGithub, FiLinkedin, FiMail } from 'react-icons/fi';
import { site } from '../data/site';

export const socialLinks = [
  { href: site.github, label: 'GitHub', icon: FiGithub },
  { href: site.linkedin, label: 'LinkedIn', icon: FiLinkedin },
  { href: `mailto:${site.email}`, label: 'Email', icon: FiMail },
];
