"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { projectElementId } from "../../lib/portfolioChat";
import projectData from "../data/project.json";
import type { ProjectData } from "../types/projectPage";
import styles from "./WorkIndex.module.css";

const notes: Record<string, { label?: string; summary: string; captions?: string[] }> = {
  "The Daily Supply": {
    summary: "A storefront and a shopping assistant share one bag. Ask for two items in chat, then review the order at checkout.",
  },
  "JobBuddy": {
    summary: "A job tracker that reads application updates from Gmail and matches a profile to openings across 74 companies.",
    captions: ["Role discovery and profile matching", "Application dashboard", "Application tracker", "Company directory on mobile"],
  },
  "Vortex AI": {
    summary: "Ask questions about a PDF. Vortex finds relevant passages with vector search and uses them to answer in chat.",
    captions: ["Conversation about an uploaded document", "Starting a conversation", "Document upload", "Empty document library", "Vortex AI home", "Sign-in screen"],
  },
  "Cloud PMS - OPERA Cloud": {
    label: "OPERA Cloud PMS",
    summary: "I built booking and availability workflows and reusable screens for Oracle’s property management software.",
    captions: ["Hotel operations dashboard", "Arrivals, departures and guest status"],
  },
  "Online Video, Audio & PDF Editor": {
    label: "Video, audio & PDF editor",
    summary: "More than 20 media tools run directly in the browser, so files stay on the device during editing.",
    captions: ["Video editor and timeline", "MP4 compression", "Browser-based media tools"],
  },
  "Policy Compliance System": {
    summary: "A policy workspace where teams can write, review and approve changes while keeping a record of every version.",
    captions: ["Policy templates", "New template fields", "Editing a policy template", "Template library", "Policy register", "Updating a policy"],
  },
  "Order Management System": {
    summary: "An order and inventory system with separate workflows for sales, shipping and warehouse teams.",
    captions: ["Navigation and team overview", "Order management home", "Staff chat", "Product catalog", "Sign-in by role"],
  },
};

const priority = new Map(Object.keys(notes).map((title, i) => [title, i]));
const rank = (project: ProjectData) => priority.get(project.title) ?? priority.size;
const projects: ProjectData[] = [...projectData.data].sort((a, b) => rank(a) - rank(b));
const number = (value: number) => String(value).padStart(2, "0");
const asset = (file: string) => `/resources/images/projects/${file}`;
const label = (project: ProjectData) => notes[project.title]?.label ?? project.title;

