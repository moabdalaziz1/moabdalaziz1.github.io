import { NotFoundContent } from '../components/NotFoundContent';

export function meta() {
  return [{ title: 'Page not found — Mohamed Abdulaziz' }, { name: 'robots', content: 'noindex' }];
}

export default function NotFound() {
  return <NotFoundContent />;
}
