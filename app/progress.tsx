import { router } from "expo-router";
import { collection, getDocs, query, where } from "firebase/firestore";
import React, { useEffect, useState } from "react";
import {
    ActivityIndicator,
    FlatList,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { auth, db } from "../firebaseConfig";

type ProgressItem = {
    id: string;
    moduleId: string;
    chapitreId: string;
    chapitreTitre: string;
    score: number;
    total: number;
    pourcentage: number;
    dateRevision: string;
};

export default function ProgressScreen() {
    const [progressData, setProgressData] = useState<ProgressItem[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetch = async () => {
            const user = auth.currentUser;
            if (!user) { router.replace("/login"); return; }
            try {
                const q = query(collection(db, "Progression"), where("uid", "==", user.uid));
                const snap = await getDocs(q);
                const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as ProgressItem));
                // Trier par date décroissante
                list.sort((a, b) => new Date(b.dateRevision).getTime() - new Date(a.dateRevision).getTime());
                setProgressData(list);
            } catch (e) {
                console.error("Erreur progression:", e);
            } finally {
                setLoading(false);
            }
        };
        fetch();
    }, []);

    // Calcul des recommandations (chapitres < 60%)
    const recommendations = progressData.filter((p) => p.pourcentage < 60);

    // Stats globales
    const totalSessions = progressData.length;
    const avgScore = totalSessions > 0
        ? Math.round(progressData.reduce((sum, p) => sum + p.pourcentage, 0) / totalSessions)
        : 0;

    const getColor = (pct: number) => {
        if (pct >= 80) return "#10B981";
        if (pct >= 60) return "#F59E0B";
        return "#EF4444";
    };

    const formatDate = (iso: string) => {
        const d = new Date(iso);
        return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
    };

    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color="#4F46E5" />
            </View>
        );
    }

    return (
        <FlatList
            style={styles.container}
            contentContainerStyle={styles.content}
            data={progressData}
            keyExtractor={(item) => item.id}
            ListHeaderComponent={
                <>
                    {/* Stats globales */}
                    <View style={styles.statsRow}>
                        <View style={[styles.statCard, { backgroundColor: "#EEF2FF" }]}>
                            <Text style={[styles.statValue, { color: "#4F46E5" }]}>{totalSessions}</Text>
                            <Text style={styles.statLabel}>Sessions</Text>
                        </View>
                        <View style={[styles.statCard, { backgroundColor: "#D1FAE5" }]}>
                            <Text style={[styles.statValue, { color: "#10B981" }]}>{avgScore}%</Text>
                            <Text style={styles.statLabel}>Moy. générale</Text>
                        </View>
                        <View style={[styles.statCard, { backgroundColor: "#FEF3C7" }]}>
                            <Text style={[styles.statValue, { color: "#F59E0B" }]}>
                                {progressData.filter((p) => p.pourcentage >= 80).length}
                            </Text>
                            <Text style={styles.statLabel}>Réussites</Text>
                        </View>
                    </View>

                    {/* Recommandations */}
                    {recommendations.length > 0 && (
                        <View style={styles.recommendSection}>
                            <Text style={styles.sectionTitle}>💡 À retravailler</Text>
                            {recommendations.slice(0, 3).map((item) => (
                                <TouchableOpacity
                                    key={item.id}
                                    style={styles.recommendCard}
                                    onPress={() => router.push(`/questions?moduleId=${item.moduleId}&chapitreId=${item.chapitreId}&chapitreTitre=${encodeURIComponent(item.chapitreTitre)}`)}
                                >
                                    <Text style={styles.recommendTitle}>{item.chapitreTitre}</Text>
                                    <View style={styles.recommendRight}>
                                        <Text style={styles.recommendScore}>{item.pourcentage}%</Text>
                                        <Text style={styles.recommendArrow}>→</Text>
                                    </View>
                                </TouchableOpacity>
                            ))}
                        </View>
                    )}

                    <Text style={styles.sectionTitle}>📋 Historique des révisions</Text>
                </>
            }
            ListEmptyComponent={
                <View style={styles.emptyContainer}>
                    <Text style={styles.emptyEmoji}>📚</Text>
                    <Text style={styles.emptyText}>Vous n'avez pas encore révisé de chapitre.</Text>
                    <TouchableOpacity style={styles.startBtn} onPress={() => router.push("/modules")}>
                        <Text style={styles.startBtnText}>Commencer à réviser</Text>
                    </TouchableOpacity>
                </View>
            }
            renderItem={({ item }) => {
                const color = getColor(item.pourcentage);
                return (
                    <View style={styles.progressCard}>
                        <View style={styles.progressCardLeft}>
                            <View style={[styles.scoreCircle, { borderColor: color }]}>
                                <Text style={[styles.scoreCircleText, { color }]}>{item.pourcentage}%</Text>
                            </View>
                        </View>
                        <View style={styles.progressCardInfo}>
                            <Text style={styles.progressChapTitle} numberOfLines={2}>{item.chapitreTitre}</Text>
                            <Text style={styles.progressDetails}>{item.score} / {item.total} correctes</Text>
                            <Text style={styles.progressDate}>{formatDate(item.dateRevision)}</Text>
                            <View style={styles.miniBar}>
                                <View style={[styles.miniFill, { width: `${item.pourcentage}%` as any, backgroundColor: color }]} />
                            </View>
                        </View>
                        <TouchableOpacity
                            style={styles.retryBtn}
                            onPress={() => router.push(`/questions?moduleId=${item.moduleId}&chapitreId=${item.chapitreId}&chapitreTitre=${encodeURIComponent(item.chapitreTitre)}`)}
                        >
                            <Text style={styles.retryBtnText}>🔄</Text>
                        </TouchableOpacity>
                    </View>
                );
            }}
        />
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: "#F4F6F9" },
    content: { padding: 20, paddingBottom: 40 },
    center: { flex: 1, justifyContent: "center", alignItems: "center" },

    statsRow: { flexDirection: "row", gap: 10, marginBottom: 20 },
    statCard: { flex: 1, borderRadius: 14, padding: 14, alignItems: "center" },
    statValue: { fontSize: 24, fontWeight: "bold", marginBottom: 4 },
    statLabel: { fontSize: 12, color: "#666" },

    sectionTitle: { fontSize: 16, fontWeight: "700", color: "#1A1F36", marginBottom: 12 },

    recommendSection: { marginBottom: 20 },
    recommendCard: {
        backgroundColor: "#FFF3CD", borderRadius: 12, padding: 14, marginBottom: 8,
        flexDirection: "row", justifyContent: "space-between", alignItems: "center",
        borderLeftWidth: 3, borderLeftColor: "#F59E0B",
    },
    recommendTitle: { fontSize: 14, fontWeight: "600", color: "#1A1F36", flex: 1 },
    recommendRight: { flexDirection: "row", alignItems: "center", gap: 8 },
    recommendScore: { fontSize: 14, fontWeight: "bold", color: "#EF4444" },
    recommendArrow: { fontSize: 16, color: "#F59E0B" },

    progressCard: {
        backgroundColor: "#FFF", borderRadius: 16, padding: 14, marginBottom: 12,
        flexDirection: "row", alignItems: "center",
        shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06, shadowRadius: 8, elevation: 3,
    },
    progressCardLeft: { marginRight: 14 },
    scoreCircle: {
        width: 56, height: 56, borderRadius: 28, borderWidth: 3,
        justifyContent: "center", alignItems: "center",
    },
    scoreCircleText: { fontSize: 14, fontWeight: "bold" },
    progressCardInfo: { flex: 1 },
    progressChapTitle: { fontSize: 14, fontWeight: "700", color: "#1A1F36", marginBottom: 3 },
    progressDetails: { fontSize: 12, color: "#666" },
    progressDate: { fontSize: 11, color: "#999", marginBottom: 6 },
    miniBar: { height: 4, backgroundColor: "#E8ECF4", borderRadius: 2, overflow: "hidden" },
    miniFill: { height: 4, borderRadius: 2 },
    retryBtn: {
        width: 36, height: 36, borderRadius: 18, backgroundColor: "#EEF2FF",
        justifyContent: "center", alignItems: "center",
    },
    retryBtnText: { fontSize: 18 },

    emptyContainer: { alignItems: "center", paddingTop: 40 },
    emptyEmoji: { fontSize: 56, marginBottom: 14 },
    emptyText: { fontSize: 16, color: "#666", textAlign: "center", marginBottom: 20 },
    startBtn: { backgroundColor: "#4F46E5", paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
    startBtnText: { color: "#FFF", fontWeight: "bold", fontSize: 15 },
});
