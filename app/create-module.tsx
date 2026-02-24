import { router } from "expo-router";
import { addDoc, collection } from "firebase/firestore";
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

export default function CreateModuleScreen() {
  const [titre, setTitre] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSaveModule = async () => {
    if (titre.trim() === "") {
      Alert.alert("Erreur", "Veuillez entrer un titre pour le module.");
      return;
    }

    setLoading(true);
    try {
      const user = auth.currentUser;
      if (user) {
        await addDoc(collection(db, "Modules"), {
          titre: titre.trim(),
          description: description.trim(),
          id_enseignant: user.uid,
          dateCreation: new Date().toISOString(),
        });

        Alert.alert("Succès 🎉", "Le module a été créé avec succès !", [
          { text: "OK", onPress: () => router.replace("/modules") },
        ]);
      }
    } catch (error: any) {
      Alert.alert("Erreur", error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.iconContainer}>
          <Text style={styles.icon}>📦</Text>
        </View>
        <Text style={styles.title}>Nouveau Module</Text>
        <Text style={styles.subtitle}>Créez une nouvelle matière à enseigner.</Text>

        <View style={styles.form}>
          <Text style={styles.label}>Titre du module *</Text>
          <TextInput
            style={styles.input}
            placeholder="Ex : Mathématiques, Histoire, Base de données..."
            value={titre}
            onChangeText={setTitre}
          />

          <Text style={styles.label}>Description (optionnelle)</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Brève description du module..."
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={3}
          />
        </View>

        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleSaveModule}
          disabled={loading}
        >
          <Text style={styles.buttonText}>
            {loading ? "Enregistrement..." : "✅ Enregistrer le module"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.cancelButton} onPress={() => router.back()}>
          <Text style={styles.cancelText}>Annuler</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1, backgroundColor: "#F4F6F9",
    padding: 20, paddingTop: 30,
  },
  iconContainer: { alignItems: "center", marginBottom: 10 },
  icon: { fontSize: 56 },
  title: { fontSize: 26, fontWeight: "bold", color: "#1A1F36", textAlign: "center", marginBottom: 6 },
  subtitle: { fontSize: 14, color: "#7F8C8D", textAlign: "center", marginBottom: 30 },
  form: {
    backgroundColor: "#FFFFFF", borderRadius: 16, padding: 20, marginBottom: 20,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 3,
  },
  label: { fontSize: 14, fontWeight: "700", color: "#1A1F36", marginBottom: 8, marginTop: 10 },
  input: {
    backgroundColor: "#F4F6F9", padding: 14, borderRadius: 10, fontSize: 16,
    borderWidth: 1, borderColor: "#E8ECF4", color: "#1A1F36",
  },
  textArea: { height: 90, textAlignVertical: "top" },
  button: {
    backgroundColor: "#4F46E5", paddingVertical: 16, borderRadius: 14, alignItems: "center",
    marginBottom: 12, shadowColor: "#4F46E5", shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 5,
  },
  buttonDisabled: { backgroundColor: "#A0A0A0" },
  buttonText: { color: "#FFFFFF", fontSize: 17, fontWeight: "bold" },
  cancelButton: { paddingVertical: 14, alignItems: "center" },
  cancelText: { color: "#EF4444", fontSize: 15, fontWeight: "600" },
});
