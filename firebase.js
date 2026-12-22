
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

import { getAuth } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import { getFirestore } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

// معلومات مشروع Electro Ghailan
const firebaseConfig = {
  apiKey: "AIzaSyBrk27--Iv3L0i-FGiynYUm_TTMXsZ5slk",
  authDomain: "electro-ghailan.firebaseapp.com",
  projectId: "electro-ghailan",
  storageBucket: "electro-ghailan.firebasestorage.app",
  messagingSenderId: "699224257143",
  appId: "1:699224257143:web:a732cd5208f4fb04700c72"
};

// تشغيل Firebase
const app = initializeApp(firebaseConfig);

// تشغيل تسجيل الدخول
export const auth = getAuth(app);

// تشغيل قاعدة البيانات
export const db = getFirestore(app);

console.log("Electro Ghailan Firebase connected successfully!");
