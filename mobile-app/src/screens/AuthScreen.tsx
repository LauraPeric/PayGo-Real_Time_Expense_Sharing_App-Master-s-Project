import { useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../context/AuthContext";
import { COLORS } from "../constants/colors";

export default function AuthScreen({ route, navigation }: any) {
  const initialMode = route?.params?.mode || "register";
  const [isRegister, setIsRegister] = useState(initialMode === "register");

  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const { login } = useAuth();

  const handleSubmit = () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert("Greška", "Molimo ispuni sva obavezna polja.");
      return;
    }

    if (isRegister && !username.trim()) {
      Alert.alert("Greška", "Unesi korisničko ime (username).");
      return;
    }

    // login korisnika
    login(email.trim(), isRegister ? username.trim() : undefined);
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.inner}
      >
        <Text style={styles.title}>
          {isRegister ? "Kreiraj račun" : "Dobrodošao natrag"}
        </Text>
        <Text style={styles.subtitle}>
          {isRegister
            ? "Unesi svoje podatke za početak korištenja PayGo aplikacije."
            : "Prijavi se u svoj PayGo račun."}
        </Text>

        <View style={styles.form}>
          <Text style={styles.label}>Email adresa</Text>
          <TextInput
            style={styles.input}
            placeholder="ime@primjer.com"
            placeholderTextColor={COLORS.textHint}
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />

          {isRegister && (
            <>
              <Text style={styles.label}>Korisničko ime (username)</Text>
              <TextInput
                style={styles.input}
                placeholder="npr. marko99"
                placeholderTextColor={COLORS.textHint}
                autoCapitalize="none"
                value={username}
                onChangeText={setUsername}
              />
            </>
          )}

          <Text style={styles.label}>Lozinka</Text>
          <TextInput
            style={styles.input}
            placeholder="••••••••"
            placeholderTextColor={COLORS.textHint}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          <TouchableOpacity style={styles.submitButton} onPress={handleSubmit}>
            <Text style={styles.submitButtonText}>
              {isRegister ? "Registriraj se" : "Prijavi se"}
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.switchMode}
          onPress={() => setIsRegister(!isRegister)}
        >
          <Text style={styles.switchModeText}>
            {isRegister
              ? "Već imaš račun? Prijavi se"
              : "Nemaš račun? Registriraj se"}
          </Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  inner: {
    flex: 1,
    padding: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 8,
    marginBottom: 30,
  },
  form: {
    gap: 14,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.textPrimary,
    marginBottom: -6,
  },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderInput,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  submitButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 12,
  },
  submitButtonText: {
    color: COLORS.textWhite,
    fontSize: 16,
    fontWeight: "bold",
  },
  switchMode: {
    marginTop: 24,
    alignItems: "center",
  },
  switchModeText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: "600",
  },
});
