/**
 * Main Application Controller & Settings Coordinator
 */
document.addEventListener('DOMContentLoaded', () => {
  // 1. Initialize Subsystems
  window.timerEngine.init();
  window.mediaManager.init();
  window.profileManager.init();

  // 2. Load General Saved Settings
  loadGeneralSettings();

  // 3. Setup UI Listeners & Controls
  setupQuickTimerCardControls();
  setupSettingsModal();
  setupKeyboardShortcuts();
  setupMouseIdleEffect();
  setupFullscreenToggle();
});

// Load Settings from LocalStorage
function loadGeneralSettings() {
  const savedTheme = localStorage.getItem('break_alarm_theme') || 'dark';
  applyTheme(savedTheme);

  const savedSound = localStorage.getItem('break_alarm_sound') || 'school_bell';
  const savedVol = localStorage.getItem('break_alarm_volume') || '0.8';
  const savedTts = localStorage.getItem('break_alarm_tts') !== 'false';
  const savedWarn = localStorage.getItem('break_alarm_warning') !== 'false';

  if (window.audioManager) {
    window.audioManager.setSoundType(savedSound);
    window.audioManager.setVolume(parseFloat(savedVol));
    window.audioManager.setTtsEnabled(savedTts);
    window.audioManager.setWarningSoundEnabled(savedWarn);
  }

  // Sync Form Controls
  const soundSelect = document.getElementById('setting-sound-type');
  const volumeRange = document.getElementById('setting-volume-range');
  const volumeValueSpan = document.getElementById('volume-value-text');
  const ttsToggle = document.getElementById('setting-tts-toggle');
  const warnToggle = document.getElementById('setting-warning-toggle');

  if (soundSelect) soundSelect.value = savedSound;
  if (volumeRange) {
    volumeRange.value = Math.round(parseFloat(savedVol) * 100);
    if (volumeValueSpan) volumeValueSpan.textContent = `${volumeRange.value}%`;
  }
  if (ttsToggle) ttsToggle.checked = savedTts;
  if (warnToggle) warnToggle.checked = savedWarn;
}

// Apply Dark or Light Theme
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('break_alarm_theme', theme);

  const darkBtn = document.getElementById('theme-btn-dark');
  const lightBtn = document.getElementById('theme-btn-light');
  if (darkBtn && lightBtn) {
    if (theme === 'dark') {
      darkBtn.classList.add('active');
      lightBtn.classList.remove('active');
    } else {
      lightBtn.classList.add('active');
      darkBtn.classList.remove('active');
    }
  }
}

// Setup Quick Buttons on Main Card (+1m, +5m, Pause/Resume)
function setupQuickTimerCardControls() {
  const btnPause = document.getElementById('btn-timer-pause');
  const btnAdd1m = document.getElementById('btn-add-1m');
  const btnAdd5m = document.getElementById('btn-add-5m');

  if (btnPause) {
    btnPause.addEventListener('click', () => {
      window.timerEngine.togglePause();
    });
  }

  if (btnAdd1m) {
    btnAdd1m.addEventListener('click', () => {
      window.timerEngine.addTime(60);
    });
  }

  if (btnAdd5m) {
    btnAdd5m.addEventListener('click', () => {
      window.timerEngine.addTime(300);
    });
  }
}

// Setup Settings Modal & Form Interaction
function setupSettingsModal() {
  const modalBackdrop = document.getElementById('settings-modal-backdrop');
  const openBtn = document.getElementById('btn-open-settings');
  const closeBtn = document.getElementById('btn-close-settings');
  const cancelBtn = document.getElementById('btn-cancel-settings');
  const saveBtn = document.getElementById('btn-save-settings');
  const overlayCloseBtn = document.getElementById('btn-close-overlay');

  const openModal = () => {
    syncModalFormWithProfile();
    modalBackdrop.classList.add('show');
  };

  const closeModal = () => {
    modalBackdrop.classList.remove('show');
  };

  if (openBtn) openBtn.addEventListener('click', openModal);
  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  if (cancelBtn) cancelBtn.addEventListener('click', closeModal);

  if (modalBackdrop) {
    modalBackdrop.addEventListener('click', (e) => {
      if (e.target === modalBackdrop) closeModal();
    });
  }

  if (overlayCloseBtn) {
    overlayCloseBtn.addEventListener('click', () => {
      window.timerEngine.hideClassStartOverlay();
    });
  }

  // Modal Tabs Switching
  setupModalTabs();

  // Profile Selector inside Modal
  setupProfileSelector();

  // Media Type Switching inside Modal
  setupMediaTypeSwitcher();

  // Audio & Volume controls inside Modal
  setupAudioModalControls();

  // Theme Pill Buttons
  setupThemeButtons();

  // Export / Import / Reset Buttons
  setupBackupControls();

  // Save Settings Button
  if (saveBtn) {
    saveBtn.addEventListener('click', () => {
      saveModalFormToProfile();
      closeModal();
    });
  }
}

