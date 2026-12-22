
import { auth, db } from "./firebase.js";

import {
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const loginSection = document.getElementById("loginSection");
const dashboardSection = document.getElementById("dashboardSection");

const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");

const productForm = document.getElementById("productForm");
const productMessage = document.getElementById("productMessage");
const productsList = document.getElementById("productsList");

const logoutButton = document.getElementById("logoutButton");
const cancelEditButton = document.getElementById("cancelEditButton");

let currentAdmin = null;

function showMessage(element, message, success = false) {
  element.textContent = message;
  element.style.color = success ? "#16834a" : "#d63031";
}

// إنشاء مكان لعرض التشخيص
let diagnosticBox = document.getElementById("diagnosticBox");

if (!diagnosticBox) {
  diagnosticBox = document.createElement("div");
  diagnosticBox.id = "diagnosticBox";
  diagnosticBox.style.cssText = `
    margin-top: 15px;
    padding: 15px;
    background: #eef5ff;
    border: 1px solid #b8d4ff;
    border-radius: 10px;
    color: #17365d;
    direction: rtl;
    line-height: 2;
    font-size: 14px;
  `;
  loginSection.appendChild(diagnosticBox);
}

function showDiagnostic(message) {
  diagnosticBox.hidden = false;
  diagnosticBox.innerHTML = message;
}

// فحص صلاحية المدير مع تشخيص مفصل
async function checkAdmin(user) {
  const adminRef = doc(db, "admins", user.uid);
  const adminSnapshot = await getDoc(adminRef);

  if (!adminSnapshot.exists()) {
    return {
      isAdmin: false,
      exists: false,
      role: "الوثيقة غير موجودة"
    };
  }

  const data = adminSnapshot.data();

  return {
    isAdmin: data.role === "admin",
    exists: true,
    role: data.role,
    roleType: typeof data.role
  };
}

// مراقبة تسجيل الدخول
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    currentAdmin = null;
    loginSection.hidden = false;
    dashboardSection.hidden = true;
    return;
  }

  try {
    const result = await checkAdmin(user);

    if (!result.isAdmin) {
      currentAdmin = null;
      loginSection.hidden = false;
      dashboardSection.hidden = true;

      showMessage(
        loginMessage,
        "تم تسجيل الدخول، ولكن الحساب لا يملك صلاحية المدير."
      );

      showDiagnostic(`
        <strong>نتيجة فحص Firebase:</strong><br>
        وثيقة المدير موجودة؟ ${result.exists ? "نعم" : "لا"}<br>
        قيمة role: ${String(result.role)}<br>
        نوع role: ${result.roleType || "غير متوفر"}<br>
        <br>
        <strong>ملاحظة:</strong> لوحة التحكم ما زالت محمية.
      `);

      return;
    }

    currentAdmin = user;
    diagnosticBox.hidden = true;
    loginSection.hidden = true;
    dashboardSection.hidden = false;

    await loadProducts();

  } catch (error) {
    console.error("Admin verification error:", error);

    currentAdmin = null;
    loginSection.hidden = false;
    dashboardSection.hidden = true;

    showMessage(
      loginMessage,
      "وقع خطأ أثناء قراءة بيانات المدير."
    );

    showDiagnostic(`
      <strong>تفاصيل الخطأ:</strong><br>
      ${error.code || "غير معروف"}<br>
      ${error.message || "لم يتم تحديد سبب الخطأ"}
    `);
  }
});

// تسجيل الدخول
loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  showMessage(loginMessage, "جاري تسجيل الدخول...", true);
  diagnosticBox.hidden = true;

  try {
    await signInWithEmailAndPassword(auth, email, password);
  } catch (error) {
    console.error(error);
    showMessage(
      loginMessage,
      "البريد الإلكتروني أو كلمة المرور غير صحيحة، أو تعذر تسجيل الدخول."
    );
  }
});

// تسجيل الخروج
logoutButton.addEventListener("click", async () => {
  await signOut(auth);
  loginForm.reset();
});

