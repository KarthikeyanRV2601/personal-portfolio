"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import ThemeSwitcher from "../components/interactibles/themeSwitcher";
import PortfolioChat from "../components/portfolioChat";
import about from "../data/aboutMe.json";
import skills from "../data/skills.json";
import experience from "../data/experience.json";
import resume from "../data/resume.json";
import contact from "../data/contactPage.json";
import ContactPanel from "./ContactPanel";
import WorkIndex from "./WorkIndex";
import Thread from "./Thread";
import s from "./Portfolio.module.css";

const navigation = [
  ["projects", "Work"], ["about", "About"], ["experience", "Experience"],
  ["skills", "Skills"], ["resume", "Résumé"],
];

const outcomes = [
  ["30+", "OPERA Cloud features delivered"],
  ["8+", "Modules using shared UI frameworks"],
  ["~80%", "Less manual work through automation"],
  ["40K+", "Hotels served by OPERA Cloud"],
];

function Mark() {
  return (
    <svg className={s.mark} aria-hidden="true" viewBox="0 0 38 36" fill="none" stroke="currentColor" strokeWidth="2.25">
      <path d="M3 3v30M8 3v30M8 19 25 3M8 26 32 3M13 21l12 12m-8-15 15 15" />
    </svg>
  );
}

function Arrow({ direction = "up" }: {direction?: "up" | "down" | "external"}) {
  return (
    <svg className={s.arrow} aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M10 18V2M3 9l7-7 7 7" transform={`rotate(${direction === "down" ? 180 : direction === "external" ? 45 : 0} 10 10)`} />
    </svg>
  );
}

function IntroNav({ dark, setDark }: {dark: boolean; setDark: (value:boolean)=>void}) {
  const [menu, setMenu] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!menu) return;
    const close = (e: Event) => {
      if (e.target instanceof Node && !header.current?.contains(e.target)) setMenu(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setMenu(false); toggle.current?.focus(); }
    };
    document.addEventListener("keydown", escape);
    document.addEventListener("pointerdown", close);
    document.addEventListener("focusin", close);
    return () => {
      document.removeEventListener("keydown", escape);
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("focusin", close);
    };
  }, [menu]);
  return (
    <header className={s.header} ref={header}>
      <a className={s.brand} href="#home" onClick={() => setMenu(false)}><Mark/>{about.data.name}</a>
      <div className={s.navControls}>
        <ThemeSwitcher darkMode={dark} setDarkMode={setDark} />
        <button className={s.menu} type="button" ref={toggle} aria-expanded={menu} aria-controls="navigation"
          onClick={() => setMenu(!menu)}>{menu ? "Close" : "Menu"} <i aria-hidden="true" /></button>
        <nav className={s.nav} id="navigation" data-open={menu} aria-label="Portfolio">
          {navigation.map(([id,label]) => (
            <a key={id} aria-label={label} href={`#${id}`} onClick={() => setMenu(false)}>
              <span className={s.roll}><span data-label={label}>{label}</span></span>
            </a>
          ))}
          <a href="#contact" onClick={() => setMenu(false)} className={s.touch}>Get in touch <Arrow direction="external"/></a>
        </nav>
      </div>
    </header>
  );
}

function About() {
  const [on, setOn] = useState(true);
  return (
    <section className={s.block} id="about">
      <h2 className={s.title}>About</h2>
      <div className={s.aboutGrid}>
        <div className={s.portrait}>
          <div className={s.screen} id="screen">
            {on ? <Image src="/resources/images/profile/mountain-portrait.png" alt="Karthikeyan in the mountains" fill sizes="215px" /> : <span>Off air</span>}
          </div>
          <div className={s.switches}>
            <span aria-hidden="true" />
            <button type="button" aria-label={on ? "Turn off portrait screen" : "Turn on portrait screen"}
              aria-controls="screen" aria-pressed={on} onClick={() => setOn(!on)}>⏻</button>
          </div>
        </div>
        <div className={s.bio}>
          <p>I’m Karthikeyan, a software engineer at Oracle Hospitality in Hyderabad. I build booking workflows and search tools for hotel teams, from the interfaces they use to the AI agents behind them.</p>
          <p>Outside work, I sketch, make 3D designs, fish and travel.</p>
        </div>
      </div>
    </section>
  );
}

