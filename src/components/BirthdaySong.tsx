import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { birthdayGift } from "../data/birthday";

const origin = "https://www.youtube-nocookie.com";
const songUrl = `${origin}/embed/${birthdayGift.song.youtubeId}?autoplay=1&playsinline=1&rel=0&loop=1&playlist=${birthdayGift.song.youtubeId}&enablejsapi=1`;
const ended = 0;
const playing = 1;

/** Stays mounted after the gift closes so the song keeps going. `isShown` is true while the gift is open. */
export function BirthdaySong({ isShown }: { isShown: boolean }) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  function send(func: "playVideo" | "pauseVideo" | "seekTo", args: unknown[] = []) {
    frameRef.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args }), origin);
  }

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.source !== frameRef.current?.contentWindow || typeof event.data !== "string") return;
      let state: unknown;
      try {
        state = JSON.parse(event.data)?.info?.playerState;
      } catch {
        return;
      }
      if (typeof state !== "number") return;
      setIsPlaying(state === playing);
      if (state === ended) {
        // Backs up the loop parameter in case the player stops at the end.
        send("seekTo", [0, true]);
        send("playVideo");
      }
    }

    const stopForSiteMusic = () => send("pauseVideo");

    window.addEventListener("message", onMessage);
    window.addEventListener("site:music", stopForSiteMusic);
    return () => {
      window.removeEventListener("message", onMessage);
      window.removeEventListener("site:music", stopForSiteMusic);
    };
  }, []);

  useEffect(() => {
    if (!isShown) return;
    window.dispatchEvent(new Event("birthday:music"));
    send("playVideo");
  }, [isShown]);

  return (
    <figure className="birthday-song">
      <iframe
        ref={frameRef}
        src={songUrl}
        title={birthdayGift.song.title}
        allow="autoplay; encrypted-media; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
        onLoad={() => frameRef.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), origin)}
      />
      <figcaption>
        <button type="button" onClick={() => send(isPlaying ? "pauseVideo" : "playVideo")}>
          {isPlaying ? <Pause aria-hidden="true" size={16} /> : <Play aria-hidden="true" size={16} />}
          {isPlaying ? "hentikan lagu" : "putar lagu"}
        </button>
      </figcaption>
    </figure>
  );
}
