// ============================================
// UTILITY FUNCTIONS
// ============================================

var Utils = {

  // ============================================
  //  WAIT FOR AUTH — the key function that fixes hosted sites
  // On hosted domains, Firebase auth takes longer to initialize.
  // This waits for auth.onAuthStateChanged to actually fire.
  // ============================================
  waitForAuth: function() {
    return new Promise(function(resolve) {
      // If already resolved, return immediately
      if (auth.currentUser) {
        resolve(auth.currentUser);
        return;
      }
      // Otherwise wait for the auth state change event
      var unsubscribe = auth.onAuthStateChanged(function(user) {
        unsubscribe(); // Stop listening after first event
        resolve(user);
      });
    });
  },

  // Toast notification system
  showToast: function(message, type, duration) {
    type = type || 'info';
    duration = duration || 3500;

    var container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    var icons = { success: '✓', error: '!', warning: '!', info: 'i' };

    var toast = document.createElement('div');
    toast.className = 'toast toast-' + type;
    toast.innerHTML = '<span>' + (icons[type] || '') + '</span> ' + message;
    container.appendChild(toast);

    setTimeout(function() {
      toast.style.animation = 'slideInRight 0.3s ease reverse';
      setTimeout(function() { toast.remove(); }, 300);
    }, duration);
  },

  // Show loading overlay
  showLoading: function(message) {
    message = message || 'Loading...';
    var overlay = document.getElementById('loading-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'loading-overlay';
      overlay.className = 'loading-overlay';
      overlay.innerHTML =
        '<div class="loading-card">' +
          '<div class="spinner" style="margin:0 auto;"></div>' +
          '<p id="loading-message">' + message + '</p>' +
        '</div>';
      document.body.appendChild(overlay);
    } else {
      document.getElementById('loading-message').textContent = message;
      overlay.style.display = 'flex';
    }
  },

  hideLoading: function() {
    var overlay = document.getElementById('loading-overlay');
    if (overlay) overlay.style.display = 'none';
  },

  // Shuffle array (Fisher-Yates)
  shuffleArray: function(array) {
    var arr = array.slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var temp = arr[i];
      arr[i] = arr[j];
      arr[j] = temp;
    }
    return arr;
  },

  // Grade calculator
  getGrade: function(percentage) {
    if (percentage >= 90) return { grade: 'A', class: 'grade-a', message: 'Excellent! Outstanding performance ', label: 'Excellent' };
    if (percentage >= 80) return { grade: 'B', class: 'grade-b', message: 'Very Good! Great job ', label: 'Very Good' };
    if (percentage >= 70) return { grade: 'C', class: 'grade-c', message: 'Good Average! Keep it up ', label: 'Good Average' };
    if (percentage >= 60) return { grade: 'D', class: 'grade-d', message: 'Fair. You can improve ', label: 'Fair' };
    return { grade: 'F', class: 'grade-f', message: "Needs Improvement. Don't give up — try again ", label: 'Needs Improvement' };
  },

  // Format time (seconds → MM:SS)
  formatTime: function(seconds) {
    var mins = Math.floor(seconds / 60);
    var secs = seconds % 60;
    return (mins < 10 ? '0' : '') + mins + ':' + (secs < 10 ? '0' : '') + secs;
  },

  // Generate WhatsApp link
  generateWhatsAppLink: function(phoneNumber, resultData) {
    var message = encodeURIComponent(
      ' *Feranmi Quiz CBT Result*\n\n' +
      ' *Name:* ' + resultData.name + '\n' +
      ' *Category:* ' + resultData.category + '\n' +
      ' *Score:* ' + resultData.score + '/' + resultData.total + '\n' +
      ' *Percentage:* ' + resultData.percentage + '%\n' +
      ' *Grade:* ' + resultData.grade + '\n' +
      ' *Time Used:* ' + resultData.timeUsed + '\n' +
      ' *Date:* ' + new Date().toLocaleDateString() + '\n\n' +
      ' Submitted via Feranmi Quiz CBT Platform'
    );
    return 'https://wa.me/' + phoneNumber + '?text=' + message;
  },

  // Dark mode
  initDarkMode: function() {
    var saved = localStorage.getItem('feranmi-dark-mode');
    if (saved === 'true') {
      document.body.classList.add('dark-mode');
    }
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function(){ if (Utils.applyBrandLogos) Utils.applyBrandLogos(document); });
    } else {
      if (Utils.applyBrandLogos) Utils.applyBrandLogos(document);
    }
  },

  toggleDarkMode: function() {
    document.body.classList.toggle('dark-mode');
    var isDark = document.body.classList.contains('dark-mode');
    localStorage.setItem('feranmi-dark-mode', isDark);
    try {
      var btn = document.getElementById('theme-toggle');
      if (btn && Utils.icon) btn.innerHTML = Utils.icon(isDark ? 'sun' : 'moon', 18);
    } catch (e) {}
    if (Utils.applyBrandLogos) Utils.applyBrandLogos(document);
  },

  getInitials: function(name) {
    if (!name) return '?';
    return name.split(' ').map(function(w) { return w[0]; }).join('').toUpperCase().slice(0, 2);
  },

  // Confetti effect
  launchConfetti: function() {
    var canvas = document.createElement('canvas');
    canvas.id = 'confetti-canvas';
    document.body.appendChild(canvas);
    var ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    var particles = [];
    var colors = ['#6C63FF', '#FF6584', '#43E97B', '#FF9A44', '#17A2B8', '#FFD700'];

    for (var i = 0; i < 120; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height - canvas.height,
        size: Math.random() * 7 + 3,
        color: colors[Math.floor(Math.random() * colors.length)],
        speedX: Math.random() * 4 - 2,
        speedY: Math.random() * 5 + 3,
        rotation: Math.random() * 360,
        rotSpeed: Math.random() * 10 - 5
      });
    }

    var frame = 0;
    function animate() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
        p.x += p.speedX;
        p.y += p.speedY;
        p.rotation += p.rotSpeed;
        p.speedY += 0.1;
      }
      frame++;
      if (frame < 150) {
        requestAnimationFrame(animate);
      } else {
        canvas.remove();
      }
    }
    animate();
  },

  // Sound effects
  playSound: function(type) {
    try {
      var audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      gain.gain.value = 0.1;

      if (type === 'correct') {
        osc.frequency.value = 523.25; osc.type = 'sine'; osc.start();
        setTimeout(function() { osc.frequency.value = 659.25; }, 100);
        setTimeout(function() { osc.frequency.value = 783.99; }, 200);
        setTimeout(function() { osc.stop(); audioCtx.close(); }, 400);
      } else if (type === 'wrong') {
        osc.frequency.value = 200; osc.type = 'sawtooth'; gain.gain.value = 0.05; osc.start();
        setTimeout(function() { osc.stop(); audioCtx.close(); }, 300);
      } else if (type === 'tick') {
        osc.frequency.value = 800; osc.type = 'sine'; gain.gain.value = 0.03; osc.start();
        setTimeout(function() { osc.stop(); audioCtx.close(); }, 50);
      } else if (type === 'complete') {
        osc.frequency.value = 392; osc.type = 'sine'; osc.start();
        setTimeout(function() { osc.frequency.value = 523.25; }, 150);
        setTimeout(function() { osc.frequency.value = 659.25; }, 300);
        setTimeout(function() { osc.frequency.value = 783.99; }, 450);
        setTimeout(function() { osc.stop(); audioCtx.close(); }, 700);
      }
    } catch(e) {}
  },

  // Download result
  downloadResultPDF: function(resultData) {
    var content =
      'FERANMI QUIZ CBT PLATFORM - RESULT SLIP\n' +
      '========================================\n\n' +
      'Student Name:  ' + resultData.name + '\n' +
      'Category:      ' + resultData.category + '\n' +
      'Date:          ' + new Date().toLocaleDateString() + '\n' +
      'Time:          ' + new Date().toLocaleTimeString() + '\n\n' +
      '========================================\n' +
      'RESULTS\n' +
      '========================================\n\n' +
      'Score:         ' + resultData.score + ' / ' + resultData.total + '\n' +
      'Percentage:    ' + resultData.percentage + '%\n' +
      'Grade:         ' + resultData.grade + '\n' +
      'Time Used:     ' + resultData.timeUsed + '\n\n' +
      '========================================\n' +
      'PERFORMANCE: ' + resultData.message + '\n' +
      '========================================\n\n' +
      'This result was generated by Feranmi Quiz CBT Platform.\n';

    var blob = new Blob([content], { type: 'text/plain' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'Quiz_Result_' + resultData.name + '_' + resultData.category + '_' + Date.now() + '.txt';
    a.click();
    URL.revokeObjectURL(url);
  },

  // Escape HTML
  escapeHtml: function(text) {
    if (!text) return '';
    var div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  },

  //  PUSH NOTIFICATIONS
  initPushNotifications: function() {
    if (!('serviceWorker' in navigator) || !('Notification' in window)) return;
    navigator.serviceWorker.register('sw.js').then(function(reg) {
      console.log(' Service worker registered');
    }).catch(function(err) {
      console.log('SW error:', err);
    });
    if (Notification.permission === 'default') {
      setTimeout(function() { Utils.requestNotificationPermission(); }, 5000);
    }
  },

  requestNotificationPermission: function() {
    Notification.requestPermission().then(function(permission) {
      if (permission === 'granted') console.log(' Notifications enabled');
    });
  },

  sendPushNotification: function(title, body, url) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.ready.then(function(reg) {
        reg.showNotification(title, {
          body: body,
          icon: 'logo.png',
          badge: 'logo.png',
          vibrate: [200, 100, 200],
          tag: 'notif-' + Date.now(),
          data: { url: url || '/' },
          actions: [
            { action: 'open', title: 'View' },
            { action: 'close', title: 'Dismiss' }
          ]
        });
      });
    } else {
      new Notification(title, { body: body, icon: 'logo.png' });
    }
  }
