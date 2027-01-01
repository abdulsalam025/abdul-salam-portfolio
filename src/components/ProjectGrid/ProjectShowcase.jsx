import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft, ArrowRight, ArrowUpRight, ChartNoAxesCombined, Code2, Expand,
  Globe, GraduationCap, Maximize2, Minimize2, Rotate3d, Route, ShoppingBag, X,
} from "lucide-react";
import ProjectLaptop from "./ProjectLaptop";

const HIGHLIGHTS = [
  {
    title: "ElectroStore",
    label: "ElectroStore",
    shortLabel: "Store",
    icon: ShoppingBag,
    category: "E-commerce",
    description: "An admin portal for managing inventory, orders and GST invoices. The analytics dashboard tracks monthly sales, order status and best-selling products.",
    stack: ["Angular", "Spring Boot", "MySQL"],
    repo: "electrostore-admin-portal",
    accent: "#a28bff",
    note: "ElectroStore admin portal · Sample orders",
    views: [
      { title: "Reports & Analytics", image: "/projects/electrostore.png", poster: "/projects/electrostore-3d.webp", alt: "ElectroStore sales charts, order status and product revenue" },
      { title: "Admin dashboard", image: "/projects/dashboard.png", poster: "/projects/dashboard-3d.webp", alt: "ElectroStore admin dashboard with sales trends and fulfillment totals" },
    ],
  },
  {
    title: "Darul Uloom Qadria",
    label: "Madarsa",
    icon: GraduationCap,
    category: "Madarsa website",
    description: "I built this site for a madarsa in Alipatti Sharif, Nepal. Families can explore the curriculum and apply for admission in English, Urdu or Arabic.",
    stack: ["JavaScript", "Canvas", "RTL layouts"],
    website: "https://qadria-alipatti.pleasanttangerine16.chatgpt.site/",
    accent: "#3ad6a3",
    note: "Darul Uloom Qadria Misbahul Muslemin · Alipatti Sharif, Nepal",
    views: [
      { title: "Home in English", image: "/projects/madarsa.jpg", poster: "/projects/madarsa-3d.webp", alt: "Darul Uloom Qadria’s English homepage with a photo of the campus entrance" },
      { title: "Curriculum in Urdu", image: "/projects/madarsa-urdu.jpg", poster: "/projects/madarsa-urdu-3d.webp", alt: "Right-to-left Urdu curriculum with an illustrated open book and a list of subjects" },
    ],
  },
  {
    title: "Bengaluru TransitConnect",
    label: "TransitConnect",
    shortLabel: "Transit",
    icon: Route,
    category: "Route planning",
    description: "Compare bus and metro journeys across Bengaluru by time, fare or transfers. SQL views highlight popular routes and the connections between stops.",
    stack: ["React", "Spring Boot", "MySQL"],
    repo: "Bengaluru-TransitConnect",
    accent: "#43cdff",
    note: "TransitConnect · Sample journeys",
    views: [
      { title: "Journey planner", image: "/projects/transit.jpg", poster: "/projects/transit-3d.webp", alt: "A bus and metro journey mapped across Bengaluru" },
      { title: "SQL Analytics", image: "/projects/analytics.png", poster: "/projects/analytics-3d.webp", alt: "TransitConnect corridor demand and public transport mode share" },
    ],
  },
  {
    title: "Bengaluru traffic analysis",
    label: "Traffic analysis",
    shortLabel: "Traffic",
    icon: ChartNoAxesCombined,
    category: "Data science",
    description: "I analyzed 93,744 hourly traffic profiles to find when Bengaluru gets congested. Average congestion reached 20.4% at 7 PM.",
    stack: ["Python", "Statistics", "Data visualization"],
    repo: "Analysis-of-Traffic-Congestion-in-Bengaluru",
    accent: "#ff9472",
    note: "Bengaluru traffic study · Python analysis",
    views: [
      { title: "Weekly heatmap", image: "/projects/traffic.png", poster: "/projects/traffic-3d.webp", alt: "Congestion by day and hour, peaking in the evenings" },
      { title: "Hourly analysis", image: "/projects/hourly.png", poster: "/projects/hourly-3d.webp", alt: "Bengaluru congestion levels by hour" },
    ],
  },
];

