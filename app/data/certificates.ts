import claudeAcademy from '../assets/images/certificates/claude-academy-logo.png';
import claudeCode101 from '../assets/images/certificates/claude-code-101.webp';
import coursera from '../assets/images/certificates/coursera-logo.webp';
import hsoub from '../assets/images/certificates/hsoub-logo.png';
import hsoubCertificate from '../assets/images/certificates/hsoub.webp';
import reactBasics from '../assets/images/certificates/react-basics.webp';
import advancedReact from '../assets/images/certificates/advanced-react.webp';
import versionControl from '../assets/images/certificates/version-control.webp';

export interface Certificate {
  title: string;
  provider: string;
  issued: string;
  credentialId: string;
  url: string;
  logo: string;
  image: string;
}

export const certificates: Certificate[] = [
  {
    title: 'Claude Code 101',
    provider: 'Anthropic · Claude Academy',
    issued: 'Dec 2026',
    credentialId: '7b407537f374ea35364dd26118c483ae',
    url: 'https://academy.claude.com/verify/7b407537f374ea35364dd26118c483ae',
    logo: claudeAcademy,
    image: claudeCode101,
  },
  {
    title: 'Advanced React',
    provider: 'Meta · Coursera',
    issued: 'Jan 2023',
    credentialId: 'CT6U2TGP6RUV',
    url: 'https://www.coursera.org/account/accomplishments/certificate/CT6U2TGP6RUV',
    logo: coursera,
    image: advancedReact,
  },
  {
    title: 'React Basics',
    provider: 'Meta · Coursera',
    issued: 'Jan 2023',
    credentialId: 'JQ9Z4T66CGSM',
    url: 'https://www.coursera.org/account/accomplishments/certificate/JQ9Z4T66CGSM',
    logo: coursera,
    image: reactBasics,
  },
  {
    title: 'Version Control',
    provider: 'Meta · Coursera',
    issued: 'Feb 2023',
    credentialId: '8QTNHSP2ZDSS',
    url: 'https://www.coursera.org/account/accomplishments/certificate/8QTNHSP2ZDSS',
    logo: coursera,
    image: versionControl,
  },
  {
    title: 'Front-End Web Development',
    provider: 'Hsoub Academy',
    issued: 'Aug 2022',
    credentialId: 'Y5GMRA8BR7PJ70Z2XFB6I2H2',
    url: 'https://academy.hsoub.com/certificate/Y5GMRA8BR7PJ70Z2XFB6I2H2.pdf',
    logo: hsoub,
    image: hsoubCertificate,
  },
];