// Modal Tab Navigation
function setupModalTabs() {
  const tabs = document.querySelectorAll('.modal-tab-btn');
  const panes = document.querySelectorAll('.tab-pane');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      panes.forEach(p => p.classList.remove('active'));

      tab.classList.add('active');
      const targetId = tab.dataset.target;
      const targetPane = document.getElementById(targetId);
      if (targetPane) targetPane.classList.add('active');
    });
  });
}

// Sync modal form inputs with current period profile
function syncModalFormWithProfile() {
  const cur = window.profileManager.currentProfile;
  if (!cur) return;

  const periodSelect = document.getElementById('modal-period-select');
  if (periodSelect) periodSelect.value = window.profileManager.currentIndex;

  const subjectInput = document.getElementById('modal-subject-name');
  if (subjectInput) subjectInput.value = cur.subject || '';

  const durationInput = document.getElementById('modal-break-duration');
  if (durationInput) durationInput.value = cur.duration || 10;

  // Media settings
  const mediaTypeSelect = document.getElementById('modal-media-type');
  const media = cur.media || { type: 'none' };
  if (mediaTypeSelect) mediaTypeSelect.value = media.type || 'none';

  updateMediaTypeFields(media.type || 'none');

  const badgeInput = document.getElementById('media-text-badge-input');
  const titleInput = document.getElementById('media-text-title-input');
  const bodyInput = document.getElementById('media-text-body-input');
  if (badgeInput) badgeInput.value = media.badge || '';
  if (titleInput) titleInput.value = media.title || '';
  if (bodyInput) bodyInput.value = media.text || '';

  const imgUrlInput = document.getElementById('media-img-url-input');
  if (imgUrlInput) imgUrlInput.value = (Array.isArray(media.images) ? media.images[0] : media.images) || '';

  const videoUrlInput = document.getElementById('media-video-url-input');
  if (videoUrlInput) videoUrlInput.value = media.videoUrl || '';

  const iframeUrlInput = document.getElementById('media-iframe-url-input');
  if (iframeUrlInput) iframeUrlInput.value = media.iframeUrl || '';
}

function updateMediaTypeFields(type) {
  document.getElementById('media-group-text').style.display = type === 'text' ? 'flex' : 'none';
  document.getElementById('media-group-image').style.display = type === 'image' ? 'flex' : 'none';
  document.getElementById('media-group-video').style.display = type === 'video' ? 'flex' : 'none';
  document.getElementById('media-group-iframe').style.display = type === 'iframe' ? 'flex' : 'none';
}

function setupMediaTypeSwitcher() {
  const mediaTypeSelect = document.getElementById('modal-media-type');
  if (mediaTypeSelect) {
    mediaTypeSelect.addEventListener('change', (e) => {
      updateMediaTypeFields(e.target.value);
    });
  }

  // Setup Image File Dropper / Selector
  const imgFileInput = document.getElementById('media-image-file-input');
  const imgDropzone = document.getElementById('image-dropzone');
  if (imgDropzone && imgFileInput) {
    imgDropzone.addEventListener('click', () => imgFileInput.click());
    imgFileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (ev) => {
          document.getElementById('media-img-url-input').value = ev.target.result;
          document.getElementById('image-dropzone-text').textContent = `선택된 이미지: ${file.name}`;
        };
        reader.readAsDataURL(file);
      }
    });
  }
}

