import { router, useLocalSearchParams } from "expo-router";
import { addDoc, collection, getDocs } from "firebase/firestore";
import React, { useEffect, useRef, useState } from "react";
import {
    Animated,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from "react-native";
import { auth, db } from "../firebaseConfig";

type Question = {
    id: string;
    enonce: string;
    type: "qcm" | "vrai_faux" | "texte_trous" | "reponse_courte";
    options?: string[];
    reponseCorrecte: any;
    isMultiple?: boolean;
};

export default function QuestionsScreen() {
    const { moduleId, chapitreId, chapitreTitre } = useLocalSearchParams<{
        moduleId: string; chapitreId: string; chapitreTitre: string;
    }>();

    const [questions, setQuestions] = useState<Question[]>([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [loading, setLoading] = useState(true);
    const [answered, setAnswered] = useState(false);
    const [isCorrect, setIsCorrect] = useState(false);
    const [score, setScore] = useState(0);
    const [finished, setFinished] = useState(false);

    // Réponses de l'utilisateur selon le type
    const [selectedQcm, setSelectedQcm] = useState<number[]>([]);
    const [selectedVF, setSelectedVF] = useState<string>("");
    const [textResponse, setTextResponse] = useState("");

    const progressAnim = useRef(new Animated.Value(0)).current;
    const feedbackAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        const fetch = async () => {
            const snap = await getDocs(
                collection(db, "Modules", moduleId, "Chapitres", chapitreId, "Questions")
            );
            const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Question));
            setQuestions(list);
            setLoading(false);
        };
        if (moduleId && chapitreId) fetch();
    }, [moduleId, chapitreId]);

    useEffect(() => {
        if (questions.length > 0) {
            Animated.timing(progressAnim, {
                toValue: (currentIndex / questions.length) * 100,
                duration: 400,
                useNativeDriver: false,
            }).start();
        }
    }, [currentIndex, questions.length]);

    const resetAnswer = () => {
        setAnswered(false);
        setIsCorrect(false);
        setSelectedQcm([]);
        setSelectedVF("");
        setTextResponse("");
        feedbackAnim.setValue(0);
    };

    const checkAnswer = () => {
        const question = questions[currentIndex];
        let correct = false;

        if (question.type === "qcm") {
            if (question.isMultiple) {
                const selected = selectedQcm.map((i) => question.options![i]).sort();
                const expected = Array.isArray(question.reponseCorrecte)
                    ? [...question.reponseCorrecte].sort()
                    : [question.reponseCorrecte];
                correct = JSON.stringify(selected) === JSON.stringify(expected);
            } else {
                const selected = question.options![selectedQcm[0]];
                correct = selected === question.reponseCorrecte;
            }
        } else if (question.type === "vrai_faux") {
            correct = selectedVF === question.reponseCorrecte;
        } else {
            correct = textResponse.trim().toLowerCase() === String(question.reponseCorrecte).toLowerCase();
        }

        setIsCorrect(correct);
        if (correct) setScore((s) => s + 1);
        setAnswered(true);

        Animated.spring(feedbackAnim, { toValue: 1, useNativeDriver: true }).start();
    };

    const handleNext = () => {
        if (currentIndex + 1 >= questions.length) {
            saveProgress();
            setFinished(true);
        } else {
            setCurrentIndex((i) => i + 1);
            resetAnswer();
        }
    };

    const saveProgress = async () => {
        const user = auth.currentUser;
        if (!user) return;
        try {
            await addDoc(collection(db, "Progression"), {
                uid: user.uid,
                moduleId,
                chapitreId,
                chapitreTitre: decodeURIComponent(chapitreTitre ?? ""),
                score,
                total: questions.length,
                pourcentage: Math.round((score / questions.length) * 100),
                dateRevision: new Date().toISOString(),
            });
        } catch (e) {
            console.error("Erreur progression:", e);
        }
    };

    const canValidate = () => {
        const q = questions[currentIndex];
        if (!q) return false;
        if (q.type === "qcm") return selectedQcm.length > 0;
        if (q.type === "vrai_faux") return selectedVF !== "";
        return textResponse.trim() !== "";
    };

    if (loading) {
        return (
            <View style={styles.center}>
                <Text style={styles.loadingText}>Chargement des questions...</Text>
            </View>
        );
    }

    if (questions.length === 0) {
        return (
            <View style={styles.center}>
                <Text style={styles.emptyEmoji}>🤔</Text>
                <Text style={styles.emptyText}>Aucune question dans ce chapitre pour l'instant.</Text>
                <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
                    <Text style={styles.backBtnText}>← Retour</Text>
                </TouchableOpacity>
            </View>
        );
    }

    if (finished) {
        const pct = Math.round((score / questions.length) * 100);
        const emoji = pct >= 80 ? "🏆" : pct >= 60 ? "👍" : pct >= 40 ? "😅" : "😢";
        const message = pct >= 80 ? "Excellent travail !" : pct >= 60 ? "Bon résultat !" : pct >= 40 ? "Continue à réviser !" : "Ne te décourage pas !";
        return (
            <View style={styles.finishContainer}>
                <Text style={styles.finishEmoji}>{emoji}</Text>
                <Text style={styles.finishTitle}>Révision terminée !</Text>
                <Text style={styles.finishMessage}>{message}</Text>
                <View style={styles.scoreBox}>
                    <Text style={styles.scoreLabel}>Score final</Text>
                    <Text style={styles.scoreValue}>{score} / {questions.length}</Text>
                    <View style={styles.pctBar}>
                        <View style={[styles.pctFill, { width: `${pct}%` as any, backgroundColor: pct >= 60 ? "#10B981" : "#EF4444" }]} />
                    </View>
                    <Text style={styles.pctText}>{pct}%</Text>
                </View>
                <TouchableOpacity style={styles.homeBtn} onPress={() => router.push("/modules")}>
                    <Text style={styles.homeBtnText}>🏠 Retour aux modules</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.retryBtn} onPress={() => { setCurrentIndex(0); setScore(0); setFinished(false); resetAnswer(); }}>
                    <Text style={styles.retryBtnText}>🔄 Recommencer</Text>
                </TouchableOpacity>
            </View>
        );
    }

    const question = questions[currentIndex];
    const progress = ((currentIndex) / questions.length) * 100;

    const renderQuestionUI = () => {
        switch (question.type) {
            case "qcm":
                return (
                    <View style={styles.answersContainer}>
                        {question.options?.map((option, i) => {
                            const isSelected = selectedQcm.includes(i);
                            const isCorrectOption = answered && (
                                Array.isArray(question.reponseCorrecte)
                                    ? question.reponseCorrecte.includes(option)
                                    : option === question.reponseCorrecte
                            );
                            let cardStyle = styles.optionBtn;
                            if (answered) {
                                if (isCorrectOption) cardStyle = { ...cardStyle, ...styles.optionCorrect } as any;
                                else if (isSelected) cardStyle = { ...cardStyle, ...styles.optionWrong } as any;
                            } else if (isSelected) {
                                cardStyle = { ...cardStyle, ...styles.optionSelected } as any;
                            }
                            return (
                                <TouchableOpacity
                                    key={i}
                                    style={cardStyle}
                                    onPress={() => {
                                        if (answered) return;
                                        if (question.isMultiple) {
                                            setSelectedQcm((prev) =>
                                                prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]
                                            );
                                        } else {
                                            setSelectedQcm([i]);
                                        }
                                    }}
                                    disabled={answered}
                                >
                                    <View style={styles.optionLetter}>
                                        <Text style={styles.optionLetterText}>
                                            {String.fromCharCode(65 + i)}
                                        </Text>
                                    </View>
                                    <Text style={styles.optionText}>{option}</Text>
                                    {answered && isCorrectOption && <Text>✓</Text>}
                                    {answered && isSelected && !isCorrectOption && <Text>✗</Text>}
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                );

            case "vrai_faux":
                return (
                    <View style={styles.vfContainer}>
                        {["Vrai", "Faux"].map((choice) => {
                            const isSelected = selectedVF === choice;
                            const isCorrectChoice = answered && choice === question.reponseCorrecte;
                            let cardStyle: any = styles.vfBtn;
                            if (answered) {
                                if (isCorrectChoice) cardStyle = { ...cardStyle, ...styles.vfCorrect };
                                else if (isSelected) cardStyle = { ...cardStyle, ...styles.vfWrong };
                            } else if (isSelected) {
                                cardStyle = { ...cardStyle, ...styles.vfSelected };
                            }
                            return (
                                <TouchableOpacity
                                    key={choice}
                                    style={cardStyle}
                                    onPress={() => !answered && setSelectedVF(choice)}
                                    disabled={answered}
                                >
                                    <Text style={styles.vfEmoji}>{choice === "Vrai" ? "✅" : "❌"}</Text>
                                    <Text style={styles.vfLabel}>{choice}</Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                );

            case "texte_trous":
                const parts = question.enonce.split("___");
                return (
                    <View>
                        <View style={styles.trouContainer}>
                            {parts.map((part, i) => (
                                <View key={i} style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center" }}>
                                    <Text style={styles.trouText}>{part}</Text>
                                    {i < parts.length - 1 && (
                                        <TextInput
                                            style={[styles.trouInput, answered && (isCorrect ? styles.trouCorrect : styles.trouWrong)]}
                                            value={textResponse}
                                            onChangeText={setTextResponse}
                                            editable={!answered}
                                            placeholder="..."
                                            autoCapitalize="none"
                                        />
                                    )}
                                </View>
                            ))}
                        </View>
                        {answered && !isCorrect && (
                            <Text style={styles.correctAnswerHint}>
                                Bonne réponse : {question.reponseCorrecte}
                            </Text>
                        )}
                    </View>
                );

            case "reponse_courte":
                return (
                    <View>
                        <TextInput
                            style={[styles.shortInput, answered && (isCorrect ? styles.trouCorrect : styles.trouWrong)]}
                            placeholder="Votre réponse..."
                            value={textResponse}
                            onChangeText={setTextResponse}
                            editable={!answered}
                            multiline
                        />
                        {answered && !isCorrect && (
                            <Text style={styles.correctAnswerHint}>
                                Bonne réponse : {question.reponseCorrecte}
                            </Text>
                        )}
                    </View>
                );
        }
    };

    const typeLabel: Record<string, string> = {
        qcm: "QCM",
        vrai_faux: "Vrai / Faux",
        texte_trous: "Texte à trous",
        reponse_courte: "Réponse courte",
    };

    return (
        <ScrollView style={styles.scrollContainer} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
            {/* Progress bar */}
            <View style={styles.progressBarBg}>
                <Animated.View style={[styles.progressBarFill, { width: progressAnim.interpolate({ inputRange: [0, 100], outputRange: ["0%", "100%"] }) as any }]} />
            </View>
            <Text style={styles.progressLabel}>{currentIndex + 1} / {questions.length}</Text>

            {/* Chapitre header */}
            <Text style={styles.chapHeader}>📖 {decodeURIComponent(chapitreTitre ?? "")}</Text>

            {/* Type badge */}
            <View style={styles.typeBadge}>
                <Text style={styles.typeBadgeText}>{typeLabel[question.type]}</Text>
            </View>

            {/* Question */}
            <View style={styles.questionCard}>
                {question.type !== "texte_trous" && (
                    <Text style={styles.questionText}>{question.enonce}</Text>
                )}
                {renderQuestionUI()}
            </View>

            {/* Feedback */}
            {answered && (
                <Animated.View style={[
                    styles.feedbackBox,
                    isCorrect ? styles.feedbackCorrect : styles.feedbackWrong,
                    { transform: [{ scale: feedbackAnim }] }
                ]}>
                    <Text style={styles.feedbackEmoji}>{isCorrect ? "🎉" : "😔"}</Text>
                    <Text style={styles.feedbackText}>
                        {isCorrect ? "Bonne réponse !" : "Mauvaise réponse"}
                    </Text>
                </Animated.View>
            )}

            {/* Buttons */}
            {!answered ? (
                <TouchableOpacity
                    style={[styles.validateBtn, !canValidate() && styles.validateBtnDisabled]}
                    onPress={checkAnswer}
                    disabled={!canValidate()}
                >
                    <Text style={styles.validateBtnText}>Valider ma réponse</Text>
                </TouchableOpacity>
            ) : (
                <TouchableOpacity style={styles.nextBtn} onPress={handleNext}>
                    <Text style={styles.nextBtnText}>
                        {currentIndex + 1 >= questions.length ? "🏁 Voir les résultats" : "Question suivante →"}
                    </Text>
                </TouchableOpacity>
            )}

            {/* Score courant */}
            <Text style={styles.currentScore}>Score actuel : {score} / {currentIndex + (answered ? 1 : 0)}</Text>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    scrollContainer: { flex: 1, backgroundColor: "#F4F6F9" },
    scrollContent: { padding: 16, paddingBottom: 40 },
    center: { flex: 1, justifyContent: "center", alignItems: "center", padding: 20 },
    loadingText: { fontSize: 16, color: "#666" },
    emptyEmoji: { fontSize: 56, marginBottom: 16 },
    emptyText: { fontSize: 16, color: "#666", textAlign: "center", marginBottom: 20 },
    backBtn: { backgroundColor: "#4F46E5", paddingHorizontal: 24, paddingVertical: 12, borderRadius: 10 },
    backBtnText: { color: "#FFF", fontWeight: "bold" },

    progressBarBg: { height: 8, backgroundColor: "#E8ECF4", borderRadius: 4, marginBottom: 6 },
    progressBarFill: { height: 8, backgroundColor: "#4F46E5", borderRadius: 4 },
    progressLabel: { textAlign: "right", fontSize: 12, color: "#666", marginBottom: 10 },

    chapHeader: { fontSize: 13, color: "#4F46E5", fontWeight: "700", marginBottom: 8 },
    typeBadge: {
        alignSelf: "flex-start", backgroundColor: "#EEF2FF", borderRadius: 20,
        paddingHorizontal: 12, paddingVertical: 4, marginBottom: 12,
    },
    typeBadgeText: { color: "#4F46E5", fontSize: 12, fontWeight: "700" },

    questionCard: {
        backgroundColor: "#FFF", borderRadius: 18, padding: 20, marginBottom: 16,
        shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08, shadowRadius: 10, elevation: 4,
    },
    questionText: { fontSize: 18, fontWeight: "700", color: "#1A1F36", marginBottom: 18, lineHeight: 26 },

    answersContainer: { gap: 10 },
    optionBtn: {
        flexDirection: "row", alignItems: "center", padding: 14, borderRadius: 12,
        borderWidth: 2, borderColor: "#E8ECF4", backgroundColor: "#F4F6F9",
    },
    optionSelected: { borderColor: "#4F46E5", backgroundColor: "#EEF2FF" },
    optionCorrect: { borderColor: "#10B981", backgroundColor: "#D1FAE5" },
    optionWrong: { borderColor: "#EF4444", backgroundColor: "#FEE2E2" },
    optionLetter: {
        width: 30, height: 30, borderRadius: 15, backgroundColor: "#E8ECF4",
        justifyContent: "center", alignItems: "center", marginRight: 12,
    },
    optionLetterText: { fontWeight: "bold", color: "#666", fontSize: 14 },
    optionText: { flex: 1, fontSize: 15, color: "#1A1F36" },

    vfContainer: { flexDirection: "row", gap: 14 },
    vfBtn: {
        flex: 1, padding: 20, borderRadius: 16, alignItems: "center",
        borderWidth: 2, borderColor: "#E8ECF4", backgroundColor: "#F4F6F9",
    },
    vfSelected: { borderColor: "#4F46E5", backgroundColor: "#EEF2FF" },
    vfCorrect: { borderColor: "#10B981", backgroundColor: "#D1FAE5" },
    vfWrong: { borderColor: "#EF4444", backgroundColor: "#FEE2E2" },
    vfEmoji: { fontSize: 32, marginBottom: 6 },
    vfLabel: { fontSize: 18, fontWeight: "bold", color: "#1A1F36" },

    trouContainer: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", marginBottom: 10 },
    trouText: { fontSize: 17, color: "#1A1F36", lineHeight: 28 },
    trouInput: {
        borderBottomWidth: 2, borderColor: "#4F46E5", paddingHorizontal: 8,
        fontSize: 17, color: "#1A1F36", minWidth: 80, textAlign: "center",
    },
    trouCorrect: { borderColor: "#10B981", color: "#10B981" },
    trouWrong: { borderColor: "#EF4444", color: "#EF4444" },
    correctAnswerHint: { fontSize: 14, color: "#10B981", fontWeight: "600", marginTop: 10 },

    shortInput: {
        backgroundColor: "#F4F6F9", padding: 14, borderRadius: 12, fontSize: 16,
        borderWidth: 2, borderColor: "#E8ECF4", minHeight: 80, textAlignVertical: "top",
        color: "#1A1F36",
    },

    feedbackBox: {
        flexDirection: "row", alignItems: "center", padding: 14, borderRadius: 14,
        marginBottom: 14, gap: 10,
    },
    feedbackCorrect: { backgroundColor: "#D1FAE5" },
    feedbackWrong: { backgroundColor: "#FEE2E2" },
    feedbackEmoji: { fontSize: 24 },
    feedbackText: { fontSize: 16, fontWeight: "bold", color: "#1A1F36" },

    validateBtn: {
        backgroundColor: "#4F46E5", paddingVertical: 16, borderRadius: 14,
        alignItems: "center", marginBottom: 12,
        shadowColor: "#4F46E5", shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3, shadowRadius: 8, elevation: 5,
    },
    validateBtnDisabled: { backgroundColor: "#CBD5E1" },
    validateBtnText: { color: "#FFF", fontSize: 17, fontWeight: "bold" },

    nextBtn: {
        backgroundColor: "#10B981", paddingVertical: 16, borderRadius: 14,
        alignItems: "center", marginBottom: 12,
        shadowColor: "#10B981", shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3, shadowRadius: 8, elevation: 5,
    },
    nextBtnText: { color: "#FFF", fontSize: 17, fontWeight: "bold" },

    currentScore: { textAlign: "center", color: "#7F8C8D", fontSize: 14, marginTop: 4 },

    // Résultats finaux
    finishContainer: {
        flex: 1, backgroundColor: "#F4F6F9", alignItems: "center",
        justifyContent: "center", padding: 30,
    },
    finishEmoji: { fontSize: 72, marginBottom: 12 },
    finishTitle: { fontSize: 28, fontWeight: "bold", color: "#1A1F36", marginBottom: 8 },
    finishMessage: { fontSize: 16, color: "#666", marginBottom: 24 },
    scoreBox: {
        backgroundColor: "#FFF", borderRadius: 20, padding: 24, width: "100%",
        alignItems: "center", marginBottom: 24,
        shadowColor: "#000", shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08, shadowRadius: 12, elevation: 5,
    },
    scoreLabel: { fontSize: 14, color: "#666", marginBottom: 6 },
    scoreValue: { fontSize: 48, fontWeight: "bold", color: "#1A1F36", marginBottom: 12 },
    pctBar: { width: "100%", height: 10, backgroundColor: "#E8ECF4", borderRadius: 5, overflow: "hidden" },
    pctFill: { height: 10, borderRadius: 5 },
    pctText: { fontSize: 18, fontWeight: "bold", color: "#1A1F36", marginTop: 8 },
    homeBtn: {
        backgroundColor: "#4F46E5", paddingVertical: 14, paddingHorizontal: 30,
        borderRadius: 14, width: "100%", alignItems: "center", marginBottom: 10,
    },
    homeBtnText: { color: "#FFF", fontSize: 16, fontWeight: "bold" },
    retryBtn: {
        borderWidth: 2, borderColor: "#4F46E5", paddingVertical: 14, paddingHorizontal: 30,
        borderRadius: 14, width: "100%", alignItems: "center",
    },
    retryBtnText: { color: "#4F46E5", fontSize: 16, fontWeight: "bold" },
});
