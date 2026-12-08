// SPDX-License-Identifier: Apache-2.0

import { invoke } from '@tauri-apps/api/core';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIcon,
  BinaryIcon,
  ColumnsIcon,
  FolderCheckIcon,
  HomeIcon,
  LayersIcon,
  LockIcon,
  MoonIcon,
  SettingsIcon,
  ShieldIcon,
  SunIcon,
  TimelineIcon,
} from './components/Icons';
import { StatusBadge } from './components/StateViews';
import { AnalysisView } from './components/views/AnalysisView';
import { ArtifactsView } from './components/views/ArtifactsView';
import { EvidenceView } from './components/views/EvidenceView';
import { HexViewerView } from './components/views/HexViewerView';
import { JobsView } from './components/views/JobsView';
import { OverviewView } from './components/views/OverviewView';
import { ReportsSettingsView } from './components/views/ReportsSettingsView';
import { TimelineView } from './components/views/TimelineView';
import { NAV_ITEMS, SYNTHETIC_CASE } from './data/syntheticData';
import type {
  DensityMode,
  DesktopStatus,
  MotionPreference,
  NavSectionId,
  RuntimeCheck,
  ThemeMode,
} from './types/forensics';

const STORAGE_THEME_KEY = 'dft-prototype-theme';
const STORAGE_DENSITY_KEY = 'dft-prototype-density';
const STORAGE_MOTION_KEY = 'dft-prototype-motion';

function readStoredTheme(): ThemeMode {
  try {
    const stored = window.localStorage.getItem(STORAGE_THEME_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {
    // Ignore storage errors under restricted webviews
  }
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: light)').matches) {
    return 'light';
  }
  return 'dark';
}

function readStoredDensity(): DensityMode {
  try {
    const stored = window.localStorage.getItem(STORAGE_DENSITY_KEY);
    if (stored === 'compact' || stored === 'comfortable') return stored;
  } catch {
    // Ignore storage errors
  }
  return 'comfortable';
}

function readStoredMotion(): MotionPreference {
  try {
    const stored = window.localStorage.getItem(STORAGE_MOTION_KEY);
    if (stored === 'reduced' || stored === 'system') return stored;
  } catch {
    // Ignore storage errors
  }
  return 'system';
}

function renderNavIcon(id: NavSectionId) {
  switch (id) {
    case 'overview':
      return <HomeIcon />;
    case 'evidence':
      return <FolderCheckIcon />;
    case 'analysis':
      return <ColumnsIcon />;
    case 'hex':
      return <BinaryIcon />;
    case 'artifacts':
      return <LayersIcon />;
    case 'timeline':
      return <TimelineIcon />;
    case 'jobs':
      return <ActivityIcon />;
    case 'reports':
      return <SettingsIcon />;
  }
}

