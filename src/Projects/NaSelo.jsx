import React, { useEffect, useRef, useState } from "react";
import { FiHome, FiMaximize, FiMinimize } from "react-icons/fi";
import "../Projects.css"
import "./NaSelo.css"

const GAME_URL = "/na-selo/play/index.html";

export default function NaSelo(){
    const windowRef = useRef(null);
    const frameRef = useRef(null);
    const [expanded, setExpanded] = useState(false);

    useEffect(() => {
        if (!expanded) return;
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = "";
        };
    }, [expanded]);

    const openFullScreen = async () => {
        const target = windowRef.current;
        const request = target.requestFullscreen || target.webkitRequestFullscreen;
        try {
            if (!request) throw new Error("Full screen unavailable");
            await request.call(target);
        } catch {
            setExpanded(true);
        }
        frameRef.current.focus();
    };

    return (
        <div className={`game-page na-selo-container${expanded ? " expanded" : ""}`}>
            <div className="game-inner">
                <div className="na-selo-page">
                    <h1 className="project-title">Na Selo</h1>

                    <div className="demo-wrapper">
                        <div className="demo-container" ref={windowRef}>
                            <iframe
                                ref={frameRef}
                                className="na-selo-frame"
                                src={GAME_URL}
                                title="Na Selo"
                                allow="autoplay; fullscreen; gamepad"
                                allowFullScreen
                            />
                            {expanded && (
                                <button
                                    type="button"
                                    className="na-selo-exit"
                                    onClick={() => setExpanded(false)}
                                    aria-label="Exit full screen"
                                >
                                    <FiMinimize />
                                </button>
                            )}
                        </div>
                    </div>

                    <button type="button" className="download-button na-selo-fullscreen" onClick={openFullScreen}>
                        <FiMaximize />
                        Full Screen
                    </button>

                    <p className="info">Na selo (на село) is Bulgarian for "in the village". Play the story on your own, or host a game and share the code to play with friends.</p>
                </div>
            </div>
            <a href="/" className="home-button">
                <FiHome />
            </a>
        </div>
    )
}
