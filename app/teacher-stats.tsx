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

type ModuleStat = {
    moduleId: string;
    moduleTitre: string;
    totalSessions: number;
    avgScore: number;
    studentsCount: number;
};

export default function TeacherStatsScreen() {
    const [stats, setStats] = useState<ModuleStat[]>([]);
    const [loading, setLoading] = useState(true);
    const [totalStudents, setTotalStudents] = useState(0);
    const [totalSessions, setTotalSessions] = useState(0);

    useEffect(() => {
        const fetch = async () => {
            const user = auth.currentUser;
            if (!user) { router.replace("/login"); return; }

            try {
                // 1. Récupérer les modules de cet enseignant
                const modulesSnap = await getDocs(
                    query(collection(db, "Modules"), where("id_enseignant", "==", user.uid))
                );
                const modules = modulesSnap.docs.map((d) => ({ id: d.id, ...d.data() } as any));

                if (modules.length === 0) { setLoading(false); return; }

                const moduleIds = modules.map((m: any) => m.id);

                // 2. Récupérer toute la progression liée à ces modules
                const allProgress: any[] = [];
                for (const mid of moduleIds) {
                    const pSnap = await getDocs(
                        query(collection(db, "Progression"), where("moduleId", "==", mid))
                    );
                    pSnap.forEach((d) => allProgress.push({ ...d.data(), _moduleId: mid }));
                }

                // 3. Construire les stats par module
                const moduleStats: ModuleStat[] = modules.map((m: any) => {
                    const moduleProgress = allProgress.filter((p) => p._moduleId === m.id);
                    const uniqueStudents = new Set(moduleProgress.map((p) => p.uid)).size;
                    const avg = moduleProgress.length > 0
                        ? Math.round(moduleProgress.reduce((sum, p) => sum + p.pourcentage, 0) / moduleProgress.length)
                        : 0;
                    return {
                        moduleId: m.id,
                        moduleTitre: m.titre,
                        totalSessions: moduleProgress.length,
                        avgScore: avg,
                        studentsCount: uniqueStudents,
                    };
                });

                setStats(moduleStats);

                // Stats globales
                const uniqueAll = new Set(allProgress.map((p) => p.uid)).size;
                setTotalStudents(uniqueAll);
                setTotalSessions(allProgress.length);
            } catch (e) {
                console.error("Erreur stats:", e);
            } finally {
                setLoading(false);
            }
        };
        fetch();
    }, []);

    const getColor = (score: number) => {
        if (score >= 80) return "#10B981";
        if (score >= 60) return "#F59E0B";
        return "#EF4444";
    };

    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color="#4F46E5" />
                <Text style={styles.loadingText}>Calcul des statistiques...</Text>
            </View>
        );
    }

    return (
        <FlatList
            style={styles.container}
            contentContainerStyle={styles.content}
            data={stats}
            keyExtractor={(item) => item.moduleId}
            ListHeaderComponent={
                <>
                    <View style={styles.globalHeader}>
                        <Text style={styles.headerEmoji}>📊</Text>
                        <Text style={styles.headerTitle}>Tableau de bord</Text>
                        <Text style={styles.headerSub}>Performances de vos étudiants</Text>
                    </View>

                    {/* Stats globales */}
                    <View style={styles.statsRow}>
                        <View style={[styles.statCard, { backgroundColor: "#EEF2FF" }]}>
                            <Text style={[styles.statValue, { color: "#4F46E5" }]}>{stats.length}</Text>
                            <Text style={styles.statLabel}>Modules</Text>
                        </View>
                        <View style={[styles.statCard, { backgroundColor: "#D1FAE5" }]}>
                            <Text style={[styles.statValue, { color: "#10B981" }]}>{totalStudents}</Text>
                            <Text style={styles.statLabel}>Étudiants</Text>
                        </View>
                        <View style={[styles.statCard, { backgroundColor: "#FEF3C7" }]}>
                            <Text style={[styles.statValue, { color: "#F59E0B" }]}>{totalSessions}</Text>
                            <Text style={styles.statLabel}>Sessions</Text>
                        </View>
                    </View>

                    <Text style={styles.sectionTitle}>📚 Performance par module</Text>
                </>
            }
            ListEmptyComponent={
                <View style={styles.emptyContainer}>
                    <Text style={styles.emptyEmoji}>📝</Text>
                    <Text style={styles.emptyText}>Vous n'avez pas encore de modules, ou vos étudiants n'ont pas encore révisé.</Text>
                    <TouchableOpacity style={styles.createBtn} onPress={() => router.push("/modules")}>
                        <Text style={styles.createBtnText}>Gérer mes modules</Text>
                    </TouchableOpacity>
                </View>
            }
            renderItem={({ item }) => {
                const color = item.totalSessions > 0 ? getColor(item.avgScore) : "#CBD5E1";
                return (
                    <TouchableOpacity
                        style={styles.moduleStatCard}
                        onPress={() => router.push(`/chapters?moduleId=${item.moduleId}&moduleTitre=${encodeURIComponent(item.moduleTitre)}`)}
                    >
                        <View style={styles.moduleStatTop}>
                            <View style={styles.moduleStatInfo}>
                                <Text style={styles.moduleStatTitle}>{item.moduleTitre}</Text>
                                <View style={styles.moduleStatMeta}>
                                    <Text style={styles.moduleStatMetaText}>👥 {item.studentsCount} étudiant{item.studentsCount > 1 ? "s" : ""}</Text>
                                    <Text style={styles.moduleStatMetaText}>  •  </Text>
                                    <Text style={styles.moduleStatMetaText}>📋 {item.totalSessions} session{item.totalSessions > 1 ? "s" : ""}</Text>
                                </View>
                            </View>
                            <View style={[styles.avgCircle, { borderColor: color }]}>
                                <Text style={[styles.avgText, { color }]}>
                                    {item.totalSessions > 0 ? `${item.avgScore}%` : "—"}
                                </Text>
                            </View>
                        </View>
                        {item.totalSessions > 0 && (
                            <View style={styles.scoreBarBg}>
                                <View style={[styles.scoreBarFill, { width: `${item.avgScore}%` as any, backgroundColor: color }]} />
                            </View>
                        )}
                        {item.totalSessions === 0 && (
                            <Text style={styles.noDataText}>Aucune session de révision pour ce module.</Text>
                        )}
                    </TouchableOpacity>
                );
            }}
        />
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: "#F4F6F9" },
    content: { padding: 20, paddingBottom: 40 },
    center: { flex: 1, justifyContent: "center", alignItems: "center" },
    loadingText: { marginTop: 10, color: "#666" },

    globalHeader: { alignItems: "center", marginBottom: 20 },
    headerEmoji: { fontSize: 48, marginBottom: 8 },
    headerTitle: { fontSize: 24, fontWeight: "bold", color: "#1A1F36" },
    headerSub: { fontSize: 14, color: "#7F8C8D", marginTop: 4 },

    statsRow: { flexDirection: "row", gap: 10, marginBottom: 20 },
    statCard: { flex: 1, borderRadius: 14, padding: 14, alignItems: "center" },
    statValue: { fontSize: 24, fontWeight: "bold", marginBottom: 4 },
    statLabel: { fontSize: 11, color: "#666" },

    sectionTitle: { fontSize: 16, fontWeight: "700", color: "#1A1F36", marginBottom: 12 },

    moduleStatCard: {
        backgroundColor: "#FFF", borderRadius: 16, padding: 16, marginBottom: 14,
        shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06, shadowRadius: 8, elevation: 3,
    },
    moduleStatTop: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
    moduleStatInfo: { flex: 1 },
    moduleStatTitle: { fontSize: 16, fontWeight: "bold", color: "#1A1F36", marginBottom: 4 },
    moduleStatMeta: { flexDirection: "row", alignItems: "center" },
    moduleStatMetaText: { fontSize: 12, color: "#7F8C8D" },
    avgCircle: {
        width: 56, height: 56, borderRadius: 28, borderWidth: 3,
        justifyContent: "center", alignItems: "center", marginLeft: 10,
    },
    avgText: { fontSize: 13, fontWeight: "bold" },
    scoreBarBg: { height: 6, backgroundColor: "#E8ECF4", borderRadius: 3, overflow: "hidden" },
    scoreBarFill: { height: 6, borderRadius: 3 },
    noDataText: { fontSize: 12, color: "#CBD5E1", fontStyle: "italic" },

    emptyContainer: { alignItems: "center", paddingTop: 40, paddingHorizontal: 20 },
    emptyEmoji: { fontSize: 56, marginBottom: 14 },
    emptyText: { fontSize: 15, color: "#666", textAlign: "center", marginBottom: 20, lineHeight: 22 },
    createBtn: { backgroundColor: "#4F46E5", paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
    createBtnText: { color: "#FFF", fontWeight: "bold", fontSize: 15 },
});
