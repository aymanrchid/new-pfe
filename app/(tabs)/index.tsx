import { router } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

export default function HomeScreen() {
  // Cette fonction gère ce qui se passe quand on clique sur le bouton
  const handleStart = () => {
    router.push("/login"); // On modifie la destination ici !
  };

  // C'est ici qu'on construit l'interface visuelle
  return (
    <View style={styles.container}>
      {/* Titre principal */}
      <Text style={styles.title}>🎓 Révision Interactive</Text>

      {/* Sous-titre */}
      <Text style={styles.subtitle}>
        Révise tes modules à ton rythme et sans pression !
      </Text>

      {/* Bouton pour commencer */}
      <TouchableOpacity style={styles.button} onPress={handleStart}>
        <Text style={styles.buttonText}>Commencer</Text>
      </TouchableOpacity>
    </View>
  );
}

// C'est ici qu'on met notre design (l'équivalent du CSS)
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FA",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#2C3E50",
    marginBottom: 10,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 16,
    color: "#7F8C8D",
    marginBottom: 40,
    textAlign: "center",
  },
  button: {
    backgroundColor: "#3498DB",
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 25,
    elevation: 3,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
  },
});
