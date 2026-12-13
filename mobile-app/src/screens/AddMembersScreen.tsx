import { useEffect, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTrips } from "../context/TripsContext";
import { useAuth } from "../context/AuthContext";
import { DraftTrip } from "../types/index";
import { COLORS } from "../constants/colors";
import { Ionicons } from "@expo/vector-icons";
import {
  attachNicknameSuffix,
  EXAMPLE_FULL_USERNAME,
  hasNicknameSuffix,
  normalizeUsernameInput,
} from "../utils/username";

type AddMode = "username" | "qr";

export default function AddMembersScreen({ route, navigation }: any) {
  const { tripId, draftTrip } = route.params as {
    tripId?: string;
    draftTrip?: DraftTrip;
  };
  const { trips, addTrip, addMemberToTrip } = useTrips();
  const { user } = useAuth();

  const [mode, setMode] = useState<AddMode>("username");
  const [username, setUsername] = useState("");

  const existingTrip = tripId ? trips.find((t) => t.id === tripId) : undefined;
  const isDraftMode = !existingTrip && Boolean(draftTrip?.name?.trim());

  const [currentUserName, setCurrentUserName] = useState<string>(
    normalizeUsernameInput(user?.username || "") || "korisnik",
  );
  const [draftMembers, setDraftMembers] = useState<string[]>([currentUserName]);
  const [draftId] = useState<string>(() => Date.now().toString());

  useEffect(() => {
    let active = true;

    const resolveOwnerUsername = async () => {
      const raw = normalizeUsernameInput(user?.username || "");
      if (!raw) return;

      if (hasNicknameSuffix(raw)) {
        if (active) {
          setCurrentUserName(raw);
          setDraftMembers((prev) =>
            prev.length === 1 && prev[0] === currentUserName ? [raw] : prev,
          );
        }
        return;
      }

      const full = await attachNicknameSuffix(raw);
      if (active) {
        setCurrentUserName(full);
        setDraftMembers((prev) =>
          prev.length === 1 && (prev[0] === currentUserName || prev[0] === raw)
            ? [full]
            : prev,
        );
      }
    };

    resolveOwnerUsername();
    return () => {
      active = false;
    };
  }, [user?.username]);

  if (!existingTrip && !isDraftMode) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <Text style={styles.errorText}>Grupa nije pronađena.</Text>
          <TouchableOpacity onPress={() => navigation.navigate("MainTabs")}>
            <Text style={styles.linkText}>Natrag</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const tripName = existingTrip ? existingTrip.name : draftTrip!.name;
  const membersList = existingTrip ? existingTrip.members : draftMembers;
  const codeSuffix = existingTrip
    ? existingTrip.id.slice(-6)
    : draftId.slice(-6);

  const handleAddByUsername = () => {
    const clean = normalizeUsernameInput(username);
    if (!clean) {
      Alert.alert("Greška", "Unesi korisničko ime.");
      return;
    }

    if (membersList.includes(clean)) {
      Alert.alert("Info", `${clean} je već u grupi.`);
      return;
    }

    if (existingTrip) {
      addMemberToTrip(existingTrip.id, clean);
    } else {
      setDraftMembers((prev) => [...prev, clean]);
    }
    setUsername("");
  };

  const handleScanQrPlaceholder = async () => {
    const scannedUsername = await attachNicknameSuffix("clan");
    if (existingTrip) {
      addMemberToTrip(existingTrip.id, scannedUsername);
    } else {
      setDraftMembers((prev) =>
        prev.includes(scannedUsername) ? prev : [...prev, scannedUsername],
      );
    }
    Alert.alert("Dodano", `${scannedUsername} je dodan u grupu.`);
  };

  const handleDiscardAndBack = () => {
    navigation.navigate("MainTabs");
  };

  const handleContinueToChat = () => {
    if (existingTrip) {
      navigation.replace("TripDetails", { tripId: existingTrip.id });
      return;
    }

    const extraMembers = draftMembers.filter((m) => m !== currentUserName);
    const createdTripId = addTrip(
      draftTrip!.name,
      draftTrip!.description,
      draftTrip!.currency,
      extraMembers,
    );

    if (createdTripId) {
      navigation.replace("TripDetails", { tripId: createdTripId });
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.topBar}>
          <TouchableOpacity
            onPress={handleDiscardAndBack}
            style={styles.backRow}
            activeOpacity={0.75}
          >
            <Ionicons name="arrow-back" size={20} color={COLORS.primary} />
            <Text style={styles.linkText}>Putovanja</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.title}>Dodaj članove</Text>
        <Text style={styles.subtitle}>
          Grupa: <Text style={styles.bold}>{tripName}</Text>
        </Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Članovi ({membersList.length})
          </Text>
          <View style={styles.chipsWrap}>
            {membersList.map((member) => (
              <View key={member} style={styles.chip}>
                <Text style={styles.chipText}>{member}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.switcher}>
          <TouchableOpacity
            style={[
              styles.switchBtn,
              mode === "username" && styles.switchBtnActive,
            ]}
            activeOpacity={0.85}
            onPress={() => setMode("username")}
          >
            <Text
              style={[
                styles.switchText,
                mode === "username" && styles.switchTextActive,
              ]}
            >
              Korisničko ime
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.switchBtn, mode === "qr" && styles.switchBtnActive]}
            activeOpacity={0.85}
            onPress={() => setMode("qr")}
          >
            <Text
              style={[
                styles.switchText,
                mode === "qr" && styles.switchTextActive,
              ]}
            >
              QR kod
            </Text>
          </TouchableOpacity>
        </View>

        {mode === "username" ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Dodaj po korisničkom imenu</Text>
            <View style={styles.inputRow}>
              <TextInput
                style={styles.input}
                placeholder={`npr. ${EXAMPLE_FULL_USERNAME}`}
                placeholderTextColor={COLORS.textHint}
                autoCapitalize="none"
                autoCorrect={false}
                value={username}
                onChangeText={setUsername}
              />
              <TouchableOpacity
                style={styles.addBtn}
                activeOpacity={0.85}
                onPress={handleAddByUsername}
              >
                <Text style={styles.addBtnText}>Dodaj</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.qrView}>
            <View style={styles.qrBlock}>
              <Text style={styles.sectionTitle}>QR kod grupe</Text>
              <Text style={styles.mutedHint}>
                Drugi korisnici skeniraju ovaj kod da uđu u grupu.
              </Text>
              <View style={styles.qrBox}>
                <Text style={styles.qrTitle}>{tripName}</Text>
                <Text style={styles.qrCode}>#{codeSuffix}</Text>
              </View>
            </View>

            <View style={styles.scanBlock}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sectionTitleNoMargin}>
                  Skeniraj tuđi QR kod
                </Text>
                <Text style={styles.mutedHintLeft}>
                  Dodaj člana čiji kod očitaš.
                </Text>
              </View>
              <TouchableOpacity
                style={styles.scanBtn}
                activeOpacity={0.85}
                onPress={handleScanQrPlaceholder}
              >
                <Text style={styles.scanBtnText}>Skeniraj</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={handleContinueToChat}
        >
          <Text style={styles.primaryBtnText}>Nastavi u chat</Text>
        </TouchableOpacity>
      </View>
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
    paddingBottom: 36,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  errorText: {
    fontSize: 16,
    color: COLORS.textPrimary,
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  backRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  linkText: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: "600",
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 6,
    marginBottom: 22,
  },
  bold: {
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  section: {
    marginBottom: 22,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.textPrimary,
    marginBottom: 10,
  },
  sectionTitleNoMargin: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  chipText: {
    color: COLORS.primary,
    fontWeight: "600",
    fontSize: 13,
  },
  switcher: {
    flexDirection: "row",
    backgroundColor: COLORS.switcherTrack,
    padding: 4,
    borderRadius: 12,
    marginBottom: 22,
  },
  switchBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 9,
    alignItems: "center",
  },
  switchBtnActive: {
    backgroundColor: COLORS.surface,
  },
  switchText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.textMuted,
  },
  switchTextActive: {
    color: COLORS.primary,
    fontWeight: "700",
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  input: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderInput,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  addBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 15,
    paddingVertical: 11,
    borderRadius: 12,
  },
  addBtnText: {
    color: COLORS.textWhite,
    fontWeight: "700",
    fontSize: 14,
  },
  qrView: {
    gap: 16,
  },
  qrBlock: {
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  mutedHint: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: "center",
    marginBottom: 14,
  },
  mutedHintLeft: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 3,
  },
  qrBox: {
    width: 156,
    height: 156,
    borderRadius: 16,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.borderInput,
    justifyContent: "center",
    alignItems: "center",
    padding: 12,
  },
  qrTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.textPrimary,
    textAlign: "center",
  },
  qrCode: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.primary,
    marginTop: 8,
  },
  scanBlock: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  scanBtn: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  scanBtnText: {
    color: COLORS.primary,
    fontWeight: "700",
    fontSize: 13,
  },
  footer: {
    padding: 20,
    paddingTop: 12,
    backgroundColor: COLORS.background,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  primaryBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
  },
  primaryBtnText: {
    color: COLORS.textWhite,
    fontSize: 16,
    fontWeight: "bold",
  },
});