function ScreenSwitcher({ item, view, onChange }) {
  return (
    <div className="pg-views" role="group" aria-label="Project screens">
      {item.views.map((v, i) => (
        <button key={v.image} type="button" aria-pressed={i === view} onClick={() => onChange(i)}>
          {v.title}
        </button>
      ))}
    </div>
  );
}

function Gallery({ item, view, onChange, onClose }) {
  const dialog = useRef(null);
  const [zoom, setZoom] = useState(false);
  const current = item.views[view];
  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    return () => el.close();
  }, []);

  function choose(index) {
    setZoom(false);
    onChange(index);
  }
  return (
    <dialog
      ref={dialog}
      className="pg-dialog"
      aria-label={item.title + " gallery"}
      onCancel={onClose}
      onClick={(e) => { if (e.target === dialog.current) onClose(); }}
      onKeyDown={(e) => {
        if (!zoom && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
          e.preventDefault();
          choose(1 - view);
        }
      }}
    >
      <div>
        <div className="pg-bar">
          <strong>{item.title}</strong>
          <button type="button" aria-label={zoom ? "Fit to window" : "Zoom in"} onClick={() => setZoom(!zoom)}>
            {zoom ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
          </button>
          <button type="button" aria-label="Close preview" onClick={onClose}><X size={21} /></button>
        </div>
        <div className="pg-photo" data-zoom={zoom} key={current.image}>
          <img src={current.image} alt={current.alt} onClick={() => setZoom(!zoom)} />
        </div>
        <div className="pg-caption">
          <ScreenSwitcher item={item} view={view} onChange={choose} />
          <small>{item.note}</small>
        </div>
      </div>
    </dialog>
  );
}

export default function ProjectShowcase() {
  const [index, setIndex] = useState(0);
  const [view, setView] = useState(0);
  const [open, setOpen] = useState(false);
  const item = HIGHLIGHTS[index];
  const preview = () => setOpen(true);
  const change = (n) => {
    setIndex((n + HIGHLIGHTS.length) % HIGHLIGHTS.length);
    setView(0);
  };
  return (
    <div className="pg-show" role="region" aria-label="Featured projects" style={{ "--pg-hue": item.accent }}>
      <div className="pg-feature">
        <div className="pg-details">
          <div aria-live="polite" aria-atomic="true" key={item.title}>
            <div className="pg-kicker"><span>0{index + 1}</span>{item.category}</div>
            <h3>{item.title}</h3>
            <p>{item.description}</p>
            <ul>{item.stack.map((tech) => <li key={tech}>{tech}</li>)}</ul>
          </div>
          <div className="pg-actions">
            <button type="button" onClick={preview}><Expand size={16} /> Preview</button>
            <a href={item.website ?? "https://github.com/abdulsalam025/" + item.repo} target="_blank" rel="noopener noreferrer">
              {item.website ? <Globe size={17} /> : <Code2 size={17} />}
              {item.website ? "Visit website" : "GitHub"} <ArrowUpRight size={15} />
            </a>
          </div>
        </div>
        <div className="pg-studio">
          <ProjectLaptop screen={item.views[view]} accent={item.accent} preview={preview} />
          <div className="pg-hint"><Rotate3d size={15} /> Drag to rotate</div>
          <ScreenSwitcher item={item} view={view} onChange={setView} />
        </div>
      </div>
      <div className="pg-switch" role="group" aria-label="Select a project">
        <button type="button" onClick={() => change(index - 1)} aria-label="Previous project"><ArrowLeft size={19} /></button>
        {HIGHLIGHTS.map(({ title, label, shortLabel, icon: Icon }, i) => (
          <button type="button" key={title} aria-label={label} title={title} aria-pressed={index === i} onClick={() => change(i)}>
            <Icon size={18} />
            <span>{label}</span>
            <span className="pg-short">{shortLabel ?? label}</span>
          </button>
        ))}
        <button type="button" onClick={() => change(index + 1)} aria-label="Next project"><ArrowRight size={19} /></button>
      </div>
      {open && <Gallery item={item} view={view} onChange={setView} onClose={() => setOpen(false)} />}
    </div>
  );
}
