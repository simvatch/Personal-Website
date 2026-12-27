import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./Projects.css";
import actionshot from "./assets/actionshot.png";
import logo from "./assets/logo.png";
import cow from "./assets/special_cow.png";
import jay from "./assets/jay_demo.png";
import fridge from "./assets/fridge_organiser_logo.png";
import beats from "./assets/beats_menu.png";
import studyEasy from "./assets/study_easy.png";
import whiteboard from "./assets/whiteboard.png";
import flipside from "./assets/flipside.png";
import naSelo from "./assets/na_selo.png";
import leftArrow from "./assets/left_arrow.png";
import rightArrow from "./assets/right_arrow.png";

const projects = [
  { 
    title: "Bones and Blades",
    image: actionshot, 
    description: "A 2D action game developed using Pygame, featuring animation, combat systems and enemy behaviour. The game includes real-time input handling, sprite-based animation and collision-driven combat mechanics. Player progression is managed through structured JSON data, enabling persistent storage of stats and quest progression. The project demonstrates a solid understanding of game loops, state management, and data-driven design.", 
    path: "/bones-and-blades"
  },
  {  
    title: "TagIt", 
    image: logo, 
    description: "A mobile app that helps recover lost items using QR codes attached to belongings. Built with React Native and Expo, using expo-camera for scanning and expo-notifications for push alerts. The FastAPI backend serves unique codes from PostgreSQL via asyncpg, with bcrypt hashed passwords, token authorised requests and privacy settings controlling how much of the owner's identity a finder sees. POC focused on tagging school uniforms.",
    path: "/tagit"
  },
  {
    title: "Fridge Organiser",
    image: fridge,
    description: "A full stack web app built around the idea of a smart fridge. Items can be added manually or recognised automatically from a photo using AI image recognition with duplicates grouped and expiry dates tracked. Recipes are generated from the current contents, each with AI generated preview images, cooking steps and a list of missing ingredients while a shopping list is built from items that have run out. Built with a React frontend and a FastAPI backend, using PostgreSQL and JWT authentication over HTTP-only cookies.",
    path: "/fridge-organiser"
  },
  {
    title: "Mooody Weather",
    image: cow, 
    description: "An interactive weather app built with a React frontend and a Python backend which displays real-time weather data through a dynamic, character-based UI. A custom character reacts to conditions in a selected city, with backgrounds that adapt to weather states. This project demonstrates early experience with React Native.", 
    path: "/mooody-weather"
  },
  {
    title: "Beat Battle",
    image: beats,
    description: "A lane based arcade game where monsters advance across four lanes towards a laser line and the player switches lanes to throw a disc at them, losing health for each one that gets through and clearing the level once the score target is met. Built in Godot with GDScript, using area based collision detection, animated sprites and scene driven level selection, pass and fail states.",
    path: "/beat-battle"
  },
  {
    title: "Study Easy",
    image: studyEasy,
    description: "A study planner that turns weekly hour targets into calendar sessions. It reads your calendar to find free time, fits sessions around your availability and writes them back to a calendar of your choice, with anything missed rolled into the following week. Built with Claude, with a React and TypeScript frontend and a FastAPI backend, using PostgreSQL and Google OAuth.",
    path: "/study-easy",
    external: true
  },
  {
    title: "Whiteboard",
    image: whiteboard,
    description: "An endless whiteboard for planning and sketching out ideas, with shapes, connectors, sticky notes, text boxes, freehand drawing and images that can be cropped or clipped to a shape. The same board can also be viewed as a mind map, a to-do list or a week plan, and exported as an image or PDF. Boards are saved to your account after signing in with Google or Microsoft. Built with Claude, with a React and TypeScript frontend using React Flow and a FastAPI backend, using PostgreSQL and session cookies.",
    path: "/whiteboard/",
    external: true
  },
  {
    title: "Flipside",
    image: flipside,
    description: "A flashcard app for making sets by hand or from notes, slides and photos, which AI turns into cards that can be checked and corrected before saving. Sets can be studied as swipeable flashcards, a multiple choice quiz, a typing mode or three games, with progress tracked for each card. Built with Claude, with a React and TypeScript frontend and a FastAPI backend, using PostgreSQL, Google and Microsoft sign-in and Hack Club AI.",
    path: "/flipside/",
    external: true
  },
  {
    title: "Na Selo",
    image: naSelo,
    description: "A 3D village game with a single player storyline and online multiplayer. This was my first major project built with Claude. It uses JavaScript and Three.js, without a game engine. Multiplayer is peer to peer through PeerJS, so friends can join with a code.",
    path: "/na-selo"
  },
  { 
    title: "Jay", 
    image: jay, 
    description: "A Python terminal based assistant built as an early project exploring API integration. It provides tools such as weather lookup, football scores, drawing utilities, plant information and recipes. It acts as a multi-purpose command line helper with different built-in features using external data sources.", 
    path: "/jay"
  },
];

