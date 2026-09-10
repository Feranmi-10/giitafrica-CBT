// ============================================
// ADMIN DASHBOARD MODULE
// ============================================

var Admin = {
  currentSection: 'dashboard',
  categories: [],
  questions: [],
  submissions: [],

  // Initialize admin — called ONLY after admin access is confirmed
  init: function() {
    this.setupNavigation();
    this.showSection('dashboard');
  },

  // Setup sidebar navigation
  setupNavigation: function() {
    var items = document.querySelectorAll('.nav-item[data-section]');
    for (var i = 0; i < items.length; i++) {
      (function(item) {
        item.style.cursor = 'pointer';
        item.addEventListener('click', function(e) {
          e.preventDefault();
          var section = item.getAttribute('data-section') || (item.dataset && item.dataset.section);
          if (!section) return;
          var allItems = document.querySelectorAll('.nav-item');
          for (var j = 0; j < allItems.length; j++) allItems[j].classList.remove('active');
          item.classList.add('active');
          Admin.showSection(section);
        });
      })(items[i]);
    }
    if (Admin._hydrateAdminIcons) Admin._hydrateAdminIcons(document);
  },

  // Show a section
  showSection: async function(section) {
    this.currentSection = section;
    var content = document.getElementById('admin-content');

    switch (section) {
      case 'dashboard': await this.renderDashboard(content); break;
      case 'add-question': await this.renderAddQuestion(content); break;
      case 'manage-questions': await this.renderManageQuestions(content); break;
      case 'categories': await this.renderCategories(content); break;
      case 'submissions': await this.renderSubmissions(content); break;
      case 'timer': await this.renderTimerSettings(content); break;
      case 'users': await this.renderUsers(content); break;
      case 'certificates': await this.renderCertificates(content); break;
      case 'settings': await this.renderSettings(content); break;
    }

    // Close sidebar on mobile
    if (window.innerWidth <= 900) {
      var sidebar = document.getElementById('admin-sidebar');
      if (sidebar) sidebar.classList.remove('show');
    }
    if (Admin._hydrateAdminIcons) {
      Admin._hydrateAdminIcons(document.getElementById('admin-content'));
      Admin._hydrateAdminIcons(document.getElementById('admin-sidebar'));
    }
  },

  // ============ DASHBOARD ============
  renderDashboard: async function(container) {
    try {
      var results = await Promise.all([
        db.collection('users').get(),
        db.collection('submissions').get(),
        db.collection('questions').get(),
        db.collection('categories').get()
      ]);

      var usersSnap = results[0];
      var subsSnap = results[1];
      var questionsSnap = results[2];
      var catsSnap = results[3];

      var totalUsers = usersSnap.size;
      var totalQuizzes = subsSnap.size;
      var totalQuestions = questionsSnap.size;

      var totalScore = 0;
      subsSnap.forEach(function(doc) {
        totalScore += doc.data().percentage || 0;
      });
      var avgScore = totalQuizzes > 0 ? Math.round(totalScore / totalQuizzes) : 0;

      var recentSubs = [];
      subsSnap.forEach(function(doc) {
        recentSubs.push({ id: doc.id, data: doc.data() });
      });
      recentSubs.sort(function(a, b) {
        var aTime = a.data.submittedAt ? a.data.submittedAt.seconds : 0;
        var bTime = b.data.submittedAt ? b.data.submittedAt.seconds : 0;
        return bTime - aTime;
      });

      var recentHtml = '';
      var limit = Math.min(recentSubs.length, 10);
      for (var i = 0; i < limit; i++) {
        var sub = recentSubs[i].data;
        var badgeClass = sub.percentage >= 70 ? 'badge-easy' : sub.percentage >= 40 ? 'badge-medium' : 'badge-hard';
        var dateStr = sub.submittedAt ? new Date(sub.submittedAt.seconds * 1000).toLocaleDateString() : 'N/A';
        recentHtml +=
          '<tr>' +
            '<td><strong>' + Utils.escapeHtml(sub.userName || 'Unknown') + '</strong></td>' +
            '<td>' + Utils.escapeHtml(sub.category || '') + '</td>' +
            '<td>' + sub.score + '/' + sub.total + ' (' + sub.percentage + '%)</td>' +
            '<td><span class="badge ' + badgeClass + '">' + sub.grade + '</span></td>' +
            '<td>' + dateStr + '</td>' +
          '</tr>';
      }
      if (recentSubs.length === 0) {
        recentHtml = '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:32px;">No submissions yet</td></tr>';
      }

      container.innerHTML =
        '<div class="admin-topbar">' +
          '<h1><span data-icon="chart"></span> Dashboard</h1>' +
          '<button onclick="Utils.toggleDarkMode()" class="theme-toggle" id="theme-toggle">' +
            (document.body.classList.contains('dark-mode') ? '<span data-icon="sun"></span>' : '<span data-icon="moon"></span>') +
          '</button>' +
        '</div>' +
        '<div class="stats-grid">' +
          '<div class="card stat-card"><div class="stat-icon" style="background:rgba(108,99,255,0.15);color:var(--primary);"><span data-icon="users"></span></div><div class="stat-info"><div class="stat-number">' + totalUsers + '</div><div class="stat-label">Total Students</div></div></div>' +
          '<div class="card stat-card"><div class="stat-icon" style="background:rgba(67,233,123,0.15);color:var(--accent);"><span data-icon="edit"></span></div><div class="stat-info"><div class="stat-number">' + totalQuizzes + '</div><div class="stat-label">Quizzes Taken</div></div></div>' +
          '<div class="card stat-card"><div class="stat-icon" style="background:rgba(255,101,132,0.15);color:var(--secondary);"><span data-icon="chart"></span></div><div class="stat-info"><div class="stat-number">' + avgScore + '%</div><div class="stat-label">Average Score</div></div></div>' +
          '<div class="card stat-card"><div class="stat-icon" style="background:rgba(255,154,68,0.15);color:var(--accent-orange);">❓</div><div class="stat-info"><div class="stat-number">' + totalQuestions + '</div><div class="stat-label">Total Questions</div></div></div>' +
        '</div>' +
        '<div class="card">' +
          '<h3 style="margin-bottom:16px;"><span data-icon="clipboard"></span> Recent Submissions</h3>' +
          '<div class="table-wrapper"><table class="data-table"><thead><tr><th>Student</th><th>Category</th><th>Score</th><th>Grade</th><th>Date</th></tr></thead>' +
          '<tbody>' + recentHtml + '</tbody></table></div>' +
        '</div>';
    } catch (error) {
      container.innerHTML = '<div class="card text-center" style="padding:48px;"><p>Error loading dashboard: ' + error.message + '</p></div>';
    }
  },

  // ============ ADD QUESTION ============
  renderAddQuestion: async function(container) {
    await this.loadCategories();

    var catOptions = '<option value="">Select Category</option>';
    for (var i = 0; i < this.categories.length; i++) {
      catOptions += '<option value="' + this.categories[i].id + '">' + Utils.escapeHtml(this.categories[i].name) + '</option>';
    }

    container.innerHTML =
      '<div class="admin-topbar"><h1><span data-icon="plus"></span> Add Question</h1></div>' +
      '<div class="card" style="max-width:700px;">' +
        '<form id="add-question-form" onsubmit="Admin.handleAddQuestion(event)">' +
          '<div class="form-group"><label>Category *</label><select class="form-control" id="q-category" required>' + catOptions + '</select></div>' +
          '<div class="form-group"><label>Question *</label><textarea class="form-control" id="q-text" placeholder="Enter the question..." required></textarea></div>' +
          '<div class="form-group"><label>Option A *</label><input type="text" class="form-control" id="q-opt-a" placeholder="Option A" required></div>' +
          '<div class="form-group"><label>Option B *</label><input type="text" class="form-control" id="q-opt-b" placeholder="Option B" required></div>' +
          '<div class="form-group"><label>Option C *</label><input type="text" class="form-control" id="q-opt-c" placeholder="Option C" required></div>' +
          '<div class="form-group"><label>Option D *</label><input type="text" class="form-control" id="q-opt-d" placeholder="Option D" required></div>' +
          '<div class="form-group"><label>Correct Answer *</label><select class="form-control" id="q-correct" required><option value="">Select correct answer</option><option value="0">Option A</option><option value="1">Option B</option><option value="2">Option C</option><option value="3">Option D</option></select></div>' +
          '<div class="form-group"><label>Difficulty</label><select class="form-control" id="q-difficulty"><option value="easy">Easy</option><option value="medium" selected>Medium</option><option value="hard">Hard</option></select></div>' +
          '<button type="submit" class="btn btn-primary btn-block btn-lg"><span data-icon="plus"></span> Add Question</button>' +
        '</form>' +
      '</div>';
  },

  handleAddQuestion: async function(e) {
    e.preventDefault();
    var categoryId = document.getElementById('q-category').value;
    var question = document.getElementById('q-text').value.trim();
    var options = [
      document.getElementById('q-opt-a').value.trim(),
      document.getElementById('q-opt-b').value.trim(),
      document.getElementById('q-opt-c').value.trim(),
      document.getElementById('q-opt-d').value.trim()
    ];
    var correctIndex = parseInt(document.getElementById('q-correct').value);
    var difficulty = document.getElementById('q-difficulty').value;

    if (!categoryId || !question || options.some(function(o){return !o;}) || isNaN(correctIndex)) {
      Utils.showToast('Please fill in all fields!', 'error');
      return;
    }

    try {
      Utils.showLoading('Adding question...');
      var catDoc = await db.collection('categories').doc(categoryId).get();
      var categoryName = catDoc.exists ? catDoc.data().name : 'Unknown';

      await db.collection('questions').add({
        categoryId: categoryId,
        categoryName: categoryName,
        question: question,
        options: options,
        correctIndex: correctIndex,
        difficulty: difficulty,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        createdBy: Auth.currentUser.uid
      });

      await db.collection('categories').doc(categoryId).update({
        questionCount: firebase.firestore.FieldValue.increment(1)
      });

      Utils.hideLoading();
      Utils.showToast('Question added successfully! <span data-icon="check"></span>', 'success');
      document.getElementById('add-question-form').reset();
    } catch (error) {
      Utils.hideLoading();
      Utils.showToast('Error: ' + error.message, 'error');
    }
  },

  // ============ MANAGE QUESTIONS ============
  renderManageQuestions: async function(container) {
    try {
      await this.loadCategories();
      Utils.showLoading('Loading questions...');

      var snapshot = await db.collection('questions').get();
      this.questions = [];
      snapshot.forEach(function(doc) {
        Admin.questions.push({ id: doc.id, data: doc.data() });
      });
      // Sort newest first
      this.questions.sort(function(a, b) {
        var aT = a.data.createdAt ? a.data.createdAt.seconds : 0;
        var bT = b.data.createdAt ? b.data.createdAt.seconds : 0;
        return bT - aT;
      });
      Utils.hideLoading();

      var catFilter = '<option value="">All Categories</option>';
      for (var i = 0; i < this.categories.length; i++) {
        catFilter += '<option value="' + this.categories[i].id + '">' + Utils.escapeHtml(this.categories[i].name) + '</option>';
      }

      container.innerHTML =
        '<div class="admin-topbar"><h1><span data-icon="edit"></span> Manage Questions (' + this.questions.length + ')</h1>' +
        '<select class="form-control" id="filter-category" onchange="Admin.filterQuestions()" style="width:auto;">' + catFilter + '</select></div>' +
        '<div class="card"><div class="table-wrapper"><table class="data-table"><thead><tr><th>#</th><th>Question</th><th>Category</th><th>Difficulty</th><th>Actions</th></tr></thead>' +
        '<tbody id="questions-tbody">' + this.renderQuestionsRows(this.questions) + '</tbody></table></div></div>';
    } catch (error) {
      Utils.hideLoading();
      container.innerHTML = '<div class="card text-center" style="padding:48px;"><p>Error: ' + error.message + '</p></div>';
    }
  },

  renderQuestionsRows: function(questions) {
    if (questions.length === 0) {
      return '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:32px;">No questions found</td></tr>';
    }
    var html = '';
    for (var i = 0; i < questions.length; i++) {
      var q = questions[i].data;
      html +=
        '<tr data-category="' + q.categoryId + '">' +
          '<td>' + (i+1) + '</td>' +
          '<td style="max-width:300px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + Utils.escapeHtml(q.question) + '</td>' +
          '<td>' + Utils.escapeHtml(q.categoryName || '') + '</td>' +
          '<td><span class="badge badge-' + (q.difficulty || 'medium') + '">' + (q.difficulty || 'medium') + '</span></td>' +
          '<td><div class="flex gap-1">' +
            '<button class="btn btn-outline btn-sm" onclick="Admin.editQuestion(\'' + questions[i].id + '\')"><span data-icon="edit"></span></button>' +
            '<button class="btn btn-danger btn-sm" onclick="Admin.deleteQuestion(\'' + questions[i].id + '\')"><span data-icon="trash"></span></button>' +
          '</div></td>' +
        '</tr>';
    }
    return html;
  },

  filterQuestions: function() {
    var catId = document.getElementById('filter-category').value;
    var filtered = catId ? this.questions.filter(function(q) { return q.data.categoryId === catId; }) : this.questions;
    document.getElementById('questions-tbody').innerHTML = this.renderQuestionsRows(filtered);
  },

  editQuestion: async function(questionId) {
    var qItem = this.questions.find(function(q) { return q.id === questionId; });
    if (!qItem) return;
    var q = qItem.data;
    await this.loadCategories();

    var catOptions = '';
    for (var i = 0; i < this.categories.length; i++) {
      var sel = this.categories[i].id === q.categoryId ? ' selected' : '';
      catOptions += '<option value="' + this.categories[i].id + '"' + sel + '>' + Utils.escapeHtml(this.categories[i].name) + '</option>';
    }

    var overlay = document.createElement('div');
    overlay.className = 'modal-overlay active';
    overlay.id = 'edit-modal';
    overlay.innerHTML =
      '<div class="modal">' +
        '<div class="modal-header"><h3><span data-icon="edit"></span> Edit Question</h3><button class="modal-close" onclick="document.getElementById(\'edit-modal\').remove()">✕</button></div>' +
        '<form onsubmit="Admin.handleEditQuestion(event, \'' + questionId + '\')">' +
          '<div class="form-group"><label>Category</label><select class="form-control" id="edit-category" required>' + catOptions + '</select></div>' +
          '<div class="form-group"><label>Question</label><textarea class="form-control" id="edit-text" required>' + Utils.escapeHtml(q.question) + '</textarea></div>' +
          '<div class="form-group"><label>Option A</label><input type="text" class="form-control" id="edit-opt-a" value="' + Utils.escapeHtml(q.options[0]) + '" required></div>' +
          '<div class="form-group"><label>Option B</label><input type="text" class="form-control" id="edit-opt-b" value="' + Utils.escapeHtml(q.options[1]) + '" required></div>' +
          '<div class="form-group"><label>Option C</label><input type="text" class="form-control" id="edit-opt-c" value="' + Utils.escapeHtml(q.options[2]) + '" required></div>' +
          '<div class="form-group"><label>Option D</label><input type="text" class="form-control" id="edit-opt-d" value="' + Utils.escapeHtml(q.options[3]) + '" required></div>' +
          '<div class="form-group"><label>Correct Answer</label><select class="form-control" id="edit-correct" required>' +
            '<option value="0"' + (q.correctIndex===0?' selected':'') + '>Option A</option>' +
            '<option value="1"' + (q.correctIndex===1?' selected':'') + '>Option B</option>' +
            '<option value="2"' + (q.correctIndex===2?' selected':'') + '>Option C</option>' +
            '<option value="3"' + (q.correctIndex===3?' selected':'') + '>Option D</option>' +
          '</select></div>' +
          '<div class="form-group"><label>Difficulty</label><select class="form-control" id="edit-difficulty">' +
            '<option value="easy"' + (q.difficulty==='easy'?' selected':'') + '>Easy</option>' +
            '<option value="medium"' + (q.difficulty==='medium'?' selected':'') + '>Medium</option>' +
            '<option value="hard"' + (q.difficulty==='hard'?' selected':'') + '>Hard</option>' +
          '</select></div>' +
          '<button type="submit" class="btn btn-primary btn-block"><span data-icon="download"></span> Save Changes</button>' +
        '</form>' +
      '</div>';
    document.body.appendChild(overlay);
  },

  handleEditQuestion: async function(e, questionId) {
    e.preventDefault();
    try {
      Utils.showLoading('Updating question...');
      var categoryId = document.getElementById('edit-category').value;
      var catDoc = await db.collection('categories').doc(categoryId).get();
      var categoryName = catDoc.exists ? catDoc.data().name : 'Unknown';

      await db.collection('questions').doc(questionId).update({
        categoryId: categoryId,
        categoryName: categoryName,
        question: document.getElementById('edit-text').value.trim(),
        options: [
          document.getElementById('edit-opt-a').value.trim(),
          document.getElementById('edit-opt-b').value.trim(),
          document.getElementById('edit-opt-c').value.trim(),
          document.getElementById('edit-opt-d').value.trim()
        ],
        correctIndex: parseInt(document.getElementById('edit-correct').value),
        difficulty: document.getElementById('edit-difficulty').value,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });

      Utils.hideLoading();
      Utils.showToast('Question updated! <span data-icon="check"></span>', 'success');
      document.getElementById('edit-modal').remove();
      this.showSection('manage-questions');
    } catch (error) {
      Utils.hideLoading();
      Utils.showToast('Error: ' + error.message, 'error');
    }
  },

  deleteQuestion: async function(questionId) {
    if (!(await Utils.confirm('Delete this question?','Delete question',{okText:'Delete'}))) return;
    try {
      var qItem = this.questions.find(function(q) { return q.id === questionId; });
      await db.collection('questions').doc(questionId).delete();

      if (qItem && qItem.data.categoryId) {
        await db.collection('categories').doc(qItem.data.categoryId).update({
          questionCount: firebase.firestore.FieldValue.increment(-1)
        });
      }
      Utils.showToast('Question deleted! <span data-icon="trash"></span>', 'success');
      this.showSection('manage-questions');
    } catch (error) {
      Utils.showToast('Error: ' + error.message, 'error');
    }
  },

  // ============ CATEGORIES ============
  renderCategories: async function(container) {
    try {
      await this.loadCategories();
      var colors = ['blue', 'pink', 'green', 'orange', 'info'];
      var icons = ['<span data-icon="html"></span>', '<span data-icon="css"></span>', '<span data-icon="zap"></span>', '<span data-icon="react"></span>', 'BE', '<span data-icon="devops"></span>', '<span data-icon="phone"></span>', '️'];

      var cardsHtml = '';
      for (var i = 0; i < this.categories.length; i++) {
        var c = this.categories[i];
        cardsHtml +=
          '<div class="card category-card" data-color="' + (c.color || colors[i % colors.length]) + '">' +
            '<div class="cat-icon">' + (c.icon || icons[i % icons.length]) + '</div>' +
            '<h3>' + Utils.escapeHtml(c.name) + '</h3>' +
            '<p class="cat-desc">' + Utils.escapeHtml(c.description || 'No description') + '</p>' +
            '<div class="cat-meta"><span>❓ ' + (c.questionCount || 0) + ' questions</span><span><span data-icon="timer"></span> ' + (c.timer || 10) + ' min</span></div>' +
            '<div class="flex gap-1" style="margin-top:16px;">' +
              '<button class="btn btn-outline btn-sm" onclick="Admin.editCategory(\'' + c.id + '\')"><span data-icon="edit"></span> Edit</button>' +
              '<button class="btn btn-danger btn-sm" onclick="Admin.deleteCategory(\'' + c.id + '\')"><span data-icon="trash"></span> Delete</button>' +
            '</div>' +
          '</div>';
      }

      if (this.categories.length === 0) {
        cardsHtml = '<div class="card text-center" style="padding:48px;grid-column:1/-1;"><p style="font-size:48px;margin-bottom:16px;"><span data-icon="folder"></span></p><p style="color:var(--text-muted);">No categories yet. Create your first one!</p></div>';
      }

      container.innerHTML =
        '<div class="admin-topbar"><h1><span data-icon="folder"></span> Manage Categories</h1>' +
        '<button class="btn btn-primary" onclick="Admin.showAddCategoryModal()"><span data-icon="plus"></span> Add Category</button></div>' +
        '<div class="categories-grid">' + cardsHtml + '</div>';
    } catch (error) {
      container.innerHTML = '<div class="card text-center" style="padding:48px;"><p>Error: ' + error.message + '</p></div>';
    }
  },

  showAddCategoryModal: function() {
    var overlay = document.createElement('div');
    overlay.className = 'modal-overlay active';
    overlay.id = 'cat-modal';
    overlay.innerHTML =
      '<div class="modal">' +
        '<div class="modal-header"><h3><span data-icon="plus"></span> Add Category</h3><button class="modal-close" onclick="document.getElementById(\'cat-modal\').remove()">✕</button></div>' +
        '<form onsubmit="Admin.handleAddCategory(event)">' +
          '<div class="form-group"><label>Category Name *</label><input type="text" class="form-control" id="cat-name" placeholder="e.g. JavaScript" required></div>' +
          '<div class="form-group"><label>Description</label><textarea class="form-control" id="cat-desc" placeholder="Brief description..."></textarea></div>' +
          '<div class="form-group"><label>Icon (text/short label)</label><input type="text" class="form-control" id="cat-icon" placeholder="e.g. <span data-icon="zap"></span>" maxlength="4"></div>' +
          '<div class="form-group"><label>Timer (minutes)</label><input type="number" class="form-control" id="cat-timer" value="10" min="1" max="120"></div>' +
          '<div class="form-group"><label>Color Theme</label><select class="form-control" id="cat-color"><option value="blue">Blue</option><option value="pink">Pink</option><option value="green">Green</option><option value="orange">Orange</option><option value="info">Teal</option></select></div>' +
          '<button type="submit" class="btn btn-primary btn-block"><span data-icon="plus"></span> Create Category</button>' +
        '</form>' +
      '</div>';
    document.body.appendChild(overlay);
  },

  handleAddCategory: async function(e) {
    e.preventDefault();
    var name = document.getElementById('cat-name').value.trim();
    if (!name) { Utils.showToast('Please enter a category name!', 'error'); return; }

    try {
      Utils.showLoading('Creating category...');
      await db.collection('categories').add({
        name: name,
        description: document.getElementById('cat-desc').value.trim(),
        icon: document.getElementById('cat-icon').value.trim() || '<span data-icon="book"></span>',
        timer: parseInt(document.getElementById('cat-timer').value) || 10,
        color: document.getElementById('cat-color').value,
        questionCount: 0,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      Utils.hideLoading();
      Utils.showToast('Category created! <span data-icon="check"></span>', 'success');
      document.getElementById('cat-modal').remove();
      this.showSection('categories');
    } catch (error) {
      Utils.hideLoading();
      Utils.showToast('Error: ' + error.message, 'error');
    }
  },

  editCategory: async function(catId) {
    var cat = this.categories.find(function(c) { return c.id === catId; });
    if (!cat) return;

    var overlay = document.createElement('div');
    overlay.className = 'modal-overlay active';
    overlay.id = 'cat-edit-modal';
    overlay.innerHTML =
      '<div class="modal">' +
        '<div class="modal-header"><h3><span data-icon="edit"></span> Edit Category</h3><button class="modal-close" onclick="document.getElementById(\'cat-edit-modal\').remove()">✕</button></div>' +
        '<form onsubmit="Admin.handleEditCategory(event, \'' + catId + '\')">' +
          '<div class="form-group"><label>Category Name *</label><input type="text" class="form-control" id="edit-cat-name" value="' + Utils.escapeHtml(cat.name) + '" required></div>' +
          '<div class="form-group"><label>Description</label><textarea class="form-control" id="edit-cat-desc">' + Utils.escapeHtml(cat.description || '') + '</textarea></div>' +
          '<div class="form-group"><label>Icon (text/short label)</label><input type="text" class="form-control" id="edit-cat-icon" value="' + (cat.icon || '<span data-icon="book"></span>') + '" maxlength="4"></div>' +
          '<div class="form-group"><label>Timer (minutes)</label><input type="number" class="form-control" id="edit-cat-timer" value="' + (cat.timer || 10) + '" min="1" max="120"></div>' +
          '<div class="form-group"><label>Color</label><select class="form-control" id="edit-cat-color">' +
            '<option value="blue"' + (cat.color==='blue'?' selected':'') + '>Blue</option>' +
            '<option value="pink"' + (cat.color==='pink'?' selected':'') + '>Pink</option>' +
            '<option value="green"' + (cat.color==='green'?' selected':'') + '>Green</option>' +
            '<option value="orange"' + (cat.color==='orange'?' selected':'') + '>Orange</option>' +
            '<option value="info"' + (cat.color==='info'?' selected':'') + '>Teal</option>' +
          '</select></div>' +
          '<button type="submit" class="btn btn-primary btn-block"><span data-icon="download"></span> Save Changes</button>' +
        '</form>' +
      '</div>';
    document.body.appendChild(overlay);
  },

  handleEditCategory: async function(e, catId) {
    e.preventDefault();
    try {
      Utils.showLoading('Updating category...');
      var newName = document.getElementById('edit-cat-name').value.trim();

      await db.collection('categories').doc(catId).update({
        name: newName,
        description: document.getElementById('edit-cat-desc').value.trim(),
        icon: document.getElementById('edit-cat-icon').value.trim() || '<span data-icon="book"></span>',
        timer: parseInt(document.getElementById('edit-cat-timer').value) || 10,
        color: document.getElementById('edit-cat-color').value,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });

      // Update name in all questions
      var questionsSnap = await db.collection('questions').where('categoryId', '==', catId).get();
      var batch = db.batch();
      questionsSnap.forEach(function(doc) { batch.update(doc.ref, { categoryName: newName }); });
      await batch.commit();

      Utils.hideLoading();
      Utils.showToast('Category updated! <span data-icon="check"></span>', 'success');
      document.getElementById('cat-edit-modal').remove();
      this.showSection('categories');
    } catch (error) {
      Utils.hideLoading();
      Utils.showToast('Error: ' + error.message, 'error');
    }
  },

  deleteCategory: async function(catId) {
    if (!(await Utils.confirm('Delete this category? All its questions will also be deleted!','Delete category',{okText:'Delete'}))) return;
    try {
      Utils.showLoading('Deleting category...');
      var questions = await db.collection('questions').where('categoryId', '==', catId).get();
      var batch = db.batch();
      questions.forEach(function(doc) { batch.delete(doc.ref); });
      await batch.commit();
      await db.collection('categories').doc(catId).delete();
      Utils.hideLoading();
      Utils.showToast('Category deleted! <span data-icon="trash"></span>', 'success');
      this.showSection('categories');
    } catch (error) {
      Utils.hideLoading();
      Utils.showToast('Error: ' + error.message, 'error');
    }
  },

  // ============ SUBMISSIONS ============
  renderSubmissions: async function(container) {
    try {
      Utils.showLoading('Loading submissions...');
      await this.loadCategories();

      var snapshot = await db.collection('submissions').get();
      this.submissions = [];
      snapshot.forEach(function(doc) { Admin.submissions.push({ id: doc.id, data: doc.data() }); });
      Utils.hideLoading();

      var catFilter = '<option value="">All Categories</option>';
      for (var i = 0; i < this.categories.length; i++) {
        catFilter += '<option value="' + Utils.escapeHtml(this.categories[i].name) + '">' + Utils.escapeHtml(this.categories[i].name) + '</option>';
      }

      container.innerHTML =
        '<div class="admin-topbar"><h1><span data-icon="download"></span> Submissions (' + this.submissions.length + ')</h1>' +
        '<select class="form-control" id="sub-filter" onchange="Admin.filterSubmissions()" style="width:auto;">' + catFilter + '</select></div>' +
        '<div class="card"><div class="table-wrapper"><table class="data-table"><thead><tr><th>#</th><th>Student</th><th>Email</th><th>Category</th><th>Score</th><th>%</th><th>Grade</th><th>Time</th><th>Date</th></tr></thead>' +
        '<tbody id="submissions-tbody">' + this.renderSubmissionRows(this.submissions) + '</tbody></table></div></div>';
    } catch (error) {
      Utils.hideLoading();
      container.innerHTML = '<div class="card text-center" style="padding:48px;"><p>Error: ' + error.message + '</p></div>';
    }
  },

  renderSubmissionRows: function(subs) {
    if (subs.length === 0) return '<tr><td colspan="9" style="text-align:center;color:var(--text-muted);padding:32px;">No submissions found</td></tr>';
    var html = '';
    for (var i = 0; i < subs.length; i++) {
      var s = subs[i].data;
      var badge = s.percentage >= 70 ? 'badge-easy' : s.percentage >= 40 ? 'badge-medium' : 'badge-hard';
      var date = s.submittedAt ? new Date(s.submittedAt.seconds * 1000).toLocaleDateString() : 'N/A';
      html +=
        '<tr data-category="' + Utils.escapeHtml(s.category||'') + '">' +
          '<td>' + (i+1) + '</td>' +
          '<td><strong>' + Utils.escapeHtml(s.userName||'Unknown') + '</strong></td>' +
          '<td>' + Utils.escapeHtml(s.userEmail||'') + '</td>' +
          '<td>' + Utils.escapeHtml(s.category||'') + '</td>' +
          '<td>' + s.score + '/' + s.total + '</td>' +
          '<td>' + s.percentage + '%</td>' +
          '<td><span class="badge ' + badge + '">' + s.grade + '</span></td>' +
          '<td>' + (s.timeUsed||'N/A') + '</td>' +
          '<td>' + date + '</td>' +
        '</tr>';
    }
    return html;
  },

  filterSubmissions: function() {
    var cat = document.getElementById('sub-filter').value;
    var filtered = cat ? this.submissions.filter(function(s) { return s.data.category === cat; }) : this.submissions;
    document.getElementById('submissions-tbody').innerHTML = this.renderSubmissionRows(filtered);
  },

  // ============ TIMER SETTINGS ============
  renderTimerSettings: async function(container) {
    await this.loadCategories();
    var html = '';
    for (var i = 0; i < this.categories.length; i++) {
      var c = this.categories[i];
      html +=
        '<div class="flex-between" style="padding:16px 0;border-bottom:1px solid var(--border);">' +
          '<div><strong>' + (c.icon||'<span data-icon="book"></span>') + ' ' + Utils.escapeHtml(c.name) + '</strong>' +
          '<div style="font-size:13px;color:var(--text-muted);">' + (c.questionCount||0) + ' questions</div></div>' +
          '<div class="flex gap-1" style="align-items:center;">' +
            '<input type="number" class="form-control" id="timer-' + c.id + '" value="' + (c.timer||10) + '" min="1" max="120" style="width:80px;text-align:center;">' +
            '<span style="font-size:14px;color:var(--text-muted);">mins</span>' +
            '<button class="btn btn-primary btn-sm" onclick="Admin.updateTimer(\'' + c.id + '\')">Save</button>' +
          '</div>' +
        '</div>';
    }
    if (this.categories.length === 0) {
      html = '<div class="text-center" style="padding:32px;color:var(--text-muted);">No categories yet.</div>';
    }
    container.innerHTML =
      '<div class="admin-topbar"><h1><span data-icon="timer"></span> Timer Settings</h1></div>' +
      '<div class="card" style="max-width:600px;"><p style="color:var(--text-muted);margin-bottom:24px;">Set quiz duration per category. Auto-submits when time runs out.</p>' + html + '</div>';
  },

  updateTimer: async function(catId) {
    var timer = parseInt(document.getElementById('timer-' + catId).value);
    if (!timer || timer < 1) { Utils.showToast('Invalid timer!', 'error'); return; }
    try {
      await db.collection('categories').doc(catId).update({ timer: timer });
      Utils.showToast('Timer updated! <span data-icon="timer"></span>', 'success');
    } catch (error) {
      Utils.showToast('Error: ' + error.message, 'error');
    }
  },

  // ============ USERS ============
  renderUsers: async function(container) {
    try {
      Utils.showLoading('Loading users...');
      var snapshot = await db.collection('users').get();
      var users = [];
      snapshot.forEach(function(doc) { users.push({ id: doc.id, data: doc.data() }); });
      Admin._allUsers = users;
      Utils.hideLoading();

      var rowsHtml = '';
      for (var i = 0; i < users.length; i++) {
        var u = users[i].data;
        var roleBadge = u.role === 'admin' ? 'badge-hard' : 'badge-easy';
        var isAdmin = u.email && u.email.toLowerCase().trim() === ADMIN_EMAIL.toLowerCase().trim();
        var deleteBtn = isAdmin ? '' :
          '<button class="btn btn-danger btn-sm" onclick="Admin.deleteUser(\'' + users[i].id + '\', \'' + Utils.escapeHtml(u.displayName||'Unknown').replace(/'/g, '') + '\')" title="Delete user"><span data-icon="trash"></span></button>';
        rowsHtml +=
          '<tr>' +
            '<td>' + (i+1) + '</td>' +
            '<td><strong>' + Utils.escapeHtml(u.displayName||'Unknown') + '</strong></td>' +
            '<td>' + Utils.escapeHtml(u.email||'') + '</td>' +
            '<td><span class="badge ' + roleBadge + '">' + (u.role||'student') + '</span></td>' +
            '<td>' + (u.totalQuizzes||0) + '</td>' +
            '<td>' + (u.averageScore||0) + '%</td>' +
            '<td>' + (u.bestScore||0) + '%</td>' +
            '<td>' + deleteBtn + '</td>' +
          '</tr>';
      }

      container.innerHTML =
        '<div class="admin-topbar"><h1><span data-icon="users"></span> Users (' + users.length + ')</h1></div>' +
        '<div style="margin-bottom:16px;"><input type="text" class="form-control" id="user-search" placeholder="<span data-icon="search"></span> Search by name or email..." style="max-width:400px;"></div>' +
        '<div class="card"><div class="table-wrapper"><table class="data-table"><thead><tr><th>#</th><th>Name</th><th>Email</th><th>Role</th><th>Quizzes</th><th>Avg</th><th>Best</th><th>Action</th></tr></thead>' +
        '<tbody id="users-tbody">' + rowsHtml + '</tbody></table></div></div>';
      // Attach search event listener after DOM is ready
      setTimeout(function() {
        var searchInput = document.getElementById('user-search');
        if (searchInput) {
          searchInput.addEventListener('input', function() { Admin.searchUsers(); });
          searchInput.addEventListener('keyup', function() { Admin.searchUsers(); });
        }
      }, 100);

    } catch (error) {
      Utils.hideLoading();
      container.innerHTML = '<div class="card text-center" style="padding:48px;"><p>Error: ' + error.message + '</p></div>';
    }
  },

  // ============ DELETE USER ============
  deleteUser: async function(userId, userName) {
    // Show confirmation modal
    var overlay = document.createElement('div');
    overlay.className = 'modal-overlay active';
    overlay.id = 'delete-user-modal';
    overlay.innerHTML =
      '<div class="modal" style="max-width:440px;">' +
        '<div class="modal-header">' +
          '<h3><span data-icon="trash"></span> Delete Student</h3>' +
          '<button class="modal-close" onclick="document.getElementById(\'delete-user-modal\').remove()">✕</button>' +
        '</div>' +
        '<div style="text-align:center;padding:16px 0;">' +
          '<div style="font-size:48px;margin-bottom:12px;"><span data-icon="warning"></span></div>' +
          '<p style="font-size:16px;font-weight:600;margin-bottom:8px;">Delete ' + Utils.escapeHtml(userName) + '?</p>' +
          '<p style="color:var(--text-muted);font-size:14px;margin-bottom:20px;">This will permanently delete:<br>' +
            '• User profile<br>' +
            '• All quiz submissions<br>' +
            '• All progress data</p>' +
          '<div style="background:rgba(220,53,69,0.1);border:1px solid rgba(220,53,69,0.3);border-radius:8px;padding:12px;margin-bottom:20px;">' +
            '<p style="color:var(--danger);font-size:13px;font-weight:600;"><span data-icon="warning"></span> This action cannot be undone!</p>' +
          '</div>' +
          '<div class="flex gap-2" style="justify-content:center;">' +
            '<button class="btn btn-outline" onclick="document.getElementById(\'delete-user-modal\').remove()">Cancel</button>' +
            '<button class="btn btn-danger" onclick="Admin.confirmDeleteUser(\'' + userId + '\')"><span data-icon="trash"></span> Delete Forever</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(overlay);
  },

  confirmDeleteUser: async function(userId) {
    try {
      // Close modal
      var modal = document.getElementById('delete-user-modal');
      if (modal) modal.remove();

      Utils.showLoading('Deleting student account...');

      // 1. Delete all submissions by this user
      var subsSnapshot = await db.collection('submissions').where('userId', '==', userId).get();
      if (!subsSnapshot.empty) {
        var batch = db.batch();
        var count = 0;
        subsSnapshot.forEach(function(doc) {
          batch.delete(doc.ref);
          count++;
          // Firestore batch limit is 500
          if (count >= 490) {
            // commit current batch and start new one
          }
        });
        await batch.commit();
      }

      // 2. Delete user profile from Firestore
      await db.collection('users').doc(userId).delete();

      await db.collection('blocked_users').doc(userId).set({
        uid: userId, name: userName,
        blockedAt: firebase.firestore.FieldValue.serverTimestamp(),
        blockedBy: Auth.currentUser.uid
      });

      Utils.hideLoading();
      Utils.showToast('Student account deleted successfully! <span data-icon="trash"></span>', 'success');

      // Refresh the users list
      this.showSection('users');

    } catch (error) {
      Utils.hideLoading();
      Utils.showToast('Error deleting user: ' + error.message, 'error');
      console.error('Delete user error:', error);
    }
  },

  // ============ HELPERS ============
  loadCategories: async function() {
    try {
      var snapshot = await db.collection('categories').get();
      this.categories = [];
      snapshot.forEach(function(doc) {
        var data = doc.data();
        data.id = doc.id;
        Admin.categories.push(data);
      });
    } catch (error) {
      console.error('Error loading categories:', error);
    }
  },

  // ============ CERTIFICATES ============
  renderCertificates: async function(container) {
    try {
      Utils.showLoading('Loading...');
      // Get all submissions grouped by user+category (best scores)
      var subsSnap = await db.collection('submissions').get();
      var usersSnap = await db.collection('users').get();
      var certsSnap = await db.collection('certificates').get();

      var users = {};
      usersSnap.forEach(function(d) { users[d.id] = d.data(); });

      var issuedCerts = {};
      certsSnap.forEach(function(d) { var c = d.data(); issuedCerts[c.userId + '_' + c.category] = { id: d.id, data: c }; });

      // Best scores per user per category
      var bestScores = {};
      subsSnap.forEach(function(d) {
        var s = d.data();
        var key = s.userId + '_' + s.category;
        if (!bestScores[key] || s.percentage > bestScores[key].percentage) {
          bestScores[key] = s;
        }
      });

      Utils.hideLoading();

      var html = '<div class="admin-topbar"><h1><span data-icon="certificate"></span> Certificates</h1></div>';

      // Issued certificates
      html += '<div class="card" style="margin-bottom:20px;"><h3 style="margin-bottom:16px;"><span data-icon="check"></span> Issued Certificates (' + certsSnap.size + ')</h3>';
      if (certsSnap.size === 0) {
        html += '<p style="text-align:center;color:var(--text-muted);padding:24px;">No certificates issued yet</p>';
      } else {
        html += '<div class="table-wrapper"><table class="data-table"><thead><tr><th>Student</th><th>Course</th><th>Score</th><th>Grade</th><th>Date</th><th>View</th></tr></thead><tbody>';
        certsSnap.forEach(function(d) {
          var ct = d.data();
          var date = ct.issuedAt ? new Date(ct.issuedAt.seconds * 1000).toLocaleDateString() : 'N/A';
          html += '<tr><td><strong>' + Utils.escapeHtml(ct.userName||'Unknown') + '</strong></td><td>' + Utils.escapeHtml(ct.category||'') + '</td><td>' + ct.score + '/' + ct.total + ' (' + ct.percentage + '%)</td><td><span class="badge ' + (ct.percentage>=70?'badge-easy':ct.percentage>=40?'badge-medium':'badge-hard') + '">' + ct.grade + '</span></td><td>' + date + '</td><td><a href="certificate.html?id=' + d.id + '" target="_blank" class="btn btn-outline btn-sm"><span data-icon="award"></span> View</a></td></tr>';
        });
        html += '</tbody></table></div>';
      }
      html += '</div>';

      // Students eligible for certificates
      html += '<div class="card"><h3 style="margin-bottom:16px;"><span data-icon="trophy"></span> Issue New Certificate</h3>';
      html += '<p style="color:var(--text-muted);font-size:13px;margin-bottom:16px;">Select a student best quiz result to issue a certificate</p>';
      html += '<div class="table-wrapper"><table class="data-table"><thead><tr><th>Student</th><th>Course</th><th>Best Score</th><th>Grade</th><th>Action</th></tr></thead><tbody>';

      var entries = Object.values(bestScores);
      entries.sort(function(a,b) { return b.percentage - a.percentage; });

      var hasEntries = false;
      for (var i = 0; i < entries.length; i++) {
        var s = entries[i];
        var key = s.userId + '_' + s.category;
        var alreadyIssued = !!issuedCerts[key];
        var user = users[s.userId] || {};
        var badge = s.percentage >= 70 ? 'badge-easy' : s.percentage >= 40 ? 'badge-medium' : 'badge-hard';
        var gradeInfo = Utils.getGrade(s.percentage || 0);

        var actionBtn = alreadyIssued
          ? '<span class="badge badge-easy"><span data-icon="check"></span> Issued</span>'
          : '<button class="btn btn-primary btn-sm" onclick="Admin.issueCertificate(\'' + Utils.escapeHtml(s.userId) + '\',\'' + Utils.escapeHtml(s.category||'') + '\',' + s.score + ',' + s.total + ',' + s.percentage + ',\'' + gradeInfo.grade + '\')"><span data-icon="certificate"></span> Issue</button>';

        html += '<tr><td><strong>' + Utils.escapeHtml(s.userName || user.displayName || 'Unknown') + '</strong></td><td>' + Utils.escapeHtml(s.category || '') + '</td><td>' + s.score + '/' + s.total + ' (' + s.percentage + '%)</td><td><span class="badge ' + badge + '">' + gradeInfo.grade + '</span></td><td>' + actionBtn + '</td></tr>';
        hasEntries = true;
      }
      if (!hasEntries) html += '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:24px;">No quiz submissions yet</td></tr>';
      html += '</tbody></table></div></div>';

      container.innerHTML = html;
    } catch(e) { Utils.hideLoading(); container.innerHTML = '<div class="card text-center" style="padding:48px;">Error: ' + e.message + '</div>'; }
  },

  issueCertificate: async function(userId, category, score, total, percentage, grade) {
    if (!(await Utils.confirm('Issue certificate for ' + category + ' to this student?','Issue certificate',{okText:'Issue'}))) return;
    try {
      Utils.showLoading('Issuing certificate...');

      // Get user info
      var userDoc = await db.collection('users').doc(userId).get();
      var userData = userDoc.exists ? userDoc.data() : {};

      // Generate unique certificate ID
      var certId = 'FQCBT-' + category.substring(0,3).toUpperCase() + '-' + new Date().getFullYear() + '-' + Math.random().toString(36).substring(2,6).toUpperCase();

      await db.collection('certificates').doc(certId).set({
        userId: userId,
        userName: userData.displayName || 'Student',
        userEmail: userData.email || '',
        userAvatar: userData.avatar || '',
        category: category,
        score: score,
        total: total,
        percentage: percentage,
        grade: grade,
        certId: certId,
        issuedBy: Auth.currentUser.uid,
        issuedAt: firebase.firestore.FieldValue.serverTimestamp()
      });

      // Notify the student
      await db.collection('notifications').add({
        userId: userId,
        type: 'certificate',
        title: '<span data-icon="award"></span> Certificate Issued!',
        message: 'You have been awarded a certificate for ' + category + ' with grade ' + grade + '. View it in your profile!',
        certId: certId,
        status: 'unread',
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });

      Utils.hideLoading();
      Utils.showToast('<span data-icon="award"></span> Certificate issued successfully!', 'success');
      this.showSection('certificates');
    } catch(e) {
      Utils.hideLoading();
      Utils.showToast('Error: ' + e.message, 'error');
    }
  },

  _allUsers: [],

  searchUsers: function() {
    var searchEl = document.getElementById('user-search');
    if (!searchEl) { console.log('Search input not found'); return; }
    var query = searchEl.value.toLowerCase().trim();
    if (!Admin._allUsers || Admin._allUsers.length === 0) { console.log('No users loaded'); return; }
    
    var filtered = [];
    for (var i = 0; i < Admin._allUsers.length; i++) {
      var d = Admin._allUsers[i].data;
      var name = (d.displayName || '').toLowerCase();
      var email = (d.email || '').toLowerCase();
      if (query === '' || name.indexOf(query) !== -1 || email.indexOf(query) !== -1) {
        filtered.push(Admin._allUsers[i]);
      }
    }
    
    var rowsHtml = '';
    for (var j = 0; j < filtered.length; j++) {
      var u = filtered[j].data;
      var isAdm = u.email && u.email.toLowerCase().trim() === ADMIN_EMAIL.toLowerCase().trim();
      var roleBadge = u.role === 'admin' ? 'badge-hard' : 'badge-easy';
      var deleteBtn = isAdm ? '' : '<button class="btn btn-danger btn-sm" onclick="Admin.deleteUser(\'' + filtered[j].id + '\', \'' + Utils.escapeHtml(u.displayName||'').replace(/\'/, '') + '\')"><span data-icon="trash"></span></button>';
      rowsHtml += '<tr><td>'+(j+1)+'</td><td><strong>'+Utils.escapeHtml(u.displayName||'Unknown')+'</strong></td><td>'+Utils.escapeHtml(u.email||'')+'</td><td><span class="badge '+roleBadge+'">'+(u.role||'student')+'</span></td><td>'+(u.totalQuizzes||0)+'</td><td>'+(u.averageScore||0)+'%</td><td>'+(u.bestScore||0)+'%</td><td>'+deleteBtn+'</td></tr>';
    }
    if (filtered.length === 0) rowsHtml = '<tr><td colspan="8" style="text-align:center;color:var(--text-muted);padding:32px;">No users found</td></tr>';
    
    var tbody = document.getElementById('users-tbody');
    if (tbody) { tbody.innerHTML = rowsHtml; }
    else { console.log('tbody not found'); }
  },


  // ========== PLATFORM SETTINGS ==========
  renderSettings: async function(container) {
    var allowCopy = false;
    try {
      var doc = await db.collection('platform_settings').doc('general').get();
      if (doc.exists) allowCopy = doc.data().allowCodeCopy === true;
    } catch(e) {}
    container.innerHTML =
      '<div class="admin-topbar"><h1><span data-icon="settings"></span> Platform Settings</h1></div>' +
      '<div class="card" style="max-width:640px;">' +
        '<h3 style="margin-bottom:8px;"><span data-icon="clipboard"></span> Code Copying</h3>' +
        '<p style="color:var(--text-muted);font-size:13px;margin-bottom:16px;">Control whether students can copy code / text from the platform. Default is OFF. You approve copying from this dashboard.</p>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;padding:16px;border:1px solid var(--border);border-radius:12px;background:rgba(108,99,255,0.04);">' +
          '<div><strong id="copy-status-label">' + (allowCopy ? '<span data-icon="check"></span> Code copying is ENABLED' : '<span data-icon="lock"></span> Code copying is DISABLED') + '</strong>' +
          '<div style="font-size:12px;color:var(--text-muted);margin-top:4px;">When enabled, students can copy code from pages and editors.</div></div>' +
          '<label style="display:flex;align-items:center;gap:10px;cursor:pointer;font-weight:700;">' +
            '<input type="checkbox" id="allow-code-copy" ' + (allowCopy ? 'checked' : '') + ' onchange="Admin.toggleCodeCopy(this.checked)" style="width:20px;height:20px;"> Allow Copy' +
          '</label>' +
        '</div>' +
      '</div>';
  },

  toggleCodeCopy: async function(enabled) {
    try {
      Utils.showLoading('Saving...');
      await db.collection('platform_settings').doc('general').set({
        allowCodeCopy: !!enabled,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
        updatedBy: (Auth.currentUser && Auth.currentUser.uid) || null
      }, { merge: true });
      if (window.Protect) {
        Protect.copyAllowed = !!enabled;
        Protect.applyCopyButtons();
        Protect.applySelectionCss();
      }
      Utils.hideLoading();
      Utils.showToast(enabled ? '<span data-icon="check"></span> Code copying enabled' : '<span data-icon="lock"></span> Code copying disabled', 'success');
      var label = document.getElementById('copy-status-label');
      if (label) label.textContent = enabled ? '<span data-icon="check"></span> Code copying is ENABLED' : '<span data-icon="lock"></span> Code copying is DISABLED';
    } catch(e) {
      Utils.hideLoading();
      Utils.showToast('Error: ' + e.message, 'error');
    }
  },


  _hydrateAdminIcons: function(root) {
    root = root || document;
    if (window.Utils && Utils.hydrateIcons) Utils.hydrateIcons(root);
    else if (window.Utils && Utils.icon) {
      var nodes = root.querySelectorAll('[data-icon]');
      for (var i=0;i<nodes.length;i++) {
        var n = nodes[i].getAttribute('data-icon');
        if (n) nodes[i].innerHTML = Utils.icon(n, 18);
      }
    }
  },

  toggleSidebar: function() {
    var sidebar = document.querySelector('.admin-sidebar');
    if (sidebar) sidebar.classList.toggle('show');
  }
};
