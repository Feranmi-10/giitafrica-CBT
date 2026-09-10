// ============================================
// AUTHENTICATION MODULE
// ============================================

var Auth = {
  currentUser: null,
  userProfile: null,

  // Initialize auth state listener
  init: function() {
    auth.onAuthStateChanged(async function(user) {
      Auth.currentUser = user;
      if (user) {
        await Auth.loadUserProfile(user.uid);
        Auth.updateNavbar();
      } else {
        Auth.userProfile = null;
        Auth.updateNavbar();
      }
    });
  },

  // Register new student
  register: async function(email, password, displayName, avatarFile) {
    try {
      Utils.showLoading('Creating your account...');

      var userCredential = await auth.createUserWithEmailAndPassword(email, password);
      var user = userCredential.user;

      await user.updateProfile({ displayName: displayName });

      // Send email verification
      var isFirstAdminCheck = email.toLowerCase().trim() === ADMIN_EMAIL.toLowerCase().trim();
      if (!isFirstAdminCheck) {
        try { await user.sendEmailVerification(); } catch(ev) { console.log('Verify email error:', ev); }
      }

      // Determine role based on email
      var role = (email.toLowerCase().trim() === ADMIN_EMAIL.toLowerCase().trim()) ? 'admin' : 'student';

      // Handle avatar
      var avatarURL = '';
      if (avatarFile) {
        avatarURL = await Auth.processAvatar(user.uid, avatarFile);
      }

      // Create user profile in Firestore
      await db.collection('users').doc(user.uid).set({
        uid: user.uid,
        displayName: displayName,
        email: email,
        avatar: avatarURL,
        role: role,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        totalQuizzes: 0,
        averageScore: 0,
        bestScore: 0
      });

      Utils.hideLoading();
      Utils.showToast('Account created successfully! ', 'success');
      return user;
    } catch (error) {
      Utils.hideLoading();
      throw error;
    }
  },

  // Process avatar — uses Storage if available, otherwise data URL
  processAvatar: async function(uid, file) {
    // Try Cloudinary first
    try {
      var formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
      formData.append('folder', 'feranmi-cbt/avatars');
      var response = await fetch('https://api.cloudinary.com/v1_1/' + CLOUDINARY_CLOUD_NAME + '/image/upload', { method: 'POST', body: formData });
      var data = await response.json();
      if (data.secure_url) return data.secure_url;
    } catch(e) {
      console.log('Cloudinary failed, using fallback:', e);
    }
    // Fallback: compress to small data URL
    return await Auth.fileToDataURL(file);
  },

  // Convert file to small data URL
  fileToDataURL: function(file) {
    return new Promise(function(resolve) {
      var reader = new FileReader();
      reader.onload = function(e) {
        var img = new Image();
        img.onload = function() {
          var canvas = document.createElement('canvas');
          var size = 80;
          canvas.width = size;
          canvas.height = size;
          var ctx = canvas.getContext('2d');
          var min = Math.min(img.width, img.height);
          var sx = (img.width - min) / 2;
          var sy = (img.height - min) / 2;
          ctx.drawImage(img, sx, sy, min, min, 0, 0, size, size);
          resolve(canvas.toDataURL('image/jpeg', 0.6));
        };
        img.onerror = function() { resolve(''); };
        img.src = e.target.result;
      };
      reader.onerror = function() { resolve(''); };
      reader.readAsDataURL(file);
    });
  },

  // Login user
  login: async function(email, password) {
    try {
      Utils.showLoading('Signing you in...');
      var userCredential = await auth.signInWithEmailAndPassword(email, password);
      Utils.hideLoading();
      Utils.showToast('Welcome back! ', 'success');
      return userCredential.user;
    } catch (error) {
      Utils.hideLoading();
      throw error;
    }
  },

  // Logout user
  logout: async function() {
    try {
      await auth.signOut();
      Auth.currentUser = null;
      Auth.userProfile = null;
      Utils.showToast('Logged out successfully', 'info');
      window.location.href = 'index.html';
    } catch (error) {
      Utils.showToast('Logout failed: ' + error.message, 'error');
    }
  },

  // Load user profile from Firestore
  loadUserProfile: async function(uid) {
    try {
      // Check if user is blocked
      var blockedDoc = await db.collection('blocked_users').doc(uid).get();
      if (blockedDoc.exists) {
        Utils.showToast('Your account has been removed by the administrator.', 'error', 5000);
        await auth.signOut();
        Auth.currentUser = null;
        Auth.userProfile = null;
        window.location.href = 'login.html';
        return;
      }
      var doc = await db.collection('users').doc(uid).get();
      if (doc.exists) {
        Auth.userProfile = doc.data();

        // Auto-fix: ensure admin email always has admin role
        if (Auth.currentUser && Auth.currentUser.email &&
            Auth.currentUser.email.toLowerCase().trim() === ADMIN_EMAIL.toLowerCase().trim() &&
            Auth.userProfile.role !== 'admin') {
          await db.collection('users').doc(uid).update({ role: 'admin' });
          Auth.userProfile.role = 'admin';
        }
      } else {
        var role = (Auth.currentUser.email &&
                    Auth.currentUser.email.toLowerCase().trim() === ADMIN_EMAIL.toLowerCase().trim())
                    ? 'admin' : 'student';

        Auth.userProfile = {
          uid: uid,
          displayName: Auth.currentUser.displayName || 'Student',
          email: Auth.currentUser.email,
          avatar: '',
          role: role,
          totalQuizzes: 0,
          averageScore: 0,
          bestScore: 0
        };
        await db.collection('users').doc(uid).set(Auth.userProfile);
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  },

  // Upload/update avatar
  uploadAvatar: async function(uid, file) {
    try {
      var url = await Auth.processAvatar(uid, file);
      await db.collection('users').doc(uid).update({ avatar: url });
      if (Auth.userProfile) Auth.userProfile.avatar = url;
      return url;
    } catch (error) {
      console.error('Avatar upload error:', error);
      return '';
    }
  },

  // Update user profile
  updateProfile: async function(data) {
    if (!Auth.currentUser) return;
    try {
      await db.collection('users').doc(Auth.currentUser.uid).update(data);
      Auth.userProfile = Object.assign({}, Auth.userProfile, data);
      Utils.showToast('Profile updated! ', 'success');
    } catch (error) {
      Utils.showToast('Update failed: ' + error.message, 'error');
    }
  },

  // Save quiz result — FIXED: saves cleanly, no bloated data
  saveQuizResult: async function(resultData) {
    // Use Firebase's direct auth reference as fallback
    var user = Auth.currentUser || auth.currentUser;
    if (!user) {
      console.error('No authenticated user found for saving result');
      return;
    }
    try {
      // 1. Update user stats
      var userRef = db.collection('users').doc(user.uid);
      var doc = await userRef.get();
      var userData = doc.data();

      var newTotal = (userData.totalQuizzes || 0) + 1;
      var currentAvg = userData.averageScore || 0;
      var newAvg = ((currentAvg * (newTotal - 1)) + resultData.percentage) / newTotal;
      var newBest = Math.max(userData.bestScore || 0, resultData.percentage);

      await userRef.update({
        totalQuizzes: newTotal,
        averageScore: Math.round(newAvg * 100) / 100,
        bestScore: newBest,
        lastQuizDate: firebase.firestore.FieldValue.serverTimestamp()
      });

      // 2. Save submission (keep it lightweight — no full answers array)
      var submissionData = {
        userId: user.uid,
        userName: (Auth.userProfile && Auth.userProfile.displayName) || user.displayName || 'Unknown',
        userEmail: user.email || '',
        category: resultData.category || '',
        score: resultData.score || 0,
        total: resultData.total || 0,
        percentage: resultData.percentage || 0,
        grade: resultData.grade || 'N/A',
        timeUsed: resultData.timeUsed || '00:00',
        submittedAt: firebase.firestore.FieldValue.serverTimestamp()
      };

      await db.collection('submissions').add(submissionData);
      console.log(' Submission saved successfully!');

    } catch (error) {
      console.error(' Error saving result:', error);
      // Try a simpler save as fallback
      try {
        await db.collection('submissions').add({
          userId: user.uid,
          userName: user.displayName || 'Unknown',
          userEmail: user.email || '',
          category: resultData.category || '',
          score: resultData.score || 0,
          total: resultData.total || 0,
          percentage: resultData.percentage || 0,
          grade: resultData.grade || 'N/A',
          timeUsed: resultData.timeUsed || '00:00',
          submittedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        console.log(' Submission saved (fallback)');
      } catch (e2) {
        console.error(' Fallback save also failed:', e2);
      }
    }
  },

  // Check if current user is admin
  isAdmin: function() {
    if (!Auth.currentUser) return false;
    var isAdminEmail = Auth.currentUser.email &&
      Auth.currentUser.email.toLowerCase().trim() === ADMIN_EMAIL.toLowerCase().trim();
    var hasAdminRole = Auth.userProfile && Auth.userProfile.role === 'admin';
    return isAdminEmail && hasAdminRole;
  },

  // Check if an email is the admin email
  isAdminEmail: function(email) {
    return email && email.toLowerCase().trim() === ADMIN_EMAIL.toLowerCase().trim();
  },

  // Update navbar based on auth state
  updateNavbar: function() {
    var navLinks = document.getElementById('nav-links');
    if (!navLinks) return;
    var user = Auth.currentUser;
    var profile = Auth.userProfile;

    if (user && profile) {
      var name = profile.displayName || user.displayName || 'User';
      var avatarHTML = profile.avatar
        ? '<img src="'+profile.avatar+'" alt="avatar">'
        : '<div class="avatar-placeholder">'+Utils.getInitials(name)+'</div>';
      var adminLink = Auth.isAdmin()
        ? '<a href="admin.html"><span data-icon="admin"></span> Admin</a>'
        : '';
      var moon = document.body.classList.contains('dark-mode') ? 'sun' : 'moon';
      navLinks.innerHTML =
        '<a href="categories.html"><span data-icon="book"></span> Categories</a>' +
        '<a href="mixed-quiz.html"><span data-icon="brain"></span> Mixed Quiz</a>' +
        '<a href="leaderboard.html"><span data-icon="trophy"></span> Leaderboard</a>' +
        adminLink +
        '<div class="nav-divider"></div>' +
        '<button onclick="Utils.toggleDarkMode(); Auth.updateNavbar();" class="theme-toggle" id="theme-toggle"><span data-icon="'+moon+'"></span></button>' +
        '<div class="profile-dropdown">' +
          '<div class="user-avatar" onclick="Auth.toggleMenu(event)">'+avatarHTML+'</div>' +
          '<div class="profile-dropdown-menu" id="profile-menu">' +
            '<div class="dropdown-header">' +
              '<div style="font-weight:600;">'+Utils.escapeHtml(name)+'</div>' +
              '<div style="font-size:12px;color:var(--text-muted);">'+Utils.escapeHtml(user.email)+'</div>' +
            '</div>' +
            '<a href="profile.html"><span data-icon="user"></span> My Profile</a>' +
            '<a href="categories.html"><span data-icon="book"></span> Take Quiz</a>' +
            (Auth.isAdmin() ? '<a href="admin.html"><span data-icon="admin"></span> Admin Dashboard</a>' : '') +
            '<button onclick="Auth.logout()"><span data-icon="logout"></span> Logout</button>' +
          '</div>' +
        '</div>';
      if (window.Utils && Utils.hydrateIcons) Utils.hydrateIcons(navLinks);
      else if (window.Utils && Utils.icon) {
        var nodes = navLinks.querySelectorAll('[data-icon]');
        for (var i=0;i<nodes.length;i++) {
          var n = nodes[i].getAttribute('data-icon');
          if (n) nodes[i].innerHTML = Utils.icon(n, 18);
        }
      }
      if (window.Utils && Utils.applyBrandLogos) Utils.applyBrandLogos(document);
    } else {
      var moon = document.body.classList.contains('dark-mode') ? 'sun' : 'moon';
      navLinks.innerHTML =
        '<a href="categories.html"><span data-icon="book"></span> Categories</a>' +
        '<a href="mixed-quiz.html"><span data-icon="brain"></span> Mixed Quiz</a>' +
        '<a href="leaderboard.html"><span data-icon="trophy"></span> Leaderboard</a>' +
        '<div class="nav-divider"></div>' +
        '<button onclick="Utils.toggleDarkMode(); Auth.updateNavbar();" class="theme-toggle" id="theme-toggle"><span data-icon="'+moon+'"></span></button>' +
        '<a href="login.html" class="btn btn-outline btn-sm btn-round"><span data-icon="login"></span> Login</a>' +
        '<a href="register.html" class="btn btn-primary btn-sm btn-round"><span data-icon="user"></span> Sign Up</a>' +
        '<a href="admin-login.html" class="btn btn-ghost btn-sm btn-round"><span data-icon="admin"></span> Admin</a>';
      if (window.Utils && Utils.hydrateIcons) Utils.hydrateIcons(navLinks);
      else if (window.Utils && Utils.icon) {
        var nodes = navLinks.querySelectorAll('[data-icon]');
        for (var i=0;i<nodes.length;i++) {
          var n = nodes[i].getAttribute('data-icon');
          if (n) nodes[i].innerHTML = Utils.icon(n, 18);
        }
      }
      if (window.Utils && Utils.applyBrandLogos) Utils.applyBrandLogos(document);
    }
  },

  toggleMenu: function(e) {
    if (e && e.stopPropagation) e.stopPropagation();
    return Auth.toggleProfileMenu(e);
  },

  toggleProfileMenu: function(e) {
    if (e && e.stopPropagation) e.stopPropagation();
    if (e && e.preventDefault) e.preventDefault();
    var menu = document.getElementById('profile-menu');
    if (!menu) return;
    var open = menu.classList.toggle('show');
    // close on outside click (once bound)
    if (open) {
      setTimeout(function() {
        document.addEventListener('click', function handler(ev) {
          if (!ev.target.closest || !ev.target.closest('.profile-dropdown')) {
            menu.classList.remove('show');
            document.removeEventListener('click', handler);
          }
        });
      }, 0);
    }
  },

  // Password reset
  resetPassword: async function(email) {
    try {
      Utils.showLoading('Sending reset email...');
      await auth.sendPasswordResetEmail(email);
      Utils.hideLoading();
      Utils.showToast('Password reset email sent! ', 'success');
    } catch (error) {
      Utils.hideLoading();
      throw error;
    }
  },

  // Get friendly error message
  loginWithGoogle: async function() {
    try {
      Utils.showLoading('Signing in with Google...');
      var provider = new firebase.auth.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      var result;
      try {
        result = await auth.signInWithPopup(provider);
      } catch (popupErr) {
        // Common hosted issues: popup blocked / third-party cookies
        if (popupErr && (popupErr.code === 'auth/popup-blocked' || popupErr.code === 'auth/cancelled-popup-request' || popupErr.code === 'auth/operation-not-supported-in-this-environment')) {
          Utils.hideLoading();
          Utils.showToast('Popup blocked — redirecting to Google…', 'info');
          await auth.signInWithRedirect(provider);
          return null;
        }
        throw popupErr;
      }
      var user = result.user;
      var doc = await db.collection('users').doc(user.uid).get();
      if (!doc.exists) {
        var adminEmail = (typeof ADMIN_EMAIL !== 'undefined' ? ADMIN_EMAIL : (typeof FIRST_ADMIN_EMAIL !== 'undefined' ? FIRST_ADMIN_EMAIL : ''));
        var isAdmin = user.email && adminEmail && user.email.toLowerCase().trim() === adminEmail.toLowerCase().trim();
        await db.collection('users').doc(user.uid).set({
          uid: user.uid,
          displayName: user.displayName || 'Google User',
          email: user.email,
          avatar: user.photoURL || '',
          role: isAdmin ? 'admin' : 'student',
          status: 'approved',
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
          totalQuizzes: 0,
          averageScore: 0,
          bestScore: 0
        });
      }
      await Auth.loadUserProfile(user.uid);
      Utils.hideLoading();
      Utils.showToast('Welcome, ' + (user.displayName || 'User') + '! ', 'success');
      return user;
    } catch (error) {
      Utils.hideLoading();
      console.error('Google sign-in error:', error);
      if (error && error.code === 'auth/popup-closed-by-user') return null;
      var msg = 'Google sign-in failed';
      if (error && error.code === 'auth/unauthorized-domain') {
        msg = 'Domain not authorized. Add this site domain in Firebase Auth → Settings → Authorized domains';
      } else if (error && error.code === 'auth/popup-blocked') {
        msg = 'Popup blocked by browser. Allow popups and try again';
      } else if (error && error.code === 'auth/network-request-failed') {
        msg = 'Network error during Google sign-in. Check connection';
      } else if (error && error.message) {
        msg = 'Google sign-in failed: ' + error.message;
      }
      Utils.showToast(msg, 'error', 6000);
      throw error;
    }
  },

  getErrorMessage: function(code) {
    var messages = {
      'auth/email-already-in-use': 'This email is already registered. Try logging in instead.',
      'auth/weak-password': 'Password should be at least 6 characters.',
      'auth/invalid-email': 'Please enter a valid email address.',
      'auth/user-not-found': 'No account found with this email.',
      'auth/wrong-password': 'Incorrect password. Please try again.',
      'auth/too-many-requests': 'Too many attempts. Please wait a moment.',
      'auth/network-request-failed': 'Network error. Check your connection.',
      'auth/invalid-credential': 'Invalid email or password. Please check and try again.'
    };
    return messages[code] || 'An error occurred. Please try again.';
  }
};

// Initialize auth on load
document.addEventListener('DOMContentLoaded', function() {
  Auth.init();
});

// Complete Google redirect sign-in (when popup is blocked)
document.addEventListener('DOMContentLoaded', function() {
  if (!window.auth || !auth.getRedirectResult) return;
  auth.getRedirectResult().then(async function(result) {
    if (!result || !result.user) return;
    try {
      Utils.showLoading('Finishing Google sign-in...');
      var user = result.user;
      var doc = await db.collection('users').doc(user.uid).get();
      if (!doc.exists) {
        var adminEmail = (typeof ADMIN_EMAIL !== 'undefined' ? ADMIN_EMAIL : '');
        var isAdmin = user.email && adminEmail && user.email.toLowerCase().trim() === adminEmail.toLowerCase().trim();
        await db.collection('users').doc(user.uid).set({
          uid: user.uid,
          displayName: user.displayName || 'Google User',
          email: user.email,
          avatar: user.photoURL || '',
          role: isAdmin ? 'admin' : 'student',
          status: 'approved',
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
          totalQuizzes: 0, averageScore: 0, bestScore: 0
        });
      }
      await Auth.loadUserProfile(user.uid);
      Utils.hideLoading();
      Utils.showToast('Welcome, ' + (user.displayName || 'User') + '! ', 'success');
      if (Auth.isAdmin && Auth.isAdmin()) window.location.href = 'admin.html';
      else if (/register|login/i.test(window.location.pathname)) window.location.href = 'categories.html';
    } catch (e) {
      Utils.hideLoading();
      console.error(e);
    }
  }).catch(function(e){ console.error('Google redirect error', e); });
});

