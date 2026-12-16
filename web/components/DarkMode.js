"use client";

import { useState } from "react";

export default function DarkMode() {
  const [dark, setDark] = useState(false);

  function toggleMode() {
    document.body.classList.toggle("dark");
    setDark(!dark);
  }

  return (
    <button onClick={toggleMode}>
      {dark ? "Light Mode" : "Dark Mode"}
    </button>
  );
}