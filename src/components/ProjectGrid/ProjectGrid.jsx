import { ArrowUpRight } from "lucide-react";
import { PROJECTS } from "../../data/projects";
import ProjectShowcase from "./ProjectShowcase";
import "./ProjectGrid.css";

function Card({ project, onOpen }) {
  return (
    <button
      type="button"
      className="pg-case"
      onClick={() => onOpen(project.id)}
      aria-label={"Open case study: " + project.title}
    >
      <span>
        <strong>{project.title}</strong>
        <small>{project.tags.join(" · ")} / {project.status}</small>
      </span>
      <ArrowUpRight size={19} aria-hidden="true" />
    </button>
  );
}

export default function ProjectGrid({ onOpen }) {
  return (
    <div className="pg-wrap">
      <ProjectShowcase />
      <h3 className="pg-case-heading">More case studies</h3>
      <div className="pg-cases">
        {PROJECTS.map((project) => <Card key={project.id} project={project} onOpen={onOpen} />)}
      </div>
    </div>
  );
}
