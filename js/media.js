/**
 * Media Manager: Text Notices, Image Slideshow, Video & YouTube, iframe Embed
 */
class MediaManager {
  constructor() {
    this.container = null;
    this.stage = null;
    this.currentConfig = { type: 'none' };
    this.slideshowTimer = null;
    this.currentSlideIndex = 0;
  }

  init() {
    this.container = document.getElementById('media-container');
    this.stage = document.getElementById('main-stage');
  }

  // Parse YouTube video ID from various URL formats
  extractYouTubeId(url) {
    if (!url) return null;
    const regExp = /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|shorts\/|live\/|watch\?.+&v=))([\w-]{11})/;
    const match = url.match(regExp);
    return match ? match[1] : null;
  }

  // Clear running timers and media elements
  cleanUp() {
    if (this.slideshowTimer) {
      clearInterval(this.slideshowTimer);
      this.slideshowTimer = null;
    }
    if (this.container) {
      this.container.innerHTML = '';
    }
  }

  // Render configured media into left pane
  renderMedia(config) {
    this.cleanUp();
    this.currentConfig = config || { type: 'none' };

    if (!this.container || !this.stage) {
      this.init();
    }

    if (!this.container || !this.stage) return;

    if (!config || config.type === 'none') {
      this.stage.classList.remove('mode-split');
      this.stage.classList.add('mode-none');
      return;
    }

    // Switch stage to 2-Pane Split Mode
    this.stage.classList.remove('mode-none');
    this.stage.classList.add('mode-split');

    switch (config.type) {
      case 'text':
        this.renderTextNotice(config);
        break;
      case 'image':
        this.renderImageView(config);
        break;
      case 'video':
        this.renderVideoView(config);
        break;
      case 'iframe':
        this.renderIframeView(config);
        break;
      default:
        this.stage.classList.remove('mode-split');
        this.stage.classList.add('mode-none');
        break;
    }
  }

  // 1. Text Notice Renderer
  renderTextNotice({ badge = '수업 안내', title = '', text = '' }) {
    const box = document.createElement('div');
    box.className = 'media-content-box media-text-view animate-fadeIn';

    const badgeEl = document.createElement('div');
    badgeEl.className = 'media-text-badge';
    badgeEl.innerHTML = `📢 <span>${badge || '알림'}</span>`;

    const titleEl = document.createElement('h2');
    titleEl.className = 'media-text-title';
    titleEl.textContent = title || '쉬는 시간 안내';

    const bodyEl = document.createElement('div');
    bodyEl.className = 'media-text-body';
    
    // Highlight bracketed text like [수학] or **text**
    const formatted = (text || '')
      .replace(/\*\*(.*?)\*\*/g, '<span class="media-text-highlight">$1</span>')
      .replace(/\[(.*?)\]/g, '<span class="media-text-highlight">[$1]</span>');
    bodyEl.innerHTML = formatted;

    box.appendChild(badgeEl);
    box.appendChild(titleEl);
    box.appendChild(bodyEl);

    this.container.appendChild(box);
  }

  // 2. Image & Slideshow Renderer
  renderImageView({ images = [], fit = 'contain', interval = 5000 }) {
    const list = Array.isArray(images) ? images.filter(Boolean) : (images ? [images] : []);
    if (list.length === 0) {
      this.renderTextNotice({ title: '등록된 이미지가 없습니다.', text: '설정에서 이미지를 추가해주세요.' });
      return;
    }

    const box = document.createElement('div');
    box.className = 'media-content-box media-image-view animate-fadeIn';

    const imgEl = document.createElement('img');
    imgEl.src = list[0];
    imgEl.alt = '수업 자료 이미지';
    imgEl.style.objectFit = fit;
    box.appendChild(imgEl);

    // If multiple images, render dots and start slideshow
    if (list.length > 1) {
      this.currentSlideIndex = 0;
      const dotsContainer = document.createElement('div');
      dotsContainer.className = 'slideshow-dots';

      list.forEach((_, idx) => {
        const dot = document.createElement('div');
        dot.className = `slideshow-dot ${idx === 0 ? 'active' : ''}`;
        dot.addEventListener('click', () => {
          this.currentSlideIndex = idx;
          this.updateSlide(imgEl, list, dotsContainer);
        });
        dotsContainer.appendChild(dot);
      });

      box.appendChild(dotsContainer);

      this.slideshowTimer = setInterval(() => {
        this.currentSlideIndex = (this.currentSlideIndex + 1) % list.length;
        this.updateSlide(imgEl, list, dotsContainer);
      }, interval || 5000);
    }

    this.container.appendChild(box);
  }

  updateSlide(imgEl, list, dotsContainer) {
    imgEl.style.opacity = '0';
    setTimeout(() => {
      imgEl.src = list[this.currentSlideIndex];
      imgEl.style.opacity = '1';
    }, 200);

    const dots = dotsContainer.querySelectorAll('.slideshow-dot');
    dots.forEach((dot, idx) => {
      if (idx === this.currentSlideIndex) {
        dot.classList.add('active');
      } else {
        dot.classList.remove('active');
      }
    });
  }

  // 3. Video Renderer (Local Video or YouTube)
  renderVideoView({ videoUrl = '', isYouTube = false, muted = true, loop = true }) {
    const box = document.createElement('div');
    box.className = 'media-content-box media-video-view animate-fadeIn';

    const youtubeId = isYouTube ? this.extractYouTubeId(videoUrl) : this.extractYouTubeId(videoUrl);

    if (youtubeId) {
      // YouTube Embed
      const iframe = document.createElement('iframe');
      const muteParam = muted ? 1 : 0;
      const loopParam = loop ? `&loop=1&playlist=${youtubeId}` : '';
      iframe.src = `https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&mute=${muteParam}${loopParam}&controls=1&rel=0&modestbranding=1`;
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
      iframe.allowFullscreen = true;
      box.appendChild(iframe);
    } else {
      // Local MP4/WebM Video
      const video = document.createElement('video');
      video.src = videoUrl;
      video.autoplay = true;
      video.muted = muted;
      video.loop = loop;
      video.controls = true;
      video.playsInline = true;
      box.appendChild(video);
    }

    this.container.appendChild(box);
  }

  // 4. Web Page / Slide Embed (iframe)
  renderIframeView({ iframeUrl = '' }) {
    if (!iframeUrl) return;
    const box = document.createElement('div');
    box.className = 'media-content-box animate-fadeIn';

    const iframe = document.createElement('iframe');
    iframe.src = iframeUrl;
    iframe.className = 'media-iframe-view';
    iframe.allow = 'fullscreen';
    box.appendChild(iframe);

    this.container.appendChild(box);
  }
}

// Global Singleton
window.mediaManager = new MediaManager();
