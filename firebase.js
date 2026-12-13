import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-analytics.js";
import { getFirestore, collection, doc, getDoc, setDoc, serverTimestamp }
  from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "APIKEY IS HERE",
  authDomain: "art-circle-6f642.firebaseapp.com",
  projectId: "art-circle-6f642",
  storageBucket: "art-circle-6f642.firebasestorage.app",
  messagingSenderId: "16871574267",
  appId: "1:16871574267:web:a7f4e06bbd5a2f589b7e5e",
  measurementId: "G-CPY1R4RKVZ"
};

const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const db = getFirestore(app);

// Photo ko chhota (compress) karne wala function
function compressImage(file, maxSize = 200, quality = 0.5) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

document.getElementById("registerForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const formData = new FormData(e.target);
  const data = Object.fromEntries(formData.entries());
  data.programs = formData.getAll("programs");

  // --- NAYA SETUP: CNIC UNIQUE CHECK START ---
  // CNIC se dash / space hata do
  let cnic = (data.cnic || "").replace(/[^0-9]/g, "");
  data.cnic = cnic;

  if (cnic.length !== 13) {
    alert("Bhai, CNIC ghalat hai! 13 number hone chahiye.");
    return;
  }

  try {
    // Pehle check karo, kya ye CNIC pehle se hai?
    const cnicRef = doc(db, "registrations", cnic);
    const alreadyExists = await getDoc(cnicRef);

    if (alreadyExists.exists()) {
      alert("Ye CNIC pehle se registered hai! Dobara register nahi ho sakta.");
      return;
    }
    // --- CNIC UNIQUE CHECK END ---

    const file = formData.get("photo");
    if (file && file.size > 0) {
      data.photoBase64 = await compressImage(file);
      if (data.photoBase64.length > 900000) {
        alert("Photo Size are mix 1 MB, please Select less than 1 MB");
        return;
      }
    }
    delete data.photo;

    // Ab CNIC ko hi ID bana ke save karenge
    await setDoc(cnicRef, {
      ...data,
      createdAt: serverTimestamp()
    });
    alert("Registration ho gayi!");
    e.target.reset();
  } catch (err) {
    console.error(err);
    alert("Error: " + err.message);
  }
});