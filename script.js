/* =============================================
   CalTrack — Smart Calorie Tracker
   Vanilla JavaScript — localStorage Persistence
   ============================================= */

(function () {
  'use strict';

  // ----- Constants -----
  const STORAGE_KEYS = {
    ENTRIES: 'caltrack_entries',
    GOAL: 'caltrack_goal',
  };

  const MEAL_CONFIG = {
    breakfast: { emoji: '🌅', label: 'Breakfast', order: 0 },
    lunch: { emoji: '☀️', label: 'Lunch', order: 1 },
    dinner: { emoji: '🌙', label: 'Dinner', order: 2 },
    snack: { emoji: '🍿', label: 'Snack', order: 3 },
  };

  const CIRCUMFERENCE = 2 * Math.PI * 85; // ~534.07

  // ----- State -----
  let currentDate = new Date();
  let calorieGoal = 2000;

  // ----- DOM References -----
  const dom = {
    progressFill: document.getElementById('progress-fill'),
    progressConsumed: document.getElementById('progress-consumed'),
    progressGoal: document.getElementById('progress-goal'),
    statEaten: document.getElementById('stat-eaten'),
    statRemaining: document.getElementById('stat-remaining'),
    statMeals: document.getElementById('stat-meals'),
    dateDisplay: document.getElementById('date-display'),
    prevDay: document.getElementById('prev-day'),
    nextDay: document.getElementById('next-day'),
    addForm: document.getElementById('add-form'),
    foodName: document.getElementById('food-name'),
    foodCalories: document.getElementById('food-calories'),
    mealType: document.getElementById('meal-type'),
    mealTypeSelect: document.getElementById('meal-type-select'),
    selectTrigger: document.getElementById('select-trigger'),
    selectDropdown: document.getElementById('select-dropdown'),
    mealGroups: document.getElementById('meal-groups'),
    emptyState: document.getElementById('empty-state'),
    btnClearAll: document.getElementById('btn-clear-all'),
    settingsBtn: document.getElementById('settings-btn'),
    settingsModal: document.getElementById('settings-modal'),
    modalClose: document.getElementById('modal-close'),
    calorieGoalInput: document.getElementById('calorie-goal'),
    btnSaveSettings: document.getElementById('btn-save-settings'),
    btnResetAll: document.getElementById('btn-reset-all'),
    toastContainer: document.getElementById('toast-container'),
  };

  // ----- Utility Functions -----

  /** Format a date as YYYY-MM-DD key */
  function dateKey(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  /** Format date for display */
  function formatDateDisplay(date) {
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    const tomorrow = new Date();
    tomorrow.setDate(today.getDate() + 1);

    if (dateKey(date) === dateKey(today)) return 'Today';
    if (dateKey(date) === dateKey(yesterday)) return 'Yesterday';
    if (dateKey(date) === dateKey(tomorrow)) return 'Tomorrow';

    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== today.getFullYear() ? 'numeric' : undefined,
    });
  }

  /** Format time as 12h string */
  function formatTime(timestamp) {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  }

  /** Generate a unique ID */
  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
  }

  /** Animate a number counting up */
  function animateNumber(element, from, to, duration) {
    const start = performance.now();
    const diff = to - from;

    function update(now) {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
      const current = Math.round(from + diff * eased);
      element.textContent = current.toLocaleString();
      if (progress < 1) requestAnimationFrame(update);
    }
    requestAnimationFrame(update);
  }

  // ----- LocalStorage -----

  function loadEntries() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.ENTRIES);
      return data ? JSON.parse(data) : {};
    } catch {
      return {};
    }
  }

  function saveEntries(entries) {
    localStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(entries));
  }

  function loadGoal() {
    const saved = localStorage.getItem(STORAGE_KEYS.GOAL);
    return saved ? parseInt(saved, 10) : 2000;
  }

  function saveGoal(goal) {
    localStorage.setItem(STORAGE_KEYS.GOAL, goal.toString());
  }

  function getEntriesForDate(date) {
    const entries = loadEntries();
    const key = dateKey(date);
    return entries[key] || [];
  }

  function addEntry(date, entry) {
    const entries = loadEntries();
    const key = dateKey(date);
    if (!entries[key]) entries[key] = [];
    entries[key].push(entry);
    saveEntries(entries);
  }

  function deleteEntry(date, entryId) {
    const entries = loadEntries();
    const key = dateKey(date);
    if (entries[key]) {
      entries[key] = entries[key].filter((e) => e.id !== entryId);
      if (entries[key].length === 0) delete entries[key];
      saveEntries(entries);
    }
  }

  function clearEntriesForDate(date) {
    const entries = loadEntries();
    const key = dateKey(date);
    delete entries[key];
    saveEntries(entries);
  }

  function resetAllData() {
    localStorage.removeItem(STORAGE_KEYS.ENTRIES);
    localStorage.removeItem(STORAGE_KEYS.GOAL);
  }

  // ----- Toast Notifications -----

  function showToast(message, type = 'success') {
    const icons = {
      success: '✓',
      error: '✕',
      warning: '⚠',
    };

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <div class="toast-icon">${icons[type]}</div>
      <span>${message}</span>
    `;

    dom.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('toast-out');
      setTimeout(() => toast.remove(), 300);
    }, 2500);
  }

  // ----- UI Render Functions -----

  function updateProgressRing(consumed, goal) {
    const ratio = Math.min(consumed / goal, 1.25); // cap at 125%
    const offset = CIRCUMFERENCE - ratio * CIRCUMFERENCE;

    dom.progressFill.style.strokeDashoffset = offset;

    if (consumed > goal) {
      dom.progressFill.classList.add('over-limit');
    } else {
      dom.progressFill.classList.remove('over-limit');
    }
  }

  function updateStats() {
    const entries = getEntriesForDate(currentDate);
    const consumed = entries.reduce((sum, e) => sum + e.calories, 0);
    const remaining = Math.max(calorieGoal - consumed, 0);

    // Animate numbers
    const prevConsumed = parseInt(dom.progressConsumed.textContent.replace(/,/g, '')) || 0;
    const prevRemaining = parseInt(dom.statRemaining.textContent.replace(/,/g, '')) || 0;
    const prevEaten = parseInt(dom.statEaten.textContent.replace(/,/g, '')) || 0;

    animateNumber(dom.progressConsumed, prevConsumed, consumed, 500);
    animateNumber(dom.statEaten, prevEaten, consumed, 500);
    animateNumber(dom.statRemaining, prevRemaining, remaining, 500);
    dom.statMeals.textContent = entries.length;
    dom.progressGoal.textContent = calorieGoal.toLocaleString();

    updateProgressRing(consumed, calorieGoal);
  }

  function updateDateDisplay() {
    dom.dateDisplay.textContent = formatDateDisplay(currentDate);

    // Disable next-day if it's a future date beyond today
    const today = new Date();
    const todayKey = dateKey(today);
    const currentKey = dateKey(currentDate);
    // Allow navigating to today but not beyond
    // Actually, let's allow free navigation
  }

  function renderEntries() {
    const entries = getEntriesForDate(currentDate);

    // Remove existing meal groups (but keep empty state element)
    const existingGroups = dom.mealGroups.querySelectorAll('.meal-group');
    existingGroups.forEach((g) => g.remove());

    if (entries.length === 0) {
      dom.emptyState.style.display = 'block';
      dom.btnClearAll.style.display = 'none';
      return;
    }

    dom.emptyState.style.display = 'none';
    dom.btnClearAll.style.display = 'flex';

    // Group entries by meal type
    const groups = {};
    entries.forEach((entry) => {
      const type = entry.type || 'snack';
      if (!groups[type]) groups[type] = [];
      groups[type].push(entry);
    });

    // Sort groups by meal order
    const sortedTypes = Object.keys(groups).sort(
      (a, b) => (MEAL_CONFIG[a]?.order ?? 99) - (MEAL_CONFIG[b]?.order ?? 99)
    );

    sortedTypes.forEach((type, groupIndex) => {
      const config = MEAL_CONFIG[type] || { emoji: '🍽', label: type, order: 99 };
      const groupEntries = groups[type];
      const groupCals = groupEntries.reduce((sum, e) => sum + e.calories, 0);

      const groupEl = document.createElement('div');
      groupEl.className = 'meal-group';
      groupEl.style.animationDelay = `${groupIndex * 0.05}s`;

      groupEl.innerHTML = `
        <div class="meal-group-header">
          <span class="meal-group-emoji">${config.emoji}</span>
          <span class="meal-group-title">${config.label}</span>
          <span class="meal-group-cals">${groupCals.toLocaleString()} kcal</span>
        </div>
      `;

      groupEntries.forEach((entry, entryIndex) => {
        const entryEl = document.createElement('div');
        entryEl.className = 'entry-item';
        entryEl.style.animationDelay = `${(groupIndex * 0.05) + (entryIndex * 0.03)}s`;

        entryEl.innerHTML = `
          <div class="entry-color ${type}"></div>
          <div class="entry-info">
            <div class="entry-name">${escapeHtml(entry.name)}</div>
            <div class="entry-time">${formatTime(entry.timestamp)}</div>
          </div>
          <div class="entry-calories">${entry.calories.toLocaleString()} kcal</div>
          <button class="entry-delete" data-id="${entry.id}" aria-label="Delete entry">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        `;

        groupEl.appendChild(entryEl);
      });

      dom.mealGroups.appendChild(groupEl);
    });
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function updateSectionTitle() {
    const h2 = dom.mealGroups.closest('.entries-section').querySelector('.section-header h2');
    const display = formatDateDisplay(currentDate);
    if (display === 'Today') {
      h2.textContent = "Today's Log";
    } else {
      h2.textContent = `${display}'s Log`;
    }
  }

  function refreshUI() {
    updateDateDisplay();
    updateStats();
    renderEntries();
    updateSectionTitle();
  }

  // ----- Custom Select -----

  function initCustomSelect() {
    dom.selectTrigger.addEventListener('click', (e) => {
      e.preventDefault();
      dom.mealTypeSelect.classList.toggle('open');
    });

    const options = dom.selectDropdown.querySelectorAll('.select-option');
    options.forEach((opt) => {
      opt.addEventListener('click', () => {
        const value = opt.dataset.value;
        const emoji = opt.dataset.emoji;
        const text = MEAL_CONFIG[value]?.label || value;

        dom.mealType.value = value;
        dom.selectTrigger.querySelector('.select-emoji').textContent = emoji;
        dom.selectTrigger.querySelector('.select-text').textContent = text;

        options.forEach((o) => o.classList.remove('active'));
        opt.classList.add('active');

        dom.mealTypeSelect.classList.remove('open');
      });
    });

    // Close dropdown on outside click
    document.addEventListener('click', (e) => {
      if (!dom.mealTypeSelect.contains(e.target)) {
        dom.mealTypeSelect.classList.remove('open');
      }
    });
  }

  // ----- Event Handlers -----

  function initEventListeners() {
    // Add entry form
    dom.addForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const name = dom.foodName.value.trim();
      const calories = parseInt(dom.foodCalories.value, 10);
      const type = dom.mealType.value;

      if (!name) {
        showToast('Please enter a food name', 'error');
        return;
      }
      if (!calories || calories < 1) {
        showToast('Please enter valid calories', 'error');
        return;
      }

      const entry = {
        id: generateId(),
        name,
        calories,
        type,
        timestamp: Date.now(),
      };

      addEntry(currentDate, entry);
      showToast(`Added ${name} — ${calories} kcal`, 'success');

      // Reset form
      dom.foodName.value = '';
      dom.foodCalories.value = '';
      dom.foodName.focus();

      refreshUI();
    });

    // Delete entry (event delegation)
    dom.mealGroups.addEventListener('click', (e) => {
      const deleteBtn = e.target.closest('.entry-delete');
      if (!deleteBtn) return;

      const entryId = deleteBtn.dataset.id;
      const entryItem = deleteBtn.closest('.entry-item');

      // Animate out
      entryItem.style.transition = 'all 0.3s ease';
      entryItem.style.opacity = '0';
      entryItem.style.transform = 'translateX(40px)';

      setTimeout(() => {
        deleteEntry(currentDate, entryId);
        showToast('Entry removed', 'warning');
        refreshUI();
      }, 250);
    });

    // Clear all entries
    dom.btnClearAll.addEventListener('click', () => {
      const entries = getEntriesForDate(currentDate);
      if (entries.length === 0) return;

      if (confirm('Clear all entries for this day?')) {
        clearEntriesForDate(currentDate);
        showToast('All entries cleared', 'warning');
        refreshUI();
      }
    });

    // Date navigation
    dom.prevDay.addEventListener('click', () => {
      currentDate.setDate(currentDate.getDate() - 1);
      refreshUI();
    });

    dom.nextDay.addEventListener('click', () => {
      currentDate.setDate(currentDate.getDate() + 1);
      refreshUI();
    });

    // Settings modal
    dom.settingsBtn.addEventListener('click', () => {
      dom.calorieGoalInput.value = calorieGoal;
      updatePresetButtons(calorieGoal);
      dom.settingsModal.classList.add('active');
    });

    dom.modalClose.addEventListener('click', closeModal);

    dom.settingsModal.addEventListener('click', (e) => {
      if (e.target === dom.settingsModal) closeModal();
    });

    // Close modal on Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && dom.settingsModal.classList.contains('active')) {
        closeModal();
      }
    });

    // Preset buttons
    document.querySelectorAll('.preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const goal = parseInt(btn.dataset.goal, 10);
        dom.calorieGoalInput.value = goal;
        updatePresetButtons(goal);
      });
    });

    // Goal input change
    dom.calorieGoalInput.addEventListener('input', () => {
      const val = parseInt(dom.calorieGoalInput.value, 10);
      updatePresetButtons(val);
    });

    // Save settings
    dom.btnSaveSettings.addEventListener('click', () => {
      const newGoal = parseInt(dom.calorieGoalInput.value, 10);
      if (!newGoal || newGoal < 500 || newGoal > 10000) {
        showToast('Goal must be between 500 and 10,000 kcal', 'error');
        return;
      }

      calorieGoal = newGoal;
      saveGoal(calorieGoal);
      showToast(`Goal updated to ${calorieGoal.toLocaleString()} kcal`, 'success');
      closeModal();
      refreshUI();
    });

    // Reset all data
    dom.btnResetAll.addEventListener('click', () => {
      if (confirm('This will permanently delete ALL your tracking data. Are you sure?')) {
        resetAllData();
        calorieGoal = 2000;
        showToast('All data has been reset', 'warning');
        closeModal();
        refreshUI();
      }
    });
  }

  function closeModal() {
    dom.settingsModal.classList.remove('active');
  }

  function updatePresetButtons(activeGoal) {
    document.querySelectorAll('.preset-btn').forEach((btn) => {
      const goal = parseInt(btn.dataset.goal, 10);
      btn.classList.toggle('active', goal === activeGoal);
    });
  }

  // ----- Initialization -----

  function init() {
    calorieGoal = loadGoal();
    initCustomSelect();
    initEventListeners();
    refreshUI();
  }

  // Start the app when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
