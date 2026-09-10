// ============================================
// QUIZ ENGINE - Core quiz logic
// ============================================

// Number of questions to pick per quiz
var QUESTIONS_PER_QUIZ = 15;

var QuizEngine = {
  // State
  questions: [],
  currentIndex: 0,
  answers: [],
  score: 0,
  timer: null,
  timeLeft: 0,
  totalTime: 0,
  category: '',
  categoryId: '',
  isFinished: false,
  startTime: null,
  soundEnabled: true,

  // Initialize quiz
  init: async function(categoryId) {
    try {
      Utils.showLoading('Loading questions...');

      this.categoryId = categoryId;
      this.currentIndex = 0;
      this.answers = [];
      this.score = 0;
      this.isFinished = false;
      this.startTime = Date.now();

      // Load category info
      var catDoc = await db.collection('categories').doc(categoryId).get();
      if (!catDoc.exists) {
        Utils.hideLoading();
        Utils.showToast('Category not found!', 'error');
        return false;
      }

      var catData = catDoc.data();
      this.category = catData.name;
      this.totalTime = (catData.timer || 10) * 60;
      this.timeLeft = this.totalTime;

      // Load ALL questions for this category
      var snapshot = await db.collection('questions')
        .where('categoryId', '==', categoryId)
        .get();

      if (snapshot.empty) {
        Utils.hideLoading();
        Utils.showToast('No questions found for this category!', 'error');
        return false;
      }

      var allQuestions = [];
      snapshot.forEach(function(doc) {
        var data = doc.data();
        data.id = doc.id;
        allQuestions.push(data);
      });

      // Randomly pick 15 questions from the pool
      var shuffled = Utils.shuffleArray(allQuestions);
      var pickCount = Math.min(QUESTIONS_PER_QUIZ, shuffled.length);
      this.questions = shuffled.slice(0, pickCount);

      // Shuffle options for each selected question
      for (var i = 0; i < this.questions.length; i++) {
        var q = this.questions[i];
        if (q.options && q.options.length > 0) {
          var correctAnswer = q.options[q.correctIndex];
          q.options = Utils.shuffleArray(q.options);
          q.correctIndex = q.options.indexOf(correctAnswer);
        }
      }

      // Initialize answers array
      this.answers = new Array(this.questions.length).fill(null);

      Utils.hideLoading();
      return true;
    } catch (error) {
      Utils.hideLoading();
      console.error('Quiz init error:', error);
      Utils.showToast('Failed to load quiz: ' + error.message, 'error');
      return false;
    }
  },

  // Start the timer
  startTimer: function(displayElement) {
    var self = this;
    if (this.timer) clearInterval(this.timer);

    this.updateTimerDisplay(displayElement);

    this.timer = setInterval(function() {
      self.timeLeft--;
      self.updateTimerDisplay(displayElement);

      if (self.timeLeft === 60) {
        displayElement.classList.add('warning');
        Utils.showToast(' Only 1 minute left!', 'warning');
        if (self.soundEnabled) Utils.playSound('tick');
      }

      if (self.timeLeft === 30) {
        Utils.showToast('⏰ 30 seconds remaining!', 'error');
      }

      if (self.timeLeft <= 0) {
        self.finishQuiz('timeout');
      }
    }, 1000);
  },

  updateTimerDisplay: function(element) {
    if (element) {
      element.innerHTML = ' ' + Utils.formatTime(this.timeLeft);
    }
  },

  stopTimer: function() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  },

  getCurrentQuestion: function() {
    return this.questions[this.currentIndex];
  },

  selectAnswer: function(optionIndex) {
    this.answers[this.currentIndex] = optionIndex;
  },

  isCurrentAnswered: function() {
    return this.answers[this.currentIndex] !== null;
  },

  nextQuestion: function() {
    if (this.currentIndex < this.questions.length - 1) {
      this.currentIndex++;
      return true;
    }
    return false;
  },

  prevQuestion: function() {
    if (this.currentIndex > 0) {
      this.currentIndex--;
      return true;
    }
    return false;
  },

  goToQuestion: function(index) {
    if (index >= 0 && index < this.questions.length) {
      this.currentIndex = index;
      return true;
    }
    return false;
  },

  calculateScore: function() {
    this.score = 0;
    for (var i = 0; i < this.questions.length; i++) {
      if (this.answers[i] === this.questions[i].correctIndex) {
        this.score++;
      }
    }
    return this.score;
  },

  getTimeUsed: function() {
    var used = this.totalTime - this.timeLeft;
    return Utils.formatTime(used);
  },

  // ============================================
  //  FINISH QUIZ — WAITS for save before redirect
  // ============================================
  finishQuiz: async function(reason) {
    reason = reason || 'completed';
    if (this.isFinished) return;
    this.isFinished = true;
    this.stopTimer();

    // Show saving indicator
    Utils.showLoading('Saving your results...');

    this.calculateScore();
    var percentage = Math.round((this.score / this.questions.length) * 100);
    var gradeInfo = Utils.getGrade(percentage);

    var answersDetail = [];
    for (var i = 0; i < this.questions.length; i++) {
      var q = this.questions[i];
      var ans = this.answers[i];
      answersDetail.push({
        question: q.question,
        selected: ans !== null ? q.options[ans] : 'Not answered',
        correct: q.options[q.correctIndex],
        isCorrect: ans === q.correctIndex
      });
    }

    var studentName = 'Student';
    if (Auth.userProfile && Auth.userProfile.displayName) {
      studentName = Auth.userProfile.displayName;
    } else if (Auth.currentUser && Auth.currentUser.displayName) {
      studentName = Auth.currentUser.displayName;
    }

    var resultData = {
      name: studentName,
      category: this.category,
      categoryId: this.categoryId,
      score: this.score,
      total: this.questions.length,
      percentage: percentage,
      grade: gradeInfo.grade,
      gradeClass: gradeInfo.class,
      message: gradeInfo.message,
      timeUsed: this.getTimeUsed(),
      reason: reason,
      answers: answersDetail
    };

    // Store in sessionStorage FIRST (for result page display)
    sessionStorage.setItem('quizResult', JSON.stringify(resultData));

    //  AWAIT the save — re-verify auth, don't redirect until done!
    var currentUser = auth.currentUser || Auth.currentUser;
    if (currentUser) {
      try {
        await Auth.saveQuizResult(resultData);
        console.log(' Result saved to Firebase');
      } catch (error) {
        console.error('Save error:', error);
        // Still continue to result page even if save fails
      }
    }

    Utils.hideLoading();

    // Play sound
    if (percentage >= 50) {
      Utils.playSound('complete');
    } else {
      Utils.playSound('wrong');
    }

    // Show timeout notice
    if (reason === 'timeout') {
      Utils.showToast('⏰ Time\'s up! Quiz auto-submitted.', 'warning', 2000);
    }

    // NOW redirect — save is complete
    setTimeout(function() {
      window.location.href = 'result.html';
    }, reason === 'timeout' ? 1500 : 300);
  },

  // Render question on page
  renderQuestion: function(container) {
    var q = this.getCurrentQuestion();
    if (!q) return;

    var letters = ['A', 'B', 'C', 'D', 'E', 'F'];
    var progress = ((this.currentIndex + 1) / this.questions.length) * 100;
    var isLast = this.currentIndex === this.questions.length - 1;

    var optionsHtml = '';
    for (var i = 0; i < q.options.length; i++) {
      var selectedClass = this.answers[this.currentIndex] === i ? 'selected' : '';
      optionsHtml +=
        '<div class="option-item ' + selectedClass + '" onclick="QuizEngine.handleOptionClick(' + i + ')" data-index="' + i + '">' +
          '<div class="option-letter">' + letters[i] + '</div>' +
          '<div class="option-text">' + Utils.escapeHtml(q.options[i]) + '</div>' +
        '</div>';
    }

    // Question navigator pills
    var navHtml = '<div class="question-nav" id="question-nav">';
    for (var n = 0; n < this.questions.length; n++) {
      var navCls = 'q-nav-btn';
      if (n === this.currentIndex) navCls += ' active';
      if (this.answers[n] !== null) navCls += ' answered';
      navHtml += '<button type="button" class="' + navCls + '" onclick="QuizEngine.handleGoTo(' + n + ')" title="Question ' + (n + 1) + '">' + (n + 1) + '</button>';
    }
    navHtml += '</div>';

    var prevDisabled = this.currentIndex === 0 ? 'disabled' : '';
    var nextDisabled = !this.isCurrentAnswered() ? 'disabled' : '';
    var actionBtn = '';
    actionBtn += '<button class="btn btn-outline btn-lg" onclick="QuizEngine.handlePrev()" ' + prevDisabled + ' id="prev-btn">← Previous</button>';
    if (isLast) {
      actionBtn += '<button class="btn btn-success btn-lg" onclick="QuizEngine.handleSubmit()" ' + nextDisabled + ' id="submit-btn"> Submit Quiz</button>';
    } else {
      actionBtn += '<button class="btn btn-primary btn-lg" onclick="QuizEngine.handleNext()" ' + nextDisabled + ' id="next-btn">Next →</button>';
    }

    container.innerHTML =
      '<div class="progress-bar-container">' +
        '<div class="progress-bar-fill" style="width:' + progress + '%;"></div>' +
      '</div>' +
      navHtml +
      '<div class="question-card card fade-in">' +
        '<div class="question-number">Question ' + (this.currentIndex + 1) + ' of ' + this.questions.length + '</div>' +
        '<div class="question-text">' + Utils.escapeHtml(q.question) + '</div>' +
        '<div class="options-list">' + optionsHtml + '</div>' +
        '<div class="quiz-actions" style="justify-content:space-between;">' + actionBtn + '</div>' +
      '</div>';
  },

  handleOptionClick: function(index) {
    if (this.isFinished) return;

    this.selectAnswer(index);
    if (this.soundEnabled) Utils.playSound('tick');

    var items = document.querySelectorAll('.option-item');
    for (var i = 0; i < items.length; i++) {
      if (i === index) {
        items[i].classList.add('selected');
      } else {
        items[i].classList.remove('selected');
      }
    }

    var btn = document.getElementById('next-btn') || document.getElementById('submit-btn');
    if (btn) btn.disabled = false;
  },

  handleNext: function() {
    if (!this.isCurrentAnswered()) {
      Utils.showToast('Please select an answer!', 'warning');
      return;
    }

    if (this.nextQuestion()) {
      var container = document.getElementById('quiz-body');
      if (container) this.renderQuestion(container);
      var progressEl = document.getElementById('quiz-progress');
      if (progressEl) progressEl.textContent = 'Question ' + (this.currentIndex + 1) + ' / ' + this.questions.length;
    }
  },

  handlePrev: function() {
    if (this.currentIndex === 0) return;
    if (this.prevQuestion()) {
      var container = document.getElementById('quiz-body');
      if (container) this.renderQuestion(container);
      var progressEl = document.getElementById('quiz-progress');
      if (progressEl) progressEl.textContent = 'Question ' + (this.currentIndex + 1) + ' / ' + this.questions.length;
    }
  },

  handleGoTo: function(index) {
    // Allow free navigation between questions (answers are preserved)
    if (index === this.currentIndex) return;
    if (this.goToQuestion(index)) {
      var container = document.getElementById('quiz-body');
      if (container) this.renderQuestion(container);
      var progressEl = document.getElementById('quiz-progress');
      if (progressEl) progressEl.textContent = 'Question ' + (this.currentIndex + 1) + ' / ' + this.questions.length;
    }
  },

  handleSubmit: async function() {
    if (!this.isCurrentAnswered()) {
      Utils.showToast('Please select an answer!', 'warning');
      return;
    }

    var unanswered = 0;
    for (var i = 0; i < this.answers.length; i++) {
      if (this.answers[i] === null) unanswered++;
    }

    if (unanswered > 0) {
      var ok = await Utils.confirm('You have ' + unanswered + ' unanswered question(s). Submit anyway?','Submit quiz',{okText:'Submit'});
      if (!ok) return;
    }

    this.finishQuiz('completed');
  }
};

// Anti-cheat: Prevent back button
window.addEventListener('popstate', function() {
  if (QuizEngine.questions.length > 0 && !QuizEngine.isFinished) {
    history.pushState(null, '', window.location.href);
    Utils.showToast(' You cannot go back during the quiz!', 'warning');
  }
});

// Anti-cheat: Tab switch warning
document.addEventListener('visibilitychange', function() {
  if (document.hidden && QuizEngine.questions.length > 0 && !QuizEngine.isFinished) {
    Utils.showToast(' Tab switching detected! Stay focused.', 'warning');
  }
});

// Anti-cheat: Disable right-click
document.addEventListener('contextmenu', function(e) {
  if (QuizEngine.questions.length > 0 && !QuizEngine.isFinished) {
    e.preventDefault();
    Utils.showToast('Right-click is disabled during quiz!', 'warning');
  }
});
