// ===== Constants =====
const STORAGE_KEY = 'meinBuch';
const ENTRY_FORM_ID = 'entryForm';
const ENTRY_LIST_ID = 'entriesList';
const ENTRY_MODAL_ID = 'entryModal';
const CONFIRM_MODAL_ID = 'confirmDialog';
const THEME_TOGGLE_ID = 'themeToggle';

// ===== State =====
let entries = new Map();
let editingEntryId = null;
let pendingDeleteId = null;

// ===== DOM Elements =====
const elements = {
  // Main elements
  app: document.querySelector('.app-container'),
  entryList: document.getElementById(ENTRY_LIST_ID),
  searchInput: document.getElementById('search'),
  addButton: document.getElementById('addBtn'),
  themeToggle: document.getElementById(THEME_TOGGLE_ID),
  emptyState: document.getElementById('empty'),
  
  // Modals
  entryModal: document.getElementById(ENTRY_MODAL_ID),
  confirmModal: document.getElementById(CONFIRM_MODAL_ID),
  
  // Entry Form
  entryForm: document.getElementById(ENTRY_FORM_ID),
  wordInput: document.getElementById('wordInput'),
  defInput: document.getElementById('defInput'),
  saveButton: document.getElementById('saveBtn'),
  modalTitle: document.getElementById('modalTitle'),
  
  // Confirm Dialog
  confirmTitle: document.getElementById('confirmTitle'),
  confirmMessage: document.querySelector('.confirm-message')
};

// ===== Initialize App =====
function init() {
  loadEntries();
  setupEventListeners();
  setupTheme();
  renderEntries();
}

// ===== Data Management =====
function loadEntries() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      entries = new Map(Object.entries(parsed));
    } catch (error) {
      console.error('Failed to parse entries from localStorage', error);
      entries = new Map();
    }
  }
}

function saveEntries() {
  const entriesObj = Object.fromEntries(entries);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entriesObj));
}

// ===== Theme Management =====
function setupTheme() {
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const savedTheme = localStorage.getItem('theme') || (prefersDark ? 'dark' : 'light');
  
  // Apply theme
  document.documentElement.setAttribute('data-theme', savedTheme);
  updateThemeIcon();
  
  // Listen for system theme changes
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
    if (!localStorage.getItem('theme')) {
      const newTheme = e.matches ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', newTheme);
      updateThemeIcon();
    }
  });
}

function toggleTheme() {
  const currentTheme = document.documentElement.getAttribute('data-theme');
  const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
  
  document.documentElement.setAttribute('data-theme', newTheme);
  localStorage.setItem('theme', newTheme);
  updateThemeIcon();
}

function updateThemeIcon() {
  const currentTheme = document.documentElement.getAttribute('data-theme');
  const icon = elements.themeToggle.querySelector('i');
  
  if (currentTheme === 'dark') {
    icon.classList.remove('fa-moon');
    icon.classList.add('fa-sun');
  } else {
    icon.classList.remove('fa-sun');
    icon.classList.add('fa-moon');
  }
}

