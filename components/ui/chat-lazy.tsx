"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

// The assistant (and react-markdown) stays out of the first-load bundle: fetched once the page is idle.
const Chat = dynamic(() => import("./chat").then((m) => m.Chat), { ssr: false });

export function LazyChat() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(() => setReady(true), { timeout: 3000 });
    else window.setTimeout(() => setReady(true), 2000);
  }, []);
  return ready ? <Chat /> : null;
}
