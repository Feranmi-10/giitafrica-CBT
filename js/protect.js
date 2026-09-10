// ============================================
// SOURCE CODE PROTECTION (UI-safe)
// Does NOT block normal clicks/forms/buttons.
// Copying can still be restricted by admin setting.
// ============================================

var Protect = {
  copyAllowed: false,
  _loaded: false,

  init: function() {
    this._bindGuards();
    this.loadSettings();
  },

  loadSettings: async function() {
    try {
      this._settingsTries = (this._settingsTries || 0) + 1;
      if (typeof db === 'undefined') {
        if (this._settingsTries < 12) {
          var self = this;
          setTimeout(function() { self.loadSettings(); }, 700);
        }
        return;
      }
      var doc = await db.collection('platform_settings').doc('general').get();
      if (doc.exists) {
        var d = doc.data() || {};
        this.copyAllowed = d.allowCodeCopy === true;
      } else {
        this.copyAllowed = false;
      }
      this._loaded = true;
      this.applyCopyButtons();
      this.applySelectionCss();
    } catch (e) {
      this.copyAllowed = false;
      this._loaded = true;
      this.applyCopyButtons();
      this.applySelectionCss();
    }
  },

  isEditableTarget: function(el) {
    if (!el) return false;
    var tag = (el.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON' || tag === 'A' || tag === 'LABEL') return true;
    if (el.isContentEditable) return true;
    if (el.closest) {
      if (el.closest('input, textarea, select, button, a, label, .btn, .user-avatar, .profile-dropdown, .navbar, .modal, .form-control, .option-item, .quiz-option, .nav-item, .category-card')) return true;
    }
    return false;
  },

  applyCopyButtons: function() {
    var btns = document.querySelectorAll('.ce-copy-btn, [data-copy-code], .copy-code-btn, .code-copy-btn, .mini-project-copy-btn');
    for (var i = 0; i < btns.length; i++) {
      if (this.copyAllowed) {
        btns[i].disabled = false;
        btns[i].classList.remove('copy-disabled');
        btns[i].style.display = '';
        btns[i].title = 'Copy code';
      } else {
        // keep mini-project admin handling elsewhere; default hide lesson copy
        if (btns[i].classList.contains('mini-project-copy-btn')) continue;
        btns[i].classList.add('copy-disabled');
        btns[i].title = 'Copying disabled by admin';
      }
    }
  },

  applySelectionCss: function() {
    var style = document.getElementById('protect-select-style');
    if (!style) {
      style = document.createElement('style');
      style.id = 'protect-select-style';
      document.head.appendChild(style);
    }
    // IMPORTANT: never set pointer-events:none on body/UI
    if (this.copyAllowed) {
      style.textContent =
        'body{-webkit-user-select:text;-moz-user-select:text;user-select:text;}' +
        'input,textarea,select,button,a,label,.btn{pointer-events:auto !important;}';
    } else {
      // Allow selecting form fields and common UI; soft-protect page text only
      style.textContent =
        'body{-webkit-user-select:none;-moz-user-select:none;user-select:none;}' +
        'input,textarea,select,button,a,label,.btn,.form-control,.user-avatar,.profile-dropdown,' +
        '.navbar,.nav-item,.category-card,.option-item,.quiz-option,.modal,.ce-root,.ce-code,' +
        'pre,code,.card h1,.card h2,.card h3{-webkit-user-select:text;-moz-user-select:text;user-select:text;}' +
        'input,textarea,select,button,a,label,.btn,.user-avatar,.profile-dropdown,.navbar a,' +
        '.nav-item,.category-card,.option-item{pointer-events:auto !important; cursor:pointer;}';
    }
  },

  _bindGuards: function() {
    var self = this;

    // Right-click: block only on non-editable areas
    document.addEventListener('contextmenu', function(e) {
      if (self.isEditableTarget(e.target)) return true;
      if (self.copyAllowed) return true;
      e.preventDefault();
      return false;
    }, true);

    // Hotkeys: do not block normal UI shortcuts needed for forms
    document.addEventListener('keydown', function(e) {
      // Never interfere with typing in fields
      if (self.isEditableTarget(e.target) || self.isEditableTarget(document.activeElement)) return true;

      if (e.key === 'F12' || e.keyCode === 123) { e.preventDefault(); return false; }
      if (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'i' || e.key === 'J' || e.key === 'j' || e.key === 'C' || e.key === 'c')) {
        e.preventDefault(); return false;
      }
      if (e.ctrlKey && (e.key === 'u' || e.key === 'U')) { e.preventDefault(); return false; }
      // allow Ctrl+S in editors if needed; still soft-block page save
      if (e.ctrlKey && (e.key === 's' || e.key === 'S' || e.key === 'p' || e.key === 'P')) {
        e.preventDefault(); return false;
      }
      if (e.ctrlKey && (e.key === 'c' || e.key === 'C')) {
        if (self.copyAllowed) return true;
        e.preventDefault();
        return false;
      }
      return true;
    }, true);

    // CRITICAL FIX: do NOT blanket-prevent selectstart (it can break clicks on some mobile/desktop browsers)
    document.addEventListener('selectstart', function(e) {
      if (self.copyAllowed) return true;
      if (self.isEditableTarget(e.target)) return true;
      // allow selection in content areas that need it
      if (e.target && e.target.closest && e.target.closest('.ce-root, pre, code, .allow-select')) return true;
      // soft block only pure text nodes outside UI
      return true; // never preventDefault here
    }, true);

    document.addEventListener('dragstart', function(e) {
      if (self.isEditableTarget(e.target)) return true;
      if (e.target && e.target.tagName === 'IMG') {
        e.preventDefault();
        return false;
      }
      return true;
    }, true);

    document.addEventListener('copy', function(e) {
      if (self.copyAllowed) return true;
      if (self.isEditableTarget(document.activeElement) || self.isEditableTarget(e.target)) return true;
      e.preventDefault();
      return false;
    }, true);

    document.addEventListener('cut', function(e) {
      if (self.copyAllowed) return true;
      if (self.isEditableTarget(document.activeElement) || self.isEditableTarget(e.target)) return true;
      e.preventDefault();
      return false;
    }, true);
  }
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', function() { Protect.init(); });
} else {
  Protect.init();
}
