import { useEffect, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  Modal,
  TextInput,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import QRCode from "react-native-qrcode-svg";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { COLORS } from "../constants/colors";
import { RoundedModal } from "../components/RoundedModal";
import {
  attachNicknameSuffix,
  hasNicknameSuffix,
  MIN_PASSWORD_LENGTH,
  validatePasswordInput,
} from "../utils/username";

type ProfileInfoType = "personal" | "qr" | "settings" | null;
type SettingsSection = "menu" | "password";
type PasswordMode = "known" | "forgot";

function sanitizeHrIbanInput(raw: string): string {
  const cleaned = raw.replace(/[^A-Za-z0-9]/g, "");
  if (!cleaned) return "";

  let result = "";
  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (i === 0) {
      if (ch.toUpperCase() === "H") result += "H";
      else break;
    } else if (i === 1) {
      if (ch.toUpperCase() === "R") result += "R";
      else break;
    } else {
      if (/[0-9]/.test(ch) && result.length < 21) {
        result += ch;
      }
    }
  }
  return result;
}

function sanitizePhoneInput(raw: string): string {
  const cleaned = raw.replace(/[^0-9+]/g, "");
  if (!cleaned) return "";

  let result = "";
  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (i === 0) {
      if (ch === "+" || /[0-9]/.test(ch)) {
        result += ch;
      }
    } else if (/[0-9]/.test(ch) && result.length < 16) {
      result += ch;
    }
  }
  return result;
}

