"use client";

import { useEffect, useState } from "react";

export default function SeattleTime() {
  const [time, setTime] = useState("");
  useEffect(() => {
    const clock = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Los_Angeles", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    });
    const update = () => setTime(clock.format(new Date()));
    update();
    const timer = window.setInterval(update, 10000);
    return () => window.clearInterval(timer);
  }, []);
  return <span className="date">Seattle{time && " · " + time}</span>;
}
