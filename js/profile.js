/**
 * Period Profiles & Timetable Management
 */
class ProfileManager {
  constructor() {
    this.profiles = [];
    this.currentIndex = 0;
    this.currentProfile = null;
    this.tabsContainer = null;
  }

  getDefaultProfiles() {
    return [
      {
        id: 'p1',
        period: 1,
        name: '1교시',
        subject: '',
        duration: 10, // minutes
        media: {
          type: 'image',
          images: ['assets/images/korean_break.jpg'],
          fit: 'contain',
          badge: '1교시 쉬는 시간',
          title: '즐거운 쉬는 시간',
          text: '쉬는 시간 동안 가벼운 스트레칭을 하고, 다음 수업을 준비해주세요! 🐰'
        }
      },
      {
        id: 'p2',
        period: 2,
        name: '2교시',
        subject: '',
        duration: 10,
        media: {
          type: 'image',
          images: ['assets/images/math_break.jpg'],
          fit: 'contain',
          badge: '2교시 쉬는 시간',
          title: '즐거운 쉬는 시간',
          text: '복도에서 정숙하고 물을 마시고 오세요! 🐱🐶'
        }
      },
      {
        id: 'p3',
        period: 3,
        name: '3교시',
        subject: '',
        duration: 10,
        media: {
          type: 'image',
          images: ['assets/images/english_break.jpg'],
          fit: 'contain',
          badge: '3교시 쉬는 시간',
          title: '즐거운 쉬는 시간',
          text: '오늘 3교시 수업까지 모두 마쳤습니다! 즐거운 하루 보내세요! 🐼🐻'
        }
      }
    ];
  }

  init() {
    this.tabsContainer = document.getElementById('period-tabs-nav');
    this.loadProfiles();
    this.renderTabs();

    // Activate the first profile
    if (this.profiles.length > 0) {
      this.selectProfile(0, false); // select without immediately forcing timer reset if restoring
    }
  }

  loadProfiles() {
    const saved = localStorage.getItem('break_alarm_profiles_v3');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length === 3) {
          this.profiles = parsed;
        } else {
          this.profiles = this.getDefaultProfiles();
          this.saveProfiles();
        }
      } catch (e) {
        console.warn('Failed to parse saved profiles, falling back to defaults:', e);
        this.profiles = this.getDefaultProfiles();
      }
    } else {
      this.profiles = this.getDefaultProfiles();
      this.saveProfiles();
    }
  }

  saveProfiles() {
    localStorage.setItem('break_alarm_profiles_v3', JSON.stringify(this.profiles));
  }

  renderTabs() {
    if (this.tabsContainer) {
      this.tabsContainer.innerHTML = '';

      this.profiles.forEach((p, idx) => {
        const btn = document.createElement('button');
        btn.className = `period-tab-btn ${idx === this.currentIndex ? 'active' : ''}`;
        btn.dataset.index = idx;
        btn.innerHTML = `<span>${p.period}교시</span>`;

        btn.addEventListener('click', () => {
          this.selectProfile(idx, true);
        });

        this.tabsContainer.appendChild(btn);
      });
    }

    // Also dynamically sync modal period select options
    const modalSelect = document.getElementById('modal-period-select');
    if (modalSelect) {
      modalSelect.innerHTML = '';
      this.profiles.forEach((p, idx) => {
        const opt = document.createElement('option');
        opt.value = idx;
        opt.textContent = `${p.period}교시`;
        modalSelect.appendChild(opt);
      });
      modalSelect.value = this.currentIndex;
    }
  }

  selectProfile(index, restartTimer = true) {
    if (index < 0 || index >= this.profiles.length) return;

    this.currentIndex = index;
    this.currentProfile = this.profiles[index];

    // Highlight Tab
    if (this.tabsContainer) {
      const tabs = this.tabsContainer.querySelectorAll('.period-tab-btn');
      tabs.forEach((tab, idx) => {
        if (idx === index) {
          tab.classList.add('active');
        } else {
          tab.classList.remove('active');
        }
      });
    }

    // Render Associated Media
    if (window.mediaManager) {
      window.mediaManager.renderMedia(this.currentProfile.media);
    }

    // Start Timer with configured duration if requested
    if (restartTimer && window.timerEngine) {
      window.timerEngine.startTimer(this.currentProfile.duration * 60);
    }
  }

  updateCurrentProfile(data) {
    if (!this.currentProfile) return;
    Object.assign(this.currentProfile, data);
    this.saveProfiles();
    this.renderTabs();
    this.selectProfile(this.currentIndex, false);
  }

  exportConfigJson() {
    const backupData = {
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      profiles: this.profiles,
      theme: localStorage.getItem('break_alarm_theme') || 'dark',
      sound: localStorage.getItem('break_alarm_sound') || 'school_bell',
      volume: localStorage.getItem('break_alarm_volume') || '0.8',
      tts: localStorage.getItem('break_alarm_tts') !== 'false',
      warning: localStorage.getItem('break_alarm_warning') !== 'false'
    };

    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `break_alarm_settings_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  importConfigJson(jsonStr) {
    try {
      const data = JSON.parse(jsonStr);
      if (Array.isArray(data.profiles)) {
        this.profiles = data.profiles;
        this.saveProfiles();
        this.renderTabs();
        this.selectProfile(0, true);
        return true;
      }
    } catch (e) {
      console.error('Failed to import JSON configuration:', e);
    }
    return false;
  }

  resetToDefaults() {
    this.profiles = this.getDefaultProfiles();
    this.saveProfiles();
    this.renderTabs();
    this.selectProfile(0, true);
  }
}

// Global Singleton
window.profileManager = new ProfileManager();
