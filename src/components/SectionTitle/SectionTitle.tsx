import './SectionTitle.scss';
import type { ReactNode } from 'react';

const SectionTitle = ({ icon, title }: { icon: ReactNode; title: string }) => {
  return (
    <div className="section-title pb-4">
      <span className='title-icon'>
        {icon}
      </span>
      <div className='section-title-text'> 
        {title}
        <div className='line'></div>
      </div>
    </div>
  )
}

export default SectionTitle
