import './App.scss';
import { useState, useEffect } from 'react';
import { motion, useScroll, useSpring } from 'motion/react';
import { UpButton, Navbar, Loader } from './components/index';
import { Header, Certificates, Skills, Portfolio, Contact } from './sections/index';
import { LoadMoreContext, AnimateContext } from './Contexts/Context';
import type { AnimationProps, VisibleCounts } from './Contexts/Context';

// Shared motion props for the cards; defined once so the context value is stable.
const animation: AnimationProps = {
  initial: { opacity: 0, y: '-200px' },
  initialSecondary: { opacity: 0, y: '200px' },
  whileInView: { opacity: 1, y: '0' },
  transition: { duration: 1 },
};

const App = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001,
  });

  // How many certificates/projects are visible before "explore more".
  const [next, setNext] = useState<VisibleCounts>({
    certificates: 2,
    projects: 3,
  });

  // Show the loader for 2 seconds on first load.
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 2000);
    return () => clearTimeout(timer);
  }, []);

  if (loading) return <Loader />;

  return (
    <>
      <motion.div className="progress-bar" style={{ scaleX }} />
      <div className="text-center">
        <UpButton />
        <LoadMoreContext value={{ next, setNext }}>
          <AnimateContext value={animation}>
            <Navbar />
            <Header />
            <Certificates />
            <Skills />
            <Portfolio />
            <Contact />
          </AnimateContext>
        </LoadMoreContext>
      </div>
    </>
  );
};

export default App;
