/**
 * Timer Engine: Real-time Clock, Precision Countdown, Circular & Linear Progress
 */
class TimerEngine {
  constructor() {
    this.timerInterval = null;
    this.clockInterval = null;

    // Timer State
    this.totalDuration = 600; // default 10 minutes in seconds
    this.remainingSeconds = 600;
    this.targetEndTime = null;
    this.isPaused = false;
    this.isRunning = false;

    // Warning Flags to prevent duplicate triggers
    this.warned1Min = false;
    this.warned30Sec = false;

    // SVG Circle Radius
    this.circleRadius = 42;
    this.circleCircumference = 2 * Math.PI * this.circleRadius; // ~263.89

    // DOM References
    this.dom = {};
  }

  init() {
    this.dom = {
      headerDate: document.getElementById('header-date'),
      currentTimeDigits: document.getElementById('current-time-digits'),
      currentTimeSeconds: document.getElementById('current-time-seconds'),
      currentTimeAmpm: document.getElementById('current-time-ampm'),
      countdownDigits: document.getElementById('countdown-digits'),
      targetTimeDisplay: document.getElementById('target-time-display'),
      progressPercentText: document.getElementById('progress-percent-text'),
      progressCircle: document.getElementById('progress-circle'),
      progressBarFill: document.getElementById('progress-bar-fill'),
      statusBadge: document.getElementById('status-badge'),
      classStartOverlay: document.getElementById('class-start-overlay'),
      overlaySubject: document.getElementById('overlay-subject-name'),
      overlayTitle: document.getElementById('overlay-title'),
      btnPause: document.getElementById('btn-timer-pause')
    };

    // Initialize SVG dasharray
    if (this.dom.progressCircle) {
      this.dom.progressCircle.style.strokeDasharray = `${this.circleCircumference}`;
      this.dom.progressCircle.style.strokeDashoffset = '0';
    }

    // Start Live Clock
    this.updateLiveClock();
    this.clockInterval = setInterval(() => this.updateLiveClock(), 250);
  }

  // Format and update real-time clock and date header
  updateLiveClock() {
    const now = new Date();

    // 1. Header Date (YYYY년 M월 D일 (요일))
    if (this.dom.headerDate) {
      const days = ['일', '월', '화', '수', '목', '금', '토'];
      const y = now.getFullYear();
      const m = now.getMonth() + 1;
      const d = now.getDate();
      const day = days[now.getDay()];
      this.dom.headerDate.textContent = `${y}년 ${m}월 ${d}일 (${day})`;
    }

    // 2. Clock Digits (12-hour format with AM/PM)
    let hours = now.getHours();
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';

    hours = hours % 12;
    hours = hours ? hours : 12; // 0 should be 12
    const hoursStr = String(hours).padStart(2, '0');

    if (this.dom.currentTimeDigits) {
      this.dom.currentTimeDigits.textContent = `${hoursStr}:${minutes}`;
    }
    if (this.dom.currentTimeSeconds) {
      this.dom.currentTimeSeconds.textContent = `:${seconds}`;
    }
    if (this.dom.currentTimeAmpm) {
      this.dom.currentTimeAmpm.textContent = ampm;
    }
  }

  // Start Countdown with fixed duration in seconds
  startTimer(durationSeconds = 600) {
    if (this.timerInterval) clearInterval(this.timerInterval);

    this.totalDuration = Math.max(1, durationSeconds);
    this.remainingSeconds = this.totalDuration;
    this.isPaused = false;
    this.isRunning = true;
    this.warned1Min = false;
    this.warned30Sec = false;

    this.targetEndTime = new Date(Date.now() + this.remainingSeconds * 1000);

    this.updateTargetTimeDisplay();
    this.updateTimerUI();
    this.hideClassStartOverlay();
    this.updateBadgeStatus(true);

    this.timerInterval = setInterval(() => this.tick(), 250);
  }

  // Start Countdown targeting an exact end time (e.g. 14:40)
  startTimerWithTargetTime(targetHour, targetMinute) {
    const now = new Date();
    const target = new Date();
    target.setHours(targetHour, targetMinute, 0, 0);

    if (target.getTime() <= now.getTime()) {
      // If target time is earlier today, set to tomorrow or add 12 hours
      target.setDate(target.getDate() + 1);
    }

    const diffSeconds = Math.round((target.getTime() - now.getTime()) / 1000);
    this.startTimer(diffSeconds);
  }

  // Add extra minutes/seconds (+1m, +5m)
  addTime(secondsToAdd) {
    this.remainingSeconds += secondsToAdd;
    this.totalDuration += secondsToAdd;
    if (this.targetEndTime) {
      this.targetEndTime = new Date(this.targetEndTime.getTime() + secondsToAdd * 1000);
      this.updateTargetTimeDisplay();
    }
    if (this.remainingSeconds > 60) this.warned1Min = false;
    if (this.remainingSeconds > 30) this.warned30Sec = false;
    this.updateTimerUI();
  }

