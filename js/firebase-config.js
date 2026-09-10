// ============================================
// 🔥 FIREBASE CONFIGURATION — GIIT Quiz CBT
// ============================================

const firebaseConfig = {
  apiKey: "AIzaSyA_pRUAdaHn7OeJ0hwsKcAIGQ_BBJoF9Pg",
  authDomain: "giit-quiz-app.firebaseapp.com",
  projectId: "giit-quiz-app",
  storageBucket: "giit-quiz-app.firebasestorage.app",
  messagingSenderId: "1063620013196",
  appId: "1:1063620013196:web:af7ccd150b429bcef91fa9"
};

// ============================================
// 🔑 ADMIN EMAIL — Only this email can access the admin dashboard
// Change this to YOUR admin email address
// ============================================
var ADMIN_EMAIL = "feranmiadmin@gmail.com";

// ============================================
// 📷 CLOUDINARY CONFIG
// ============================================
var CLOUDINARY_CLOUD_NAME = "dinypexvn";
var CLOUDINARY_UPLOAD_PRESET = "feranmi-cbt";

// ============================================
// 📱 DEFAULT TEACHER WHATSAPP NUMBER
// ============================================
var DEFAULT_TEACHER_PHONE = "2348144538352";

// ============================================
// ⛔ DO NOT EDIT ANYTHING BELOW THIS LINE
// ============================================

firebase.initializeApp(firebaseConfig);

var auth = firebase.auth();
var db = firebase.firestore();

var storage = null;
try {
  storage = firebase.storage();
} catch (e) {
  console.log('📦 Storage not available on Spark plan. Avatars will use initials.');
}

try {
  db.settings({
    cacheSizeBytes: firebase.firestore.CACHE_SIZE_UNLIMITED,
    merge: true
  });
} catch (e) {}

console.log('🔥 Firebase initialized successfully!');
