import { router, useLocalSearchParams } from "expo-router";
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

type QuestionType = "qcm" | "vrai_faux" | "texte_trous" | "reponse_courte";

const TYPES = [
    { key: "qcm" as QuestionType, label: "📝 QCM", desc: "Choix unique ou multiple" },
    { key: "vrai_faux" as QuestionType, label: "✅ Vrai / Faux", desc: "Deux choix possibles" },
    { key: "texte_trous" as QuestionType, label: "✏️ Texte à trous", desc: "Mot(s) manquant(s)" },
    { key: "reponse_courte" as QuestionType, label: "💬 Réponse courte", desc: "Réponse libre" },
];

export default function CreateQuestionScreen() {
    const { moduleId, chapitreId, chapitreTitre } = useLocalSearchParams<{
        moduleId: string; chapitreId: string; chapitreTitre: string;
    }>();

    const [type, setType] = useState<QuestionType>("qcm");
    const [enonce, setEnonce] = useState("");
    const [options, setOptions] = useState(["", "", "", ""]);
    const [bonneReponse, setBonneReponse] = useState("");
    const [reponsesCorrectes, setReponsesCorrectes] = useState<number[]>([]); // pour QCM multiple
    const [isMultiple, setIsMultiple] = useState(false);
    const [loading, setLoading] = useState(false);

    const toggleOption = (index: number) => {
        if (isMultiple) {
            setReponsesCorrectes((prev) =>
                prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
            );
        } else {
            setReponsesCorrectes([index]);
        }
    };

    const updateOption = (text: string, index: number) => {
        const newOptions = [...options];
        newOptions[index] = text;
        setOptions(newOptions);
    };

    const handleSave = async () => {
        if (enonce.trim() === "") {
            Alert.alert("Erreur", "Veuillez saisir l'énoncé de la question.");
            return;
        }

        let reponseCorrecteValue: any;

        if (type === "qcm") {
            if (options.filter((o) => o.trim()).length < 2) {
                Alert.alert("Erreur", "Veuillez saisir au moins 2 options.");
                return;
            }
            if (reponsesCorrectes.length === 0) {
                Alert.alert("Erreur", "Veuillez sélectionner la ou les bonne(s) réponse(s).");
                return;
            }
            reponseCorrecteValue = isMultiple
                ? reponsesCorrectes.map((i) => options[i])
                : options[reponsesCorrectes[0]];
        } else if (type === "vrai_faux") {
            if (!bonneReponse) {
                Alert.alert("Erreur", "Sélectionnez Vrai ou Faux comme bonne réponse.");
                return;
            }
            reponseCorrecteValue = bonneReponse;
        } else {
            if (bonneReponse.trim() === "") {
                Alert.alert("Erreur", "Veuillez saisir la bonne réponse.");
                return;
            }
            reponseCorrecteValue = bonneReponse.trim();
        }

        setLoading(true);
        try {
            const questionData: any = {
                enonce: enonce.trim(),
                type,
                reponseCorrecte: reponseCorrecteValue,
                id_enseignant: auth.currentUser?.uid,
                dateCreation: new Date().toISOString(),
            };

            if (type === "qcm") {
                questionData.options = options.filter((o) => o.trim() !== "");
                questionData.isMultiple = isMultiple;
            } else if (type === "vrai_faux") {
                questionData.options = ["Vrai", "Faux"];
            }

            await addDoc(
                collection(db, "Modules", moduleId, "Chapitres", chapitreId, "Questions"),
                questionData
            );

            Alert.alert("Succès 🎉", "La question a été créée !", [
                { text: "Ajouter une autre", onPress: () => { setEnonce(""); setOptions(["", "", "", ""]); setBonneReponse(""); setReponsesCorrectes([]); } },
                { text: "Revenir", onPress: () => router.back() },
            ]);
        } catch (error: any) {
            Alert.alert("Erreur", error.message);
        } finally {
            setLoading(false);
        }
    };

    const renderFormByType = () => {
        switch (type) {
            case "qcm":
                return (
                    <View>
                        <View style={styles.row}>
                            <Text style={styles.label}>Type de sélection :</Text>
                            <View style={styles.toggleRow}>
                                <TouchableOpacity
                                    style={[styles.toggleBtn, !isMultiple && styles.toggleActive]}
                                    onPress={() => { setIsMultiple(false); setReponsesCorrectes([]); }}
                                >
                                    <Text style={[styles.toggleText, !isMultiple && styles.toggleActiveText]}>Unique</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.toggleBtn, isMultiple && styles.toggleActive]}
                                    onPress={() => { setIsMultiple(true); setReponsesCorrectes([]); }}
                                >
                                    <Text style={[styles.toggleText, isMultiple && styles.toggleActiveText]}>Multiple</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                        <Text style={styles.label}>Options de réponse :</Text>
                        <Text style={styles.hint}>Tapez sur une option pour la marquer comme correcte ✓</Text>
                        {options.map((opt, i) => (
                            <TouchableOpacity
                                key={i}
                                style={[styles.optionRow, reponsesCorrectes.includes(i) && styles.optionRowCorrect]}
                                onPress={() => { if (opt.trim()) toggleOption(i); }}
                            >
                                <View style={[styles.optionCheck, reponsesCorrectes.includes(i) && styles.optionCheckActive]}>
                                    {reponsesCorrectes.includes(i) && <Text style={styles.checkMark}>✓</Text>}
                                </View>
                                <TextInput
                                    style={styles.optionInput}
                                    placeholder={`Option ${i + 1}`}
                                    value={opt}
                                    onChangeText={(t) => updateOption(t, i)}
                                />
                            </TouchableOpacity>
                        ))}
                    </View>
                );

            case "vrai_faux":
                return (
                    <View>
                        <Text style={styles.label}>Bonne réponse :</Text>
                        <View style={styles.vfRow}>
                            <TouchableOpacity
                                style={[styles.vfBtn, bonneReponse === "Vrai" && styles.vfBtnCorrect]}
                                onPress={() => setBonneReponse("Vrai")}
                            >
                                <Text style={[styles.vfBtnText, bonneReponse === "Vrai" && styles.vfBtnTextActive]}>✅ Vrai</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.vfBtn, bonneReponse === "Faux" && styles.vfBtnWrong]}
                                onPress={() => setBonneReponse("Faux")}
                            >
                                <Text style={[styles.vfBtnText, bonneReponse === "Faux" && styles.vfBtnTextActive]}>❌ Faux</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                );

            case "texte_trous":
                return (
                    <View>
                        <Text style={styles.hint}>💡 Utilisez ___ (triple underscore) pour indiquer les mots manquants dans l'énoncé.</Text>
                        <Text style={styles.hint}>Ex : "La Terre tourne autour du ___."</Text>
                        <Text style={styles.label}>Réponse correcte (le mot manquant) :</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="Ex : Soleil"
                            value={bonneReponse}
                            onChangeText={setBonneReponse}
                        />
                    </View>
                );

            case "reponse_courte":
                return (
                    <View>
                        <Text style={styles.label}>Réponse attendue :</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="La réponse correcte attendue..."
                            value={bonneReponse}
                            onChangeText={setBonneReponse}
                        />
                    </View>
                );
        }
    };

    return (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
            <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
                <View style={styles.chapBadge}>
                    <Text style={styles.chapBadgeText}>📖 {decodeURIComponent(chapitreTitre ?? "")}</Text>
                </View>

                {/* Sélecteur de type */}
                <Text style={styles.sectionTitle}>Type de question</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typeScroll}>
                    {TYPES.map((t) => (
                        <TouchableOpacity
                            key={t.key}
                            style={[styles.typeCard, type === t.key && styles.typeCardActive]}
                            onPress={() => {
                                setType(t.key);
                                setBonneReponse("");
                                setReponsesCorrectes([]);
                                setOptions(["", "", "", ""]);
                            }}
                        >
                            <Text style={styles.typeEmoji}>{t.label.split(" ")[0]}</Text>
                            <Text style={[styles.typeLabel, type === t.key && styles.typeLabelActive]}>
                                {t.label.substring(2)}
                            </Text>
                            <Text style={styles.typeDesc}>{t.desc}</Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>

                {/* Énoncé */}
                <View style={styles.formCard}>
                    <Text style={styles.sectionTitle}>Énoncé *</Text>
                    <TextInput
                        style={[styles.input, styles.textArea]}
                        placeholder="Rédigez votre question ici..."
                        value={enonce}
                        onChangeText={setEnonce}
                        multiline
                        numberOfLines={3}
                    />

                    {/* Formulaire dynamique selon le type */}
                    <View style={{ marginTop: 14 }}>{renderFormByType()}</View>
                </View>

                <TouchableOpacity
                    style={[styles.saveButton, loading && styles.buttonDisabled]}
                    onPress={handleSave}
                    disabled={loading}
                >
                    <Text style={styles.saveButtonText}>
                        {loading ? "Enregistrement..." : "💾 Enregistrer la question"}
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
    container: { flexGrow: 1, backgroundColor: "#F4F6F9", padding: 16 },
    chapBadge: {
        backgroundColor: "#EEF2FF", borderRadius: 10, padding: 10,
        alignSelf: "flex-start", marginBottom: 16,
    },
    chapBadgeText: { color: "#4F46E5", fontWeight: "700", fontSize: 13 },
    sectionTitle: { fontSize: 16, fontWeight: "700", color: "#1A1F36", marginBottom: 10 },
    typeScroll: { marginBottom: 16 },
    typeCard: {
        backgroundColor: "#FFF", borderRadius: 14, padding: 14, marginRight: 10,
        width: 130, alignItems: "center", borderWidth: 2, borderColor: "#E8ECF4",
    },
    typeCardActive: { borderColor: "#4F46E5", backgroundColor: "#EEF2FF" },
    typeEmoji: { fontSize: 28, marginBottom: 4 },
    typeLabel: { fontSize: 13, fontWeight: "bold", color: "#666", textAlign: "center" },
    typeLabelActive: { color: "#4F46E5" },
    typeDesc: { fontSize: 10, color: "#999", textAlign: "center", marginTop: 2 },

    formCard: {
        backgroundColor: "#FFF", borderRadius: 16, padding: 16, marginBottom: 16,
        shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06, shadowRadius: 8, elevation: 3,
    },
    label: { fontSize: 14, fontWeight: "700", color: "#1A1F36", marginBottom: 8, marginTop: 12 },
    hint: { fontSize: 12, color: "#7F8C8D", marginBottom: 8, fontStyle: "italic" },
    input: {
        backgroundColor: "#F4F6F9", padding: 12, borderRadius: 10,
        fontSize: 15, borderWidth: 1, borderColor: "#E8ECF4", color: "#1A1F36",
    },
    textArea: { height: 90, textAlignVertical: "top" },

    // QCM options
    row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 6 },
    toggleRow: { flexDirection: "row", gap: 8 },
    toggleBtn: {
        paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20,
        borderWidth: 1, borderColor: "#E8ECF4", backgroundColor: "#F4F6F9",
    },
    toggleActive: { backgroundColor: "#4F46E5", borderColor: "#4F46E5" },
    toggleText: { fontSize: 13, color: "#666", fontWeight: "600" },
    toggleActiveText: { color: "#FFF" },
    optionRow: {
        flexDirection: "row", alignItems: "center", marginBottom: 8,
        backgroundColor: "#F4F6F9", borderRadius: 10, padding: 4,
        borderWidth: 1, borderColor: "#E8ECF4",
    },
    optionRowCorrect: { borderColor: "#10B981", backgroundColor: "#D1FAE5" },
    optionCheck: {
        width: 28, height: 28, borderRadius: 14, borderWidth: 2,
        borderColor: "#CBD5E1", justifyContent: "center", alignItems: "center", marginRight: 8, marginLeft: 4,
    },
    optionCheckActive: { backgroundColor: "#10B981", borderColor: "#10B981" },
    checkMark: { color: "#FFF", fontSize: 14, fontWeight: "bold" },
    optionInput: { flex: 1, fontSize: 15, color: "#1A1F36", paddingRight: 8 },

    // Vrai/Faux
    vfRow: { flexDirection: "row", gap: 12, marginTop: 4 },
    vfBtn: {
        flex: 1, padding: 16, borderRadius: 14, alignItems: "center",
        borderWidth: 2, borderColor: "#E8ECF4", backgroundColor: "#F4F6F9",
    },
    vfBtnCorrect: { borderColor: "#10B981", backgroundColor: "#D1FAE5" },
    vfBtnWrong: { borderColor: "#EF4444", backgroundColor: "#FEE2E2" },
    vfBtnText: { fontSize: 16, fontWeight: "bold", color: "#666" },
    vfBtnTextActive: { color: "#1A1F36" },

    saveButton: {
        backgroundColor: "#4F46E5", paddingVertical: 16, borderRadius: 14, alignItems: "center",
        marginBottom: 12, shadowColor: "#4F46E5", shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3, shadowRadius: 8, elevation: 5,
    },
    buttonDisabled: { backgroundColor: "#A0A0A0" },
    saveButtonText: { color: "#FFF", fontSize: 17, fontWeight: "bold" },
    cancelButton: { paddingVertical: 14, alignItems: "center" },
    cancelText: { color: "#EF4444", fontSize: 15, fontWeight: "600" },
});
