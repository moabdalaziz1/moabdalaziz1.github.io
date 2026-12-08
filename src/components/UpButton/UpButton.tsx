import { useEffect, useState } from 'react';
import './UpButton.scss';
import { MdExpandLess } from 'react-icons/md';

const UpButton = () => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsVisible(window.scrollY >= 500);
    handleScroll();
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const goUp = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  return (
    <button
      type="button"
      aria-label="Back to top"
      className={`up ${isVisible ? 'show-btn' : 'hide-btn'}`}
      onClick={goUp}
    >
      <MdExpandLess size={30} />
    </button>
  );
};

export default UpButton;