function setupProfileSelector() {
  const periodSelect = document.getElementById('modal-period-select');
  if (periodSelect) {
    periodSelect.addEventListener('change', (e) => {
      const idx = parseInt(e.target.value, 10);
      window.profileManager.selectProfile(idx, false);
      syncModalFormWithProfile();
    });
  }
}

// Save modal changes to current profile & general settings
function saveModalFormToProfile() {
  const subject = document.getElementById('modal-subject-name').value.trim() || '수업';
  const duration = parseInt(document.getElementById('modal-break-duration').value, 10) || 10;
  const mediaType = document.getElementById('modal-media-type').value;

  let media = { type: mediaType };
  if (mediaType === 'text') {
    media.badge = document.getElementById('media-text-badge-input').value.trim();
    media.title = document.getElementById('media-text-title-input').value.trim();
    media.text = document.getElementById('media-text-body-input').value.trim();
  } else if (mediaType === 'image') {
    const url = document.getElementById('media-img-url-input').value.trim();
    media.images = url ? [url] : [];
    media.fit = 'contain';
  } else if (mediaType === 'video') {
    media.videoUrl = document.getElementById('media-video-url-input').value.trim();
    media.muted = true;
    media.loop = true;
  } else if (mediaType === 'iframe') {
    media.iframeUrl = document.getElementById('media-iframe-url-input').value.trim();
  }

  // Update profile
  window.profileManager.updateCurrentProfile({
    subject,
    duration,
    media
  });

  // Save Audio & Sound settings
  const soundType = document.getElementById('setting-sound-type').value;
  const volFraction = parseInt(document.getElementById('setting-volume-range').value, 10) / 100;
  const ttsChecked = document.getElementById('setting-tts-toggle').checked;
  const warnChecked = document.getElementById('setting-warning-toggle').checked;

  localStorage.setItem('break_alarm_sound', soundType);
  localStorage.setItem('break_alarm_volume', volFraction.toString());
  localStorage.setItem('break_alarm_tts', ttsChecked.toString());
  localStorage.setItem('break_alarm_warning', warnChecked.toString());

  if (window.audioManager) {
    window.audioManager.setSoundType(soundType);
    window.audioManager.setVolume(volFraction);
    window.audioManager.setTtsEnabled(ttsChecked);
    window.audioManager.setWarningSoundEnabled(warnChecked);
  }

  // Check Quick Target Time override
  const directTargetTime = document.getElementById('setting-target-time').value;
  if (directTargetTime) {
    const [th, tm] = directTargetTime.split(':').map(Number);
    if (!isNaN(th) && !isNaN(tm)) {
      window.timerEngine.startTimerWithTargetTime(th, tm);
    }
  }
}

function setupAudioModalControls() {
  const volRange = document.getElementById('setting-volume-range');
  const volText = document.getElementById('volume-value-text');
  const btnTestSound = document.getElementById('btn-test-sound');
  const soundSelect = document.getElementById('setting-sound-type');

  if (volRange && volText) {
    volRange.addEventListener('input', (e) => {
      volText.textContent = `${e.target.value}%`;
      if (window.audioManager) {
        window.audioManager.setVolume(parseInt(e.target.value, 10) / 100);
      }
    });
  }

  if (btnTestSound && soundSelect) {
    btnTestSound.addEventListener('click', () => {
      if (window.audioManager) {
        window.audioManager.previewSound(soundSelect.value);
      }
    });
  }

  // Custom audio file input
  const customAudioInput = document.getElementById('custom-sound-file-input');
  if (customAudioInput) {
    customAudioInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file && window.audioManager) {
        window.audioManager.loadCustomAudioFile(file).then(() => {
          document.getElementById('custom-sound-name').textContent = `로컬 사운드: ${file.name}`;
          soundSelect.value = 'custom';
        });
      }
    });
  }
}

function setupThemeButtons() {
  const darkBtn = document.getElementById('theme-btn-dark');
  const lightBtn = document.getElementById('theme-btn-light');

  if (darkBtn) {
    darkBtn.addEventListener('click', () => applyTheme('dark'));
  }
  if (lightBtn) {
    lightBtn.addEventListener('click', () => applyTheme('light'));
  }
}