export default function ProfileScreen() {
  const auth = useAuth() as any;
  const { user, logout } = auth;

  const [resolvedUsername, setResolvedUsername] = useState<string>(
    user?.username || "PayGo korisnik",
  );
  const [modalVisible, setModalVisible] = useState(false);
  const [infoModal, setInfoModal] = useState<ProfileInfoType>(null);
  const [settingsSection, setSettingsSection] =
    useState<SettingsSection>("menu");

  // Načini plaćanja
  const [iban, setIban] = useState("");
  const [keksPay, setKeksPay] = useState("");
  const [revolut, setRevolut] = useState("");
  const [acceptsCash, setAcceptsCash] = useState(false);

  const [savedIban, setSavedIban] = useState("");
  const [savedKeks, setSavedKeks] = useState("");
  const [savedRevolut, setSavedRevolut] = useState("");
  const [savedCash, setSavedCash] = useState(false);

  // Postavke: samo promjena lozinke (zna staru vs. zaboravljena -> 6-znamenkasti kod)
  const [passwordMode, setPasswordMode] = useState<PasswordMode>("known");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordStep, setPasswordStep] = useState<"form" | "code">("form");
  const [passwordCodeInput, setPasswordCodeInput] = useState("");
  const [expectedPasswordCode, setExpectedPasswordCode] = useState<
    string | null
  >(null);
  const [passwordFeedback, setPasswordFeedback] = useState<string | null>(null);

  // Uglasti modal za potvrdu brisanja računa
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);

  useEffect(() => {
    let active = true;

    const syncUsernameWithSuffix = async () => {
      const raw = user?.username?.trim();
      if (!raw) {
        if (active) setResolvedUsername("PayGo korisnik");
        return;
      }

      if (hasNicknameSuffix(raw)) {
        if (active) setResolvedUsername(raw);
        return;
      }

      const fullUsername = await attachNicknameSuffix(raw);
      if (active) {
        setResolvedUsername(fullUsername);
      }
    };

    syncUsernameWithSuffix();

    return () => {
      active = false;
    };
  }, [user?.username]);

  const generateSixDigitCode = () =>
    String(Math.floor(100000 + Math.random() * 900000));

  const resetPasswordFlow = () => {
    setPasswordMode("known");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPasswordStep("form");
    setPasswordCodeInput("");
    setExpectedPasswordCode(null);
    setPasswordFeedback(null);
  };

  const resetSettingsFlows = () => {
    setSettingsSection("menu");
    resetPasswordFlow();
  };

  const openInfoModal = (type: ProfileInfoType) => {
    if (type === "settings") {
      resetSettingsFlows();
    }
    setInfoModal(type);
  };

  const handleSavePayment = () => {
    setSavedIban(iban);
    setSavedKeks(keksPay);
    setSavedRevolut(revolut.trim());
    setSavedCash(acceptsCash);
    setModalVisible(false);
    Alert.alert("Uspjeh", "Načini plaćanja su uspješno spremljeni!");
  };

  const handleSubmitKnownPassword = () => {
    if (
      !currentPassword.trim() ||
      !newPassword.trim() ||
      !confirmPassword.trim()
    ) {
      setPasswordFeedback("Ispuni staru i novu lozinku.");
      return;
    }

    const passErr = validatePasswordInput(newPassword);
    if (passErr) {
      setPasswordFeedback(passErr);
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordFeedback("Nove lozinke se ne podudaraju.");
      return;
    }

    if (typeof auth.updatePassword === "function") {
      auth.updatePassword(currentPassword, newPassword);
    }

    resetSettingsFlows();
    Alert.alert("Uspješno", "Lozinka je promijenjena.");
  };

  const handleRequestForgotPasswordCode = () => {
    if (!newPassword.trim() || !confirmPassword.trim()) {
      setPasswordFeedback("Unesi i potvrdi novu lozinku.");
      return;
    }

    const passErr = validatePasswordInput(newPassword);
    if (passErr) {
      setPasswordFeedback(passErr);
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordFeedback("Nove lozinke se ne podudaraju.");
      return;
    }

    const code = generateSixDigitCode();
    setExpectedPasswordCode(code);
    setPasswordCodeInput("");
    setPasswordFeedback(null);
    setPasswordStep("code");

    Alert.alert(
      "Poslan kod na email",
      `Testni verifikacijski kod za promjenu lozinke je: ${code}`,
    );
  };

  const handleVerifyForgotPasswordCode = () => {
    if (passwordCodeInput.trim() !== expectedPasswordCode) {
      setPasswordFeedback("Pogrešan kod. Provjeri kod poslan na email.");
      return;
    }

    if (typeof auth.resetPasswordWithCode === "function") {
      auth.resetPasswordWithCode(newPassword, passwordCodeInput.trim());
    } else if (typeof auth.updatePassword === "function") {
      auth.updatePassword("", newPassword);
    }

    resetSettingsFlows();
    Alert.alert("Uspješno", "Lozinka je potvrđena i promijenjena.");
  };

  const handleDeleteAccountFinal = () => {
    setDeleteModalVisible(false);
    setInfoModal(null);
    if (typeof auth.deleteAccount === "function") {
      auth.deleteAccount();
    } else {
      logout();
    }
  };

  const hasAnyPayment = Boolean(
    savedIban || savedKeks || savedRevolut || savedCash,
  );

  const qrPayload = JSON.stringify({
    app: "PayGo",
    username: resolvedUsername,
    email: user?.email || "",
  });

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>Moj profil</Text>

        <View style={styles.avatar}>
          <Text style={styles.avatarText}>👤</Text>
        </View>

        <Text style={styles.name}>{resolvedUsername}</Text>
        <Text style={styles.username}>{user?.email || "@username"}</Text>

        <View style={styles.section}>
          <TouchableOpacity
            style={styles.itemRow}
            onPress={() => openInfoModal("personal")}
          >
            <Text style={styles.item}>Osobni podaci</Text>
            <Text style={styles.arrow}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.itemRow}
            onPress={() => setModalVisible(true)}
          >
            <View>
              <Text style={styles.item}>Načini plaćanja</Text>
              {hasAnyPayment ? (
                <Text style={styles.subItemText}>
                  {[
                    savedIban && "IBAN",
                    savedKeks && "KEKS Pay",
                    savedRevolut && "Revolut",
                    savedCash && "Keš",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </Text>
              ) : null}
            </View>
            <Text style={styles.arrow}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.itemRow}
            onPress={() => openInfoModal("qr")}
          >
            <Text style={styles.item}>Moj QR kod</Text>
            <Text style={styles.arrow}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.itemRow}
            onPress={() => openInfoModal("settings")}
          >
            <Text style={styles.item}>Postavke</Text>
            <Text style={styles.arrow}>›</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.logoutButton} onPress={logout}>
          <Text style={styles.logoutText}>Odjavi se</Text>
        </TouchableOpacity>
      </ScrollView>

      <RoundedModal
        visible={infoModal !== null}
        title={
          infoModal === "personal"
            ? "Osobni podaci"
            : infoModal === "qr"
              ? "Moj QR kod"
              : settingsSection === "password"
                ? "Promjena lozinke"
                : "Postavke"
        }
        onClose={() => setInfoModal(null)}
      >
        {infoModal === "personal" && (
          <>
            <View style={styles.infoBox}>
              <Text style={styles.infoLabel}>Email</Text>
              <Text style={styles.infoValue}>{user?.email || "-"}</Text>
            </View>
            <View style={styles.infoBox}>
              <Text style={styles.infoLabel}>Korisničko ime</Text>
              <Text style={styles.infoValue}>{resolvedUsername}</Text>
            </View>
          </>
        )}

        {infoModal === "qr" && (
          <View style={styles.qrCenterBox}>
            <QRCode
              value={qrPayload}
              size={180}
              backgroundColor={COLORS.surface}
              color={COLORS.textPrimary}
            />
            <Text style={styles.qrUsername}>@{resolvedUsername}</Text>
            <Text style={styles.infoLabel}>
              Pokaži ovaj QR kod da te drugi dodaju u grupu.
            </Text>
          </View>
        )}

        {infoModal === "settings" && settingsSection === "menu" && (
          <View style={styles.settingsList}>
            <TouchableOpacity
              style={styles.settingsRow}
              onPress={() => {
                resetPasswordFlow();
                setSettingsSection("password");
              }}
            >
              <Text style={styles.item}>Promijeni lozinku</Text>
              <Text style={styles.arrow}>›</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.settingsRow, styles.deleteRow]}
              onPress={() => setDeleteModalVisible(true)}
            >
              <Text style={styles.deleteText}>Obriši račun</Text>
              <Text style={styles.deleteText}>›</Text>
            </TouchableOpacity>
          </View>
        )}

        {infoModal === "settings" && settingsSection === "password" && (
          <View style={styles.formGap}>
            <View style={styles.modeSwitchRow}>
              <TouchableOpacity
                style={[
                  styles.modeChip,
                  passwordMode === "known" && styles.modeChipActive,
                ]}
                onPress={() => {
                  setPasswordMode("known");
                  setPasswordStep("form");
                  setPasswordFeedback(null);
                }}
              >
                <Text
                  style={[
                    styles.modeChipText,
                    passwordMode === "known" && styles.modeChipTextActive,
                  ]}
                >
                  Znam lozinku
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.modeChip,
                  passwordMode === "forgot" && styles.modeChipActive,
                ]}
                onPress={() => {
                  setPasswordMode("forgot");
                  setPasswordStep("form");
                  setPasswordFeedback(null);
                }}
              >
                <Text
                  style={[
                    styles.modeChipText,
                    passwordMode === "forgot" && styles.modeChipTextActive,
                  ]}
                >
                  Zaboravljena (mail)
                </Text>
              </TouchableOpacity>
            </View>

            {passwordMode === "known" ? (
              <>
                <Text style={styles.label}>Trenutna lozinka</Text>
                <TextInput
                  style={styles.input}
                  placeholder="••••••••"
                  placeholderTextColor={COLORS.textHint}
                  secureTextEntry
                  value={currentPassword}
                  onChangeText={(text) => {
                    setCurrentPassword(text);
                    if (passwordFeedback) setPasswordFeedback(null);
                  }}
                />

                <Text style={styles.label}>
                  Nova lozinka (min. {MIN_PASSWORD_LENGTH} znakova)
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="••••••••"
                  placeholderTextColor={COLORS.textHint}
                  secureTextEntry
                  value={newPassword}
                  onChangeText={(text) => {
                    setNewPassword(text);
                    if (passwordFeedback) setPasswordFeedback(null);
                  }}
                />

                <Text style={styles.label}>Potvrdi novu lozinku</Text>
                <TextInput
                  style={styles.input}
                  placeholder="••••••••"
                  placeholderTextColor={COLORS.textHint}
                  secureTextEntry
                  value={confirmPassword}
                  onChangeText={(text) => {
                    setConfirmPassword(text);
                    if (passwordFeedback) setPasswordFeedback(null);
                  }}
                />

                {passwordFeedback ? (
                  <Text style={styles.feedbackError}>{passwordFeedback}</Text>
                ) : null}

                <View style={styles.modalButtons}>
                  <TouchableOpacity
                    style={styles.cancelButton}
                    onPress={() => setSettingsSection("menu")}
                  >
                    <Text style={styles.cancelButtonText}>Natrag</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.saveButton}
                    onPress={handleSubmitKnownPassword}
                  >
                    <Text style={styles.saveButtonText}>Spremi</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : passwordStep === "form" ? (
              <>
                <Text style={styles.label}>
                  Nova lozinka (min. {MIN_PASSWORD_LENGTH} znakova)
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="••••••••"
                  placeholderTextColor={COLORS.textHint}
                  secureTextEntry
                  value={newPassword}
                  onChangeText={(text) => {
                    setNewPassword(text);
                    if (passwordFeedback) setPasswordFeedback(null);
                  }}
                />

                <Text style={styles.label}>Potvrdi novu lozinku</Text>
                <TextInput
                  style={styles.input}
                  placeholder="••••••••"
                  placeholderTextColor={COLORS.textHint}
                  secureTextEntry
                  value={confirmPassword}
                  onChangeText={(text) => {
                    setConfirmPassword(text);
                    if (passwordFeedback) setPasswordFeedback(null);
                  }}
                />

                {passwordFeedback ? (
                  <Text style={styles.feedbackError}>{passwordFeedback}</Text>
                ) : null}

                <View style={styles.modalButtons}>
                  <TouchableOpacity
                    style={styles.cancelButton}
                    onPress={() => setSettingsSection("menu")}
                  >
                    <Text style={styles.cancelButtonText}>Natrag</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.saveButton}
                    onPress={handleRequestForgotPasswordCode}
                  >
                    <Text style={styles.saveButtonText}>Pošalji kod</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <>
                <Text style={styles.label}>
                  Unesi 6-znamenkasti kod poslan na{" "}
                  {user?.email || "tvoj email"}
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="123456"
                  placeholderTextColor={COLORS.textHint}
                  keyboardType="number-pad"
                  maxLength={6}
                  value={passwordCodeInput}
                  onChangeText={(text) => {
                    setPasswordCodeInput(text);
                    if (passwordFeedback) setPasswordFeedback(null);
                  }}
                />
                {passwordFeedback ? (
                  <Text style={styles.feedbackError}>{passwordFeedback}</Text>
                ) : null}

                <View style={styles.modalButtons}>
                  <TouchableOpacity
                    style={styles.cancelButton}
                    onPress={() => setPasswordStep("form")}
                  >
                    <Text style={styles.cancelButtonText}>
                      Natrag na lozinku
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.saveButton}
                    onPress={handleVerifyForgotPasswordCode}
                  >
                    <Text style={styles.saveButtonText}>Potvrdi</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        )}
      </RoundedModal>

      {/* Uglasti modal za brisanje računa */}
      <Modal
        visible={deleteModalVisible}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setDeleteModalVisible(false)}
      >
        <View style={styles.sharpModalOverlay}>
          <View style={styles.sharpModalBox}>
            <Text style={styles.sharpModalTitle}>Brisanje računa</Text>
            <Text style={styles.sharpModalMessage}>
              Jesi li siguran da želiš trajno obrisati račun? Ova radnja se ne
              može poništiti.
            </Text>

            <View style={styles.sharpModalActions}>
              <TouchableOpacity
                style={styles.sharpCancelBtn}
                onPress={() => setDeleteModalVisible(false)}
              >
                <Text style={styles.sharpCancelText}>Odustani</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.sharpDeleteBtn}
                onPress={handleDeleteAccountFinal}
              >
                <Text style={styles.sharpDeleteText}>Obriši račun</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Načini plaćanja */}
      <Modal visible={modalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Načini plaćanja</Text>
            <Text style={styles.modalSubtitle}>
              Unesi podatke preko kojih ti prijatelji mogu slati novac za
              troškove.
            </Text>

            <Text style={styles.label}>IBAN (Bankovni račun)</Text>
            <TextInput
              style={styles.input}
              placeholder="HR1234567890123456789"
              placeholderTextColor={COLORS.textHint}
              autoCapitalize="characters"
              maxLength={21}
              value={iban}
              onChangeText={(text) => setIban(sanitizeHrIbanInput(text))}
            />

            <Text style={styles.label}>KEKS Pay / Broj mobitela</Text>
            <TextInput
              style={styles.input}
              placeholder="+385911234567"
              placeholderTextColor={COLORS.textHint}
              keyboardType="phone-pad"
              maxLength={16}
              value={keksPay}
              onChangeText={(text) => setKeksPay(sanitizePhoneInput(text))}
            />

            <Text style={styles.label}>Revolut</Text>
            <TextInput
              style={styles.input}
              placeholder="@revtag ili revolut.me/korisnik"
              placeholderTextColor={COLORS.textHint}
              autoCapitalize="none"
              value={revolut}
              onChangeText={setRevolut}
            />

            <TouchableOpacity
              style={styles.cashRow}
              activeOpacity={0.8}
              onPress={() => setAcceptsCash((prev) => !prev)}
            >
              <View
                style={[
                  styles.checkboxBox,
                  acceptsCash && styles.checkboxChecked,
                ]}
              >
                {acceptsCash ? (
                  <Ionicons
                    name="checkmark"
                    size={14}
                    color={COLORS.textWhite}
                  />
                ) : null}
              </View>
              <Text style={styles.cashLabel}>
                Primaš li keš? ({acceptsCash ? "Da" : "Ne"})
              </Text>
            </TouchableOpacity>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Odustani</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveButton}
                onPress={handleSavePayment}
              >
                <Text style={styles.saveButtonText}>Spremi</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    padding: 24,
    paddingBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: COLORS.textPrimary,
  },
  avatar: {
    alignSelf: "center",
    marginTop: 35,
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: COLORS.primarySoft,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    fontSize: 40,
  },
  name: {
    textAlign: "center",
    fontSize: 20,
    fontWeight: "bold",
    color: COLORS.textPrimary,
    marginTop: 15,
  },
  username: {
    textAlign: "center",
    color: COLORS.textSecondary,
    marginTop: 5,
  },
  section: {
    marginTop: 30,
    backgroundColor: COLORS.surface,
    borderRadius: 15,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  itemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 19,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  item: {
    fontSize: 15,
    color: COLORS.textPrimary,
    fontWeight: "500",
  },
  subItemText: {
    fontSize: 12,
    color: COLORS.primary,
    marginTop: 2,
  },
  arrow: {
    fontSize: 18,
    color: COLORS.textSecondary,
  },
  logoutButton: {
    marginTop: 30,
    backgroundColor: COLORS.dangerSoft,
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: "center",
  },
  logoutText: {
    color: COLORS.danger,
    fontSize: 16,
    fontWeight: "bold",
  },
  infoBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  infoLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 2,
    textAlign: "center",
  },
  infoValue: {
    fontSize: 15,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  qrCenterBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    gap: 8,
  },
  qrUsername: {
    fontSize: 16,
    fontWeight: "bold",
    color: COLORS.textPrimary,
    marginTop: 4,
  },
  settingsList: {
    gap: 10,
  },
  settingsRow: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  deleteRow: {
    borderColor: COLORS.danger,
    backgroundColor: COLORS.dangerSoft,
  },
  deleteText: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.danger,
  },
  formGap: {
    gap: 4,
  },
  modeSwitchRow: {
    flexDirection: "row",
    backgroundColor: COLORS.switcherTrack,
    padding: 3,
    borderRadius: 10,
    marginBottom: 8,
  },
  modeChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
  },
  modeChipActive: {
    backgroundColor: COLORS.surface,
  },
  modeChipText: {
    fontSize: 12.5,
    fontWeight: "600",
    color: COLORS.textMuted,
  },
  modeChipTextActive: {
    color: COLORS.primary,
    fontWeight: "700",
  },
  feedbackError: {
    fontSize: 12,
    color: COLORS.danger,
    marginBottom: 8,
  },
  cashRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 2,
    marginBottom: 12,
  },
  checkboxBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: COLORS.borderInput,
    backgroundColor: COLORS.background,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxChecked: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  cashLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: COLORS.textPrimary,
  },
  modalSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 6,
    marginBottom: 20,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.borderInput,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: COLORS.textPrimary,
    marginBottom: 14,
  },
  modalButtons: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: COLORS.surfaceMuted,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  cancelButtonText: {
    color: COLORS.textButtonMuted,
    fontWeight: "bold",
  },
  saveButton: {
    flex: 1,
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  saveButtonText: {
    color: COLORS.textWhite,
    fontWeight: "bold",
  },

  // Uglasti modal za brisanje računa
  sharpModalOverlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  sharpModalBox: {
    width: "100%",
    backgroundColor: COLORS.surface,
    borderRadius: 0,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 22,
  },
  sharpModalTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  sharpModalMessage: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 20,
    marginBottom: 20,
  },
  sharpModalActions: {
    flexDirection: "row",
    gap: 10,
  },
  sharpCancelBtn: {
    flex: 1,
    backgroundColor: COLORS.surfaceMuted,
    paddingVertical: 12,
    borderRadius: 0,
    alignItems: "center",
  },
  sharpCancelText: {
    color: COLORS.textButtonMuted,
    fontWeight: "700",
  },
  sharpDeleteBtn: {
    flex: 1,
    backgroundColor: COLORS.danger,
    paddingVertical: 12,
    borderRadius: 0,
    alignItems: "center",
  },
  sharpDeleteText: {
    color: COLORS.textWhite,
    fontWeight: "700",
  },
});
