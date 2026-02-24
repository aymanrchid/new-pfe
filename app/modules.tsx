import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { signOut } from "firebase/auth";
import { collection, doc, getDoc, getDocs, query, where } from "firebase/firestore";
import { auth, db } from "../firebaseConfig";

export default function ModulesScreen() {
  const [role, setRole] = useState<string | null>(null);
  const [modules, setModules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      try {
        const user = auth.currentUser;
        if (!user) {
          router.replace("/login");
          return;
        }

        const userDoc = await getDoc(doc(db, "Utilisateurs", user.uid));
        let userRole = "etudiant";
        if (userDoc.exists()) {
          userRole = userDoc.data().role;
          setRole(userRole);
          setUserName(userDoc.data().email?.split("@")[0] || "");
        }

        // Enseignant : voit seulement ses modules. Étudiant : voit tous les modules.
        let modulesQuery;
        if (userRole === "enseignant") {
          modulesQuery = query(collection(db, "Modules"), where("id_enseignant", "==", user.uid));
        } else {
          modulesQuery = collection(db, "Modules");
        }
        const modulesSnapshot = await getDocs(modulesQuery);
        const modulesList = modulesSnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        setModules(modulesList);
      } catch (error) {
        console.error("Erreur :", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleLogout = async () => {
    await signOut(auth);
    router.replace("/login");
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#4F46E5" />
        <Text style={styles.loadingText}>Chargement...</Text>
      </View>
    );
  }

  const isEnseignant = role === "enseignant";

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Bonjour {userName} 👋</Text>
          <Text style={styles.roleTag}>
            {isEnseignant ? "👨‍🏫 Enseignant" : "🎓 Étudiant"}
          </Text>
        </View>
        <View style={styles.headerActions}>
          {!isEnseignant && (
            <TouchableOpacity
              style={styles.progressBtn}
              onPress={() => router.push("/progress")}
            >
              <Text style={styles.progressBtnText}>📊</Text>
            </TouchableOpacity>
          )}
          {isEnseignant && (
            <TouchableOpacity
              style={styles.progressBtn}
              onPress={() => router.push("/teacher-stats")}
            >
              <Text style={styles.progressBtnText}>📈</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <Text style={styles.logoutBtnText}>🚪</Text>
          </TouchableOpacity>
        </View>
      </View>

      <Text style={styles.title}>
        {isEnseignant ? "Mes Modules" : "Modules Disponibles"}
      </Text>

      {isEnseignant && (
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => router.push("/create-module")}
        >
          <Text style={styles.addButtonText}>+ Créer un nouveau module</Text>
        </TouchableOpacity>
      )}

      {modules.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>{isEnseignant ? "📝" : "📚"}</Text>
          <Text style={styles.emptyText}>
            {isEnseignant
              ? "Vous n'avez pas encore créé de module."
              : "Aucun module disponible pour le moment."}
          </Text>
        </View>
      ) : (
        <FlatList
          data={modules}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          renderItem={({ item, index }) => {
            const colors = ["#4F46E5", "#7C3AED", "#DB2777", "#0891B2", "#059669"];
            const color = colors[index % colors.length];
            return (
              <TouchableOpacity
                style={[styles.moduleCard, { borderLeftColor: color }]}
                onPress={() => router.push(`/chapters?moduleId=${item.id}&moduleTitre=${encodeURIComponent(item.titre)}`)}
              >
                <View style={[styles.moduleIcon, { backgroundColor: color + "20" }]}>
                  <Text style={[styles.moduleIconText, { color }]}>
                    {item.titre?.charAt(0)?.toUpperCase() || "M"}
                  </Text>
                </View>
                <View style={styles.moduleInfo}>
                  <Text style={styles.moduleTitle}>{item.titre}</Text>
                  {item.description ? (
                    <Text style={styles.moduleDesc}>{item.description}</Text>
                  ) : null}
                </View>
                <Text style={styles.moduleArrow}>›</Text>
              </TouchableOpacity>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F4F6F9",
    padding: 20,
    paddingTop: 50,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F4F6F9",
  },
  loadingText: { marginTop: 10, color: "#666", fontSize: 16 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  greeting: { fontSize: 20, fontWeight: "bold", color: "#1A1F36" },
  roleTag: { fontSize: 13, color: "#666", marginTop: 2 },
  headerActions: { flexDirection: "row", gap: 8 },
  progressBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: "#EEF2FF", justifyContent: "center", alignItems: "center",
  },
  progressBtnText: { fontSize: 20 },
  logoutBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: "#FEE2E2", justifyContent: "center", alignItems: "center",
  },
  logoutBtnText: { fontSize: 20 },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#1A1F36",
    marginBottom: 16,
  },
  addButton: {
    backgroundColor: "#4F46E5",
    padding: 16,
    borderRadius: 14,
    marginBottom: 16,
    alignItems: "center",
    shadowColor: "#4F46E5",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  addButtonText: { color: "#FFFFFF", fontSize: 16, fontWeight: "bold" },
  emptyContainer: { flex: 1, alignItems: "center", justifyContent: "center", paddingTop: 60 },
  emptyEmoji: { fontSize: 60, marginBottom: 16 },
  emptyText: { textAlign: "center", color: "#7F8C8D", fontSize: 16, lineHeight: 24 },
  moduleCard: {
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    borderLeftWidth: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  moduleIcon: {
    width: 48, height: 48, borderRadius: 12,
    justifyContent: "center", alignItems: "center", marginRight: 14,
  },
  moduleIconText: { fontSize: 22, fontWeight: "bold" },
  moduleInfo: { flex: 1 },
  moduleTitle: { fontSize: 17, fontWeight: "bold", color: "#1A1F36" },
  moduleDesc: { fontSize: 13, color: "#7F8C8D", marginTop: 3 },
  moduleArrow: { fontSize: 28, color: "#C0C0C0", fontWeight: "300" },
});
