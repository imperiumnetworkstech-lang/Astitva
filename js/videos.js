// ===================== Daily videos =====================
// The video files stay in Google Drive; only the link is stored (the videos collection).
// Links are added in admin.html -> Videos and played at the start of that day.
import { call } from "./api.js";

// Turns a pasted link into something the page can play, or null if we can't play it.
// -> { kind: "drive"|"youtube"|"vimeo"|"file", src }
export function parseVideo(link) {
  const url = (link || "").trim();
  if (!/^https?:\/\//i.test(url)) return null;
  if (/^https:\/\/(?:drive|docs)\.google\.com\//i.test(url)) {
    // A folder link isn't a video. File links come as /file/d/ID/..., open?id=ID or uc?id=ID.
    const id = (url.match(/\/file\/(?:u\/\d+\/)?d\/([\w-]{20,})/) || url.match(/\/(?:open|uc)\?(?:[^#]*&)?id=([\w-]{20,})/) || [])[1];
    if (!id) return null;
    // Some older Drive files only open with the resource key from their share link.
    const key = (url.match(/[?&]resourcekey=([\w-]+)/i) || [])[1];
    return { kind: "drive", src: `https://drive.google.com/file/d/${id}/preview${key ? `?resourcekey=${key}` : ""}` };
  }
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return { kind: "youtube", src: `https://www.youtube-nocookie.com/embed/${yt[1]}?rel=0` };
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vm) return { kind: "vimeo", src: `https://player.vimeo.com/video/${vm[1]}?dnt=1` };
  if (/\.(mp4|webm|m4v)(\?|$)/i.test(url)) return { kind: "file", src: url };
  return null;
}

export const videoId = (journey, day) => `${journey}_${day}`;

// The introduction to the 7-day journeys, shown to everyone. "" if there isn't one.
export async function loadIntroVideo() {
  try { return (await call("home")).video || ""; } catch (e) { return ""; }
}

// One journey's saved links as { day: url }, for people who have the journey. Never blocks a
// lesson: on any error the day just starts without its video.
export async function loadJourneyVideos(journey) {
  try {
    return (await call("journey.videos", { journey })).videos;
  } catch (e) {
    console.warn("Couldn't load the daily videos", e);
    return {};
  }
}
