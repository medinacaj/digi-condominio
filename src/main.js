import { communities, initialAnnouncements } from './demo-data.js';
import { renderCommunityOverview, renderPage, renderRecordResults } from './ui.js';

const app = document.getElementById('app');
const state = {
  page: 'dashboard',
  communityId: 'all',
  sidebarOpen: false,
  query: '',
  modal: false,
  announcements: initialAnnouncements.map((item) => ({ ...item })),
};
const mobile = window.matchMedia('(max-width:750px)');

function paint() { app.innerHTML = renderPage(state); }
function closeOverlay(which) {
  state[which] = false;
  paint();
  const selector = which === 'modal' ? '[data-action="new-announcement"]'
    : mobile.matches ? '.mobile-menu' : '.sidebar [aria-current="page"]';
  app.querySelector(selector)?.focus({ preventScroll: true });
}

mobile.addEventListener('change', () => {
  if (!mobile.matches && state.sidebarOpen) closeOverlay('sidebarOpen');
});

function navigate(page) {
  state.page = page;
  state.query = '';
  state.sidebarOpen = false;
  paint();
  document.getElementById('main-content')?.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: 'instant' });
}

app.addEventListener('click', (event) => {
  const nav = event.target.closest('[data-nav]');
  if (nav) { navigate(nav.dataset.nav); return; }
  const community = event.target.closest('[data-community]');
  if (community) { state.communityId = community.dataset.community; navigate('dashboard'); return; }
  const action = event.target.closest('[data-action]')?.dataset.action;
  if (action === 'new-announcement') {
    state.modal = true;
    paint();
    document.querySelector('[name="title"]')?.focus();
  }
  if (action === 'close-modal') closeOverlay('modal');
  if (action === 'menu-open' && mobile.matches) {
    state.sidebarOpen = true;
    paint();
    app.querySelector('.mobile-menu-close')?.focus();
  }
  if (action === 'menu-close') closeOverlay('sidebarOpen');
});

app.addEventListener('change', (event) => {
  if (event.target.id !== 'community-select') return;
  const selected = event.target.value;
  if (selected !== 'all' && !communities.some((item) => item.id === selected)) return;
  state.communityId = selected;
  if (updateRecordResults()) return;
  const overview = document.getElementById('community-filter-results');
  const content = renderCommunityOverview(state);
  if (overview && content !== null) overview.innerHTML = content;
});

function updateRecordResults() {
  const next = renderRecordResults(state);
  if (!next) return false;
  const results = document.getElementById('record-results');
  const status = document.getElementById('record-result-count');
  if (!results || !status) return false;
  results.innerHTML = next.content;
  if (status.textContent !== next.count) status.textContent = next.count;
  return true;
}

function filterRecords(event) {
  if (event.target.id !== 'record-search' || event.isComposing || state.query === event.target.value) return;
  state.query = event.target.value;
  updateRecordResults();
}

app.addEventListener('input', filterRecords);
app.addEventListener('compositionend', filterRecords);

app.addEventListener('submit', (event) => {
  if (event.target.id !== 'announcement-form') return;
  event.preventDefault();
  const data = new FormData(event.target);
  const title = String(data.get('title') ?? '').trim();
  const body = String(data.get('body') ?? '').trim();
  const communityId = String(data.get('communityId') ?? '');
  if (!title || !body || !communities.some((item) => item.id === communityId)) return;
  state.announcements.unshift({
    id: `A-local-${state.announcements.length + 1}`,
    communityId, title: title.slice(0, 90), body: body.slice(0, 400),
    category: 'Información', audience: 'Toda la comunidad', date: '2026-10-25',
  });
  state.modal = false;
  state.communityId = communityId;
  navigate('announcements');
});

document.addEventListener('keydown', (event) => {
  const overlay = state.modal ? 'modal' : state.sidebarOpen ? 'sidebarOpen' : null;
  if (!overlay) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    closeOverlay(overlay);
  }
  if (event.key === 'Tab') {
    const container = app.querySelector(overlay === 'modal' ? '.modal' : '#demo-sidebar');
    const controls = container?.querySelectorAll(':is(button,input,select,textarea):not(:disabled)');
    const first = controls?.[0];
    const last = controls?.[controls.length - 1];
    const outside = !container?.contains(document.activeElement);
    if (event.shiftKey ? outside || document.activeElement === first : outside || document.activeElement === last) {
      event.preventDefault();
      (event.shiftKey ? last : first)?.focus();
    }
  }
});

paint();
