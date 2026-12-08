import './Skill.scss';
import type { Skill as SkillItem } from '../../types';

const Skill = ({ item }: { item: SkillItem }) => (
  <div className="skill">
    <span className="skill-name me-2">{item.skill}</span>
    {item.isImg ? (
      <>
        <span className="skill-icon"></span>
        <span className="icon-img">
          <img src={item.skillIconImg} alt={`${item.skill} logo`} />
        </span>
      </>
    ) : (
      <>
        <span className={`skill-icon ${item.colorClass}`}>{item.skillIcon}</span>
        <span></span>
      </>
    )}
  </div>
);

export default Skill;