function setupBackupControls() {
  const exportBtn = document.getElementById('btn-export-json');
  const importInput = document.getElementById('json-import-input');
  const resetBtn = document.getElementById('btn-reset-defaults');

  if (exportBtn) {
    exportBtn.addEventListener('click', () => {
      window.profileManager.exportConfigJson();
    });
  }

  if (importInput) {
    importInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (ev) => {
          const success = window.profileManager.importConfigJson(ev.target.result);
          if (success) {
            alert('설정 데이터가 성공적으로 복원되었습니다.');
            loadGeneralSettings();
          } else {
            alert('올바르지 않은 JSON 파일입니다.');
          }
        };
        reader.readAsText(file);
      }
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (confirm('모든 교시 설정과 프로필을 기본값으로 초기화하시겠습니까?')) {
        window.profileManager.resetToDefaults();
        loadGeneralSettings();
        syncModalFormWithProfile();
      }
    });
  }
}

// Presentation Idle Cursor & Controls Auto-Hide
function setupMouseIdleEffect() {
  let idleTimer = null;
  const floatingControls = document.getElementById('floating-controls');

  const onActivity = () => {
    document.body.classList.remove('hide-cursor');
    if (floatingControls) floatingControls.classList.remove('idle-hidden');

    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      // If modal is open, don't hide
      const modal = document.getElementById('settings-modal-backdrop');
      if (modal && modal.classList.contains('show')) return;

      document.body.classList.add('hide-cursor');
      if (floatingControls) floatingControls.classList.add('idle-hidden');
    }, 3500);
  };

  window.addEventListener('mousemove', onActivity);
  window.addEventListener('mousedown', onActivity);
  window.addEventListener('keydown', onActivity);
  window.addEventListener('touchstart', onActivity);

  onActivity();
}

// Fullscreen API Handling
function setupFullscreenToggle() {
  const fsBtn = document.getElementById('btn-toggle-fullscreen');

  const toggleFs = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => {
        console.warn('Error attempting to enable fullscreen:', err);
      });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  if (fsBtn) fsBtn.addEventListener('click', toggleFs);

  // Double click anywhere on empty background
  const viewport = document.getElementById('app-viewport');
  if (viewport) {
    viewport.addEventListener('dblclick', (e) => {
      const modal = document.getElementById('settings-modal-backdrop');
      if (modal && modal.classList.contains('show')) return;
      if (e.target.closest('button, input, textarea, select, .file-dropzone, #settings-modal')) return;
      toggleFs();
    });
  }
}

// Keyboard Shortcuts
function setupKeyboardShortcuts() {
  window.addEventListener('keydown', (e) => {
    const activeEl = document.activeElement;
    const isTyping = activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.tagName === 'SELECT');

    // Esc closes modal or overlay always
    if (e.key === 'Escape') {
      const modal = document.getElementById('settings-modal-backdrop');
      if (modal && modal.classList.contains('show')) {
        modal.classList.remove('show');
        return;
      }
      window.timerEngine.hideClassStartOverlay();
      return;
    }

    if (isTyping) return;

    // Space: Pause / Resume Countdown
    if (e.code === 'Space') {
      e.preventDefault();
      window.timerEngine.togglePause();
      return;
    }

    // F: Fullscreen Toggle
    if (e.key === 'f' || e.key === 'F' || e.key === 'ㄹ') {
      e.preventDefault();
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else {
        document.exitFullscreen();
      }
      return;
    }

    // S: Open Settings Modal
    if (e.key === 's' || e.key === 'S' || e.key === 'ㄴ') {
      e.preventDefault();
      const modal = document.getElementById('settings-modal-backdrop');
      if (modal) {
        syncModalFormWithProfile();
        modal.classList.toggle('show');
      }
      return;
    }

    // 1 ~ 3 Number Keys: Switch directly to Period Profile
    const num = parseInt(e.key, 10);
    const maxProfiles = window.profileManager?.profiles?.length || 3;
    if (!isNaN(num) && num >= 1 && num <= maxProfiles) {
      const profileIndex = num - 1;
      if (window.profileManager) {
        window.profileManager.selectProfile(profileIndex, true);
      }
    }
  });
}
