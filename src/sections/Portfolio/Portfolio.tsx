
import "./Portfolio.scss";
import { FaThLarge } from "react-icons/fa";
import { SectionTitle, Project, LoadButton } from "../../components/index";

import projectsData from "../../data/projectsData";
import { useLoadMore } from "../../Contexts/Context";

const Portfolio = () => {
  const { next, setNext } = useLoadMore();
  const handleProjects = () =>
    setNext((prevState) => ({
      ...prevState,
      projects: prevState.projects + 3,
    }));

  return (
    <section
      className="portfolio p-md-5 px-3 py-5 main bg-white"
      id="portfolio"
    >
      <SectionTitle title="Projects & Work" icon={<FaThLarge />} />
      <div className="projects row g-4">
        {projectsData.slice(0, next.projects).map((item) => (
          <Project key={item.id} item={item} />
        ))}
      </div>
      {projectsData.length > next.projects && (
        <LoadButton handleClick={handleProjects} />
      )}
    </section>
  );
};

export default Portfolio;
