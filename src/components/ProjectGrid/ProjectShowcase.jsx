import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Maximize2, X } from "lucide-react";

const HIGHLIGHTS = [
  {
    title: "Bengaluru TransitConnect",
    label: "TransitConnect",
    category: "Route planning",
    description: "Compare BMTC bus and Namma Metro journeys by travel time, fare or number of transfers. The planner also accounts for walking between stops.",
    stack: ["React", "Spring Boot", "MySQL"],
    repo: "Bengaluru-TransitConnect",
    image: "/projects/transit.jpg",
    alt: "TransitConnect journey planner with a route mapped across Bengaluru",
  },
  {
    title: "Bengaluru traffic analysis",
    label: "Traffic analysis",
    category: "Data science",
    description: "I analyzed 93,744 hourly traffic profiles to find when Bengaluru gets congested. Average congestion reached 20.4% at 7 PM, with a clear gap between weekdays and weekends.",
    stack: ["Python", "Statistics", "Data visualization"],
    repo: "Analysis-of-Traffic-Congestion-in-Bengaluru",
    image: "/projects/traffic.png",
    alt: "Heatmap of Bengaluru congestion by weekday and hour, with the highest values in the evening",
  },
  {
    title: "ElectroStore",
    label: "ElectroStore",
    category: "Retail software",
    description: "An admin portal for an electronics store. Staff can check stock, manage orders, generate GST invoices and follow sales from one dashboard.",
    stack: ["Angular", "Spring Boot", "MySQL"],
    repo: "electrostore-admin-portal",
    image: "/projects/electrostore.png",
    alt: "ElectroStore product artwork with a laptop, headphones, phone and watch",
    artwork: true,
  },
];

function tilt(event) {
  if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const stage = event.currentTarget;
  const bounds = stage.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width - 0.5;
  const y = (event.clientY - bounds.top) / bounds.height - 0.5;
  stage.style.setProperty("--tilt-y", x * 24 + "deg");
  stage.style.setProperty("--tilt-x", -y * 12 + "deg");
}

function resetTilt(event) {
  event.currentTarget.style.removeProperty("--tilt-y");
  event.currentTarget.style.removeProperty("--tilt-x");
}

export default function ProjectShowcase() {
  const [index, setIndex] = useState(0);
  const dialog = useRef(null);
  const item = HIGHLIGHTS[index];
  const change = (step) => setIndex((i) => (i + step + HIGHLIGHTS.length) % HIGHLIGHTS.length);
  const preview = () => dialog.current.showModal();

  return (
    <div className="pg-show" role="region" aria-label="Featured GitHub projects">
      <div className="pg-feature">
        <div className="pg-details">
          <div aria-live="polite" aria-atomic="true">
            <div className="pg-kicker">0{index + 1} / {item.category}</div>
            <h3>{item.title}</h3>
            <p>{item.description}</p>
            <ul>{item.stack.map((tech) => <li key={tech}>{tech}</li>)}</ul>
          </div>
          <div className="pg-actions">
            <a href={"https://github.com/abdulsalam025/" + item.repo} target="_blank" rel="noopener noreferrer">
              View on GitHub <ArrowUpRight size={17} aria-hidden="true" />
            </a>
            <button type="button" onClick={preview}><Maximize2 size={15} aria-hidden="true" /> Preview</button>
          </div>
        </div>
        <button
          className="pg-stage"
          type="button"
          aria-label={"Enlarge " + item.title + " preview"}
          onPointerMove={tilt}
          onPointerLeave={resetTilt}
          onClick={preview}
        >
          <span className={item.artwork ? "pg-product" : "pg-laptop"}>
            <img key={item.repo} src={item.image} alt={item.alt} loading="lazy" decoding="async" />
            {!item.artwork && <span className="pg-keyboard" />}
          </span>
        </button>
      </div>
      <div className="pg-switch">
        <button type="button" onClick={() => change(-1)} aria-label="Previous project"><ArrowLeft size={19} /></button>
        {HIGHLIGHTS.map((entry, i) => (
          <button type="button" key={entry.repo} aria-label={entry.title} aria-pressed={index === i} onClick={() => setIndex(i)}>
            <span className="pg-index">0{i + 1}</span>
            <span className="pg-name">{entry.label}</span>
          </button>
        ))}
        <button type="button" onClick={() => change(1)} aria-label="Next project"><ArrowRight size={19} /></button>
      </div>
      <dialog
        ref={dialog}
        className="pg-dialog"
        aria-label={item.title + " preview"}
        onClick={(event) => { if (event.target === dialog.current) dialog.current.close(); }}
      >
        <div>
          <header>
            <strong>{item.title}</strong>
            <button type="button" aria-label="Close preview" onClick={() => dialog.current.close()}><X size={20} /></button>
          </header>
          <img src={item.image} alt={item.alt} loading="lazy" />
        </div>
      </dialog>
    </div>
  );
}
