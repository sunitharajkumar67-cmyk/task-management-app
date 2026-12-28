import { useEffect, useState } from 'react';

export default function LayoutHelper() {
  const [open, setOpen] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const sync = () => {
      const aside = document.querySelector('aside');
      setLoggedIn(Boolean(aside));
      if (aside) {
        const btns = Array.from(aside.querySelectorAll('button'));
        const dm = btns.find((b) => /dark mode|light mode/i.test(b.textContent || ''));
        if (dm) setIsDark(/light mode/i.test(dm.textContent || ''));
      }
    };
    sync();
    const timer = setInterval(sync, 400);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    document.body.classList.toggle('tf-drawer-open', open);
    const onDocClick = (e) => {
      if (!open) return;
      const aside = document.querySelector('aside');
      if (aside && aside.contains(e.target) && e.target.closest('button')) {
        setTimeout(() => setOpen(false), 120);
      } else if (aside && !aside.contains(e.target) && !e.target.closest('.tf-hamburger-btn')) {
        setOpen(false);
      }
    };
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, [open]);

  const clickSidebarBtn = (regex) => {
    const aside = document.querySelector('aside');
    if (!aside) return;
    const target = Array.from(aside.querySelectorAll('button')).find((b) => regex.test(b.textContent || ''));
    target?.click();
  };

  if (!loggedIn) return null;

  return (
    <>
      <button
        className="tf-hamburger-btn"
        onClick={() => setOpen((o) => !o)}
        title="Menu"
        aria-label="Toggle menu"
      >
        {open ? '✕' : '☰'}
      </button>

      {open && <div className="tf-drawer-backdrop" onClick={() => setOpen(false)} />}

      <div className="tf-topbar-right">
        <button className="tf-pill-btn tf-dark-btn" onClick={() => clickSidebarBtn(/dark mode|light mode/i)}>
          {isDark ? '☀️ Light' : '🌙 Dark'}
        </button>
        <button className="tf-pill-btn tf-logout-btn" onClick={() => clickSidebarBtn(/logout/i)}>
          Logout
        </button>
      </div>
    </>
  );
}
