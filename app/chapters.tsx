import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
    ActivityIndicator,
    FlatList,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

import { collection, doc, getDoc, getDocs, orderBy, query } from "firebase/firestore";
import { auth, db } from "../firebaseConfig";

export default function ChaptersScreen() {
    const { moduleId, moduleTitre } = useLocalSearchParams<{ moduleId: string; moduleTitre: string }>();
    const [role, setRole] = useState<string | null>(null);
    const [chapitres, setChapitres] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const user = auth.currentUser;
                if (user) {
                    const userDoc = await getDoc(doc(db, "Utilisateurs", user.uid));
                    if (userDoc.exists()) setRole(userDoc.data().role);
                }

                const q = query(
                    collection(db, "Modules", moduleId, "Chapitres"),
                    orderBy("ordre", "asc")
                );
                const snapshot = await getDocs(q);
                const list = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
                setChapitres(list);
            } catch (error) {
                console.error("Erreur chapitres:", error);
            } finally {
                setLoading(false);
            }
        };
        if (moduleId) fetchData();
    }, [moduleId]);

    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color="#4F46E5" />
            </View>
        );
    }

    const isEnseignant = role === "enseignant";

    return (
        <View style={styles.container}>
            <View style={styles.moduleHeader}>
                <Text style={styles.moduleLabel}>MODULE</Text>
                <Text style={styles.moduleName}>{decodeURIComponent(moduleTitre ?? "")}</Text>
                <Text style={styles.chapCount}>{chapitres.length} chapitre{chapitres.length > 1 ? "s" : ""}</Text>
            </View>

            {isEnseignant && (
                <TouchableOpacity
                    style={styles.addButton}
                    onPress={() => router.push(`/create-chapter?moduleId=${moduleId}`)}
                >
                    <Text style={styles.addButtonText}>+ Ajouter un chapitre</Text>
                </TouchableOpacity>
            )}

            {chapitres.length === 0 ? (
                <View style={styles.emptyContainer}>
                    <Text style={styles.emptyEmoji}>📖</Text>
                    <Text style={styles.emptyText}>
                        {isEnseignant
                            ? "Aucun chapitre pour ce module. Ajoutez-en un !"
                            : "Aucun chapitre disponible pour le moment."}
                    </Text>
                </View>
            ) : (
                <FlatList
                    data={chapitres}
                    keyExtractor={(item) => item.id}
                    showsVerticalScrollIndicator={false}
                    renderItem={({ item, index }) => (
                        <TouchableOpacity
                            style={styles.chapCard}
                            onPress={() =>
                                isEnseignant
                                    ? router.push(`/create-question?moduleId=${moduleId}&chapitreId=${item.id}&chapitreTitre=${encodeURIComponent(item.titre)}`)
                                    : router.push(`/questions?moduleId=${moduleId}&chapitreId=${item.id}&chapitreTitre=${encodeURIComponent(item.titre)}`)
                            }
                        >
                            <View style={styles.chapNumber}>
                                <Text style={styles.chapNumberText}>{index + 1}</Text>
                            </View>
                            <View style={styles.chapInfo}>
                                <Text style={styles.chapTitle}>{item.titre}</Text>
                                {item.description ? (
                                    <Text style={styles.chapDesc}>{item.description}</Text>
                                ) : null}
                            </View>
                            <Text style={styles.chapArrow}>
                                {isEnseignant ? "✏️" : "▶"}
                            </Text>
                        </TouchableOpacity>
                    )}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: "#F4F6F9", padding: 20 },
    center: { flex: 1, justifyContent: "center", alignItems: "center" },
    moduleHeader: {
        backgroundColor: "#4F46E5",
        borderRadius: 16,
        padding: 20,
        marginBottom: 20,
    },
    moduleLabel: { fontSize: 11, color: "rgba(255,255,255,0.7)", fontWeight: "700", letterSpacing: 1.5 },
    moduleName: { fontSize: 22, fontWeight: "bold", color: "#FFFFFF", marginTop: 4 },
    chapCount: { fontSize: 13, color: "rgba(255,255,255,0.8)", marginTop: 6 },
    addButton: {
        backgroundColor: "#10B981",
        padding: 14,
        borderRadius: 12,
        marginBottom: 16,
        alignItems: "center",
        shadowColor: "#10B981",
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.3,
        shadowRadius: 6,
        elevation: 4,
    },
    addButtonText: { color: "#FFFFFF", fontSize: 15, fontWeight: "bold" },
    emptyContainer: { flex: 1, alignItems: "center", justifyContent: "center" },
    emptyEmoji: { fontSize: 60, marginBottom: 14 },
    emptyText: { textAlign: "center", color: "#7F8C8D", fontSize: 16, lineHeight: 24 },
    chapCard: {
        backgroundColor: "#FFFFFF",
        padding: 16,
        borderRadius: 14,
        marginBottom: 12,
        flexDirection: "row",
        alignItems: "center",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 3,
    },
    chapNumber: {
        width: 40, height: 40, borderRadius: 20,
        backgroundColor: "#EEF2FF",
        justifyContent: "center", alignItems: "center",
        marginRight: 14,
    },
    chapNumberText: { fontSize: 16, fontWeight: "bold", color: "#4F46E5" },
    chapInfo: { flex: 1 },
    chapTitle: { fontSize: 16, fontWeight: "bold", color: "#1A1F36" },
    chapDesc: { fontSize: 13, color: "#7F8C8D", marginTop: 3 },
    chapArrow: { fontSize: 18, color: "#C0C0C0" },
});