function Arrow({ direction }: { direction: "left" | "right" | "up-right" | "down" }) {
  return (
    <svg aria-hidden="true" data-direction={direction} width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path d="M2 10h15m-6.5-6.5L17 10l-6.5 6.5" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function Screenshot({ file, alt }: { file: string; alt: string }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <Image
      fill
      src={asset(file)}
      sizes="(max-width: 900px) 94vw, 50vw"
      alt={alt}
      className={styles.shot}
      data-ready={loaded}
      onLoad={() => setLoaded(true)}
    />
  );
}

export default function WorkIndex() {
  const [selection, setSelection] = useState({ index: 0, slide: 0, previous: "" });
  const { index, slide, previous } = selection;
  const project = projects[index];
  const file = project.projectImages[slide];
  const count = project.projectImages.length;
  const info = notes[project.title];
  const caption = project.imageCaptions?.[slide] ?? info?.captions?.[slide] ?? `Preview ${slide + 1}`;
  const hover = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelHover = useCallback(() => {
    if (hover.current !== null) clearTimeout(hover.current);
    hover.current = null;
  }, []);

  const select = useCallback((next: number) => {
    cancelHover();
    setSelection(old => old.index === next ? old : {
      index: next, slide: 0, previous: projects[old.index].projectImages[old.slide],
    });
  }, [cancelHover]);

  function step(offset: number) {
    setSelection({ index, slide: (slide + count + offset) % count, previous: file });
  }

  useEffect(() => {
    function followHash() {
      const target = projects.findIndex(item => projectElementId(item.title) === window.location.hash.slice(1));
      if (target !== -1) select(target);
    }
    followHash();
    window.addEventListener("hashchange", followHash);
    return () => {
      cancelHover();
      window.removeEventListener("hashchange", followHash);
    };
  }, [cancelHover, select]);

  return (
    <div className={styles.work}>
      {/* Chat focuses the project ID and scrolls it to the top. Keep these targets
          aligned with the whole gallery, even when the list becomes a select. */}
      {projects.map((item, i) => (
        <span
          key={item.title}
          id={projectElementId(item.title)}
          role="group"
          aria-label={item.title}
          tabIndex={-1}
          className={styles.target}
          onFocus={() => select(i)}
        />
      ))}

      <div className={styles.list} role="tablist" aria-label="Projects" aria-orientation="vertical">
        {projects.map((item, i) => (
          <button
            key={item.title}
            type="button"
            role="tab"
            tabIndex={index === i ? 0 : -1}
            aria-selected={index === i}
            aria-controls="work-preview"
            onClick={() => select(i)}
            onFocus={() => select(i)}
            onKeyDown={event => {
              const total = projects.length;
              const destinations: Record<string, number> = {
                ArrowUp: (i + total - 1) % total, ArrowDown: (i + 1) % total, Home: 0, End: total - 1,
              };
              const next = destinations[event.key];
              if (next === undefined) return;
              event.preventDefault();
              event.currentTarget.parentElement?.querySelectorAll("button")[next].focus();
            }}
            onPointerMove={event => {
              // Avoid changing projects while scrolling or crossing the list to reach the gallery.
              if (event.pointerType === "mouse" && i !== index && hover.current === null) {
                hover.current = setTimeout(() => select(i), 80);
              }
            }}
            onPointerLeave={cancelHover}
          >
            <span className={styles.number} aria-hidden="true">{number(i + 1)}</span>
            <span>{label(item)}</span>
            <Arrow direction="right" />
          </button>
        ))}
      </div>

      <div className={styles.picker}>
        <span className={styles.number} aria-hidden="true">{number(index + 1)}</span>
        <select
          aria-label="Choose project"
          aria-controls="work-preview"
          value={index}
          onChange={event => select(Number(event.target.value))}
        >
          {projects.map((item, i) => <option key={item.title} value={i}>{label(item)}</option>)}
        </select>
        <Arrow direction="down" />
      </div>

      <div className={styles.preview} id="work-preview" role="tabpanel" aria-label={project.title}>
        <a
          className={styles.stage}
          href={asset(file)}
          target="_blank"
          rel="noreferrer"
          aria-label={`Open full-size image ${slide + 1} for ${project.title}`}
        >
          {previous && <Screenshot key={previous} file={previous} alt="" />}
          <Screenshot key={file} file={file} alt={`${project.title}: ${caption}`} />
          <span className={styles.expand}><Arrow direction="up-right" /></span>
        </a>

        <div className={styles.galleryBar}>
          <span className={styles.count}>{number(slide + 1)} / {number(count)}</span>
          <span className={styles.caption} aria-live="polite" aria-atomic="true">{caption}</span>
          <div className={styles.controls}>
            <button type="button" onClick={() => step(-1)} aria-label={`Previous image for ${project.title}`}>
              <Arrow direction="left" />
            </button>
            <button type="button" onClick={() => step(1)} aria-label={`Next image for ${project.title}`}>
              <Arrow direction="right" />
            </button>
          </div>
        </div>

        <div className={styles.summary}>
          {projects.map((item, i) => (
            <p key={item.title} aria-hidden={i !== index}>{notes[item.title]?.summary ?? item.description}</p>
          ))}
        </div>
        <div className={styles.links}>
          <p className={styles.technologies}>{project.technologies.join(" · ")}</p>
          <a href={project.url} target="_blank" rel="noreferrer" aria-label={`View project: ${project.title}`}>
            View project <Arrow direction="up-right" />
          </a>
        </div>
      </div>
    </div>
  );
}
