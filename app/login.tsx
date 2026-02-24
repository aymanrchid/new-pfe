import { router } from "expo-router";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { auth, db } from "../firebaseConfig";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLogin, setIsLogin] = useState(true);
  const [role, setRole] = useState("etudiant");
  const [secretCode, setSecretCode] = useState("");
  const [loading, setLoading] = useState(false);

  const CODE_PROF_VALIDE = "PFE2026-PROF";

  const handleAuthentification = async () => {
    if (email === "" || password === "") {
      Alert.alert("Erreur", "Veuillez remplir tous les champs.");
      return;
    }

    if (!isLogin && role === "enseignant") {
      if (secretCode !== CODE_PROF_VALIDE) {
        Alert.alert("Accès Refusé 🛑", "Le code enseignant est incorrect.");
        return;
      }
    }

    setLoading(true);
    try {
      if (isLogin) {
        // --- MODE CONNEXION ---
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        // Lire le rôle depuis Firestore
        const userDoc = await getDoc(doc(db, "Utilisateurs", user.uid));
        if (userDoc.exists()) {
          const userRole = userDoc.data().role;
          Alert.alert("Bienvenue ! 👋", userRole === "enseignant" ? "Bon retour, Professeur !" : "Bon retour !");
        }
        router.replace("/modules");
      } else {
        // --- MODE INSCRIPTION ---
        const userCredential = await createUserWithEmailAndPassword(
          auth,
          email,
          password,
        );
        const user = userCredential.user;

        await setDoc(doc(db, "Utilisateurs", user.uid), {
          email: user.email,
          role: role,
          dateCreation: new Date().toISOString(),
        });

        Alert.alert("Succès 🎉", "Ton compte a été créé avec succès !");
        router.replace("/modules");
      }
    } catch (error: any) {
      let message = error.message;
      if (error.code === "auth/email-already-in-use") message = "Cet email est déjà utilisé.";
      if (error.code === "auth/invalid-email") message = "Adresse email invalide.";
      if (error.code === "auth/wrong-password") message = "Mot de passe incorrect.";
      if (error.code === "auth/user-not-found") message = "Aucun compte trouvé avec cet email.";
      if (error.code === "auth/weak-password") message = "Le mot de passe doit contenir au moins 6 caractères.";
      Alert.alert("Erreur", message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.emoji}>📚</Text>
          <Text style={styles.appName}>RévisApp</Text>
          <Text style={styles.tagline}>L'application de révision intelligente</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.title}>{isLogin ? "Connexion" : "Créer un compte"}</Text>

          <TextInput
            style={styles.input}
            placeholder="Adresse Email"
            placeholderTextColor="#999"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <TextInput
            style={styles.input}
            placeholder="Mot de passe (6 caractères min)"
            placeholderTextColor="#999"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          {/* Zone visible uniquement en mode Inscription */}
          {!isLogin && (
            <View style={styles.roleContainer}>
              <Text style={styles.roleLabel}>Je suis un :</Text>
              <View style={styles.roleButtons}>
                <TouchableOpacity
                  style={[styles.roleBtn, role === "etudiant" && styles.roleBtnActive]}
                  onPress={() => setRole("etudiant")}
                >
                  <Text style={[styles.roleBtnText, role === "etudiant" && styles.roleBtnTextActive]}>
                    🎓 Étudiant
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.roleBtn, role === "enseignant" && styles.roleBtnActive]}
                  onPress={() => setRole("enseignant")}
                >
                  <Text style={[styles.roleBtnText, role === "enseignant" && styles.roleBtnTextActive]}>
                    👨‍🏫 Enseignant
                  </Text>
                </TouchableOpacity>
              </View>

              {role === "enseignant" && (
                <TextInput
                  style={styles.secretInput}
                  placeholder="🔑 Code secret de l'établissement"
                  placeholderTextColor="#999"
                  value={secretCode}
                  onChangeText={setSecretCode}
                  secureTextEntry
                />
              )}
            </View>
          )}

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleAuthentification}
            disabled={loading}
          >
            <Text style={styles.buttonText}>
              {loading ? "Chargement..." : isLogin ? "Se connecter" : "Créer mon compte"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => { setIsLogin(!isLogin); setSecretCode(""); }}
            style={styles.switchButton}
          >
            <Text style={styles.switchText}>
              {isLogin
                ? "Pas encore de compte ? S'inscrire"
                : "Déjà un compte ? Se connecter"}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: "#1A1F36",
    padding: 20,
    justifyContent: "center",
  },
  header: {
    alignItems: "center",
    marginBottom: 30,
  },
  emoji: { fontSize: 56, marginBottom: 8 },
  appName: {
    fontSize: 36,
    fontWeight: "bold",
    color: "#FFFFFF",
    letterSpacing: 1,
  },
  tagline: {
    fontSize: 14,
    color: "#8892B0",
    marginTop: 4,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  title: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#1A1F36",
    marginBottom: 24,
    textAlign: "center",
  },
  input: {
    backgroundColor: "#F4F6F9",
    padding: 15,
    borderRadius: 12,
    marginBottom: 14,
    fontSize: 16,
    color: "#1A1F36",
    borderWidth: 1,
    borderColor: "#E8ECF4",
  },
  secretInput: {
    backgroundColor: "#FFF8E1",
    padding: 15,
    borderRadius: 12,
    marginTop: 12,
    fontSize: 16,
    color: "#1A1F36",
    borderWidth: 1,
    borderColor: "#FFD54F",
  },
  button: {
    backgroundColor: "#4F46E5",
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 10,
    alignItems: "center",
    shadowColor: "#4F46E5",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  buttonDisabled: { backgroundColor: "#A0A0A0" },
  buttonText: { color: "#FFFFFF", fontSize: 18, fontWeight: "bold" },
  switchButton: { marginTop: 18, alignItems: "center" },
  switchText: { color: "#4F46E5", fontSize: 15, fontWeight: "600" },
  roleContainer: { marginBottom: 10 },
  roleLabel: {
    fontSize: 15,
    color: "#1A1F36",
    marginBottom: 10,
    fontWeight: "600",
  },
  roleButtons: { flexDirection: "row", gap: 10 },
  roleBtn: {
    flex: 1,
    padding: 12,
    borderWidth: 2,
    borderColor: "#E8ECF4",
    borderRadius: 12,
    alignItems: "center",
    backgroundColor: "#F4F6F9",
  },
  roleBtnActive: { backgroundColor: "#EEF2FF", borderColor: "#4F46E5" },
  roleBtnText: { color: "#666", fontWeight: "bold", fontSize: 14 },
  roleBtnTextActive: { color: "#4F46E5" },
});