// ===== Entry Management =====
function addEntry(word, definition) {
  const id = word.toLowerCase().trim();
  entries.set(id, {
    id,
    word: word.trim(),
    definition: definition.trim(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  });
  saveEntries();
  renderEntries();
}

function updateEntry(id, updates) {
  if (!entries.has(id)) return;
  
  const entry = entries.get(id);
  entries.set(id, {
    ...entry,
    ...updates,
    updatedAt: new Date().toISOString()
  });
  saveEntries();
  renderEntries();
}

function deleteEntry(id) {
  if (entries.has(id)) {
    entries.delete(id);
    saveEntries();
    renderEntries();
  }
}

function getFilteredEntries(searchTerm = '') {
  const term = searchTerm.toLowerCase().trim();
  if (!term) return Array.from(entries.values());
  
  return Array.from(entries.values()).filter(entry => 
    entry.word.toLowerCase().includes(term) || 
    entry.definition.toLowerCase().includes(term)
  );
}

// ===== Rendering =====
function renderEntries(searchTerm = '') {
  const filteredEntries = getFilteredEntries(searchTerm);
  
  if (filteredEntries.length === 0) {
    elements.emptyState.classList.remove('hidden');
    elements.entryList.innerHTML = '';
    return;
  }
  
  elements.emptyState.classList.add('hidden');
  
  // Sort entries by word (case-insensitive)
  const sortedEntries = [...filteredEntries].sort((a, b) => 
    a.word.localeCompare(b.word, 'de', {sensitivity: 'base'})
  );
  
  elements.entryList.innerHTML = sortedEntries.map(entry => `
    <li class="entry-card" data-id="${entry.id}">
      <div class="entry-header">
        <h3>${escapeHtml(entry.word)}</h3>
        <div class="entry-actions">
          <button type="button" class="btn-icon" data-edit="${entry.id}" aria-label="Bearbeiten">
            <i class="fas fa-edit" aria-hidden="true"></i>
          </button>
          <button type="button" class="btn-icon" data-delete="${entry.id}" aria-label="Löschen">
            <i class="fas fa-trash" aria-hidden="true"></i>
          </button>
        </div>
      </div>
      <div class="entry-content">${formatEntryContent(entry.definition)}</div>
      <div class="entry-meta">
        <small class="text-muted">Zuletzt bearbeitet: ${formatDate(entry.updatedAt)}</small>
      </div>
    </li>
  `).join('');
}

function formatEntryContent(content) {
  // Simple markdown-like formatting
  return escapeHtml(content)
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') // **bold**
    .replace(/\*(.*?)\*/g, '<em>$1</em>') // *italic*
    .replace(/\n/g, '<br>'); // line breaks
}

function formatDate(isoString) {
  const date = new Date(isoString);
  return new Intl.DateTimeFormat('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date);
}

// ===== Modal Management =====
function openEntryModal(entry = null) {
  if (entry) {
    editingEntryId = entry.id;
    elements.modalTitle.textContent = 'Eintrag bearbeiten';
    elements.wordInput.value = entry.word;
    elements.defInput.value = entry.definition;
  } else {
    editingEntryId = null;
    elements.modalTitle.textContent = 'Neuer Eintrag';
    elements.entryForm.reset();
  }
  
  elements.entryModal.showModal();
  elements.wordInput.focus();
  
  // Prevent body scroll when modal is open
  document.body.style.overflow = 'hidden';
}

function closeEntryModal() {
  elements.entryModal.close();
  elements.entryForm.reset();
  editingEntryId = null;
  document.body.style.overflow = ''; // Restore body scroll
}

function openConfirmDialog(entryId) {
  pendingDeleteId = entryId;
  const entry = entries.get(entryId);
  
  if (entry) {
    elements.confirmTitle.textContent = `"${entry.word}" löschen?`;
    elements.confirmMessage.textContent = `Möchten Sie den Eintrag "${entry.word}" wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.`;
  }
  
  elements.confirmModal.showModal();
}

function closeConfirmDialog() {
  elements.confirmModal.close();
  pendingDeleteId = null;
}

// ===== Event Handlers =====
function setupEventListeners() {
  // Theme toggle
  elements.themeToggle.addEventListener('click', toggleTheme);
  
  // Search
  elements.searchInput.addEventListener('input', (e) => {
    renderEntries(e.target.value);
  });
  
  // Add new entry
  elements.addButton.addEventListener('click', () => {
    openEntryModal();
  });
  
  // Entry form submission
  elements.entryForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const word = elements.wordInput.value.trim();
    const definition = elements.defInput.value.trim();
    
    if (!word || !definition) return;
    
    if (editingEntryId) {
      updateEntry(editingEntryId, { word, definition });
    } else {
      addEntry(word, definition);
    }
    
    closeEntryModal();
  });
  
  // Entry list interactions (delegated events)
  elements.entryList.addEventListener('click', (e) => {
    const target = e.target.closest('[data-edit], [data-delete]');
    if (!target) return;
    
    const entryId = target.dataset.edit || target.dataset.delete;
    if (!entryId || !entries.has(entryId)) return;
    
    if (target.dataset.edit) {
      openEntryModal(entries.get(entryId));
    } else if (target.dataset.delete) {
      openConfirmDialog(entryId);
    }
  });
  
  // Confirm dialog actions
  elements.confirmModal.addEventListener('click', (e) => {
    const action = e.target.closest('[data-action]')?.dataset.action;
    
    if (action === 'confirm' && pendingDeleteId) {
      deleteEntry(pendingDeleteId);
      closeConfirmDialog();
    } else if (action === 'cancel') {
      closeConfirmDialog();
    }
  });
  
  // Close modals when clicking outside
  [elements.entryModal, elements.confirmModal].forEach(modal => {
    modal.addEventListener('click', (e) => {
      const dialogDimensions = modal.getBoundingClientRect();
      const isClickOutside = (
        e.clientX < dialogDimensions.left ||
        e.clientX > dialogDimensions.right ||
        e.clientY < dialogDimensions.top ||
        e.clientY > dialogDimensions.bottom
      );
      
      if (isClickOutside) {
        if (modal === elements.entryModal) {
          closeEntryModal();
        } else {
          closeConfirmDialog();
        }
      }
    });
  });
  
  // Handle keyboard navigation
  document.addEventListener('keydown', (e) => {
    // Close modals with Escape
    if (e.key === 'Escape') {
      if (elements.entryModal.open) {
        elements.entryModal.close();
      }
      if (elements.confirmModal.open) {
        closeConfirmDialog();
      }
    }
  });
}

// ===== Utility Functions =====
function escapeHtml(unsafe) {
  if (!unsafe) return '';
  return unsafe
    .toString()
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// ===== Initialize the App =====
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

// Add event listener for form reset
document.getElementById('entryForm').addEventListener('reset', () => {
  closeEntryModal();
});