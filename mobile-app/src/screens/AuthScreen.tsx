import { useEffect, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  Modal,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../context/AuthContext";
import { COLORS } from "../constants/colors";
import {
  MAX_NICKNAME_LENGTH,
  MIN_NICKNAME_LENGTH,
  MIN_PASSWORD_LENGTH,
  validateEmailInput,
  validateNicknameInput,
  validatePasswordInput,
} from "../utils/username";

type AuthErrorModal = {
  title: string;
  items: string[];
} | null;

export default function AuthScreen({ route }: any) {
  const initialMode = route?.params?.mode || "register";
  const [isRegister, setIsRegister] = useState(initialMode === "register");

  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const [usernameErrors, setUsernameErrors] = useState<string[]>([]);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [errorModal, setErrorModal] = useState<AuthErrorModal>(null);

  const { login } = useAuth();

  const clearFormState = () => {
    setEmail("");
    setUsername("");
    setPassword("");
    setUsernameErrors([]);
    setEmailError(null);
    setPasswordError(null);
    setErrorModal(null);
  };

  const handleToggleMode = () => {
    clearFormState();
    setIsRegister((prev) => !prev);
  };

  // Nadimak se provjerava odmah dok korisnik tipka
  useEffect(() => {
    if (!isRegister || !username) {
      return;
    }

    const validation = validateNicknameInput(username);
    setUsernameErrors(validation.errors);
  }, [username, isRegister]);

  // Lozinka se provjerava dok se tipka ako je već krenula
  useEffect(() => {
    setPasswordError(validatePasswordInput(password));
  }, [password]);

  const handleNicknameChange = (text: string) => {
    if (text.length > MAX_NICKNAME_LENGTH) {
      const clipped = text.slice(0, MAX_NICKNAME_LENGTH);
      setUsername(clipped);
      const validation = validateNicknameInput(clipped);
      setUsernameErrors([
        `Ne može više od ${MAX_NICKNAME_LENGTH} znakova.`,
        ...validation.errors,
      ]);
      return;
    }

    setUsername(text);
    if (!text) {
      setUsernameErrors([]);
    }
  };

  const handleEmailChange = (text: string) => {
    setEmail(text);
    // Greška za email prikazuje se tek na klik gumba
    if (emailError) {
      setEmailError(null);
    }
  };

  const handleSubmit = () => {
    if (!email.trim() || !password.trim() || (isRegister && !username.trim())) {
      setErrorModal({
        title: "Greška",
        items: ["Molimo vas ispunite sva polja."],
      });
      return;
    }

    const currentEmailError = validateEmailInput(email);
    const currentPasswordError = validatePasswordInput(password);
    const nicknameValidation = isRegister
      ? validateNicknameInput(username)
      : null;

    if (isRegister && nicknameValidation) {
      setUsernameErrors(nicknameValidation.errors);
    }

    const allErrors: string[] = [];
    if (currentEmailError) {
      setEmailError(currentEmailError);
      allErrors.push(currentEmailError);
    } else {
      setEmailError(null);
    }

    if (currentPasswordError) {
      setPasswordError(currentPasswordError);
      allErrors.push(currentPasswordError);
    } else {
      setPasswordError(null);
    }

    if (isRegister && nicknameValidation && !nicknameValidation.isValid) {
      allErrors.push(...nicknameValidation.errors);
    }

    if (allErrors.length > 0) {
      setErrorModal({
        title:
          !currentEmailError && !currentPasswordError && isRegister
            ? "Neispravan nadimak"
            : "Greška",
        items: allErrors,
      });
      return;
    }

    login(email.trim(), isRegister ? nicknameValidation?.nickname : undefined);
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.inner}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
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
              style={[styles.input, emailError && styles.inputError]}
              placeholder="ime@primjer.com"
              placeholderTextColor={COLORS.textHint}
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={handleEmailChange}
            />
            {emailError ? (
              <Text style={styles.errorText}>* {emailError}</Text>
            ) : null}

            {isRegister && (
              <>
                <Text style={styles.label}>Nadimak</Text>
                <Text style={styles.allowedHint}>
                  Dozvoljeno: samo slova (od {MIN_NICKNAME_LENGTH} do{" "}
                  {MAX_NICKNAME_LENGTH} znakova).
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    usernameErrors.length > 0 && styles.inputError,
                  ]}
                  placeholder="npr. marko"
                  placeholderTextColor={COLORS.textHint}
                  autoCapitalize="none"
                  value={username}
                  onChangeText={handleNicknameChange}
                />

                {usernameErrors.length > 0 && (
                  <View style={styles.feedbackBox}>
                    {usernameErrors.map((err) => (
                      <Text key={err} style={styles.errorText}>
                        * {err}
                      </Text>
                    ))}
                  </View>
                )}
              </>
            )}

            <Text style={styles.label}>Lozinka</Text>
            <Text style={styles.allowedHint}>
              Najmanje {MIN_PASSWORD_LENGTH} znakova.
            </Text>
            <TextInput
              style={[styles.input, passwordError && styles.inputError]}
              placeholder="••••••••"
              placeholderTextColor={COLORS.textHint}
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />
            {passwordError ? (
              <Text style={styles.errorText}>* {passwordError}</Text>
            ) : null}

            <TouchableOpacity
              style={styles.submitButton}
              onPress={handleSubmit}
            >
              <Text style={styles.submitButtonText}>
                {isRegister ? "Registriraj se" : "Prijavi se"}
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.switchMode}
            onPress={handleToggleMode}
          >
            <Text style={styles.switchModeText}>
              {isRegister
                ? "Već imaš račun? Prijavi se"
                : "Nemaš račun? Registriraj se"}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal
        visible={errorModal !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setErrorModal(null)}
      >
        <TouchableOpacity
          style={styles.errorOverlay}
          activeOpacity={1}
          onPress={() => setErrorModal(null)}
        >
          <TouchableOpacity
            style={styles.errorCard}
            activeOpacity={1}
            onPress={() => {}}
          >
            <View style={styles.warningBadge}>
              <Text style={styles.warningBadgeText}>!</Text>
            </View>
            <Text style={styles.errorModalTitle}>
              {errorModal?.title || "Greška"}
            </Text>

            <View style={styles.errorList}>
              {(errorModal?.items || []).map((item) => (
                <Text key={item} style={styles.errorModalItem}>
                  * {item}
                </Text>
              ))}
            </View>

            <TouchableOpacity
              style={styles.errorButton}
              onPress={() => setErrorModal(null)}
              activeOpacity={0.85}
            >
              <Text style={styles.errorButtonText}>U redu</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  flex: {
    flex: 1,
  },
  inner: {
    flexGrow: 1,
    padding: 24,
    paddingBottom: 40,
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
    marginBottom: -8,
  },
  allowedHint: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: -4,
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
  inputError: {
    borderColor: COLORS.danger,
  },
  feedbackBox: {
    gap: 3,
    marginTop: -6,
  },
  errorText: {
    fontSize: 12,
    color: COLORS.danger,
    lineHeight: 16,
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
  errorOverlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  errorCard: {
    width: "100%",
    maxWidth: 340,
    backgroundColor: COLORS.surface,
    borderRadius: 26,
    padding: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
  },
  warningBadge: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.dangerSoft,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  warningBadgeText: {
    color: COLORS.danger,
    fontSize: 28,
    fontWeight: "bold",
  },
  errorModalTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: COLORS.textPrimary,
    marginBottom: 12,
    textAlign: "center",
  },
  errorList: {
    alignSelf: "stretch",
    gap: 6,
    marginBottom: 18,
    paddingHorizontal: 6,
  },
  errorModalItem: {
    fontSize: 14,
    color: COLORS.textPrimary,
    textAlign: "left",
    lineHeight: 19,
  },
  errorButton: {
    backgroundColor: COLORS.danger,
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 28,
  },
  errorButtonText: {
    color: COLORS.textWhite,
    fontSize: 14,
    fontWeight: "700",
  },
});