  // Pause / Resume Toggle
  togglePause() {
    if (!this.isRunning) return;

    this.isPaused = !this.isPaused;
    if (this.isPaused) {
      this.updateBadgeStatus(false, '일시 정지됨');
      if (this.dom.btnPause) this.dom.btnPause.textContent = '▶ 재개';
    } else {
      // Recalculate target end time
      this.targetEndTime = new Date(Date.now() + this.remainingSeconds * 1000);
      this.updateTargetTimeDisplay();
      this.updateBadgeStatus(true);
      if (this.dom.btnPause) this.dom.btnPause.textContent = '⏸ 일시정지';
    }
  }

  // Main countdown tick calculation
  tick() {
    if (!this.isRunning || this.isPaused) return;

    const now = Date.now();
    const remainingMs = this.targetEndTime.getTime() - now;
    this.remainingSeconds = Math.max(0, Math.ceil(remainingMs / 1000));

    this.updateTimerUI();

    // 1. Pre-warning: 1 Minute Remaining
    if (this.remainingSeconds <= 60 && this.remainingSeconds > 30 && !this.warned1Min) {
      this.warned1Min = true;
      if (window.audioManager) window.audioManager.playWarningChime();
    }

    // 2. Pre-warning: 30 Seconds Remaining
    if (this.remainingSeconds <= 30 && this.remainingSeconds > 0 && !this.warned30Sec) {
      this.warned30Sec = true;
      if (window.audioManager) window.audioManager.playWarningChime();
    }

    // 3. Time's Up! (00:00)
    if (this.remainingSeconds <= 0) {
      this.handleTimerCompletion();
    }
  }

  // Update UI Elements (Digits, Percentage, Progress Rings)
  updateTimerUI() {
    const mins = Math.floor(this.remainingSeconds / 60);
    const secs = this.remainingSeconds % 60;
    const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    if (this.dom.countdownDigits) {
      this.dom.countdownDigits.textContent = formatted;

      // Urgency styles
      if (this.remainingSeconds <= 30 && this.remainingSeconds > 0) {
        this.dom.countdownDigits.classList.add('warning-digits');
      } else {
        this.dom.countdownDigits.classList.remove('warning-digits');
      }
    }

    // Progress Percentage Calculation (0% -> 100% completed)
    const progressFraction = Math.max(0, Math.min(1, 1 - (this.remainingSeconds / this.totalDuration)));
    const percentInt = Math.round(progressFraction * 100);

    if (this.dom.progressPercentText) {
      this.dom.progressPercentText.textContent = `${percentInt}%`;
    }

    // Update Circular Ring (stroke-dashoffset decreases as time advances)
    if (this.dom.progressCircle) {
      const offset = this.circleCircumference * (1 - progressFraction);
      this.dom.progressCircle.style.strokeDashoffset = `${offset}`;
    }

    // Update Linear Bar
    if (this.dom.progressBarFill) {
      this.dom.progressBarFill.style.width = `${percentInt}%`;
    }
  }

  updateTargetTimeDisplay() {
    if (this.dom.targetTimeDisplay && this.targetEndTime) {
      const h = String(this.targetEndTime.getHours()).padStart(2, '0');
      const m = String(this.targetEndTime.getMinutes()).padStart(2, '0');
      this.dom.targetTimeDisplay.textContent = `${h}:${m}`;
    }
  }

  updateBadgeStatus(isActive, customText) {
    if (!this.dom.statusBadge) return;
    if (customText) {
      this.dom.statusBadge.innerHTML = `⏸ <span>${customText}</span>`;
      return;
    }
    if (isActive) {
      this.dom.statusBadge.innerHTML = `☕ <span>쉬는 시간 진행 중</span>`;
    } else {
      this.dom.statusBadge.innerHTML = `🔔 <span>수업 시작</span>`;
    }
  }

  // Handle 00:00 Completion
  handleTimerCompletion() {
    this.isRunning = false;
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }

    this.updateBadgeStatus(false);

    // Fetch active period subject name if available
    const subjectName = (window.profileManager && window.profileManager.currentProfile)
      ? (window.profileManager.currentProfile.subject || '')
      : '';

    // Trigger Alarm & TTS
    if (window.audioManager) {
      window.audioManager.triggerMainAlarm(subjectName);
    }

    // Show Celebration / Class Start Overlay
    this.showClassStartOverlay(subjectName);
  }

  showClassStartOverlay(subjectName = '') {
    if (!this.dom.classStartOverlay) return;
    if (this.dom.overlaySubject) {
      this.dom.overlaySubject.textContent = subjectName ? `[${subjectName}] 수업 준비 시간` : '수업 준비 시간';
    }
    this.dom.classStartOverlay.classList.add('show');
  }

  hideClassStartOverlay() {
    if (this.dom.classStartOverlay) {
      this.dom.classStartOverlay.classList.remove('show');
    }
  }
}

// Global Singleton
window.timerEngine = new TimerEngine();
