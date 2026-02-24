// Importation des fonctions de base de Firebase
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Tes clés secrètes de connexion Firebase
const firebaseConfig = {
  apiKey: "AIzaSyDOEyxhQ_OPDN5yrC3e3EVQuq7MKcVBVuw",
  authDomain: "pfe-revision-app.firebaseapp.com",
  projectId: "pfe-revision-app",
  storageBucket: "pfe-revision-app.firebasestorage.app",
  messagingSenderId: "286100377672",
  appId: "1:286100377672:web:156ec96cf7cfcc5ffdc87d"
};

// 1. On initialise l'application Firebase avec tes clés
const app = initializeApp(firebaseConfig);

// 2. On prépare l'outil d'Authentification (pour les connexions)
export const auth = getAuth(app);

// 3. On prépare l'outil Base de données (Firestore)
export const db = getFirestore(app);