,
  // ============================================
  //  SVG ICONS (replace emojis in UI)
  // ============================================
  icon: function(name, size) {
    size = size || 20;
    var s = String(size);
    var common = 'xmlns="http://www.w3.org/2000/svg" width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
    var paths = {
      file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
      phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.6a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.5-1.1a2 2 0 0 1 2.1-.4c.8.3 1.7.5 2.6.6a2 2 0 0 1 1.7 2z"/>',
      list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
      refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.3"/><path d="M21 3v6h-6"/>',
      print: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v8H6z"/>',
      send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
      upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
      download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
      ban: '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
      camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
      timer: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
      folder: '<path d="M3 7h6l2 2h10v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
      eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
      eyeOff: '<path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-6.5 0-10-7-10-7a21.8 21.8 0 0 1 5.06-5.94"/><path d="M9.9 4.24A10.94 10.94 0 0 1 12 5c6.5 0 10 7 10 7a21.9 21.9 0 0 1-2.12 3.16"/><path d="m1 1 22 22"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/>',
      home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
      book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
      courses: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
      trophy: '<path d="M8 21h8"/><path d="M12 17v4"/><path d="M7 4h10v4a5 5 0 0 1-10 0V4z"/><path d="M5 8a3 3 0 0 0 3 3"/><path d="M19 8a3 3 0 0 1-3 3"/>',
      user: '<path d="M20 21a8 8 0 0 0-16 0"/><circle cx="12" cy="7" r="4"/>',
      users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
      bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
      moon: '<path d="M21 14.5A8.5 8.5 0 1 1 9.5 3 7 7 0 0 0 21 14.5z"/>',
      sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
      check: '<path d="M20 6 9 17l-5-5"/>',
      checkCircle: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
      x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
      lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
      unlock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>',
      play: '<polygon points="6 3 20 12 6 21 6 3"/>',
      pause: '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>',
      stop: '<rect x="6" y="6" width="12" height="12" rx="1"/>',
      code: '<path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/>',
      terminal: '<path d="m4 17 6-5-6-5"/><path d="M12 19h8"/>',
      rocket: '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',
      award: '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>',
      certificate: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="m9 15 2 2 4-4"/>',
      clipboard: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',
      assignment: '<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M8 2h8v4H8z"/><path d="M9 12h6"/><path d="M9 16h6"/>',
      brain: '<path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z"/><path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z"/><path d="M15 13a4.5 4.5 0 0 1-3-4 4.5 4.5 0 0 1-3 4"/><path d="M12 18v4"/>',
      chart: '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
      message: '<path d="M21 15a4 4 0 0 1-4 4H7l-4 4V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"/>',
      settings: '<circle cx="12" cy="12" r="3"/><path d="M12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/>',
      logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
      login: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="m10 17 5-5-5-5"/><path d="M15 12H3"/>',
      star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.9L12 17.8 5.8 21.1 7 14.2 2 9.3l6.9-1z"/>',
      flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
      layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="m22 12.6-8.58 3.91a2 2 0 0 1-1.66 0L2.6 12.6"/><path d="m22 17.6-8.58 3.91a2 2 0 0 1-1.66 0L2.6 17.6"/>',
      grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>',
      clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
      calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
      arrowRight: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
      arrowLeft: '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
      external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
      mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 7L2 7"/>',
      shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
      zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
      html: '<path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/>',
      css: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
      js: '<path d="M20 4 8 12l12 8"/><path d="M4 4v16"/>',
      react: '<circle cx="12" cy="12" r="2"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>',
      backend: '<rect x="2" y="3" width="20" height="8" rx="2"/><rect x="2" y="13" width="20" height="8" rx="2"/><path d="M6 7h.01M6 17h.01"/>',
      python: '<path d="M12 2C7 2 7 5 7 5v3h5v1H6s-5 0-5 5 5 5 5 5h3v-4h6v4h3s5 0 5-5-5-5-5-5h-5V5s0-3-5-3z"/>',
      devops: '<path d="M12 2v4"/><path d="m6.8 4.8 2.8 2.8"/><path d="M2 12h4"/><path d="m4.8 17.2 2.8-2.8"/><path d="M12 18v4"/><path d="m17.2 19.2-2.8-2.8"/><path d="M18 12h4"/><path d="m19.2 6.8-2.8 2.8"/><circle cx="12" cy="12" r="3"/>',
      data: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
      volume: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9 9 0 0 1 0 14"/>',
      target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
      spark: '<path d="M12 3v3"/><path d="M12 18v3"/><path d="m5.6 5.6 2.1 2.1"/><path d="m16.3 16.3 2.1 2.1"/><path d="M3 12h3"/><path d="M18 12h3"/><path d="m5.6 18.4 2.1-2.1"/><path d="m16.3 7.7 2.1-2.1"/>',
      menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
      plus: '<path d="M12 5v14M5 12h14"/>',
      trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/>',
      edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
      search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
      info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
      warning: '<path d="m10.3 3.9-8.1 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.8-3.1l-8.1-14a2 2 0 0 0-3.4 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
      success: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
      error: '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>',
      admin: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
      grade: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><path d="m9 10 2 2 4-4"/>'
    };
    var body = paths[name] || paths.info;
    return '<span class="ui-icon" data-icon="'+name+'"><svg '+common+'>'+body+'</svg></span>';
  },

  courseIconName: function(course) {
    var c = (course || '').toLowerCase();
    if (c.indexOf('html') !== -1) return 'html';
    if (c.indexOf('css') !== -1) return 'css';
    if (c === 'javascript' || c === 'js') return 'zap';
    if (c.indexOf('react') !== -1) return 'react';
    if (c.indexOf('backend') !== -1) return 'backend';
    if (c.indexOf('python') !== -1) return 'python';
    if (c.indexOf('devops') !== -1) return 'devops';
    if (c.indexOf('data') !== -1) return 'data';
    return 'book';
  },

  // ============================================
  //  MODAL SYSTEM (replaces alert/confirm)
  // ============================================
  _ensureModalRoot: function() {
    var root = document.getElementById('ui-modal-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'ui-modal-root';
      document.body.appendChild(root);
    }
    return root;
  },

  showModal: function(opts) {
    opts = opts || {};
    return new Promise(function(resolve) {
      var root = Utils._ensureModalRoot();
      var overlay = document.createElement('div');
      overlay.className = 'ui-modal-overlay';
      var type = opts.type || 'info'; // info | success | warning | danger | confirm
      var iconName = opts.icon || (type === 'success' ? 'success' : type === 'warning' || type === 'confirm' ? 'warning' : type === 'danger' ? 'error' : 'info');
      var okText = opts.okText || (type === 'confirm' ? 'Confirm' : 'OK');
      var cancelText = opts.cancelText || 'Cancel';
      var showCancel = type === 'confirm' || !!opts.showCancel;

      overlay.innerHTML =
        '<div class="ui-modal" role="dialog" aria-modal="true">' +
          '<div class="ui-modal-icon ui-modal-icon-'+type+'">'+Utils.icon(iconName, 28)+'</div>' +
          '<h3 class="ui-modal-title">'+(opts.title || 'Notice')+'</h3>' +
          '<div class="ui-modal-body">'+(opts.message || '')+'</div>' +
          '<div class="ui-modal-actions">' +
            (showCancel ? '<button type="button" class="btn btn-outline btn-round ui-modal-cancel">'+cancelText+'</button>' : '') +
            '<button type="button" class="btn btn-primary btn-round ui-modal-ok">'+okText+'</button>' +
          '</div>' +
        '</div>';

      function close(val) {
        overlay.classList.add('closing');
        setTimeout(function(){ if (overlay.parentNode) overlay.parentNode.removeChild(overlay); }, 180);
        resolve(val);
      }
      overlay.addEventListener('click', function(e){ if (e.target === overlay && showCancel) close(false); });
      root.appendChild(overlay);
      requestAnimationFrame(function(){ overlay.classList.add('show'); });
      var ok = overlay.querySelector('.ui-modal-ok');
      var cancel = overlay.querySelector('.ui-modal-cancel');
      if (ok) ok.addEventListener('click', function(){ close(true); });
      if (cancel) cancel.addEventListener('click', function(){ close(false); });
      setTimeout(function(){ if (ok) ok.focus(); }, 50);
    });
  },

  alert: function(message, title, type) {
    return Utils.showModal({ title: title || 'Notice', message: String(message || ''), type: type || 'info', okText: 'OK' });
  },

  confirm: function(message, title, opts) {
    opts = opts || {};
    return Utils.showModal({
      title: title || 'Please confirm',
      message: String(message || ''),
      type: 'confirm',
      okText: opts.okText || 'Yes, continue',
      cancelText: opts.cancelText || 'Cancel',
      icon: opts.icon || 'warning'
    });
  },

  // Password visibility toggle


  // GIIT brand logo: light vs dark
  applyBrandLogos: function(root) {
    root = root || document;
    var isDark = !!(document.body && document.body.classList.contains('dark-mode'));
    var src = isDark ? 'logo-dark.png' : 'logo.png';
    var imgs = root.querySelectorAll('img.brand-logo, img[data-brand-logo], .navbar-brand img, .sidebar-brand img, .auth-logo img, .logo-area img');
    for (var i = 0; i < imgs.length; i++) {
      var img = imgs[i];
      var cur = img.getAttribute('src') || '';
      // only manage GIIT brand logos
      if (cur && cur.indexOf('logo') === -1 && !img.classList.contains('brand-logo') && !img.hasAttribute('data-brand-logo')) continue;
      img.classList.add('brand-logo');
      img.setAttribute('data-brand-logo', '1');
      img.alt = img.alt || 'GIIT Africa';
      if (img.getAttribute('src') !== src) img.setAttribute('src', src);
    }
  },

  hydrateIcons: function(root) {
    root = root || document;
    if (!Utils.icon) return;
    var nodes = root.querySelectorAll('[data-icon]');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var name = el.getAttribute('data-icon');
      if (!name) continue;
      var parent = el.parentElement;
      var big = el.classList.contains('feature-icon') || el.classList.contains('course-icon') || el.classList.contains('stat-icon') || el.classList.contains('nav-icon') || el.classList.contains('hero-icon') || el.classList.contains('brand-mark') || (parent && (parent.classList.contains('feature-icon') || parent.classList.contains('course-icon')));
      var size = big ? 26 : (el.classList.contains('logo-icon') ? 28 : 18);
      el.innerHTML = Utils.icon(name, size);
    }
  },


  bindPasswordToggles: function(root) {
    root = root || document;
    function applyOne(input) {
      if (!input || input.getAttribute('data-eye-bound') === '1') return;
      input.setAttribute('data-eye-bound', '1');

      // Ensure wrapper
      var wrap = input.closest ? input.closest('.password-field') : null;
      if (!wrap) {
        wrap = document.createElement('div');
        wrap.className = 'password-field';
        input.parentNode.insertBefore(wrap, input);
        wrap.appendChild(input);
      }

      var btn = wrap.querySelector('.password-toggle');
      if (!btn) {
        btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'password-toggle';
        btn.setAttribute('aria-label', 'Show password');
        wrap.appendChild(btn);
      }
      btn.type = 'button';

      function setIcon(show) {
        try {
          if (window.Utils && typeof Utils.icon === 'function') {
            var svg = Utils.icon(show ? 'eyeOff' : 'eye', 18);
            if (svg && svg.indexOf('<svg') !== -1) {
              btn.innerHTML = svg;
              return;
            }
          }
        } catch (e) {}
        btn.textContent = show ? 'Hide' : 'Show';
      }

      setIcon(false);
      btn.onclick = function(e) {
        if (e) { e.preventDefault(); e.stopPropagation(); }
        var show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        setIcon(show);
        btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
        return false;
      };
    }

    // 1) existing wraps
    var wraps = root.querySelectorAll('.password-field input');
    for (var i = 0; i < wraps.length; i++) applyOne(wraps[i]);
    // 2) any leftover plain password inputs
    var plains = root.querySelectorAll('input[type="password"]');
    for (var j = 0; j < plains.length; j++) applyOne(plains[j]);
  }, };

Utils.initDarkMode();
Utils.initPushNotifications();