const extendedProjects = [
  projects[projects.length - 1],
  ...projects,
  projects[0],
];

export default function Carousel() {
  const savedIndex = localStorage.getItem("carouselIndex");
  const [index, setIndex] = useState(savedIndex ? Number(savedIndex) : 1);
  const [isAnimating, setIsAnimating] = useState(false);
  const [duration, setDuration] = useState(0.4);

  const prev = () => {
    if (isAnimating) return;
    setDuration(0.4);
    setIsAnimating(true);
    setIndex((i) => i - 1);
  };

  const next = () => {
    if (isAnimating) return;
    setDuration(0.4);
    setIsAnimating(true);
    setIndex((i) => i + 1);
  };

  const handleTransitionEnd = (e) => {
    if (e.target !== e.currentTarget) return;
    if (index === 0) {
      setIsAnimating(false);
      setIndex(projects.length);
    } else if (index === projects.length + 1) {
      setIsAnimating(false);
      setIndex(1);
    }
    setIsAnimating(false);
  };

  useEffect(() => {
    localStorage.setItem("carouselIndex", index);
  }, [index])

  const activeIndex = ((index - 1) % projects.length + projects.length) % projects.length;

  const goTo = (i) => {
    if (isAnimating || i === activeIndex) return;
    setDuration(Math.min(0.45 + Math.abs(i - activeIndex) * 0.08, 0.9));
    setIsAnimating(true);
    setIndex(i + 1);
  };

  return (
    <div className="carousel">
      <button onClick={prev}><img className="arrow" src={leftArrow} width={80} height={80}/></button>

      <div className="viewport">
        <div
          className="track"
          onTransitionEnd={handleTransitionEnd}
          style={{
            transform: `translateX(-${index * 100}%)`,
            transition: isAnimating ? `transform ${duration}s cubic-bezier(0.65, 0, 0.35, 1)` : "none",
          }}
        >
          {extendedProjects.map((p, i) => {
            const slideIndex = (i - 1 + projects.length) % projects.length;
            return (
              <div className="slide" key={i}>
                <div className="slide-content">
                  <div className="project-image-wrapper">
                    {p.external ? (
                      <a href={p.path}>
                        <img className="project-image" src={p.image} />
                      </a>
                    ) : (
                      <Link to={p.path}>
                        <img className="project-image" src={p.image} />
                      </Link>
                    )}
                  </div>
                  <h3 className="header">{p.title}</h3>
                  <p className="description">{p.description}</p>
                  <div className="dots">
                    {projects.map((d, j) => (
                      <button
                        key={d.title}
                        className={`dot${j === slideIndex ? " active" : ""}`}
                        onClick={() => goTo(j)}
                        title={d.title}
                        aria-label={`Go to ${d.title}`}
                        tabIndex={slideIndex === activeIndex && i === index ? 0 : -1}
                      >
                        <img src={d.image} alt="" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <button onClick={next}><img className="arrow" src={rightArrow} width={80} height={80}/></button>
    </div>
  );
}
