import './Navbar.scss';
import { useState, useEffect, useSyncExternalStore } from 'react';
import { NavItems, Sidebar } from '../index';
import listItemData from '../../data/listItemData';

const DESKTOP_QUERY = '(min-width: 768px)';
// Distance from the top of the viewport at which a section counts as "current".
const ACTIVE_OFFSET = 90;
// Height of the fixed desktop navbar, so a section isn't hidden under it after scrolling.
const DESKTOP_NAV_HEIGHT = 88;

function subscribeDesktop(onChange: () => void) {
  const mql = window.matchMedia(DESKTOP_QUERY);
  mql.addEventListener('change', onChange);
  return () => mql.removeEventListener('change', onChange);
}

const getIsDesktop = () => window.matchMedia(DESKTOP_QUERY).matches;

const Navbar = () => {
  const isDesktop = useSyncExternalStore(subscribeDesktop, getIsDesktop);
  const [isPassed, setIsPassed] = useState(false);
  const [activeId, setActiveId] = useState(listItemData[0].sectionId);

  useEffect(() => {
    const handleScroll = () => {
      const scrollPosition = document.documentElement.scrollTop;
      // Give the navbar a background once the page has scrolled past 200px.
      setIsPassed(scrollPosition >= 200);

      // Highlight the link of the section currently at the top of the viewport.
      const position = scrollPosition + ACTIVE_OFFSET;
      for (const { sectionId } of listItemData) {
        const section = document.getElementById(sectionId);
        if (
          section &&
          position >= section.offsetTop &&
          position < section.offsetTop + section.offsetHeight
        ) {
          setActiveId(sectionId);
          break;
        }
      }
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Smoothly scroll to the section related to the clicked link.
  const scrollToSection = (sectionId: string) => {
    const targetSection = document.getElementById(sectionId);
    if (!targetSection) return;
    setActiveId(sectionId);
    window.scrollBy({
      top: targetSection.getBoundingClientRect().y - (isDesktop ? DESKTOP_NAV_HEIGHT : 0),
      behavior: 'smooth',
    });
  };

  return (
    <nav
      className={`navbar navbar-expand-md fixed-top pt-0 pt-md-2 ${
        isDesktop && isPassed ? 'noTransparrent' : ''
      }`}
    >
      <div className="container-fluid justify-content-md-center justify-content-end">
        {isDesktop ? (
          <NavItems activeId={activeId} onNavigate={scrollToSection} />
        ) : (
          <Sidebar activeId={activeId} onNavigate={scrollToSection} />
        )}
      </div>
    </nav>
  );
};

export default Navbar;
