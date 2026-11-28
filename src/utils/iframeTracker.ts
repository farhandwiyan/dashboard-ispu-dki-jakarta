export interface DashboardDomState {
  ready: boolean;
  activeStation: string;
  resetCount: number;
}

export interface TrackerHandle {
  clicks: number;
  deadClicks: number;
  filterChanges: number;
  log: string[];
  detach: () => void;
}

const INTERACTIVE_SELECTOR = [
  'button',
  'a',
  'select',
  'input',
  'label',
  'summary',
  'textarea',
  '[role="button"]',
  '[tabindex]:not([tabindex="-1"])',
  '.leaflet-interactive',
  '.leaflet-marker-icon',
  'path.leaflet-interactive'
].join(', ');

export function readDashboardState(
  doc: Document | null | undefined
): DashboardDomState {
  if (!doc) {
    return { ready: false, activeStation: '', resetCount: 0 };
  }
  const root = doc.querySelector('[data-uji-dashboard="1"]');
  const mapReady = Boolean(
    doc.querySelector('.leaflet-container svg, .leaflet-tile-pane')
  );
  if (!root || !mapReady) {
    return { ready: false, activeStation: '', resetCount: 0 };
  }
  const activeStation = root.getAttribute('data-active-station') ?? '';
  const resetCount = Number(root.getAttribute('data-reset-count') ?? '0') || 0;
  return { ready: true, activeStation, resetCount };
}

function describeElement(el: Element): string {
  const target = el.closest(INTERACTIVE_SELECTOR) ?? el;
  const raw =
    target.getAttribute('aria-label') ??
    target.getAttribute('title') ??
    target.textContent ??
    target.tagName;
  return raw.replace(/\s+/g, ' ').trim().slice(0, 32) || target.tagName;
}

export function attachDashboardTracker(
  doc: Document,
  startPerfNow: number,
  maxLogs: number = 60
): TrackerHandle {
  const tracker: TrackerHandle = {
    clicks: 0,
    deadClicks: 0,
    filterChanges: 0,
    log: [],
    detach: () => {}
  };

  const secSinceStart = () => ((performance.now() - startPerfNow) / 1000).toFixed(1);
  const pushLog = (entry: string) => {
    if (tracker.log.length < maxLogs) {
      tracker.log.push(`${secSinceStart()}s ${entry}`);
    }
  };

  const onClick = (ev: MouseEvent) => {
    const target = ev.target as Element | null;
    if (!target?.closest) return;
    tracker.clicks++;
    const interactive = target.closest(INTERACTIVE_SELECTOR);
    if (interactive) {
      pushLog(`klik ${describeElement(target)}`);
    } else {
      tracker.deadClicks++;
      pushLog('klik tanpa respons');
    }
  };

  const onChange = (ev: Event) => {
    const target = ev.target as HTMLInputElement | null;
    if (!target) return;
    tracker.filterChanges++;
    const label = target.id || target.getAttribute('aria-label') || target.type;
    const val = target.type === 'checkbox' ? String(target.checked) : target.value;
    pushLog(`${label}=${String(val).slice(0, 24)}`);
  };

  doc.addEventListener('click', onClick, true);
  doc.addEventListener('change', onChange, true);
  tracker.detach = () => {
    doc.removeEventListener('click', onClick, true);
    doc.removeEventListener('change', onChange, true);
  };

  return tracker;
}