// تحميل المنتجات
async function loadProducts() {
  productsList.innerHTML = "<p>جاري تحميل المنتجات...</p>";

  try {
    const productsSnapshot = await getDocs(collection(db, "products"));

    if (productsSnapshot.empty) {
      productsList.innerHTML =
        "<p>مازال ما ضفنا حتى منتج. هادي خطوة غادي نديروها من بعد.</p>";
      return;
    }

    const products = productsSnapshot.docs.map((item) => ({
      id: item.id,
      ...item.data()
    }));

    products.sort((a, b) => {
      const dateA = a.createdAt?.seconds || 0;
      const dateB = b.createdAt?.seconds || 0;
      return dateB - dateA;
    });

    productsList.innerHTML = "";

    products.forEach((product) => {
      const item = document.createElement("div");
      item.className = "product-item";

      const name = document.createElement("h3");
      name.textContent = product.name || "منتج بدون اسم";

      const price = document.createElement("p");
      price.textContent = `الثمن: ${product.price ?? 0} DH`;

      const category = document.createElement("p");
      category.textContent = `الصنف: ${product.category || "غير محدد"}`;

      const status = document.createElement("p");
      status.className = product.active
        ? "status active-status"
        : "status inactive-status";

      status.textContent = product.active
        ? "ظاهر في المتجر"
        : "مخفي من المتجر";

      const actions = document.createElement("div");
      actions.className = "product-actions";

      const editButton = document.createElement("button");
      editButton.className = "edit-button";
      editButton.textContent = "تعديل";
      editButton.addEventListener("click", () => editProduct(product));

      const deleteButton = document.createElement("button");
      deleteButton.className = "delete-button";
      deleteButton.textContent = "حذف";
      deleteButton.addEventListener("click", () => removeProduct(product.id));

      actions.append(editButton, deleteButton);
      item.append(name, price, category, status, actions);

      productsList.appendChild(item);
    });

  } catch (error) {
    console.error(error);
    productsList.innerHTML =
      "<p>تعذر تحميل المنتجات. راجع اتصال Firebase وقواعد Firestore.</p>";
  }
}

// إضافة أو تعديل منتج
productForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!currentAdmin) {
    showMessage(productMessage, "خاصك تسجل الدخول كمدير.");
    return;
  }

  const productId = document.getElementById("productId").value;

  const productData = {
    name: document.getElementById("productName").value.trim(),
    price: Number(document.getElementById("productPrice").value),
    category: document.getElementById("productCategory").value.trim(),
    description: document.getElementById("productDescription").value.trim(),
    imageUrl: document.getElementById("productImage").value.trim(),
    active: document.getElementById("productActive").checked,
    updatedAt: serverTimestamp()
  };

  if (
    !productData.name ||
    !Number.isFinite(productData.price) ||
    productData.price < 0
  ) {
    showMessage(productMessage, "تأكد من اسم المنتج والثمن.");
    return;
  }

  const saveButton = document.getElementById("saveButton");
  saveButton.disabled = true;
  saveButton.textContent = "جاري الحفظ...";

  try {
    if (productId) {
      await updateDoc(doc(db, "products", productId), productData);
      showMessage(productMessage, "تم تعديل المنتج بنجاح.", true);
    } else {
      await addDoc(collection(db, "products"), {
        ...productData,
        createdAt: serverTimestamp()
      });
      showMessage(productMessage, "تم حفظ المنتج بنجاح.", true);
    }

    resetProductForm();
    await loadProducts();

  } catch (error) {
    console.error(error);
    showMessage(productMessage, "ما قدرناش نحفظو المنتج. تأكد من صلاحيات المدير.");
  } finally {
    saveButton.disabled = false;
    saveButton.textContent = "حفظ المنتج";
  }
});

// تجهيز منتج للتعديل
function editProduct(product) {
  document.getElementById("productId").value = product.id;
  document.getElementById("productName").value = product.name || "";
  document.getElementById("productPrice").value = product.price ?? "";
  document.getElementById("productCategory").value = product.category || "";
  document.getElementById("productDescription").value = product.description || "";
  document.getElementById("productImage").value = product.imageUrl || "";
  document.getElementById("productActive").checked = product.active !== false;

  document.getElementById("formTitle").textContent = "تعديل المنتج";
  document.getElementById("saveButton").textContent = "حفظ التعديلات";
  cancelEditButton.hidden = false;

  productForm.scrollIntoView({ behavior: "smooth" });
}

// حذف منتج
async function removeProduct(productId) {
  const confirmed = confirm("واش متأكد بغيتي تحذف هاد المنتج؟");

  if (!confirmed || !currentAdmin) {
    return;
  }

  try {
    await deleteDoc(doc(db, "products", productId));
    showMessage(productMessage, "تم حذف المنتج.", true);
    await loadProducts();
  } catch (error) {
    console.error(error);
    showMessage(productMessage, "تعذر حذف المنتج.");
  }
}

// إعادة النموذج للحالة الأصلية
function resetProductForm() {
  productForm.reset();
  document.getElementById("productId").value = "";
  document.getElementById("formTitle").textContent = "إضافة منتج جديد";
  document.getElementById("saveButton").textContent = "حفظ المنتج";
  cancelEditButton.hidden = true;
}

cancelEditButton.addEventListener("click", resetProductForm);
