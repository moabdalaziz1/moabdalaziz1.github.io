import "./Project.scss";
import { MainButton, ProjectEye } from "../../components/index";
import { motion } from "motion/react";
import { useAnimate } from "../../Contexts/Context";
import type { Project as ProjectItem } from "../../types";

const Project = ({ item }: { item: ProjectItem }) => {
  const { initialSecondary, whileInView, transition } =
    useAnimate();

  return (
    <motion.div
      initial={initialSecondary}
      whileInView={whileInView}
      transition={transition}
      className="col-lg-4 col-sm-6"
    >
      <div className="project">
        <div className="project-name py-2">{item.title}</div>
        <a
          href={item.pageLink}
          target="_blank"
          rel="noreferrer"
          className="project-img-link"
        >
          <ProjectEye />
          <img src={item.coverImg} className="card-img-top" alt={item.title} />
        </a>
        <div className="project-skills p-3">
          <div className="skills-list">
            {item.usedSkills.map((skill) => (
              <span key={skill}>{skill}</span>
            ))}
          </div>
          <div className="project-Details">
            <p>
              Project Type: <span>{item.for}</span>
            </p>
            <p>
              Completion Date: <span>{item.date}</span>
            </p>
          </div>
        </div>
        <div className="project-btns p-3">
          <MainButton btnLink={item.pageLink}>Demo</MainButton>
          <MainButton btnLink={item.githubRepoLink}>Source Code</MainButton>
        </div>
      </div>
    </motion.div>
  );
};

export default Project;
