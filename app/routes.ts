import { type RouteConfig, index, route } from '@react-router/dev/routes';

export default [
  index('routes/home.tsx'),
  route('work', 'routes/work.tsx'),
  route('work/:slug', 'routes/work-detail.tsx'),
  route('experience', 'routes/experience.tsx'),
  route('about', 'routes/about.tsx'),
  route('contact', 'routes/contact.tsx'),
  // Local test page for his looks and movements; never part of a production build.
  ...(process.env.NODE_ENV === 'production' ? [] : [route('lab/head', 'routes/lab-head.tsx')]),
  route('*', 'routes/not-found.tsx'),
] satisfies RouteConfig;