export function App() {
  const [activeSection, setActiveSection] = useState<NavSectionId>('overview');
  const [check, setCheck] = useState<RuntimeCheck>({ state: 'idle' });
  const [theme, setTheme] = useState<ThemeMode>(readStoredTheme);
  const [density, setDensity] = useState<DensityMode>(readStoredDensity);
  const [motionPreference, setMotionPreference] = useState<MotionPreference>(readStoredMotion);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.density = density;
    try {
      window.localStorage.setItem(STORAGE_DENSITY_KEY, density);
    } catch {
      // Ignore storage errors
    }
  }, [density]);

  useEffect(() => {
    document.documentElement.dataset.motion = motionPreference;
    try {
      window.localStorage.setItem(STORAGE_MOTION_KEY, motionPreference);
    } catch {
      // Ignore storage errors
    }
  }, [motionPreference]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const digit = Number.parseInt(event.key, 10);
      if (digit >= 1 && digit <= NAV_ITEMS.length) {
        event.preventDefault();
        setActiveSection(NAV_ITEMS[digit - 1].id);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const checkRuntime = useCallback(async () => {
    setCheck({ state: 'running' });
    try {
      const status = await invoke<DesktopStatus>('desktop_status');
      setCheck({ state: 'passed', status });
    } catch (error) {
      const detail =
        error instanceof Error
          ? error.message
          : typeof error === 'string'
            ? error
            : 'Tauri IPC bridge unavailable in standalone browser mode.';
      setCheck({ state: 'failed', detail });
    }
  }, []);

  function toggleTheme() {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }

  const activeNavItem = NAV_ITEMS.find((item) => item.id === activeSection) ?? NAV_ITEMS[0];

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-workspace">
        Skip to main workspace
      </a>

      <header className="topbar">
        <div className="topbar-brand">
          <span className="brand-mark" aria-hidden="true">
            <ShieldIcon size={18} />
          </span>
          <div>
            <div className="brand-title">Digital Forensics Toolkit</div>
            <div className="brand-sub">Windows x64 Workstation · Prototype Shell</div>
          </div>
        </div>

        <div className="topbar-meta">
          <span className="topbar-chip" title="Active synthetic prototype case">
            <span className="mono">{SYNTHETIC_CASE.caseId}</span>
            <span className="muted-copy">Synthetic</span>
          </span>

          <span className="topbar-chip" title="All assets and operations remain offline">
            <LockIcon size={13} />
            <span>Offline · Local</span>
          </span>

          <button
            type="button"
            className="btn-secondary btn-sm theme-toggle"
            onClick={toggleTheme}
            aria-pressed={theme === 'light'}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          >
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            <span>{theme === 'dark' ? 'Light theme' : 'Dark theme'}</span>
          </button>
        </div>
      </header>

      <div className="shell-body">
        <aside className="sidebar" aria-label="Workstation navigation">
          <nav>
            <ul className="nav-list">
              {NAV_ITEMS.map((item, idx) => {
                const isActive = item.id === activeSection;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={`nav-btn ${isActive ? 'is-active' : ''}`}
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => setActiveSection(item.id)}
                    >
                      <span className="nav-icon">{renderNavIcon(item.id)}</span>
                      <span className="nav-text">
                        <span className="nav-label">{item.label}</span>
                        <span className="nav-ref">{item.blueprintRef}</span>
                      </span>
                      <kbd className="nav-kbd" aria-hidden="true">
                        Alt+{idx + 1}
                      </kbd>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

        </aside>

        <main id="main-workspace" className="main-workspace" tabIndex={-1}>
          {activeSection === 'overview' && (
            <OverviewView
              check={check}
              onCheckRuntime={checkRuntime}
              onNavigate={setActiveSection}
            />
          )}
          {activeSection === 'evidence' && <EvidenceView />}
          {activeSection === 'analysis' && <AnalysisView />}
          {activeSection === 'hex' && <HexViewerView />}
          {activeSection === 'artifacts' && <ArtifactsView />}
          {activeSection === 'timeline' && <TimelineView />}
          {activeSection === 'jobs' && <JobsView />}
          {activeSection === 'reports' && (
            <ReportsSettingsView
              theme={theme}
              onThemeChange={setTheme}
              density={density}
              onDensityChange={setDensity}
              motionPreference={motionPreference}
              onMotionPreferenceChange={setMotionPreference}
            />
          )}
        </main>
      </div>

      <footer className="statusbar">
        <div className="statusbar-left">
          <StatusBadge
            tone={
              check.state === 'passed'
                ? 'verified'
                : check.state === 'failed'
                  ? 'error'
                  : check.state === 'running'
                    ? 'running'
                    : 'planned'
            }
            label={
              check.state === 'passed'
                ? `SQLite ${check.status.sqlite_version} ready`
                : check.state === 'failed'
                  ? 'IPC unavailable'
                  : check.state === 'running'
                    ? 'Checking IPC…'
                    : 'Runtime unchecked'
            }
          />
          <span className="muted-copy">
            View: <strong>{activeNavItem.shortLabel}</strong> ({activeNavItem.blueprintRef})
          </span>
        </div>
        <div className="statusbar-right muted-copy">
          <span>Theme: {theme}</span>
          <span>·</span>
          <span>Density: {density}</span>
          <span>·</span>
          <span>Shortcuts: Alt+1–8</span>
        </div>
      </footer>
    </div>
  );
}