function Background() {
  const education = resume.data.education[0];
  return (
    <>
      <section className={s.block} id="experience">
        <h2 className={s.title}>Experience</h2>
        <dl className={s.outcomes}>
          {outcomes.map(([value,label]) => <div key={value}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
        {experience.data.map((job,index) => (
          <details className={s.row} key={job.start} open={index===0}>
            <summary>
              <span className={s.date}>{job.start.replace(/^(\w{3})\w+ /, "$1 ")} — {job.end.replace(/^(\w{3})\w+ /, "$1 ")}</span>
              <span className={s.role}>{job.position}<small>{job.organization}</small></span>
              <span aria-hidden="true" className={s.plus}/>
            </summary>
            <div className={s.detail}>
              <p>{job.start} – {job.end} · {job.location}</p>
              <ul>{job.responsibilities.map(item => <li key={item}>{item}</li>)}</ul>
            </div>
          </details>
        ))}
      </section>
      <section className={s.block} id="skills">
        <h2 className={s.title}>Skills</h2>
        <div className={s.skillGrid}>
          {skills.categories.map((category,index) => (
            <details className={s.row} key={category.title} open={index===0}>
              <summary><span className={s.role}>{index===0 ? "Agentic AI & retrieval" : category.title}</span><span aria-hidden="true" className={s.plus}/></summary>
              <p className={s.skillItems}>{category.items.join(" · ")}</p>
            </details>
          ))}
        </div>
      </section>
      <section className={s.block} id="resume">
        <div className={s.columnGrid}>
          <div>
            <h2 className={s.title}>Résumé</h2>
            <a className={s.textLink} href="/KarthikeyanRV_Resume.pdf" target="_blank" rel="noreferrer">View PDF <Arrow direction="external"/></a>
          </div>
          <div className={s.qualifications}>
            <h3>Education</h3>
            <p>{education.course}<br/>Amrita Vishwa Vidyapeetham, 2018–2022<br/>{education.score}</p>
            <h3>Certifications & achievements</h3>
            <ul><li>OCI 2025 AI Foundations Associate</li><li>OCI 2025 Certified Generative AI Professional</li><li>Atlassian App Dev Hackathon finalist, top 10 of 2,000+ teams</li></ul>
          </div>
        </div>
      </section>
    </>
  );
}

function Assistant() {
  const widget = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const container = widget.current;
    if (!container) return;
    const observer = new IntersectionObserver(([entry]) => {
      container.toggleAttribute("data-compact", !entry.isIntersecting);
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);
  return <div className={s.widget} ref={widget}><PortfolioChat/></div>;
}

export default function Portfolio() {
  const [dark, setDark] = useState(true);
  return (
    <main className={s.page} id="home" data-theme={dark ? "dark" : "light"}>
      <a className={s.skip} href="#projects">Skip to work</a>
      <div className={s.opening}>
        <IntroNav dark={dark} setDark={setDark}/>
        <section aria-label="Introduction" className={s.hero}>
          <Thread dark={dark}/>
          <div className={s.intro}>
            <h1>Hey, I build<br/>full-stack products<br/>and <em>AI workflows.</em></h1>
            <p className={s.byline}>Software Engineer II at Oracle<span aria-hidden="true"/>Hyderabad, India</p>
          </div>
        </section>
        <div className={s.explore}>
          <a href="#projects"><span><Arrow direction="down"/></span>Selected work</a>
          <Assistant/>
        </div>
      </div>
      <div className={s.content}>
        <section className={s.block} id="projects">
          <h2 className={s.title}>Selected work</h2>
          <WorkIndex/>
        </section>
        <About/>
        <Background/>
        <section id="contact" className={s.block}>
          <div className={s.columnGrid}>
            <div>
              <h2 className={s.title}>Contact</h2>
              <a href={`mailto:${contact.contactEmail}`} className={s.textLink}>{contact.contactEmail} <Arrow direction="external"/></a>
              <div className={s.socials}>
                <a href={about.data.linkedInLink} target="_blank" rel="noreferrer">LinkedIn <Arrow direction="external"/></a>
                <a href="https://github.com/KarthikeyanRV2601" target="_blank" rel="noreferrer">GitHub <Arrow direction="external"/></a>
              </div>
            </div>
            <ContactPanel/>
          </div>
        </section>
        <footer className={s.footer}><span>© {new Date().getFullYear()} {about.data.name}</span><a href="#home">Back to top <Arrow/></a></footer>
      </div>
    </main>
  );
}
